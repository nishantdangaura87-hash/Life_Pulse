export default function Card({ className = "", children }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-xs ${className}`}
    >
      {children}
    </div>
  );
}
