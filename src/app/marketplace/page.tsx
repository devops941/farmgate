"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Search,
  MapPin,
  Calendar,
  Package,
  SlidersHorizontal,
  ShoppingCart,
  Heart,
  LayoutGrid,
  List,
  RotateCcw,
  Check,
  Loader2,
} from "lucide-react";

interface Category {
  _id: string;
  name: string;
  slug: string;
}

interface Listing {
  _id: string;
  title: string;
  cropVariety: string;
  sellingUnit: string;
  availableQuantity: number;
  askingPrice: number;
  harvestDate: string;
  pickupLocation: { district: string; town: string };
  categoryId?: { _id: string; name: string };
  farmerId?: { name: string; farmName?: string };
}

function MarketplaceInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { data: session } = useSession();

  const [listings, setListings] = useState<Listing[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Track which items are in wishlist / cart
  const [wishlistedIds, setWishlistedIds] = useState<Set<string>>(new Set());
  const [cartIds, setCartIds] = useState<Set<string>>(new Set());

  // Per-button loading state
  const [wishlistLoading, setWishlistLoading] = useState<string | null>(null);
  const [cartLoading, setCartLoading] = useState<string | null>(null);

  // Toast notification
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [categoryId, setCategoryId] = useState(searchParams.get("categoryId") || "");
  const [district, setDistrict] = useState(searchParams.get("district") || "");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");

  function showToast(msg: string, type: "success" | "error" = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  // Load existing wishlist & cart ids for the buyer
  const loadBuyerState = useCallback(async () => {
    if (!session?.user || session.user.role !== "buyer") return;
    try {
      const [wRes, cRes] = await Promise.all([
        fetch("/api/buyer/wishlist"),
        fetch("/api/buyer/cart"),
      ]);
      const [wJson, cJson] = await Promise.all([wRes.json(), cRes.json()]);
      if (wJson.ok && Array.isArray(wJson.data)) {
        setWishlistedIds(
          new Set(
            wJson.data.map((item: { listingId: { _id: string } | string }) =>
              typeof item.listingId === "string"
                ? item.listingId
                : item.listingId?._id
            )
          )
        );
      }
      if (cJson.ok && Array.isArray(cJson.data)) {
        setCartIds(
          new Set(
            cJson.data.map((item: { listingId: { _id: string } | string }) =>
              typeof item.listingId === "string"
                ? item.listingId
                : item.listingId?._id
            )
          )
        );
      }
    } catch {
      // silent
    }
  }, [session]);

  useEffect(() => {
    loadBuyerState();
  }, [loadBuyerState]);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (categoryId) params.set("categoryId", categoryId);
    if (district) params.set("district", district);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    if (sort) params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", "12");

    const res = await fetch(`/api/listings?${params.toString()}`);
    const json = await res.json();
    if (json.ok) {
      setListings(json.data.items);
      setTotalPages(json.data.pagination?.totalPages || 1);
      setTotalCount(json.data.pagination?.total || 0);
    }
    setLoading(false);
  }, [q, categoryId, district, minPrice, maxPrice, sort, page]);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((j) => { if (j.ok) setCategories(j.data); });
  }, []);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  function resetFilters() {
    setQ("");
    setCategoryId("");
    setDistrict("");
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
    setPage(1);
  }

  async function toggleWishlist(listingId: string) {
    if (!session?.user) { router.push("/login"); return; }
    if (session.user.role !== "buyer") {
      showToast("Only buyers can save to wishlist.", "error"); return;
    }

    setWishlistLoading(listingId);
    const isWishlisted = wishlistedIds.has(listingId);

    try {
      if (isWishlisted) {
        // Remove from wishlist
        const res = await fetch(`/api/buyer/wishlist?listingId=${listingId}`, { method: "DELETE" });
        const json = await res.json();
        if (res.ok && json.ok) {
          setWishlistedIds((prev) => { const s = new Set(prev); s.delete(listingId); return s; });
          showToast("Removed from wishlist.");
        } else {
          showToast(json.error || "Could not remove from wishlist.", "error");
        }
      } else {
        // Add to wishlist
        const res = await fetch("/api/buyer/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listingId }),
        });
        const json = await res.json();
        if (res.ok && json.ok) {
          setWishlistedIds((prev) => new Set(prev).add(listingId));
          showToast("â¤ï¸ Saved to your wishlist!");
        } else {
          showToast(json.error || "Could not add to wishlist.", "error");
        }
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setWishlistLoading(null);
    }
  }

  async function toggleCart(listingId: string) {
    if (!session?.user) { router.push("/login"); return; }
    if (session.user.role !== "buyer") {
      router.push(`/listings/${listingId}`); return;
    }

    const isInCart = cartIds.has(listingId);

    if (isInCart) {
      // Go to cart tab directly
      router.push("/dashboard/buyer?tab=cart");
      return;
    }

    setCartLoading(listingId);
    try {
      const res = await fetch("/api/buyer/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, quantity: 1 }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setCartIds((prev) => new Set(prev).add(listingId));
        showToast("ðŸ›’ Added to your cart!");
      } else {
        showToast(json.error || "Could not add to cart.", "error");
      }
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setCartLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Compact E-Commerce Banner */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#183C36] px-6 py-7 text-white sm:px-8">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E18B48]">
            Direct Farm-to-Buyer Exchange
          </span>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Produce Marketplace
          </h1>
          <p className="mt-1 text-xs text-white/80 sm:text-sm">
            Compare live harvest stock, transparent farm-gate prices, and pickup locations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-right">
            <div className="text-[11px] text-white/70">Active Listings</div>
            <div className="text-lg font-bold text-white">{totalCount}</div>
          </div>
        </div>
      </section>

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg transition-all ${
            toast.type === "success"
              ? "border-[#3D956C]/30 bg-white text-[#183C36]"
              : "border-[#D65B50]/30 bg-white text-[#D65B50]"
          }`}
        >
          {toast.type === "success" ? (
            <Check className="h-4 w-4 text-[#3D956C]" />
          ) : (
            <span className="text-[#D65B50]">âœ•</span>
          )}
          {toast.msg}
          {toast.type === "success" && (
            <Link
              href="/dashboard/buyer?tab=cart"
              className="ml-2 rounded-lg bg-[#183C36] px-2.5 py-1 text-xs text-white hover:bg-[#122e29]"
            >
              View Cart â†’
            </Link>
          )}
        </div>
      )}

      {/* Main Layout: Left Filter Sidebar + Right Product Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Sidebar Filters */}
        <aside className="space-y-5 rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-xs lg:sticky lg:top-24 lg:col-span-3 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
          <div className="flex items-center justify-between border-b border-[#E4E0D7] pb-3">
            <span className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
              <SlidersHorizontal className="h-4 w-4 text-[#E18B48]" /> Filters
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#777F79] hover:text-[#183C36]"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#242B28]">Search</label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#777F79]" />
              <input
                type="text"
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                placeholder="Crop, variety, or town..."
                className="w-full rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/40 py-2 pl-9 pr-3 text-xs text-[#242B28] focus:border-[#183C36] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#242B28]">Category</label>
            <div className="mt-2 space-y-1">
              <button
                type="button"
                onClick={() => { setCategoryId(""); setPage(1); }}
                className={`block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium transition ${
                  categoryId === "" ? "bg-[#183C36] text-white" : "text-[#777F79] hover:bg-[#F4F0E7] hover:text-[#242B28]"
                }`}
              >
                All Categories
              </button>
              {categories.map((c) => (
                <button
                  type="button"
                  key={c._id}
                  onClick={() => { setCategoryId(c._id); setPage(1); }}
                  className={`block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium transition ${
                    categoryId === c._id ? "bg-[#183C36] text-white" : "text-[#777F79] hover:bg-[#F4F0E7] hover:text-[#242B28]"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#242B28]">District</label>
            <input
              type="text"
              value={district}
              onChange={(e) => { setDistrict(e.target.value); setPage(1); }}
              placeholder="e.g. Coimbatore, Erode"
              className="mt-1.5 w-full rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/40 px-3 py-2 text-xs text-[#242B28] focus:border-[#183C36] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#242B28]">Price Range (â‚¹)</label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => { setMinPrice(e.target.value); setPage(1); }}
                placeholder="Min â‚¹"
                className="w-1/2 rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/40 px-2.5 py-2 text-xs text-[#242B28] focus:border-[#183C36] focus:bg-white focus:outline-none"
              />
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => { setMaxPrice(e.target.value); setPage(1); }}
                placeholder="Max â‚¹"
                className="w-1/2 rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/40 px-2.5 py-2 text-xs text-[#242B28] focus:border-[#183C36] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Quick links for buyer */}
          {session?.user?.role === "buyer" && (
            <div className="border-t border-[#E4E0D7] pt-4 space-y-2">
              <Link
                href="/dashboard/buyer?tab=wishlist"
                className="flex items-center justify-between rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs font-semibold text-[#242B28] hover:border-[#D65B50] hover:bg-rose-50 transition"
              >
                <span className="flex items-center gap-2">
                  <Heart className="h-3.5 w-3.5 text-[#D65B50]" />
                  My Wishlist
                </span>
                {wishlistedIds.size > 0 && (
                  <span className="rounded-full bg-[#D65B50] px-2 py-0.5 text-[10px] text-white font-bold">
                    {wishlistedIds.size}
                  </span>
                )}
              </Link>
              <Link
                href="/dashboard/buyer?tab=cart"
                className="flex items-center justify-between rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs font-semibold text-[#242B28] hover:border-[#E18B48] hover:bg-orange-50 transition"
              >
                <span className="flex items-center gap-2">
                  <ShoppingCart className="h-3.5 w-3.5 text-[#E18B48]" />
                  My Cart
                </span>
                {cartIds.size > 0 && (
                  <span className="rounded-full bg-[#E18B48] px-2 py-0.5 text-[10px] text-white font-bold">
                    {cartIds.size}
                  </span>
                )}
              </Link>
            </div>
          )}
        </aside>

        {/* Right Product Area */}
        <div className="space-y-4 lg:col-span-9">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E0D7] bg-white px-4 py-3 shadow-xs">
            <div className="text-xs font-medium text-[#777F79]">
              Showing <strong className="text-[#242B28]">{listings.length}</strong> of{" "}
              <strong className="text-[#242B28]">{totalCount}</strong> produce listings
            </div>
            <div className="flex items-center gap-3">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-lg border border-[#E4E0D7] bg-white px-3 py-1.5 text-xs font-medium text-[#242B28]"
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="harvest_soon">Harvest Date</option>
              </select>
              <div className="flex rounded-lg border border-[#E4E0D7] p-0.5">
                <button
                  type="button"
                  aria-label="Grid view"
                  onClick={() => setViewMode("grid")}
                  className={`rounded-md p-1.5 ${viewMode === "grid" ? "bg-[#183C36] text-white" : "text-[#777F79] hover:text-[#242B28]"}`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  onClick={() => setViewMode("list")}
                  className={`rounded-md p-1.5 ${viewMode === "list" ? "bg-[#183C36] text-white" : "text-[#777F79] hover:text-[#242B28]"}`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-52 animate-pulse rounded-xl border border-[#E4E0D7] bg-white p-5" />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white py-14 text-center">
              <p className="text-sm font-semibold text-[#242B28]">No active produce listings match your filters.</p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-lg bg-[#183C36] px-4 py-2 text-xs font-semibold text-white"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className={viewMode === "grid" ? "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" : "space-y-3"}>
              {listings.map((item) => {
                const daysAgo = Math.max(0, Math.floor((Date.now() - new Date(item.harvestDate).getTime()) / 86400000));
                const isWishlisted = wishlistedIds.has(item._id);
                const isInCart = cartIds.has(item._id);
                const wishlistSpinning = wishlistLoading === item._id;
                const cartSpinning = cartLoading === item._id;

                return (
                  <div
                    key={item._id}
                    className={`flex flex-col justify-between rounded-xl border bg-white p-5 shadow-xs transition hover:shadow-md ${
                      isWishlisted ? "border-rose-200" : "border-[#E4E0D7] hover:border-[#183C36]"
                    } ${viewMode === "list" ? "sm:flex-row sm:items-center" : ""}`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 text-[11px] font-semibold text-[#183C36]">
                          {item.categoryId?.name ?? "Produce"}
                        </span>
                        <span className="text-[11px] font-semibold text-[#3D956C]">
                          {daysAgo === 0 ? "Harvested today" : `${daysAgo}d ago`}
                        </span>
                      </div>

                      <Link
                        href={`/listings/${item._id}`}
                        className="mt-2.5 block text-base font-bold text-[#242B28] hover:text-[#183C36]"
                      >
                        {item.title}
                      </Link>
                      <p className="text-xs text-[#777F79]">
                        Variety: {item.cropVariety} â€¢{" "}
                        {item.farmerId?.farmName || item.farmerId?.name || "Local Farm"}
                      </p>

                      <div className="mt-3.5 space-y-1.5 text-xs text-[#777F79]">
                        <div className="flex items-center gap-1.5">
                          <Package className="h-3.5 w-3.5 text-[#E18B48]" />
                          <span>Available: <strong className="text-[#242B28]">{item.availableQuantity}</strong> {item.sellingUnit}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#E18B48]" />
                          <span>{item.pickupLocation.town}, {item.pickupLocation.district}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#E18B48]" />
                          <span>Harvest: {new Date(item.harvestDate).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className={`mt-4 flex items-center justify-between gap-2 border-t border-[#E4E0D7] pt-3.5 ${
                      viewMode === "list" ? "sm:mt-0 sm:ml-6 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0" : ""
                    }`}>
                      <div>
                        <span className="text-lg font-bold text-[#183C36]">â‚¹{item.askingPrice}</span>
                        <span className="text-xs text-[#777F79]">/{item.sellingUnit}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {/* Wishlist Button â€” toggles filled red when wishlisted */}
                        <button
                          type="button"
                          aria-label={isWishlisted ? "Remove from wishlist" : "Save to wishlist"}
                          onClick={() => toggleWishlist(item._id)}
                          disabled={wishlistSpinning}
                          title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                          className={`relative rounded-lg border p-2 transition disabled:opacity-60 ${
                            isWishlisted
                              ? "border-rose-400 bg-rose-50 text-[#D65B50] hover:bg-rose-100"
                              : "border-[#E4E0D7] text-[#777F79] hover:border-rose-400 hover:bg-rose-50 hover:text-[#D65B50]"
                          }`}
                        >
                          {wishlistSpinning ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Heart
                              className="h-3.5 w-3.5"
                              fill={isWishlisted ? "currentColor" : "none"}
                            />
                          )}
                        </button>

                        {/* Cart Button â€” turns green with checkmark when in cart */}
                        <button
                          type="button"
                          aria-label={isInCart ? "View cart" : "Add to cart"}
                          onClick={() => toggleCart(item._id)}
                          disabled={cartSpinning}
                          title={isInCart ? "Already in cart â€” click to view" : "Add to cart"}
                          className={`rounded-lg p-2 transition disabled:opacity-60 ${
                            isInCart
                              ? "bg-[#3D956C] text-white hover:bg-[#2e7254]"
                              : "bg-[#E18B48] text-white hover:bg-[#cc7735]"
                          }`}
                        >
                          {cartSpinning ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : isInCart ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <ShoppingCart className="h-3.5 w-3.5" />
                          )}
                        </button>

                        <Link
                          href={`/listings/${item._id}`}
                          className="rounded-lg bg-[#183C36] px-3 py-2 text-xs font-semibold text-white hover:bg-[#122e29]"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-[#E4E0D7] bg-white px-4 py-1.5 text-xs font-semibold text-[#242B28] disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-xs font-medium text-[#777F79]">
                Page <strong className="text-[#242B28]">{page}</strong> of{" "}
                <strong className="text-[#242B28]">{totalPages}</strong>
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-[#E4E0D7] bg-white px-4 py-1.5 text-xs font-semibold text-[#242B28] disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={<div className="py-12 text-center text-sm text-[#777F79]">Loading marketplace...</div>}
    >
      <MarketplaceInner />
    </Suspense>
  );
}
