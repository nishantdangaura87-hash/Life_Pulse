const styles = {
  Stored: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Reserved: "bg-amber-50 text-amber-700 border-amber-200",
  Quarantined: "bg-red-50 text-red-700 border-red-200",
  Dispatched: "bg-sky-50 text-sky-700 border-sky-200",
  Discarded: "bg-slate-100 text-slate-600 border-slate-200",
  Eligible: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cooldown: "bg-amber-50 text-amber-700 border-amber-200",
  Deferred: "bg-red-50 text-red-700 border-red-200",
  STAT: "bg-red-600 text-white border-red-700",
  URGENT: "bg-amber-50 text-amber-700 border-amber-200",
  ROUTINE: "bg-slate-100 text-slate-700 border-slate-200",
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Approved: "bg-sky-50 text-sky-700 border-sky-200",
  "In Cross-Match": "bg-indigo-50 text-indigo-700 border-indigo-200",
  Fulfilled: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  "In Transit": "bg-amber-50 text-amber-700 border-amber-200",
  Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default function StatusBadge({ status, label }) {
  const cls = styles[status] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {label ?? status}
    </span>
  );
}
