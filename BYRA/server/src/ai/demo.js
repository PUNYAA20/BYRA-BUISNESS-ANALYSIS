/**
 * BYRA offline demo engine.
 *
 * Produces structured, venture-specific analyses without any AI provider so
 * the whole product works out of the box. Output is deterministic for a given
 * venture (seeded by its content) and follows exactly the same JSON shapes the
 * LLM prompts ask for — see prompts.js.
 */
import { CATEGORIES, CATEGORY_IDS, resolveCategory } from './knowledge.js';

/* ─────────────────────────────── utilities ─────────────────────────────── */
export function hash(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function rng(seed) {
  let a = typeof seed === 'number' ? seed : hash(String(seed));
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const shuffle = (r, arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const pickN = (r, arr, n) => shuffle(r, arr).slice(0, n);
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const between = (r, lo, hi) => Math.round(lo + r() * (hi - lo));
const lc = (s = '') => s.charAt(0).toLowerCase() + s.slice(1);
const uc = (s = '') => s.charAt(0).toUpperCase() + s.slice(1);
const trimDot = (s = '') => s.trim().replace(/[.\s]+$/, '');

export const CURRENCIES = {
  USD: { symbol: '$', rate: 1 },
  INR: { symbol: '₹', rate: 83 },
  EUR: { symbol: '€', rate: 0.92 },
  GBP: { symbol: '£', rate: 0.79 },
};
function niceRound(n) {
  if (n <= 0) return 0;
  const mag = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1);
  return Math.round(n / mag) * mag;
}
const CAPITAL_BASE_USD = { bootstrap: 4000, low: 15000, medium: 60000, high: 250000 };

/* ─────────────────────── venture context enrichment ────────────────────── */
/** Fill gaps in a venture so every generator has rich material to work with. */
export function enrich(v = {}) {
  const catId = resolveCategory(v.category || `${v.name} ${v.description}`);
  const cat = CATEGORIES[catId];
  const r = rng(`${v.name}|${v.description}|${catId}`);
  const seed = pick(r, cat.seeds);
  const name = (v.name || 'Your venture').trim();
  const audience = (v.audience || pick(r, cat.audiences)).trim();
  const problem = trimDot(v.problem || seed.p);
  const solution = trimDot(v.solution || v.description || seed.s);
  // The concept is the "what", without a trailing "for <audience>" (templates add that).
  const concept = trimDot(v.tagline || v.description?.split(/[.!?]/)[0] || seed.c)
    .replace(/\s+for\s+.+$/i, '')          // templates add "for <audience>" themselves
    .replace(/^(a|an|the)\s+/i, '')         // templates add their own article
    || seed.c;
  const currency = CURRENCIES[v.currency] ? v.currency : 'USD';
  const capital = CAPITAL_BASE_USD[v.capital] ? v.capital : 'low';
  return {
    ...v, name, audience, problem, solution, concept, currency, capital, catId, cat,
    usp: trimDot(v.usp || `a focused, ${pick(r, ['affordable', 'mobile-first', 'personalised', 'community-driven', 'trust-first'])} take on ${lc(seed.c)}`),
    format: v.format || 'online',
    r,
  };
}
const money = (ctx, usd) => niceRound(usd * CURRENCIES[ctx.currency].rate);

/* ───────────────────────────── idea generator ──────────────────────────── */
const TWISTS = [
  { key: 'core', adj: '', note: '' },
  { key: 'sub', adj: 'Subscription-based', note: 'Sold on a simple monthly subscription for predictable revenue.' },
  { key: 'ai', adj: 'AI-assisted', note: 'Uses AI to personalise the experience and cut operating costs.' },
  { key: 'community', adj: 'Community-led', note: 'Grows through a community of users who refer and support each other.' },
  { key: 'local', adj: 'Hyperlocal', note: 'Starts in one neighbourhood or city and expands cluster by cluster.' },
  { key: 'b2b', adj: 'White-label B2B', note: 'Licensed to businesses that offer it under their own brand.' },
  { key: 'premium', adj: 'Premium concierge', note: 'A high-touch, premium version for customers who value convenience.' },
  { key: 'franchise', adj: 'Franchise-ready', note: 'Designed as a repeatable unit that partners can replicate.' },
];

function makeName(r, cat, used) {
  for (let i = 0; i < 40; i++) {
    const n = pick(r, cat.prefixes) + pick(r, cat.suffixes);
    if (!used.has(n)) { used.add(n); return n; }
  }
  const n = `${pick(r, cat.prefixes)}${pick(r, cat.suffixes)}${used.size}`;
  used.add(n);
  return n;
}

export function generateIdeas(params = {}) {
  const count = clamp(Number(params.count) || 10, 1, 100);
  const wanted = params.category && params.category !== 'any' ? [resolveCategory(params.category)] : CATEGORY_IDS;
  const r = rng(`${JSON.stringify(params)}|${params.nonce || ''}`);
  const used = new Set();
  const capital = CAPITAL_BASE_USD[params.capital] ? params.capital : 'low';
  const format = params.format || 'online';
  const team = params.team || 'solo';
  const technical = params.technical || 'any';

  // Build a pool of (category, seed, twist, audience) combos, then take `count`.
  const pool = [];
  for (const id of wanted) {
    const cat = CATEGORIES[id];
    cat.seeds.forEach((seed, si) => {
      TWISTS.forEach((tw, ti) => {
        cat.audiences.forEach((aud, ai) => pool.push({ id, cat, seed, tw, aud, order: ti * 100 + ai * 10 + si + r() }));
      });
    });
  }
  pool.sort((a, b) => a.order - b.order);
  // Prefer variety: first pass distinct seeds, then the rest.
  const seen = new Set();
  const firstPass = [], rest = [];
  for (const p of pool) {
    const k = `${p.id}:${p.seed.c}`;
    (seen.has(k) ? rest : firstPass).push(p);
    seen.add(k);
  }
  const chosen = [...shuffle(r, firstPass), ...shuffle(r, rest)].slice(0, count);

  return chosen.map((p, i) => {
    const ir = rng(`${p.seed.c}|${p.tw.key}|${p.aud}|${i}|${params.nonce || ''}`);
    const name = makeName(ir, p.cat, used);
    const concept = `${p.tw.adj ? `${p.tw.adj} ` : ''}${p.tw.adj ? lc(p.seed.c) : uc(p.seed.c)}`;
    const capitalUSD = CAPITAL_BASE_USD[capital];
    const difficulty = clamp(Math.round(2 + ir() * 2 + (p.tw.key === 'ai' ? 1 : 0) - (technical === 'non-technical' ? 0.5 : 0)), 1, 5);
    const potential = clamp(between(ir, 58, 90) + (p.tw.key === 'sub' || p.tw.key === 'b2b' ? 3 : 0), 0, 96);
    const revenue = pickN(ir, p.cat.revenue, 2);
    return {
      id: `idea-${hash(name + i)}`,
      name,
      tagline: `${concept} for ${lc(p.aud)}`,
      category: p.id,
      categoryLabel: p.cat.label,
      concept,
      description: `${name} is a ${lc(concept)} built for ${lc(p.aud)}. ${p.seed.s}${p.tw.note ? ` ${p.tw.note}` : ''}`,
      problem: p.seed.p,
      solution: p.seed.s,
      audience: p.aud,
      customers: [p.aud, ...pickN(ir, p.cat.audiences.filter((a) => a !== p.aud), 2)],
      revenue,
      marketOpportunity: `${p.cat.industry} is growing, driven by ${lc(pick(ir, p.cat.trends))}. ${p.aud} are under-served by today’s options.`,
      usp: `${pick(ir, ['The only', 'A rare', 'A purpose-built'])} ${lc(concept)} designed specifically around ${lc(p.aud)}${format === 'offline' ? ', delivered in person' : format === 'hybrid' ? ', online and in person' : ', fully online'}.`,
      format,
      capital,
      startingCost: money({ currency: params.currency || 'USD' }, capitalUSD * (0.6 + ir() * 0.8)),
      currency: CURRENCIES[params.currency] ? params.currency : 'USD',
      team,
      difficulty,
      potential,
      tags: [p.cat.label, p.tw.adj || 'Core model', format === 'offline' ? 'Offline' : format === 'hybrid' ? 'Hybrid' : 'Online'],
    };
  });
}

/* ───────────────────────────────── validation ──────────────────────────── */
export function validation(v) {
  const x = enrich(v);
  const r = rng(`val|${x.name}|${x.description}`);
  const detail = (v.description || '').length;
  const has = (f) => Boolean(v[f] && String(v[f]).trim().length > 8);
  const clarity = Math.round(clamp(52 + Math.min(28, detail / 12) + (has('problem') ? 10 : 0) + between(r, -4, 6), 35, 95));
  const need = clamp(between(r, 60, 84) + (has('audience') ? 5 : 0), 40, 95);
  const technical = clamp(between(r, 58, 88) - (x.catId === 'ai' ? 6 : 0), 35, 95);
  const operational = clamp(between(r, 55, 85) - (x.format === 'offline' ? 6 : 0), 35, 95);
  const financial = clamp(between(r, 50, 80) + (x.capital === 'high' ? 6 : x.capital === 'bootstrap' ? -6 : 0), 30, 95);
  const market = clamp(between(r, 56, 86), 35, 95);
  const differentiation = clamp(between(r, 48, 80) + (has('usp') ? 8 : 0), 30, 95);
  const overall = Math.round(clarity * 0.15 + need * 0.2 + technical * 0.12 + operational * 0.12 + financial * 0.13 + market * 0.15 + differentiation * 0.13);
  const verdict = overall >= 78 ? 'Strong potential' : overall >= 66 ? 'Promising — refine before launch' : overall >= 55 ? 'Viable with significant changes' : 'High risk in current form';
  const status = (s) => (s >= 72 ? 'pass' : s >= 58 ? 'partial' : 'fail');

  return {
    summary: `${x.name} addresses a real pain point for ${lc(x.audience)}: ${lc(x.problem)}. The concept is ${overall >= 66 ? 'promising' : 'workable'}, with the strongest signals in ${need >= market ? 'market need' : 'market attractiveness'} and the main open question around ${differentiation < financial ? 'differentiation from existing options' : 'financial sustainability at small scale'}.`,
    verdict,
    concept: {
      product: uc(x.concept),
      problem: `${x.problem}.`,
      customers: x.audience,
      solution: `${x.solution}.`,
      value: `Saves ${lc(x.audience)} time and money while giving them a more reliable, ${pick(r, ['convenient', 'transparent', 'personalised', 'affordable'])} experience.`,
    },
    scores: { problemClarity: clarity, marketNeed: need, technical, operational, financial, market, differentiation, overall },
    problemSolution: [
      { check: 'Problem is clearly defined', status: status(clarity), note: clarity >= 72 ? 'The pain point and who feels it are specific.' : 'Describe who feels the problem, how often, and what it costs them.' },
      { check: 'Solution directly addresses the problem', status: status((clarity + technical) / 2), note: 'The core offer maps to the stated pain; confirm the “must-have” feature with 10–15 customer interviews.' },
      { check: 'Offers practical, everyday value', status: status(need), note: `Value is strongest if ${lc(x.audience)} face the problem weekly or more.` },
      { check: 'Differentiated from alternatives', status: status(differentiation), note: differentiation >= 72 ? 'Clear angle versus incumbents.' : `Incumbents such as ${x.cat.direct[0].name} cover similar ground — sharpen the niche.` },
      { check: 'Evidence of customer demand', status: status(need - 8), note: 'Demand is plausible but unproven — run a landing-page or pre-order test.' },
    ],
    marketNeed: `${x.cat.industry} is growing, helped by ${lc(x.cat.trends[0])} and ${lc(x.cat.trends[1])}. ${x.audience} currently rely on ${lc(x.cat.indirect[0].desc)} or ${x.cat.direct[0].name}, which leaves room for a more focused offer.`,
    feasibility: [
      { area: 'Technical', score: technical, note: technical >= 70 ? 'Buildable with off-the-shelf tools; an MVP is achievable in 6–10 weeks.' : 'Requires specialised capability — consider a technical co-founder or partner.' },
      { area: 'Operational', score: operational, note: x.format === 'offline' ? 'Physical operations add complexity; start in a single location.' : 'Lean operations are possible; automate onboarding and support early.' },
      { area: 'Financial', score: financial, note: financial >= 70 ? 'Starting costs look manageable relative to revenue potential.' : 'Unit economics are tight — validate willingness to pay before scaling spend.' },
      { area: 'Market', score: market, note: 'Target customers are reachable through digital channels and partnerships.' },
    ],
    strengths: [
      `Clear, relatable problem for ${lc(x.audience)}`,
      `Rides a strong tailwind: ${lc(x.cat.trends[0])}`,
      `Can start lean with a focused MVP`,
      `Multiple revenue options (${x.cat.revenue.slice(0, 2).map(lc).join(', ')})`,
    ],
    improvements: [
      'Narrow the first customer segment to one specific, reachable niche',
      'Quantify the problem — time or money lost per customer per month',
      'Define a single “hero” feature for the first release',
      'Test pricing with real customers before building more features',
    ],
    risks: [
      { risk: `Established players (${x.cat.direct[0].name}, ${x.cat.direct[1].name}) could copy the feature`, severity: differentiation < 65 ? 'high' : 'medium', mitigation: 'Build defensibility through niche focus, community and data.' },
      { risk: 'Customer acquisition costs may be higher than expected', severity: 'medium', mitigation: 'Prioritise referral loops and partnerships over paid ads early on.' },
      { risk: 'Slow adoption if behaviour change is required', severity: x.catId === 'agri' || x.catId === 'social' ? 'high' : 'medium', mitigation: 'Reduce onboarding friction and offer an assisted first experience.' },
      { risk: 'Regulatory or compliance requirements', severity: ['health', 'fintech'].includes(x.catId) ? 'high' : 'low', mitigation: 'Get early legal advice and design for compliance from day one.' },
    ],
    recommendations: [
      { title: 'Run 15 problem interviews this month', detail: `Speak with ${lc(x.audience)} to confirm how often the problem occurs and what they pay today.` },
      { title: 'Launch a smoke-test landing page', detail: 'Describe the offer, add a pre-order or wait-list button, and measure conversion from a small ad budget.' },
      { title: 'Build a concierge MVP', detail: 'Deliver the service manually for the first 10–20 customers before automating anything.' },
      { title: 'Choose one pricing model to test', detail: `Start with ${lc(x.cat.revenue[0])} and track willingness to pay.` },
    ],
    disclaimer: 'Scores are indicative assessments to guide your thinking, not scientific predictions of success.',
  };
}

/* ─────────────────────────────────── SWOT ──────────────────────────────── */
export function swot(v) {
  const x = enrich(v);
  const r = rng(`swot|${x.name}`);
  const t = shuffle(r, x.cat.trends);
  const comp = x.cat.direct;
  return {
    summary: `${x.name} has a focused proposition and favourable tailwinds, but must overcome limited brand recognition and early-stage resource constraints while competing with players like ${comp[0].name}.`,
    strengths: [
      { point: 'Focused value proposition', detail: `Built specifically for ${lc(x.audience)}, rather than a generic audience.` },
      { point: 'Lean, low-overhead model', detail: `${x.format === 'offline' ? 'A small physical footprint' : 'A digital-first model'} keeps fixed costs low in the early stage.` },
      { point: 'Speed and agility', detail: 'Can iterate on customer feedback far faster than incumbents.' },
      { point: 'Distinctive angle', detail: `${uc(x.usp)}.` },
    ],
    weaknesses: [
      { point: 'Limited starting capital', detail: 'Restricts marketing reach and hiring in the first year.' },
      { point: 'Low brand recognition', detail: 'New brands need time and proof to earn customer trust.' },
      { point: 'Small founding team', detail: 'Key-person dependency and limited bandwidth across functions.' },
      { point: 'Unproven unit economics', detail: 'Customer acquisition cost and lifetime value are still assumptions.' },
    ],
    opportunities: [
      { point: uc(t[0]), detail: `Creates fresh demand that ${x.name} can capture early.` },
      { point: uc(t[1]), detail: 'Lowers the cost of reaching and serving customers.' },
      { point: 'Untapped adjacent segments', detail: `Expand from ${lc(x.audience)} to ${lc(x.cat.audiences.find((a) => a !== x.audience) || 'adjacent customer groups')}.` },
      { point: 'Strategic partnerships', detail: 'Co-marketing with complementary brands or institutions for faster distribution.' },
    ],
    threats: [
      { point: 'Incumbent response', detail: `${comp[0].name} or ${comp[1].name} could launch a similar feature.` },
      { point: 'Shifting customer preferences', detail: 'Expectations change quickly; the product must keep evolving.' },
      { point: 'Regulatory change', detail: `${uc(t[3] || 'New regulation')} could raise compliance costs.` },
      { point: 'Economic slowdown', detail: 'Tighter budgets can delay purchases of non-essential products.' },
    ],
    strategies: {
      so: [`Use the focused proposition to ride “${lc(t[0])}” and become the go-to brand for ${lc(x.audience)}.`, 'Turn early agility into partnerships that larger players are too slow to sign.'],
      wo: ['Use partnerships to offset limited marketing budget and build trust quickly.', 'Apply for grants, incubators or accelerator programmes to extend runway.'],
      st: ['Build switching costs through community, data and service quality before incumbents react.', 'Design compliance into the product early to turn regulation into a moat.'],
      wt: ['Keep burn low and validate unit economics before scaling.', 'Diversify revenue streams so one shock doesn’t stall the business.'],
    },
  };
}

/* ─────────────────────────────── market analysis ───────────────────────── */
export function market(v) {
  const x = enrich(v);
  const r = rng(`mkt|${x.name}`);
  const tamUSD = x.cat.tamBn * 1e9 * (0.04 + r() * 0.06);
  const samUSD = tamUSD * (0.04 + r() * 0.05);
  const somUSD = samUSD * (0.01 + r() * 0.02);
  const segs = [x.audience, ...x.cat.audiences.filter((a) => a !== x.audience)].slice(0, 3);
  const shares = [between(r, 42, 55), between(r, 22, 32)];
  shares.push(100 - shares[0] - shares[1]);
  const ages = ['18–24', '22–35', '25–40', '30–50', '35–60'];
  const incomes = ['Lower-middle income', 'Middle income', 'Upper-middle income', 'Business budget (SME)'];
  const pos = x.cat.direct.map((c) => ({ name: c.name, x: between(r, 35, 92), y: between(r, 15, 70) }));
  return {
    industry: x.cat.industry,
    category: x.cat.label,
    summary: `${x.name} sits in ${x.cat.industry}, a market shaped by ${lc(x.cat.trends[0])}. The most attractive entry point is ${lc(x.audience)}, who are under-served by broad, generic offerings.`,
    size: {
      currency: x.currency,
      tam: { value: money(x, tamUSD), label: 'Total addressable market', note: `Annual spend on ${lc(x.cat.label)} solutions in the relevant geography.` },
      sam: { value: money(x, samUSD), label: 'Serviceable available market', note: `The slice reachable with a ${x.format} model focused on ${lc(x.audience)}.` },
      som: { value: money(x, somUSD), label: 'Serviceable obtainable market', note: 'A realistic 3-year capture with focused execution.' },
      disclaimer: 'Indicative, top-down estimates for planning only. Validate with industry reports and primary research.',
    },
    segments: segs.map((name, i) => ({
      name,
      share: shares[i],
      age: pick(r, ages),
      location: pick(r, ['Metro cities', 'Tier-1 and tier-2 cities', 'Tier-2/3 towns', 'Urban and semi-urban areas']),
      income: pick(r, incomes),
      profession: name,
      interests: pickN(r, ['convenience', 'saving money', 'quality', 'sustainability', 'self-improvement', 'trusted brands', 'technology'], 3),
      behaviour: pick(r, ['Researches online before buying', 'Buys on recommendation from peers', 'Price-sensitive, compares options', 'Values speed and convenience over price']),
      needs: pick(r, ['A reliable, affordable option they can trust', 'Less time spent on routine tasks', 'Personalised guidance', 'Transparent pricing and quality']),
    })),
    problems: [
      { problem: uc(x.problem), intensity: between(r, 74, 92) },
      { problem: 'Existing options are expensive or one-size-fits-all', intensity: between(r, 60, 82) },
      { problem: 'Hard to find trustworthy, consistent quality', intensity: between(r, 55, 78) },
      { problem: 'Too much time and effort required today', intensity: between(r, 50, 75) },
    ],
    opportunities: [
      { title: 'Under-served niche', detail: `${x.audience} are not the primary focus of ${x.cat.direct[0].name} or ${x.cat.direct[1].name}.` },
      { title: 'Digital adoption', detail: 'Customers are increasingly comfortable discovering and paying for services online.' },
      { title: 'Bundling and upsell', detail: 'Add complementary services once trust is earned to raise lifetime value.' },
    ],
    trends: x.cat.trends.slice(0, 4).map((t, i) => ({ trend: t, impact: i < 2 ? 'high' : 'medium', detail: i === 0 ? 'Expands the pool of customers actively looking for solutions.' : i === 1 ? 'Reduces cost to deliver and makes new models viable.' : 'Shapes product requirements and positioning over the next 2–3 years.' })),
    entry: [
      { phase: 'Validate', timeframe: 'Months 0–3', actions: ['Customer interviews and landing-page test', 'Concierge MVP with 10–20 users', 'Lock in the hero use-case'] },
      { phase: 'Launch', timeframe: 'Months 3–9', actions: [`Launch to ${lc(x.audience)} in one city or channel`, 'Referral programme and content marketing', 'First 2–3 distribution partnerships'] },
      { phase: 'Scale', timeframe: 'Months 9–24', actions: ['Expand to adjacent segments', 'Automate operations and support', 'Raise growth capital if unit economics hold'] },
    ],
    positioning: {
      statement: `For ${lc(x.audience)} who struggle because ${lc(x.problem)}, ${x.name} is a ${lc(x.concept)} that ${lc(x.solution)}. Unlike ${x.cat.direct[0].name}, it is built specifically for this audience.`,
      xAxis: 'Price',
      yAxis: 'Specialisation for the target audience',
      points: [...pos, { name: x.name, x: between(r, 25, 45), y: between(r, 78, 92), you: true }],
    },
  };
}

/* ───────────────────────────── competitor analysis ─────────────────────── */
export function competitors(v) {
  const x = enrich(v);
  const r = rng(`comp|${x.name}`);
  const features = ['Tailored to our target audience', 'Affordable entry price', 'Personalised experience', 'Mobile-first', 'Human support', 'Local / regional focus', 'Integrations & partnerships'];
  const level = () => pick(r, ['yes', 'partial', 'no']);
  const direct = x.cat.direct.map((c, i) => ({
    name: c.name,
    description: c.desc,
    offering: c.desc,
    customers: pick(r, x.cat.audiences),
    pricing: c.pricing,
    model: c.model,
    positioning: pick(r, ['Broad, mass-market leader', 'Premium, brand-led', 'Scale and convenience', 'Feature-rich platform']),
    strengths: pickN(r, ['Strong brand recognition', 'Large existing user base', 'Deep funding', 'Wide distribution', 'Mature product', 'Network effects'], 2),
    weaknesses: pickN(r, ['Generic, not tailored to niches', 'Higher price point', 'Slow to ship niche features', 'Impersonal support', 'Complex onboarding'], 2),
    threat: i === 0 ? 'high' : i === 1 ? 'medium' : pick(r, ['medium', 'low']),
  }));
  const indirect = x.cat.indirect.map((c) => ({ name: c.name, description: c.desc, pricing: c.pricing, model: c.model, why: 'Customers use this today to solve the same problem.' }));
  const rows = [
    { name: x.name, you: true, values: features.map((_, i) => (i < 5 ? 'yes' : 'partial')) },
    ...direct.map((d, di) => ({ name: d.name, values: features.map((_, i) => (i === 0 ? 'no' : i === 4 && di === 0 ? 'partial' : level())) })),
  ];
  return {
    summary: `${x.name} competes with established platforms like ${direct[0].name} and ${direct[1].name}, and with informal alternatives such as ${lc(indirect[0].name)}. Incumbents win on scale and brand; ${x.name} can win on focus, experience and price for ${lc(x.audience)}.`,
    direct,
    indirect,
    matrix: { features, rows },
    advantages: [`Purpose-built for ${lc(x.audience)}`, 'Faster iteration and closer customer relationships', 'Lower cost base enables competitive pricing', 'Room to build a community-led brand'],
    disadvantages: ['Smaller budget for marketing and talent', 'No existing user base or network effects yet', 'Less brand trust than established names', 'Fewer integrations and partnerships at launch'],
    gaps: [
      { gap: 'Niche-specific experience', detail: `Major players serve everyone; few design around ${lc(x.audience)}.` },
      { gap: 'Affordable, transparent pricing', detail: 'Customers report confusing tiers and hidden fees from incumbents.' },
      { gap: 'Human, guided onboarding', detail: 'First-time users want help, not just self-serve software.' },
    ],
    differentiation: [
      { title: 'Own the niche', detail: `Be the obvious choice for ${lc(x.audience)} rather than one of many general options.` },
      { title: 'Experience over features', detail: 'Win with simplicity, speed and support rather than feature count.' },
      { title: 'Community and trust', detail: 'Testimonials, referrals and user community as a moat incumbents can’t buy.' },
      { title: 'Pricing innovation', detail: 'A freemium or pay-as-you-go entry point that lowers the barrier to try.' },
    ],
    disclaimer: 'Competitors are suggested from general category knowledge. Verify current offerings and pricing before relying on them.',
  };
}

/* ────────────────────────────── financial model ────────────────────────── */
export function financialModel(x) {
  const r = rng(`fin|${x.name}|${x.capital}`);
  const initialUSD = CAPITAL_BASE_USD[x.capital] * (0.85 + r() * 0.3);
  const opexUSD = initialUSD * (0.09 + r() * 0.04);
  const startRevUSD = opexUSD * (0.08 + r() * 0.06);
  const growth = 1.11 + r() * 0.05;
  const months = [];
  let breakEven = null;
  for (let m = 1; m <= 36; m++) {
    const rev = startRevUSD * growth ** (m - 1);
    const exp = opexUSD * 1.025 ** (m - 1);
    months.push({ m, rev, exp });
    if (!breakEven && rev >= exp) breakEven = m;
  }
  const years = [1, 2, 3].map((y) => {
    const slice = months.slice((y - 1) * 12, y * 12);
    return { year: y, revenue: money(x, slice.reduce((s, d) => s + d.rev, 0)), expenses: money(x, slice.reduce((s, d) => s + d.exp, 0)) };
  });
  const breakdownPct = [['Product development', 0.32], ['Marketing & launch', 0.24], ['Operations & equipment', 0.18], ['Legal, registration & admin', 0.08], ['Working capital buffer', 0.18]];
  return {
    currency: x.currency,
    initialInvestment: money(x, initialUSD),
    breakdown: breakdownPct.map(([item, p]) => ({ item, amount: money(x, initialUSD * p) })),
    monthlyOpex: money(x, opexUSD),
    pricing: `${uc(x.cat.revenue[0])}; entry tier priced to undercut ${x.cat.direct[0].name} for ${lc(x.audience)}.`,
    years,
    breakEvenMonth: breakEven || 36,
    assumptions: [
      `Month-on-month revenue growth of about ${Math.round((growth - 1) * 100)}% in the first three years`,
      'Operating costs grow ~2.5% per month as the team and marketing scale',
      'No external funding assumed beyond the initial investment',
      'Figures are illustrative — replace with your own costs and prices',
    ],
  };
}

/* ─────────────────────────────── business plan ─────────────────────────── */
export function plan(v, prior = {}) {
  const x = enrich(v);
  const r = rng(`plan|${x.name}`);
  const fin = financialModel(x);
  const comp = prior.competitors?.direct?.slice(0, 2).map((c) => c.name) || x.cat.direct.slice(0, 2).map((c) => c.name);
  return {
    executiveSummary: `${x.name} is a ${lc(x.concept)} for ${lc(x.audience)}. ${uc(x.problem)}. ${x.name} solves this: ${lc(x.solution)}. Operating in ${x.cat.industry}, the business will launch with a focused MVP, grow through referrals and partnerships, and earn revenue through ${lc(x.cat.revenue[0])}. With an initial investment of ${fin.currency} ${fin.initialInvestment.toLocaleString('en-US')}, the model targets break-even around month ${fin.breakEvenMonth}.`,
    description: {
      name: x.name,
      industry: x.cat.industry,
      mission: `To give ${lc(x.audience)} a ${lc(x.concept)} they can rely on — simple, affordable and trustworthy.`,
      vision: `To become the most trusted ${lc(x.cat.label)} brand for ${lc(x.audience)} within five years.`,
      objectives: ['Validate demand with 100 paying customers in year one', `Reach break-even by month ${fin.breakEvenMonth}`, 'Build three strategic distribution partnerships', 'Maintain customer satisfaction above 4.5 / 5'],
      usp: uc(x.usp),
    },
    problem: `${uc(x.problem)}. Current alternatives such as ${comp.join(' and ')} are built for broad audiences and leave ${lc(x.audience)} with generic, costly or inconvenient options.`,
    solution: `${uc(x.solution)}. The experience is designed around the specific needs, budgets and habits of ${lc(x.audience)}.`,
    products: [
      { name: `${x.name} Core`, description: 'The main offering that solves the primary problem.', features: ['Fast, guided onboarding', 'Core workflow for the hero use-case', 'Mobile-friendly access'] },
      { name: `${x.name} Plus`, description: 'Premium tier for power users.', features: ['Personalisation and advanced options', 'Priority human support', 'Insights and reporting'] },
      { name: 'Partner programme', description: 'Offering for institutions and partners.', features: ['Bulk / team access', 'Co-branding', 'Dedicated account management'] },
    ],
    market: {
      audience: x.audience,
      summary: prior.market?.summary || `${x.audience} form the beachhead segment; adjacent groups such as ${lc(x.cat.audiences.find((a) => a !== x.audience) || '')} follow. Demand is supported by ${lc(x.cat.trends[0])}.`,
    },
    competition: prior.competitors?.summary || `Key competitors include ${x.cat.direct.map((c) => c.name).slice(0, 3).join(', ')}. ${x.name} differentiates through niche focus, experience and pricing.`,
    marketing: [
      { channel: 'Social media & content', tactic: 'Short-form educational content showing the problem and solution', budgetShare: 25 },
      { channel: 'Referral programme', tactic: 'Reward existing customers for every successful referral', budgetShare: 15 },
      { channel: 'Search & SEO', tactic: 'Rank for problem-focused searches with helpful guides', budgetShare: 15 },
      { channel: 'Partnerships', tactic: `Co-marketing with organisations that already serve ${lc(x.audience)}`, budgetShare: 20 },
      { channel: 'Digital advertising', tactic: 'Small, tightly targeted campaigns to test messaging', budgetShare: 15 },
      { channel: 'Influencers & community', tactic: 'Micro-influencers and community events', budgetShare: 10 },
    ],
    operations: {
      resources: ['Cloud tools and core product platform', x.format === 'offline' ? 'A small physical location and equipment' : 'Lightweight equipment and software subscriptions', 'Payment, accounting and CRM tools'],
      processes: ['Customer onboarding and support', 'Product development in two-week sprints', 'Weekly metrics review and customer feedback loop', 'Vendor and partner management'],
      staffing: [
        { role: 'Founder / CEO', count: 1, when: 'Month 0' },
        { role: 'Product & tech lead', count: 1, when: 'Month 0' },
        { role: 'Operations & support', count: between(r, 1, 2), when: 'Month 4' },
        { role: 'Growth / marketing', count: 1, when: 'Month 6' },
      ],
      milestones: [
        { quarter: 'Q1', milestone: 'MVP live with first 20 customers' },
        { quarter: 'Q2', milestone: 'Product–market fit signals; 100 customers' },
        { quarter: 'Q3', milestone: 'First partnerships signed; referral engine running' },
        { quarter: 'Q4', milestone: `Expansion into a second segment or city` },
      ],
    },
    revenue: x.cat.revenue.map((m, i) => ({ model: m, detail: i === 0 ? 'Primary revenue stream from launch.' : i === 1 ? 'Introduced once the core offer is validated.' : 'Longer-term stream as the customer base grows.' })),
    financials: fin,
    risks: [
      { category: 'Market', risk: 'Slower-than-expected adoption', mitigation: 'Validate before scaling; adjust messaging and pricing quickly.' },
      { category: 'Competitive', risk: `${comp[0]} launches a similar offering`, mitigation: 'Deepen niche focus and community; move fast.' },
      { category: 'Financial', risk: 'Runway runs short before break-even', mitigation: 'Keep burn low, pursue grants and early revenue.' },
      { category: 'Operational', risk: 'Quality slips as volume grows', mitigation: 'Document processes and automate early.' },
    ],
    growth: [
      { phase: 'Year 1 — Prove', detail: 'Win the beachhead segment and refine the product.' },
      { phase: 'Year 2 — Expand', detail: 'Add adjacent segments, geographies and the premium tier.' },
      { phase: 'Year 3 — Scale', detail: 'Platform partnerships, B2B offering and potential growth funding.' },
    ],
  };
}

/* ───────────────────────────────── pitch deck ──────────────────────────── */
export function pitch(v, prior = {}) {
  const x = enrich(v);
  const mk = prior.market || market(v);
  const cp = prior.competitors || competitors(v);
  const pl = prior.plan || plan(v, prior);
  const fin = pl.financials || financialModel(x);
  const ask = niceRound(fin.initialInvestment * 1.5);
  const sym = CURRENCIES[x.currency].symbol;
  const fmt = (n) => `${sym}${compact(n, x.currency)}`;
  return {
    theme: 'midnight',
    slides: [
      { type: 'title', title: x.name, subtitle: uc(x.concept), bullets: [], notes: 'Introduce yourself and the one-line pitch.' },
      { type: 'problem', title: 'The problem', subtitle: `${x.audience} are stuck`, bullets: [uc(x.problem), 'Current options are generic, costly or inconvenient', 'The cost: lost time, money and trust'], stat: { value: `${mk.problems?.[0]?.intensity || 80}%`, label: 'pain intensity reported in early research (indicative)' }, notes: 'Tell a short story about one real customer.' },
      { type: 'solution', title: 'Our solution', subtitle: x.name, bullets: [uc(x.solution), uc(x.usp), 'Simple to start, valuable from day one'], notes: 'Show, don’t tell — demo if you can.' },
      { type: 'product', title: 'Product', subtitle: 'How it works', bullets: (pl.products || []).slice(0, 3).map((p) => `${p.name} — ${p.description}`), notes: 'Walk through the hero use-case.' },
      { type: 'market', title: 'Market opportunity', subtitle: mk.industry, bullets: [`TAM ${fmt(mk.size.tam.value)}`, `SAM ${fmt(mk.size.sam.value)}`, `SOM ${fmt(mk.size.som.value)}`], stat: { value: fmt(mk.size.som.value), label: '3-year obtainable market' }, notes: 'Explain how you calculated the numbers.' },
      { type: 'competition', title: 'Competition', subtitle: 'Where we win', bullets: [...cp.direct.slice(0, 3).map((c) => `${c.name}: ${c.weaknesses[0].toLowerCase()}`), `${x.name}: ${cp.advantages[0].toLowerCase()}`], notes: 'Be respectful of competitors; focus on the gap.' },
      { type: 'model', title: 'Business model', subtitle: 'How we make money', bullets: (pl.revenue || []).slice(0, 3).map((r) => r.model), notes: 'Mention pricing and margins.' },
      { type: 'gtm', title: 'Go-to-market', subtitle: 'How we reach customers', bullets: (pl.marketing || []).slice(0, 4).map((m) => `${m.channel} — ${m.tactic}`), notes: 'Explain the first 100 customers plan.' },
      { type: 'financials', title: 'Financial overview', subtitle: '3-year projection (illustrative)', bullets: fin.years.map((y) => `Year ${y.year}: revenue ${fmt(y.revenue)} · costs ${fmt(y.expenses)}`), stat: { value: `Month ${fin.breakEvenMonth}`, label: 'projected break-even' }, chart: fin.years, notes: 'State key assumptions clearly.' },
      { type: 'growth', title: 'Roadmap & growth', subtitle: 'Execution plan', bullets: (pl.growth || []).map((g) => `${g.phase}: ${g.detail}`), notes: 'Tie milestones to the use of funds.' },
      { type: 'team', title: 'Team', subtitle: 'Who is building this', bullets: ['Founder — vision, sales and partnerships', 'Product & tech lead — builds the platform', 'Advisors — domain experts in ' + lc(x.cat.label)], notes: 'Replace with real names, photos and credentials.' },
      { type: 'ask', title: 'The ask', subtitle: `Raising ${fmt(ask)}`, bullets: ['40% product development', '30% marketing & growth', '20% operations & team', '10% buffer'], stat: { value: fmt(ask), label: `to reach break-even (~month ${fin.breakEvenMonth})` }, notes: 'Say exactly what milestones this money unlocks.' },
      { type: 'closing', title: 'Thank you', subtitle: `${x.name} — ${lc(x.concept)}`, bullets: ['hello@' + x.name.toLowerCase().replace(/[^a-z0-9]/g, '') + '.com'], notes: 'Invite questions.' },
    ],
  };
}
function compact(n, currency) {
  if (currency === 'INR') {
    if (n >= 1e12) return `${+(n / 1e12).toFixed(1)} L Cr`;
    if (n >= 1e7) return n >= 1e9 ? `${Math.round(n / 1e7).toLocaleString('en-IN')} Cr` : `${+(n / 1e7).toFixed(1)} Cr`;
    if (n >= 1e5) return `${+(n / 1e5).toFixed(1)} L`;
  }
  if (n >= 1e12) return `${+(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `${+(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${+(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${+(n / 1e3).toFixed(1)}K`;
  return String(n);
}

/* ─────────────────────────────── mentor chat ───────────────────────────── */
const INTENTS = [
  ['greet', /^(hi|hey|hello|namaste|yo)\b|how are you/],
  ['pricing', /pric|charge|how much|subscription|fee/],
  ['marketing', /market(ing)?|customers?|acquire|acquisition|promot|advertis|social media|grow(th)?|users?/],
  ['funding', /fund|invest|raise|vc|angel|seed|grant|loan/],
  ['validate', /validat|mvp|test|prototype|proof|demand|interview/],
  ['competition', /compet|rival|differentiat|moat|copy/],
  ['revenue', /revenue|business model|monetis|monetiz|make money|profit/],
  ['team', /team|hire|hiring|co-?founder|recruit/],
  ['legal', /legal|regist|incorporat|licen|gst|tax|compliance|trademark/],
  ['finance', /budget|cost|expense|cash|break.?even|financ|burn|runway/],
  ['brand', /name|brand|logo|tagline/],
];

export function chatReply(messages = [], v = null) {
  const last = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const q = last.toLowerCase();
  const intent = INTENTS.find(([, re]) => re.test(q))?.[0] || 'general';
  const x = v ? enrich(v) : null;
  const who = x ? x.name : 'your startup';
  const aud = x ? lc(x.audience) : 'your target customers';
  const comp = x ? x.cat.direct[0].name : 'the biggest incumbent';
  const R = {
    greet: `Hi! I’m your BYRA mentor. ${x ? `I can see you’re working on **${x.name}** — ${lc(x.concept)}.` : 'Tell me about the business you’re building.'}\n\nI can help with:\n- **Validating** the idea and designing an MVP\n- **Pricing**, revenue models and finances\n- **Marketing** and finding your first customers\n- **Funding**, pitching and competition\n\nWhat’s on your mind?`,
    pricing: `### Pricing ${who}\n\nStart from **value**, not cost. Ask: what does the problem cost ${aud} today in time or money? Price at a fraction of that.\n\n**A practical approach:**\n1. **Anchor on alternatives** — note what ${comp} and informal options cost.\n2. **Offer three tiers** — a low-friction entry tier, a core tier (where most customers should land) and a premium tier.\n3. **Test willingness to pay** — ask “at what price would this be too expensive?” in interviews, or run a pre-order page with two price points.\n4. **Watch unit economics** — the price must cover delivery cost plus customer acquisition within a few months.\n\n> Rule of thumb: if nobody complains about price, you’re probably too cheap.\n\n**Next step:** draft three tiers and test them with 10 potential customers this week.`,
    marketing: `### Getting the first customers for ${who}\n\nYour first 100 customers won’t come from ads — they come from **doing things that don’t scale**.\n\n**Channels to try, in order:**\n1. **Direct outreach** — message 50 ${aud} personally; offer a free or discounted pilot.\n2. **Communities** — show up where ${aud} already gather (groups, forums, events) and be genuinely helpful.\n3. **Content** — short posts or videos that show the problem and your solution.\n4. **Referrals** — reward every happy customer for bringing a friend.\n5. **Partnerships** — team up with organisations that already serve ${aud}.\n\n**Measure:** cost per customer, conversion rate and how many customers refer others.\n\n**Next step:** write a one-paragraph outreach message and send it to 20 people today.`,
    funding: `### Funding ${who}\n\nRaise money **after** you have evidence, not before. Investors fund traction and insight.\n\n**Options by stage:**\n- **Bootstrapping & revenue** — keeps control; forces discipline.\n- **Grants & competitions** — non-dilutive; great for early validation (look at government startup schemes and university incubators).\n- **Friends, family & angels** — small cheques at idea/MVP stage.\n- **Accelerators** — funding plus mentoring and network.\n- **Seed / VC** — once you show strong growth signals.\n\n**What investors look for:** a big problem, a clear customer, early traction, a credible team and a sensible use of funds.\n\n**Next step:** generate your pitch deck in BYRA and list 10 grants or angel networks to approach.`,
    validate: `### Validating ${who}\n\nThe goal is to learn **as cheaply as possible** whether ${aud} truly want this.\n\n1. **Problem interviews (15–20)** — ask about their past behaviour, not hypothetical futures: “Tell me about the last time…”\n2. **Smoke test** — a landing page with a clear promise and a “join wait-list” or “pre-order” button.\n3. **Concierge MVP** — deliver the service manually to 10 customers.\n4. **Define success up front** — e.g. “30% of interviewees ask to try it” or “5% landing-page conversion”.\n\n> If people won’t give you time, email or money now, they probably won’t later.\n\n**Next step:** run BYRA’s *Validate* module and turn its recommendations into a 4-week test plan.`,
    competition: `### Standing out against ${comp} and others\n\nCompetition is a good sign — it proves demand. You don’t need to beat them everywhere, just **win a niche**.\n\n- **Pick a segment they ignore** — ${aud} with specific needs.\n- **Compete on experience** — speed, simplicity, support.\n- **Use your size** — talk to every customer and ship improvements weekly.\n- **Build a moat over time** — community, data, brand and switching costs.\n\n**Next step:** open the *Competitors* module to see the comparison matrix and market gaps for ${who}.`,
    revenue: `### Revenue model for ${who}\n\nCommon models that fit ventures like yours:\n${(x ? x.cat.revenue : ['Subscriptions', 'Transaction fees', 'Direct sales', 'Services']).map((m) => `- **${m}**`).join('\n')}\n\n**How to choose:**\n- Recurring revenue (subscriptions) is valued most by investors.\n- Transaction fees work when you sit in the middle of a marketplace.\n- Services bring early cash but are harder to scale.\n\nStart with **one** model, prove it, then add a second stream.\n\n**Next step:** generate the Business Plan to see a 3-year projection with break-even.`,
    team: `### Building the team\n\nEarly on, you need people who can **build, sell and operate**.\n\n- **Co-founder fit** — complementary skills, shared values, aligned commitment. Agree on equity and vesting (typically 4 years with a 1-year cliff) in writing.\n- **First hires** — generalists who are comfortable with ambiguity.\n- **Advisors** — 2–3 domain experts in exchange for small equity.\n- **Freelancers** — for design, legal and specialist tasks until there’s steady work.\n\n**Next step:** list the three skills ${who} most needs in the next six months and who could fill each.`,
    legal: `### Legal and registration basics\n\n*This is general guidance — please confirm with a qualified professional in your country.*\n\n1. **Choose a structure** — sole proprietorship, partnership/LLP or private limited company (best if you plan to raise investment).\n2. **Register the business** and get the required tax registrations.\n3. **Protect the brand** — check the name is free and consider a trademark.\n4. **Contracts** — founder agreement, customer terms and privacy policy.\n5. **Sector rules** — health, finance and food businesses often need extra licences.\n\n**Next step:** book a consultation with a chartered accountant or startup lawyer once you have early traction.`,
    finance: `### Managing money at ${who}\n\n- **Know your runway** — cash in the bank ÷ monthly burn = months left.\n- **Separate business and personal finances** from day one.\n- **Track three numbers weekly:** cash, revenue and burn.\n- **Break-even** — revenue that covers monthly costs. BYRA’s Business Plan estimates this for you.\n- **Cut costs that don’t drive learning or revenue.**\n\n> Aim for at least 12 months of runway before making big commitments.\n\n**Next step:** open the Business Plan’s financial overview and replace the illustrative numbers with your real costs.`,
    brand: `### Naming and branding\n\nA great name is **short, easy to say, easy to spell and available** (domain + social handles).\n\n- Make it evocative of the benefit, not just descriptive.\n- Say it out loud to 10 people; if they misspell it, keep looking.\n- Check trademarks in your market.\n- Your brand is more than a logo: tone of voice, colours, customer experience.\n\n${x ? `**${x.name}** — consider a tagline like “${uc(x.concept)}, made simple.”\n\n` : ''}**Next step:** shortlist five names and test them with your target customers.`,
    general: `Great question. Here’s how I’d think about it for **${who}**:\n\n1. **Clarify the goal** — what decision does this help you make in the next 30 days?\n2. **Talk to customers** — ${aud} are your best source of truth.\n3. **Run a small, cheap experiment** — measure one thing that matters.\n4. **Decide and move** — double down, adjust or drop it.\n\nIf you share more detail (numbers, constraints, what you’ve tried), I can give you a more specific plan.\n\n*Tip: BYRA’s Validate, SWOT, Market and Competitors modules can give you structured answers for ${who}.*`,
  };
  return R[intent];
}
