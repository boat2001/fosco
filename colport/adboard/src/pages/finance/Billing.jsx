import { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { Helmet } from "react-helmet";
import { PiReceipt, PiPlus, PiMagnifyingGlass } from "react-icons/pi";
import PageHeader from "../../../components/ui/PageHeader";
import EmptyState from "../../../components/ui/EmptyState";
import Skeleton from "../../../components/ui/Skeleton";
import "../MvpPages.css";
import { api, safeRequest } from "../../../lib/api";

const initialFees = [];

export default function Billing() {
  const [fees, setFees] = useState(initialFees);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const formRef = useRef(null);
  const [form, setForm] = useState({
    name: "",
    amount: "",
    category: "Core",
    appliesTo: "All levels"
  });

  const loadFees = useCallback(async () => {
    setIsLoading(true);
    setError("");
    const { data, error: loadError } = await safeRequest(() => api.get("/fees/items"));
    if (data) {
      const list = Array.isArray(data) ? data : data.items || data.data || [];
      setFees(list);
    } else if (loadError) {
      setError(loadError);
      setFees([]);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadFees();
  }, [loadFees]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return fees.filter((fee) => (!normalized ? true : fee.name.toLowerCase().includes(normalized)));
  }, [fees, query]);

  const addFee = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.amount) return;
    setIsSaving(true);
    setError("");
    const payload = {
      name: form.name.trim(),
      amount: Number(form.amount),
      category: form.category,
      appliesTo: form.appliesTo
    };
    const { error: saveError } = await safeRequest(() => api.post("/fees/items", payload));
    if (saveError) {
      setError(saveError);
      setIsSaving(false);
      return;
    }
    await loadFees();
    setForm({ name: "", amount: "", category: "Core", appliesTo: "All levels" });
    setIsSaving(false);
  };

  const handleNewFee = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <main className="mvp-page">
      <Helmet>
        <title>Billing | Adboard</title>
      </Helmet>
      <div className="container">
        <PageHeader
          title="Billing"
          subtitle="Define fees, manage student billing, and handle special charges."
          actions={
            <button className="btn btn-outline" onClick={handleNewFee}>
              <PiPlus /> New fee item
            </button>
          }
        />

        <div className="mvp-card">
          <div className="mvp-toolbar">
            <div className="mvp-filters">
              <div className="mvp-chip">
                <PiMagnifyingGlass />
                <input
                  className="mvp-input compact"
                  placeholder="Search fee items"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
            </div>
            <span className="mvp-muted">
              {isLoading ? "Loading..." : `${filtered.length} fee items`}
            </span>
          </div>
          <table className="mvp-table">
            <thead>
              <tr>
                <th>Fee item</th>
                <th>Amount (GHS)</th>
                <th>Category</th>
                <th>Applies to</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                [0, 1, 2].map((item) => (
                  <tr key={item}>
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <td key={idx}>
                        <Skeleton style={{ width: "80%", height: 12 }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan="5">
                    <EmptyState
                      icon={<PiReceipt />}
                      title="Unable to load fee items"
                      message={error}
                    />
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="5">
                    <EmptyState
                      icon={<PiReceipt />}
                      title="No fee items found"
                      message="Create a fee item to start billing."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((fee) => (
                  <tr key={fee.id || fee._id}>
                    <td>{fee.name || fee.title || "-"}</td>
                    <td>{Number(fee.amount || 0).toLocaleString()}</td>
                    <td>{fee.category || "-"}</td>
                    <td>{fee.appliesTo || fee.applies || "-"}</td>
                    <td>{fee.status || "Draft"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div ref={formRef} className="mvp-card mvp-section">
          <div className="mvp-section-title">
            <PiReceipt /> Add fee item
          </div>
          <form className="mvp-form-grid" onSubmit={addFee}>
            <input
              className="mvp-input"
              placeholder="Fee item name"
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
            />
            <input
              className="mvp-input"
              type="number"
              placeholder="Amount"
              value={form.amount}
              onChange={(event) => setForm((prev) => ({ ...prev, amount: event.target.value }))}
            />
            <select
              className="mvp-select"
              value={form.category}
              onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
            >
              <option>Core</option>
              <option>Academic</option>
              <option>Service</option>
              <option>Special</option>
            </select>
            <input
              className="mvp-input"
              placeholder="Applies to"
              value={form.appliesTo}
              onChange={(event) => setForm((prev) => ({ ...prev, appliesTo: event.target.value }))}
            />
            <div className="mvp-form-actions">
              <button className="btn btn-primary" type="submit">
                {isSaving ? "Saving..." : "Save fee item"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}

