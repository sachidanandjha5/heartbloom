import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, HeartPulse } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { authApi, extractErrorMessage } from "../services/api";
import DisclaimerBanner from "../components/DisclaimerBanner";

export default function LoginPage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [mode, setMode] = useState(searchParams.get("mode") === "signup" ? "signup" : "signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMode(searchParams.get("mode") === "signup" ? "signup" : "signin");
  }, [searchParams]);

  if (user) return <Navigate to="/dashboard" replace />;

  const switchMode = (nextMode) => {
    setError("");
    setPassword("");
    setConfirmPassword("");
    setMode(nextMode);
    setSearchParams(nextMode === "signup" ? { mode: "signup" } : {});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter your email address.");
      return;
    }

    if (mode === "signup") {
      if (fullName.trim().length < 2) {
        setError("Please enter your full name (at least 2 characters).");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);
    try {
      const data =
        mode === "signup"
          ? await authApi.register({ full_name: fullName.trim(), email: trimmedEmail, password })
          : await authApi.login({ email: trimmedEmail, password });
      setUser(data.user);
      navigate("/dashboard");
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          mode === "signup" ? "Could not create account." : "Invalid email or password."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF6FF] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="flex items-center justify-between text-sm">
          <Link to="/" className="inline-flex items-center gap-1.5 text-[#722F37] hover:underline font-medium">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#722F37]">
            <HeartPulse className="w-4 h-4" /> HeartBloom
          </span>
        </div>

        <div className="bg-white border border-sky-200 rounded-xl p-6 sm:p-7 space-y-5 shadow-sm">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-rose-50 border border-rose-200 text-[#722F37] mx-auto">
              <HeartPulse className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-bold text-[#722F37]">Welcome to HeartBloom</h1>
            <p className="text-sm text-slate-600">Your heart health journey starts here.</p>
          </div>

          <div className="grid grid-cols-2 p-1 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className={`py-2 rounded-md transition-colors cursor-pointer ${
                mode === "signin" ? "bg-[#722F37] text-white" : "text-slate-600 hover:text-[#722F37]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className={`py-2 rounded-md transition-colors cursor-pointer ${
                mode === "signup" ? "bg-[#722F37] text-white" : "text-slate-600 hover:text-[#722F37]"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-[#722F37] text-xs leading-relaxed">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3 py-2.5 rounded-lg border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address (User ID)</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2.5 rounded-lg border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "signup" ? "Minimum 6 characters" : "Enter your password"}
                  className="w-full px-3 py-2.5 pr-10 rounded-lg border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === "signup" && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Confirm Password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="w-full px-3 py-2.5 rounded-lg border border-sky-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-300"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#722F37] hover:bg-[#5c252c] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? mode === "signup"
                  ? "Creating Account..."
                  : "Signing In..."
                : mode === "signup"
                  ? "Create Account"
                  : "Sign In"}
            </button>
          </form>
        </div>

        <DisclaimerBanner compact />
      </div>
    </div>
  );
}
