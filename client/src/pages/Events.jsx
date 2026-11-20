import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAsync } from '../hooks.js';
import { PageLayout } from '../components/PageLayout.jsx';
import { Loading } from '../components/common.jsx';
import { Icon } from '../components/Icons.jsx';
import { Img } from '../components/Img.jsx';
import { CALENDAR } from '../data/academics.js';

const day = (iso) => iso.slice(0, 10);
const asDate = (iso) => new Date(day(iso) + 'T12:00:00');
const fmt = (iso, options) => asDate(iso).toLocaleDateString('en-GB', options);

/**
 * Events come from three places: those published in the admin console, the
 * ceremonies and workshops in the academic calendar, and news stories filed
 * under Events — which become the record of what has already happened.
 */
async function loadEvents() {
  const [published, news] = await Promise.all([
    api.events().catch(() => []),
    api.news({ limit: 100 }).then((r) => r.items).catch(() => []),
  ]);

  const fromAdmin = published.map((e) => ({
    key: 'e' + e.id, date: day(e.starts_at), end: e.ends_at && day(e.ends_at), title: e.title,
    text: e.description, location: e.location, image: e.image, source: 'College event',
  }));
  const fromCalendar = CALENDAR.semesters.flatMap((s) => s.entries
    .filter((e) => ['ceremony', 'workshop'].includes(e.type))
    .map((e) => ({
      key: 'c' + e.start + e.title, date: e.start, end: e.end, title: e.title, text: e.levels,
      location: 'Foso College of Education', source: `Academic calendar · ${s.label}`, href: '/academic-calendar',
    })));
  const fromNews = news
    .filter((p) => p.categories?.includes('Events'))
    .map((p) => ({
      key: 'n' + p.slug, date: day(p.date), title: p.title, text: p.excerpt && p.excerpt + '…',
      image: p.image, source: 'Read the story', href: `/news/${p.slug}`,
    }));

  // A calendar entry with a news story about it (shared key words, within a month) is the
  // same event told twice: keep the story, which has photos.
  // Compared on their first five letters, so "launch" matches "launches".
  const words = (text) => new Set((text.toLowerCase().match(/[a-z]{5,}/g) || []).map((w) => w.slice(0, 5)));
  const covered = (entry) => fromNews.some((story) => {
    const shared = [...words(entry.title)].filter((w) => words(story.title).has(w)).length;
    return shared >= 2 && Math.abs(asDate(story.date) - asDate(entry.date)) < 31 * 864e5;
  });
  return [...fromAdmin, ...fromCalendar.filter((e) => !covered(e)), ...fromNews];
}

function DateTile({ event }) {
  return (
    <span className="agenda__date">
      <span>{fmt(event.date, { weekday: 'short' })}</span>
      <b>{fmt(event.date, { day: 'numeric' })}</b>
      <span>{fmt(event.date, { month: 'short' })}</span>
    </span>
  );
}

function EventRow({ event }) {
  const body = (
    <>
      <DateTile event={event} />
      <span className="agenda__body">
        <strong>{event.title}</strong>
        {event.text && <span className="agenda__text">{event.text}</span>}
        <span className="agenda__meta">
          {event.location && <span><Icon name="pin" size={13} />{event.location}</span>}
          <span className="agenda__source">{event.source}{event.href && <Icon name="arrowRight" size={13} />}</span>
        </span>
      </span>
      {event.image && <Img src={event.image} alt="" loading="lazy" className="agenda__thumb" />}
    </>
  );
  return event.href ? <Link to={event.href} className="agenda__row">{body}</Link> : <div className="agenda__row">{body}</div>;
}

export default function Events() {
  const { data, loading } = useAsync(loadEvents, []);
  const today = new Date().toISOString().slice(0, 10);
  const { upcoming, past } = useMemo(() => {
    const all = data || [];
    return {
      upcoming: all.filter((e) => (e.end || e.date) >= today).sort((a, b) => a.date.localeCompare(b.date)),
      past: all.filter((e) => (e.end || e.date) < today).sort((a, b) => b.date.localeCompare(a.date)),
    };
  }, [data, today]);
  const [tab, setTab] = useState(null);
  const current = tab || (upcoming.length ? 'upcoming' : 'past');
  const list = current === 'upcoming' ? upcoming : past;
  const next = upcoming[0];

  // Group the agenda under month headings.
  const months = [];
  for (const event of list) {
    const label = fmt(event.date, { month: 'long', year: 'numeric' });
    if (months.at(-1)?.label !== label) months.push({ label, events: [] });
    months.at(-1).events.push(event);
  }

  return (
    <PageLayout title="Events" description="Ceremonies, workshops and gatherings at Foso College of Education.">
      {loading && <Loading rows={3} />}

      {!loading && (
        <>
          <div className={`next-up${next ? '' : ' next-up--empty'}`}>
            <span className="next-up__label">Next up</span>
            {next ? (
              <>
                <DateTile event={next} />
                <div>
                  <h2>{next.title}</h2>
                  <p>{fmt(next.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}{next.location && ` · ${next.location}`}</p>
                </div>
                <span className="next-up__count">
                  {Math.round((asDate(next.date) - asDate(today)) / 864e5) || 'Today'}
                  {Math.round((asDate(next.date) - asDate(today)) / 864e5) ? <small>days to go</small> : null}
                </span>
              </>
            ) : (
              <div>
                <h2>No upcoming events have been announced</h2>
                <p>New ceremonies and programmes appear here as soon as they are scheduled. Meanwhile, see the{' '}
                  <Link to="/academic-calendar">academic calendar</Link> or the <Link to="/notices">noticeboard</Link>.</p>
              </div>
            )}
          </div>

          <div className="segmented" role="tablist" aria-label="Events">
            <button type="button" role="tab" aria-selected={current === 'upcoming'} onClick={() => setTab('upcoming')}>Upcoming <span>{upcoming.length}</span></button>
            <button type="button" role="tab" aria-selected={current === 'past'} onClick={() => setTab('past')}>Past events <span>{past.length}</span></button>
          </div>

          {list.length === 0 ? (
            <p className="empty-state">Nothing to show here yet.</p>
          ) : (
            <div className="agenda" role="tabpanel">
              {months.map((m) => (
                <section key={m.label} className="agenda__month">
                  <h2>{m.label}</h2>
                  <ul>{m.events.map((e) => <li key={e.key}><EventRow event={e} /></li>)}</ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </PageLayout>
  );
}
