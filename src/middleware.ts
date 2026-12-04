import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

function getRoleDashboard(role?: string) {
  if (role === "farmer") return "/dashboard/farmer";
  if (role === "buyer") return "/dashboard/buyer";
  if (role === "admin") return "/dashboard/admin";
  return "/";
}

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  if ((pathname === "/login" || pathname === "/register") && session?.user) {
    return NextResponse.redirect(new URL(getRoleDashboard(session.user.role), req.url));
  }

  if (pathname.startsWith("/dashboard")) {
    if (!session?.user) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const role = session.user.role;
    if (pathname.startsWith("/dashboard/farmer") && role !== "farmer") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (pathname.startsWith("/dashboard/buyer") && role !== "buyer") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (pathname.startsWith("/dashboard/admin") && role !== "admin") {
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register"],
};
