import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAsync } from '../hooks.js';
import { PageLayout } from '../components/PageLayout.jsx';
import { Loading, ErrorState, formatDate } from '../components/common.jsx';
import { Icon } from '../components/Icons.jsx';
import { Img } from '../components/Img.jsx';

const FALLBACK_IMAGE = '/media/2022/07/99A5086-scaled.jpg';
const year = (post) => new Date(post.date).getFullYear();

function Meta({ post }) {
  return (
    <span className="story__meta">
      <time dateTime={post.date}>{formatDate(post.date)}</time>
      {post.categories?.includes('Events') && <span className="story__tag">Event</span>}
    </span>
  );
}

/**
 * The newsroom as a front page: a masthead, the lead story, two stories
 * beside it, and everything older filed by year.
 */
export default function News() {
  const { data, loading, error } = useAsync(() => api.news({ limit: 100 }), []);
  const posts = data?.items || [];
  const [lead, ...rest] = posts;
  const side = rest.slice(0, 2);
  const archive = rest.slice(2);
  const years = [...new Set(archive.map(year))];
  const today = new Date();

  return (
    <PageLayout title="News" description="Stories, ceremonies and milestones from Foso College of Education.">
      {loading && <Loading rows={3} />}
      {error && <ErrorState error={error} />}

      {!loading && !error && posts.length === 0 && (
        <div className="empty-state"><p>No stories have been published yet.</p></div>
      )}

      {lead && (
        <>
          <header className="masthead">
            <span>{today.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
            <strong>The FOSCO Bulletin</strong>
            <span>{posts.length} stories · Since {year(posts.at(-1))}</span>
          </header>

          <div className="front">
            <article className="story story--lead">
              <Link to={`/news/${lead.slug}`} className="story__media">
                <Img src={lead.image || FALLBACK_IMAGE} alt="" />
                <span className="story__badge">Latest</span>
              </Link>
              <div className="story__body">
                <Meta post={lead} />
                <h2><Link to={`/news/${lead.slug}`}>{lead.title}</Link></h2>
                {lead.excerpt && <p>{lead.excerpt}…</p>}
                <Link to={`/news/${lead.slug}`} className="story__more">Read the full story <Icon name="arrowRight" size={16} /></Link>
              </div>
            </article>

            {side.length > 0 && (
              <div className="front__side">
                {side.map((post) => (
                  <article key={post.slug} className="story story--side">
                    <Link to={`/news/${post.slug}`} className="story__media"><Img src={post.image || FALLBACK_IMAGE} alt="" loading="lazy" /></Link>
                    <div className="story__body">
                      <Meta post={post} />
                      <h3><Link to={`/news/${post.slug}`}>{post.title}</Link></h3>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {archive.length > 0 && (
            <section className="archive" aria-labelledby="archive-title">
              <h2 id="archive-title" className="archive__title">From the archive</h2>
              {years.map((y) => (
                <div key={y} className="archive__year">
                  <span className="archive__label">{y}</span>
                  <ul>
                    {archive.filter((p) => year(p) === y).map((post) => (
                      <li key={post.slug}>
                        <Link to={`/news/${post.slug}`} className="archive__item">
                          <Img src={post.image || FALLBACK_IMAGE} alt="" loading="lazy" />
                          <span>
                            <Meta post={post} />
                            <strong>{post.title}</strong>
                          </span>
                          <Icon name="arrowRight" size={16} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </PageLayout>
  );
}
