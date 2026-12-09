import { lazy, Suspense } from 'react';
import { Route, Routes, Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { Empty, Skeleton } from './components/ui.jsx';
import { loaders } from './lib/routes.js';

const Ideas = lazy(loaders['/ideas']);
const Validate = lazy(loaders['/validate']);
const Swot = lazy(loaders['/swot']);
const Market = lazy(loaders['/market']);
const Competitors = lazy(loaders['/competitors']);
const Plan = lazy(loaders['/plan']);
const Pitch = lazy(loaders['/pitch']);
const Mentor = lazy(loaders['/mentor']);
const Ventures = lazy(loaders['/ventures']);
const Reports = lazy(loaders['/reports']);
const Settings = lazy(loaders['/settings']);

function PageLoader() {
  return (
    <div className="page stack-lg">
      <div className="stack" style={{ marginTop: 10 }}><Skeleton h={12} w={180} /><Skeleton h={32} w="45%" /><Skeleton h={14} w="60%" /></div>
      <div className="grid-3"><Skeleton h={120} r={16} /><Skeleton h={120} r={16} /><Skeleton h={120} r={16} /></div>
    </div>
  );
}

const page = (C) => <Suspense fallback={<PageLoader />}><C /></Suspense>;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="ideas" element={page(Ideas)} />
        <Route path="validate" element={page(Validate)} />
        <Route path="swot" element={page(Swot)} />
        <Route path="market" element={page(Market)} />
        <Route path="competitors" element={page(Competitors)} />
        <Route path="plan" element={page(Plan)} />
        <Route path="pitch" element={page(Pitch)} />
        <Route path="mentor" element={page(Mentor)} />
        <Route path="ventures" element={page(Ventures)} />
        <Route path="reports" element={page(Reports)} />
        <Route path="settings" element={page(Settings)} />
        <Route path="*" element={
          <div className="page"><Empty icon={Compass} title="Page not found" action={<Link className="btn btn-primary" to="/">Back to dashboard</Link>}>
            That page doesn’t exist — but your next big idea might.
          </Empty></div>
        } />
      </Route>
    </Routes>
  );
}
