// Past questions and project works: the two collections students ask for most.

import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icons.jsx';
import { useAsync } from '../../hooks.js';
import { libraryApi } from '../api.js';
import { to } from '../base.js';
import { LibBanner, useLibraryMeta } from '../Chrome.jsx';
import { BookCover, Empty, Skeletons } from '../ui.jsx';
import { Dialog } from '../../components/Dialog.jsx';

/**
 * A past-question course or project work laid out like a book card (cover,
 * detail line, one-line title, status tag). The whole card opens `onOpen`.
 */
function ArchiveCard({ cover, format, title, by, status, onOpen }) {
  return (
    <article className="lib-book lib-book--doc">
      <BookCover book={cover} />
      <div className="lib-book__body">
        <span className="lib-book__format">{format}</span>
        <h3 title={title}><button type="button" onClick={onOpen}>{title}</button></h3>
        {by && <p className="lib-book__authors">{by}</p>}
        {status}
      </div>
    </article>
  );
}

/** A search box in the banner whose value lives in the URL (?q=). */
function BannerSearch({ placeholder }) {
  const [params, setParams] = useSearchParams();
  const [draft, setDraft] = useState(params.get('q') || '');
  useEffect(() => setDraft(params.get('q') || ''), [params]);
  const submit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(params);
    if (draft.trim()) next.set('q', draft.trim());
    else next.delete('q');
    next.delete('offset');
    setParams(next);
  };
  return (
    <form className="lib-catsearch" role="search" onSubmit={submit}>
      <Icon name="search" size={20} />
      <label htmlFor="lib-arch-q" className="sr-only">{placeholder}</label>
      <input id="lib-arch-q" type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} autoComplete="off" />
      <button type="submit" className="btn btn--primary">Search</button>
    </form>
  );
}

/** A compact dropdown filter bound to one URL parameter. */
function FilterSelect({ name, label, options, format = (v) => v }) {
  const [params, setParams] = useSearchParams();
  const value = params.get(name) || '';
  if (!options.length && !value) return null;
  return (
    <label className="lib-select">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => {
          const next = new URLSearchParams(params);
          if (e.target.value) next.set(name, e.target.value);
          else next.delete(name);
          next.delete('offset');
          setParams(next);
        }}
      >
        <option value="">{label}</option>
        {options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{format(o.value ?? o)}{o.count != null ? ` (${o.count})` : ''}</option>)}
      </select>
    </label>
  );
}

const distinct = (rows, key) => [...new Set(rows.map((r) => r[key]).filter(Boolean))].sort();

export function PastQuestions() {
  useLibraryMeta('Past Questions', 'Past examination questions from Foso College of Education, by course, level and year.');
  const { data, loading, error } = useAsync(() => libraryApi.pastQuestions(), []);
  const [params] = useSearchParams();
  const q = (params.get('q') || '').toLowerCase();
  const filters = ['programme', 'level', 'semester'].map((f) => [f, params.get(f) || '']);

  const courses = useMemo(() => {
    const terms = q.split(/\s+/).filter(Boolean);
    const groups = new Map();
    for (const p of data || []) {
      if (!terms.every((t) => `${p.course_code} ${p.course_title}`.toLowerCase().includes(t))) continue;
      if (!filters.every(([f, v]) => !v || p[f] === v)) continue;
      const key = `${p.course_code}|${p.course_title}`;
      if (!groups.has(key)) groups.set(key, { ...p, papers: [] });
      groups.get(key).papers.push(p);
    }
    return [...groups.values()];
  }, [data, q, params]); // eslint-disable-line react-hooks/exhaustive-deps
  const [open, setOpen] = useState(null);

  return (
    <>
      <LibBanner title="Past Questions" crumbs={[{ label: 'Find Materials' }, { label: 'Past Questions' }]}>
        <BannerSearch placeholder="Course code or course title" />
      </LibBanner>
      <section className="section">
        <div className="container">
          <div className="lib-arch-bar">
            <p>{loading ? 'Loading…' : `${courses.length} ${courses.length === 1 ? 'course' : 'courses'}`}</p>
            <div className="lib-arch-filters">
              <FilterSelect name="programme" label="Programme" options={distinct(data || [], 'programme')} />
              <FilterSelect name="level" label="Level" options={distinct(data || [], 'level')} format={(v) => `Level ${v}`} />
              <FilterSelect name="semester" label="Semester" options={distinct(data || [], 'semester')} />
            </div>
          </div>
          {error ? <Empty icon="alert" title="Past questions could not be loaded"><p>{error.message}</p></Empty>
            : loading ? <Skeletons count={6} className="lib-skel lib-skel--book" />
              : courses.length ? (
                <ul className="lib-book-grid">
                  {courses.map((c) => {
                    const online = c.papers.filter((p) => p.file).length;
                    return (
                      <li key={`${c.course_code}|${c.course_title}`}>
                        <ArchiveCard
                          cover={{ title: c.course_title, authors: c.course_code }}
                          format={[c.level && `Level ${c.level}`, `${c.papers.length} ${c.papers.length === 1 ? 'paper' : 'papers'}`].filter(Boolean).join(' · ')}
                          title={c.course_title}
                          by={c.programme}
                          status={online
                            ? <span className="lib-avail is-online"><Icon name="download" size={13} />{online} PDF{online === 1 ? '' : 's'}</span>
                            : <span className="lib-avail is-in"><Icon name="book" size={13} />In library</span>}
                          onOpen={() => setOpen(c)}
                        />
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <Empty icon="file" title={data?.length ? 'No past questions match' : 'No past questions online yet'}>
                  <p>{data?.length ? 'Try a different course code or clear the filters.' : 'Ask at the circulation desk for printed past questions.'}</p>
                </Empty>
              )}
        </div>
      </section>
      {open && <CourseDialog course={open} onClose={() => setOpen(null)} />}
    </>
  );
}

const PAGE = 24;

/** A course's papers, each a PDF link or a note that it is on the shelf. */
function CourseDialog({ course: c, onClose }) {
  return (
    <Dialog title={c.course_title} eyebrow={c.course_code || 'Past questions'} onClose={onClose}>
      <p className="lib-docdlg__meta">{[c.programme, c.level && `Level ${c.level}`].filter(Boolean).join(' · ')}</p>
      <ul className="lib-pq__papers">
        {c.papers.map((p) => {
          const label = [p.year, p.semester, p.exam_type !== 'End of semester' && p.exam_type].filter(Boolean).join(' · ');
          return (
            <li key={p.id}>
              {p.file ? (
                <a href={p.file} target="_blank" rel="noreferrer" className="lib-pq__paper">
                  <Icon name="download" size={14} />{label}<span className="sr-only"> (PDF, opens in a new tab)</span>
                </a>
              ) : (
                <span className="lib-pq__paper is-shelf" title="Ask for it at the circulation desk">
                  <Icon name="book" size={14} />{label} · in the library
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}

function ProjectCard({ p, onOpen }) {
  return (
    <ArchiveCard
      cover={{ title: p.title, authors: p.authors }}
      format={['Project', p.year].filter(Boolean).join(' · ')}
      title={p.title}
      by={p.authors}
      status={p.file
        ? <span className="lib-avail is-online"><Icon name="download" size={13} />Read PDF</span>
        : <span className="lib-avail is-in"><Icon name="book" size={13} />In library</span>}
      onOpen={() => onOpen(p)}
    />
  );
}

/** A project work in full: who, where, the abstract and how to read it. */
function ProjectDialog({ p, onClose }) {
  return (
    <Dialog title={p.title} eyebrow={['Project work', p.year].filter(Boolean).join(' · ')} onClose={onClose} wide>
      <dl className="lib-docdlg__facts">
        {p.authors && <div><dt>By</dt><dd>{p.authors}</dd></div>}
        {p.supervisor && <div><dt>Supervisor</dt><dd>{p.supervisor}</dd></div>}
        {p.department && <div><dt>Department</dt><dd>{p.department}</dd></div>}
        {p.programme && <div><dt>Programme</dt><dd>{p.programme}</dd></div>}
        {p.call_number && <div><dt>Call number</dt><dd><span className="lib-callno">{p.call_number}</span></dd></div>}
      </dl>
      {p.abstract && (
        <>
          <h3 className="lib-docdlg__h">Abstract</h3>
          <p className="lib-docdlg__abs">{p.abstract}</p>
        </>
      )}
      <p className="lib-proj__access">
        {p.file ? (
          <a href={p.file} target="_blank" rel="noreferrer" className="btn btn--primary btn--sm">
            <Icon name="download" size={14} />Read PDF<span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          <span className="lib-avail is-in"><Icon name="book" size={13} />Read it in the library</span>
        )}
      </p>
    </Dialog>
  );
}

export function ProjectWorks() {
  useLibraryMeta('Project Works', 'Project works by Foso College of Education students, searchable by topic, department and year.');
  const [params, setParams] = useSearchParams();
  const offset = Number(params.get('offset')) || 0;
  const query = {
    q: params.get('q') || '',
    department: params.get('department') || '',
    programme: params.get('programme') || '',
    year: params.get('year') || '',
    offset,
    limit: PAGE,
  };
  const { data, loading, error } = useAsync(() => libraryApi.projects(query), [params.toString()]);
  const [open, setOpen] = useState(null);
  const pages = data ? Math.ceil(data.total / PAGE) : 0;
  const page = Math.floor(offset / PAGE) + 1;
  const go = (n) => {
    const next = new URLSearchParams(params);
    next.set('offset', String((n - 1) * PAGE));
    setParams(next);
  };

  return (
    <>
      <LibBanner title="Project Works" crumbs={[{ label: 'Find Materials' }, { label: 'Project Works' }]}>
        <BannerSearch placeholder="Topic, author, supervisor or keyword" />
      </LibBanner>
      <section className="section">
        <div className="container lib-proj-wrap">
          <div className="lib-arch-bar">
            <p>{loading ? 'Searching…' : `${data?.total ?? 0} project ${data?.total === 1 ? 'work' : 'works'}`}</p>
            <div className="lib-arch-filters">
              <FilterSelect name="department" label="Department" options={data?.facets?.department || []} />
              <FilterSelect name="programme" label="Programme" options={data?.facets?.programme || []} />
              <FilterSelect name="year" label="Year" options={data?.facets?.year || []} />
            </div>
          </div>
          {error ? <Empty icon="alert" title="Project works could not be loaded"><p>{error.message}</p></Empty>
            : loading ? <Skeletons count={6} className="lib-skel lib-skel--book" />
              : data.items.length ? (
                <>
                  <ul className="lib-book-grid">{data.items.map((p) => <li key={p.id}><ProjectCard p={p} onOpen={setOpen} /></li>)}</ul>
                  {pages > 1 && (
                    <nav className="lib-pager" aria-label="Result pages">
                      <button type="button" className="btn btn--outline" disabled={page === 1} onClick={() => go(page - 1)}>Previous</button>
                      <span>Page {page} of {pages}</span>
                      <button type="button" className="btn btn--outline" disabled={page === pages} onClick={() => go(page + 1)}>Next</button>
                    </nav>
                  )}
                </>
              ) : (
                <Empty icon="cap" title="No project works match">
                  <p>Try other words, or <Link to={to('/ask?type=literature-search')}>ask for a literature search</Link>.</p>
                </Empty>
              )}
        </div>
      </section>
      {open && <ProjectDialog p={open} onClose={() => setOpen(null)} />}
    </>
  );
}
