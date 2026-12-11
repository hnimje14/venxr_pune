"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail, Users } from "lucide-react";
import { isNativeApp } from "@/lib/native-location";
import { createClient } from "@/lib/supabase/client";

const PILL_INPUT =
  "h-12 w-full rounded-full border border-periwinkle/85 bg-[#f2f4fb] px-5 text-sm font-normal text-graphite outline-none transition-all placeholder:text-graphite/45 focus:border-navy focus:bg-white focus:ring-4 focus:ring-lavender/80";

export function LoginForm({ initialError = null }: { initialError?: string | null }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  // Google refuses sign-in inside an app's web view and Chrome's cookies don't reach the
  // Android app, so the app offers password sign-in only. Set after mount to match the server render.
  const [inApp, setInApp] = useState(false);
  useEffect(() => setInApp(isNativeApp()), []);

  // In the installed Android app, Google sign-in finishes in a Chrome window that
  // shares this app's cookies. When the user comes back, reset the button and, if
  // they are now signed in, go straight into the app.
  useEffect(() => {
    async function onReturn() {
      if (document.visibilityState !== "visible") return;
      setGoogleBusy(false);
      const { data } = await createClient().auth.getSession();
      if (data.session) {
        router.replace("/");
        router.refresh();
      }
    }
    document.addEventListener("visibilitychange", onReturn);
    window.addEventListener("pageshow", onReturn);
    return () => {
      document.removeEventListener("visibilitychange", onReturn);
      window.removeEventListener("pageshow", onReturn);
    };
  }, [router]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const supabase = createClient();
    const address = email.trim().toLowerCase();

    const { error: signInError } = await supabase.auth.signInWithPassword({ email: address, password });
    if (!signInError) {
      router.replace("/");
      router.refresh();
      return;
    }

    if (signInError.status === 429) {
      setError("Too many attempts. Wait a few minutes and try again.");
    } else if (signInError.status === 400) {
      const { data: registered } = await supabase.rpc("is_registered_email", { p_email: address });
      setError(
        registered === false
          ? "This email isn't registered with Venxr People. Ask HR to add you."
          : "Email or password is incorrect. Forgot it? Ask HR to reset your password.",
      );
    } else {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <main className="relative flex min-h-dvh items-center overflow-hidden bg-[linear-gradient(125deg,#fbfcff_0%,#f1f4fe_48%,#e1e8ff_100%)] px-6 py-10 sm:px-10">
      {/* Large soft Venxr symbol watermark behind & beyond the sign-in card */}
      <div
        className="pointer-events-none absolute -right-14 top-[44%] z-0 -translate-y-1/2 select-none sm:right-[4%] sm:top-1/2 lg:right-[8%]"
        aria-hidden
      >
        <div
          className="size-[300px] bg-[#b9c8fb]/55 sm:size-[380px] lg:size-[460px]"
          style={{
            WebkitMaskImage: "url('/brand/venxr-mark-lg.png')",
            maskImage: "url('/brand/venxr-mark-lg.png')",
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
          }}
        />
      </div>

      {/* Layered organic waves along the bottom */}
      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full sm:h-40 md:h-48"
        aria-hidden
      >
        <path
          d="M0,150 C260,210 640,215 980,120 C1180,64 1330,42 1440,56 L1440,240 L0,240 Z"
          fill="#cfdafe"
          fillOpacity="0.6"
        />
        <path
          d="M0,185 C300,245 720,230 1070,138 C1240,94 1365,86 1440,96 L1440,240 L0,240 Z"
          fill="#8cc9fc"
        />
      </svg>

      {/* Main left-anchored content container */}
      <div className="relative z-10 mx-auto w-full max-w-5xl animate-fade-up">
        <div className="mx-auto flex w-full max-w-[430px] flex-col md:mx-0">
          {/* Brand mark + wordmark */}
          <div className="flex items-center gap-2.5">
            <Image src="/brand/venxr-mark.png" alt="" width={36} height={36} priority />
            <span className="font-heading text-3xl font-bold tracking-tight text-navy">venxr</span>
          </div>

          {/* HR Platform badge */}
          <div className="mt-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender/85 px-3.5 py-1.5 text-xs font-semibold text-navy/85 ring-1 ring-periwinkle/50">
              <Users className="size-3.5 text-navy/75" strokeWidth={2} />
              HR Platform
            </span>
          </div>

          {/* Title & subtitle */}
          <h1 className="mt-4 font-heading text-4xl font-bold tracking-tight text-navy">Sign in</h1>
          <p className="mt-2.5 text-sm leading-relaxed text-graphite/75">
            Sign in with your <strong className="font-semibold text-navy">@venxr.tech</strong> or{" "}
            <strong className="font-semibold text-navy">@venanalytics.io</strong> Google account, or your HR work email.
          </p>

          {/* White elevated sign-in card */}
          <section className="mt-6 rounded-[1.75rem] bg-white p-6 shadow-[0_14px_40px_-14px_rgba(5,5,69,0.12)] ring-1 ring-white sm:p-7">
            {inApp ? (
              <p className="mb-5 text-center text-xs leading-relaxed text-graphite/65">
                In the app, sign in with your work email and the password HR gave you. Google sign-in works in the browser version.
              </p>
            ) : (
              <>
                {/* A plain link (not a script redirect) so the installed Android app opens Google reliably. */}
                <a
                  href="/auth/google"
                  onClick={() => {
                    setError(null);
                    setGoogleBusy(true);
                  }}
                  aria-disabled={busy || googleBusy}
                  className={`flex h-12 w-full items-center justify-center gap-2.5 rounded-full border border-periwinkle bg-white px-5 font-heading text-sm font-bold text-navy shadow-xs transition-all hover:border-navy/40 hover:bg-arctic active:scale-[0.985] ${busy ? "pointer-events-none opacity-60" : ""}`}
                >
                  <GoogleMark />
                  <span>{googleBusy ? "Redirecting to Google…" : "Continue with Google"}</span>
                </a>
                <p className="mt-2.5 text-center text-xs leading-relaxed text-graphite/65">
                  Google says it can&apos;t find your account? Venxr email runs on Outlook, so first{" "}
                  <a href="https://accounts.google.com/signup" target="_blank" rel="noopener noreferrer" className="font-semibold text-navy underline">
                    create a Google account
                  </a>{" "}
                  with your work email: choose <em>Use my current email address instead</em>, then enter the code sent to your Outlook inbox.
                </p>

                <div className="my-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-graphite/45">
                  <span className="h-px flex-1 bg-lavender" aria-hidden />
                  <span>or with password</span>
                  <span className="h-px flex-1 bg-lavender" aria-hidden />
                </div>
              </>
            )}

            <form onSubmit={signIn} className="flex flex-col gap-4">
              <label className="flex flex-col gap-2 text-sm font-bold text-navy">
                <span className="inline-flex items-center gap-2">
                  <Mail className="size-4 text-navy" strokeWidth={1.9} />
                  Work email
                </span>
                <input
                  type="email"
                  required
                  autoComplete="username"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@venxr.tech"
                  className={PILL_INPUT}
                />
              </label>

              <label className="flex flex-col gap-2 text-sm font-bold text-navy">
                <span className="inline-flex items-center gap-2">
                  <Lock className="size-4 text-navy" strokeWidth={1.9} />
                  Password
                </span>
                <span className="relative">
                  <input
                    type={show ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`${PILL_INPUT} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((s) => !s)}
                    aria-label={show ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-1 flex w-11 items-center justify-center rounded-full text-navy/70 transition-colors hover:text-navy"
                  >
                    {show ? <EyeOff className="size-4" strokeWidth={2} /> : <Eye className="size-4" strokeWidth={2} />}
                  </button>
                </span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="rounded-2xl bg-coral/15 px-4 py-3 text-xs font-medium leading-relaxed text-[#a3202a] ring-1 ring-coral/30"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy || googleBusy}
                className="group relative mt-1 flex h-12 w-full items-center justify-center rounded-full bg-navy px-6 font-heading text-sm font-bold text-white shadow-md shadow-navy/20 transition-all duration-150 hover:bg-navy/92 active:scale-[0.985] disabled:cursor-not-allowed disabled:bg-navy/40"
              >
                <span>{busy ? "Signing in…" : "Sign in"}</span>
                {!busy && (
                  <ArrowRight
                    className="absolute right-5 size-4 text-white/90 transition-transform group-hover:translate-x-0.5"
                    strokeWidth={2.2}
                  />
                )}
              </button>

              <p className="mt-1 text-center text-xs text-graphite/75">
                <button
                  type="button"
                  onClick={() => setShowForgotHint((v) => !v)}
                  className="font-medium text-[#2f7cd3] underline decoration-[#2f7cd3]/60 underline-offset-2 hover:text-navy"
                >
                  Forgot your password?
                </button>{" "}
                HR can reset it for you.
              </p>

              {showForgotHint && (
                <p className="rounded-2xl bg-arctic px-3.5 py-2.5 text-center text-xs text-graphite/75 ring-1 ring-lavender">
                  Reach out to HR or your admin — they can generate a one-time temporary password from your profile page.
                </p>
              )}
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.02v3.14C3.03 21.14 7.19 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.01a7.21 7.21 0 0 1 0-4.02V6.85H1.02a12 12 0 0 0 0 10.3l4.01-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.79 0 3.4.62 4.67 1.83l3.5-3.5C18.07 1.19 15.3 0 12 0 7.19 0 3.03 2.86 1.02 6.85l4.01 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
      />
    </svg>
  );
}
