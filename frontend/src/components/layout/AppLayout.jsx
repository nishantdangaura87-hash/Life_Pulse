import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import BrandLogo from "../../assets/BrandLogo";
import { useAuth } from "../../hooks/useAuth";

const navItems = [
  { to: "/dashboard", label: "Overview" },
  { to: "/inventory", label: "Blood Inventory" },
  { to: "/donors", label: "Blood Donors", end: true },
  { to: "/compatibility", label: "Compatibility" },
  { to: "/requests", label: "Blood Requests" },
  { to: "/donors/new", label: "Register Donor" },
  { to: "/transfers", label: "Stock Transfers" },
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    setMobileOpen(false);
    try {
      await logout();
    } finally {
      navigate("/login");
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white p-4">
      <div>
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <BrandLogo className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-slate-900">
              LifePulse <span className="text-xs font-medium text-brand-700">v2.4</span>
            </p>
            <p className="truncate text-[11px] text-slate-500">
              Clinical Blood Bank
            </p>
          </div>
        </div>

        <p className="mt-4 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        <nav className="mt-1.5 flex flex-col gap-1" aria-label="Clinical workspace">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand-50 font-semibold text-brand-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p className="truncate text-[11px] font-semibold text-slate-800">
          {user?.hospital_name || "Bir Hospital Blood Bank"}
        </p>
        <p className="mt-0.5 truncate text-sm font-bold text-slate-900">
          {user?.name}
        </p>
        <p className="text-xs capitalize text-slate-500">
          Role: {user?.role?.replace("_", " ")}
        </p>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
        >
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-slate-200 bg-white">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              Menu
            </button>
            <p className="hidden text-sm font-medium text-slate-700 sm:block">
              LifePulse <span className="text-slate-400">• Clinical Operations</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              • Sync Active
            </span>
            <span className="rounded-full bg-brand-600 px-2.5 py-1 text-xs font-semibold text-white">
              READY
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
