import { useCallback, useEffect, useState } from "react";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import StatusBadge from "../components/ui/StatusBadge";
import { getHospitals } from "../api/auth";
import {
  createTransfer,
  getInventory,
  getTransfers,
  verifyHandoverPin,
} from "../api/bloodBank";

export default function Transfers() {
  const [transfers, setTransfers] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [units, setUnits] = useState([]);
  const [pinInputs, setPinInputs] = useState({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    from_hospital_id: "",
    to_hospital_id: "",
    unit_id: "",
    transit_temp_c: "3.9",
  });

  const loadAll = useCallback(() => {
    return Promise.all([getTransfers(), getHospitals(), getInventory({ status: "Stored" })])
      .then(([trRes, hospRes, invRes]) => {
        setTransfers(trRes.transfers ?? []);
        const hospList = hospRes.hospitals ?? [];
        setHospitals(hospList);
        const unitList = invRes.units ?? [];
        setUnits(unitList);
        setForm((prev) => ({
          ...prev,
          from_hospital_id: prev.from_hospital_id || String(hospList[0]?.hospital_id || ""),
          to_hospital_id: prev.to_hospital_id || String(hospList[1]?.hospital_id || ""),
          unit_id: prev.unit_id || String(unitList[0]?.unit_id || ""),
        }));
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleInitiate(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    try {
      const res = await createTransfer({
        from_hospital_id: Number(form.from_hospital_id),
        to_hospital_id: Number(form.to_hospital_id),
        unit_id: Number(form.unit_id),
        transit_temp_c: Number(form.transit_temp_c),
      });
      setSuccess(res.message);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleVerify(transferId) {
    setError("");
    setSuccess("");
    try {
      const res = await verifyHandoverPin(transferId, pinInputs[transferId] || "");
      setSuccess(res.message);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Inter-Hospital Stock Transfers
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Sprint 5 logistics engine with cold-chain transit timer &amp; 4-digit handover PIN
        </p>
      </div>

      <Alert>{error}</Alert>
      {success && <Alert type="success">{success}</Alert>}

      <form
        onSubmit={handleInitiate}
        className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:grid-cols-4"
      >
        <div>
          <label className="text-xs font-semibold text-slate-600">From Hospital</label>
          <select
            value={form.from_hospital_id}
            onChange={(e) => setForm({ ...form, from_hospital_id: e.target.value })}
            className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
          >
            {hospitals.map((h) => (
              <option key={h.hospital_id} value={h.hospital_id}>{h.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">To Hospital</label>
          <select
            value={form.to_hospital_id}
            onChange={(e) => setForm({ ...form, to_hospital_id: e.target.value })}
            className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
          >
            {hospitals.map((h) => (
              <option key={h.hospital_id} value={h.hospital_id}>{h.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-slate-600">Stored Unit</label>
          <select
            value={form.unit_id}
            onChange={(e) => setForm({ ...form, unit_id: e.target.value })}
            className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-2.5 text-sm"
          >
            {units.map((u) => (
              <option key={u.unit_id} value={u.unit_id}>
                {u.bag_code} ({u.blood_group} {u.component_name})
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end">
          <Button type="submit" className="min-h-10 w-full text-sm">
            Dispatch Transfer
          </Button>
        </div>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Transfer</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Route</th>
              <th className="px-4 py-3">Transit</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">4-Digit Handover PIN</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transfers.map((t) => (
              <tr key={t.transfer_id}>
                <td className="px-4 py-3 font-semibold text-brand-700">
                  {t.transfer_code}
                  {t.status === "In Transit" && (
                    <p className="text-[11px] font-normal text-slate-500">
                      PIN: <span className="font-mono font-bold">{t.handover_pin_plain}</span>
                    </p>
                  )}
                </td>
                <td className="px-4 py-3">
                  {t.bag_code} ({t.blood_group} {t.component_name})
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {t.from_hospital_name} → {t.to_hospital_name}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {t.transit_minutes} min &bull; {t.transit_temp_c}°C
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={t.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  {t.status === "In Transit" ? (
                    <div className="inline-flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="PIN"
                        value={pinInputs[t.transfer_id] || ""}
                        onChange={(e) =>
                          setPinInputs({ ...pinInputs, [t.transfer_id]: e.target.value })
                        }
                        className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-center font-mono text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleVerify(t.transfer_id)}
                        className="rounded-lg bg-brand-600 px-3 py-1 text-xs font-semibold text-white hover:bg-brand-700"
                      >
                        Verify
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-emerald-700">Verified</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
