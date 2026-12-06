import { Link } from "react-router-dom";
import { HeartPulse } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import DisclaimerBanner from "../components/DisclaimerBanner";
import heartHeroImg from "../assets/heart-hero.webp";

const SAMPLE_INDICATORS = [
  {
    label: "Heart Rate",
    value: "72 BPM",
    pos: "top-4 left-2 sm:left-4",
    dot: "bg-rose-400",
  },
  {
    label: "Blood Pressure",
    value: "120/80 mmHg",
    pos: "top-6 right-2 sm:right-4",
    dot: "bg-cyan-400",
  },
  {
    label: "Oxygen Saturation",
    value: "98% SpO₂",
    pos: "bottom-8 left-2 sm:left-4",
    dot: "bg-cyan-400",
  },
  {
    label: "Cholesterol",
    value: "188 mg/dl",
    pos: "bottom-6 right-2 sm:right-4",
    dot: "bg-emerald-400",
  },
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-[#081220] text-slate-100">
      {/* Top Bar */}
      <header className="border-b border-white/10 bg-[#081220]/95">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-semibold text-lg text-white">
            <HeartPulse className="w-5 h-5 text-cyan-400" />
            <span>HeartBloom</span>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 text-sm font-semibold hover:bg-cyan-400 transition-colors"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-lg border border-white/15 text-slate-200 text-sm font-medium hover:bg-white/5 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/login?mode=signup"
                  className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 text-sm font-semibold hover:bg-cyan-400 transition-colors"
                >
                  Create Account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col">
        <section
          className="relative overflow-hidden bg-[#081220] py-12 sm:py-16 lg:py-20"
          aria-label="HeartBloom Hero"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* LEFT SIDE */}
            <div className="lg:col-span-6 space-y-5">
              <p className="text-xs font-semibold tracking-widest uppercase text-cyan-400">
                HEARTBLOOM · A LITTLE CARE FOR YOUR HEART
              </p>

              <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-tight">
                Understand Your Heart. Take Control of Your Health.
              </h1>

              <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-xl">
                A personal heart health web application for evaluating risk indicators and keeping track of past checkups privately.
              </p>

              <div className="pt-2 flex flex-wrap gap-3.5">
                <Link
                  to={user ? "/predict" : "/login"}
                  className="px-6 py-3 rounded-lg bg-[#722F37] hover:bg-[#5c252c] text-white text-sm font-semibold transition-colors"
                >
                  Analyze My Heart Health
                </Link>
                <Link
                  to={user ? "/dashboard" : "/login?mode=signup"}
                  className="px-6 py-3 rounded-lg border border-cyan-400/35 bg-white/5 text-slate-100 text-sm font-medium hover:bg-cyan-400/10 transition-colors"
                >
                  {user ? "Go to Dashboard" : "Create Account"}
                </Link>
              </div>
            </div>

            {/* RIGHT SIDE: 3D Anatomical Heart + ECG + Sample Indicators */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto w-full max-w-[500px] h-[370px] sm:h-[440px] flex items-center justify-center">
                <div
                  className="pointer-events-none absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full opacity-70"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(190, 24, 60, 0.24) 0%, rgba(34, 211, 238, 0.1) 55%, transparent 74%)",
                    filter: "blur(16px)",
                  }}
                  aria-hidden="true"
                />

                {/* ECG line behind heart */}
                <svg
                  viewBox="0 0 600 140"
                  className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-36 opacity-75 z-0"
                  aria-hidden="true"
                >
                  <path
                    d="M0,78 L110,78 L135,78 L150,62 L162,92 L176,22 L192,118 L206,68 L222,78 L315,78 L335,78 L350,60 L362,94 L378,24 L394,116 L408,70 L424,78 L600,78"
                    fill="none"
                    stroke="rgba(34, 211, 238, 0.25)"
                    strokeWidth="2"
                  />
                  <path
                    d="M0,78 L110,78 L135,78 L150,62 L162,92 L176,22 L192,118 L206,68 L222,78 L315,78 L335,78 L350,60 L362,94 L378,24 L394,116 L408,70 L424,78 L600,78"
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="animate-ecg-trace"
                  />
                </svg>

                {/* 3D Anatomical Heart Image */}
                <div className="relative z-10 flex items-center justify-center">
                  <img
                    src={heartHeroImg}
                    alt="3D anatomical human heart model"
                    className="w-[270px] sm:w-[345px] h-auto object-contain select-none drop-shadow-[0_24px_38px_rgba(0,0,0,0.65)]"
                    style={{
                      WebkitMaskImage:
                        "radial-gradient(circle at center, black 60%, transparent 90%)",
                      maskImage:
                        "radial-gradient(circle at center, black 60%, transparent 90%)",
                    }}
                  />
                </div>

                {/* Subtle Example Medical Data Indicators (Desktop/Tablet overlay) */}
                {SAMPLE_INDICATORS.map((item) => (
                  <div
                    key={item.label}
                    className={`hidden sm:flex absolute ${item.pos} z-20 items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0D1B30]/85 border border-cyan-400/20 text-xs shadow-sm`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
                    <div className="leading-tight">
                      <div className="text-[10px] text-slate-400">
                        {item.label} <span className="text-slate-500">· Example</span>
                      </div>
                      <div className="font-semibold text-slate-100">{item.value}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Compact Mobile Row for Sample Indicators */}
              <div className="sm:hidden grid grid-cols-2 gap-2 mt-4">
                {SAMPLE_INDICATORS.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#0D1B30]/85 border border-cyan-400/20 text-xs"
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${item.dot}`} />
                    <div>
                      <div className="text-[10px] text-slate-400">{item.label} (Example)</div>
                      <div className="font-semibold text-slate-100">{item.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Educational Medical Disclaimer Strip */}
        <section className="bg-[#EEF6FF] py-8 px-4 sm:px-6 border-t border-white/10">
          <div className="max-w-6xl mx-auto">
            <DisclaimerBanner />
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-sky-200 py-5 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto text-xs text-slate-500 flex flex-wrap justify-between gap-2">
          <span>HeartBloom · A Little Care for Your Heart.</span>
          <span>Personal Heart Health Companion</span>
        </div>
      </footer>
    </div>
  );
}
