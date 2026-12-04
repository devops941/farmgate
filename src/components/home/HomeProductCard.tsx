"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Heart, ShoppingCart, MapPin, Package, Check } from "lucide-react";

export interface HomeProductCardProps {
  id: string;
  title: string;
  cropVariety: string;
  categoryName: string;
  farmerName: string;
  district: string;
  town: string;
  askingPrice: number;
  sellingUnit: string;
  availableQuantity: number;
  daysAgo: number;
  imageUrl?: string;
}

export function HomeProductCard(props: HomeProductCardProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [cartAdded, setCartAdded] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleAddToCart() {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    if (session.user.role !== "buyer") {
      router.push(`/listings/${props.id}`);
      return;
    }
    setBusy(true);
    const res = await fetch("/api/buyer/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId: props.id, quantity: 1 }),
    });
    setBusy(false);
    if (res.ok) setCartAdded(true);
  }

  async function handleWishlist() {
    if (!session?.user) {
      router.push("/login");
      return;
    }
    if (session.user.role !== "buyer") return;
    const res = await fetch("/api/buyer/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId: props.id }),
    });
    if (res.ok) setWishlisted(true);
  }

  return (
    <div className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[#E4E0D7] bg-white shadow-sm transition hover:border-[#183C36]">
      <div>
        <div className="relative h-44 w-full overflow-hidden bg-[#F4F0E7]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={props.imageUrl || "/images/produce-showcase.jpg"}
            alt={props.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#183C36] shadow-xs">
            {props.categoryName}
          </span>
          <button
            type="button"
            aria-label="Save to wishlist"
            onClick={handleWishlist}
            className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-xs transition ${
              wishlisted ? "text-[#D65B50]" : "text-[#777F79] hover:text-[#D65B50]"
            }`}
          >
            <Heart className={`h-4 w-4 ${wishlisted ? "fill-current" : ""}`} />
          </button>
          <span className="absolute bottom-2.5 left-3 rounded-full bg-[#183C36]/90 px-2.5 py-0.5 text-[10px] font-semibold text-white">
            {props.daysAgo === 0 ? "Harvested today" : `Harvested ${props.daysAgo}d ago`}
          </span>
        </div>

        <div className="p-4">
          <Link
            href={`/listings/${props.id}`}
            className="line-clamp-1 text-base font-bold text-[#242B28] hover:text-[#183C36]"
          >
            {props.title}
          </Link>
          <p className="mt-0.5 line-clamp-1 text-xs text-[#777F79]">
            {props.cropVariety} • {props.farmerName}
          </p>

          <div className="mt-3 flex items-center justify-between text-xs text-[#777F79]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-[#E18B48]" />
              {props.town}, {props.district}
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[#3D956C]">
              <Package className="h-3.5 w-3.5" />
              {props.availableQuantity} {props.sellingUnit}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#E4E0D7] px-4 py-3">
        <div>
          <span className="text-lg font-bold text-[#183C36]">₹{props.askingPrice}</span>
          <span className="text-xs text-[#777F79]">/{props.sellingUnit}</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={busy || props.availableQuantity < 1}
            onClick={handleAddToCart}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${
              cartAdded
                ? "bg-[#3D956C]"
                : "bg-[#E18B48] hover:bg-[#cc7735]"
            } disabled:opacity-50`}
          >
            {cartAdded ? <Check className="h-3.5 w-3.5" /> : <ShoppingCart className="h-3.5 w-3.5" />}
            <span>{cartAdded ? "Added" : "Add to Cart"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
