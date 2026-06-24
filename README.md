# Tension Map

**Paste an argument. See what it isn't resolving.**

Tension Map turns argumentative text into an interactive force-directed graph: claims, hidden assumptions, and the tensions between them. Click a tension to read the shared premise that keeps both sides plausible, and an open question that points toward what would have to change.

> **This is a demo**, not a production product. It shows the core idea — extracting logical structure from prose and surfacing unresolved tensions — in a single-page Next.js app. A fuller tool would add persistent maps, collaborative editing, source linking, richer ontology (values, evidence, stakeholders), export, and stronger validation of LLM output.

## Try it

- **Live demo:** [tension-map.vercel.app](https://tension-map.vercel.app) *(after deploy)*
- **No API key needed for examples** — the three built-in scenarios use pre-computed graphs.

## How it works

1. Paste text (or pick an example).
2. An LLM extracts nodes (claims & assumptions), edges (supports / contradicts / presupposes), and tensions.
3. D3 lays out the graph; you explore by clicking nodes and tension links.

```
Text → /api/extract (DeepSeek) → { nodes, edges, tensions } → D3 force graph
```

The API key stays server-side. The browser never sees `LLM_API_KEY`.

## Local development

```bash
git clone https://github.com/syneid/tension-map.git
cd tension-map
npm install
cp .env.example .env.local   # add your DeepSeek API key
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Description |
|----------|-------------|
| `LLM_API_KEY` | [DeepSeek](https://platform.deepseek.com/) API key — used only in `/api/extract` |

Never commit `.env.local`, `*.key`, or any file containing secrets. `.env.example` shows required variable names with empty values.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. Import the project in [Vercel](https://vercel.com/new).
3. Add `LLM_API_KEY` under **Settings → Environment Variables** (Production, Preview, Development).
4. Deploy.

```bash
# CLI alternative — pipe the key from a local file, never commit it
cat .env.local | grep LLM_API_KEY | cut -d= -f2- | vercel env add LLM_API_KEY production --sensitive
```

## Limits (demo safeguards)

| Limit | Value |
|-------|-------|
| Input length | 50–5,000 characters |
| Custom extractions | 10 per session per hour |

Example buttons bypass the API entirely.

## Stack

- [Next.js 14](https://nextjs.org/) (App Router)
- [D3](https://d3js.org/) force simulation
- [DeepSeek Chat](https://www.deepseek.com/) for structure extraction

## Roadmap (full tool)

This demo intentionally stays small. A production version might include:

- **Persistence** — save, version, and share maps
- **Provenance** — tie each node back to spans in the source text
- **Human-in-the-loop** — edit, merge, and reject LLM suggestions
- **Multi-document** — compare tensions across essays or debates
- **Export** — SVG, Markdown outlines, debate briefs

## License

MIT — use and adapt freely. No warranty.
