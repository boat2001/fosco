import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAsync, useDocumentMeta } from '../hooks.js';
import { Blocks } from '../components/Blocks.jsx';
import { PageBanner, ErrorState } from '../components/common.jsx';
import { ADMISSIONS, CONTACT } from '../data/site.js';
import NotFound from './NotFound.jsx';
import { Link } from 'react-router-dom';

/** Renders any archived WordPress page from its extracted blocks. */
export default function ContentPage() {
  const { slug } = useParams();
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

  const hasBlocks = data?.blocks?.length > 0;
  const admissionsClosed = Date.now() > Date.parse(`${ADMISSIONS.deadlineISO}T23:59:59Z`);
  const datedPage = ['academic-calendar', 'fees-schedule', 'admission-list'].includes(slug);
  const widePage = data.blocks?.some((block) => ['people', 'infoBox'].includes(block.type));

  return (
    <>
      <PageBanner
        title={data.hero_title || data.title}
        crumbs={[{ label: data.title }]}
      />
      <section className="section">
        <div className={`container${widePage ? '' : ' container--narrow'} content-page`}>
          {datedPage && (
            <aside className="content-page__notice">
              <strong>Check the academic year</strong>
              <p>These documents and notices were recovered from the College’s previous website. For the latest dates, fees or admission status, <Link to="/contact-us">contact the College</Link>.</p>
            </aside>
          )}
          {slug === 'admission-to-foso-college-of-education' && (
            <aside className="admissions-callout" aria-labelledby="current-admissions-title">
              <span className="chip">{admissionsClosed ? 'Published application deadline has passed' : 'Admissions open'}</span>
              <h2 id="current-admissions-title">{ADMISSIONS.academicYear} admissions</h2>
              <p>
                The published closing date for the four-year Bachelor of Education programme {admissionsClosed ? 'was' : 'is'}{' '}
                <strong>{ADMISSIONS.deadline}</strong>. The application voucher costs {ADMISSIONS.fee}.
              </p>
              <div className="admissions-callout__actions">
                <a className="btn btn--primary" href={ADMISSIONS.portal} target="_blank" rel="noreferrer">
                  Open application portal
                </a>
                <a className="btn btn--outline" href="tel:+233303981273">Call admissions</a>
              </div>
            </aside>
          )}
          {hasBlocks ? (
            <Blocks blocks={data.blocks} />
          ) : (
            <div className="empty-state">
              <p>
                This page does not have published content yet. Please{' '}
                <a href="/contact-us">contact the College</a> if you were looking for something specific.
              </p>
            </div>
          )}
          <aside className="content-page__contact">
            <div><span className="eyebrow">Need a hand?</span><h2>Speak to the College</h2><p>Ask about programmes, student services or the latest published information.</p></div>
            <div className="content-page__actions"><Link className="btn btn--primary" to="/contact-us">Contact us</Link><a className="btn btn--outline" href={CONTACT.phoneHref}>{CONTACT.phone}</a></div>
          </aside>
        </div>
      </section>
    </>
  );
}
