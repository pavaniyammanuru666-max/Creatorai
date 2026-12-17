"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Sparkles,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface LoginFormProps {
  next: string;
}

const inputClass =
  "h-11 w-full rounded-xl border border-white/[0.09] bg-white/[0.03] pl-10 pr-3 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none transition-colors focus:border-violet-400/50 focus:bg-white/[0.05] focus:ring-3 focus:ring-violet-500/20 disabled:opacity-60";

export function LoginForm({ next }: LoginFormProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (res.ok) {
        // Hard navigation so the proxy re-evaluates with the new cookie.
        window.location.assign(next);
        return;
      }

      let message = "Sign in failed. Please try again.";
      try {
        const json = (await res.json()) as { error?: { message?: string } };
        if (json.error?.message) message = json.error.message;
      } catch {
        // keep default message
      }
      setError(message);
      setPassword("");
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    }
    setSubmitting(false);
  };

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#07080c] px-4 py-10">
      {/* Ambient purple glow, matching the studio's dark violet theme */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 size-[640px] -translate-x-1/2 rounded-full bg-violet-600/20 blur-[140px]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-48 right-[-10%] size-[480px] rounded-full bg-indigo-500/10 blur-[120px]"
      />

      <div className="relative z-10 w-full max-w-sm">
        {/* Brand */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-500 shadow-lg shadow-violet-500/25">
            <Sparkles className="size-6 text-white" />
          </div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-zinc-100">
              CreatorAI
            </h1>
            <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-2 py-0.5 text-[10px] font-medium text-violet-300">
              Studio
            </span>
          </div>
          <p className="mt-1.5 text-sm text-zinc-500">
            Sign in to access the AI creative studio
          </p>
        </div>

        {/* Card */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#0b0c12]/90 p-6 shadow-2xl shadow-black/40 backdrop-blur-sm sm:p-7"
          noValidate
        >
          <div className="space-y-1.5">
            <label htmlFor="username" className="text-xs font-medium text-zinc-400">
              Username
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoFocus
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={submitting}
                placeholder="Enter username"
                className={inputClass}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="password" className="text-xs font-medium text-zinc-400">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                placeholder="Enter password"
                className={`${inputClass} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-300"
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-3 py-2.5 text-xs leading-relaxed text-red-300"
            >
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button
            type="submit"
            disabled={submitting || !username.trim() || !password}
            className="h-11 w-full gap-2 rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 text-sm font-medium text-white shadow-lg shadow-violet-500/20 hover:from-violet-400 hover:to-indigo-400 hover:bg-transparent"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Signing in…
              </>
            ) : (
              <>
                <LogIn className="size-4" />
                Sign in
              </>
            )}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-zinc-600">
          Evaluator access · credentials were provided with the submission
        </p>
      </div>
    </main>
  );
}
