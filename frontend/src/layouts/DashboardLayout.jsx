import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Activity, HeartPulse, History, LayoutDashboard, LogOut, Menu, User, X } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import DisclaimerBanner from "../components/DisclaimerBanner";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/predict", label: "New Prediction", icon: Activity },
  { to: "/history", label: "Prediction History", icon: History },
  { to: "/profile", label: "Profile & Account", icon: User },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex bg-[#EEF6FF] text-slate-900">
      {mobileOpen && (
        <div className="fixed inset-0 bg-slate-900/40 z-30 lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden="true" />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-60 bg-white border-r border-sky-200 flex flex-col justify-between transition-transform duration-150 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div>
          <div className="h-14 px-4 border-b border-sky-200 bg-[#722F37] text-white flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold">
              <HeartPulse className="w-5 h-5 text-white" />
              <span>HeartBloom</span>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-white/80 hover:text-white"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                    isActive
                      ? "bg-[#722F37] text-white"
                      : "text-slate-700 hover:bg-sky-50 hover:text-[#722F37]"
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-3 border-t border-sky-200">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-[#722F37] hover:bg-rose-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-4 sm:px-6 bg-white border-b border-sky-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-sky-200 text-slate-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-sm text-slate-600 hidden sm:inline">
              Signed in as <strong className="text-[#722F37]">{user?.full_name}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.profile_picture && (
              <img src={user.profile_picture} alt={user.full_name} className="w-7 h-7 rounded-full object-cover border border-sky-300" />
            )}
            <span className="text-xs px-2.5 py-1 rounded-md bg-sky-50 border border-sky-200 text-slate-700">{user?.email}</span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-5xl w-full mx-auto space-y-6">
          <Outlet key={user?.user_id || "anon"} />
        </main>

        <footer className="px-4 sm:px-6 py-4 border-t border-sky-200 bg-white">
          <div className="max-w-5xl mx-auto space-y-2">
            <DisclaimerBanner compact />
            <div className="text-xs text-slate-500 flex flex-wrap justify-between gap-2">
              <span>HeartBloom — A Little Care for Your Heart.</span>
              <span>Personal Heart Health Companion</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
