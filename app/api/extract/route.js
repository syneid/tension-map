import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { checkRateLimit } from '@/lib/rateLimit';

export const MIN_TEXT_LENGTH = 50;
export const MAX_TEXT_LENGTH = 5000;

const EXTRACTION_PROMPT = `Analyze this argument and extract its logical structure. Return ONLY valid JSON, no preamble, no markdown fences.

Extract:
- 5-7 "nodes" of type "claim" (concrete assertions, max 12 words) or "assumption" (unstated premises, max 10 words)
- 3-5 "edges" with types: "supports", "contradicts", or "presupposes"
- 2-3 "tensions" where claims or assumptions genuinely pull against each other

Each tension must include: pole_a and pole_b (node ids in conflict), shared_assumption (1 sentence — the premise making both poles seem valid simultaneously), open_question (1 sentence starting "What would have to be true…" addressed to the reader).

Schema:
{"nodes":[{"id":"c1","type":"claim","text":"Short text"},{"id":"a1","type":"assumption","text":"Unstated premise"}],"edges":[{"from":"c1","to":"c2","type":"supports"}],"tensions":[{"id":"t1","pole_a":"c1","pole_b":"c2","shared_assumption":"One sentence.","open_question":"What would have to be true…?"}]}

Text:
`;

function getOrCreateSessionId() {
  const jar = cookies();
  const existing = jar.get('tm_session')?.value;
  if (existing) return existing;

  const id = randomUUID();
  jar.set('tm_session', id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  });
  return id;
}

export async function POST(request) {
  try {
    const sessionId = getOrCreateSessionId();
    const rate = checkRateLimit(sessionId);

    if (!rate.allowed) {
      const minutes = Math.ceil(rate.retryAfterSec / 60);
      return NextResponse.json(
        { error: `Rate limit reached — try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.` },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } },
      );
    }

    const { text } = await request.json();
    const trimmed = typeof text === 'string' ? text.trim() : '';

    if (trimmed.length < MIN_TEXT_LENGTH) {
      return NextResponse.json({ error: 'Text too short — paste a full paragraph.' }, { status: 400 });
    }

    if (trimmed.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        { error: `Text too long — limit is ${MAX_TEXT_LENGTH.toLocaleString()} characters.` },
        { status: 400 },
      );
    }

    if (!process.env.LLM_API_KEY) {
      return NextResponse.json({ error: 'API key not configured.' }, { status: 503 });
    }

    const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        max_tokens: 1200,
        messages: [
          { role: 'user', content: EXTRACTION_PROMPT + trimmed },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('LLM API error:', err);
      return NextResponse.json({ error: 'LLM API call failed.' }, { status: 502 });
    }

    const data = await response.json();
    const raw = data.choices?.[0]?.message?.content || '';

    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    if (!parsed.nodes || !parsed.tensions) {
      throw new Error('Unexpected response shape');
    }

    return NextResponse.json(parsed);
  } catch (e) {
    console.error('Extract error:', e);
    return NextResponse.json({ error: 'Could not parse argument structure.' }, { status: 500 });
  }
}
