/**
 * Professional PDF reports with jsPDF (Module 10).
 * Pure vector text — crisp, searchable and small.
 */
import { jsPDF } from 'jspdf';
import { fullDate, money } from './format.js';
import { categoryOf } from './catalog.js';

/* jsPDF's built-in fonts only cover Latin-1, so normalise typography. */
const clean = (s) => String(s ?? '')
  .replace(/₹/g, 'Rs.').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
  .replace(/…/g, '...').replace(/→/g, '->').replace(/[·•]/g, '-').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/×/g, 'x')
  .replace(/\|/g, '|')
  .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, '');
const pdfMoney = (n, c) => clean(money(n, c, { short: false }));

const INK = [18, 18, 22];
const TEXT = [40, 40, 46];
const MUTED = [110, 110, 120];
const LINE = [226, 226, 222];
const LIME = [205, 242, 78];
const LIME_DARK = [74, 112, 0];
const VIOLET = [106, 76, 226];
const SOFT = [246, 246, 242];

class Report {
  constructor({ title, venture, subtitle }) {
    this.doc = new jsPDF({ unit: 'pt', format: 'a4' });
    this.W = this.doc.internal.pageSize.getWidth();
    this.H = this.doc.internal.pageSize.getHeight();
    this.M = 52;
    this.CW = this.W - this.M * 2;
    this.venture = venture;
    this.title = title;
    this.cover(title, subtitle);
  }

  cover(title, subtitle) {
    const d = this.doc;
    d.setFillColor(...INK); d.rect(0, 0, this.W, 210, 'F');
    // brand mark
    d.setDrawColor(...LIME); d.setLineWidth(2.4); d.roundedRect(this.M, 44, 26, 26, 7, 7, 'S');
    d.setFillColor(...VIOLET); d.circle(this.M + 26, 44, 3.2, 'F');
    d.setTextColor(...LIME); d.setFont('helvetica', 'bold'); d.setFontSize(15); d.text('B', this.M + 13, 62.5, { align: 'center' });
    d.setTextColor(255, 255, 255); d.setFont('helvetica', 'bold'); d.setFontSize(13);
    d.text('B Y R A', this.M + 38, 62);
    d.setFont('helvetica', 'normal'); d.setFontSize(9); d.setTextColor(170, 170, 180);
    d.text('AI Business Analysis & Startup Mentor', this.W - this.M, 62, { align: 'right' });
    d.setTextColor(...LIME); d.setFontSize(9); d.setFont('helvetica', 'bold');
    d.text(clean(title).toUpperCase(), this.M, 124);
    d.setTextColor(255, 255, 255); d.setFont('helvetica', 'bold'); d.setFontSize(26);
    d.text(clean(this.venture?.name || 'Report'), this.M, 156);
    d.setFont('helvetica', 'normal'); d.setFontSize(10.5); d.setTextColor(190, 190, 198);
    const sub = subtitle || [categoryOf(this.venture?.category).long, fullDate()].filter(Boolean).join('  -  ');
    d.text(clean(sub), this.M, 180);
    this.y = 250;
  }

  ensure(h) {
    if (this.y + h > this.H - 64) { this.doc.addPage(); this.y = 64; }
  }
  space(n = 10) { this.y += n; }

  h1(text) {
    this.ensure(60);
    this.space(8);
    const d = this.doc;
    d.setFillColor(...LIME); d.rect(this.M, this.y - 11, 3, 15, 'F');
    d.setFont('helvetica', 'bold'); d.setFontSize(15); d.setTextColor(...INK);
    d.text(clean(text), this.M + 12, this.y);
    this.y += 20;
  }
  h2(text) {
    this.ensure(40);
    this.space(4);
    const d = this.doc;
    d.setFont('helvetica', 'bold'); d.setFontSize(11.5); d.setTextColor(...INK);
    d.text(clean(text), this.M, this.y);
    this.y += 15;
  }
  p(text, { size = 10, color = TEXT, indent = 0, style = 'normal', gap = 8 } = {}) {
    if (!text) return;
    const d = this.doc;
    d.setFont('helvetica', style); d.setFontSize(size); d.setTextColor(...color);
    const lines = d.splitTextToSize(clean(text), this.CW - indent);
    const lh = size * 1.45;
    for (const line of lines) { this.ensure(lh); d.text(line, this.M + indent, this.y); this.y += lh; }
    this.y += gap;
  }
  bullets(items = [], { color = TEXT } = {}) {
    const d = this.doc;
    for (const it of items.filter(Boolean)) {
      const text = typeof it === 'string' ? it : it.title ? `${it.title}: ${it.detail || ''}` : it.point ? `${it.point} - ${it.detail || ''}` : JSON.stringify(it);
      d.setFontSize(10); d.setFont('helvetica', 'normal');
      const lines = d.splitTextToSize(clean(text), this.CW - 16);
      this.ensure(lines.length * 14.5 + 4);
      d.setFillColor(...LIME_DARK); d.circle(this.M + 3, this.y - 3.4, 1.8, 'F');
      d.setTextColor(...color);
      lines.forEach((l, i) => d.text(l, this.M + 14, this.y + i * 14.5));
      this.y += lines.length * 14.5 + 4;
    }
    this.y += 6;
  }
  kv(pairs = []) {
    const d = this.doc;
    for (const [k, v] of pairs) {
      if (!v) continue;
      d.setFontSize(10);
      const lines = d.splitTextToSize(clean(v), this.CW - 140);
      this.ensure(lines.length * 14.5 + 8);
      d.setFont('helvetica', 'bold'); d.setTextColor(...MUTED); d.text(clean(k), this.M, this.y);
      d.setFont('helvetica', 'normal'); d.setTextColor(...TEXT);
      lines.forEach((l, i) => d.text(l, this.M + 140, this.y + i * 14.5));
      this.y += lines.length * 14.5 + 8;
    }
    this.y += 4;
  }
  score(label, value) {
    this.ensure(22);
    const d = this.doc;
    const barX = this.M + 170, barW = this.CW - 210;
    d.setFont('helvetica', 'normal'); d.setFontSize(10); d.setTextColor(...TEXT);
    d.text(clean(label), this.M, this.y);
    d.setFillColor(236, 236, 232); d.roundedRect(barX, this.y - 7, barW, 7, 3.5, 3.5, 'F');
    d.setFillColor(...LIME_DARK); d.roundedRect(barX, this.y - 7, Math.max(7, (barW * value) / 100), 7, 3.5, 3.5, 'F');
    d.setFont('helvetica', 'bold'); d.text(String(Math.round(value)), this.W - this.M, this.y, { align: 'right' });
    this.y += 20;
  }
  callout(text) {
    const d = this.doc;
    d.setFontSize(10); d.setFont('helvetica', 'normal');
    const lines = d.splitTextToSize(clean(text), this.CW - 28);
    const h = lines.length * 14.5 + 20;
    this.ensure(h + 8);
    d.setFillColor(...SOFT); d.setDrawColor(...LINE); d.roundedRect(this.M, this.y - 4, this.CW, h, 6, 6, 'FD');
    d.setFillColor(...VIOLET); d.rect(this.M, this.y - 4, 3, h, 'F');
    d.setTextColor(...TEXT);
    lines.forEach((l, i) => d.text(l, this.M + 16, this.y + 14 + i * 14.5));
    this.y += h + 12;
  }
  table(head, rows, widths) {
    const d = this.doc;
    const ws = widths || head.map(() => this.CW / head.length);
    const pad = 6;
    const drawRow = (cells, isHead) => {
      d.setFontSize(isHead ? 8.5 : 9);
      d.setFont('helvetica', isHead ? 'bold' : 'normal');
      const wrapped = cells.map((c, i) => d.splitTextToSize(clean(c), ws[i] - pad * 2));
      const h = Math.max(...wrapped.map((w) => w.length)) * 12 + pad * 2;
      this.ensure(h);
      if (isHead) { d.setFillColor(...SOFT); d.rect(this.M, this.y, this.CW, h, 'F'); }
      d.setDrawColor(...LINE); d.line(this.M, this.y + h, this.M + this.CW, this.y + h);
      let x = this.M;
      wrapped.forEach((lines, i) => {
        d.setTextColor(...(isHead ? MUTED : TEXT));
        lines.forEach((l, j) => d.text(l, x + pad, this.y + pad + 9 + j * 12));
        x += ws[i];
      });
      this.y += h;
    };
    this.ensure(72); // never leave a header orphaned at the foot of a page
    drawRow(head, true);
    rows.forEach((r) => drawRow(r, false));
    this.y += 14;
  }

  finish(filename) {
    const d = this.doc;
    const n = d.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      d.setPage(i);
      d.setDrawColor(...LINE); d.line(this.M, this.H - 40, this.W - this.M, this.H - 40);
      d.setFont('helvetica', 'normal'); d.setFontSize(8); d.setTextColor(...MUTED);
      d.text(clean(`BYRA  -  ${this.venture?.name || ''}  -  ${this.title}`), this.M, this.H - 26);
      d.text(`Page ${i} of ${n}`, this.W - this.M, this.H - 26, { align: 'right' });
    }
    d.save(filename);
  }
}

/* ─────────────── Section writers (reused by the full dossier) ─────────────── */
const S = {
  overview(r, v) {
    r.h1('Business idea');
    r.kv([
      ['Name', v.name], ['Industry', categoryOf(v.category).long], ['Tagline', v.tagline],
      ['Target customers', v.audience], ['Format', v.format], ['Location', v.location],
    ]);
    r.h2('Description'); r.p(v.description);
    if (v.problem) { r.h2('Problem'); r.p(v.problem); }
    if (v.solution) { r.h2('Solution'); r.p(v.solution); }
    if (v.usp) { r.h2('Unique selling proposition'); r.p(v.usp); }
    if (v.revenue?.length) { r.h2('Revenue ideas'); r.bullets(v.revenue); }
  },
  validation(r, d) {
    r.h1('Idea validation');
    r.callout(`Verdict: ${d.verdict}. ${d.summary}`);
    r.h2('Indicative scores');
    const labels = { overall: 'Overall potential', problemClarity: 'Problem clarity', marketNeed: 'Market need', technical: 'Technical feasibility', operational: 'Operational feasibility', financial: 'Financial feasibility', market: 'Market feasibility', differentiation: 'Differentiation' };
    Object.entries(labels).forEach(([k, l]) => d.scores?.[k] != null && r.score(l, d.scores[k]));
    r.space(4);
    r.h2('Concept understanding');
    r.kv([['Product', d.concept?.product], ['Problem', d.concept?.problem], ['Customers', d.concept?.customers], ['Solution', d.concept?.solution], ['Value', d.concept?.value]]);
    r.h2('Problem-solution analysis');
    r.table(['Check', 'Status', 'Note'], (d.problemSolution || []).map((c) => [c.check, c.status, c.note]), [150, 60, r.CW - 210]);
    r.h2('Market need'); r.p(d.marketNeed);
    r.h2('Feasibility');
    r.table(['Area', 'Score', 'Assessment'], (d.feasibility || []).map((f) => [f.area, String(f.score), f.note]), [90, 50, r.CW - 140]);
    r.h2('Strengths'); r.bullets(d.strengths);
    r.h2('Areas to improve'); r.bullets(d.improvements);
    r.h2('Risks');
    r.table(['Risk', 'Severity', 'Mitigation'], (d.risks || []).map((x) => [x.risk, x.severity, x.mitigation]), [200, 60, r.CW - 260]);
    r.h2('Recommendations'); r.bullets(d.recommendations);
    if (d.disclaimer) r.p(d.disclaimer, { size: 8.5, color: MUTED, style: 'italic' });
  },
  swot(r, d) {
    r.h1('SWOT analysis');
    r.p(d.summary);
    [['Strengths', d.strengths], ['Weaknesses', d.weaknesses], ['Opportunities', d.opportunities], ['Threats', d.threats]].forEach(([t, items]) => { r.h2(t); r.bullets(items); });
    r.h2('Strategic recommendations (TOWS)');
    const st = d.strategies || {};
    r.table(['Strategy', 'Actions'], [
      ['S-O: use strengths to seize opportunities', (st.so || []).join(' / ')],
      ['W-O: overcome weaknesses via opportunities', (st.wo || []).join(' / ')],
      ['S-T: use strengths to counter threats', (st.st || []).join(' / ')],
      ['W-T: minimise weaknesses, avoid threats', (st.wt || []).join(' / ')],
    ], [170, r.CW - 170]);
  },
  market(r, d) {
    r.h1('Market analysis');
    r.kv([['Industry', d.industry], ['Category', d.category]]);
    r.p(d.summary);
    const c = d.size?.currency;
    r.h2('Market size (indicative)');
    r.table(['Measure', 'Annual value', 'Definition'], ['tam', 'sam', 'som'].map((k) => [d.size?.[k]?.label, pdfMoney(d.size?.[k]?.value, c), d.size?.[k]?.note]), [150, 100, r.CW - 250]);
    if (d.size?.disclaimer) r.p(d.size.disclaimer, { size: 8.5, color: MUTED, style: 'italic' });
    r.h2('Customer segments');
    r.table(['Segment', 'Share', 'Profile', 'Needs'], (d.segments || []).map((s) => [s.name, `${s.share}%`, `${s.age}, ${s.location}, ${s.income}. ${s.behaviour}`, s.needs]), [110, 45, 200, r.CW - 355]);
    r.h2('Customer problems');
    (d.problems || []).forEach((p) => r.score(p.problem.slice(0, 40), p.intensity));
    r.h2('Opportunities'); r.bullets(d.opportunities);
    r.h2('Trends'); r.bullets((d.trends || []).map((t) => `${t.trend} (${t.impact} impact) - ${t.detail}`));
    r.h2('Market entry plan');
    r.table(['Phase', 'Timeframe', 'Actions'], (d.entry || []).map((e) => [e.phase, e.timeframe, (e.actions || []).join('; ')]), [80, 90, r.CW - 170]);
    r.h2('Positioning'); r.callout(d.positioning?.statement);
  },
  competitors(r, d) {
    r.h1('Competitor analysis');
    r.p(d.summary);
    r.h2('Direct competitors');
    r.table(['Competitor', 'Offering', 'Pricing / model', 'Threat'], (d.direct || []).map((c) => [c.name, c.description, `${c.pricing} (${c.model})`, c.threat]), [95, 190, 160, r.CW - 445]);
    (d.direct || []).forEach((c) => r.p(`${c.name} - strengths: ${(c.strengths || []).join(', ')}. Weaknesses: ${(c.weaknesses || []).join(', ')}.`, { size: 9.5 }));
    r.h2('Indirect competitors & alternatives');
    r.table(['Alternative', 'Description', 'Why customers use it'], (d.indirect || []).map((c) => [c.name, c.description, c.why]), [120, 180, r.CW - 300]);
    if (d.matrix?.features?.length) {
      r.h2('Feature comparison');
      const fw = (r.CW - 110) / d.matrix.features.length;
      r.table(['', ...d.matrix.features], d.matrix.rows.map((row) => [row.name, ...row.values]), [110, ...d.matrix.features.map(() => fw)]);
    }
    r.h2('Our advantages'); r.bullets(d.advantages);
    r.h2('Our disadvantages'); r.bullets(d.disadvantages);
    r.h2('Market gaps'); r.bullets((d.gaps || []).map((g) => `${g.gap}: ${g.detail}`));
    r.h2('Differentiation strategy'); r.bullets(d.differentiation);
    if (d.disclaimer) r.p(d.disclaimer, { size: 8.5, color: MUTED, style: 'italic' });
  },
  plan(r, d, v) {
    r.h1('Business plan');
    r.h2('1. Executive summary'); r.p(d.executiveSummary);
    r.h2('2. Business description');
    r.kv([['Industry', d.description?.industry], ['Mission', d.description?.mission], ['Vision', d.description?.vision], ['USP', d.description?.usp]]);
    r.p('Objectives:', { style: 'bold', gap: 4 }); r.bullets(d.description?.objectives);
    r.h2('3. Problem statement'); r.p(d.problem);
    r.h2('4. Proposed solution'); r.p(d.solution);
    r.h2('5. Products & services');
    (d.products || []).forEach((p) => { r.p(`${p.name} - ${p.description}`, { style: 'bold', gap: 4 }); r.bullets(p.features); });
    r.h2('6. Target audience & market'); r.kv([['Audience', d.market?.audience]]); r.p(d.market?.summary);
    r.h2('7. Competitive landscape'); r.p(d.competition);
    r.h2('8. Marketing strategy');
    r.table(['Channel', 'Tactic', 'Budget'], (d.marketing || []).map((m) => [m.channel, m.tactic, `${m.budgetShare}%`]), [130, r.CW - 190, 60]);
    r.h2('9. Operational plan');
    r.p('Key resources', { style: 'bold', gap: 4 }); r.bullets(d.operations?.resources);
    r.p('Core processes', { style: 'bold', gap: 4 }); r.bullets(d.operations?.processes);
    r.table(['Role', 'Headcount', 'When'], (d.operations?.staffing || []).map((s) => [s.role, String(s.count), s.when]), [r.CW - 180, 80, 100]);
    r.table(['Quarter', 'Milestone'], (d.operations?.milestones || []).map((m) => [m.quarter, m.milestone]), [70, r.CW - 70]);
    r.h2('10. Revenue model'); r.bullets((d.revenue || []).map((x) => `${x.model} - ${x.detail}`));
    const f = d.financials;
    if (f) {
      const c = f.currency || v?.currency;
      r.h2('11. Financial overview (illustrative)');
      r.kv([['Initial investment', pdfMoney(f.initialInvestment, c)], ['Monthly operating cost', pdfMoney(f.monthlyOpex, c)], ['Projected break-even', `Month ${f.breakEvenMonth}`], ['Pricing', f.pricing]]);
      r.table(['Use of initial investment', 'Amount'], (f.breakdown || []).map((b) => [b.item, pdfMoney(b.amount, c)]), [r.CW - 140, 140]);
      r.table(['Year', 'Revenue', 'Expenses', 'Net'], (f.years || []).map((y) => [`Year ${y.year}`, pdfMoney(y.revenue, c), pdfMoney(y.expenses, c), pdfMoney(y.revenue - y.expenses, c)]));
      r.p('Assumptions', { style: 'bold', gap: 4 }); r.bullets(f.assumptions);
    }
    r.h2('12. Risk analysis');
    r.table(['Category', 'Risk', 'Mitigation'], (d.risks || []).map((x) => [x.category, x.risk, x.mitigation]), [80, 200, r.CW - 280]);
    r.h2('13. Growth strategy'); r.bullets((d.growth || []).map((g) => `${g.phase}: ${g.detail}`));
  },
};

const TITLES = { overview: 'Business Idea Report', validation: 'Validation Report', swot: 'SWOT Report', market: 'Market Analysis Report', competitors: 'Competitor Analysis Report', plan: 'Business Plan' };
const fileSafe = (s) => String(s || 'venture').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase();

export function downloadReport(kind, venture) {
  if (kind === 'pitch') {
    let theme;
    try { theme = JSON.parse(localStorage.getItem('byra.deckTheme')); } catch { /* default */ }
    return downloadPitch(venture, venture.analyses?.pitch?.data, theme);
  }
  if (kind === 'dossier') return downloadDossier(venture);
  const r = new Report({ title: TITLES[kind], venture });
  if (kind === 'overview') S.overview(r, venture);
  else S[kind](r, venture.analyses?.[kind]?.data || {}, venture);
  r.finish(`${fileSafe(venture.name)}-${fileSafe(TITLES[kind])}.pdf`);
}

export function downloadDossier(v) {
  const r = new Report({ title: 'Complete Venture Dossier', venture: v });
  S.overview(r, v);
  for (const k of ['validation', 'swot', 'market', 'competitors', 'plan']) {
    if (v.analyses?.[k]?.data) { r.doc.addPage(); r.y = 64; S[k](r, v.analyses[k].data, v); }
  }
  r.finish(`${fileSafe(v.name)}-dossier.pdf`);
}

/* ─────────────── Pitch deck (16:9 landscape) ─────────────── */
export const DECK_THEMES = {
  midnight: { bg: [10, 10, 13], fg: [242, 242, 244], muted: [150, 150, 160], accent: [210, 246, 90], card: [24, 24, 30] },
  paper: { bg: [248, 247, 242], fg: [16, 16, 20], muted: [100, 100, 110], accent: [106, 76, 226], card: [236, 235, 228] },
  lime: { bg: [210, 246, 90], fg: [14, 18, 0], muted: [60, 74, 10], accent: [14, 18, 0], card: [196, 232, 70] },
};

export function downloadPitch(venture, deck, themeKey) {
  if (!deck?.slides?.length) return;
  const T = DECK_THEMES[themeKey || deck.theme] || DECK_THEMES.midnight;
  const W = 960, H = 540;
  const d = new jsPDF({ unit: 'pt', format: [W, H], orientation: 'landscape' });
  deck.slides.forEach((s, i) => {
    if (i > 0) d.addPage([W, H], 'landscape');
    d.setFillColor(...T.bg); d.rect(0, 0, W, H, 'F');
    const big = s.type === 'title' || s.type === 'closing';
    d.setFont('helvetica', 'bold'); d.setFontSize(10); d.setTextColor(...T.muted);
    d.text(clean(`${venture.name}`).toUpperCase(), 56, 48);
    d.text(`${String(i + 1).padStart(2, '0')} / ${String(deck.slides.length).padStart(2, '0')}`, W - 56, 48, { align: 'right' });
    if (big) {
      d.setFillColor(...T.accent); d.rect(56, 210, 40, 5, 'F');
      d.setTextColor(...T.fg); d.setFontSize(54); d.text(clean(s.title), 56, 280);
      d.setFont('helvetica', 'normal'); d.setFontSize(20); d.setTextColor(...T.muted);
      d.text(d.splitTextToSize(clean(s.subtitle), W - 112), 56, 320);
      if (s.bullets?.[0]) { d.setFontSize(14); d.text(clean(s.bullets[0]), 56, 470); }
      return;
    }
    d.setFont('helvetica', 'bold'); d.setFontSize(11); d.setTextColor(...T.accent);
    d.text(clean(s.subtitle || '').toUpperCase(), 56, 112);
    d.setFontSize(34); d.setTextColor(...T.fg); d.text(clean(s.title), 56, 152);
    const hasStat = Boolean(s.stat?.value);
    const colW = hasStat ? 520 : W - 112;
    let y = 210;
    d.setFont('helvetica', 'normal'); d.setFontSize(16);
    (s.bullets || []).forEach((b) => {
      const lines = d.splitTextToSize(clean(b), colW - 24);
      d.setFillColor(...T.accent); d.circle(60, y - 5, 3, 'F');
      d.setTextColor(...T.fg);
      lines.forEach((l, j) => d.text(l, 76, y + j * 22));
      y += lines.length * 22 + 14;
    });
    if (hasStat) {
      const x = 620, w = 284;
      d.setFillColor(...T.card); d.roundedRect(x, 190, w, 190, 14, 14, 'F');
      d.setFont('helvetica', 'bold'); d.setTextColor(...T.accent); d.setFontSize(40);
      d.text(d.splitTextToSize(clean(s.stat.value), w - 40), x + 24, 262);
      d.setFont('helvetica', 'normal'); d.setFontSize(13); d.setTextColor(...T.muted);
      d.text(d.splitTextToSize(clean(s.stat.label), w - 48), x + 24, 310);
    }
  });
  d.save(`${fileSafe(venture.name)}-pitch-deck.pdf`);
}
