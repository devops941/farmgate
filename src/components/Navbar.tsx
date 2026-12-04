"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Sprout, LogOut, User as UserIcon, Menu, X, Search } from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (
    pathname.startsWith("/dashboard") ||
    pathname === "/login" ||
    pathname === "/register"
  ) {
    return null;
  }

  const role = session?.user?.role;
  const dashboardHref =
    role === "farmer"
      ? "/dashboard/farmer"
      : role === "buyer"
        ? "/dashboard/buyer"
        : role === "admin"
          ? "/dashboard/admin"
          : "/login";

  return (
    <header className="sticky top-0 z-30 border-b border-[#E4E0D7] bg-white">
      {/* Top E-Commerce Announcement Strip */}
      <div className="bg-[#183C36] px-4 py-1.5 text-center text-[11px] font-medium text-[#F4F0E7]">
        Direct Farm-to-Buyer Produce Exchange • Verified Local Harvests • Scheduled Farm-Gate Pickup
      </div>

      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:px-8">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-lg font-bold tracking-tight text-[#183C36]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#183C36] text-[#E18B48]">
            <Sprout className="h-5 w-5" />
          </span>
          <span>FarmGate Connect</span>
        </Link>

        {/* E-Commerce Header Search */}
        <form
          action="/marketplace"
          method="GET"
          className="hidden max-w-md flex-1 items-center rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/60 px-3 py-1.5 lg:flex"
        >
          <Search className="h-4 w-4 text-[#777F79]" />
          <input
            type="text"
            name="q"
            placeholder="Search fresh produce, variety, or district..."
            className="w-full bg-transparent px-2.5 text-xs text-[#242B28] placeholder:text-[#777F79] focus:outline-none"
          />
          <button
            type="submit"
            className="rounded bg-[#183C36] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#122e29]"
          >
            Search
          </button>
        </form>

        <nav className="hidden items-center gap-5 text-sm font-medium text-[#242B28] md:flex">
          <Link
            href="/marketplace"
            className={`hover:text-[#183C36] ${
              pathname === "/marketplace"
                ? "font-semibold text-[#183C36] underline decoration-[#E18B48] decoration-2 underline-offset-4"
                : "text-[#777F79]"
            }`}
          >
            Marketplace
          </Link>
          <Link href="/#how-it-works" className="text-[#777F79] hover:text-[#183C36]">
            How It Works
          </Link>

          {session?.user ? (
            <>
              <Link
                href={dashboardHref}
                className="font-semibold text-[#183C36] hover:text-[#E18B48]"
              >
                {role === "farmer"
                  ? "Farmer Hub"
                  : role === "buyer"
                    ? "Buyer Portal"
                    : "Admin Console"}
              </Link>
              <Link
                href="/dashboard/profile"
                className="flex items-center gap-1.5 text-[#777F79] hover:text-[#183C36]"
              >
                <UserIcon className="h-4 w-4 text-[#E18B48]" />
                <span>{session.user.name}</span>
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E0D7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#242B28] hover:border-[#183C36] hover:bg-[#F4F0E7]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-[#242B28] hover:text-[#183C36]">
                Sign In
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#E18B48] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#cc7735]"
              >
                Get Started
              </Link>
            </>
          )}
        </nav>

        <button
          type="button"
          aria-label="Toggle menu"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-[#E4E0D7] p-2 text-[#183C36] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="space-y-2 border-t border-[#E4E0D7] bg-white px-4 py-3 md:hidden">
          <Link
            href="/marketplace"
            onClick={() => setMobileOpen(false)}
            className="block rounded-lg px-3 py-2 text-sm font-medium text-[#242B28] hover:bg-[#F4F0E7]"
          >
            Marketplace
          </Link>
          {session?.user ? (
            <>
              <Link
                href={dashboardHref}
                onClick={() => setMobileOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#183C36] hover:bg-[#F4F0E7]"
              >
                Dashboard
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-left text-sm font-medium text-[#D65B50]"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="flex gap-2 pt-1">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-lg border border-[#183C36] py-2 text-center text-sm font-semibold text-[#183C36]"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-lg bg-[#E18B48] py-2 text-center text-sm font-semibold text-white"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
