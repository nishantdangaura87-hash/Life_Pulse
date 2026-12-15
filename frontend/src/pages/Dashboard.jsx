import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import { getDashboard } from "../api/bloodBank";
import { useAuth } from "../hooks/useAuth";

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getDashboard()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const summary = data?.summary;
  const groups = data?.inventoryByGroup ?? [];
  const movements = data?.recentMovements ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Verified Clinical Station &bull; Cold-Chain Steady
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Good morning, {user?.name}
          </h1>
          <p className="text-sm text-slate-500">
            {user?.hospital_name || "Bir Hospital Central Blood Bank"} &bull; Role:{" "}
            <span className="font-semibold capitalize text-slate-700">
              {user?.role?.replace("_", " ")}
            </span>
          </p>
        </div>
        <Button as={Link} to="/requests">
          + New Dispatch
        </Button>
      </div>

      {loading && <p className="text-sm text-slate-500">Loading clinical overview...</p>}
      <Alert>{error}</Alert>

      {summary && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Total Available Units
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {summary.total_stored}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Expiring within 5d: {summary.expiring_soon}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Reserved / Pending Requests
              </p>
              <p className="mt-2 text-3xl font-extrabold text-slate-900">
                {summary.reserved_units} / {summary.pending_requests}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Active transits: {summary.active_transits}
              </p>
            </div>
            <div className="rounded-2xl border border-red-200 bg-red-50/50 p-5 shadow-xs">
              <p className="text-xs font-semibold uppercase text-brand-700">
                Urgent Demand Alert (O-)
              </p>
              <p className="mt-2 text-3xl font-extrabold text-brand-700">
                {summary.o_neg_units} units
              </p>
              <p className="mt-1 text-xs text-red-700">
                Cold-chain alerts: {summary.cold_chain_alerts}
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Inventory by Blood Group
                </h2>
                <Link to="/inventory" className="text-xs font-semibold text-brand-700 hover:underline">
                  Open Vault →
                </Link>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {groups.map((g) => (
                  <div
                    key={g.blood_group}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-brand-700">
                        {g.blood_group}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          g.status === "Critical"
                            ? "bg-red-100 text-red-700"
                            : g.status === "Limited"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {g.status}
                      </span>
                    </div>
                    <p className="mt-2 text-2xl font-bold text-slate-900">
                      {g.units} <span className="text-xs font-normal text-slate-500">units</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-base font-bold text-slate-900">Recent Movements</h2>
              <div className="mt-4 space-y-3">
                {movements.length === 0 && (
                  <p className="text-sm text-slate-500">No audit entries yet.</p>
                )}
                {movements.map((m) => (
                  <div
                    key={m.log_id}
                    className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                  >
                    <p className="font-semibold text-slate-900">{m.action}</p>
                    <p className="mt-0.5 text-slate-600">{m.notes}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {m.actor_name || "System"} &bull;{" "}
                      {new Date(m.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
