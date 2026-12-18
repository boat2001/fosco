import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAsync, useDocumentMeta } from '../hooks.js';
import { Blocks } from '../components/Blocks.jsx';
import { PageBanner, ErrorState } from '../components/common.jsx';
import { CONTACT, NAV } from '../data/site.js';
import NotFound from './NotFound.jsx';
import { Link } from 'react-router-dom';

function findMenuGroup(items, href) {
  for (const item of items) {
    if (item.children?.some((child) => child.href === href)) return item;
    const nested = item.children && findMenuGroup(item.children, href);
    if (nested) return nested;
  }
}

/** Renders any archived WordPress page from its extracted blocks. */
export default function ContentPage({ pageSlug }) {
  const { slug: routeSlug } = useParams();
  const slug = pageSlug || routeSlug;
  const { data, loading, error } = useAsync(() => api.page(slug), [slug]);

  useDocumentMeta(data?.title, data?.description);

  if (loading) {
    return (
      <div className="container section">
        <div className="skeleton" style={{ height: 40, maxWidth: 420, marginBottom: 'var(--space-5)' }} />
        <div className="skeleton" style={{ height: 16, marginBottom: 'var(--space-3)' }} />
        <div className="skeleton" style={{ height: 16, marginBottom: 'var(--space-3)' }} />
        <div className="skeleton" style={{ height: 16, width: '70%' }} />
      </div>
    );
  }

  if (error?.status === 404 || (!loading && !error && !data)) return <NotFound />;
  if (error) {
    return (
      <div className="container section">
        <ErrorState error={error} />
      </div>
    );
  }

  const bannerTitle = data.hero_title || data.title;
  const headingKey = (text) => text.trim().toLowerCase().replace(/\bpolicies$/, 'policy');
  const blocks = data.blocks.filter((block, index) => {
    // This original theme image is entirely white, rather than page content.
    if (block.type === 'image' && block.src === '/media/2021/12/arts-n-scince.png') return false;
    if (['heading', 'sectionHeading'].includes(block.type)) {
      if (!block.text?.trim()) return false;
      if (index === 0 && headingKey(block.text) === headingKey(bannerTitle)) return false;
    }
    return true;
  });
  const group = findMenuGroup(NAV, '/' + slug);
  const related = group?.children.filter((item) => item.href && item.href !== '/' + slug) || [];
  const hasBlocks = blocks.length > 0;
  const datedPage = ['admission-list'].includes(slug);
  const widePage = data.blocks?.some((block) => ['people', 'infoBox'].includes(block.type));

  return (
    <>
      <PageBanner
        title={bannerTitle}
        crumbs={[...(group ? [{ label: group.label, href: group.href }] : []), { label: data.title }]}
      />
      <section className="section">
        <div className={`container${widePage ? '' : ' container--narrow'} content-page`} data-slug={slug}>
          {datedPage && (
            <aside className="content-page__notice">
              <strong>Check the academic year</strong>
              <p>These documents and notices were recovered from the College’s previous website. For the latest dates, fees or admission status, <Link to="/contact-us">contact the College</Link>.</p>
            </aside>
          )}
          {hasBlocks ? (
            <Blocks blocks={blocks} />
          ) : (
            <div className="empty-state">
              <p>
                This page does not have published content yet. Please{' '}
                <a href="/contact-us">contact the College</a> if you were looking for something specific.
              </p>
            </div>
          )}
          {related.length > 0 && <nav className="related-pages" aria-label="Related pages"><h2>More in {group.label}</h2><div className="related-pages__links">{related.map((item) => <Link key={item.href} to={item.href}>{item.label}</Link>)}</div></nav>}
          <aside className="content-page__contact">
            <div><span className="eyebrow">Need a hand?</span><h2>Speak to the College</h2><p>Ask about programmes, student services or the latest published information.</p></div>
            <div className="content-page__actions"><Link className="btn btn--primary" to="/contact-us">Contact us</Link><a className="btn btn--outline" href={CONTACT.phoneHref}>{CONTACT.phone}</a></div>
          </aside>
        </div>
      </section>
    </>
  );
}
