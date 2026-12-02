
import { FormEvent, useState } from "react";

type AdminLoginProps = {
  onLogin: (email: string, password: string) => Promise<void>;
  onBack: () => void;
};

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7">
      <path
        d="M12 3 4.5 6.5V12c0 4.5 3.1 7.6 7.5 9 4.4-1.4 7.5-4.5 7.5-9V6.5L12 3Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m9 12 2 2 4-4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LeafIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M20 4c-8.5 0-14 3.7-14 10 0 3.1 2 5 4.5 5C17 19 20 12 20 4Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3 21c2.5-5 6.5-8.5 12-11"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function AdminLogin({
  onLogin,
  onBack,
}: AdminLoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await onLogin(email.trim(), password);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Admin login failed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="relative min-h-screen w-full overflow-hidden bg-cover bg-center bg-no-repeat px-4 py-8 sm:px-8"
      style={{ backgroundImage: "url('/agrofusion-login-bg.png')" }}
    >
      <div className="absolute inset-0 bg-[#09291c]/65" />
      {/* Background decoration */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#e4eddf] opacity-70 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-[450px] w-[450px] rounded-full bg-[#e8eee3] opacity-70 blur-3xl" />

      <div className="relative z-10 mx-auto grid min-h-[calc(100vh-4rem)] w-full max-w-[1500px] grid-cols-1 items-center gap-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-14">
        {/* Left branding panel */}
                <section className="flex flex-col justify-center gap-6 py-6 text-white lg:min-h-[680px]">
          <img
            src="/images/agrofusionai-logo3.png"
            alt="AgroFusionAI Logo"
            className="h-[76px] w-[250px] object-contain object-left drop-shadow-lg sm:h-[90px] sm:w-[300px]"
          />
          <p className="text-[10px] font-extrabold uppercase tracking-[0.24em] text-[#d4e8d5]">
            Intelligent Agriculture · Secure Administration
          </p>
          <h1 className="max-w-[620px] text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl xl:text-6xl">
            Smarter Crop Insights.
            <span className="block text-[#c5e6bd]">Stronger Farming Decisions.</span>
          </h1>
          <p className="max-w-[540px] text-sm leading-7 text-white/85 sm:text-base">
            AgroFusionAI — Crop Disease Prediction Using Multimodal Data.
            An intelligent platform combining leaf image analysis and
            environmental information to support crop disease prediction.
          </p>
          <div className="flex flex-wrap gap-3 pt-2 text-[10px] font-bold tracking-wide text-white">
            <span className="rounded-full border border-white/30 bg-white/10 px-4 py-2">AI-Powered Prediction</span>
            <span className="rounded-full border border-white/30 bg-white/10 px-4 py-2">Multimodal Analysis</span>
            <span className="rounded-full border border-white/30 bg-white/10 px-4 py-2">Admin Control Center</span>
          </div>
        </section>        {/* Login form */}
        <section className="flex items-center justify-center rounded-[28px] border border-white/50 bg-white/95 px-6 py-10 shadow-[0_25px_80px_rgba(0,0,0,0.28)] backdrop-blur-xl sm:px-10 md:px-12">
          <div className="w-full max-w-[370px]">
            <div className="hidden">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#173d2b] text-white">
                <LeafIcon />
              </div>
              <div>
                <p className="text-[15px] font-extrabold text-[#173d2b]">
                  AgroFusionAI
                </p>
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#809083]">
                  Administration portal
                </p>
              </div>
            </div>

            <div className="mb-8">
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf3e9] text-[#285b3b]">
                <ShieldIcon />
              </div>

              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[#60836a]">
                Welcome back
              </p>
              <h1 className="mt-2 font-['Manrope'] text-[27px] font-extrabold tracking-tight text-[#1b3324]">
                Admin sign in
              </h1>
              <p className="mt-2 text-[12px] leading-6 text-[#849087]">
                Sign in with your administrator credentials to access
                the control panel.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <label className="block">
                <span className="mb-2 block text-[11px] font-bold text-[#405448]">
                  Email address
                </span>
                <div className="relative">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="absolute left-4 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-[#89988b]"
                  >
                    <rect
                      x="3"
                      y="5"
                      width="18"
                      height="14"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="m4 7 8 6 8-6"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="admin@example.com"
                    autoComplete="username"
                    required
                    className="w-full rounded-xl border border-[#e0e8de] bg-[#fbfcfa] py-3.5 pl-11 pr-4 text-[12px] font-medium text-[#263c2d] transition placeholder:text-[#a6b0a8] hover:border-[#c6d6c5] focus:border-[#608d69] focus:ring-4 focus:ring-[#eaf1e7]"
                  />
                </div>
              </label>

              <label className="block">
                <span className="mb-2 block text-[11px] font-bold text-[#405448]">
                  Password
                </span>
                <div className="relative">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="absolute left-4 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-[#89988b]"
                  >
                    <rect
                      x="4"
                      y="10"
                      width="16"
                      height="11"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M8 10V7a4 4 0 0 1 8 0v3"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  </svg>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-[#e0e8de] bg-[#fbfcfa] py-3.5 pl-11 pr-12 text-[12px] font-medium text-[#263c2d] transition placeholder:text-[#a6b0a8] hover:border-[#c6d6c5] focus:border-[#608d69] focus:ring-4 focus:ring-[#eaf1e7]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#89988b] transition hover:bg-[#edf3e9] hover:text-[#315b3d]"
                  >
                    {showPassword ? (
                      <svg viewBox="0 0 24 24" fill="none" className="h-[17px] w-[17px]">
                        <path
                          d="M3 3 21 21M10.6 10.7a2 2 0 0 0 2.7 2.7"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                        />
                        <path
                          d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 8.5 4.4 9.5 7-.4 1.1-1.3 2.5-2.7 3.8M6.2 6.3C4.2 7.7 3 9.7 2.5 12c.7 2 3.8 7 9.5 7 1.2 0 2.3-.2 3.3-.7"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" className="h-[17px] w-[17px]">
                        <path
                          d="M2.5 12S5.8 5 12 5s9.5 7 9.5 7-3.3 7-9.5 7-9.5-7-9.5-7Z"
                          stroke="currentColor"
                          strokeWidth="1.7"
                          strokeLinejoin="round"
                        />
                        <circle
                          cx="12"
                          cy="12"
                          r="3"
                          stroke="currentColor"
                          strokeWidth="1.7"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </label>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-[#f0d9d3] bg-[#fff7f5] px-4 py-3"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#b65e50]"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="9"
                      stroke="currentColor"
                      strokeWidth="1.7"
                    />
                    <path
                      d="M12 8v5m0 3h.01"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                  <p className="text-[11px] font-medium leading-5 text-[#a25449]">
                    {error}
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="group flex w-full items-center justify-center gap-3 rounded-xl bg-[#173d2b] py-3.5 text-[12px] font-extrabold text-white shadow-[0_8px_20px_rgba(23,61,43,0.16)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#214e35] hover:shadow-[0_12px_24px_rgba(23,61,43,0.20)] disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Enter Admin Panel
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    >
                      <path
                        d="M5 12h14m-6-6 6 6-6 6"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </>
                )}
              </button>
            </form>

            <div className="my-7 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#edf0eb]" />
              <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[#a1aaa2]">
                Secure access
              </span>
              <div className="h-px flex-1 bg-[#edf0eb]" />
            </div>

            <button
              type="button"
              onClick={onBack}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e5ebe3] py-3 text-[11px] font-bold text-[#526b59] transition hover:border-[#cbdac8] hover:bg-[#f7faf5] hover:text-[#234b31]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4"
              >
                <path
                  d="M19 12H5m6 6-6-6 6-6"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Back to User Login
            </button>

            <p className="mt-8 text-center text-[9px] leading-5 text-[#9aa49b]">
              AgroFusionAI Â· Crop Disease Prediction Using Multimodal Data
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}



