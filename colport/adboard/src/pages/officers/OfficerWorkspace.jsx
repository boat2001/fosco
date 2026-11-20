import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { MdArrowForward, MdRefresh, MdSearch, MdDownload, MdAdd, MdEdit } from "react-icons/md";
import PageHeader from "../../components/ui/PageHeader";
import StatCard from "../../components/ui/StatCard";
import { api } from "../../lib/api";
import { useAuth } from "../../lib/auth-context";
import { useOfficeMeta } from "../../lib/office-meta";
import { officerPages, officerResources } from "./officer-config";
import "./OfficerWorkspace.css";

const PAGE_SIZE = 10;
const label = (key) => key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
const userHasRole = (user, roles) => [...(user?.roles || []), user?.activeRole].some((role) => roles.includes(role));

const money = new Intl.NumberFormat("en-GH", { style: "currency", currency: "GHS" });
// Date-only values are stored at UTC midnight; formatting in UTC keeps the day the officer chose.
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const moment = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

const display = (row, column) => {
  const value = column.type === "ref" ? row[column.key + "Label"] : row[column.key];
  if (value == null || value === "") return "—";
  if (column.type === "money") return money.format(Number(value));
  if (column.type === "date") return day.format(new Date(value));
  if (column.type === "datetime") return moment.format(new Date(value));
  return String(value);
};
const csvCell = (value) => {
  const text = String(value ?? "");
  return '"' + (/^[=+@\-\t\r]/.test(text) ? "'" + text : text).replace(/"/g, '""') + '"';
};
const isStatus = (column) => ["status", "dueState", "level"].includes(column.key);
const COMPACT_TYPES = new Set(["date", "datetime", "time", "money", "int"]);
const MONEY_KEYS = new Set(["amount", "statementTotal", "systemTotal", "variance"]);

/** Older office pages describe their records locally; give them the same shape as server-described ones. */
const fromLocal = (key, local, user) => ({
  key,
  title: local.title,
  endpoint: local.endpoint,
  columns: local.columns.map((column) => ({
    key: column,
    label: label(column),
    type: MONEY_KEYS.has(column) ? "money" : column.endsWith("At") ? "datetime" : "text",
  })),
  fields: local.fields.map((field) => ({
    key: field,
    label: label(field),
    type: field === "amount" ? "money" : field === "report" ? "longtext" : "text",
    required: true,
  })),
  canWrite: local.fields.length > 0,
  canUpdate: false,
  attention: local.openStatuses?.length ? { key: "status", values: local.openStatuses, label: "open" } : null,
  decisions: key === "approvals" && userHasRole(user, ["finance_office", "principal"]),
  filter: key === "teaching" ? (row) => row.isLecturer || ["lecturer", "dual"].includes(row.staffType) : null,
});

const fromServer = (meta) => {
  const fields = new Map(meta.fields.map((field) => [field.key, field]));
  return {
    key: meta.key,
    title: meta.title,
    endpoint: "/offices/" + meta.key,
    columns: meta.columns.map((key) => {
      const field = fields.get(key);
      return field ? { ...field, label: field.columnLabel || field.label } : { key, ...meta.derived?.[key] };
    }),
    fields: meta.fields.filter((field) => !field.readOnly),
    canWrite: meta.canWrite,
    canUpdate: meta.canUpdate,
    attention: meta.attention ? { key: "status", ...meta.attention } : null,
  };
};

/** A form value as the input expects it: dates as YYYY-MM-DD, everything else as text. */
const inputValue = (field, row) => {
  const value = row?.[field.key];
  if (value == null) return field.default ?? "";
  return field.type === "date" ? String(value).slice(0, 10) : String(value);
};

function FieldInput({ field, row, options }) {
  const common = { name: field.key, required: field.required, defaultValue: inputValue(field, row) };
  if (field.type === "longtext") return <textarea {...common} maxLength={field.maxLength || 5000} />;
  if (field.type === "enum") {
    return <select {...common}>{!field.required && <option value="">—</option>}{field.options.map((option) => <option key={option}>{option}</option>)}</select>;
  }
  if (field.type === "ref") {
    return <select {...common}><option value="" disabled>{options ? "Choose…" : "Loading…"}</option>{(options || []).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>;
  }
  if (field.type === "int" || field.type === "money") {
    return <input {...common} type="number" inputMode="decimal" min={field.min ?? 0} max={field.max} step={field.type === "money" ? "0.01" : "1"} />;
  }
  const type = { date: "date", time: "time", email: "email" }[field.type] || "text";
  return <input {...common} type={type} maxLength={type === "text" ? field.maxLength || 200 : undefined} />;
}

function RecordDialog({ config, editing, onClose, onSaved }) {
  const dialogRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [refOptions, setRefOptions] = useState({});
  const errorRef = useRef(null);
  const row = editing === true ? null : editing;
  const fields = config.fields.filter((field) => !(row && field.createOnly));

  useEffect(() => {
    dialogRef.current?.showModal();
    let cancelled = false;
    // Linked records (the vehicle on a trip, the title on a loan) are chosen from their own lists.
    for (const field of fields.filter((item) => item.type === "ref")) {
      api.get("/offices/" + field.ref).then((rows) => {
        if (cancelled || !Array.isArray(rows)) return;
        setRefOptions((previous) => ({ ...previous, [field.key]: rows.map((item) => ({ value: item.id, label: item[field.refLabel] })) }));
      }).catch(() => { if (!cancelled) setError(`Couldn't load the ${field.label.toLowerCase()} list.`); });
    }
    return () => { cancelled = true; };
    // The field list is fixed for the life of the dialog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // On a long form the server's message would otherwise sit below the fold.
  useEffect(() => { if (error) errorRef.current?.scrollIntoView({ block: "nearest" }); }, [error]);

  const close = () => { if (!saving) onClose(); };
  const submit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const data = Object.fromEntries(fields.map((field) => [field.key, String(form.get(field.key) ?? "").trim()]));
    setSaving(true);
    setError("");
    try {
      if (row) await api.patch(config.endpoint + "/" + encodeURIComponent(row.id), data);
      else await api.post(config.endpoint, data);
      onSaved(row ? "Changes saved." : "Record saved.");
    } catch (err) {
      setError(err.message || "Unable to save. Please try again.");
      setSaving(false);
    }
  };

  return <dialog className="officer-dialog" ref={dialogRef} aria-labelledby="officer-dialog-title" onCancel={(event) => { event.preventDefault(); close(); }}>
    <form onSubmit={submit}>
      <h2 id="officer-dialog-title">{row ? "Edit record" : "Add to " + config.title.toLowerCase()}</h2>
      <p>{row ? "Update the details and save." : "Fields marked * are required."}</p>
      {fields.map((field) => <label key={field.key}>
        <span>{field.label}{field.required && <span aria-hidden="true"> *</span>}</span>
        <FieldInput field={field} row={row} options={refOptions[field.key]} />
        {field.help && <small>{field.help}</small>}
      </label>)}
      {error && <p className="officer-form-error" role="alert" ref={errorRef}>{error}</p>}
      <div className="officer-actions"><button type="button" disabled={saving} onClick={close}>Cancel</button><button className="officer-primary" disabled={saving} type="submit">{saving ? "Saving…" : row ? "Save changes" : "Save record"}</button></div>
    </form>
  </dialog>;
}

function ResourcePanel({ config, onCount }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [decision, setDecision] = useState(null);
  const triggerRef = useRef(null);
  const { key, endpoint, filter, attention } = config;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    onCount(key, null);
    api.get(endpoint).then((data) => {
      if (cancelled) return;
      if (!Array.isArray(data)) throw new Error("The server returned an unexpected response.");
      const records = filter ? data.filter(filter) : data;
      setRows(records);
      onCount(key, { total: records.length, attention: attention ? records.filter((row) => attention.values.includes(row[attention.key])).length : null });
    }).catch((err) => { if (!cancelled) setError(err.message || "Unable to load records."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [key, endpoint, filter, attention, revision, onCount]);

  const statusKey = config.columns.some((column) => column.key === "status") ? "status" : config.columns.find(isStatus)?.key;
  const statuses = statusKey ? [...new Set(rows.map((row) => row[statusKey]).filter(Boolean))] : [];
  const filtered = rows.filter((row) => (!status || row[statusKey] === status) &&
    config.columns.some((column) => display(row, column).toLowerCase().includes(query.toLowerCase())));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const hasActions = config.canUpdate || config.decisions;

  const saveDecision = async () => {
    setSaving(true);
    setNotice("");
    try {
      await api.patch(endpoint + "/" + encodeURIComponent(decision.id), { status: decision.status });
      setDecision(null);
      setNotice("Decision saved.");
      setRevision((value) => value + 1);
    } catch (err) { setNotice(err.message || "Unable to save the decision."); }
    finally { setSaving(false); }
  };
  const exportRows = () => {
    const csv = [config.columns.map((column) => column.label), ...filtered.map((row) => config.columns.map((column) => display(row, column)))]
      .map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = key + ".csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const closeDialog = (message) => {
    setEditing(null);
    if (message) { setNotice(message); setRevision((value) => value + 1); }
    triggerRef.current?.focus();
  };

  const actions = (row) => {
    if (config.decisions) {
      return String(row.status).toLowerCase() === "pending"
        ? <div className="officer-actions"><button type="button" disabled={saving} onClick={() => setDecision({ ...row, status: "Approved" })}>Approve<span className="officer-sr-only"> {row.title}</span></button><button type="button" disabled={saving} onClick={() => setDecision({ ...row, status: "Rejected" })}>Reject<span className="officer-sr-only"> {row.title}</span></button></div>
        : "Recorded";
    }
    return <button type="button" onClick={(event) => { triggerRef.current = event.currentTarget; setNotice(""); setEditing(row); }}><MdEdit aria-hidden="true" /> Edit<span className="officer-sr-only"> {display(row, config.columns[0])}</span></button>;
  };

  return <section className="officer-panel" aria-labelledby={key + "-title"}>
    <div className="officer-panel-heading">
      <div><h2 id={key + "-title"}>{config.title}</h2><p>{loading ? "Loading records…" : error ? "Records unavailable" : rows.length + (rows.length === 1 ? " record" : " records") + (config.canWrite ? "" : " · view only")}</p></div>
      <div className="officer-actions">
        <button type="button" disabled={loading} onClick={() => setRevision((value) => value + 1)}><MdRefresh /> Refresh</button>
        <button type="button" disabled={loading || !!error || !filtered.length} onClick={exportRows}><MdDownload /> Export</button>
        {config.canWrite && config.fields.length > 0 && <button type="button" className="officer-primary" onClick={(event) => { triggerRef.current = event.currentTarget; setNotice(""); setEditing(true); }}><MdAdd /> Add record</button>}
      </div>
    </div>
    <div className="officer-filters">
      <label className="officer-search"><MdSearch /><span className="officer-sr-only">Search {config.title}</span><input type="search" placeholder={"Search " + config.title.toLowerCase()} value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></label>
      {statuses.length > 0 && <label><span className="officer-sr-only">Filter {config.title} by status</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label>}
    </div>
    {decision && <div className="officer-decision" role="region" aria-label="Review funding decision">
      <strong>{decision.status === "Approved" ? "Approve" : "Reject"}: {decision.title}</strong>
      <p>Amount: {money.format(Number(decision.amount))}. Confirm to record this decision.</p>
      <div className="officer-actions"><button type="button" disabled={saving} onClick={() => setDecision(null)}>Cancel</button><button type="button" className="officer-primary" disabled={saving} onClick={saveDecision}>{saving ? "Saving…" : "Confirm decision"}</button></div>
    </div>}
    {notice && !editing && <p className="officer-notice" role="status">{notice}</p>}
    {loading ? <div className="officer-state" role="status">Loading {config.title.toLowerCase()}…</div> :
      error ? <div className="officer-state" role="alert"><h3>We couldn't load these records</h3><p>{error}</p><button type="button" onClick={() => setRevision((value) => value + 1)}>Try again</button></div> :
      !filtered.length ? <div className="officer-state"><h3>{rows.length ? "No matching records" : "No records yet"}</h3><p>{rows.length ? "Try another search or status filter." : config.canWrite ? "Use Add record to start this register." : "Records will appear here when the office adds them."}</p>{rows.length > 0 && <button type="button" onClick={() => { setQuery(""); setStatus(""); }}>Clear filters</button>}</div> :
      <><div className="officer-table-scroll"><table><caption className="officer-sr-only">{config.title}</caption>
        <thead><tr>{config.columns.map((column) => <th scope="col" key={column.key}>{column.label}</th>)}{hasActions && <th scope="col"><span className="officer-sr-only">Actions</span></th>}</tr></thead>
        <tbody>{visible.map((row) => <tr key={row.id}>{config.columns.map((column) => <td key={column.key} className={COMPACT_TYPES.has(column.type) ? "officer-nowrap" : undefined}>{isStatus(column) && row[column.key] ? <span className="officer-status" data-tone={row[column.key]}>{display(row, column)}</span> : display(row, column)}</td>)}{hasActions && <td>{actions(row)}</td>}</tr>)}</tbody>
      </table></div>
      <div className="officer-pagination"><span>{filtered.length} results · Page {currentPage} of {pages}</span><div><button type="button" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button><button type="button" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Next</button></div></div></>}
    {editing && <RecordDialog config={config} editing={editing} onClose={() => closeDialog()} onSaved={closeDialog} />}
  </section>;
}

export default function OfficerWorkspace({ pageKey }) {
  const page = officerPages[pageKey];
  const { user } = useAuth();
  const needsServer = page.resources.some((key) => !officerResources[key]);
  const { meta, error } = useOfficeMeta(user, needsServer);
  const [counts, setCounts] = useState({});
  // State setter identity is stable; panels can publish counts without refetch loops.
  const onCount = useCallback((key, value) => setCounts((previous) => ({ ...previous, [key]: value })), []);
  const [configs, setConfigs] = useState({});

  // Build each panel's config once per data source, so panels don't refetch on every render.
  useEffect(() => {
    const next = {};
    for (const key of page.resources) {
      if (officerResources[key]) next[key] = fromLocal(key, officerResources[key], user);
      else if (meta?.has(key)) next[key] = fromServer(meta.get(key));
    }
    setConfigs(next);
  }, [page, meta, user]);

  const missing = meta ? page.resources.filter((key) => !officerResources[key] && !meta.has(key)) : [];
  const waiting = needsServer && !meta && !error;

  return <main className="officer-workspace">
    <Helmet><title>{page.title} | Adboard</title></Helmet>
    <PageHeader title={page.title} subtitle={page.subtitle} />
    {page.links && <nav className="officer-shortcuts" aria-label="Office workspaces">{page.links.map(([title, path]) => <Link key={path} to={"/" + path}>{title}<MdArrowForward /></Link>)}</nav>}
    {error && <div className="officer-state" role="alert"><h3>We couldn't open this office</h3><p>{error}</p></div>}
    {waiting && <div className="officer-state" role="status">Loading…</div>}
    {missing.length > 0 && <div className="officer-state" role="note"><h3>Some records are not available to you</h3><p>Ask the ICT office to check your role if you need them.</p></div>}
    <div className="officer-stats">{page.resources.filter((key) => configs[key]).map((key) => {
      const count = counts[key];
      const { attention } = configs[key];
      return <StatCard key={key} title={configs[key].title} value={count?.total ?? "—"} details={attention && count?.attention != null ? `${count.attention} ${attention.label}` : "Current college records"} />;
    })}</div>
    {page.resources.filter((key) => configs[key]).map((key) => <ResourcePanel key={key} config={configs[key]} onCount={onCount} />)}
  </main>;
}
