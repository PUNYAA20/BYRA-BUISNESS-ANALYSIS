import { lazy, Suspense } from 'react';
import { Route, Routes, Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import Layout from './components/Layout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import { Empty, Skeleton } from './components/ui.jsx';

const Ideas = lazy(() => import('./pages/Ideas.jsx'));
const Validate = lazy(() => import('./pages/Validate.jsx'));
const Swot = lazy(() => import('./pages/Swot.jsx'));
const Market = lazy(() => import('./pages/Market.jsx'));
const Competitors = lazy(() => import('./pages/Competitors.jsx'));
const Plan = lazy(() => import('./pages/Plan.jsx'));
const Pitch = lazy(() => import('./pages/Pitch.jsx'));
const Mentor = lazy(() => import('./pages/Mentor.jsx'));
const Ventures = lazy(() => import('./pages/Ventures.jsx'));
const Reports = lazy(() => import('./pages/Reports.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));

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
