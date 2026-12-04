import { ReactNode } from "react";
import Link from "next/link";
import { Sprout, ShieldCheck, PackageCheck, Clock, ArrowLeft } from "lucide-react";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F0E7] px-4 py-8 sm:px-6">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#E4E0D7] bg-white shadow-xl lg:grid-cols-12">
        <div className="hidden flex-col justify-between bg-gradient-to-br from-[#183C36] via-[#1f4d45] to-[#122e29] p-9 text-white lg:col-span-5 lg:flex">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#F4F0E7] transition hover:bg-white/20"
            >
              <Sprout className="h-4 w-4 text-[#E18B48]" />
              <span>FarmGate Connect</span>
            </Link>
            <h2 className="mt-7 text-2xl font-bold leading-snug tracking-tight text-white">
              Direct Farm-to-Buyer Produce Exchange
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-white/80">
              Connect directly with verified local growers and buyers with transparent pricing,
              atomic stock control, and scheduled farm-gate collection.
            </p>
          </div>

          <ul className="space-y-4 text-sm text-white/90">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 rounded-lg bg-white/10 p-2">
                <PackageCheck className="h-4 w-4 shrink-0 text-[#E18B48]" />
              </span>
              <div>
                <div className="font-semibold">Verified Local Listings</div>
                <div className="text-xs text-white/75">
                  Compare crop varieties, harvest dates, and live quantities.
                </div>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 rounded-lg bg-white/10 p-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#E18B48]" />
              </span>
              <div>
                <div className="font-semibold">Atomic Stock Reservation</div>
                <div className="text-xs text-white/75">
                  Confirmed orders reserve stock atomically to prevent overselling.
                </div>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-0.5 rounded-lg bg-white/10 p-2">
                <Clock className="h-4 w-4 shrink-0 text-[#E18B48]" />
              </span>
              <div>
                <div className="font-semibold">Traceable Pickup Tracking</div>
                <div className="text-xs text-white/75">
                  Follow agreed pickup slots and order updates end to end.
                </div>
              </div>
            </li>
          </ul>
        </div>

        <div className="bg-white p-6 sm:p-10 lg:col-span-7">
          <div className="mb-5 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#777F79] transition hover:text-[#183C36]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#183C36] lg:hidden">
              <Sprout className="h-4 w-4 text-[#E18B48]" />
              FarmGate Connect
            </div>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#242B28]">{title}</h1>
          <p className="mt-1 text-sm text-[#777F79]">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
