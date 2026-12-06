import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { extractErrorMessage, profileApi } from "../services/api";

export default function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    age: user?.age ?? "",
    phone: user?.phone || "",
    height_cm: user?.height_cm ?? "",
    weight_kg: user?.weight_kg ?? "",
    health_notes: user?.health_notes || "",
  });
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSavedMsg("");

    const checkOptionalNumber = (raw, label, min, max, integerOnly = false) => {
      const s = String(raw ?? "").trim();
      if (!s) return null;
      const n = Number(s);
      if (!Number.isFinite(n) || (integerOnly && !Number.isInteger(n)) || n < min || n > max) {
        throw new Error(`${label} must be ${integerOnly ? "a whole number " : ""}between ${min} and ${max}.`);
      }
      return n;
    };

    try {
      const updated = await profileApi.update({
        full_name: form.full_name,
        age: checkOptionalNumber(form.age, "Age", 1, 120, true),
        phone: form.phone || null,
        height_cm: checkOptionalNumber(form.height_cm, "Height (cm)", 50, 260),
        weight_kg: checkOptionalNumber(form.weight_kg, "Weight (kg)", 15, 350),
        health_notes: form.health_notes || null,
      });
      setUser(updated);
      setSavedMsg("Profile updated.");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update profile."));
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-sky-200 rounded-lg p-6 space-y-5">
        <div className="flex items-center gap-4 border-b border-sky-200 pb-4">
          {user?.profile_picture ? (
            <img src={user.profile_picture} alt={user.full_name} className="w-14 h-14 rounded-full object-cover border border-sky-300" />
          ) : (
            <div className="w-14 h-14 rounded-full bg-sky-50 border border-sky-200 flex items-center justify-center font-bold text-[#722F37]">
              {(user?.full_name || "U").slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-lg font-bold text-[#722F37]">{user?.full_name}</h1>
            <p className="text-sm text-slate-600">{user?.email}</p>
            <p className="text-xs text-slate-500">
              Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—"} ·{" "}
              Email &amp; Password Account
            </p>
          </div>
        </div>

        {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#722F37] text-sm">{error}</div>}
        {savedMsg && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-[#15803D] text-sm">{savedMsg}</div>}

        <form onSubmit={handleSave} className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#722F37]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              disabled
              value={user?.email || ""}
              className="w-full rounded-lg border border-sky-100 bg-sky-50 px-3 py-2 text-sm text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Age (Years)</label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 35"
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value.replace(/\D/g, "") })}
              className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#722F37]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#722F37]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Height (cm)</label>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 172.5"
              value={form.height_cm}
              onChange={(e) => setForm({ ...form, height_cm: e.target.value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1") })}
              className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#722F37]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Weight (kg)</label>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 68.5"
              value={form.weight_kg}
              onChange={(e) => setForm({ ...form, weight_kg: e.target.value.replace(/[^0-9.]/g, "").replace(/(\..*)\./g, "$1") })}
              className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#722F37]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Personal Health Notes</label>
            <textarea
              rows={3}
              value={form.health_notes}
              onChange={(e) => setForm({ ...form, health_notes: e.target.value })}
              placeholder="Optional personal health notes..."
              className="w-full rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-[#722F37]"
            />
          </div>

          <div className="sm:col-span-2 flex justify-between items-center pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-lg border border-rose-200 text-[#722F37] text-sm font-medium hover:bg-rose-50 cursor-pointer"
            >
              Sign Out
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#15803D] text-white text-sm font-medium hover:bg-[#166534] cursor-pointer"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
