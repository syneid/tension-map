'use client';

import { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';

// ---------------------------------------------------------------------------
// DATA — pre-computed example graphs (no API call needed for examples)
// ---------------------------------------------------------------------------

const MOCK_GRAPHS = {
  reg: {
    nodes: [
      { id: 'c1', type: 'claim', text: 'Regulation protects workers from displacement' },
      { id: 'c2', type: 'claim', text: 'Regulation cedes global AI leadership' },
      { id: 'c3', type: 'claim', text: 'AI companies should self-govern' },
      { id: 'c4', type: 'claim', text: 'Companies have misaligned incentives' },
      { id: 'c5', type: 'claim', text: 'Citizens must shape AI decisions' },
      { id: 'a1', type: 'assumption', text: 'Ethics and competitiveness trade off' },
      { id: 'a2', type: 'assumption', text: 'Expertise confers governance authority' },
    ],
    edges: [
      { from: 'c1', to: 'c2', type: 'contradicts' },
      { from: 'c3', to: 'c1', type: 'supports' },
      { from: 'c4', to: 'c3', type: 'contradicts' },
      { from: 'c5', to: 'c3', type: 'contradicts' },
      { from: 'c2', to: 'a1', type: 'presupposes' },
      { from: 'c5', to: 'a2', type: 'presupposes' },
    ],
    tensions: [
      {
        id: 't1', pole_a: 'c1', pole_b: 'c2',
        shared_assumption: 'Being ethical and being globally competitive are jointly constrained — a gain on one axis necessarily costs the other.',
        open_question: 'What would have to be true for strong AI ethics to be a competitive advantage rather than a handicap?',
      },
      {
        id: 't2', pole_a: 'c3', pole_b: 'c4',
        shared_assumption: 'The entity with the most technical knowledge is best positioned to govern the technology it profits from.',
        open_question: 'What would have to be true for technical expertise and financial interest-alignment to be separable in AI governance?',
      },
      {
        id: 't3', pole_a: 'c5', pole_b: 'a2',
        shared_assumption: 'Legitimate governance requires both democratic mandate and domain competency, and these must coexist in the same decision-makers.',
        open_question: 'What would have to be true for meaningful democratic oversight of highly technical systems to be achievable?',
      },
    ],
  },
  job: {
    nodes: [
      { id: 'c1', type: 'claim', text: 'Meaningful work is worth pursuing' },
      { id: 'c2', type: 'claim', text: 'Financial obligations prevent leaving' },
      { id: 'c3', type: 'claim', text: 'Security enables creative freedom' },
      { id: 'c4', type: 'claim', text: 'Security is blocking becoming yourself' },
      { id: 'a1', type: 'assumption', text: 'Meaning and financial viability trade off' },
      { id: 'a2', type: 'assumption', text: 'The self you want is knowable now' },
    ],
    edges: [
      { from: 'c1', to: 'c2', type: 'contradicts' },
      { from: 'c3', to: 'c1', type: 'supports' },
      { from: 'c4', to: 'c3', type: 'contradicts' },
      { from: 'c2', to: 'a1', type: 'presupposes' },
      { from: 'c4', to: 'a2', type: 'presupposes' },
    ],
    tensions: [
      {
        id: 't1', pole_a: 'c3', pole_b: 'c4',
        shared_assumption: 'Security has a single net effect on the self — either enabling or constraining — rather than enabling some capacities while blocking others.',
        open_question: 'What would have to be true for the security you have and the security that is limiting you to be the same thing?',
      },
      {
        id: 't2', pole_a: 'c1', pole_b: 'c2',
        shared_assumption: 'Financial viability and meaningful work compete for the same space, rather than one eventually becoming a condition for the other.',
        open_question: 'What would have to be true for the meaningful work to generate the financial conditions it currently seems to require first?',
      },
    ],
  },
  ai: {
    nodes: [
      { id: 'c1', type: 'claim', text: 'Consistent routine is the most important thing' },
      { id: 'c2', type: 'claim', text: 'Structure provides the foundation for everything' },
      { id: 'c3', type: 'claim', text: 'Spontaneity is valuable for creativity and relationships' },
      { id: 'a1', type: 'assumption', text: 'Short-term discipline produces long-term flourishing' },
      { id: 'a2', type: 'assumption', text: 'What works statistically applies to you specifically' },
    ],
    edges: [
      { from: 'c2', to: 'c1', type: 'supports' },
      { from: 'c3', to: 'c2', type: 'contradicts' },
      { from: 'c1', to: 'a2', type: 'presupposes' },
      { from: 'c2', to: 'a1', type: 'presupposes' },
    ],
    tensions: [
      {
        id: 't1', pole_a: 'c2', pole_b: 'c3',
        shared_assumption: 'Structure and spontaneity compete for the same resource rather than potentially enabling each other.',
        open_question: 'What would have to be true for structure to create the conditions in which spontaneity becomes more, not less, possible?',
      },
      {
        id: 't2', pole_a: 'c1', pole_b: 'a2',
        shared_assumption: 'Mental health has a generalizable optimal input that produces wellbeing across people and contexts.',
        open_question: 'What would have to be true for this advice to apply to your specific situation, given what you actually know about your own patterns?',
      },
    ],
  },
};

const EXAMPLE_TEXTS = {
  reg: `We must regulate AI more aggressively to protect workers from displacement and prevent algorithmic bias from scaling. At the same time, excessive regulation risks ceding technological leadership to nations with fewer ethical constraints, ultimately leaving us with less power to shape how AI develops globally. The companies building these systems have the most expertise and should be the primary architects of their own governance. But those same companies have financial incentives that may not align with public welfare. Democratic accountability requires that citizens, not just experts, shape these decisions—yet the technical complexity of AI makes meaningful public deliberation nearly impossible.`,
  job: `I should leave my stable job to pursue the work that feels genuinely meaningful to me. Life is short, and spending it on work that doesn't matter to me seems like a kind of slow death. But I have real financial obligations—a mortgage, a partner who depends on our shared income—and meaningful work that fails financially still fails. Security is what makes creativity possible; I can't think freely when I'm anxious about money. Yet the security I'm protecting might be the very thing preventing me from becoming the person I want to be.`,
  ai: `The most important thing you can do for your mental health is to establish a consistent daily routine. Research shows that regular sleep schedules, exercise, and structured time improve mood and reduce anxiety. While spontaneity and flexibility are valuable for creativity and relationships, the evidence clearly indicates that structure provides the foundation that makes everything else possible. You should prioritize building these habits even when they feel constraining, because long-term flourishing requires short-term discipline.`,
};

const MAX_TEXT_LENGTH = 5000;

const EXTRACTION_PROMPT = `Analyze this argument and extract its logical structure. Return ONLY valid JSON, no preamble, no markdown fences.

Extract:
- 5-7 "nodes" of type "claim" (concrete assertions, max 12 words) or "assumption" (unstated premises, max 10 words)
- 3-5 "edges" with types: "supports", "contradicts", or "presupposes"
- 2-3 "tensions" where claims or assumptions genuinely pull against each other

Each tension must include: pole_a and pole_b (node ids in conflict), shared_assumption (1 sentence — the premise making both poles seem valid simultaneously), open_question (1 sentence starting "What would have to be true…" addressed to the reader, never to a third party).

Schema:
{"nodes":[{"id":"c1","type":"claim","text":"Short text"},{"id":"a1","type":"assumption","text":"Unstated premise"}],"edges":[{"from":"c1","to":"c2","type":"supports"}],"tensions":[{"id":"t1","pole_a":"c1","pole_b":"c2","shared_assumption":"One sentence.","open_question":"What would have to be true…?"}]}

Text:
`;

// ---------------------------------------------------------------------------
// VISUAL CONSTANTS
// ---------------------------------------------------------------------------

const NODE_COLORS = {
  claim:      { fill: '#ECEAE4', stroke: '#B0A89E' },
  assumption: { fill: '#2A2724', stroke: '#1C1A17' },
  tension:    { fill: '#BA7517', stroke: '#854F0B' },
};

const EDGE_COLORS = {
  supports:    '#C0BBB2',
  contradicts: '#D85A30',
  presupposes: '#C0BBB2',
};

const EDGE_LABELS = {
  supports: 'supports',
  contradicts: 'contradicts',
  presupposes: 'presupposes',
};

const EDGE_HINTS = {
  supports: 'One claim is used to back another.',
  contradicts: 'These pull in opposite directions — the text never resolves which wins.',
  presupposes: 'This claim depends on an unstated assumption.',
};

function pairKey(a, b) {
  return [a, b].sort().join('|');
}

function buildTensionMap(tensions) {
  const map = new Map();
  for (const t of tensions || []) {
    map.set(pairKey(t.pole_a, t.pole_b), t);
  }
  return map;
}

function getNodeConnections(graph, nodeId) {
  const nodeMap = Object.fromEntries(graph.nodes.map(n => [n.id, n]));
  return graph.edges
    .filter(e => e.from === nodeId || e.to === nodeId)
    .map(e => {
      const outgoing = e.from === nodeId;
      const otherId = outgoing ? e.to : e.from;
      return { edge: e, other: nodeMap[otherId], outgoing };
    });
}

function getNodeTensions(graph, nodeId) {
  return (graph.tensions || []).filter(t => t.pole_a === nodeId || t.pole_b === nodeId);
}

function linkEndpoints(link) {
  const from = typeof link.source === 'object' ? link.source.id : link.source;
  const to = typeof link.target === 'object' ? link.target.id : link.target;
  return { from, to };
}

function connectionLabel(conn) {
  const verb = EDGE_LABELS[conn.edge.type] || conn.edge.type;
  const name = conn.other?.text || conn.edge.to;
  return conn.outgoing ? `${verb} → ${name}` : `← ${verb} ${name}`;
}

// ---------------------------------------------------------------------------
// MAIN COMPONENT
// ---------------------------------------------------------------------------

export default function TensionMap() {
  const [view, setView]           = useState('input'); // 'input' | 'loading' | 'graph'
  const [inputText, setInputText] = useState('');
  const [graph, setGraph]         = useState(null);
  const [selection, setSelection] = useState(null);
  const [activeExample, setActiveExample] = useState(null);
  const [error, setError]         = useState(null);

  const svgRef       = useRef(null);
  const containerRef = useRef(null);
  const simRef       = useRef(null);

  function findExampleKey(text) {
    const trimmed = text.trim();
    return Object.keys(EXAMPLE_TEXTS).find(k => EXAMPLE_TEXTS[k].trim() === trimmed) || null;
  }

  function loadGraph(data) {
    setGraph(data);
    setView('graph');
    setSelection(null);
  }

  function loadExample(key) {
    setView('input');
    setInputText(EXAMPLE_TEXTS[key]);
    setActiveExample(key);
    setError(null);
    setSelection(null);
    setGraph(null);
  }

  async function mapTensions() {
    const trimmed = inputText.trim();
    if (!trimmed) return;

    if (trimmed.length > MAX_TEXT_LENGTH) {
      setError(`Text is too long — please keep it under ${MAX_TEXT_LENGTH.toLocaleString()} characters.`);
      return;
    }

    setError(null);
    setSelection(null);

    if (activeExample && MOCK_GRAPHS[activeExample] && EXAMPLE_TEXTS[activeExample].trim() === trimmed) {
      loadGraph(MOCK_GRAPHS[activeExample]);
      return;
    }

    const exampleKey = findExampleKey(trimmed);
    if (exampleKey && MOCK_GRAPHS[exampleKey]) {
      setActiveExample(exampleKey);
      loadGraph(MOCK_GRAPHS[exampleKey]);
      return;
    }

    setActiveExample(null);
    setView('loading');
    try {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      loadGraph(data);
    } catch {
      setError('Could not extract structure. Try a more argumentative paragraph, or check that the API key is configured.');
      setView('input');
    }
  }

  // -- D3 force graph (rebuild only when graph data changes) --
  useEffect(() => {
    if (view !== 'graph' || !graph || !svgRef.current || !containerRef.current) return;
    if (simRef.current) simRef.current.stop();

    const tensionMap = buildTensionMap(graph.tensions);
    const nodeMap = Object.fromEntries(graph.nodes.map(n => [n.id, n]));

    const links = graph.edges
      .filter(e => nodeMap[e.from] && nodeMap[e.to])
      .map(e => ({
        ...e,
        source: e.from,
        target: e.to,
        _tension: tensionMap.get(pairKey(e.from, e.to)) || null,
      }));

    const nodes = graph.nodes.map(n => ({ ...n }));

    const container = containerRef.current;
    const W = container.clientWidth || 640;
    const H = container.clientHeight || 340;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();
    svg.attr('width', W).attr('height', H);

    const defs = svg.append('defs');
    [['sup', EDGE_COLORS.supports], ['con', EDGE_COLORS.contradicts],
     ['pre', EDGE_COLORS.presupposes]].forEach(([id, color]) => {
      defs.append('marker')
        .attr('id', `arr-${id}`).attr('viewBox', '0 -3.5 7 7')
        .attr('refX', 26).attr('refY', 0).attr('markerWidth', 5).attr('markerHeight', 5).attr('orient', 'auto')
        .append('path').attr('d', 'M0,-3.5L7,0L0,3.5').attr('fill', color);
    });

    const arrowId = t =>
      t === 'supports' ? 'url(#arr-sup)' :
      t === 'contradicts' ? 'url(#arr-con)' : 'url(#arr-pre)';

    const sim = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id(d => d.id)
        .distance(132)
        .strength(0.42))
      .force('charge', d3.forceManyBody().strength(-310))
      .force('center', d3.forceCenter(W / 2, H / 2))
      .force('collision', d3.forceCollide()
        .radius(d => d.type === 'assumption' ? 32 : 54))
      .velocityDecay(0.55);
    simRef.current = sim;

    const g = svg.append('g');
    const zoom = d3.zoom()
      .scaleExtent([0.3, 3])
      .filter(event => !event.type.startsWith('wheel'))
      .on('zoom', e => g.attr('transform', e.transform));
    svg.call(zoom);

    const linkSel = g.append('g').selectAll('line.link-visible').data(links).join('line')
      .attr('class', 'link-visible')
      .attr('stroke', d => EDGE_COLORS[d.type] || '#ccc')
      .attr('stroke-width', d => d._tension ? (d.type === 'contradicts' ? 2.5 : 2) : (d.type === 'contradicts' ? 2 : 1.5))
      .attr('stroke-dasharray', d => d.type === 'presupposes' ? '5,4' : 'none')
      .attr('marker-end', d => arrowId(d.type))
      .attr('opacity', d => d._tension ? 0.9 : 0.72)
      .style('pointer-events', 'none');

    g.append('g').selectAll('line.link-hit').data(links).join('line')
      .attr('class', 'link-hit')
      .attr('stroke', 'transparent')
      .attr('stroke-width', 16)
      .attr('cursor', 'pointer')
      .on('click', (e, d) => {
        e.stopPropagation();
        const { from, to } = linkEndpoints(d);
        if (d._tension) {
          setSelection({ type: 'tension', tension: d._tension });
        } else {
          setSelection({
            type: 'edge',
            edge: { from, to, type: d.type },
            fromNode: nodeMap[from],
            toNode: nodeMap[to],
          });
        }
      });

    const nodeG = g.append('g').selectAll('g.node').data(nodes).join('g')
      .attr('class', 'node')
      .attr('cursor', 'pointer')
      .call(d3.drag()
        .on('start', (e, d) => { if (!e.active) sim.alphaTarget(0.15).restart(); d.fx = d.x; d.fy = d.y; })
        .on('drag',  (e, d) => { d.fx = e.x; d.fy = e.y; })
        .on('end',   (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }))
      .on('click', (e, d) => { e.stopPropagation(); setSelection({ type: 'node', node: d }); });

    nodeG.append('circle')
      .attr('r', d => d.type === 'assumption' ? 17 : 20)
      .attr('fill',   d => NODE_COLORS[d.type]?.fill   || '#ccc')
      .attr('stroke', d => NODE_COLORS[d.type]?.stroke || '#999')
      .attr('stroke-width', 1.5);

    nodeG.filter(d => d.type === 'assumption').append('text')
      .attr('text-anchor', 'middle').attr('dy', '0.35em')
      .attr('font-size', '9px').attr('font-family', 'monospace')
      .attr('fill', '#F5F3EF').attr('font-weight', 'bold')
      .attr('pointer-events', 'none').text('A');

    nodeG.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', d => d.type === 'assumption' ? '33px' : '37px')
      .attr('font-size', '9px').attr('fill', '#8A837A')
      .attr('pointer-events', 'none')
      .text(d => d.text.length > 26 ? d.text.slice(0, 25) + '…' : d.text);

    sim.on('tick', () => {
      linkSel
        .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
      g.selectAll('line.link-hit')
        .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
      nodeG.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    const resize = () => {
      svg.attr('width', container.clientWidth || W).attr('height', container.clientHeight || H);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    return () => { ro.disconnect(); sim.stop(); };
  }, [view, graph]);

  // -- selection highlights only (no simulation restart) --
  useEffect(() => {
    if (view !== 'graph' || !svgRef.current) return;

    const svg = d3.select(svgRef.current);

    const isEdgeSelected = (d) => {
      const { from, to } = linkEndpoints(d);
      if (selection?.type === 'tension') {
        const t = selection.tension;
        return pairKey(from, to) === pairKey(t.pole_a, t.pole_b);
      }
      if (selection?.type === 'edge') {
        return from === selection.edge.from && to === selection.edge.to;
      }
      return false;
    };

    const isNodeSelected = (d) => selection?.type === 'node' && selection.node.id === d.id;

    svg.selectAll('line.link-visible')
      .attr('stroke-width', d => {
        if (isEdgeSelected(d)) return d.type === 'contradicts' ? 3.5 : 3;
        if (d._tension) return d.type === 'contradicts' ? 2.5 : 2;
        return d.type === 'contradicts' ? 2 : 1.5;
      })
      .attr('opacity', d => isEdgeSelected(d) ? 1 : d._tension ? 0.9 : 0.72);

    svg.selectAll('g.node circle')
      .attr('stroke', d => isNodeSelected(d) ? '#BA7517' : NODE_COLORS[d.type]?.stroke || '#999')
      .attr('stroke-width', d => isNodeSelected(d) ? 2.5 : 1.5);
  }, [selection, view, graph]);

  // ---------------------------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------------------------

  const isGraphView = view === 'graph' || view === 'loading';

  return (
    <div style={{
      fontFamily: 'system-ui, -apple-system, sans-serif',
      background: '#F5F3EF',
      minHeight: '100vh',
      height: isGraphView ? '100vh' : undefined,
      overflow: isGraphView ? 'hidden' : undefined,
      color: '#1C1A17',
      display: 'flex',
      flexDirection: 'column',
    }}>

      <div style={{ padding: '13px 20px', borderBottom: '1px solid #DDD9D2', display: 'flex', alignItems: 'center', gap: 12, background: '#fff' }}>
        <span style={{ fontSize: 16, fontWeight: 600, letterSpacing: '-0.3px' }}>Tension Map</span>
        <span style={{ fontSize: 12, color: '#8A837A', borderLeft: '1px solid #DDD9D2', paddingLeft: 12 }}>
          paste any argument — see what it isn&apos;t resolving
        </span>
        {view === 'graph' && (
          <button type="button" onClick={() => { setView('input'); setSelection(null); }}
            style={{ marginLeft: 'auto', fontSize: 12, color: '#8A837A', background: 'transparent', border: '1px solid #DDD9D2', borderRadius: 6, padding: '4px 10px', cursor: 'pointer' }}>
            ← new text
          </button>
        )}
      </div>

      {view === 'input' && (
        <div style={{ padding: '24px 20px', maxWidth: 640, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
          <textarea
            value={inputText}
            onChange={e => {
              setInputText(e.target.value.slice(0, MAX_TEXT_LENGTH));
              setActiveExample(null);
            }}
            maxLength={MAX_TEXT_LENGTH}
            placeholder="Paste any argument — a policy claim, an AI response, a personal decision, a paragraph you're unsure about…"
            style={{ width: '100%', minHeight: 160, padding: '13px', background: '#fff', border: '1px solid #DDD9D2', borderRadius: 8, fontSize: 14, lineHeight: 1.65, color: '#1C1A17', resize: 'vertical', boxSizing: 'border-box', fontFamily: 'inherit', outline: 'none' }}
          />
          {inputText.length > MAX_TEXT_LENGTH * 0.9 && (
            <div style={{ marginTop: 6, fontSize: 11, color: inputText.length >= MAX_TEXT_LENGTH ? '#A04010' : '#8A837A' }}>
              {inputText.length.toLocaleString()} / {MAX_TEXT_LENGTH.toLocaleString()} characters
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 11, color: '#8A837A' }}>Try:</span>
            {[['reg', 'AI regulation'], ['job', 'Personal decision'], ['ai', 'An AI response']].map(([key, label]) => (
              <button key={key} type="button"
                onClick={() => loadExample(key)}
                style={{
                  padding: '5px 11px',
                  background: activeExample === key ? '#FEF6EC' : 'transparent',
                  border: `1px solid ${activeExample === key ? '#BA7517' : '#DDD9D2'}`,
                  borderRadius: 6,
                  fontSize: 12,
                  color: activeExample === key ? '#854F0B' : '#8A837A',
                  cursor: 'pointer',
                }}>
                {label}
              </button>
            ))}
          </div>
          {activeExample && (
            <div style={{ marginTop: 8, fontSize: 12, color: '#854F0B' }}>
              Example loaded — click Map tensions → to see the graph.
            </div>
          )}
          <button type="button" onClick={mapTensions} disabled={!inputText.trim()}
            style={{ marginTop: 16, padding: '11px 24px', background: inputText.trim() ? '#BA7517' : '#C8C3BB', color: '#fff', border: 'none', borderRadius: 6, fontSize: 14, fontWeight: 600, cursor: inputText.trim() ? 'pointer' : 'default' }}>
            Map tensions →
          </button>
          {error && (
            <div style={{ marginTop: 12, fontSize: 13, color: '#A04010', padding: '10px 12px', background: '#FEF0E8', borderRadius: 6, border: '1px solid #F0C4A8' }}>
              {error}
            </div>
          )}
          <div style={{ marginTop: 32, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            {[
              { bg: '#ECEAE4', border: '#B0A89E', label: 'Claim', sub: 'What the text asserts — click any circle' },
              { bg: '#2A2724', border: '#1C1A17', label: 'Assumption (A)', sub: 'Dark circle — "A" marks an unstated premise' },
              { bg: '#D85A30', border: '#D85A30', label: 'Tension', sub: 'Click the edge between conflicting nodes' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: item.bg, border: `1.5px solid ${item.border}`, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>{item.label}</div>
                  <div style={{ fontSize: 11, color: '#8A837A' }}>{item.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'loading' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
          <div style={{ fontSize: 13, color: '#8A837A', letterSpacing: '0.5px' }}>extracting tensions…</div>
          <div style={{ width: 56, height: 2, background: '#DDD9D2', borderRadius: 2, overflow: 'hidden', position: 'relative' }}>
            <div style={{ position: 'absolute', height: '100%', width: '45%', background: '#BA7517', borderRadius: 2, animation: 'shimmer 1.1s ease-in-out infinite' }} />
          </div>
          <style>{`@keyframes shimmer{0%{left:-45%}100%{left:145%}}`}</style>
        </div>
      )}

      {view === 'graph' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
          <div style={{ padding: '7px 20px', borderBottom: '1px solid #DDD9D2', display: 'flex', gap: 14, fontSize: 11, color: '#8A837A', background: '#fff', flexWrap: 'wrap', alignItems: 'center', flexShrink: 0 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#ECEAE4', border: '1.5px solid #B0A89E', flexShrink: 0 }} />
              claim
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#2A2724', border: '1.5px solid #1C1A17', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 7, fontFamily: 'monospace', color: '#F5F3EF', fontWeight: 700 }}>A</span>
              assumption
            </span>
            {[
              { color: '#C0BBB2', dash: 'none', label: 'supports', w: 1.5 },
              { color: '#D85A30', dash: 'none', label: 'contradicts', w: 2 },
              { color: '#C0BBB2', dash: '4,3', label: 'presupposes', w: 1.5 },
            ].map(e => (
              <span key={e.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <svg width="20" height="4"><line x1="0" y1="2" x2="20" y2="2" stroke={e.color} strokeWidth={e.w} strokeDasharray={e.dash} /></svg>
                {e.label}
              </span>
            ))}
            <span style={{ marginLeft: 'auto', color: '#8A837A', fontSize: 11 }}>click nodes or edges to explore</span>
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
            <div
              ref={containerRef}
              style={{
                flex: '1 1 0',
                position: 'relative',
                minHeight: 180,
                overflow: 'hidden',
                touchAction: 'none',
              }}
            >
              <svg ref={svgRef} style={{ display: 'block', width: '100%', height: '100%' }} />
            </div>

            {selection && (() => {
              const nodeMap = Object.fromEntries(graph.nodes.map(n => [n.id, n]));

              const closeBtn = (
                <button onClick={() => setSelection(null)}
                  style={{ background: 'transparent', border: 'none', fontSize: 18, cursor: 'pointer', color: '#8A837A', lineHeight: 1, padding: 0 }}>×</button>
              );

              if (selection.type === 'tension') {
                const t = selection.tension;
                return (
                  <div className="detail-panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#BA7517', letterSpacing: '0.8px', fontWeight: 700 }}>OPEN TENSION</span>
                      {closeBtn}
                    </div>
                    <div className="tension-poles">
                      <div className="tension-pole">{nodeMap[t.pole_a]?.text || t.pole_a}</div>
                      <div className="tension-poles-arrow">⟷</div>
                      <div className="tension-pole">{nodeMap[t.pole_b]?.text || t.pole_b}</div>
                    </div>
                    <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#8A837A', letterSpacing: '0.5px', marginBottom: 5 }}>SHARED ASSUMPTION</div>
                    <div style={{ fontSize: 13, color: '#8A837A', lineHeight: 1.55, padding: '8px 12px', background: '#F5F3EF', borderRadius: 6, marginBottom: 12 }}>
                      {t.shared_assumption}
                    </div>
                    <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#BA7517', letterSpacing: '0.5px', marginBottom: 5 }}>FOR YOU TO ANSWER</div>
                    <div style={{ fontSize: 15, fontStyle: 'italic', lineHeight: 1.65, padding: '11px 14px', borderLeft: '3px solid #BA7517', background: '#F5F3EF', borderRadius: '0 6px 6px 0' }}>
                      {t.open_question}
                    </div>
                  </div>
                );
              }

              if (selection.type === 'node') {
                const n = selection.node;
                const connections = getNodeConnections(graph, n.id);
                const tensions = getNodeTensions(graph, n.id);
                return (
                  <div className="detail-panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#8A837A', letterSpacing: '0.8px', fontWeight: 700 }}>
                        {n.type === 'assumption' ? 'ASSUMPTION' : 'CLAIM'}
                      </span>
                      {closeBtn}
                    </div>
                    <div style={{ fontSize: 15, lineHeight: 1.6, marginBottom: n.type === 'assumption' ? 8 : 14 }}>
                      {n.text}
                    </div>
                    {n.type === 'assumption' && (
                      <div style={{ fontSize: 12, color: '#8A837A', marginBottom: 14, lineHeight: 1.5 }}>
                        The &ldquo;A&rdquo; marks an unstated premise — something the argument depends on but never says outright.
                      </div>
                    )}
                    {connections.length > 0 && (
                      <>
                        <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#8A837A', letterSpacing: '0.5px', marginBottom: 6 }}>CONNECTIONS</div>
                        <ul style={{ margin: '0 0 14px', padding: '0 0 0 18px', fontSize: 13, color: '#5C574F', lineHeight: 1.65 }}>
                          {connections.map((conn, i) => (
                            <li key={i} style={{ marginBottom: 4 }}>{connectionLabel(conn)}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    {tensions.length > 0 && (
                      <>
                        <div style={{ fontSize: 10, fontFamily: 'monospace', color: '#BA7517', letterSpacing: '0.5px', marginBottom: 6 }}>OPEN TENSIONS</div>
                        {tensions.map(t => {
                          const otherId = t.pole_a === n.id ? t.pole_b : t.pole_a;
                          return (
                            <button key={t.id} onClick={() => setSelection({ type: 'tension', tension: t })}
                              style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 8, padding: '9px 12px', background: '#FEF6EC', border: '1px solid #EFC97E', borderRadius: 6, fontSize: 13, color: '#854F0B', cursor: 'pointer', lineHeight: 1.5 }}>
                              ⟷ {nodeMap[otherId]?.text || otherId}
                            </button>
                          );
                        })}
                      </>
                    )}
                  </div>
                );
              }

              if (selection.type === 'edge') {
                const { edge, fromNode, toNode } = selection;
                return (
                  <div className="detail-panel">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#8A837A', letterSpacing: '0.8px', fontWeight: 700 }}>
                        {EDGE_LABELS[edge.type]?.toUpperCase() || edge.type.toUpperCase()}
                      </span>
                      {closeBtn}
                    </div>
                    <div style={{ fontSize: 13, color: '#8A837A', lineHeight: 1.55, marginBottom: 14 }}>
                      {EDGE_HINTS[edge.type]}
                    </div>
                    <div className="tension-poles">
                      <div className="tension-pole">{fromNode?.text || edge.from}</div>
                      <div className="tension-poles-arrow">→</div>
                      <div className="tension-pole">{toNode?.text || edge.to}</div>
                    </div>
                  </div>
                );
              }

              return null;
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
