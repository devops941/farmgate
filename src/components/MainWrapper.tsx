"use client";

import { ReactNode } from "react";
import { usePathname } from "next/navigation";

export function MainWrapper({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (
    pathname.startsWith("/dashboard") ||
    pathname === "/" ||
    pathname === "/login" ||
    pathname === "/register"
  ) {
    return <>{children}</>;
  }
  return <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8">{children}</main>;
}
