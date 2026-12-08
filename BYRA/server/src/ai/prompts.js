/**
 * Prompt templates. Each analysis asks the model for a JSON object whose shape
 * matches the demo engine's output exactly, so the UI renders either source.
 */

export const SYSTEM = `You are BYRA, an expert startup mentor and business analyst with experience across consulting, venture capital and operating startups.
You give specific, practical, honest analysis tailored to the exact venture described — never generic filler.
Write in clear, plain English that a first-time founder understands. Be concrete: name real customer groups, realistic channels, real well-known competitors where appropriate.
When you estimate numbers, keep them realistic and conservative. Scores are indicative, not guarantees.
Always respond with a single valid JSON object that matches the requested schema exactly. No markdown, no commentary outside JSON.`;

export function ventureBrief(v) {
  const lines = [
    `Name: ${v.name || 'Untitled'}`,
    v.tagline && `Tagline: ${v.tagline}`,
    v.category && `Category: ${v.category}`,
    v.description && `Description: ${v.description}`,
    v.problem && `Problem: ${v.problem}`,
    v.solution && `Solution: ${v.solution}`,
    v.audience && `Target audience: ${v.audience}`,
    v.usp && `Unique selling proposition: ${v.usp}`,
    v.revenue && `Revenue idea: ${Array.isArray(v.revenue) ? v.revenue.join(', ') : v.revenue}`,
    v.format && `Format: ${v.format}`,
    v.capital && `Starting capital level: ${v.capital}`,
    v.location && `Location / market: ${v.location}`,
    `Currency for money values: ${v.currency || 'USD'}`,
  ];
  return lines.filter(Boolean).join('\n');
}

const SCHEMAS = {
  validation: `{
  "summary": string (2-3 sentences),
  "verdict": string (short label, e.g. "Promising — refine before launch"),
  "concept": { "product": string, "problem": string, "customers": string, "solution": string, "value": string },
  "scores": { "problemClarity": 0-100, "marketNeed": 0-100, "technical": 0-100, "operational": 0-100, "financial": 0-100, "market": 0-100, "differentiation": 0-100, "overall": 0-100 },
  "problemSolution": [ { "check": string, "status": "pass"|"partial"|"fail", "note": string } ] (5 items: problem clearly defined; solution addresses problem; practical value; differentiated; evidence of demand),
  "marketNeed": string (paragraph),
  "feasibility": [ { "area": "Technical"|"Operational"|"Financial"|"Market", "score": 0-100, "note": string } ] (exactly 4),
  "strengths": [string] (4),
  "improvements": [string] (4),
  "risks": [ { "risk": string, "severity": "low"|"medium"|"high", "mitigation": string } ] (4),
  "recommendations": [ { "title": string, "detail": string } ] (4)
}`,
  swot: `{
  "summary": string,
  "strengths": [ { "point": string, "detail": string } ] (4),
  "weaknesses": [ { "point": string, "detail": string } ] (4),
  "opportunities": [ { "point": string, "detail": string } ] (4),
  "threats": [ { "point": string, "detail": string } ] (4),
  "strategies": { "so": [string], "wo": [string], "st": [string], "wt": [string] } (2 each; SO = use strengths to seize opportunities, WO = overcome weaknesses via opportunities, ST = use strengths to counter threats, WT = minimise weaknesses and avoid threats)
}`,
  market: `{
  "industry": string, "category": string, "summary": string,
  "size": { "currency": string, "tam": { "value": number, "label": "Total addressable market", "note": string }, "sam": { "value": number, "label": "Serviceable available market", "note": string }, "som": { "value": number, "label": "Serviceable obtainable market", "note": string }, "disclaimer": string } (values are plain numbers in the given currency, annual),
  "segments": [ { "name": string, "share": number (percent, all segments sum to 100), "age": string, "location": string, "income": string, "profession": string, "interests": [string], "behaviour": string, "needs": string } ] (3),
  "problems": [ { "problem": string, "intensity": 0-100 } ] (4),
  "opportunities": [ { "title": string, "detail": string } ] (3),
  "trends": [ { "trend": string, "impact": "high"|"medium"|"low", "detail": string } ] (4),
  "entry": [ { "phase": string, "timeframe": string, "actions": [string] } ] (3 phases),
  "positioning": { "statement": string, "xAxis": "Price", "yAxis": "Specialisation for the target audience", "points": [ { "name": string, "x": 0-100, "y": 0-100, "you": boolean } ] (4 competitors + the venture itself with you=true) }
}`,
  competitors: `{
  "summary": string,
  "direct": [ { "name": string, "description": string, "offering": string, "customers": string, "pricing": string, "model": string, "positioning": string, "strengths": [string], "weaknesses": [string], "threat": "high"|"medium"|"low" } ] (4, real well-known companies where possible),
  "indirect": [ { "name": string, "description": string, "pricing": string, "model": string, "why": string } ] (3),
  "matrix": { "features": [string] (7 features customers care about), "rows": [ { "name": string, "you": boolean, "values": ["yes"|"partial"|"no"] } ] (the venture first with you=true, then each direct competitor) },
  "advantages": [string] (4), "disadvantages": [string] (4),
  "gaps": [ { "gap": string, "detail": string } ] (3),
  "differentiation": [ { "title": string, "detail": string } ] (4)
}`,
  plan: `{
  "executiveSummary": string (one strong paragraph),
  "description": { "name": string, "industry": string, "mission": string, "vision": string, "objectives": [string] (4), "usp": string },
  "problem": string, "solution": string,
  "products": [ { "name": string, "description": string, "features": [string] } ] (3),
  "market": { "audience": string, "summary": string },
  "competition": string,
  "marketing": [ { "channel": string, "tactic": string, "budgetShare": number (percent, sum 100) } ] (6),
  "operations": { "resources": [string], "processes": [string], "staffing": [ { "role": string, "count": number, "when": string } ], "milestones": [ { "quarter": string, "milestone": string } ] (4) },
  "revenue": [ { "model": string, "detail": string } ] (3),
  "risks": [ { "category": string, "risk": string, "mitigation": string } ] (4),
  "growth": [ { "phase": string, "detail": string } ] (3)
}`,
  pitch: `{
  "slides": [ { "type": string, "title": string, "subtitle": string, "bullets": [string] (2-4 short bullets), "stat": { "value": string, "label": string } (optional), "notes": string (speaker notes) } ]
  (exactly 13 slides with these types in order: title, problem, solution, product, market, competition, model, gtm, financials, growth, team, ask, closing)
}`,
};

const TASKS = {
  validation: 'Validate this business idea. Assess problem–solution fit, market need, feasibility (technical, operational, financial, market), potential, risks and give actionable improvement recommendations.',
  swot: 'Produce a sharp SWOT analysis with strategic (TOWS) recommendations for this venture.',
  market: 'Produce a preliminary market analysis: industry, market size estimates (TAM/SAM/SOM), customer segments, customer problems, opportunities, trends, market-entry plan and positioning.',
  competitors: 'Produce a competitor analysis with direct and indirect competitors, a feature comparison matrix, advantages, disadvantages, market gaps and differentiation recommendations.',
  plan: 'Write a complete, investor-ready business plan for this venture. (Financial numbers are computed separately — do not include a financials section.)',
  pitch: 'Write the content for a 13-slide startup pitch deck. Keep bullets short and punchy, like real slides.',
};

export function analysisPrompt(kind, venture, prior = {}) {
  const context = Object.entries(prior)
    .filter(([, d]) => d)
    .map(([k, d]) => `${k.toUpperCase()} (earlier analysis): ${JSON.stringify(d).slice(0, 1800)}`)
    .join('\n\n');
  return {
    system: SYSTEM,
    user: `${TASKS[kind]}

VENTURE
${ventureBrief(venture)}
${context ? `\nCONTEXT FROM EARLIER ANALYSES (stay consistent with it)\n${context}\n` : ''}
Return JSON with exactly this schema:
${SCHEMAS[kind]}`,
  };
}

export function ideasPrompt(params, n, avoid = []) {
  return {
    system: SYSTEM,
    user: `Generate ${n} distinct, specific and realistic startup ideas.

Constraints from the founder:
- Category: ${params.category && params.category !== 'any' ? params.category : 'any industry'}
- Starting capital: ${params.capital || 'low'}
- Team: ${params.team || 'solo'}
- Format: ${params.format || 'online'}
- Customer segment: ${params.segment || 'either B2C or B2B'}
- Technical skills: ${params.technical || 'any'}
- Goal horizon: ${params.horizon || 'either'}
- Location / market: ${params.location || 'not specified'}
- Interests / notes: ${params.interests || 'none'}
- Currency: ${params.currency || 'USD'}
${avoid.length ? `Avoid these names/ideas already suggested: ${avoid.join(', ')}` : ''}

Return JSON: { "ideas": [ {
  "name": string (brandable startup name), "tagline": string, "category": string, "concept": string (short),
  "description": string (2 sentences), "problem": string, "solution": string, "audience": string,
  "customers": [string] (3), "revenue": [string] (2), "marketOpportunity": string, "usp": string,
  "startingCost": number (estimated in the currency), "difficulty": 1-5, "potential": 0-100, "tags": [string] (3)
} ] }`,
  };
}

export function mentorSystem(venture, analyses = {}) {
  const ctx = venture
    ? `\n\nThe founder is working on this venture — tailor every answer to it:\n${ventureBrief(venture)}${
        Object.keys(analyses).length
          ? `\n\nAvailable analysis highlights:\n${Object.entries(analyses)
              .map(([k, a]) => `- ${k}: ${(a?.data?.summary || a?.data?.executiveSummary || '').slice(0, 400)}`)
              .join('\n')}`
          : ''
      }`
    : '';
  return `You are BYRA Mentor, a warm, sharp and practical startup mentor. You help founders with idea development, validation, strategy, customer acquisition, marketing, pricing, revenue models, budgeting, funding and problem-solving.
Style: concise and actionable. Use short paragraphs, bullet points and **bold** for key ideas, Markdown headings only for longer answers. End with one concrete "Next step". Ask a clarifying question when the request is ambiguous.
Be honest about risks. For legal, tax or medical topics, give general guidance and recommend a qualified professional.${ctx}`;
}
