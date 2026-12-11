import { useCallback, useEffect, useState } from "react";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Alert from "../components/ui/Alert";
import StatusBadge from "../components/ui/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import {
  createRequest,
  deleteRequest,
  getInventory,
  getRequests,
  updateRequestStatus,
} from "../api/bloodBank";

const BLOOD_GROUPS = ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"];

export default function BloodRequests() {
  const { user } = useAuth();
  const canUpdateStatus = user?.role === "admin" || user?.role === "lab_tech";
  const canDelete = user?.role === "admin" || user?.role === "doctor";

  const [requests, setRequests] = useState([]);
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    patient_name: "",
    blood_group: "O-",
    component_type_id: "",
    units_requested: "2",
    urgency: "STAT",
    department: "Bir Trauma Center Bay 1",
    code_black: false,
    surgeon_override_id: "",
  });

  const loadAll = useCallback(() => {
    return Promise.all([getRequests(), getInventory()])
      .then(([reqRes, invRes]) => {
        setRequests(reqRes.requests ?? []);
        setComponents(invRes.components ?? []);
        setForm((prev) =>
          !prev.component_type_id && invRes.components?.length
            ? { ...prev, component_type_id: String(invRes.components[0].type_id) }
            : prev,
        );
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const res = await createRequest({
        ...form,
        component_type_id: Number(form.component_type_id),
        units_requested: Number(form.units_requested),
      });
      setSuccess(res.message);
      setShowForm(false);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleStatus(id, status) {
    setError("");
    setSuccess("");
    try {
      const res = await updateRequestStatus(id, status);
      setSuccess(res.message);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    setError("");
    setSuccess("");
    try {
      await deleteRequest(id);
      setSuccess("Request deleted");
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Blood Requests
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Clinical requisitions ranked by urgency with Emergency Code Black triage
          </p>
        </div>
        <Button type="button" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Close Form" : "+ New Blood Request"}
        </Button>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase text-brand-700">
            STAT Emergency Override / Code Black Protocol
          </p>
          <p className="text-sm text-red-900">
            Bypasses elective cross-match queues and auto-allocates uncrossed O-negative units.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setForm((prev) => ({
              ...prev,
              code_black: true,
              blood_group: "O-",
              urgency: "STAT",
            }));
            setShowForm(true);
          }}
        >
          Instant Code Black
        </Button>
      </div>

      <Alert>{error}</Alert>
      {success && <Alert type="success">{success}</Alert>}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <h2 className="text-base font-bold text-slate-900">
            {form.code_black ? "CODE BLACK Emergency Requisition" : "New Clinical Requisition"}
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              id="patient_name"
              label="Patient Name"
              placeholder="Trauma Patient #14"
              value={form.patient_name}
              onChange={(e) => setForm({ ...form, patient_name: e.target.value })}
            />
            <Input
              id="department"
              label="Requesting Department"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
            <div>
              <label className="text-sm font-medium text-slate-700">Blood Group</label>
              <select
                value={form.blood_group}
                onChange={(e) => setForm({ ...form, blood_group: e.target.value })}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700">Component</label>
              <select
                value={form.component_type_id}
                onChange={(e) => setForm({ ...form, component_type_id: e.target.value })}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                {components.map((c) => (
                  <option key={c.type_id} value={c.type_id}>{c.name}</option>
                ))}
              </select>
            </div>
            <Input
              id="units_requested"
              type="number"
              min="1"
              label="Units Requested"
              value={form.units_requested}
              onChange={(e) => setForm({ ...form, units_requested: e.target.value })}
            />
            <div>
              <label className="text-sm font-medium text-slate-700">Urgency</label>
              <select
                value={form.urgency}
                onChange={(e) => setForm({ ...form, urgency: e.target.value })}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              >
                <option value="STAT">STAT EMERGENCY</option>
                <option value="URGENT">URGENT</option>
                <option value="ROUTINE">ROUTINE</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <label className="flex items-center gap-2 text-sm font-semibold text-brand-700">
              <input
                type="checkbox"
                checked={form.code_black}
                onChange={(e) => setForm({ ...form, code_black: e.target.checked })}
                className="h-4 w-4 accent-brand-600"
              />
              Activate Code Black (Auto-allocate O-negative units)
            </label>
            <Button type="submit">Submit Requisition</Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Request ID</th>
              <th className="px-4 py-3">Patient &amp; Dept</th>
              <th className="px-4 py-3">Blood &amp; Component</th>
              <th className="px-4 py-3">Urgency</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                  Loading blood requests...
                </td>
              </tr>
            )}
            {!loading &&
              requests.map((r) => (
                <tr key={r.req_id} className={r.code_black ? "bg-red-50/40" : ""}>
                  <td className="px-4 py-3 font-semibold text-brand-700">
                    {r.req_code}
                    {r.code_black && (
                      <span className="ml-1.5 rounded bg-red-600 px-1.5 py-0.5 text-[10px] text-white">
                        CODE BLACK
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{r.patient_name}</p>
                    <p className="text-xs text-slate-500">{r.department}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-brand-700">{r.blood_group}</span>{" "}
                    &bull; {r.component_name} ({r.units_requested}u)
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.urgency} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-right text-xs">
                    <div className="inline-flex items-center gap-2">
                      {canUpdateStatus && r.status !== "Fulfilled" && (
                        <button
                          type="button"
                          onClick={() => handleStatus(r.req_id, "Fulfilled")}
                          className="font-semibold text-emerald-700 hover:underline"
                        >
                          Fulfill
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(r.req_id)}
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
  );
}
