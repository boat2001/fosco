import { useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icons.jsx';
import { useAsync } from '../../hooks.js';
import { libraryApi } from '../api.js';
import { to } from '../base.js';
import { LibBanner, useLibraryMeta } from '../Chrome.jsx';
import { LIBRARY, MISSION, POLICY_MISSION, RULES, VISION } from '../content.js';
import { Empty, Paragraphs, Skeletons } from '../ui.jsx';
import { NewsRow, PostDialog } from '../News.jsx';
import { Dialog } from '../../components/Dialog.jsx';

export function About() {
  useLibraryMeta('About the Library', `The mission and vision of the ${LIBRARY.name} at ${LIBRARY.college}.`);
  return (
    <>
      <LibBanner title="About the Library" crumbs={[{ label: 'About' }]} />
      <section className="section">
        <div className="container lib-about">
          <div className="lib-prose">
            <p className="lib-lead">
              The {LIBRARY.name} serves the students, lecturers and staff of {LIBRARY.college}, in print and online.
            </p>
            <p>
              Its collection includes printed and electronic books, periodicals, past questions and students’ project works,
              organised by the Library of Congress classification, with computers for the internet and online resources.
            </p>
            <h2 className="lib-h2">What we commit to</h2>
            <ul className="lib-checks">{MISSION.map((m) => <li key={m}><Icon name="check" size={16} />{m}</li>)}</ul>
          </div>
          <aside className="lib-vision">
            <h2>Vision</h2>
            <p>{VISION}</p>
            <h2>Mission</h2>
            <p>{POLICY_MISSION}</p>
            <Link to={to('/staff')} className="btn btn--light">Meet the staff <Icon name="arrowRight" size={15} /></Link>
          </aside>
        </div>
      </section>
    </>
  );
}

const initials = (name) => name.replace(/^(Mr|Mrs|Ms|Dr|Prof)\.?\s+/i, '').split(/\s+/).map((p) => p[0]).slice(0, 2).join('');

function Portrait({ person, size }) {
  return person.photo
    ? <img src={person.photo} alt="" width={size} height={size} loading="lazy" className="lib-person__photo" />
    : <span className="lib-person__photo lib-person__initials" aria-hidden="true">{initials(person.name)}</span>;
}

/** A staff member's full profile, opened from their card. */
function StaffProfile({ person, onClose }) {
  return (
    <Dialog title={person.name} eyebrow={person.title} onClose={onClose}>
      <div className="lib-profile">
        <Portrait person={person} size={140} />
        <div>
          {person.qualifications && <p className="lib-person__quals">{person.qualifications}</p>}
          {person.bio ? <Paragraphs text={person.bio} /> : <p className="lib-muted">No profile has been added yet.</p>}
          {(person.email || person.phone) && (
            <p className="lib-profile__contact">
              {person.email && <a href={`mailto:${person.email}`} className="btn btn--outline btn--sm"><Icon name="mail" size={14} />{person.email}</a>}
              {person.phone && <a href={`tel:${person.phone.replace(/[^+\d]/g, '')}`} className="btn btn--outline btn--sm"><Icon name="phone" size={14} />{person.phone}</a>}
            </p>
          )}
        </div>
      </div>
    </Dialog>
  );
}

export function Staff() {
  useLibraryMeta('Our Staff', 'The people at the FOSCO Library who can help you find what you need.');
  const { data, loading } = useAsync(() => libraryApi.staff(), []);
  const [open, setOpen] = useState(null);
  return (
    <>
      <LibBanner title="Our Staff" crumbs={[{ label: 'About' }, { label: 'Our Staff' }]} />
      <section className="section">
        <div className="container">
          {loading ? <Skeletons count={3} /> : data?.length ? (
            <ul className="lib-staff">
              {data.map((s) => (
                <li key={s.id}>
                  <button type="button" className="lib-person" onClick={() => setOpen(s)} aria-haspopup="dialog">
                    <Portrait person={s} size={120} />
                    <h2>{s.name}</h2>
                    <p className="lib-person__title">{s.title}</p>
                    <span className="lib-person__more">View profile <Icon name="arrowRight" size={14} /></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <Empty icon="users" title="Staff details are being updated" />}
        </div>
      </section>
      {open && <StaffProfile person={open} onClose={() => setOpen(null)} />}
    </>
  );
}

export function Policy() {
  useLibraryMeta('Library Rules', 'The rules every FOSCO Library user is asked to keep.');
  return (
    <>
      <LibBanner title="Library Rules" crumbs={[{ label: 'About' }, { label: 'Library Rules' }]} />
      <section className="section">
        <div className="container container--narrow">
          <ol className="lib-rule-list">{RULES.map((r) => <li key={r}>{r}</li>)}</ol>
        </div>
      </section>
    </>
  );
}

export function Faqs() {
  useLibraryMeta('FAQs', 'Answers to common questions about borrowing, using the library and finding material.');
  const { data, loading } = useAsync(() => libraryApi.faqs(), []);
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const out = new Map();
    for (const f of data || []) {
      if (!terms.every((t) => `${f.question} ${f.answer}`.toLowerCase().includes(t))) continue;
      if (!out.has(f.category)) out.set(f.category, []);
      out.get(f.category).push(f);
    }
    return [...out];
  }, [data, q]);

  return (
    <>
      <LibBanner title="Frequently Asked Questions" crumbs={[{ label: 'About' }, { label: 'FAQs' }]}>
        <label className="lib-catsearch lib-catsearch--sm">
          <Icon name="search" size={18} />
          <span className="sr-only">Search the FAQs</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the questions" />
        </label>
      </LibBanner>
      <section className="section">
        <div className="container container--narrow">
          {loading ? <Skeletons count={3} /> : groups.length ? groups.map(([cat, items]) => (
            <div key={cat} className="lib-faq-group">
              <h2 className="lib-h2">{cat}</h2>
              {items.map((f) => (
                <details key={f.id} className="lib-faq">
                  <summary>{f.question}<Icon name="chevronDown" size={18} /></summary>
                  <div><Paragraphs text={f.answer} /></div>
                </details>
              ))}
            </div>
          )) : <Empty icon="help" title="No questions match"><p>Try different words, or <Link to={to('/ask')}>ask a librarian</Link>.</p></Empty>}
          <aside className="lib-callout">
            <Icon name="chat" size={22} />
            <div><h2>Still have a question?</h2><p>Send it to a librarian and we will get back to you.</p></div>
            <Link to={to('/ask')} className="btn btn--primary">Ask a librarian</Link>
          </aside>
        </div>
      </section>
    </>
  );
}

export function News() {
  const [params, setParams] = useSearchParams();
  const slug = params.get('post');
  const { data, loading } = useAsync(() => libraryApi.posts(), []);
  const open = slug ? (data?.find((p) => p.slug === slug) || { slug, title: '' }) : null;
  useLibraryMeta(open?.title || 'News & Posts', 'Announcements, closures and news from the FOSCO Library.');
  // Opening a post adds ?post=slug, so it can be shared and Back closes it.
  const show = (p) => setParams({ post: p.slug });
  return (
    <>
      <LibBanner title="News & Posts" crumbs={[{ label: 'News & Posts' }]} />
      <section className="section">
        <div className="container">
          {loading ? <Skeletons count={3} /> : data?.length ? (
            <ul className="lib-newslist lib-newslist--page">
              {data.map((p) => <li key={p.id}><NewsRow post={p} onOpen={show} excerpt /></li>)}
            </ul>
          ) : <Empty icon="megaphone" title="No announcements yet" />}
        </div>
      </section>
      {open && <PostDialog key={open.slug} post={open} onClose={() => setParams({}, { replace: true })} />}
    </>
  );
}

/** Old post addresses (/news/slug) open the same post on the News page. */
export function PostRedirect() {
  const { slug } = useParams();
  return <Navigate to={`${to('/news')}?post=${encodeURIComponent(slug)}`} replace />;
}

export function LibNotFound() {
  useLibraryMeta('Page not found');
  return (
    <section className="section">
      <div className="container">
        <Empty icon="book" title="We couldn’t find that page">
          <p>It may have moved when the library website was rebuilt.</p>
          <p className="lib-empty__actions">
            <Link to={to('/')} className="btn btn--primary">Library home</Link>
            <Link to={to('/catalogue')} className="btn btn--outline">Search the catalogue</Link>
          </p>
        </Empty>
      </div>
    </section>
  );
}
