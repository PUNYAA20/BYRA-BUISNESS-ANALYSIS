import {
  Activity, BarChart3, Bike, Brain, BriefcaseBusiness, Coffee, FileText, GraduationCap, HeartHandshake,
  HeartPulse, LayoutDashboard, Leaf, Lightbulb, MessagesSquare, Presentation, Radar, Shirt, ShieldCheck,
  ShoppingBag, Sparkles, Sprout, Swords, Target, Wallet, Clapperboard, FolderKanban, Settings, Grid2x2,
} from 'lucide-react';

export const CATEGORIES = [
  { id: 'ai', label: 'AI & ML', long: 'AI & Machine Learning', icon: Brain },
  { id: 'health', label: 'Healthcare', long: 'Healthcare', icon: HeartPulse },
  { id: 'edu', label: 'Education', long: 'Education', icon: GraduationCap },
  { id: 'agri', label: 'Agriculture', long: 'Agriculture', icon: Sprout },
  { id: 'ecom', label: 'E-commerce', long: 'E-commerce', icon: ShoppingBag },
  { id: 'fintech', label: 'FinTech', long: 'Financial Technology', icon: Wallet },
  { id: 'food', label: 'Food & Bev', long: 'Food & Beverage', icon: Coffee },
  { id: 'fashion', label: 'Fashion', long: 'Fashion', icon: Shirt },
  { id: 'green', label: 'Sustainability', long: 'Sustainability', icon: Leaf },
  { id: 'mobility', label: 'Transport', long: 'Transportation', icon: Bike },
  { id: 'entertainment', label: 'Entertainment', long: 'Entertainment', icon: Clapperboard },
  { id: 'social', label: 'Social Impact', long: 'Social Entrepreneurship', icon: HeartHandshake },
];
export const categoryOf = (id) => CATEGORIES.find((c) => c.id === id) || { id, label: id || 'General', long: id || 'General', icon: BriefcaseBusiness };

/** Analysis modules, in workflow order. */
export const MODULES = [
  { kind: 'validation', path: '/validate', label: 'Validate', title: 'Idea Validation', icon: ShieldCheck, blurb: 'Problem–solution fit, feasibility and an indicative viability score.' },
  { kind: 'swot', path: '/swot', label: 'SWOT', title: 'SWOT Analysis', icon: Grid2x2, blurb: 'Strengths, weaknesses, opportunities, threats and TOWS strategies.' },
  { kind: 'market', path: '/market', label: 'Market', title: 'Market Analysis', icon: Target, blurb: 'Market size, segments, trends, entry plan and positioning.' },
  { kind: 'competitors', path: '/competitors', label: 'Competitors', title: 'Competitor Analysis', icon: Swords, blurb: 'Direct & indirect rivals, feature matrix and market gaps.' },
  { kind: 'plan', path: '/plan', label: 'Business Plan', title: 'Business Plan', icon: FileText, blurb: 'A complete plan with operations, marketing and 3-year financials.' },
  { kind: 'pitch', path: '/pitch', label: 'Pitch Deck', title: 'Pitch Deck', icon: Presentation, blurb: 'A 13-slide investor deck you can present or export.' },
];
export const moduleOf = (kind) => MODULES.find((m) => m.kind === kind);

export const NAV = [
  { group: 'Workspace', items: [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/ideas', label: 'Idea Generator', icon: Lightbulb },
    { path: '/mentor', label: 'AI Mentor', icon: MessagesSquare },
  ] },
  { group: 'Analyse', items: MODULES.slice(0, 4).map((m) => ({ path: m.path, label: m.label, icon: m.icon, kind: m.kind })) },
  { group: 'Build', items: MODULES.slice(4).map((m) => ({ path: m.path, label: m.label, icon: m.icon, kind: m.kind })) },
  { group: 'Library', items: [
    { path: '/ventures', label: 'Saved Ventures', icon: FolderKanban, count: true },
    { path: '/reports', label: 'Reports', icon: BarChart3 },
    { path: '/settings', label: 'Settings', icon: Settings },
  ] },
];

export const STAGES = [
  { id: 'idea', label: 'Idea', icon: Lightbulb },
  { id: 'validated', label: 'Validated', icon: ShieldCheck },
  { id: 'analysed', label: 'Analysed', icon: Radar },
  { id: 'planned', label: 'Planned', icon: FileText },
  { id: 'pitch-ready', label: 'Pitch-ready', icon: Presentation },
];
export const stageOf = (id) => STAGES.find((s) => s.id === id) || STAGES[0];

export const readiness = (v) => {
  const done = MODULES.filter((m) => v?.analyses?.[m.kind]).length;
  return Math.round((done / MODULES.length) * 100);
};

export { Sparkles, Activity };
