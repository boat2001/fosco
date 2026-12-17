import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAsync } from '../hooks.js';
import { PageLayout } from '../components/PageLayout.jsx';
import { Loading, ErrorState, formatDate } from '../components/common.jsx';
import { Icon } from '../components/Icons.jsx';
import { Img } from '../components/Img.jsx';
import { CONTACT } from '../data/site.js';

const FALLBACK_IMAGE = '/media/2022/07/99A5086-scaled.jpg';
const PAGE = 9;
const year = (post) => new Date(post.date).getFullYear();
const isEvent = (post) => post.categories?.includes('Events');
const href = (post) => `/news/${post.slug}`;

/** "3 days ago", "2 months ago", or nothing for anything over a year. */
function ago(date) {
  const days = Math.floor((Date.now() - new Date(date)) / 86400000);
  if (days < 1) return 'Today';
  if (days < 30) return `${days} day${days > 1 ? 's' : ''} ago`;
  const months = Math.floor(days / 30.4);
  return months < 12 ? `${months} month${months > 1 ? 's' : ''} ago` : null;
}

function Tags({ post, light = false }) {
  return (
    <span className={`news-tags${light ? ' news-tags--light' : ''}`}>
      <span className="news-tag">{isEvent(post) ? 'Event' : 'College news'}</span>
      <time dateTime={post.date}>{formatDate(post.date)}</time>
    </span>
  );
}

/** A photo story with its headline over the picture. */
function Cover({ post, lead = false }) {
  const fresh = lead && ago(post.date);
  return (
    <article className={`cover${lead ? ' cover--lead' : ''}`}>
      <Img src={post.image || FALLBACK_IMAGE} alt="" loading={lead ? undefined : 'lazy'} />
      <div className="cover__body">
        {lead && <span className="cover__flag"><span className="live-dot" aria-hidden="true" />Latest{fresh ? ` · ${fresh}` : ''}</span>}
        <Tags post={post} light />
        {lead ? <h2><Link to={href(post)}>{post.title}</Link></h2> : <h3><Link to={href(post)}>{post.title}</Link></h3>}
        {lead && post.excerpt && <p>{post.excerpt}…</p>}
        {lead && <span className="cover__more">Read the full story <Icon name="arrowRight" size={16} /></span>}
      </div>
    </article>
  );
}

export function StoryCard({ post }) {
  return (
    <article className="story-card">
      <div className="story-card__media">
        <Img src={post.image || FALLBACK_IMAGE} alt="" loading="lazy" />
        <span className="story-card__date" aria-hidden="true">
          <b>{new Date(post.date).getDate()}</b>
          {new Date(post.date).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })}
        </span>
      </div>
      <div className="story-card__body">
        <Tags post={post} />
        <h3><Link to={href(post)}>{post.title}</Link></h3>
        {post.excerpt && <p>{post.excerpt}…</p>}
        <span className="story-card__more">Read story <Icon name="arrowRight" size={14} /></span>
      </div>
    </article>
  );
}

/**
 * The newsroom: the latest story as a full photo cover with two more beside
 * it, then every story in a filterable grid, and ways to keep up.
 */
export default function News() {
  const { data, loading, error } = useAsync(() => api.news({ limit: 100 }), []);
  const posts = useMemo(() => data?.items || [], [data]);
  const [lead, ...rest] = posts;
  const side = rest.slice(0, 2);

  const [topic, setTopic] = useState('all');
  const [when, setWhen] = useState('all');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  const years = [...new Set(posts.map(year))];
  const q = query.trim().toLowerCase();
  const filtering = topic !== 'all' || when !== 'all' || q;
  // With no filter the grid carries on from the three stories above it.
  const pool = filtering ? posts : rest.slice(2);
  const matches = pool.filter((p) =>
    (topic === 'all' || (topic === 'events' ? isEvent(p) : !isEvent(p))) &&
    (when === 'all' || year(p) === when) &&
    (!q || `${p.title} ${p.excerpt || ''}`.toLowerCase().includes(q)));
  const reset = () => { setTopic('all'); setWhen('all'); setQuery(''); setShown(PAGE); };
  const pick = (setter) => (value) => { setter(value); setShown(PAGE); };

  return (
    <PageLayout title="News" description="Stories, ceremonies and milestones from Foso College of Education.">
      {loading && <Loading rows={3} />}
      {error && <ErrorState error={error} />}

      {!loading && !error && posts.length === 0 && (
        <div className="empty-state"><p>No stories have been published yet.</p></div>
      )}

      {lead && (
        <>
          <header className="newsroom-head">
            <div>
              <span className="eyebrow">FOSCO Bulletin</span>
              <h2>News from campus</h2>
            </div>
            <dl className="newsroom-head__facts">
              <div><dt>{posts.length}</dt><dd>stories</dd></div>
              <div><dt>{posts.filter(isEvent).length}</dt><dd>events covered</dd></div>
              <div><dt>{year(posts.at(-1))}</dt><dd>reporting since</dd></div>
            </dl>
          </header>

          <section className="covers" aria-label="Top stories">
            <Cover post={lead} lead />
            {side.length > 0 && <div className="covers__side">{side.map((p) => <Cover key={p.slug} post={p} />)}</div>}
          </section>

          <section className="news-all" aria-labelledby="news-all-title">
            <div className="news-all__head">
              <h2 id="news-all-title">{filtering ? 'Matching stories' : 'More stories'}</h2>
              <label className="news-search">
                <Icon name="search" size={16} />
                <span className="sr-only">Search the news</span>
                <input type="search" placeholder="Search stories" value={query} onChange={(e) => pick(setQuery)(e.target.value)} />
              </label>
            </div>
            <div className="news-filters" role="group" aria-label="Filter stories">
              {[['all', 'All stories'], ['news', 'College news'], ['events', 'Events']].map(([key, label]) => (
                <button key={key} type="button" aria-pressed={topic === key} onClick={() => pick(setTopic)(key)}>{label}</button>
              ))}
              <span className="news-filters__rule" aria-hidden="true" />
              {years.map((y) => (
                <button key={y} type="button" aria-pressed={when === y} onClick={() => pick(setWhen)(when === y ? 'all' : y)}>{y}</button>
              ))}
              {filtering && <button type="button" className="news-filters__clear" onClick={reset}><Icon name="close" size={14} /> Clear</button>}
            </div>

            {matches.length ? (
              <>
                <div className="story-grid">{matches.slice(0, shown).map((p) => <StoryCard key={p.slug} post={p} />)}</div>
                {matches.length > shown && (
                  <div className="news-more">
                    <button type="button" className="btn btn--outline" onClick={() => setShown((n) => n + PAGE)}>
                      Show more stories <span className="news-more__count">{matches.length - shown}</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="news-empty">
                <Icon name="search" size={22} />
                <p>No stories match. <button type="button" onClick={reset}>Show every story</button></p>
              </div>
            )}
          </section>

          <section className="news-keep" aria-label="Keep up with FOSCO">
            <Link to="/events" className="news-keep__card news-keep__card--events">
              <span className="news-keep__head"><Icon name="calendar" size={22} /><strong>Events</strong></span>
              <span>Congregations, durbars, homecomings and what is coming up next.</span>
              <span className="news-keep__go">See events <Icon name="arrowRight" size={14} /></span>
            </Link>
            <Link to="/notices" className="news-keep__card">
              <span className="news-keep__head"><Icon name="bell" size={22} /><strong>Noticeboard</strong></span>
              <span>Official notices from College offices, with deadlines.</span>
              <span className="news-keep__go">Read notices <Icon name="arrowRight" size={14} /></span>
            </Link>
            <div className="news-keep__card news-keep__card--social">
              <span className="news-keep__head"><Icon name="megaphone" size={22} /><strong>Follow FOSCO</strong></span>
              <span>Photos and updates as they happen.</span>
              <ul className="news-keep__social">
                {CONTACT.social.map((s) => (
                  <li key={s.label}><a href={s.href} target="_blank" rel="noreferrer" aria-label={s.label}><Icon name={s.icon} size={18} /></a></li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}
    </PageLayout>
  );
}
