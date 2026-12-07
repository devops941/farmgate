"use client";

import { useState, FormEvent, Suspense } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Mail, Lock, Eye, EyeOff, Loader2, Zap } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";

const DEMO_ACCOUNTS = [
  {
    label: "Buyer 1",
    sublabel: "Coimbatore Fresh Mart",
    email: "buyer1@farmgate.local",
    password: "FarmGate@123",
    role: "buyer",
    color: "bg-[#E18B48] hover:bg-[#c97b3e]",
    textColor: "text-white",
  },
  {
    label: "Buyer 2",
    sublabel: "Madurai Spice Kitchen",
    email: "buyer2@farmgate.local",
    password: "FarmGate@123",
    role: "buyer",
    color: "bg-[#d47a37] hover:bg-[#b8672b]",
    textColor: "text-white",
  },
  {
    label: "Farmer 1",
    sublabel: "Pollachi Green Valley",
    email: "farmer1@farmgate.local",
    password: "FarmGate@123",
    role: "farmer",
    color: "bg-[#3D956C] hover:bg-[#2e7254]",
    textColor: "text-white",
  },
  {
    label: "Farmer 2",
    sublabel: "Madurai Heritage Farm",
    email: "farmer2@farmgate.local",
    password: "FarmGate@123",
    role: "farmer",
    color: "bg-[#2f7d58] hover:bg-[#246345]",
    textColor: "text-white",
  },
  {
    label: "Super Admin",
    sublabel: "Platform Console",
    email: "admin@gmail.com",
    password: "Admin@123",
    role: "admin",
    color: "bg-[#183C36] hover:bg-[#122e29]",
    textColor: "text-white",
  },
];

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
  const [demoLoading, setDemoLoading] = useState<string | null>(null);

  async function doLogin(loginEmail: string, loginPassword: string) {
    const res = await signIn("credentials", {
      email: loginEmail.trim().toLowerCase(),
      password: loginPassword,
      redirect: false,
    });

    if (res?.error) {
      return false;
    }

    const session = await getSession();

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
    return true;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const ok = await doLogin(email, password);
    setLoading(false);
    if (!ok) setError("Invalid email, password, or suspended account.");
  }

  async function handleDemoLogin(account: (typeof DEMO_ACCOUNTS)[number]) {
    setError("");
    setDemoLoading(account.email);
    setEmail(account.email);
    setPassword(account.password);
    const ok = await doLogin(account.email, account.password);
    setDemoLoading(null);
    if (!ok) setError(`Demo login failed for ${account.label}. Run the seed script first.`);
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your farmer, buyer, or administrator dashboard."
    >
      {/* Demo Quick Login */}
      <div className="mb-5 rounded-xl border border-[#E4E0D7] bg-[#F9F7F4] p-3">
        <div className="mb-2 flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-[#E18B48]" />
          <span className="text-xs font-semibold uppercase tracking-wide text-[#777F79]">
            Quick Demo Login
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              disabled={demoLoading !== null || loading}
              onClick={() => handleDemoLogin(account)}
              className={`flex flex-col items-center justify-center rounded-lg px-2.5 py-2 text-xs font-semibold transition disabled:opacity-60 ${
                account.role === "admin" ? "col-span-2" : ""
              } ${account.color} ${account.textColor}`}
            >
              <span className="flex items-center gap-1.5">
                {demoLoading === account.email ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                {account.label}
              </span>
              <span className="text-[10px] font-normal opacity-85">{account.sublabel}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-center text-[10px] text-[#9BA49E]">
          One click — fills credentials &amp; signs in automatically
        </p>
      </div>

      <div className="relative mb-5">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-[#E4E0D7]" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-white px-3 text-xs text-[#9BA49E]">or sign in manually</span>
        </div>
      </div>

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
