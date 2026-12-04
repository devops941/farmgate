"use client";

import { useEffect, useState, useCallback, FormEvent, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Flag,
  Users,
  Package,
  ClipboardList,
  CheckCircle2,
  Search,
  EyeOff,
  RotateCcw,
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
  const tabParam = (searchParams.get("tab") as AdminTab) || "overview";

  const [flags, setFlags] = useState<FlagItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [listings, setListings] = useState<AdminListingItem[]>([]);
  const [orders, setOrders] = useState<AdminOrderItem[]>([]);
  const [newCategory, setNewCategory] = useState("");
  const [loading, setLoading] = useState(true);

  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("all");
  const [listingSearch, setListingSearch] = useState("");
  const [listingStatusFilter, setListingStatusFilter] = useState("all");
  const [orderStatusFilter, setOrderStatusFilter] = useState("all");

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    const [fRes, uRes, cRes, lRes, oRes] = await Promise.all([
      fetch("/api/admin/flags").then((r) => r.json()),
      fetch("/api/admin/users").then((r) => r.json()),
      fetch("/api/categories?all=true").then((r) => r.json()),
      fetch("/api/admin/listings").then((r) => r.json()),
      fetch("/api/orders").then((r) => r.json()),
    ]);
    if (fRes.ok) setFlags(fRes.data);
    if (uRes.ok) setUsers(uRes.data);
    if (cRes.ok) setCategories(cRes.data);
    if (lRes.ok) setListings(lRes.data);
    if (oRes.ok) setOrders(oRes.data);
    setLoading(false);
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
    .filter((o) => o.status === "collected")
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

      {loading ? (
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-8 text-center text-sm text-[#777F79]">
          Loading administrator data...
        </div>
      ) : (
        <>
          {tabParam === "overview" && (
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
                      {filteredListings.map((l) => (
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
                      ))}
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
                  <option value="ready">Ready</option>
                  <option value="collected">Collected</option>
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
                        {(o.status === "confirmed" || o.status === "ready") && (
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
                      {filteredUsers.map((u) => (
                        <tr key={u._id} className="hover:bg-[#F4F0E7]">
                          <td className="px-4 py-3">
                            <div className="font-medium text-[#242B28]">{u.name}</div>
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
                              onChange={(e) => updateUserStatus(u._id, e.target.value)}
                              className="rounded-lg border border-[#E4E0D7] bg-white px-2.5 py-1 text-xs"
                            >
                              <option value="active">Active</option>
                              <option value="pending_review">Pending Review</option>
                              <option value="suspended">Suspended</option>
                            </select>
                          </td>
                        </tr>
                      ))}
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
