"use client";

import { useEffect, useState, useCallback, FormEvent, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Flag,
  Users,
  Package,
  ClipboardList,
  CheckCircle2,
  Search,
  EyeOff,
  RotateCcw,
  AlertTriangle,
  ShieldCheck,
  IndianRupee,
  AlertCircle,
  Tag,
  ArrowRight,
} from "lucide-react";
import { AnalyticsPanel } from "@/components/reports/AnalyticsPanel";
import { StatusTimeline, HistoryEntry } from "@/components/orders/StatusTimeline";
import {
  AdminVerificationsTab,
  AdminFinanceTab,
  AdminDisputesTab,
  AdminSettingsAuditTab,
} from "@/components/admin/AdminAdvancedModules";

interface FlagItem {
  _id: string;
  reason: string;
  details?: string;
  resolutionStatus: string;
  listingId?: { _id: string; title: string; status: string };
  reportedBy?: { name: string; email: string };
}

interface UserItem {
  _id: string;
  name: string;
  email: string;
  role: string;
  farmName?: string;
  accountStatus: string;
}

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  isActive: boolean;
}

interface AdminListingItem {
  _id: string;
  title: string;
  cropVariety: string;
  sellingUnit: string;
  availableQuantity: number;
  initialQuantity: number;
  askingPrice: number;
  status: string;
  pickupLocation: { district: string; town: string };
  categoryId?: { name: string };
  farmerId?: { name: string; farmName?: string; email: string };
}

interface AdminOrderItem {
  _id: string;
  orderNumber: string;
  quantity: number;
  sellingUnit: string;
  totalAmount: number;
  status: string;
  pickupDetails: { location: string; scheduledSlot: string };
  listingId?: { title: string };
  buyerId?: { name: string; email: string };
  farmerId?: { name: string; farmName?: string };
  statusHistory: HistoryEntry[];
}

interface VerificationOverviewItem {
  _id: string;
  status: string;
  farmerId?: { name: string; email: string };
  farmId?: { farmName?: string; district?: string };
}

interface DisputeOverviewItem {
  _id: string;
  disputeNumber: string;
  disputeType?: string;
  status: string;
  orderId?: { orderNumber: string };
}

interface TicketOverviewItem {
  _id: string;
  ticketNumber: string;
  subject: string;
  status: string;
}

interface FinanceOverviewSummary {
  grossMarketplaceSales: number;
  verifiedTotal: number;
  pendingPaymentsCount: number;
}

type AdminTab =
  | "overview"
  | "users"
  | "verification"
  | "listings"
  | "orders"
  | "financial"
  | "disputes"
  | "analytics"
  | "settings"
  | "flags"
  | "categories"
  | "reports";

function AdminDashboardInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session } = useSession();
  const tabParam = (searchParams.get("tab") as AdminTab) || "overview";

  const [flags, setFlags] = useState<FlagItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [listings, setListings] = useState<AdminListingItem[]>([]);
  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [verifications, setVerifications] = useState<VerificationOverviewItem[]>([]);
  const [disputes, setDisputes] = useState<DisputeOverviewItem[]>([]);
  const [tickets, setTickets] = useState<TicketOverviewItem[]>([]);
  const [financeSummary, setFinanceSummary] = useState<FinanceOverviewSummary | null>(null);
  const [newCategory, setNewCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [listingSearch, setListingSearch] = useState("");
  const [listingStatusFilter, setListingStatusFilter] = useState("all");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [fRes, uRes, cRes, lRes, oRes, vRes, dRes, finRes] = await Promise.all([
        fetch("/api/admin/flags").then((r) => r.json()),
        fetch("/api/admin/users").then((r) => r.json()),
        fetch("/api/categories?all=true").then((r) => r.json()),
        fetch("/api/admin/listings").then((r) => r.json()),
        fetch("/api/orders").then((r) => r.json()),
        fetch("/api/admin/verifications").then((r) => r.json()),
        fetch("/api/admin/disputes").then((r) => r.json()),
        fetch("/api/admin/finance").then((r) => r.json()),
      ]);
      if (fRes.ok) setFlags(fRes.data);
      if (uRes.ok) setUsers(uRes.data);
      if (cRes.ok) setCategories(cRes.data);
      if (lRes.ok) setListings(lRes.data);
      if (oRes.ok) setOrders(oRes.data);
      if (vRes.ok) setVerifications(vRes.data);
      if (dRes.ok) {
        setDisputes(dRes.data.disputes ?? []);
        setTickets(dRes.data.tickets ?? []);
      }
      if (finRes.ok) setFinanceSummary(finRes.data.summary);

      const failed = [fRes, uRes, cRes, lRes, oRes, vRes, dRes, finRes].find((res) => !res?.ok);
      if (failed) {
        setLoadError(
          failed.error ||
            "Failed to load administrator data. Please check your database connection."
        );
      }
    } catch {
      setLoadError(
        "Unable to reach the server or database. Please verify MongoDB is connected and retry."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  async function resolveFlag(
    flagId: string,
    resolutionStatus: "dismissed" | "listing_hidden" | "account_flagged"
  ) {
    await fetch("/api/admin/flags", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flagId, resolutionStatus }),
    });
    loadAdmin();
  }

  async function updateUserStatus(userId: string, accountStatus: string) {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, accountStatus }),
    });
    loadAdmin();
  }

  async function updateListingStatus(listingId: string, status: "active" | "flagged_hidden") {
    await fetch("/api/admin/listings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId, status }),
    });
    loadAdmin();
  }

  async function cancelOrderAsAdmin(orderId: string) {
    await fetch(`/api/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "cancelled", note: "Cancelled by administrator" }),
    });
    loadAdmin();
  }

  async function addCategory(e: FormEvent) {
    e.preventDefault();
    if (!newCategory.trim()) return;
    await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCategory }),
    });
    setNewCategory("");
    loadAdmin();
  }

  async function toggleCategory(c: CategoryItem) {
    await fetch("/api/categories", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: c._id, isActive: !c.isActive }),
    });
    loadAdmin();
  }

  const openFlagsCount = flags.filter((f) => f.resolutionStatus === "open").length;
  const activeListingsCount = listings.filter((l) => l.status === "active").length;
  const collectedValue = orders
    .filter((o) => o.status === "collected" || o.status === "completed")
    .reduce((sum, o) => sum + o.totalAmount, 0);

  const filteredUsers = users.filter((u) => {
    const matchesRole = userRoleFilter === "all" || u.role === userRoleFilter;
    const matchesQuery =
      !userSearch ||
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase());
    return matchesRole && matchesQuery;
  });

  const filteredListings = listings.filter((l) => {
    const matchesStatus = listingStatusFilter === "all" || l.status === listingStatusFilter;
    const matchesQuery =
      !listingSearch ||
      l.title.toLowerCase().includes(listingSearch.toLowerCase()) ||
      l.cropVariety.toLowerCase().includes(listingSearch.toLowerCase()) ||
      l.pickupLocation.district.toLowerCase().includes(listingSearch.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  const filteredOrders = orders.filter(
    (o) => orderStatusFilter === "all" || o.status === orderStatusFilter
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-[#777F79]">
            <span>Active Produce Listings</span>
            <Package className="h-4 w-4 text-[#183C36]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#242B28]">{activeListingsCount}</div>
          <div className="mt-1 text-xs text-[#777F79]">{listings.length} total listings</div>
        </div>

        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-[#777F79]">
            <span>Platform Orders</span>
            <ClipboardList className="h-4 w-4 text-[#183C36]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#242B28]">{orders.length}</div>
          <div className="mt-1 text-xs text-[#183C36]">
            ₹{collectedValue.toFixed(0)} fulfilled
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-[#777F79]">
            <span>Registered Accounts</span>
            <Users className="h-4 w-4 text-[#183C36]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#242B28]">{users.length}</div>
          <div className="mt-1 text-xs text-[#777F79]">
            {users.filter((u) => u.role === "farmer").length} farmers •{" "}
            {users.filter((u) => u.role === "buyer").length} buyers
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-[#777F79]">
            <span>Open Moderation Flags</span>
            <Flag className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#242B28]">{openFlagsCount}</div>
          <div className="mt-1 text-xs text-[#777F79]">
            {categories.filter((c) => c.isActive).length} active categories
          </div>
        </div>
      </div>

      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D65B50]/30 bg-[#D65B50]/10 p-4 text-sm text-[#D65B50]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={loadAdmin}
            className="rounded-lg border border-[#D65B50]/40 bg-white px-3 py-1 text-xs font-semibold text-[#D65B50] hover:bg-[#D65B50]/10"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-8 text-center text-sm text-[#777F79]">
          Loading administrator data...
        </div>
      ) : (
        <>
          {tabParam === "overview" && (
            <div className="space-y-6">
              {/* Operations Action Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <button
                  type="button"
                  onClick={() => router.push("/dashboard/admin?tab=verification")}
                  className="rounded-xl border border-[#E4E0D7] bg-white p-4 text-left shadow-sm transition hover:border-[#183C36]"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-[#777F79]">
                    <span>Farmer Verifications</span>
                    <ShieldCheck className="h-4 w-4 text-[#183C36]" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-[#242B28]">
                    {
                      verifications.filter(
                        (v) =>
                          v.status === "pending" ||
                          v.status === "under_review" ||
                          v.status === "info_requested"
                      ).length
                    }
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[#777F79]">
                    <span>{verifications.length} total requests</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#183C36]" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/dashboard/admin?tab=disputes")}
                  className="rounded-xl border border-[#E4E0D7] bg-white p-4 text-left shadow-sm transition hover:border-[#183C36]"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-[#777F79]">
                    <span>Open Disputes &amp; Tickets</span>
                    <AlertCircle className="h-4 w-4 text-[#D65B50]" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-[#242B28]">
                    {disputes.filter((d) => d.status === "open" || d.status === "under_review").length +
                      tickets.filter((t) => t.status !== "resolved" && t.status !== "closed").length}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[#777F79]">
                    <span>
                      {disputes.length} disputes • {tickets.length} tickets
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#183C36]" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/dashboard/admin?tab=financial")}
                  className="rounded-xl border border-[#E4E0D7] bg-white p-4 text-left shadow-sm transition hover:border-[#183C36]"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-[#777F79]">
                    <span>Verified Payments</span>
                    <IndianRupee className="h-4 w-4 text-[#3D956C]" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-[#183C36]">
                    ₹{(financeSummary?.verifiedTotal ?? 0).toFixed(0)}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[#777F79]">
                    <span>{financeSummary?.pendingPaymentsCount ?? 0} pending review</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#183C36]" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => router.push("/dashboard/admin?tab=users")}
                  className="rounded-xl border border-[#E4E0D7] bg-white p-4 text-left shadow-sm transition hover:border-[#183C36]"
                >
                  <div className="flex items-center justify-between text-xs font-medium text-[#777F79]">
                    <span>Active Accounts</span>
                    <Users className="h-4 w-4 text-[#E18B48]" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-[#242B28]">
                    {users.filter((u) => u.accountStatus === "active").length}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-[#777F79]">
                    <span>
                      {users.filter((u) => u.accountStatus !== "active").length} pending/suspended
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#183C36]" />
                  </div>
                </button>
              </div>

              {/* Recent Listings & Orders */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#242B28]">Recent Produce Listings</h2>
                    <button
                      onClick={() => router.push("/dashboard/admin?tab=listings")}
                      className="text-xs font-semibold text-[#183C36] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {listings.slice(0, 5).map((l) => (
                      <div
                        key={l._id}
                        className="flex items-center justify-between rounded-lg border border-[#E4E0D7] bg-[#F4F0E7] p-3 text-sm"
                      >
                        <div>
                          <div className="font-semibold text-[#242B28]">{l.title}</div>
                          <div className="text-xs text-[#777F79]">
                            {l.farmerId?.farmName || l.farmerId?.name} • {l.availableQuantity}{" "}
                            {l.sellingUnit} @ ₹{l.askingPrice}
                          </div>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold capitalize text-[#777F79]">
                          {l.status.replace(/_/g, " ")}
                        </span>
                      </div>
                    ))}
                    {listings.length === 0 && (
                      <p className="text-xs text-[#777F79]">No produce listings published yet.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#242B28]">Recent Platform Orders</h2>
                    <button
                      onClick={() => router.push("/dashboard/admin?tab=orders")}
                      className="text-xs font-semibold text-[#183C36] hover:underline"
                    >
                      View all
                    </button>
                  </div>
                  <div className="mt-4 space-y-3">
                    {orders.slice(0, 5).map((o) => (
                      <div
                        key={o._id}
                        className="flex items-center justify-between rounded-lg border border-[#E4E0D7] bg-[#F4F0E7] p-3 text-sm"
                      >
                        <div>
                          <div className="font-semibold text-[#242B28]">
                            {o.orderNumber} — {o.listingId?.title}
                          </div>
                          <div className="text-xs text-[#777F79]">
                            {o.buyerId?.name} • {o.quantity} {o.sellingUnit} (₹{o.totalAmount})
                          </div>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold capitalize text-[#777F79]">
                          {o.status}
                        </span>
                      </div>
                    ))}
                    {orders.length === 0 && (
                      <p className="text-xs text-[#777F79]">No orders placed yet.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Verifications & Governance Queue */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#242B28]">Farmer Verification Queue</h2>
                    <button
                      onClick={() => router.push("/dashboard/admin?tab=verification")}
                      className="text-xs font-semibold text-[#183C36] hover:underline"
                    >
                      Manage
                    </button>
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {verifications.slice(0, 4).map((v) => (
                      <div
                        key={v._id}
                        className="flex items-center justify-between rounded-lg border border-[#E4E0D7] bg-[#F4F0E7] p-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[#242B28]">
                            {v.farmerId?.name || "Farmer"} — {v.farmId?.farmName || "Farm"}
                          </div>
                          <div className="text-[#777F79]">
                            {v.farmerId?.email} {v.farmId?.district ? `• ${v.farmId.district}` : ""}
                          </div>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold capitalize text-[#777F79]">
                          {v.status.replace(/_/g, " ")}
                        </span>
                      </div>
                    ))}
                    {verifications.length === 0 && (
                      <p className="text-xs text-[#777F79]">No verification requests submitted.</p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-[#242B28]">Disputes &amp; Moderation Flags</h2>
                    <div className="flex gap-3">
                      <button
                        onClick={() => router.push("/dashboard/admin?tab=disputes")}
                        className="text-xs font-semibold text-[#183C36] hover:underline"
                      >
                        Disputes
                      </button>
                      <button
                        onClick={() => router.push("/dashboard/admin?tab=flags")}
                        className="text-xs font-semibold text-[#E18B48] hover:underline"
                      >
                        Flags ({openFlagsCount})
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {disputes.slice(0, 2).map((d) => (
                      <div
                        key={d._id}
                        className="flex items-center justify-between rounded-lg border border-[#E4E0D7] bg-[#F4F0E7] p-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[#242B28]">
                            {d.disputeNumber} ({d.orderId?.orderNumber || "Order"})
                          </div>
                          <div className="capitalize text-[#777F79]">
                            {(d.disputeType || "other").replace(/_/g, " ")}
                          </div>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold capitalize text-[#777F79]">
                          {d.status.replace(/_/g, " ")}
                        </span>
                      </div>
                    ))}
                    {flags.slice(0, 2).map((f) => (
                      <div
                        key={f._id}
                        className="flex items-center justify-between rounded-lg border border-[#E4E0D7] bg-[#F4F0E7] p-3 text-xs"
                      >
                        <div>
                          <div className="font-semibold text-[#242B28]">
                            Flag: {f.listingId?.title || "Listing"}
                          </div>
                          <div className="capitalize text-[#777F79]">
                            {f.reason.replace(/_/g, " ")}
                          </div>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold capitalize text-[#777F79]">
                          {f.resolutionStatus.replace(/_/g, " ")}
                        </span>
                      </div>
                    ))}
                    {disputes.length === 0 && flags.length === 0 && (
                      <p className="text-xs text-[#777F79]">No active disputes or flags.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Active Categories Strip */}
              <div className="rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
                    <Tag className="h-4 w-4 text-[#183C36]" />
                    <span>Produce Categories ({categories.length})</span>
                  </div>
                  <button
                    onClick={() => router.push("/dashboard/admin?tab=categories")}
                    className="text-xs font-semibold text-[#183C36] hover:underline"
                  >
                    Manage Categories
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <span
                      key={c._id}
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        c.isActive
                          ? "bg-[#F4F0E7] text-[#183C36]"
                          : "bg-slate-100 text-[#777F79] line-through"
                      }`}
                    >
                      {c.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tabParam === "listings" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#777F79]" />
                  <input
                    type="text"
                    value={listingSearch}
                    onChange={(e) => setListingSearch(e.target.value)}
                    placeholder="Search produce, variety, or district..."
                    className="w-full rounded-lg border border-[#E4E0D7] bg-white py-2 pl-9 pr-3 text-sm"
                  />
                </div>
                <select
                  value={listingStatusFilter}
                  onChange={(e) => setListingStatusFilter(e.target.value)}
                  className="rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="sold_out">Sold Out</option>
                  <option value="flagged_hidden">Flagged Hidden</option>
                  <option value="archived">Archived</option>
                </select>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#E4E0D7] bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#E4E0D7] bg-[#F4F0E7] text-xs font-semibold uppercase text-[#777F79]">
                      <tr>
                        <th className="px-4 py-3">Produce</th>
                        <th className="px-4 py-3">Farmer</th>
                        <th className="px-4 py-3">Stock</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Moderation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredListings.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-10 text-center text-sm text-[#777F79]"
                          >
                            No produce listings match your search or filter.
                          </td>
                        </tr>
                      ) : (
                        filteredListings.map((l) => (
                        <tr key={l._id} className="hover:bg-[#F4F0E7]">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-[#242B28]">{l.title}</div>
                            <div className="text-xs text-[#777F79]">
                              {l.cropVariety} • {l.pickupLocation.district}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#777F79]">
                            {l.farmerId?.farmName || l.farmerId?.name}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#777F79]">
                            {l.availableQuantity}/{l.initialQuantity} {l.sellingUnit}
                          </td>
                          <td className="px-4 py-3 font-medium text-[#242B28]">
                            ₹{l.askingPrice}/{l.sellingUnit}
                          </td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 text-xs font-semibold capitalize">
                              {l.status.replace(/_/g, " ")}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {l.status !== "flagged_hidden" ? (
                              <button
                                onClick={() => updateListingStatus(l._id, "flagged_hidden")}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                              >
                                <EyeOff className="h-3.5 w-3.5" /> Hide
                              </button>
                            ) : (
                              <button
                                onClick={() => updateListingStatus(l._id, "active")}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#E4E0D7] px-2.5 py-1 text-xs font-semibold text-[#183C36] hover:bg-[#F4F0E7]"
                              >
                                <RotateCcw className="h-3.5 w-3.5" /> Restore
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tabParam === "orders" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm"
                >
                  <option value="all">All Order Statuses</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="preparing">Preparing</option>
                  <option value="ready">Ready</option>
                  <option value="collected">Collected</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white py-12 text-center text-sm text-[#777F79]">
                  No orders match this filter.
                </div>
              ) : (
                filteredOrders.map((o) => (
                  <div
                    key={o._id}
                    className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-[#183C36]">{o.orderNumber}</div>
                        <div className="text-base font-bold text-[#242B28]">
                          {o.listingId?.title} — {o.quantity} {o.sellingUnit} (₹{o.totalAmount})
                        </div>
                        <div className="text-xs text-[#777F79]">
                          Farmer: {o.farmerId?.farmName || o.farmerId?.name} • Buyer:{" "}
                          {o.buyerId?.name}
                        </div>
                        <div className="mt-1 text-xs text-[#777F79]">
                          Pickup: {o.pickupDetails.location} ({o.pickupDetails.scheduledSlot})
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[#F4F0E7] px-3 py-1 text-xs font-semibold capitalize">
                          {o.status}
                        </span>
                        {(o.status === "confirmed" ||
                          o.status === "preparing" ||
                          o.status === "ready") && (
                          <button
                            onClick={() => cancelOrderAsAdmin(o._id)}
                            className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                          >
                            Cancel & Restore
                          </button>
                        )}
                      </div>
                    </div>
                    <StatusTimeline history={o.statusHistory} />
                  </div>
                ))
              )}
            </div>
          )}

          {tabParam === "flags" && (
            <div className="space-y-3">
              {flags.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E4E0D7] bg-white py-12 text-center">
                  <CheckCircle2 className="h-10 w-10 text-[#E18B48]" />
                  <h2 className="mt-3 text-base font-semibold text-[#242B28]">
                    All clear! No flagged listings
                  </h2>
                  <p className="mt-1 text-xs text-[#777F79]">
                    Reported produce listings will appear here for moderation.
                  </p>
                </div>
              ) : (
                flags.map((f) => (
                  <div
                    key={f._id}
                    className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-[#242B28]">
                          {f.listingId?.title || "Listing"} —{" "}
                          <span className="text-red-600">{f.reason.replace(/_/g, " ")}</span>
                        </div>
                        <div className="text-xs text-[#777F79]">
                          Reported by: {f.reportedBy?.name} ({f.reportedBy?.email})
                        </div>
                        {f.details && <p className="mt-1 text-xs text-[#777F79]">{f.details}</p>}
                      </div>
                      <span className="rounded-full bg-[#F4F0E7] px-3 py-1 text-xs font-semibold capitalize">
                        {f.resolutionStatus.replace(/_/g, " ")}
                      </span>
                    </div>

                    {f.resolutionStatus === "open" && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          onClick={() => resolveFlag(f._id, "dismissed")}
                          className="rounded-lg border border-[#E4E0D7] px-3 py-1 text-xs font-medium hover:bg-[#F4F0E7]"
                        >
                          Dismiss
                        </button>
                        <button
                          onClick={() => resolveFlag(f._id, "listing_hidden")}
                          className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-700"
                        >
                          Hide Listing
                        </button>
                        <button
                          onClick={() => resolveFlag(f._id, "account_flagged")}
                          className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
                        >
                          Hide & Flag Account
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tabParam === "users" && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#777F79]" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search user by name or email..."
                    className="w-full rounded-lg border border-[#E4E0D7] bg-white py-2 pl-9 pr-3 text-sm"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(e) => setUserRoleFilter(e.target.value)}
                  className="rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm"
                >
                  <option value="all">All Roles</option>
                  <option value="farmer">Farmers</option>
                  <option value="buyer">Buyers</option>
                  <option value="admin">Admins</option>
                </select>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#E4E0D7] bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#E4E0D7] bg-[#F4F0E7] text-xs font-semibold uppercase text-[#777F79]">
                      <tr>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td
                            colSpan={4}
                            className="px-4 py-10 text-center text-sm text-[#777F79]"
                          >
                            {loadError
                              ? "Unable to load users due to a server/database error."
                              : "No users found matching your filter."}
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => {
                          const isCurrentAdmin = session?.user?.id === u._id;
                          return (
                            <tr key={u._id} className="hover:bg-[#F4F0E7]">
                              <td className="px-4 py-3">
                                <div className="font-medium text-[#242B28]">
                                  {u.name}{" "}
                                  {isCurrentAdmin && (
                                    <span className="ml-1 rounded bg-[#183C36]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#183C36]">
                                      You
                                    </span>
                                  )}
                                </div>
                                {u.farmName && (
                                  <div className="text-xs text-[#777F79]">{u.farmName}</div>
                                )}
                              </td>
                              <td className="px-4 py-3 text-[#777F79]">{u.email}</td>
                              <td className="px-4 py-3">
                                <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 text-xs font-semibold capitalize text-[#183C36]">
                                  {u.role}
                                </span>
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  value={u.accountStatus}
                                  disabled={isCurrentAdmin}
                                  onChange={(e) => updateUserStatus(u._id, e.target.value)}
                                  className="rounded-lg border border-[#E4E0D7] bg-white px-2.5 py-1 text-xs disabled:opacity-60"
                                >
                                  <option value="active">Active</option>
                                  <option value="pending_review">Pending Review</option>
                                  <option value="suspended">Suspended</option>
                                </select>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tabParam === "categories" && (
            <div className="space-y-4">
              <form onSubmit={addCategory} className="flex max-w-md gap-2">
                <input
                  type="text"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  placeholder="New produce category..."
                  className="flex-1 rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#183C36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#183C36]"
                >
                  Add
                </button>
              </form>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((c) => (
                  <div
                    key={c._id}
                    className="flex items-center justify-between rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-sm"
                  >
                    <div>
                      <div className="font-semibold text-[#242B28]">{c.name}</div>
                      <div className="text-xs text-[#777F79]">/{c.slug}</div>
                    </div>
                    <button
                      onClick={() => toggleCategory(c)}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                        c.isActive
                          ? "bg-[#F4F0E7] text-[#183C36]"
                          : "bg-[#F4F0E7] text-[#777F79]"
                      }`}
                    >
                      {c.isActive ? "Active" : "Inactive"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(tabParam === "reports" || tabParam === "analytics") && (
            <AnalyticsPanel showStockExport />
          )}
          {tabParam === "verification" && <AdminVerificationsTab />}
          {tabParam === "financial" && <AdminFinanceTab />}
          {tabParam === "disputes" && <AdminDisputesTab />}
          {tabParam === "settings" && <AdminSettingsAuditTab />}
        </>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <Suspense fallback={<div className="text-sm text-[#777F79]">Loading console...</div>}>
      <AdminDashboardInner />
    </Suspense>
  );
}
