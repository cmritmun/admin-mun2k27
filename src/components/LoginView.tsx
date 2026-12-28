"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

function getSafeNext(value: string | null): string {
  if (!value) return "/";
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/";
  if (trimmed === "/login" || trimmed.startsWith("/login?")) return "/";
  return trimmed;
}

export function LoginView() {
  const searchParams = useSearchParams();
  const nextPath = getSafeNext(searchParams.get("next"));

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Invalid username or password.");
        setSubmitting(false);
        return;
      }

      window.location.assign(nextPath);
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,#0b443b_0%,#052621_55%,#031916_100%)] p-4">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#c59b3b]/40 bg-white shadow-2xl">
        {/* Official Banner Header */}
        <div className="bg-[#06332d]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/cmrit-mun-banner.jpg"
            alt="CMRIT MUN Chapter II — Verity. Voice. Vision. (28th – 30th January 2027)"
            className="block h-auto w-full"
          />
          <div className="border-t-2 border-b-2 border-[#c59b3b] bg-[#06332d] px-4 py-2 text-center">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#f3d284] uppercase">
              Secretariat Admin Desk &middot; Sign In
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6 sm:p-7">
          <div className="text-center">
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">
              Admin Login
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              Enter your Secretariat credentials to access the dashboard.
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="login-username"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Username
            </label>
            <input
              id="login-username"
              name="username"
              type="text"
              autoComplete="username"
              required
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#06332d] focus:ring-2 focus:ring-[#06332d]/20 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#06332d] focus:ring-2 focus:ring-[#06332d]/20 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#062a25] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#0b3b34] disabled:opacity-60"
          >
            <Lock className="h-4 w-4 text-[#f3d284]" />
            {submitting ? "Signing in…" : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
