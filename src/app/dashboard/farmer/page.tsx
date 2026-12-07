"use client";

import { useEffect, useState, useCallback, FormEvent, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Package,
  Inbox,
  ClipboardList,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  BarChart2,
  Plus,
  ArrowRight,
  Layers,
  Leaf,
  Tractor,
  Calendar,
  MessageSquare,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { StatusTimeline, HistoryEntry } from "@/components/orders/StatusTimeline";
import { AnalyticsPanel } from "@/components/reports/AnalyticsPanel";
import FarmProfileTab from "@/components/farmer/FarmProfileTab";
import {
  FarmerInventoryTab,
  FarmerPickupSlotsTab,
  FarmerFinanceTab,
  CommunicationSupportTab,
} from "@/components/farmer/FarmerAdvancedModules";

// ------------------------------------------------------------------ types ---
type FarmerTab =
  | "dashboard"
  | "farm"
  | "listings"
  | "inventory"
  | "requests"
  | "orders"
  | "analytics"
  | "messages";

interface KpiData {
  activeListings: number;
  pendingRequests: number;
  confirmedOrders: number;
  completedOrders: number;
  totalRevenue: number;
  lowStockCount: number;
  lowStockListings: {
    _id: string;
    title: string;
    availableQuantity: number;
    initialQuantity: number;
    sellingUnit: string;
  }[];
  monthlyRevenue: { month: string; revenue: number; orders: number }[];
  orderStatusBreakdown: { status: string; count: number }[];
  categoryRevenue: { category: string; revenue: number; orders: number }[];
  recentOrders: {
    _id: string;
    orderNumber: string;
    quantity: number;
    sellingUnit: string;
    totalAmount: number;
    status: string;
    createdAt: string;
    listingTitle: string;
    buyerName: string;
  }[];
}

interface Category {
  _id: string;
  name: string;
}

interface Listing {
  _id: string;
  title: string;
  cropVariety: string;
  sellingUnit: string;
  availableQuantity: number;
  initialQuantity: number;
  askingPrice: number;
  status: string;
}

interface IncomingRequest {
  _id: string;
  requestedQuantity: number;
  quotedTotal: number;
  preferredPickupWindow?: string;
  buyerNotes?: string;
  createdAt?: string;
  status: string;
  listingId?: { title: string; sellingUnit: string };
  buyerId?: { name: string; phone?: string };
}

interface FarmerOrder {
  _id: string;
  orderNumber: string;
  quantity: number;
  sellingUnit: string;
  totalAmount: number;
  status: string;
  pickupDetails: { location: string; scheduledSlot: string; instructions?: string };
  listingId?: { title: string };
  buyerId?: { name: string; phone?: string };
  statusHistory: HistoryEntry[];
}

// -------------------------------------------------------- tab config --------
const TABS: { key: FarmerTab; label: string; icon: React.ReactNode }[] = [
  { key: "dashboard", label: "Dashboard", icon: <BarChart2 className="h-4 w-4" /> },
  { key: "farm", label: "My Farm", icon: <Tractor className="h-4 w-4" /> },
  { key: "listings", label: "Listings", icon: <Package className="h-4 w-4" /> },
  { key: "inventory", label: "Inventory", icon: <Layers className="h-4 w-4" /> },
  { key: "requests", label: "Requests", icon: <Inbox className="h-4 w-4" /> },
  { key: "orders", label: "Orders", icon: <ClipboardList className="h-4 w-4" /> },
  { key: "analytics", label: "Analytics", icon: <TrendingUp className="h-4 w-4" /> },
  { key: "messages", label: "Messages", icon: <MessageSquare className="h-4 w-4" /> },
];

// ---------------------------------------------------------- skeleton --------
function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm">
      <div className="mb-3 h-3 w-28 rounded bg-slate-200" />
      <div className="h-7 w-16 rounded bg-slate-200" />
    </div>
  );
}

// ---------------------------------------- order status badge ----------------
function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    confirmed: "bg-blue-100 text-blue-800",
    ready: "bg-amber-100 text-amber-800",
    collected: "bg-emerald-100 text-[#183C36]",
    cancelled: "bg-red-100 text-red-800",
  };
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
        map[status] ?? "bg-[#F4F0E7] text-[#777F79]"
      }`}
    >
      {status}
    </span>
  );
}

// =========================================================== DASHBOARD TAB =
function DashboardOverview({ onNavigate }: { onNavigate: (tab: FarmerTab) => void }) {
  const { data: session } = useSession();
  const [kpi, setKpi] = useState<KpiData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.user?.id) return;
    setLoading(true);
    fetch("/api/farmer/dashboard-stats")
      .then((r) => r.json())
      .then((json) => {
        if (json.ok) {
          setKpi(json.data);
        } else {
          setError(json.error ?? "Failed to load stats");
        }
      })
      .catch(() => setError("Network error"))
      .finally(() => setLoading(false));
  }, [session?.user?.id]);

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        {error}
      </div>
    );
  }

  const KPI_CARDS = [
    {
      label: "Active Listings",
      value: kpi?.activeListings ?? 0,
      icon: <Package className="h-5 w-5 text-[#183C36]" />,
      iconBg: "bg-emerald-50",
      borderTop: "border-t-4 border-t-[#183C36]",
      color: "text-[#183C36]",
      sub: "Live in marketplace",
      tab: "listings" as FarmerTab,
    },
    {
      label: "Pending Requests",
      value: kpi?.pendingRequests ?? 0,
      icon: <Inbox className="h-5 w-5 text-[#E18B48]" />,
      iconBg: "bg-orange-50",
      borderTop: "border-t-4 border-t-[#E18B48]",
      color: "text-[#c97638]",
      sub: "Awaiting your response",
      tab: "requests" as FarmerTab,
    },
    {
      label: "Confirmed Orders",
      value: kpi?.confirmedOrders ?? 0,
      icon: <ClipboardList className="h-5 w-5 text-sky-600" />,
      iconBg: "bg-sky-50",
      borderTop: "border-t-4 border-t-sky-500",
      color: "text-sky-700",
      sub: "Ready for pickup",
      tab: "orders" as FarmerTab,
    },
    {
      label: "Completed Orders",
      value: kpi?.completedOrders ?? 0,
      icon: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
      iconBg: "bg-emerald-50",
      borderTop: "border-t-4 border-t-emerald-500",
      color: "text-emerald-700",
      sub: "Collected harvests",
      tab: "orders" as FarmerTab,
    },
    {
      label: "Total Revenue",
      value: kpi ? `₹${kpi.totalRevenue.toLocaleString("en-IN")}` : "₹0",
      icon: <TrendingUp className="h-5 w-5 text-violet-600" />,
      iconBg: "bg-violet-50",
      borderTop: "border-t-4 border-t-violet-500",
      color: "text-violet-700",
      sub: "Realized farm earnings",
      tab: "analytics" as FarmerTab,
    },
    {
      label: "Low Stock Items",
      value: kpi?.lowStockCount ?? 0,
      icon: <AlertTriangle className="h-5 w-5 text-rose-600" />,
      iconBg: "bg-rose-50",
      borderTop: "border-t-4 border-t-rose-500",
      color: "text-rose-600",
      sub: "Needs restocking",
      tab: "inventory" as FarmerTab,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#183C36] via-[#1f4d45] to-[#265c52] p-6 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E18B48]/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F4B484]">
              <Leaf className="h-3.5 w-3.5" /> Farmer Hub • Live Overview
            </span>
            <h2 className="text-2xl font-bold tracking-tight">
              Welcome back, {session?.user?.name || "Farmer"}!
            </h2>
            <p className="text-sm text-white/80">
              Track your live produce listings, buyer requests, farm-gate pickups, and earnings at a glance.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate("listings")}
              className="inline-flex items-center gap-2 rounded-xl bg-[#E18B48] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#cf7b3b]"
            >
              <Plus className="h-4 w-4" />
              Add New Listing
            </button>
            <button
              onClick={() => onNavigate("inventory")}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <Layers className="h-4 w-4" />
              Live Stock
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
          : KPI_CARDS.map((card) => (
              <button
                key={card.label}
                onClick={() => onNavigate(card.tab)}
                className={`group rounded-xl border border-[#E4E0D7] ${card.borderTop} bg-white p-5 shadow-sm text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-md`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#777F79]">
                    {card.label}
                  </span>
                  <span className={`rounded-xl ${card.iconBg} p-2.5 transition group-hover:scale-105`}>
                    {card.icon}
                  </span>
                </div>
                <div className={`mt-3 text-3xl font-extrabold ${card.color}`}>{card.value}</div>
                <div className="mt-1 text-xs text-[#777F79]">{card.sub}</div>
              </button>
            ))}
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => onNavigate("requests")}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E4E0D7] bg-white px-4 py-2.5 text-sm font-semibold text-[#242B28] shadow-sm transition hover:border-[#E18B48] hover:bg-orange-50/40"
        >
          <Inbox className="h-4 w-4 text-[#E18B48]" />
          View Requests
          {(kpi?.pendingRequests ?? 0) > 0 && (
            <span className="rounded-full bg-[#E18B48] px-2 py-0.5 text-xs text-white">
              {kpi!.pendingRequests}
            </span>
          )}
        </button>
        <button
          onClick={() => onNavigate("orders")}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E4E0D7] bg-white px-4 py-2.5 text-sm font-semibold text-[#242B28] shadow-sm transition hover:border-sky-400 hover:bg-sky-50/40"
        >
          <ClipboardList className="h-4 w-4 text-sky-600" />
          View Orders & Pickup
        </button>
        <button
          onClick={() => onNavigate("analytics")}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E4E0D7] bg-white px-4 py-2.5 text-sm font-semibold text-[#242B28] shadow-sm transition hover:border-violet-400 hover:bg-violet-50/40"
        >
          <TrendingUp className="h-4 w-4 text-violet-600" />
          Sales & Profit Ledger
        </button>
      </div>

      {/* Charts Row 1: Bar + Line */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Bar Chart: Monthly Revenue */}
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#242B28]">Monthly Revenue</h3>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#183C36]">Last 6 Months</span>
          </div>
          <p className="mb-3 text-xs text-[#777F79]">Realized earnings from collected orders</p>
          {loading ? (
            <div className="h-52 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={kpi?.monthlyRevenue ?? []} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D7" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                <Tooltip
                  formatter={(value: number) => [`₹${value.toLocaleString("en-IN")}`, "Revenue"]}
                  contentStyle={{ borderRadius: "0.5rem", border: "1px solid #e2e8f0", fontSize: "12px" }}
                />
                <Bar dataKey="revenue" fill="#183C36" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Line Chart: Monthly Orders Trend */}
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#242B28]">Order Volume Trend</h3>
            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">Last 6 Months</span>
          </div>
          <p className="mb-3 text-xs text-[#777F79]">Total orders placed each month</p>
          {loading ? (
            <div className="h-52 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <LineChart data={kpi?.monthlyRevenue ?? []} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D7" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value: number) => [value, "Orders"]}
                  contentStyle={{ borderRadius: "0.5rem", border: "1px solid #e2e8f0", fontSize: "12px" }}
                />
                <Line
                  type="monotone"
                  dataKey="orders"
                  stroke="#E18B48"
                  strokeWidth={2.5}
                  dot={{ fill: "#E18B48", r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Charts Row 2: Pie + Bar (category) + Recent Orders */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Pie Chart: Order Status Breakdown */}
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#242B28]">Order Status</h3>
            <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700">Breakdown</span>
          </div>
          <p className="mb-3 text-xs text-[#777F79]">All-time order distribution</p>
          {loading ? (
            <div className="h-52 animate-pulse rounded-lg bg-slate-100" />
          ) : !kpi?.orderStatusBreakdown?.length ? (
            <div className="flex h-52 items-center justify-center rounded-lg border border-dashed border-[#E4E0D7] bg-[#F9F7F4] text-xs text-[#777F79]">
              No orders yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  data={kpi.orderStatusBreakdown}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="45%"
                  outerRadius={72}
                  innerRadius={36}
                  paddingAngle={3}
                  label={({ name, percent }) =>
                    percent > 0.08 ? `${(percent * 100).toFixed(0)}%` : ""
                  }
                  labelLine={false}
                >
                  {kpi.orderStatusBreakdown.map((_, i) => {
                    const COLORS = ["#183C36", "#3D956C", "#E18B48", "#F4B484", "#64748b", "#D65B50", "#a78bfa"];
                    return <Cell key={i} fill={COLORS[i % COLORS.length]} />;
                  })}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [value, name]}
                  contentStyle={{ borderRadius: "0.5rem", border: "1px solid #e2e8f0", fontSize: "12px" }}
                />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => <span style={{ fontSize: 11, color: "#64748b" }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Bar Chart: Revenue by Category */}
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#242B28]">Revenue by Category</h3>
            <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-semibold text-[#E18B48]">Top 6</span>
          </div>
          <p className="mb-3 text-xs text-[#777F79]">Earnings split by produce category</p>
          {loading ? (
            <div className="h-52 animate-pulse rounded-lg bg-slate-100" />
          ) : !kpi?.categoryRevenue?.length ? (
            <div className="flex h-52 items-center justify-center rounded-lg border border-dashed border-[#E4E0D7] bg-[#F9F7F4] text-xs text-[#777F79]">
              No sales data yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={kpi.categoryRevenue} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E0D7" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                <YAxis type="category" dataKey="category" tick={{ fontSize: 10, fill: "#64748b" }} axisLine={false} tickLine={false} width={72} />
                <Tooltip
                  formatter={(value: number) => [`₹${value.toLocaleString("en-IN")}`, "Revenue"]}
                  contentStyle={{ borderRadius: "0.5rem", border: "1px solid #e2e8f0", fontSize: "12px" }}
                />
                <Bar dataKey="revenue" fill="#E18B48" radius={[0, 6, 6, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Recent Orders Table */}
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#242B28]">Recent Orders</h3>
            <button
              onClick={() => onNavigate("orders")}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#183C36] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="animate-pulse h-10 rounded bg-slate-100" />
              ))}
            </div>
          ) : !kpi?.recentOrders?.length ? (
            <p className="py-8 text-center text-sm text-[#777F79]">No orders yet.</p>
          ) : (
            <div className="space-y-2.5">
              {kpi.recentOrders.map((o) => (
                <div key={o._id} className="rounded-lg border border-[#E4E0D7] bg-[#F9F7F4] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[#777F79]">{o.orderNumber}</div>
                      <div className="truncate text-sm font-bold text-[#242B28]">{o.listingTitle}</div>
                      <div className="text-xs text-[#777F79]">{o.buyerName}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-bold text-[#183C36]">₹{o.totalAmount.toLocaleString("en-IN")}</div>
                      <StatusBadge status={o.status} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Low Stock Alerts */}
      {!loading && (kpi?.lowStockListings?.length ?? 0) > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <h3 className="text-sm font-bold text-red-800">
              Low Stock Alerts ({kpi!.lowStockCount} item{kpi!.lowStockCount !== 1 ? "s" : ""})
            </h3>
          </div>
          <div className="space-y-2">
            {kpi!.lowStockListings.map((item) => {
              const pct = item.initialQuantity > 0
                ? Math.round((item.availableQuantity / item.initialQuantity) * 100)
                : 0;
              return (
                <div
                  key={item._id}
                  className="flex items-center justify-between rounded-lg bg-white px-4 py-2.5 shadow-sm"
                >
                  <span className="text-sm font-medium text-[#242B28]">{item.title}</span>
                  <span className="text-xs text-red-700 font-semibold">
                    {item.availableQuantity}/{item.initialQuantity} {item.sellingUnit} ({pct}% left)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================== LISTINGS TAB ==
function ListingsTab() {
  const { data: session } = useSession();
  const [categories, setCategories] = useState<Category[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [feedback, setFeedback] = useState("");

  const [newListing, setNewListing] = useState({
    categoryId: "",
    title: "",
    cropVariety: "",
    sellingUnit: "kg",
    initialQuantity: 50,
    askingPrice: 40,
    harvestDate: new Date().toISOString().slice(0, 10),
    district: "",
    town: "",
    instructions: "",
  });

  const loadAll = useCallback(async () => {
    if (!session?.user?.id) return;
    const [catRes, listRes] = await Promise.all([
      fetch("/api/categories").then((r) => r.json()),
      fetch(`/api/listings?farmerId=${session.user.id}&includeInactive=true`).then((r) => r.json()),
    ]);
    if (catRes.ok) {
      setCategories(catRes.data);
      if (catRes.data[0] && !newListing.categoryId) {
        setNewListing((prev) => ({ ...prev, categoryId: catRes.data[0]._id }));
      }
    }
    if (listRes.ok) setListings(listRes.data.items);
  }, [session?.user?.id, newListing.categoryId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCreateListing(e: FormEvent) {
    e.preventDefault();
    setFeedback("");
    const res = await fetch("/api/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: newListing.categoryId,
        title: newListing.title,
        cropVariety: newListing.cropVariety,
        sellingUnit: newListing.sellingUnit,
        initialQuantity: Number(newListing.initialQuantity),
        askingPrice: Number(newListing.askingPrice),
        harvestDate: newListing.harvestDate,
        pickupLocation: {
          district: newListing.district,
          town: newListing.town,
          instructions: newListing.instructions,
        },
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback(json.error || "Failed to create listing");
      return;
    }
    setFeedback("Produce listing published!");
    setNewListing((prev) => ({ ...prev, title: "", cropVariety: "" }));
    loadAll();
  }

  async function togglePause(item: Listing) {
    const nextStatus = item.status === "paused" ? "active" : "paused";
    await fetch(`/api/listings/${item._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    loadAll();
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form
        onSubmit={handleCreateListing}
        className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm"
      >
        <h2 className="text-lg font-bold text-[#242B28]">Publish Produce</h2>
        {feedback && (
          <div
            className={`rounded-lg border p-2.5 text-xs ${
              feedback.startsWith("Produce")
                ? "border-[#E4E0D7] bg-[#F4F0E7] text-[#183C36]"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {feedback}
          </div>
        )}
        <select
          required
          value={newListing.categoryId}
          onChange={(e) => setNewListing({ ...newListing, categoryId: e.target.value })}
          className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        >
          <option value="">Select category</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <input
          type="text"
          required
          placeholder="Produce Title"
          value={newListing.title}
          onChange={(e) => setNewListing({ ...newListing, title: e.target.value })}
          className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        <input
          type="text"
          required
          placeholder="Crop Variety"
          value={newListing.cropVariety}
          onChange={(e) => setNewListing({ ...newListing, cropVariety: e.target.value })}
          className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={1}
            required
            placeholder="Quantity"
            value={newListing.initialQuantity}
            onChange={(e) =>
              setNewListing({ ...newListing, initialQuantity: Number(e.target.value) })
            }
            className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <select
            value={newListing.sellingUnit}
            onChange={(e) => setNewListing({ ...newListing, sellingUnit: e.target.value })}
            className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          >
            {["kg", "quintal", "crate", "bunch", "dozen", "litre"].map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={1}
            step="0.01"
            required
            placeholder="Price ₹"
            value={newListing.askingPrice}
            onChange={(e) =>
              setNewListing({ ...newListing, askingPrice: Number(e.target.value) })
            }
            className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <input
            type="date"
            required
            value={newListing.harvestDate}
            onChange={(e) => setNewListing({ ...newListing, harvestDate: e.target.value })}
            className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            required
            placeholder="District"
            value={newListing.district}
            onChange={(e) => setNewListing({ ...newListing, district: e.target.value })}
            className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
          <input
            type="text"
            required
            placeholder="Town"
            value={newListing.town}
            onChange={(e) => setNewListing({ ...newListing, town: e.target.value })}
            className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
          />
        </div>
        <input
          type="text"
          placeholder="Pickup Instructions"
          value={newListing.instructions}
          onChange={(e) => setNewListing({ ...newListing, instructions: e.target.value })}
          className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
        <button
          type="submit"
          className="w-full rounded-lg bg-[#183C36] py-2 text-sm font-semibold text-white hover:bg-[#183C36]"
        >
          Publish Listing
        </button>
      </form>

      <div className="space-y-3 lg:col-span-2">
        {listings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white py-12 text-center text-sm text-[#777F79]">
            No produce listings yet. Publish your first harvest on the left.
          </div>
        ) : (
          listings.map((item) => (
            <div
              key={item._id}
              className="flex items-center justify-between rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm"
            >
              <div>
                <div className="font-bold text-[#242B28]">{item.title}</div>
                <div className="text-xs text-[#777F79]">
                  Stock: {item.availableQuantity}/{item.initialQuantity} {item.sellingUnit} • ₹
                  {item.askingPrice}/{item.sellingUnit}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#F4F0E7] px-2.5 py-1 text-xs font-semibold capitalize">
                  {item.status.replace(/_/g, " ")}
                </span>
                {(item.status === "active" || item.status === "paused") && (
                  <button
                    onClick={() => togglePause(item)}
                    className="rounded-lg border border-[#E4E0D7] px-3 py-1 text-xs font-medium hover:bg-[#F4F0E7]"
                  >
                    {item.status === "paused" ? "Resume" : "Pause"}
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

interface BulkRequestForFarmer {
  _id: string;
  productDescription?: string;
  title?: string;
  requiredQuantity: number;
  requiredUnit?: string;
  targetPricePerUnit?: number;
  district?: string;
  status: string;
  buyerId?: { name: string };
  categoryId?: { name: string };
}

interface FarmerQuoteItem {
  _id: string;
  bulkRequestId: string;
  unitPrice: number;
  quotedQuantity: number;
  status: string;
}

// =========================================================== REQUESTS TAB ==
function RequestsTab() {
  const [requests, setRequests] = useState<IncomingRequest[]>([]);
  const [bulkRequests, setBulkRequests] = useState<BulkRequestForFarmer[]>([]);
  const [myQuotes, setMyQuotes] = useState<FarmerQuoteItem[]>([]);
  const [quotePrices, setQuotePrices] = useState<Record<string, number>>({});
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "accepted" | "rejected">("all");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, bulkRes] = await Promise.all([
        fetch("/api/requests").then((r) => r.json()),
        fetch("/api/buyer/bulk-requests").then((r) => r.json()),
      ]);
      if (reqRes.ok) setRequests(reqRes.data ?? []);
      if (bulkRes.ok) {
        setBulkRequests(bulkRes.data?.bulkRequests ?? []);
        setMyQuotes(bulkRes.data?.quotes ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  async function submitBulkQuote(b: BulkRequestForFarmer) {
    setFeedback(null);
    const price = quotePrices[b._id] ?? b.targetPricePerUnit ?? 10;
    const res = await fetch("/api/buyer/bulk-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bulkRequestId: b._id,
        offeredPricePerUnit: price,
        offeredQuantity: b.requiredQuantity,
        notes: `Farm-gate quote for ${b.productDescription || b.title}`,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      setFeedback({ type: "error", msg: json.error || "Could not submit quotation" });
      return;
    }
    setFeedback({ type: "success", msg: "Bulk quotation sent to buyer!" });
    loadRequests();
  }

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function acceptRequest(id: string) {
    setFeedback(null);
    const res = await fetch(`/api/requests/${id}/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: "error", msg: json.error || "Could not accept request" });
      return;
    }
    setFeedback({ type: "success", msg: "Request accepted, stock reserved, and order created!" });
    loadRequests();
  }

  async function rejectRequest(id: string) {
    setFeedback(null);
    const res = await fetch(`/api/requests/${id}/reject`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rejectionReason: "Stock reserved for earlier orders" }),
    });
    if (!res.ok) {
      setFeedback({ type: "error", msg: "Could not reject request" });
      return;
    }
    setFeedback({ type: "success", msg: "Request declined." });
    loadRequests();
  }

  const filtered =
    statusFilter === "all" ? requests : requests.filter((r) => r.status === statusFilter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#242B28]">Buyer Purchase Requests</h2>
          <p className="text-xs text-[#777F79]">
            Review incoming buyer requests and accept them to reserve stock and generate orders.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "pending", "accepted", "rejected"] as const).map((f) => {
            const count = f === "all" ? requests.length : requests.filter((r) => r.status === f).length;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                  statusFilter === f
                    ? "bg-[#183C36] text-white"
                    : "border border-[#E4E0D7] bg-white text-[#777F79] hover:text-[#242B28]"
                }`}
              >
                {f} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-lg border p-3 text-sm ${
            feedback.type === "success"
              ? "border-[#E4E0D7] bg-[#F4F0E7] text-[#183C36]"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E4E0D7] bg-white py-12 text-center text-sm text-[#777F79]">
          Loading buyer requests...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white py-12 text-center text-sm text-[#777F79]">
          {statusFilter === "all"
            ? "No buyer requests received yet. Requests appear here when buyers request your active listings."
            : `No ${statusFilter} requests found.`}
        </div>
      ) : (
        filtered.map((r) => (
          <div
            key={r._id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm"
          >
            <div className="space-y-1">
              <div className="font-bold text-[#242B28]">
                {r.listingId?.title} — {r.requestedQuantity} {r.listingId?.sellingUnit}
              </div>
              <div className="text-xs text-[#777F79]">
                Buyer: <strong>{r.buyerId?.name || "Buyer"}</strong>
                {r.buyerId?.phone ? ` (${r.buyerId.phone})` : ""} • Quoted Total: ₹{r.quotedTotal}
                {r.preferredPickupWindow ? ` • Preferred: ${r.preferredPickupWindow}` : ""}
              </div>
              {r.buyerNotes && (
                <div className="text-xs text-[#777F79] italic">&ldquo;{r.buyerNotes}&rdquo;</div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={r.status} />
              {r.status === "pending" && (
                <>
                  <button
                    onClick={() => acceptRequest(r._id)}
                    className="rounded-lg bg-[#183C36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#132f2a]"
                  >
                    Accept & Reserve
                  </button>
                  <button
                    onClick={() => rejectRequest(r._id)}
                    className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    Reject
                  </button>
                </>
              )}
            </div>
          </div>
        ))
      )}

      {/* Open Buyer Bulk Requests */}
      <div className="mt-6 space-y-3 border-t border-[#E4E0D7] pt-6">
        <div>
          <h3 className="text-base font-bold text-[#242B28]">
            Open Buyer Bulk Requests ({bulkRequests.length})
          </h3>
          <p className="text-xs text-[#777F79]">
            Wholesale &amp; bulk tenders posted by buyers. Submit your quotation price per unit.
          </p>
        </div>

        {bulkRequests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white py-8 text-center text-xs text-[#777F79]">
            No open bulk purchase requests right now.
          </div>
        ) : (
          bulkRequests.map((b) => {
            const unit = b.requiredUnit || "kg";
            const existingQuote = myQuotes.find(
              (q) => q.bulkRequestId === b._id || String(q.bulkRequestId) === b._id
            );
            return (
              <div
                key={b._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm"
              >
                <div className="space-y-1">
                  <div className="font-bold text-[#242B28]">
                    {b.productDescription || b.title} — {b.requiredQuantity} {unit}
                  </div>
                  <div className="text-xs text-[#777F79]">
                    Buyer: <strong>{b.buyerId?.name || "Buyer"}</strong>
                    {b.categoryId?.name ? ` • ${b.categoryId.name}` : ""}
                    {b.district ? ` • ${b.district}` : ""} • Target: ₹{b.targetPricePerUnit ?? 0}/{unit}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#F4F0E7] px-2.5 py-1 text-xs font-semibold capitalize text-[#183C36]">
                    {b.status.replace(/_/g, " ")}
                  </span>
                  {existingQuote ? (
                    <span className="rounded-lg border border-[#3D956C]/30 bg-[#3D956C]/10 px-3 py-1.5 text-xs font-semibold text-[#183C36]">
                      Quoted ₹{existingQuote.unitPrice}/{unit} ({existingQuote.status})
                    </span>
                  ) : (
                    <>
                      <input
                        type="number"
                        min={1}
                        value={quotePrices[b._id] ?? b.targetPricePerUnit ?? 10}
                        onChange={(e) =>
                          setQuotePrices((prev) => ({
                            ...prev,
                            [b._id]: Number(e.target.value),
                          }))
                        }
                        className="w-20 rounded-lg border border-[#E4E0D7] px-2 py-1.5 text-xs"
                        aria-label="Quote price per unit"
                      />
                      <button
                        type="button"
                        onClick={() => submitBulkQuote(b)}
                        className="rounded-lg bg-[#E18B48] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#c97b3e]"
                      >
                        Send Quote
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ============================================================ ORDERS TAB ===
function OrdersTab() {
  const [orders, setOrders] = useState<FarmerOrder[]>([]);
  const [feedback, setFeedback] = useState("");

  const loadOrders = useCallback(async () => {
    const res = await fetch("/api/orders").then((r) => r.json());
    if (res.ok) setOrders(res.data);
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function updateOrderStatus(id: string, status: string) {
    await fetch(`/api/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    loadOrders();
  }

  async function updatePickupSlot(id: string, scheduledSlot: string, instructions: string) {
    setFeedback("");
    const res = await fetch(`/api/orders/${id}/pickup`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduledSlot, instructions }),
    });
    if (res.ok) {
      setFeedback("Pickup slot & instructions updated.");
      loadOrders();
    }
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <div className="rounded-lg border border-[#E4E0D7] bg-[#F4F0E7] p-3 text-sm text-[#183C36]">
          {feedback}
        </div>
      )}
      {orders.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white py-12 text-center text-sm text-[#777F79]">
          No confirmed orders yet.
        </div>
      ) : (
        orders.map((o) => (
          <div key={o._id} className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#183C36]">{o.orderNumber}</div>
                <div className="text-lg font-bold text-[#242B28]">
                  {o.listingId?.title} — {o.quantity} {o.sellingUnit} (₹{o.totalAmount})
                </div>
                <div className="text-xs text-[#777F79]">
                  Buyer: {o.buyerId?.name} ({o.buyerId?.phone || "No phone"})
                </div>
              </div>
              <StatusBadge status={o.status} />
            </div>

            <div className="mt-3 rounded-lg bg-[#F4F0E7] p-3 text-xs text-[#777F79]">
              <strong>Pickup:</strong> {o.pickupDetails.location} •{" "}
              <strong>Slot:</strong> {o.pickupDetails.scheduledSlot}
              {o.pickupDetails.instructions && (
                <div className="mt-1 text-[#777F79]">{o.pickupDetails.instructions}</div>
              )}
            </div>

            {(o.status === "confirmed" || o.status === "ready") && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  updatePickupSlot(
                    o._id,
                    String(fd.get("slot") || ""),
                    String(fd.get("instructions") || "")
                  );
                }}
                className="mt-3 flex flex-wrap gap-2"
              >
                <input
                  name="slot"
                  defaultValue={o.pickupDetails.scheduledSlot}
                  placeholder="Pickup slot"
                  required
                  className="rounded-lg border border-[#E4E0D7] px-2.5 py-1 text-xs focus:border-emerald-500 focus:outline-none"
                />
                <input
                  name="instructions"
                  defaultValue={o.pickupDetails.instructions || ""}
                  placeholder="Collection instructions"
                  className="flex-1 rounded-lg border border-[#E4E0D7] px-2.5 py-1 text-xs focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg border border-[#183C36] px-3 py-1 text-xs font-semibold text-[#183C36] hover:bg-[#F4F0E7]"
                >
                  Save Pickup Slot
                </button>
              </form>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {o.status === "confirmed" && (
                <button
                  onClick={() => updateOrderStatus(o._id, "ready")}
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                >
                  Mark Ready for Pickup
                </button>
              )}
              {o.status === "ready" && (
                <button
                  onClick={() => updateOrderStatus(o._id, "collected")}
                  className="rounded-lg bg-[#183C36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#183C36]"
                >
                  Mark Collected
                </button>
              )}
              {(o.status === "confirmed" || o.status === "ready") && (
                <button
                  onClick={() => updateOrderStatus(o._id, "cancelled")}
                  className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                >
                  Cancel & Restore Stock
                </button>
              )}
            </div>

            <StatusTimeline history={o.statusHistory} />
          </div>
        ))
      )}
    </div>
  );
}

// ============================================================ WRAPPERS =====
function FarmerInventoryWrapper() {
  const { data: session } = useSession();
  const [listings, setListings] = useState<{ _id: string; title: string }[]>([]);
  useEffect(() => {
    if (!session?.user?.id) return;
    fetch(`/api/listings?farmerId=${session.user.id}&includeInactive=true`)
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) setListings(j.data.items);
      });
  }, [session?.user?.id]);
  return <FarmerInventoryTab listings={listings} />;
}

function FarmerPickupWrapper() {
  const [orders, setOrders] = useState<{ _id: string; orderNumber: string; status: string }[]>([]);
  useEffect(() => {
    fetch("/api/orders")
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) setOrders(j.data);
      });
  }, []);
  return <FarmerPickupSlotsTab orders={orders} />;
}

// ============================================================ INNER PAGE ===
function FarmerDashboardInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const rawTab = searchParams.get("tab") as FarmerTab | null;
  const validTabs: FarmerTab[] = [
    "dashboard",
    "farm",
    "listings",
    "inventory",
    "requests",
    "orders",
    "analytics",
    "messages",
  ];
  const tab: FarmerTab = rawTab && validTabs.includes(rawTab) ? rawTab : "dashboard";

  function navigate(t: FarmerTab) {
    router.push(`/dashboard/farmer?tab=${t}`);
  }

  return (
    <div className="space-y-6">
      {/* Tab Panels */}
      {tab === "dashboard" && <DashboardOverview onNavigate={navigate} />}
      {tab === "farm" && <FarmProfileTab />}
      {tab === "listings" && <ListingsTab />}
      {tab === "inventory" && <FarmerInventoryWrapper />}
      {tab === "requests" && <RequestsTab />}
      {tab === "orders" && (
        <div className="space-y-8">
          <OrdersTab />
          <FarmerPickupWrapper />
        </div>
      )}
      {tab === "analytics" && (
        <div className="space-y-8">
          <FarmerFinanceTab />
          <AnalyticsPanel showStockExport />
        </div>
      )}
      {tab === "messages" && <CommunicationSupportTab />}
    </div>
  );
}

// ============================================================ DEFAULT EXP ==
export default function FarmerDashboard() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#E4E0D7] bg-[#F4F0E7] p-1.5">
            {TABS.map(({ key }) => (
              <div key={key} className="h-9 w-20 animate-pulse rounded-lg bg-slate-200" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      }
    >
      <FarmerDashboardInner />
    </Suspense>
  );
}
