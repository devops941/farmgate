"use client";

import { useState, FormEvent, Suspense } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl");
  const registered = searchParams.get("registered") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    const res = await signIn("credentials", {
      email: email.trim().toLowerCase(),
      password,
      redirect: false,
    });

    if (res?.error) {
      setLoading(false);
      setError("Invalid email, password, or suspended account.");
      return;
    }

    const session = await getSession();
    setLoading(false);

    if (callbackUrl) {
      router.push(callbackUrl);
    } else if (session?.user?.role === "farmer") {
      router.push("/dashboard/farmer");
    } else if (session?.user?.role === "buyer") {
      router.push("/dashboard/buyer");
    } else if (session?.user?.role === "admin") {
      router.push("/dashboard/admin");
    } else {
      router.push("/");
    }
    router.refresh();
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your farmer, buyer, or administrator dashboard."
    >
      {registered && (
        <div className="mb-4 rounded-lg border border-[#3D956C]/30 bg-[#3D956C]/10 p-3 text-sm text-[#183C36]">
          Account created successfully! Please sign in with your credentials.
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-lg border border-[#D65B50]/30 bg-[#D65B50]/10 p-3 text-sm text-[#D65B50]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-[#242B28]">
            Email Address
          </label>
          <div className="relative mt-1">
            <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#777F79]" />
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-[#E4E0D7] bg-white py-2 pl-9 pr-3 text-sm text-[#242B28] focus:border-[#183C36] focus:outline-none focus:ring-1 focus:ring-[#183C36]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium text-[#242B28]">
            Password
          </label>
          <div className="relative mt-1">
            <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#777F79]" />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#E4E0D7] bg-white py-2 pl-9 pr-10 text-sm text-[#242B28] focus:border-[#183C36] focus:outline-none focus:ring-1 focus:ring-[#183C36]"
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-2.5 top-2 text-[#777F79] hover:text-[#183C36]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#183C36] py-2.5 text-sm font-semibold text-white transition hover:bg-[#122e29] disabled:opacity-50"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#777F79]">
        New to FarmGate Connect?{" "}
        <Link href="/register" className="font-semibold text-[#E18B48] hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-slate-500">Loading sign in...</div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
