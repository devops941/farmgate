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
  const [feedback, setFeedback] = useState("");

  const [q, setQ] = useState(searchParams.get("q") || "");
  const [categoryId, setCategoryId] = useState(searchParams.get("categoryId") || "");
  const [district, setDistrict] = useState(searchParams.get("district") || "");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");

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
      .then((j) => {
        if (j.ok) setCategories(j.data);
      });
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

  async function quickAddToCart(listingId: string) {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    if (session.user.role !== "buyer") {
      router.push(`/listings/${listingId}`);
      return;
    }
    const res = await fetch("/api/buyer/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId, quantity: 1 }),
    });
    if (res.ok) setFeedback("Added 1 unit to your cart.");
  }

  async function quickWishlist(listingId: string) {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    if (session.user.role !== "buyer") return;
    const res = await fetch("/api/buyer/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId }),
    });
    if (res.ok) setFeedback("Saved to your wishlist.");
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

      {feedback && (
        <div className="flex items-center justify-between rounded-lg border border-[#3D956C]/30 bg-white px-4 py-2.5 text-xs font-medium text-[#183C36]">
          <span>{feedback}</span>
          <button onClick={() => setFeedback("")} className="text-[#777F79] hover:text-[#242B28]">
            Dismiss
          </button>
        </div>
      )}

      {/* Main E-Commerce Layout: Left Filter Sidebar + Right Product Grid */}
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
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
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
                onClick={() => {
                  setCategoryId("");
                  setPage(1);
                }}
                className={`block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium transition ${
                  categoryId === ""
                    ? "bg-[#183C36] text-white"
                    : "text-[#777F79] hover:bg-[#F4F0E7] hover:text-[#242B28]"
                }`}
              >
                All Categories
              </button>
              {categories.map((c) => (
                <button
                  type="button"
                  key={c._id}
                  onClick={() => {
                    setCategoryId(c._id);
                    setPage(1);
                  }}
                  className={`block w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium transition ${
                    categoryId === c._id
                      ? "bg-[#183C36] text-white"
                      : "text-[#777F79] hover:bg-[#F4F0E7] hover:text-[#242B28]"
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
              onChange={(e) => {
                setDistrict(e.target.value);
                setPage(1);
              }}
              placeholder="e.g. Coimbatore, Erode"
              className="mt-1.5 w-full rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/40 px-3 py-2 text-xs text-[#242B28] focus:border-[#183C36] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#242B28]">Price Range (₹)</label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="number"
                min={0}
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Min ₹"
                className="w-1/2 rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/40 px-2.5 py-2 text-xs text-[#242B28] focus:border-[#183C36] focus:bg-white focus:outline-none"
              />
              <input
                type="number"
                min={0}
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                placeholder="Max ₹"
                className="w-1/2 rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/40 px-2.5 py-2 text-xs text-[#242B28] focus:border-[#183C36] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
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
                  className={`rounded-md p-1.5 ${
                    viewMode === "grid"
                      ? "bg-[#183C36] text-white"
                      : "text-[#777F79] hover:text-[#242B28]"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  onClick={() => setViewMode("list")}
                  className={`rounded-md p-1.5 ${
                    viewMode === "list"
                      ? "bg-[#183C36] text-white"
                      : "text-[#777F79] hover:text-[#242B28]"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-52 animate-pulse rounded-xl border border-[#E4E0D7] bg-white p-5"
                />
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white py-14 text-center">
              <p className="text-sm font-semibold text-[#242B28]">
                No active produce listings match your filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-3 rounded-lg bg-[#183C36] px-4 py-2 text-xs font-semibold text-white"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
                  : "space-y-3"
              }
            >
              {listings.map((item) => {
                const daysAgo = Math.max(
                  0,
                  Math.floor((Date.now() - new Date(item.harvestDate).getTime()) / 86400000)
                );

                return (
                  <div
                    key={item._id}
                    className={`flex flex-col justify-between rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-xs transition hover:border-[#183C36] ${
                      viewMode === "list" ? "sm:flex-row sm:items-center" : ""
                    }`}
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
                        Variety: {item.cropVariety} •{" "}
                        {item.farmerId?.farmName || item.farmerId?.name || "Local Farm"}
                      </p>

                      <div className="mt-3.5 space-y-1.5 text-xs text-[#777F79]">
                        <div className="flex items-center gap-1.5">
                          <Package className="h-3.5 w-3.5 text-[#E18B48]" />
                          <span>
                            Available:{" "}
                            <strong className="text-[#242B28]">{item.availableQuantity}</strong>{" "}
                            {item.sellingUnit}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#E18B48]" />
                          <span>
                            {item.pickupLocation.town}, {item.pickupLocation.district}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#E18B48]" />
                          <span>
                            Harvest: {new Date(item.harvestDate).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`mt-4 flex items-center justify-between gap-2 border-t border-[#E4E0D7] pt-3.5 ${
                        viewMode === "list"
                          ? "sm:mt-0 sm:ml-6 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0"
                          : ""
                      }`}
                    >
                      <div>
                        <span className="text-lg font-bold text-[#183C36]">
                          ₹{item.askingPrice}
                        </span>
                        <span className="text-xs text-[#777F79]">/{item.sellingUnit}</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Save to wishlist"
                          onClick={() => quickWishlist(item._id)}
                          className="rounded-lg border border-[#E4E0D7] p-2 text-[#777F79] hover:border-[#D65B50] hover:text-[#D65B50]"
                        >
                          <Heart className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Add to cart"
                          onClick={() => quickAddToCart(item._id)}
                          className="rounded-lg bg-[#E18B48] p-2 text-white hover:bg-[#cc7735]"
                        >
                          <ShoppingCart className="h-3.5 w-3.5" />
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
