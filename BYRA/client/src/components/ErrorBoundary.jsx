import { Component } from 'react';
import { TriangleAlert } from 'lucide-react';

/** Keeps a rendering error in one page from blanking the whole app. */
export default class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('[BYRA] page error', error, info); }
  componentDidUpdate(prev) { if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null }); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page">
        <div className="card empty">
          <div className="module-icon lg"><TriangleAlert /></div>
          <h3>Something went wrong on this page</h3>
          <p>{String(this.state.error.message || this.state.error)}</p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 6 }}>
            <button className="btn btn-primary" onClick={() => this.setState({ error: null })}>Try again</button>
            <button className="btn btn-secondary" onClick={() => window.location.assign('/')}>Go to dashboard</button>
          </div>
        </div>
      </div>
    );
  }
}
