"use client";

import { useEffect, useState, useCallback, FormEvent } from "react";
import { ShoppingCart, Heart, Scale, FileText, Star, Trash2 } from "lucide-react";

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
  const [wishlist, setWishlist] = useState<{ listingId?: { _id: string; title: string; askingPrice: number; sellingUnit: string } }[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const [wRes, cRes] = await Promise.all([
      fetch("/api/buyer/wishlist").then((r) => r.json()),
      fetch("/api/buyer/cart").then((r) => r.json()),
    ]);
    if (wRes.ok) setWishlist(wRes.data);
    if (cRes.ok) setCart(cRes.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function checkoutCart() {
    setMsg("");
    const res = await fetch("/api/buyer/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const json = await res.json();
    setMsg(json.ok ? json.data.message : json.error);
    if (json.ok) load();
  }

  async function removeCartItem(listingId: string) {
    await fetch(`/api/buyer/cart?listingId=${listingId}`, { method: "DELETE" });
    load();
  }

  async function removeWishlistItem(listingId: string) {
    await fetch(`/api/buyer/wishlist?listingId=${listingId}`, { method: "DELETE" });
    load();
  }

  const cartTotal = cart.reduce((s, i) => s + i.quantity * i.unitPrice, 0);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-5">
        <h3 className="flex items-center gap-2 text-base font-bold text-[#242B28]">
          <ShoppingCart className="h-4 w-4 text-[#183C36]" /> Cart & Multi-Farmer Checkout
        </h3>
        {msg && <div className="rounded-lg bg-[#F4F0E7] p-3 text-xs text-[#183C36]">{msg}</div>}
        {cart.length === 0 ? (
          <p className="text-xs text-[#777F79]">Your cart is empty. Add produce from listing pages.</p>
        ) : (
          <>
            {cart.map((c, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-lg border border-[#E4E0D7] p-3 text-xs">
                <div>
                  <div className="font-semibold text-[#242B28]">{c.listingId?.title}</div>
                  <div className="text-[#777F79]">
                    {c.quantity} × ₹{c.unitPrice} = ₹{(c.quantity * c.unitPrice).toFixed(2)}
                  </div>
                </div>
                {c.listingId?._id && (
                  <button onClick={() => removeCartItem(c.listingId!._id)} className="text-red-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
            <div className="flex items-center justify-between border-t pt-3 text-sm font-bold">
              <span>Estimated Total</span>
              <span>₹{cartTotal.toFixed(2)}</span>
            </div>
            <p className="text-[11px] text-[#777F79]">
              Note: Cart items split into farmer-specific requests and do not reserve stock until confirmed.
            </p>
            <button onClick={checkoutCart} className="w-full rounded-lg bg-[#183C36] py-2 text-xs font-semibold text-white hover:bg-[#183C36]">
              Submit Purchase Requests
            </button>
          </>
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-5">
        <h3 className="flex items-center gap-2 text-base font-bold text-[#242B28]">
          <Heart className="h-4 w-4 text-red-500" /> Saved Wishlist ({wishlist.length})
        </h3>
        {wishlist.length === 0 ? (
          <p className="text-xs text-[#777F79]">No saved produce listings yet.</p>
        ) : (
          wishlist.map((w, idx) => (
            <div key={idx} className="flex items-center justify-between rounded-lg border border-[#E4E0D7] p-3 text-xs">
              <div>
                <div className="font-semibold text-[#242B28]">{w.listingId?.title}</div>
                <div className="text-[#777F79]">₹{w.listingId?.askingPrice}/{w.listingId?.sellingUnit}</div>
              </div>
              {w.listingId?._id && (
                <button onClick={() => removeWishlistItem(w.listingId!._id)} className="text-red-500">
                  Remove
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function BuyerBulkTab() {
  const [categories, setCategories] = useState<{ _id: string; name: string }[]>([]);
  const [bulkRequests, setBulkRequests] = useState<{ _id: string; title: string; requiredQuantity: number; sellingUnit: string; targetPricePerUnit: number; status: string }[]>([]);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [requiredQuantity, setRequiredQuantity] = useState(200);
  const [targetPricePerUnit, setTargetPricePerUnit] = useState(28);
  const [preferredDistrict, setPreferredDistrict] = useState("Coimbatore");

  const load = useCallback(async () => {
    const [cRes, bRes] = await Promise.all([
      fetch("/api/categories").then((r) => r.json()),
      fetch("/api/buyer/bulk-requests").then((r) => r.json()),
    ]);
    if (cRes.ok) {
      setCategories(cRes.data);
      if (cRes.data[0] && !categoryId) setCategoryId(cRes.data[0]._id);
    }
    if (bRes.ok) setBulkRequests(bRes.data.bulkRequests);
  }, [categoryId]);

  useEffect(() => {
    load();
  }, [load]);

  async function createBulk(e: FormEvent) {
    e.preventDefault();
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
    if (res.ok) {
      setTitle("");
      load();
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={createBulk} className="grid grid-cols-1 gap-3 rounded-xl border border-[#E4E0D7] bg-white p-4 sm:grid-cols-5">
        <input type="text" required placeholder="Bulk Requirement Title" value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
        <select value={categoryId || categories[0]?._id || ""} onChange={(e) => setCategoryId(e.target.value)} className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm">
          {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
        <input type="number" min={1} value={requiredQuantity} onChange={(e) => setRequiredQuantity(Number(e.target.value))} placeholder="Qty (kg)" className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
        <input type="number" min={1} value={targetPricePerUnit} onChange={(e) => setTargetPricePerUnit(Number(e.target.value))} placeholder="Target ₹" className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-[#183C36] px-4 py-2 text-sm font-semibold text-white">Post Bulk Request</button>
      </form>

      <div className="space-y-2">
        {bulkRequests.map((b) => (
          <div key={b._id} className="flex justify-between rounded-xl border border-[#E4E0D7] bg-white p-4 text-xs">
            <div>
              <div className="font-bold text-[#242B28]">{b.title}</div>
              <div className="text-[#777F79]">{b.requiredQuantity} {b.sellingUnit} • Target ₹{b.targetPricePerUnit}/{b.sellingUnit}</div>
            </div>
            <span className="rounded-full bg-[#F4F0E7] px-3 py-1 font-semibold capitalize">{b.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BuyerPaymentsReviewsTab({ orders }: { orders: { _id: string; orderNumber: string; status: string; totalAmount: number }[] }) {
  const [payments, setPayments] = useState<{ _id: string; paymentMethod: string; amount: number; status: string; orderId?: { _id: string; orderNumber: string } }[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState(orders[0]?._id || "");
  const [paymentMethod, setPaymentMethod] = useState("cash_on_pickup");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/buyer/payments").then((r) => r.json());
    if (res.ok) setPayments(res.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function submitPayment(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/buyer/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: selectedOrderId || orders[0]?._id, paymentMethod, referenceNumber }),
    });
    const json = await res.json();
    setMsg(json.ok ? "Manual payment record submitted." : json.error);
    if (json.ok) load();
  }

  async function submitReview(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: selectedOrderId || orders[0]?._id, rating, comment }),
    });
    const json = await res.json();
    setMsg(json.ok ? "Verified purchase review submitted!" : json.error);
    if (json.ok) setComment("");
  }

  return (
    <div className="space-y-6">
      {msg && <div className="rounded-lg bg-[#F4F0E7] p-3 text-xs text-[#183C36]">{msg}</div>}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={submitPayment} className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-4">
          <h3 className="text-sm font-bold text-[#242B28]">Record Manual / Cash-on-Pickup Payment</h3>
          <select value={selectedOrderId || orders[0]?._id || ""} onChange={(e) => setSelectedOrderId(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs">
            {orders.map((o) => <option key={o._id} value={o._id}>{o.orderNumber} (₹{o.totalAmount})</option>)}
          </select>
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs">
            <option value="cash_on_pickup">Cash on Pickup</option>
            <option value="upi_manual">Manual UPI Reference</option>
            <option value="bank_transfer">Bank Transfer Reference</option>
          </select>
          <input type="text" placeholder="Reference / Receipt # (optional)" value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs" />
          <button type="submit" className="rounded-lg bg-[#183C36] px-4 py-2 text-xs font-semibold text-white">Submit Payment Record</button>
        </form>

        <form onSubmit={submitReview} className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-4">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#242B28]">
            <Star className="h-4 w-4 text-amber-500" /> Verified Purchase Review
          </h3>
          <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs">
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} Stars</option>)}
          </select>
          <textarea required rows={2} placeholder="Share produce quality & pickup experience..." value={comment} onChange={(e) => setComment(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs" />
          <button type="submit" className="rounded-lg bg-[#183C36] px-4 py-2 text-xs font-semibold text-white">Submit Review</button>
        </form>
      </div>

      <div className="space-y-2">
        {payments.map((p) => (
          <div key={p._id} className="flex items-center justify-between rounded-xl border border-[#E4E0D7] bg-white p-3 text-xs">
            <span><strong>{p.orderId?.orderNumber}</strong> • {p.paymentMethod} • ₹{p.amount}</span>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 capitalize">{p.status}</span>
              {(p.status === "verified" || p.status === "confirmed") && p.orderId?._id && (
                <a href={`/api/buyer/payments?receiptOrderId=${p.orderId._id}`} className="inline-flex items-center gap-1 text-[#183C36] font-semibold">
                  <FileText className="h-3.5 w-3.5" /> Receipt PDF
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
