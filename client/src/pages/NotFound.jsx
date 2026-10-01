import { Link } from 'react-router-dom';
import { useDocumentMeta } from '../hooks.js';

export default function NotFound() {
  useDocumentMeta('Page not found');

  return (
    <section className="section section--mesh" style={{ paddingBlock: 'var(--space-9)' }}>
      <div className="container container--narrow" style={{ textAlign: 'center' }}>
        <p className="not-found__code" aria-hidden="true">
          <span>4</span>
          <span>0</span>
          <span>4</span>
        </p>
        <p className="eyebrow">Error 404</p>
        <h1 style={{ marginBottom: 'var(--space-4)' }}>We couldn&apos;t find that page</h1>
        <p style={{ marginBottom: 'var(--space-6)' }}>
          The page you are looking for may have been moved or no longer exists.
        </p>
        <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/" className="btn btn--primary">
            Back to home
          </Link>
          <Link to="/portal" className="btn btn--outline">
            Go to the portal
          </Link>
        </div>
      </div>
    </section>
  );
}
