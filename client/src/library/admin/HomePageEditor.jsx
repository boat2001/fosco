import { useEffect, useState } from 'react';
import { Icon } from '../../components/Icons.jsx';
import { libraryApi } from '../api.js';
import { to } from '../base.js';
import { useSettings } from '../Chrome.jsx';
import { youtubeId } from '../HomeSections.jsx';
import { ImageField } from './Collections.jsx';
import { useToast } from './shared.jsx';
import seed from '../seed.json';

const KEYS = ['librarian', 'stats', 'youtube', 'gallery'];
const pickKeys = (s) => Object.fromEntries(KEYS.map((k) => [k, s[k] ?? seed.settings[k]]));

/** A list of rows that can be added to and removed from. */
function RowList({ rows, onChange, blank, max, addLabel, render }) {
  const set = (i, patch) => onChange(rows.map((r, n) => (n === i ? { ...r, ...patch } : r)));
  return (
    <>
      <div className="la-quote-edit-list">
        {rows.map((row, i) => (
          <div className="la-quote-edit" key={i}>
            <div className="la-quote-edit__head">
              <strong>{i + 1}</strong>
              <button type="button" className="la-icon-btn la-icon-btn--danger" aria-label={`Remove ${i + 1}`} onClick={() => onChange(rows.filter((_, n) => n !== i))}>
                <Icon name="close" size={15} />
              </button>
            </div>
            {render(row, (patch) => set(i, patch), i)}
          </div>
        ))}
      </div>
      <button type="button" className="btn btn--outline btn--sm" onClick={() => onChange([...rows, blank])} disabled={rows.length >= max}>
        <Icon name="plus" size={14} />{addLabel}
      </button>
    </>
  );
}

/** The home page sections: the Librarian's message, figures, YouTube and the photo gallery. */
export function HomePageEditor() {
  const { setSettings } = useSettings();
  const [form, setForm] = useState(null);
  const [snapshot, setSnapshot] = useState('');
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  useEffect(() => {
    libraryApi.admin.settings().then((x) => {
      const value = pickKeys(x);
      setForm(value);
      setSnapshot(JSON.stringify(value));
    }).catch((e) => toast(e.message, 'error'));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!form) return <section className="la-section"><div className="skeleton" style={{ height: 400 }} /></section>;
  const dirty = JSON.stringify(form) !== snapshot;
  const patch = (k, v) => setForm({ ...form, [k]: v });
  const lib = form.librarian || {};
  const yt = form.youtube || {};
  const badVideos = (yt.videos || []).filter((v) => v.trim() && !youtubeId(v));

  const save = async () => {
    setBusy(true);
    try {
      const clean = {
        librarian: { name: '', title: '', photo: '', message: '', ...lib },
        stats: (form.stats || []).filter((s) => s.value?.trim() && s.label?.trim()),
        youtube: { channel: (yt.channel || '').trim(), text: yt.text || '', videos: (yt.videos || []).map((v) => v.trim()).filter(Boolean) },
        gallery: (form.gallery || []).filter((p) => p.src?.trim()),
      };
      const saved = await libraryApi.admin.saveSettings(clean);
      setSettings((prev) => ({ ...prev, ...saved }));
      const next = pickKeys(saved);
      setForm(next);
      setSnapshot(JSON.stringify(next));
      toast('Home page saved. The website shows it now.');
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <section className="la-section">
      <header className="la-head">
        <div><h1>Home page</h1><p>The Librarian’s message, the library in figures, the photo gallery and the YouTube channel. A section with nothing in it stays hidden.</p></div>
        <div className="la-head__actions">
          <a href={to('/')} target="_blank" rel="noreferrer" className="btn btn--outline"><Icon name="external" size={15} />View page</a>
          <button type="button" className="btn btn--primary" onClick={save} disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save changes'}</button>
        </div>
      </header>

      <div className="la-grid la-grid--settings">
        <div className="la-card la-card--quotes">
          <div className="la-card__head"><div><h2>Message from the Librarian</h2><p className="la-muted">Shown on the home page once the message is filled in.</p></div></div>
          <div className="la-form__grid">
            <div className="field">
              <label htmlFor="la-lib-name">Name</label>
              <input id="la-lib-name" maxLength={120} value={lib.name || ''} onChange={(e) => patch('librarian', { ...lib, name: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="la-lib-title">Title</label>
              <input id="la-lib-title" maxLength={120} value={lib.title || ''} onChange={(e) => patch('librarian', { ...lib, title: e.target.value })} />
            </div>
            <div className="field la-field--wide">
              <label>Photo</label>
              <ImageField value={lib.photo} onChange={(photo) => patch('librarian', { ...lib, photo })} />
            </div>
            <div className="field la-field--wide">
              <label htmlFor="la-lib-msg">Message</label>
              <textarea id="la-lib-msg" rows={8} maxLength={5000} value={lib.message || ''} onChange={(e) => patch('librarian', { ...lib, message: e.target.value })} />
              <small className="la-hint">Leave a blank line between paragraphs.</small>
            </div>
          </div>
        </div>

        <div className="la-card">
          <div className="la-card__head"><div><h2>The library in figures</h2><p className="la-muted">Leave this empty to show counts from the catalogue (titles, books, past questions, project works, online resources).</p></div></div>
          <RowList
            rows={form.stats || []}
            onChange={(v) => patch('stats', v)}
            blank={{ value: '', label: '' }}
            max={6}
            addLabel="Add a figure"
            render={(row, set, i) => (
              <div className="la-form__grid">
                <div className="field">
                  <label htmlFor={`la-stat-v-${i}`}>Figure</label>
                  <input id={`la-stat-v-${i}`} maxLength={20} placeholder="e.g. 12,000+" value={row.value} onChange={(e) => set({ value: e.target.value })} />
                </div>
                <div className="field">
                  <label htmlFor={`la-stat-l-${i}`}>What it counts</label>
                  <input id={`la-stat-l-${i}`} maxLength={60} placeholder="e.g. Books" value={row.label} onChange={(e) => set({ label: e.target.value })} />
                </div>
              </div>
            )}
          />
        </div>

        <div className="la-card">
          <div className="la-card__head"><h2>YouTube channel</h2></div>
          <div className="field">
            <label htmlFor="la-yt-channel">Channel link</label>
            <input id="la-yt-channel" type="url" value={yt.channel || ''} onChange={(e) => patch('youtube', { ...yt, channel: e.target.value })} placeholder="https://www.youtube.com/@…" />
          </div>
          <div className="field">
            <label htmlFor="la-yt-text">Short description</label>
            <textarea id="la-yt-text" rows={2} maxLength={300} value={yt.text || ''} onChange={(e) => patch('youtube', { ...yt, text: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="la-yt-videos">Videos to show</label>
            <textarea id="la-yt-videos" rows={3} value={(yt.videos || []).join('\n')} onChange={(e) => patch('youtube', { ...yt, videos: e.target.value.split('\n') })} placeholder="One YouTube link per line" />
            <small className="la-hint">Up to three are shown.{badVideos.length > 0 && ` Not a YouTube video link: ${badVideos.join(', ')}`}</small>
          </div>
        </div>

        <div className="la-card la-card--quotes">
          <div className="la-card__head"><div><h2>Photo gallery</h2><p className="la-muted">Photos of the library. Visitors can open each one larger.</p></div></div>
          <RowList
            rows={form.gallery || []}
            onChange={(v) => patch('gallery', v)}
            blank={{ src: '', caption: '' }}
            max={24}
            addLabel="Add a photo"
            render={(row, set, i) => (
              <div className="la-form__grid">
                <div className="field la-field--wide">
                  <label>Photo</label>
                  <ImageField value={row.src} onChange={(src) => set({ src })} />
                </div>
                <div className="field la-field--wide">
                  <label htmlFor={`la-gal-c-${i}`}>Caption (optional)</label>
                  <input id={`la-gal-c-${i}`} maxLength={140} value={row.caption || ''} onChange={(e) => set({ caption: e.target.value })} />
                </div>
              </div>
            )}
          />
        </div>
      </div>
      {dirty && <p className="la-savebar"><span>You have unsaved changes.</span><button type="button" className="btn btn--primary btn--sm" onClick={save} disabled={busy}>Save changes</button></p>}
    </section>
  );
}
