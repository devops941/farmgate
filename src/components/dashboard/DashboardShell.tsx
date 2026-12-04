"use client";

import { ReactNode, useState, Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Sprout,
  Users,
  BarChart3,
  Package,
  Inbox,
  ClipboardList,
  ShoppingBag,
  UserCog,
  Store,
  LogOut,
  Menu,
  X,
  Home,
  Warehouse,
  MessageCircle,
  ShoppingCart,
  Heart,
  Package2,
  CreditCard,
  Star,
  ShieldCheck,
  DollarSign,
  AlertTriangle,
  Settings,
  Bell,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  tab?: string;
  icon: ReactNode;
}

function DashboardShellInner({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab");
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const role = session?.user?.role;
  const userName = session?.user?.name || "User";
  const initials = userName
    .split(" ")
    .map((p: string) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const roleLabel =
    role === "admin"
      ? "Super Admin"
      : role === "farmer"
        ? "Farmer Hub"
        : "Buyer Portal";

  const pageTitle = pathname.startsWith("/dashboard/admin")
    ? "Administrator Console"
    : pathname.startsWith("/dashboard/farmer")
      ? "Farmer Hub"
      : pathname.startsWith("/dashboard/buyer")
        ? "Buyer Portal"
        : "Account Profile";

  const farmerNavItems: NavItem[] = [
    { label: "Dashboard",       href: "/dashboard/farmer?tab=dashboard", tab: "dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "My Listings",     href: "/dashboard/farmer?tab=listings",  tab: "listings",  icon: <Package className="h-4 w-4" /> },
    { label: "Inventory",       href: "/dashboard/farmer?tab=inventory", tab: "inventory", icon: <Warehouse className="h-4 w-4" /> },
    { label: "Buyer Requests",  href: "/dashboard/farmer?tab=requests",  tab: "requests",  icon: <Inbox className="h-4 w-4" /> },
    { label: "Orders & Pickup", href: "/dashboard/farmer?tab=orders",    tab: "orders",    icon: <ClipboardList className="h-4 w-4" /> },
    { label: "Sales Analytics", href: "/dashboard/farmer?tab=analytics", tab: "analytics", icon: <BarChart3 className="h-4 w-4" /> },
    { label: "Messages",        href: "/dashboard/farmer?tab=messages",  tab: "messages",  icon: <MessageCircle className="h-4 w-4" /> },
  ];

  const buyerNavItems: NavItem[] = [
    { label: "Dashboard",           href: "/dashboard/buyer?tab=dashboard", tab: "dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "My Orders",           href: "/dashboard/buyer?tab=orders",    tab: "orders",    icon: <ShoppingBag className="h-4 w-4" /> },
    { label: "Purchase Requests",   href: "/dashboard/buyer?tab=requests",  tab: "requests",  icon: <Inbox className="h-4 w-4" /> },
    { label: "My Cart",             href: "/dashboard/buyer?tab=cart",      tab: "cart",      icon: <ShoppingCart className="h-4 w-4" /> },
    { label: "Wishlist",            href: "/dashboard/buyer?tab=wishlist",  tab: "wishlist",  icon: <Heart className="h-4 w-4" /> },
    { label: "Payments & Pickup",   href: "/dashboard/buyer?tab=payments",  tab: "payments",  icon: <CreditCard className="h-4 w-4" /> },
    { label: "Bulk Orders",         href: "/dashboard/buyer?tab=bulk",      tab: "bulk",      icon: <Package2 className="h-4 w-4" /> },
    { label: "Spend Reports",       href: "/dashboard/buyer?tab=reports",   tab: "reports",   icon: <BarChart3 className="h-4 w-4" /> },
    { label: "Reviews & Support",   href: "/dashboard/buyer?tab=support",   tab: "support",   icon: <Star className="h-4 w-4" /> },
  ];

  const adminNavItems: NavItem[] = [
    { label: "Dashboard",    href: "/dashboard/admin?tab=overview",      tab: "overview",      icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "Users",        href: "/dashboard/admin?tab=users",         tab: "users",         icon: <Users className="h-4 w-4" /> },
    { label: "Verification", href: "/dashboard/admin?tab=verification",  tab: "verification",  icon: <ShieldCheck className="h-4 w-4" /> },
    { label: "Listings",     href: "/dashboard/admin?tab=listings",      tab: "listings",      icon: <Package className="h-4 w-4" /> },
    { label: "Orders",       href: "/dashboard/admin?tab=orders",        tab: "orders",        icon: <ClipboardList className="h-4 w-4" /> },
    { label: "Financial",    href: "/dashboard/admin?tab=financial",     tab: "financial",     icon: <DollarSign className="h-4 w-4" /> },
    { label: "Disputes",     href: "/dashboard/admin?tab=disputes",      tab: "disputes",      icon: <AlertTriangle className="h-4 w-4" /> },
    { label: "Analytics",    href: "/dashboard/admin?tab=analytics",     tab: "analytics",     icon: <BarChart3 className="h-4 w-4" /> },
    { label: "Settings",     href: "/dashboard/admin?tab=settings",      tab: "settings",      icon: <Settings className="h-4 w-4" /> },
  ];

  const navItems: NavItem[] =
    role === "admin"
      ? adminNavItems
      : role === "farmer"
        ? farmerNavItems
        : buyerNavItems;

  const defaultTab = navItems[0]?.tab;

  function isItemActive(item: NavItem) {
    if (pathname === "/dashboard/profile") return false;
    // External links (no tab) match only on exact pathname
    if (!item.tab) {
      return pathname === item.href;
    }
    if (!currentTab) return item.tab === defaultTab;
    return currentTab === item.tab;
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#183C36] p-4 text-white">
      <div>
        <Link
          href="/"
          className="flex items-center gap-2.5 px-2 py-2 text-lg font-bold tracking-tight text-white"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[#E18B48]">
            <Sprout className="h-5 w-5" />
          </span>
          <span>FarmGate Connect</span>
        </Link>

        <div className="mt-2 px-2">
          <span className="inline-block rounded-full bg-[#E18B48]/20 px-2.5 py-0.5 text-xs font-semibold text-[#E18B48]">
            {roleLabel}
          </span>
        </div>

        <nav className="mt-6 space-y-1">
          {navItems.map((item) => {
            const active = isItemActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "border-l-4 border-[#E18B48] bg-white/12 text-white shadow-sm"
                    : "text-white/75 hover:bg-white/8 hover:text-white"
                }`}
              >
                <span className={active ? "text-[#E18B48]" : "text-white/70"}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1 border-t border-white/15 pt-4">
        <Link
          href="/dashboard/profile"
          onClick={() => setMobileOpen(false)}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
            pathname === "/dashboard/profile"
              ? "border-l-4 border-[#E18B48] bg-white/12 text-white"
              : "text-white/75 hover:bg-white/8 hover:text-white"
          }`}
        >
          <UserCog className="h-4 w-4 text-[#E18B48]" />
          <span>Profile Settings</span>
        </Link>

        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium text-white/75 transition hover:bg-[#D65B50]/20 hover:text-white"
        >
          <LogOut className="h-4 w-4 text-[#E18B48]" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F0E7] text-[#242B28]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#242B28]/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 shrink-0">
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-white/80 hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#E4E0D7] bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open sidebar"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-[#E4E0D7] p-2 text-[#183C36] hover:bg-[#F4F0E7] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-bold tracking-tight text-[#242B28] sm:text-xl">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/marketplace"
              className="hidden items-center gap-1.5 rounded-lg border border-[#E4E0D7] bg-white px-3 py-1.5 text-xs font-semibold text-[#183C36] hover:border-[#183C36] hover:bg-[#F4F0E7] sm:inline-flex"
            >
              <Store className="h-3.5 w-3.5 text-[#E18B48]" />
              <span>Browse Marketplace</span>
            </Link>

            <Link
              href={
                role === "farmer"
                  ? "/dashboard/farmer?tab=messages"
                  : role === "buyer"
                    ? "/dashboard/buyer?tab=support"
                    : "/dashboard/admin?tab=disputes"
              }
              aria-label="Notifications"
              className="relative rounded-lg border border-[#E4E0D7] p-2 text-[#777F79] transition hover:bg-[#F4F0E7] hover:text-[#183C36]"
            >
              <Bell className="h-4 w-4" />
            </Link>

            <div className="flex items-center gap-2 rounded-full border border-[#E4E0D7] bg-[#F4F0E7]/70 py-1 pl-1.5 pr-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#183C36] text-xs font-bold text-[#E18B48]">
                {initials}
              </span>
              <span className="hidden text-xs font-semibold text-[#242B28] sm:inline">
                {userName}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading dashboard...</div>}>
      <DashboardShellInner>{children}</DashboardShellInner>
    </Suspense>
  );
}
