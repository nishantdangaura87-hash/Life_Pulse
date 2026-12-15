import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import StatusBadge from "../components/ui/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import { deleteDonor, getDonors, updateDonor } from "../api/bloodBank";

export default function Donors() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const canEdit = isAdmin || user?.role === "lab_tech";

  const [donors, setDonors] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadDonors = useCallback(() => {
    return getDonors({ search, status: statusFilter })
      .then((res) => {
        setDonors(res.donors ?? []);
        setError("");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [search, statusFilter]);

  useEffect(() => {
    let active = true;
    getDonors({ search, status: statusFilter })
      .then((res) => active && setDonors(res.donors ?? []))
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [search, statusFilter]);

  async function toggleDeferral(donor) {
    setError("");
    setSuccess("");
    try {
      const nextDef = !donor.permanent_deferral;
      await updateDonor(donor.donor_id, {
        permanent_deferral: nextDef,
        deferral_reason: nextDef ? "Reactive serological marker" : "",
        status: nextDef ? "Deferred" : "Eligible",
      });
      setSuccess(`Updated donor ${donor.full_name}`);
      await loadDonors();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    setError("");
    setSuccess("");
    try {
      await deleteDonor(id);
      setSuccess("Donor removed");
      await loadDonors();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Blood Donors
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Donor registry with mandatory 90-day cooldown &amp; deferral tracking
          </p>
        </div>
        <Button as={Link} to="/donors/new">
          + Register Donor
        </Button>
      </div>

      <Alert>{error}</Alert>
      {success && <Alert type="success">{success}</Alert>}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search donor name, phone, or blood group..."
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm outline-none focus:border-brand-600 sm:max-w-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            <option value="All">All Statuses</option>
            <option value="Eligible">Eligible</option>
            <option value="Cooldown">Cooldown (90-day)</option>
            <option value="Deferred">Deferred</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Donor</th>
                <th className="px-4 py-3">Blood Group</th>
                <th className="px-4 py-3">Vitals (Hb / Wt)</th>
                <th className="px-4 py-3">90-Day Cooldown</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Loading donors...
                  </td>
                </tr>
              )}
              {!loading &&
                donors.map((d) => (
                  <tr key={d.donor_id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{d.full_name}</p>
                      <p className="text-xs text-slate-500">{d.phone} &bull; {d.address}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-red-50 px-2 py-0.5 text-xs font-bold text-brand-700">
                        {d.blood_group}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      Hb: {d.hemoglobin} g/dL &bull; {d.weight_kg} kg
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {d.cooldown_days_remaining > 0
                        ? `${d.cooldown_days_remaining} days left`
                        : "Cleared"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="px-4 py-3 text-right text-xs">
                      <div className="inline-flex gap-3">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => toggleDeferral(d)}
                            className="font-semibold text-amber-700 hover:underline"
                          >
                            {d.permanent_deferral ? "Reinstate" : "Defer"}
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => handleDelete(d.donor_id)}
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
