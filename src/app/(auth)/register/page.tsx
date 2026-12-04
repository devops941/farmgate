"use client";

import { useState, FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShoppingBag, Sprout, Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "buyer" as "buyer" | "farmer",
    phone: "",
    farmName: "",
    district: "",
    town: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        phone: form.phone,
        farmName: form.role === "farmer" ? form.name.trim() : undefined,
        location: { district: form.district, town: form.town },
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setLoading(false);
      setError(data.error || "Registration failed.");
      return;
    }

    const signInRes = await signIn("credentials", {
      email: form.email.trim().toLowerCase(),
      password: form.password,
      redirect: false,
    });

    setLoading(false);

    if (signInRes?.ok) {
      router.push(form.role === "farmer" ? "/dashboard/farmer" : "/dashboard/buyer");
      router.refresh();
    } else {
      router.push("/login?registered=1");
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Join as a Farmer to publish produce or as a Buyer to place direct requests."
    >
      {error && (
        <div className="mb-4 rounded-lg border border-[#D65B50]/30 bg-[#D65B50]/10 p-3 text-sm text-[#D65B50]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setForm({ ...form, role: "buyer" })}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
              form.role === "buyer"
                ? "border-[#183C36] bg-[#183C36]/5 ring-1 ring-[#183C36]"
                : "border-[#E4E0D7] hover:bg-[#F4F0E7]/60"
            }`}
          >
            <ShoppingBag
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                form.role === "buyer" ? "text-[#E18B48]" : "text-[#777F79]"
              }`}
            />
            <div>
              <div className="text-sm font-semibold text-[#242B28]">Buyer</div>
              <div className="text-xs text-[#777F79]">
                Browse produce & place pickup requests
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setForm({ ...form, role: "farmer" })}
            className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
              form.role === "farmer"
                ? "border-[#183C36] bg-[#183C36]/5 ring-1 ring-[#183C36]"
                : "border-[#E4E0D7] hover:bg-[#F4F0E7]/60"
            }`}
          >
            <Sprout
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                form.role === "farmer" ? "text-[#E18B48]" : "text-[#777F79]"
              }`}
            />
            <div>
              <div className="text-sm font-semibold text-[#242B28]">Farmer</div>
              <div className="text-xs text-[#777F79]">
                List harvests & confirm buyer orders
              </div>
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#242B28]">
              {form.role === "farmer" ? "Farmer / Farm Name" : "Full Name"}
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder={form.role === "farmer" ? "e.g., Green Valley Farm" : "Ravi Kumar"}
              className="mt-1 w-full rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm text-[#242B28] focus:border-[#183C36] focus:outline-none focus:ring-1 focus:ring-[#183C36]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#242B28]">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="mt-1 w-full rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm text-[#242B28] focus:border-[#183C36] focus:outline-none focus:ring-1 focus:ring-[#183C36]"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#242B28]">Email Address</label>
          <input
            type="email"
            required
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
            className="mt-1 w-full rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm text-[#242B28] focus:border-[#183C36] focus:outline-none focus:ring-1 focus:ring-[#183C36]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#242B28]">District</label>
            <input
              type="text"
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
              placeholder="Coimbatore"
              className="mt-1 w-full rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm text-[#242B28] focus:border-[#183C36] focus:outline-none focus:ring-1 focus:ring-[#183C36]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#242B28]">Town / Village</label>
            <input
              type="text"
              value={form.town}
              onChange={(e) => setForm({ ...form, town: e.target.value })}
              placeholder="Pollachi"
              className="mt-1 w-full rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm text-[#242B28] focus:border-[#183C36] focus:outline-none focus:ring-1 focus:ring-[#183C36]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-[#242B28]">Password</label>
            <div className="relative mt-1">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
                className="w-full rounded-lg border border-[#E4E0D7] bg-white py-2 pl-3 pr-9 text-sm text-[#242B28] focus:border-[#183C36] focus:outline-none focus:ring-1 focus:ring-[#183C36]"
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

          <div>
            <label className="block text-sm font-medium text-[#242B28]">
              Confirm Password
            </label>
            <input
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Re-enter password"
              className="mt-1 w-full rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm text-[#242B28] focus:border-[#183C36] focus:outline-none focus:ring-1 focus:ring-[#183C36]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#183C36] py-2.5 text-sm font-semibold text-white transition hover:bg-[#122e29] disabled:opacity-50"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {loading ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#777F79]">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-[#E18B48] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
