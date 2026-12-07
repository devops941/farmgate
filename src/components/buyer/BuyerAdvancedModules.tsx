"use client";

import { useEffect, useState, useCallback, FormEvent } from "react";
import { ShoppingCart, Heart, Scale, FileText, Star, Trash2, Loader2, Check } from "lucide-react";

interface CartItem {
  quantity: number;
  unitPrice: number;
  listingId?: {
    _id: string;
    title: string;
    sellingUnit: string;
    farmerId?: { _id: string; name: string; farmName?: string };
  };
}

interface CompareListing {
  _id: string;
  title: string;
  cropVariety: string;
  sellingUnit: string;
  availableQuantity: number;
  askingPrice: number;
  harvestDate: string;
  pickupLocation: { district: string; town: string };
  farmerId?: { name: string; farmName?: string };
}

export function BuyerComparisonTab() {
  const [listings, setListings] = useState<CompareListing[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/listings?limit=20")
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) {
          setListings(j.data.items);
          setSelectedIds(j.data.items.slice(0, 3).map((i: CompareListing) => i._id));
        }
      });
  }, []);

  function toggle(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 4
          ? [...prev, id]
          : prev
    );
  }

  const compared = listings.filter((l) => selectedIds.includes(l._id));

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
        <h2 className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
          <Scale className="h-4 w-4 text-[#183C36]" /> Select up to 4 Produce Listings to Compare
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {listings.map((l) => (
            <button
              key={l._id}
              onClick={() => toggle(l._id)}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                selectedIds.includes(l._id)
                  ? "border-[#183C36] bg-[#F4F0E7] text-[#183C36]"
                  : "border-[#E4E0D7] text-[#777F79]"
              }`}
            >
              {l.title} (₹{l.askingPrice}/{l.sellingUnit})
            </button>
          ))}
        </div>
      </div>

      {compared.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[#E4E0D7] bg-white shadow-sm">
          <table className="w-full text-left text-xs">
            <thead className="border-b bg-[#F4F0E7] font-semibold text-[#777F79]">
              <tr>
                <th className="p-3">Attribute</th>
                {compared.map((c) => (
                  <th key={c._id} className="p-3 text-[#242B28]">{c.title}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              <tr>
                <td className="p-3 font-medium">Price & Unit</td>
                {compared.map((c) => (
                  <td key={c._id} className="p-3 font-bold text-[#183C36]">₹{c.askingPrice} / {c.sellingUnit}</td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-medium">Available Stock</td>
                {compared.map((c) => (
                  <td key={c._id} className="p-3">{c.availableQuantity} {c.sellingUnit}</td>
                ))}
              </tr>
              <tr>
                <td className="p-3 font-medium">Days Since Harvest</td>
                {compared.map((c) => {
                  const days = Math.max(0, Math.floor((Date.now() - new Date(c.harvestDate).getTime()) / 86400000));
                  return <td key={c._id} className="p-3">{days} day(s)</td>;
                })}
              </tr>
              <tr>
                <td className="p-3 font-medium">Farmer & Location</td>
                {compared.map((c) => (
                  <td key={c._id} className="p-3">
                    {c.farmerId?.farmName || c.farmerId?.name} ({c.pickupLocation.district})
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function BuyerWishlistCartTab() {
  const [wishlist, setWishlist] = useState<{
    listingId?: {
      _id: string;
      title: string;
      askingPrice: number;
      sellingUnit: string;
      availableQuantity?: number;
      cropVariety?: string;
      pickupLocation?: { district: string; town: string };
      farmerId?: { name: string; farmName?: string };
    };
  }[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [msg, setMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [addingToCartId, setAddingToCartId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [wRes, cRes] = await Promise.all([
      fetch("/api/buyer/wishlist").then((r) => r.json()),
      fetch("/api/buyer/cart").then((r) => r.json()),
    ]);
    if (wRes.ok) setWishlist(wRes.data);
    if (cRes.ok) setCart(cRes.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  function showMsg(text: string, type: "success" | "error" = "success") {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 3000);
  }

  async function checkoutCart() {
    const res = await fetch("/api/buyer/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const json = await res.json();
    showMsg(json.ok ? json.data.message : json.error, json.ok ? "success" : "error");
    if (json.ok) load();
  }

  async function removeCartItem(listingId: string) {
    await fetch(`/api/buyer/cart?listingId=${listingId}`, { method: "DELETE" });
    load();
  }

  async function removeWishlistItem(listingId: string) {
    setRemovingId(listingId);
    await fetch(`/api/buyer/wishlist?listingId=${listingId}`, { method: "DELETE" });
    setRemovingId(null);
    load();
  }

  async function addWishlistItemToCart(listingId: string) {
    setAddingToCartId(listingId);
    const isAlreadyInCart = cart.some(
      (c) => (typeof c.listingId === "object" ? c.listingId?._id : c.listingId) === listingId
    );
    if (!isAlreadyInCart) {
      const res = await fetch("/api/buyer/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingId, quantity: 1 }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        showMsg("🛒 Added to cart!");
        load();
      } else {
        showMsg(json.error || "Could not add to cart.", "error");
      }
    } else {
      showMsg("Already in your cart!");
    }
    setAddingToCartId(null);
  }

  const cartTotal = cart.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  const cartIds = new Set(
    cart.map((c) => (typeof c.listingId === "object" ? c.listingId?._id : c.listingId))
  );

  return (
    <div className="space-y-6">
      {msg && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
            msg.type === "success"
              ? "border-[#3D956C]/30 bg-[#3D956C]/10 text-[#183C36]"
              : "border-[#D65B50]/30 bg-[#D65B50]/10 text-[#D65B50]"
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* ====== CART ====== */}
        <div className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#242B28]">
              <ShoppingCart className="h-4 w-4 text-[#183C36]" />
              Cart
              {cart.length > 0 && (
                <span className="rounded-full bg-[#E18B48] px-2 py-0.5 text-xs text-white font-bold">
                  {cart.length}
                </span>
              )}
            </h3>
            {cart.length > 0 && (
              <span className="text-sm font-bold text-[#183C36]">
                Total: ₹{cartTotal.toFixed(2)}
              </span>
            )}
          </div>

          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E4E0D7] bg-[#F9F7F4] py-10 text-center">
              <ShoppingCart className="h-8 w-8 text-[#E4E0D7]" />
              <p className="mt-2 text-xs font-medium text-[#777F79]">Your cart is empty.</p>
              <p className="text-xs text-[#9BA49E]">Browse the marketplace and click the cart icon.</p>
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                {cart.map((c, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-[#E4E0D7] bg-[#F9F7F4] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-[#242B28] text-sm truncate">
                        {c.listingId?.title}
                      </div>
                      <div className="text-xs text-[#777F79]">
                        {c.quantity} {c.listingId?.sellingUnit} × ₹{c.unitPrice} ={" "}
                        <span className="font-bold text-[#183C36]">
                          ₹{(c.quantity * c.unitPrice).toFixed(2)}
                        </span>
                      </div>
                      <div className="text-xs text-[#9BA49E]">
                        {c.listingId?.farmerId?.farmName || c.listingId?.farmerId?.name}
                      </div>
                    </div>
                    {c.listingId?._id && (
                      <button
                        onClick={() => removeCartItem(c.listingId!._id)}
                        className="ml-3 rounded-lg border border-red-200 p-1.5 text-red-400 hover:bg-red-50 hover:text-red-600 transition"
                        title="Remove from cart"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#E4E0D7] bg-[#F9F7F4] p-3">
                <div className="flex justify-between text-sm font-bold">
                  <span>Estimated Total</span>
                  <span className="text-[#183C36]">₹{cartTotal.toFixed(2)}</span>
                </div>
                <p className="mt-1 text-[10px] text-[#9BA49E]">
                  Stock is reserved only after farmer confirms. Cart is split per farmer automatically.
                </p>
              </div>

              <button
                onClick={checkoutCart}
                className="w-full rounded-xl bg-[#183C36] py-2.5 text-sm font-bold text-white hover:bg-[#122e29] transition"
              >
                Submit Purchase Requests
              </button>
            </>
          )}
        </div>

        {/* ====== WISHLIST ====== */}
        <div className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-[#242B28]">
              <Heart className="h-4 w-4 text-[#D65B50]" fill="currentColor" />
              Wishlist
              {wishlist.length > 0 && (
                <span className="rounded-full bg-[#D65B50] px-2 py-0.5 text-xs text-white font-bold">
                  {wishlist.length}
                </span>
              )}
            </h3>
          </div>

          {wishlist.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E4E0D7] bg-[#F9F7F4] py-10 text-center">
              <Heart className="h-8 w-8 text-[#E4E0D7]" />
              <p className="mt-2 text-xs font-medium text-[#777F79]">Your wishlist is empty.</p>
              <p className="text-xs text-[#9BA49E]">
                Click the ❤️ heart icon on any marketplace listing.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {wishlist.map((w, idx) => {
                const listing = w.listingId;
                if (!listing) return null;
                const alreadyInCart = cartIds.has(listing._id);

                return (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-xl border border-rose-100 bg-rose-50/40 p-3 transition hover:border-rose-200"
                  >
                    {/* Color swatch */}
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#E18B48]/20 text-lg">
                      🌿
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-sm text-[#242B28] truncate">
                        {listing.title}
                      </div>
                      <div className="text-xs text-[#183C36] font-bold">
                        ₹{listing.askingPrice}/{listing.sellingUnit}
                        {listing.availableQuantity !== undefined && (
                          <span className="ml-2 font-normal text-[#777F79]">
                            • {listing.availableQuantity} {listing.sellingUnit} left
                          </span>
                        )}
                      </div>
                      {listing.farmerId && (
                        <div className="text-[10px] text-[#9BA49E]">
                          {listing.farmerId.farmName || listing.farmerId.name}
                          {listing.pickupLocation && ` • ${listing.pickupLocation.town}`}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5 shrink-0">
                      {/* Add to cart from wishlist */}
                      <button
                        onClick={() => addWishlistItemToCart(listing._id)}
                        disabled={addingToCartId === listing._id}
                        title={alreadyInCart ? "Already in cart" : "Add to cart"}
                        className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                          alreadyInCart
                            ? "bg-[#3D956C] text-white"
                            : "bg-[#E18B48] text-white hover:bg-[#cc7735]"
                        } disabled:opacity-60`}
                      >
                        {addingToCartId === listing._id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : alreadyInCart ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <ShoppingCart className="h-3 w-3" />
                        )}
                        {alreadyInCart ? "In Cart" : "Add"}
                      </button>

                      {/* Remove from wishlist */}
                      <button
                        onClick={() => removeWishlistItem(listing._id)}
                        disabled={removingId === listing._id}
                        title="Remove from wishlist"
                        className="flex items-center justify-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-[11px] font-semibold text-[#D65B50] hover:bg-rose-100 transition disabled:opacity-60"
                      >
                        {removingId === listing._id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Trash2 className="h-3 w-3" />
                        )}
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface BuyerQuotationItem {
  _id: string;
  bulkRequestId: string;
  farmerId?: { name: string; farmName?: string; phone?: string };
  quotedQuantity: number;
  quotedUnit: string;
  unitPrice: number;
  totalPrice: number;
  deliveryTerms?: string;
  additionalNotes?: string;
  status: string;
  createdAt?: string;
}

export function BuyerBulkTab() {
  const [categories, setCategories] = useState<{ _id: string; name: string }[]>([]);
  const [bulkRequests, setBulkRequests] = useState<{ _id: string; productDescription?: string; title?: string; requiredQuantity: number; requiredUnit?: string; sellingUnit?: string; targetPricePerUnit?: number; district?: string; status: string }[]>([]);
  const [quotes, setQuotes] = useState<BuyerQuotationItem[]>([]);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [requiredQuantity, setRequiredQuantity] = useState(200);
  const [targetPricePerUnit, setTargetPricePerUnit] = useState(28);
  const [preferredDistrict] = useState("Coimbatore");
  const [error, setError] = useState("");
  const [actionMsg, setActionMsg] = useState("");

  const load = useCallback(async () => {
    const [cRes, bRes] = await Promise.all([
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/buyer/bulk-requests").then((r) => r.json()),
    ]);
    if (cRes.ok) {
      setCategories(cRes.data);
      if (cRes.data[0] && !categoryId) setCategoryId(cRes.data[0]._id);
    }
    if (bRes.ok) {
      setBulkRequests(bRes.data.bulkRequests ?? []);
      setQuotes(bRes.data.quotes ?? []);
    }
  }, [categoryId]);

  useEffect(() => {
    load();
  }, [load]);

  async function createBulk(e: FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/buyer/bulk-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        categoryId: categoryId || categories[0]?._id,
        title,
        requiredQuantity,
        sellingUnit: "kg",
        targetPricePerUnit,
        requiredByDate: new Date(Date.now() + 7 * 86400000).toISOString(),
        preferredDistrict,
      }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setTitle("");
      load();
    } else {
      setError(json.error || "Failed to post bulk request.");
    }
  }

  async function respondToQuote(quotationId: string, action: "accept" | "reject") {
    setError("");
    setActionMsg("");
    const res = await fetch("/api/buyer/bulk-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quotationId, action }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setActionMsg(action === "accept" ? "Quotation accepted and bulk order completed!" : "Quotation rejected.");
      load();
    } else {
      setError(json.error || "Could not update quotation.");
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}
      {actionMsg && (
        <div className="rounded-lg border border-[#3D956C]/30 bg-[#3D956C]/10 p-3 text-xs text-[#183C36]">
          {actionMsg}
        </div>
      )}
      <form onSubmit={createBulk} className="grid grid-cols-1 gap-3 rounded-xl border border-[#E4E0D7] bg-white p-4 sm:grid-cols-5">
        <input type="text" required placeholder="Bulk Requirement Title" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
        <select value={categoryId || categories[0]?._id || ""} onChange={(e) => setCategoryId(e.target.value)} className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm">
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <input type="number" min={1} value={requiredQuantity} onChange={(e) => setRequiredQuantity(Number(e.target.value))} placeholder="Qty (kg)" className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
        <input type="number" min={1} value={targetPricePerUnit} onChange={(e) => setTargetPricePerUnit(Number(e.target.value))} placeholder="Target ₹" className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-[#183C36] px-4 py-2 text-sm font-semibold text-white">Post Bulk Request</button>
      </form>

      <div className="space-y-3">
        {bulkRequests.map((b) => {
          const unit = b.requiredUnit || b.sellingUnit || "kg";
          const reqQuotes = quotes.filter(
            (q) => q.bulkRequestId === b._id || String(q.bulkRequestId) === b._id
          );
          return (
            <div key={b._id} className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-4 text-xs shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-bold text-[#242B28]">{b.productDescription || b.title}</div>
                  <div className="text-[#777F79]">
                    {b.requiredQuantity} {unit} • Target ₹{b.targetPricePerUnit ?? 0}/{unit}
                    {b.district ? ` • ${b.district}` : ""}
                  </div>
                </div>
                <span className="rounded-full bg-[#F4F0E7] px-3 py-1 font-semibold capitalize text-[#183C36]">
                  {b.status.replace(/_/g, " ")}
                </span>
              </div>

              {reqQuotes.length > 0 ? (
                <div className="space-y-2 border-t border-[#E4E0D7] pt-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#777F79]">
                    Received Quotations ({reqQuotes.length})
                  </div>
                  {reqQuotes.map((q) => (
                    <div
                      key={q._id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E0D7] bg-[#F4F0E7]/60 p-3"
                    >
                      <div className="space-y-0.5">
                        <div className="font-semibold text-[#242B28]">
                          {q.farmerId?.farmName || q.farmerId?.name || "Farmer"}{" "}
                          {q.farmerId?.phone ? `(${q.farmerId.phone})` : ""}
                        </div>
                        <div className="text-[#777F79]">
                          Quoted: <strong className="text-[#183C36]">₹{q.unitPrice}/{q.quotedUnit}</strong> × {q.quotedQuantity} {q.quotedUnit} ={" "}
                          <strong className="text-[#242B28]">₹{q.totalPrice}</strong>
                        </div>
                        {(q.deliveryTerms || q.additionalNotes) && (
                          <div className="text-[11px] text-[#777F79]">
                            {q.deliveryTerms || q.additionalNotes}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold capitalize text-[#777F79]">
                          {q.status}
                        </span>
                        {(q.status === "sent" || q.status === "viewed") && b.status !== "completed" && (
                          <>
                            <button
                              type="button"
                              onClick={() => respondToQuote(q._id, "accept")}
                              className="rounded-lg bg-[#183C36] px-3 py-1 font-semibold text-white hover:bg-[#122e29]"
                            >
                              Accept Quote
                            </button>
                            <button
                              type="button"
                              onClick={() => respondToQuote(q._id, "reject")}
                              className="rounded-lg border border-red-200 bg-white px-3 py-1 font-semibold text-red-600 hover:bg-red-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border-t border-[#E4E0D7] pt-2 text-[11px] text-[#777F79]">
                  No farmer quotations received yet.
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function BuyerPaymentsReviewsTab({ orders }: { orders: { _id: string; orderNumber: string; status: string; totalAmount: number }[] }) {
  const [payments, setPayments] = useState<{ _id: string; paymentMethod: string; amount: number; paymentStatus?: string; status?: string; referenceNumber?: string; orderId?: { _id: string; orderNumber: string } }[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [reviewOrderId, setReviewOrderId] = useState(orders[0]?._id || "");
  const [paymentMethod, setPaymentMethod] = useState("cash_on_pickup");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/buyer/payments").then((r) => r.json());
    if (res.ok) setPayments(res.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const paidOrderIds = new Set(
    payments
      .filter((p) => {
        const s = p.paymentStatus ?? p.status;
        return s === "submitted" || s === "verified" || s === "confirmed";
      })
      .map((p) => p.orderId?._id)
      .filter(Boolean)
  );

  const unpaidOrders = orders.filter(
    (o) => o.status !== "cancelled" && !paidOrderIds.has(o._id)
  );

  const activePaymentOrderId =
    unpaidOrders.some((o) => o._id === selectedOrderId)
      ? selectedOrderId
      : unpaidOrders[0]?._id || "";

  async function submitPayment(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    setError("");
    if (!activePaymentOrderId) {
      setError("All eligible orders already have payment submitted or verified.");
      return;
    }
    const res = await fetch("/api/buyer/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: activePaymentOrderId, paymentMethod, referenceNumber }),
    });
    const json = await res.json();
    if (json.ok) {
      setMsg("Payment recorded! Status is now Submitted.");
      setReferenceNumber("");
      load();
    } else {
      setError(json.error || "Could not submit payment.");
    }
  }

  async function submitReview(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    setError("");
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: reviewOrderId || orders[0]?._id, rating, comment }),
    });
    const json = await res.json();
    if (json.ok) {
      setMsg("Verified purchase review submitted!");
      setComment("");
    } else {
      setError(json.error || "Could not submit review.");
    }
  }

  function paymentBadgeClass(status: string) {
    if (status === "verified") return "bg-[#3D956C]/15 text-[#183C36]";
    if (status === "submitted") return "bg-amber-100 text-amber-800";
    if (status === "rejected") return "bg-red-100 text-red-700";
    if (status === "refunded") return "bg-slate-200 text-slate-700";
    return "bg-[#F4F0E7] text-[#777F79]";
  }

  return (
    <div className="space-y-6">
      {msg && <div className="rounded-lg border border-[#3D956C]/30 bg-[#3D956C]/10 p-3 text-xs font-medium text-[#183C36]">{msg}</div>}
      {error && <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">{error}</div>}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={submitPayment} className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-4">
          <h3 className="text-sm font-bold text-[#242B28]">Record Manual / Cash-on-Pickup Payment</h3>
          {unpaidOrders.length === 0 ? (
            <div className="rounded-lg border border-[#3D956C]/30 bg-[#F4F0E7] p-3 text-xs font-medium text-[#183C36]">
              All your active orders already have payment submitted or verified.
            </div>
          ) : (
            <>
              <select value={activePaymentOrderId} onChange={(e) => setSelectedOrderId(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs">
                {unpaidOrders.map((o) => <option key={o._id} value={o._id}>{o.orderNumber} (₹{o.totalAmount})</option>)}
              </select>
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs">
                <option value="cash_on_pickup">Cash on Pickup</option>
                <option value="upi">Manual UPI Reference</option>
                <option value="bank_transfer">Bank Transfer Reference</option>
              </select>
              <input type="text" placeholder="Reference / Receipt # (optional)" value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs" />
              <button type="submit" className="rounded-lg bg-[#183C36] px-4 py-2 text-xs font-semibold text-white">Submit Payment Record</button>
            </>
          )}
        </form>

        <form onSubmit={submitReview} className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#242B28]">
            <Star className="h-4 w-4 text-amber-500" /> Verified Purchase Review
          </h3>
          <select value={reviewOrderId || orders[0]?._id || ""} onChange={(e) => setReviewOrderId(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs">
            {orders.map((o) => <option key={o._id} value={o._id}>{o.orderNumber} (₹{o.totalAmount})</option>)}
          </select>
          <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
          </select>
          <textarea required rows={2} placeholder="Share produce quality & pickup experience..." value={comment} onChange={(e) => setComment(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs" />
          <button type="submit" className="rounded-lg bg-[#183C36] px-4 py-2 text-xs font-semibold text-white">Submit Review</button>
        </form>
      </div>

      <div className="space-y-2">
        {payments.map((p) => {
          const pStatus = p.paymentStatus ?? p.status ?? "pending";
          return (
            <div key={p._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E0D7] bg-white p-3 text-xs">
              <span>
                <strong>{p.orderId?.orderNumber}</strong> • {p.paymentMethod.replace(/_/g, " ")} • ₹{p.amount}
                {p.referenceNumber ? ` • Ref: ${p.referenceNumber}` : ""}
              </span>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-0.5 font-semibold capitalize ${paymentBadgeClass(pStatus)}`}>
                  {pStatus === "verified" ? "Paid (Verified)" : pStatus === "submitted" ? "Payment Submitted" : pStatus}
                </span>
                {(pStatus === "verified" || pStatus === "confirmed") && p.orderId?._id && (
                  <a href={`/api/buyer/payments?receiptOrderId=${p.orderId._id}`} className="inline-flex items-center gap-1 font-semibold text-[#183C36] hover:underline">
                    <FileText className="h-3.5 w-3.5" /> Receipt PDF
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
