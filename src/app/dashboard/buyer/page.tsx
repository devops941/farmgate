"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShoppingBag,
  Inbox,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Wallet,
  Heart,
  Calendar,
  MapPin,
  Bell,
  Sprout,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  LineChart,
  Line,
} from "recharts";
import { StatusTimeline, HistoryEntry } from "@/components/orders/StatusTimeline";
import { AnalyticsPanel } from "@/components/reports/AnalyticsPanel";
import {
  BuyerComparisonTab,
  BuyerWishlistCartTab,
  BuyerBulkTab,
  BuyerPaymentsReviewsTab,
} from "@/components/buyer/BuyerAdvancedModules";
import { CommunicationSupportTab } from "@/components/farmer/FarmerAdvancedModules";

interface BuyerRequestItem {
  _id: string;
  requestedQuantity: number;
  quotedTotal: number;
  status: string;
  rejectionReason?: string;
  listingId?: { _id: string; title: string; sellingUnit: string };
}

interface OrderItem {
  _id: string;
  orderNumber: string;
  quantity: number;
  sellingUnit: string;
  totalAmount: number;
  status: string;
  pickupDetails: { location: string; scheduledSlot: string; instructions?: string };
  listingId?: { _id: string; title: string };
  farmerId?: { name: string; farmName?: string; phone?: string };
  statusHistory: HistoryEntry[];
}

interface RecommendedListing {
  _id: string;
  title: string;
  cropVariety: string;
  askingPrice: number;
  sellingUnit: string;
  availableQuantity: number;
  farmerId?: { name: string; farmName?: string };
}

interface DashboardStats {
  kpis: {
    totalOrders: number;
    activeOrders: number;
    completedOrders: number;
    pendingRequests: number;
    totalSpending: number;
    cartItemsCount: number;
    wishlistCount: number;
    followedFarmersCount: number;
  };
  monthlySpending: { month: string; spending: number; orders: number }[];
  categoryBreakdown: { category: string; orders: number; spending: number }[];
  upcomingPickups: {
    _id: string;
    orderNumber: string;
    status: string;
    quantity: number;
    sellingUnit: string;
    listingTitle: string;
    farmerName: string;
    pickupDetails: { location: string; scheduledSlot: string };
  }[];
  quickReorderItems: {
    orderId: string;
    listingId: string;
    title: string;
    lastQuantity: number;
    currentPrice: number;
    availableQuantity: number;
    sellingUnit: string;
    farmerName: string;
  }[];
  favouriteFarmers: {
    _id: string;
    farmerId: string;
    name: string;
    district: string;
    town: string;
  }[];
  recentNotifications: {
    _id: string;
    title: string;
    message: string;
    isRead: boolean;
  }[];
}

type BuyerTab =
  | "dashboard"
  | "cart"
  | "wishlist"
  | "requests"
  | "orders"
  | "bulk"
  | "payments"
  | "support"
  | "reports";

function BuyerDashboardInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tab = (searchParams.get("tab") as BuyerTab) || "dashboard";

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [requests, setRequests] = useState<BuyerRequestItem[]>([]);
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendedListing[]>([]);
  const [recReason, setRecReason] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadData = useCallback(async () => {
    const [statsRes, reqRes, ordRes, recRes] = await Promise.all([
      fetch("/api/buyer/dashboard-stats").then((r) => r.json()),
      fetch("/api/requests").then((r) => r.json()),
      fetch("/api/orders").then((r) => r.json()),
      fetch("/api/buyer/recommendations").then((r) => r.json()),
    ]);
    if (statsRes.ok) setStats(statsRes.data);
    if (reqRes.ok) setRequests(reqRes.data);
    if (ordRes.ok) setOrders(ordRes.data);
    if (recRes.ok) {
      setRecommendations(recRes.data.recommendations);
      setRecReason(recRes.data.reason);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function cancelRequest(id: string) {
    await fetch(`/api/requests/${id}/cancel`, { method: "PATCH" });
    loadData();
  }

  async function cancelOrder(id: string) {
    await fetch(`/api/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "cancelled", note: "Cancelled by buyer" }),
    });
    loadData();
  }

  async function reorderItem(listingId: string, quantity: number) {
    setFeedback("");
    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId, requestedQuantity: quantity }),
    });
    const json = await res.json();
    setFeedback(
      json.ok
        ? "Reorder request submitted using current price and availability!"
        : json.error || "Could not reorder."
    );
    if (json.ok) loadData();
  }

  const kpis = stats?.kpis ?? {
    totalOrders: orders.length,
    activeOrders: orders.filter(
      (o) => o.status === "confirmed" || o.status === "preparing" || o.status === "ready"
    ).length,
    completedOrders: orders.filter(
      (o) => o.status === "collected" || o.status === "completed"
    ).length,
    pendingRequests: requests.filter((r) => r.status === "pending").length,
    totalSpending: 0,
    cartItemsCount: 0,
    wishlistCount: 0,
    followedFarmersCount: 0,
  };

  return (
    <div className="space-y-6">
      {tab === "dashboard" && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#183C36] via-[#1f4d45] to-[#265c52] p-6 text-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E18B48]/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F4B484]">
                Buyer Portal • Fresh Farm Exchange
              </span>
              <h1 className="text-2xl font-bold tracking-tight">
                Welcome to FarmGate Connect!
              </h1>
              <p className="text-sm text-white/80">
                Track your fresh produce orders, pending farm requests, wishlist, and scheduled pickups.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-2 rounded-xl bg-[#E18B48] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#cf7b3b]"
              >
                <ShoppingBag className="h-4 w-4" />
                Browse Marketplace
              </Link>
              <button
                type="button"
                onClick={() => router.push("/dashboard/buyer?tab=orders")}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                Track Orders
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Row 1: 5 Colorful KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-[#E4E0D7] border-t-4 border-t-[#183C36] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between text-xs font-semibold text-[#777F79]">
            <span>Total Spending</span>
            <span className="rounded-lg bg-emerald-50 p-2">
              <Wallet className="h-4 w-4 text-[#183C36]" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#183C36]">
            ₹{kpis.totalSpending.toFixed(0)}
          </div>
          <div className="mt-1 text-[11px] text-[#777F79]">
            {kpis.totalOrders} total orders
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E0D7] border-t-4 border-t-[#E18B48] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between text-xs font-semibold text-[#777F79]">
            <span>Active Orders</span>
            <span className="rounded-lg bg-orange-50 p-2">
              <ShoppingBag className="h-4 w-4 text-[#E18B48]" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#c97638]">{kpis.activeOrders}</div>
          <div className="mt-1 text-[11px] text-[#777F79]">Confirmed & ready</div>
        </div>

        <div className="rounded-xl border border-[#E4E0D7] border-t-4 border-t-amber-500 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between text-xs font-semibold text-[#777F79]">
            <span>Pending Requests</span>
            <span className="rounded-lg bg-amber-50 p-2">
              <Inbox className="h-4 w-4 text-amber-600" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-amber-700">{kpis.pendingRequests}</div>
          <div className="mt-1 text-[11px] text-[#777F79]">Awaiting farmer reply</div>
        </div>

        <div className="rounded-xl border border-[#E4E0D7] border-t-4 border-t-emerald-500 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex items-center justify-between text-xs font-semibold text-[#777F79]">
            <span>Completed Pickups</span>
            <span className="rounded-lg bg-emerald-50 p-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-700">{kpis.completedOrders}</div>
          <div className="mt-1 text-[11px] text-[#777F79]">Collected harvests</div>
        </div>

        <button
          type="button"
          onClick={() => router.push("/dashboard/buyer?tab=cart")}
          className="rounded-xl border border-[#E4E0D7] border-t-4 border-t-rose-500 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#777F79]">
            <span>Cart & Wishlist</span>
            <span className="rounded-lg bg-rose-50 p-2">
              <Heart className="h-4 w-4 text-rose-500" />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-rose-600">
            {kpis.cartItemsCount} / {kpis.wishlistCount}
          </div>
          <div className="mt-1 text-[11px] text-[#E18B48] font-semibold">
            {kpis.followedFarmersCount} followed farms →
          </div>
        </button>
      </div>

      {feedback && (
        <div className="rounded-lg border border-[#3D956C]/30 bg-[#3D956C]/10 p-3 text-xs font-medium text-[#183C36]">
          {feedback}
        </div>
      )}

      {tab === "dashboard" && (
        <div className="space-y-6">
          {/* Row 2: 3 Chart Visualizations */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Area Chart: Monthly Spending Trend */}
            <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
              <div className="mb-1 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#242B28]">Monthly Spending</h2>
                <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-[#E18B48]">Last 6 Months</span>
              </div>
              <p className="mb-3 text-xs text-[#777F79]">Total ₹ spent on completed orders</p>
              {stats?.monthlySpending && stats.monthlySpending.length > 0 ? (
                <ResponsiveContainer width="100%" height={190}>
                  <AreaChart data={stats.monthlySpending} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#E18B48" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#E18B48" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D7" />
                    <XAxis dataKey="month" tick={{ fill: "#777F79", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#777F79", fontSize: 10 }} axisLine={false} tickLine={false}
                      tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                    <Tooltip
                      formatter={(value: number) => [`₹${value.toLocaleString("en-IN")}`, "Spending"]}
                      contentStyle={{ borderRadius: "0.5rem", border: "1px solid #e2e8f0", fontSize: "12px" }}
                    />
                    <Area type="monotone" dataKey="spending" stroke="#E18B48" strokeWidth={2.5}
                      fill="url(#spendGrad)" dot={{ fill: "#E18B48", r: 3 }} activeDot={{ r: 5 }} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-[#E4E0D7] bg-[#F9F7F4] text-xs text-[#777F79]">
                  No spending history yet
                </div>
              )}
            </div>

            {/* Bar Chart: Orders by Category */}
            <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
              <div className="mb-1 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#242B28]">Orders by Category</h2>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#183C36]">Top 6</span>
              </div>
              <p className="mb-3 text-xs text-[#777F79]">Order count per produce category</p>
              {stats?.categoryBreakdown && stats.categoryBreakdown.length > 0 ? (
                <ResponsiveContainer width="100%" height={190}>
                  <BarChart data={stats.categoryBreakdown} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D7" />
                    <XAxis dataKey="category" tick={{ fill: "#777F79", fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: "#777F79", fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      formatter={(value: number, name: string) => [value, name === "orders" ? "Orders" : "₹" + value.toLocaleString("en-IN")]}
                      contentStyle={{ borderRadius: "0.5rem", border: "1px solid #e2e8f0", fontSize: "12px" }}
                    />
                    <Bar dataKey="orders" name="Orders" fill="#183C36" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-[#E4E0D7] bg-[#F9F7F4] text-xs text-[#777F79]">
                  Category breakdown will appear after first order
                </div>
              )}
            </div>

            {/* Pie Chart: Spending by Category */}
            <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
              <div className="mb-1 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#242B28]">Spend Distribution</h2>
                <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700">By Category</span>
              </div>
              <p className="mb-3 text-xs text-[#777F79]">₹ share across produce types</p>
              {stats?.categoryBreakdown && stats.categoryBreakdown.length > 0 ? (
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie
                      data={stats.categoryBreakdown}
                      dataKey="spending"
                      nameKey="category"
                      cx="50%"
                      cy="42%"
                      outerRadius={68}
                      innerRadius={30}
                      paddingAngle={3}
                      label={({ percent }) => percent > 0.08 ? `${(percent * 100).toFixed(0)}%` : ""}
                      labelLine={false}
                    >
                      {stats.categoryBreakdown.map((_, i) => {
                        const COLORS = ["#183C36", "#3D956C", "#E18B48", "#F4B484", "#64748b", "#a78bfa"];
                        return <Cell key={i} fill={COLORS[i % COLORS.length]} />;
                      })}
                    </Pie>
                    <Tooltip
                      formatter={(value: number, name: string) => [`₹${Number(value).toLocaleString("en-IN")}`, name]}
                      contentStyle={{ borderRadius: "0.5rem", border: "1px solid #e2e8f0", fontSize: "12px" }}
                    />
                    <Legend
                      iconType="circle"
                      iconSize={8}
                      formatter={(value) => <span style={{ fontSize: 10, color: "#64748b" }}>{value}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-[#E4E0D7] bg-[#F9F7F4] text-xs text-[#777F79]">
                  Complete orders to see spend distribution
                </div>
              )}
            </div>
          </div>

          {/* Row 3: 3-Column Bento Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Upcoming Collection Schedules */}
            <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
                  <Calendar className="h-4 w-4 text-[#E18B48]" />
                  <span>Upcoming Collections</span>
                </h2>
                <Link
                  href="/dashboard/buyer?tab=orders"
                  className="text-xs font-semibold text-[#183C36] hover:underline"
                >
                  All Orders
                </Link>
              </div>
              <div className="mt-4 space-y-2.5">
                {stats?.upcomingPickups && stats.upcomingPickups.length > 0 ? (
                  stats.upcomingPickups.map((p) => (
                    <div
                      key={p._id}
                      className="rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-[#242B28]">
                        <span>{p.listingTitle}</span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] capitalize text-[#183C36]">
                          {p.status}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[#777F79]">
                        <MapPin className="h-3 w-3 text-[#E18B48]" />
                        <span>
                          {p.pickupDetails.location} • {p.pickupDetails.scheduledSlot}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#777F79]">
                    No upcoming farm-gate pickups scheduled.
                  </p>
                )}
              </div>
            </div>

            {/* Quick Reorder */}
            <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
                <RefreshCw className="h-4 w-4 text-[#183C36]" />
                <span>Quick Reorder</span>
              </h2>
              <div className="mt-4 space-y-2.5">
                {stats?.quickReorderItems && stats.quickReorderItems.length > 0 ? (
                  stats.quickReorderItems.map((item) => (
                    <div
                      key={item.orderId}
                      className="flex items-center justify-between rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/50 p-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#242B28]">{item.title}</div>
                        <div className="text-[#777F79]">
                          {item.lastQuantity} {item.sellingUnit} @ ₹{item.currentPrice}/
                          {item.sellingUnit}
                        </div>
                      </div>
                      <button
                        onClick={() => reorderItem(item.listingId, item.lastQuantity)}
                        className="rounded-lg bg-[#183C36] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#122e29]"
                      >
                        Reorder
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-[#777F79]">
                    Completed orders will appear here for one-click reorder.
                  </p>
                )}
              </div>
            </div>

            {/* Favourite Farmers & Notifications */}
            <div className="space-y-4 rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
                  <Sprout className="h-4 w-4 text-[#3D956C]" />
                  <span>Favourite Farmers</span>
                </h2>
                <div className="mt-2.5 space-y-2">
                  {stats?.favouriteFarmers && stats.favouriteFarmers.length > 0 ? (
                    stats.favouriteFarmers.map((f) => (
                      <div
                        key={f._id}
                        className="flex items-center justify-between rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/50 px-3 py-2 text-xs"
                      >
                        <span className="font-semibold text-[#242B28]">{f.name}</span>
                        <span className="text-[#777F79]">{f.district}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-[#777F79]">No followed farmers yet.</p>
                  )}
                </div>
              </div>

              <div className="border-t border-[#E4E0D7] pt-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
                  <Bell className="h-4 w-4 text-[#E18B48]" />
                  <span>Recent Notifications</span>
                </h2>
                <div className="mt-2 space-y-2">
                  {stats?.recentNotifications && stats.recentNotifications.length > 0 ? (
                    stats.recentNotifications.slice(0, 3).map((n) => (
                      <div key={n._id} className="text-xs">
                        <div className="font-semibold text-[#242B28]">{n.title}</div>
                        <div className="text-[#777F79]">{n.message}</div>
                      </div>
                    ))
                  ) : (
                    <p className="text-xs text-[#777F79]">No recent notifications.</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Row 4: Smart Produce Recommendations */}
          <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-base font-bold text-[#242B28]">
                  <Sparkles className="h-4 w-4 text-[#E18B48]" /> Smart Produce Recommendations
                </h2>
                <p className="text-xs text-[#777F79]">{recReason}</p>
              </div>
              <Link
                href="/marketplace"
                className="text-xs font-semibold text-[#183C36] hover:text-[#E18B48] hover:underline"
              >
                Browse All →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {recommendations.map((rec) => (
                <Link
                  key={rec._id}
                  href={`/listings/${rec._id}`}
                  className="rounded-xl border border-[#E4E0D7] bg-[#F4F0E7]/50 p-4 transition hover:border-[#183C36] hover:bg-white"
                >
                  <div className="font-bold text-[#242B28]">{rec.title}</div>
                  <div className="text-xs text-[#777F79]">
                    {rec.farmerId?.farmName || rec.farmerId?.name} • {rec.availableQuantity}{" "}
                    {rec.sellingUnit} left
                  </div>
                  <div className="mt-2 font-bold text-[#183C36]">
                    ₹{rec.askingPrice}/{rec.sellingUnit}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E4E0D7] bg-white py-12 text-center">
              <ShoppingBag className="h-10 w-10 text-[#E18B48]" />
              <h2 className="mt-3 text-base font-semibold text-[#242B28]">No orders yet</h2>
              <p className="mt-1 text-xs text-[#777F79]">
                Explore fresh farm produce and submit a purchase request.
              </p>
              <Link
                href="/marketplace"
                className="mt-4 rounded-lg bg-[#183C36] px-4 py-2 text-xs font-semibold text-white hover:bg-[#122e29]"
              >
                Browse Marketplace
              </Link>
            </div>
          ) : (
            orders.map((o) => (
              <div
                key={o._id}
                className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#183C36]">{o.orderNumber}</div>
                    <h2 className="text-lg font-bold text-[#242B28]">
                      {o.listingId?.title} — {o.quantity} {o.sellingUnit}
                    </h2>
                    <p className="text-xs text-[#777F79]">
                      Farmer: {o.farmerId?.farmName || o.farmerId?.name} (
                      {o.farmerId?.phone || "N/A"})
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="rounded-full bg-[#F4F0E7] px-3 py-1 text-xs font-semibold capitalize text-[#242B28]">
                      {o.status}
                    </span>
                    <div className="mt-1 font-bold text-[#183C36]">₹{o.totalAmount}</div>
                  </div>
                </div>

                <div className="mt-3 rounded-lg bg-[#F4F0E7] p-3 text-xs text-[#242B28]">
                  <strong>Pickup:</strong> {o.pickupDetails.location} •{" "}
                  <strong>Slot:</strong> {o.pickupDetails.scheduledSlot}
                  {o.pickupDetails.instructions && (
                    <div className="mt-1 text-[#777F79]">{o.pickupDetails.instructions}</div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  {o.status === "confirmed" && (
                    <button
                      onClick={() => cancelOrder(o._id)}
                      className="rounded-lg border border-[#D65B50]/40 px-3 py-1 text-xs font-semibold text-[#D65B50] hover:bg-[#D65B50]/10"
                    >
                      Cancel Order
                    </button>
                  )}
                  {o.listingId?._id && (
                    <button
                      onClick={() => reorderItem(o.listingId!._id, o.quantity)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#183C36] px-3 py-1 text-xs font-semibold text-[#183C36] hover:bg-[#F4F0E7]"
                    >
                      <RefreshCw className="h-3 w-3" /> Reorder
                    </button>
                  )}
                </div>

                <StatusTimeline history={o.statusHistory} />
              </div>
            ))
          )}
        </div>
      )}

      {tab === "requests" && (
        <div className="space-y-3">
          {requests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white py-12 text-center text-sm text-[#777F79]">
              No purchase requests submitted yet.
            </div>
          ) : (
            requests.map((r) => (
              <div
                key={r._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm"
              >
                <div>
                  <div className="font-semibold text-[#242B28]">{r.listingId?.title}</div>
                  <div className="text-xs text-[#777F79]">
                    Qty: {r.requestedQuantity} {r.listingId?.sellingUnit} • Quoted: ₹{r.quotedTotal}
                  </div>
                  {r.rejectionReason && (
                    <div className="mt-1 text-xs text-[#D65B50]">
                      Reason: {r.rejectionReason}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-[#F4F0E7] px-3 py-1 text-xs font-semibold capitalize text-[#242B28]">
                    {r.status.replace(/_/g, " ")}
                  </span>
                  {r.status === "pending" && (
                    <button
                      onClick={() => cancelRequest(r._id)}
                      className="rounded-lg border border-[#D65B50]/40 px-3 py-1 text-xs font-semibold text-[#D65B50] hover:bg-[#D65B50]/10"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "cart" && (
        <div className="space-y-8">
          <BuyerWishlistCartTab />
          <BuyerComparisonTab />
        </div>
      )}
      {tab === "wishlist" && <BuyerWishlistCartTab />}
      {tab === "bulk" && <BuyerBulkTab />}
      {tab === "payments" && <BuyerPaymentsReviewsTab orders={orders} />}
      {tab === "support" && (
        <div className="space-y-8">
          <BuyerPaymentsReviewsTab orders={orders} />
          <CommunicationSupportTab />
        </div>
      )}
      {tab === "reports" && <AnalyticsPanel showStockExport={false} />}
    </div>
  );
}

export default function BuyerDashboard() {
  return (
    <Suspense fallback={<div className="text-sm text-[#777F79]">Loading buyer portal...</div>}>
      <BuyerDashboardInner />
    </Suspense>
  );
}
