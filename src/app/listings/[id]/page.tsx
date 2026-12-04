"use client";

import { useEffect, useState, FormEvent } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Flag, MapPin, Calendar, Package, ArrowLeft, ShoppingCart, Heart, UserPlus } from "lucide-react";
import Link from "next/link";

interface ListingDetail {
  _id: string;
  title: string;
  cropVariety: string;
  description?: string;
  sellingUnit: string;
  availableQuantity: number;
  initialQuantity: number;
  askingPrice: number;
  harvestDate: string;
  status: string;
  pickupLocation: { district: string; town: string; instructions?: string };
  categoryId?: { name: string };
  farmerId?: { _id?: string; name: string; farmName?: string; phone?: string };
}

export default function ListingDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [pickupWindow, setPickupWindow] = useState("");
  const [notes, setNotes] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [flagOpen, setFlagOpen] = useState(false);
  const [flagReason, setFlagReason] = useState("misleading_info");
  const [flagDetails, setFlagDetails] = useState("");

  useEffect(() => {
    fetch(`/api/listings/${params.id}`)
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) setListing(j.data);
        setLoading(false);
      });
  }, [params.id]);

  async function handleRequest(e: FormEvent) {
    e.preventDefault();
    setMessage("");
    setError("");
    setSubmitting(true);

    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: params.id,
        requestedQuantity: qty,
        preferredPickupWindow: pickupWindow,
        buyerNotes: notes,
      }),
    });
    const json = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      setError(json.error || "Could not submit request");
      return;
    }

    setMessage("Purchase request submitted! Track it in My Orders.");
    setTimeout(() => router.push("/dashboard/buyer?tab=requests"), 1200);
  }

  async function handleAddToCart() {
    setMessage("");
    setError("");
    const res = await fetch("/api/buyer/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId: params.id, quantity: qty }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not add to cart");
      return;
    }
    setMessage("Added to cart! View in My Cart.");
  }

  async function handleSaveWishlist() {
    setMessage("");
    setError("");
    const res = await fetch("/api/buyer/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId: params.id }),
    });
    if (res.ok) {
      setMessage("Saved to your Wishlist!");
    }
  }

  async function handleFollowFarmer() {
    if (!listing?.farmerId?._id) return;
    const res = await fetch("/api/buyer/follows", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ farmerId: listing.farmerId._id }),
    });
    const json = await res.json();
    if (json.ok) {
      setMessage(
        json.data.following ? "Following this farmer!" : "Unfollowed this farmer."
      );
    }
  }

  async function handleFlag(e: FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/listings/${params.id}/flag`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: flagReason, details: flagDetails }),
    });
    if (res.ok) {
      setFlagOpen(false);
      setMessage("Listing has been flagged for administrator review.");
    }
  }

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#777F79]">Loading listing...</div>;
  }
  if (!listing) {
    return <div className="py-12 text-center text-sm text-red-600">Listing not found.</div>;
  }

  const quotedTotal = (qty * listing.askingPrice).toFixed(2);

  return (
    <div className="space-y-6">
      <Link href="/" className="inline-flex items-center gap-1 text-sm text-[#183C36] hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#E4E0D7] bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex items-start justify-between">
            <div>
              <span className="rounded-full bg-[#F4F0E7] px-3 py-1 text-xs font-semibold text-[#183C36]">
                {listing.categoryId?.name ?? "Produce"}
              </span>
              <h1 className="mt-3 text-2xl font-bold text-[#242B28]">{listing.title}</h1>
              <p className="text-sm text-[#777F79]">
                Variety: {listing.cropVariety} • Grower:{" "}
                {listing.farmerId?.farmName || listing.farmerId?.name}
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-[#183C36]">₹{listing.askingPrice}</div>
              <div className="text-xs text-[#777F79]">per {listing.sellingUnit}</div>
            </div>
          </div>

          {listing.description && (
            <p className="mt-4 text-sm text-[#777F79]">{listing.description}</p>
          )}

          <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl bg-[#F4F0E7] p-4 text-sm sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#E18B48]" />
              <span>
                Available: <strong>{listing.availableQuantity}</strong> {listing.sellingUnit}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#E18B48]" />
              <span>
                {listing.pickupLocation.town}, {listing.pickupLocation.district}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#E18B48]" />
              <span>Harvested {new Date(listing.harvestDate).toLocaleDateString()}</span>
            </div>
          </div>

          {listing.pickupLocation.instructions && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <strong>Pickup Instructions:</strong> {listing.pickupLocation.instructions}
            </div>
          )}

          {session?.user && (
            <button
              onClick={() => setFlagOpen(!flagOpen)}
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#777F79] hover:text-red-600"
            >
              <Flag className="h-3.5 w-3.5" /> Report this listing
            </button>
          )}

          {flagOpen && (
            <form onSubmit={handleFlag} className="mt-3 space-y-3 rounded-lg border border-red-200 bg-red-50/50 p-4">
              <select
                value={flagReason}
                onChange={(e) => setFlagReason(e.target.value)}
                className="w-full rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm"
              >
                <option value="misleading_info">Misleading Information</option>
                <option value="expired_produce">Expired / Spoiled Produce</option>
                <option value="pricing_issue">Pricing Issue</option>
                <option value="duplicate">Duplicate Listing</option>
                <option value="other">Other</option>
              </select>
              <textarea
                value={flagDetails}
                onChange={(e) => setFlagDetails(e.target.value)}
                placeholder="Additional details for administrator..."
                className="w-full rounded-lg border border-[#E4E0D7] bg-white px-3 py-2 text-sm"
                rows={2}
              />
              <button
                type="submit"
                className="rounded-lg bg-red-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Submit Report
              </button>
            </form>
          )}
        </div>

        <div className="rounded-2xl border border-[#E4E0D7] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-[#242B28]">Request Purchase</h2>
          {message && (
            <div className="mt-3 rounded-lg bg-[#F4F0E7] p-3 text-xs text-[#183C36]">
              {message}
            </div>
          )}
          {error && (
            <div className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</div>
          )}

          {session?.user?.role === "buyer" ? (
            <form onSubmit={handleRequest} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#777F79]">
                  Quantity ({listing.sellingUnit})
                </label>
                <input
                  type="number"
                  min={1}
                  max={listing.availableQuantity}
                  required
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                  className="mt-1 w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
                />
              </div>

              <div className="rounded-lg bg-[#F4F0E7] p-3 text-sm">
                <div className="flex justify-between text-[#777F79]">
                  <span>Unit Price</span>
                  <span>₹{listing.askingPrice}</span>
                </div>
                <div className="mt-1 flex justify-between font-bold text-[#183C36]">
                  <span>Quoted Total</span>
                  <span>₹{quotedTotal}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#777F79]">
                  Preferred Pickup Window
                </label>
                <input
                  type="text"
                  value={pickupWindow}
                  onChange={(e) => setPickupWindow(e.target.value)}
                  placeholder="e.g. Tomorrow 8 AM - 10 AM"
                  className="mt-1 w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#777F79]">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional instructions..."
                  className="mt-1 w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || listing.availableQuantity < 1}
                className="w-full rounded-lg bg-[#183C36] py-2.5 text-sm font-semibold text-white hover:bg-[#122e29] disabled:opacity-50"
              >
                {submitting ? "Submitting..." : "Send Purchase Request"}
              </button>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={listing.availableQuantity < 1}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#E18B48] py-2 text-xs font-semibold text-white hover:bg-[#cc7735] disabled:opacity-50"
                >
                  <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
                </button>
                <button
                  type="button"
                  onClick={handleSaveWishlist}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#183C36] py-2 text-xs font-semibold text-[#183C36] hover:bg-[#F4F0E7]"
                >
                  <Heart className="h-3.5 w-3.5" /> Wishlist
                </button>
              </div>

              {listing.farmerId?._id && (
                <button
                  type="button"
                  onClick={handleFollowFarmer}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E4E0D7] py-2 text-xs font-medium text-[#777F79] hover:border-[#183C36] hover:text-[#183C36]"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Follow / Unfollow Farmer
                </button>
              )}
            </form>
          ) : (
            <p className="mt-4 text-sm text-[#777F79]">
              {session?.user
                ? "Sign in with a Buyer account to place purchase requests."
                : "Please sign in as a Buyer to request quantities against this listing."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
