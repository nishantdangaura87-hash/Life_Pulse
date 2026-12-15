import { useCallback, useEffect, useState } from "react";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import StatusBadge from "../components/ui/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import {
  addBloodUnit,
  deleteUnit,
  discardUnit,
  getInventory,
  reserveUnit24h,
  splitWholeBlood,
} from "../api/bloodBank";

const BLOOD_GROUPS = ["All", "O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

export default function Inventory() {
  const { user } = useAuth();
  const canEdit = user?.role === "admin" || user?.role === "lab_tech";

  const [data, setData] = useState({ units: [], components: [], stats: null });
  const [groupFilter, setGroupFilter] = useState("All");
  const [compFilter, setCompFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const [form, setForm] = useState({
    blood_group: "O-",
    type_id: "",
    storage_location: "Vault A-01 Tray 01",
    temperature_c: "3.8",
  });

  const loadInventory = useCallback(() => {
    return getInventory({
      blood_group: groupFilter,
      component: compFilter,
      search,
    })
      .then((res) => {
        setData(res);
        if (res.components?.length > 0 && !form.type_id) {
          setForm((prev) => ({
            ...prev,
            type_id: String(res.components[0].type_id),
          }));
        }
        setError("");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [groupFilter, compFilter, search, form.type_id]);

  useEffect(() => {
    let active = true;
    getInventory({ blood_group: groupFilter, component: compFilter, search })
      .then((res) => {
        if (!active) return;
        setData(res);
        setForm((prev) =>
          !prev.type_id && res.components?.length
            ? { ...prev, type_id: String(res.components[0].type_id) }
            : prev,
        );
        setError("");
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [groupFilter, compFilter, search]);

  async function handleAdd(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const res = await addBloodUnit({
        ...form,
        type_id: Number(form.type_id),
        temperature_c: Number(form.temperature_c),
      });
      setSuccess(res.message);
      setShowAdd(false);
      await loadInventory();
    } catch (err) {
      setError(err.message);
    }
  }

  async function runAction(fn, ...args) {
    setError("");
    setSuccess("");
    try {
      const res = await fn(...args);
      setSuccess(res.message);
      await loadInventory();
    } catch (err) {
      setError(err.message);
    }
  }

  const stats = data.stats;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Blood Inventory
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            FEFO-sorted vault across cold-chain storage vaults &amp; platelet agitators
          </p>
        </div>
        {canEdit && (
          <Button type="button" onClick={() => setShowAdd((s) => !s)}>
            {showAdd ? "Close Form" : "+ Add Blood Unit"}
          </Button>
        )}
      </div>

      <Alert>{error}</Alert>
      {success && <Alert type="success">{success}</Alert>}

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Packed RBC (42d)</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.prbc_count}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Whole Blood (35d)</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.whole_blood_count}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Platelets (5d)</p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{stats.platelets_count}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Fresh Frozen Plasma (365d)</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{stats.ffp_count}</p>
          </div>
        </div>
      )}

      {showAdd && canEdit && (
        <form
          onSubmit={handleAdd}
          className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-4"
        >
          <div>
            <label className="text-xs font-semibold text-slate-600">Blood Group</label>
            <select
              value={form.blood_group}
              onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
              className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
            >
              {BLOOD_GROUPS.filter((g) => g !== "All").map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Component</label>
            <select
              value={form.type_id}
              onChange={(e) => setForm({ ...form, type_id: e.target.value })}
              className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
            >
              {data.components.map((c) => (
                <option key={c.type_id} value={c.type_id}>
                  {c.name} ({c.shelf_life_days}d)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Storage Location</label>
            <input
              type="text"
              value={form.storage_location}
              onChange={(e) => setForm({ ...form, storage_location: e.target.value })}
              className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-600">Temp (°C)</label>
            <div className="mt-1 flex gap-2">
              <input
                type="number"
                step="0.1"
                value={form.temperature_c}
                onChange={(e) => setForm({ ...form, temperature_c: e.target.value })}
                className="min-h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
              />
              <Button type="submit" className="min-h-10 px-4 text-sm">Save</Button>
            </div>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="flex flex-wrap gap-1.5">
            {BLOOD_GROUPS.map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => setGroupFilter(bg)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                  groupFilter === bg
                    ? "bg-brand-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <select
              value={compFilter}
              onChange={(e) => setCompFilter(e.target.value)}
              className="min-h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
            >
              <option value="All">All Components</option>
              {data.components.map((c) => (
                <option key={c.type_id} value={c.name}>{c.name}</option>
              ))}
            </select>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter bag ID or location..."
              className="min-h-9 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs outline-none focus:border-brand-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Unit ID</th>
                <th className="px-4 py-3">Group</th>
                <th className="px-4 py-3">Component</th>
                <th className="px-4 py-3">Storage &amp; Temp</th>
                <th className="px-4 py-3">Expiry (FEFO)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    Loading inventory...
                  </td>
                </tr>
              )}
              {!loading &&
                data.units.map((u) => (
                  <tr key={u.unit_id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-slate-900">{u.bag_code}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-red-50 px-2 py-0.5 text-xs font-bold text-brand-700">
                        {u.blood_group}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{u.component_name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {u.storage_location} ({u.temperature_c}°C)
                      {u.cold_chain_breach && (
                        <span className="ml-1.5 font-bold text-red-600">BREACH</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="text-slate-800">{String(u.expiry_date).slice(0, 10)}</span>
                      <span
                        className={`ml-2 font-semibold ${
                          u.days_to_expiry <= 5 ? "text-red-600" : "text-slate-500"
                        }`}
                      >
                        ({u.days_to_expiry}d)
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="px-4 py-3 text-right text-xs">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        {u.status === "Stored" && (
                          <button
                            type="button"
                            onClick={() => runAction(reserveUnit24h, u.unit_id)}
                            className="font-semibold text-amber-700 hover:underline"
                          >
                            24h Hold
                          </button>
                        )}
                        {canEdit && u.component_name === "Whole Blood" && u.status === "Stored" && (
                          <button
                            type="button"
                            onClick={() => runAction(splitWholeBlood, u.unit_id)}
                            className="font-semibold text-indigo-700 hover:underline"
                          >
                            Split
                          </button>
                        )}
                        {canEdit && u.status !== "Discarded" && (
                          <button
                            type="button"
                            onClick={() => runAction(discardUnit, u.unit_id, "Expired / Protocol")}
                            className="font-semibold text-slate-600 hover:underline"
                          >
                            Discard
                          </button>
                        )}
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => runAction(deleteUnit, u.unit_id)}
                            className="font-semibold text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
