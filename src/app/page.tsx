import Link from "next/link";
import {
  Sprout,
  ShieldCheck,
  MapPin,
  ArrowRight,
  CheckCircle2,
  Truck,
  Tag,
  Phone,
  Mail,
  Search,
  Users,
  ShoppingBag,
  CalendarCheck,
  DollarSign,
  Leaf,
  Star,
} from "lucide-react";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { ProduceListing } from "@/models/ProduceListing";
import { Category } from "@/models/Category";
import { Review } from "@/models/Review";
import { HomeProductCard } from "@/components/home/HomeProductCard";

export const dynamic = "force-dynamic";

async function getHomeData() {
  try {
    await connectDB();

    const [
      totalFarmers,
      totalListings,
      categories,
      featuredRaw,
      farmersRaw,
      reviewsRaw,
    ] = await Promise.all([
      User.countDocuments({ role: "farmer", accountStatus: "active" }),
      ProduceListing.countDocuments({ status: "active", availableQuantity: { $gt: 0 } }),
      Category.find({ isActive: true }).sort({ name: 1 }).limit(8).lean(),
      ProduceListing.find({ status: "active", availableQuantity: { $gt: 0 } })
        .populate("categoryId", "name")
        .populate("farmerId", "name farmName")
        .sort({ availableQuantity: -1, createdAt: -1 })
        .limit(8)
        .lean(),
      User.find({ role: "farmer", accountStatus: "active" })
        .select("name farmName location")
        .limit(4)
        .lean(),
      Review.find({ isHidden: false })
        .populate("buyerId", "name")
        .sort({ createdAt: -1 })
        .limit(3)
        .lean(),
    ]);

    return {
      totalFarmers,
      totalListings,
      categories,
      featured: featuredRaw,
      farmers: farmersRaw,
      reviews: reviewsRaw,
    };
  } catch {
    return {
      totalFarmers: 0,
      totalListings: 0,
      categories: [],
      featured: [],
      farmers: [],
      reviews: [],
    };
  }
}

export default async function HomePage() {
  const { totalFarmers, totalListings, categories, featured, farmers, reviews } =
    await getHomeData();
  const heroHighlight = featured[0];

  return (
    <div className="w-full bg-[#F4F0E7]">
      {/* C. Split Hero Section */}
      <section className="w-full border-b border-[#E4E0D7] bg-white">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-4 py-10 sm:px-8 lg:grid-cols-12 lg:py-16">
          <div className="space-y-6 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E4E0D7] bg-[#F4F0E7] px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#183C36]">
              <Sprout className="h-3.5 w-3.5 text-[#E18B48]" /> Fresh From Local Farms
            </span>

            <h1 className="text-4xl font-bold leading-[1.12] tracking-tight text-[#242B28] sm:text-5xl">
              Fresh Harvests.{" "}
              <span className="text-[#183C36]">Directly From Farmers.</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[#777F79]">
              Discover farm-fresh vegetables, fruits, grains, and spices directly from verified
              local growers. Compare transparent farm-gate prices, reserve stock atomically,
              and schedule convenient farm-gate pickup.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-2 rounded-lg bg-[#E18B48] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#cc7735]"
              >
                Explore Marketplace <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg border border-[#183C36] bg-white px-6 py-3 text-sm font-semibold text-[#183C36] hover:bg-[#F4F0E7]"
              >
                Become a Seller
              </Link>
            </div>

            <div className="flex flex-wrap gap-5 pt-2 text-xs font-semibold text-[#242B28]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#3D956C]" /> Verified Local Farmers ({totalFarmers})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#3D956C]" /> Fresh Farm Produce ({totalListings}+)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#3D956C]" /> Scheduled Farm-Gate Pickup
              </span>
            </div>
          </div>

          {/* Right Hero Photography + Floating Card */}
          <div className="relative lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-[#E4E0D7] bg-[#F4F0E7] shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-harvest.jpg"
                alt="Fresh harvested produce in rustic basket"
                className="h-[340px] w-full object-cover sm:h-[420px]"
              />
            </div>

            {heroHighlight && (
              <Link
                href={`/listings/${heroHighlight._id.toString()}`}
                className="mt-4 block rounded-xl border border-[#E4E0D7] bg-white p-4 shadow-md transition hover:border-[#183C36] sm:absolute sm:bottom-5 sm:left-5 sm:mt-0 sm:w-72"
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 text-[#183C36]">
                    Fresh Harvest Pick
                  </span>
                  <span className="text-[#3D956C]">
                    {heroHighlight.availableQuantity} {heroHighlight.sellingUnit} left
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-bold text-[#242B28]">
                  {heroHighlight.title}
                </div>
                <div className="mt-1 flex items-center justify-between text-xs text-[#777F79]">
                  <span>
                    {heroHighlight.pickupLocation.town}, {heroHighlight.pickupLocation.district}
                  </span>
                  <span className="font-bold text-[#183C36]">
                    ₹{heroHighlight.askingPrice}/{heroHighlight.sellingUnit}
                  </span>
                </div>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* D. Category Section */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#242B28]">Explore Fresh Produce</h2>
            <p className="mt-1 text-sm text-[#777F79]">
              Browse seasonal harvests across every agricultural category
            </p>
          </div>
          <Link href="/marketplace" className="text-sm font-semibold text-[#183C36] hover:text-[#E18B48]">
            View All Categories →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {categories.map((cat) => (
            <Link
              key={cat._id.toString()}
              href={`/marketplace?categoryId=${cat._id.toString()}`}
              className="group flex flex-col items-center justify-center rounded-xl border border-[#E4E0D7] bg-white p-4 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-[#183C36]"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F4F0E7] text-[#183C36] transition group-hover:bg-[#183C36] group-hover:text-[#E18B48]">
                <Tag className="h-5 w-5" />
              </span>
              <span className="mt-3 text-xs font-bold text-[#242B28]">{cat.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* E. Featured Products */}
      <section className="w-full bg-white py-12">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <h2 className="text-2xl font-bold text-[#242B28]">Fresh From Our Farmers</h2>
              <p className="mt-1 text-sm text-[#777F79]">
                Order directly from verified growers with transparent farm-gate pricing
              </p>
            </div>
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#183C36] hover:text-[#E18B48]"
            >
              Shop All Produce <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((item) => {
              const daysAgo = Math.max(
                0,
                Math.floor((Date.now() - new Date(item.harvestDate).getTime()) / 86400000)
              );
              const catName =
                (item.categoryId as unknown as { name?: string } | null)?.name ?? "Produce";
              const farmer = item.farmerId as unknown as {
                name?: string;
                farmName?: string;
              } | null;

              return (
                <HomeProductCard
                  key={item._id.toString()}
                  id={item._id.toString()}
                  title={item.title}
                  cropVariety={item.cropVariety}
                  categoryName={catName}
                  farmerName={farmer?.farmName || farmer?.name || "Local Farm"}
                  district={item.pickupLocation.district}
                  town={item.pickupLocation.town}
                  askingPrice={item.askingPrice}
                  sellingUnit={item.sellingUnit}
                  availableQuantity={item.availableQuantity}
                  daysAgo={daysAgo}
                  imageUrl={item.photos?.[0] || "/images/produce-showcase.jpg"}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* F. Verified Farmers Section */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#242B28]">
              Meet the Farmers Behind Your Food
            </h2>
            <p className="mt-1 text-sm text-[#777F79]">
              Verified agricultural producers across regional farming districts
            </p>
          </div>
          <Link href="/marketplace" className="text-sm font-semibold text-[#183C36] hover:text-[#E18B48]">
            Browse Farms →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {farmers.map((f) => (
            <div
              key={f._id.toString()}
              className="flex flex-col justify-between rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#183C36] text-base font-bold text-[#E18B48]">
                    {(f.farmName || f.name).slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#242B28]">
                      {f.farmName || f.name}
                    </h3>
                    <p className="text-xs text-[#777F79]">
                      {f.location?.town || "Local"}, {f.location?.district || "Tamil Nadu"}
                    </p>
                  </div>
                </div>

                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#F4F0E7] px-3 py-1 text-xs font-semibold text-[#3D956C]">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified Local Grower
                </div>
              </div>

              <Link
                href={`/marketplace?district=${encodeURIComponent(f.location?.district || "")}`}
                className="mt-5 block w-full rounded-lg border border-[#183C36] py-2 text-center text-xs font-semibold text-[#183C36] hover:bg-[#183C36] hover:text-white"
              >
                View Farm Produce
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* G. How It Works (4-Step Process) */}
      <section id="how-it-works" className="w-full bg-white py-12">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-[#242B28]">How FarmGate Connect Works</h2>
            <p className="mt-1 text-sm text-[#777F79]">
              Four simple steps from harvest discovery to farm-gate collection
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                title: "Discover Fresh Produce",
                desc: "Search and filter seasonal harvests by category, price, and district.",
                icon: <Search className="h-5 w-5 text-[#E18B48]" />,
              },
              {
                step: "02",
                title: "Connect With Local Farmers",
                desc: "Inspect farm profiles, harvest dates, and transparent farm-gate rates.",
                icon: <Users className="h-5 w-5 text-[#E18B48]" />,
              },
              {
                step: "03",
                title: "Place Your Order",
                desc: "Submit purchase requests or split multi-farmer carts with atomic stock control.",
                icon: <ShoppingBag className="h-5 w-5 text-[#E18B48]" />,
              },
              {
                step: "04",
                title: "Schedule Farm-Gate Pickup",
                desc: "Collect your order at agreed slots with QR/OTP verification.",
                icon: <CalendarCheck className="h-5 w-5 text-[#E18B48]" />,
              },
            ].map((s) => (
              <div
                key={s.step}
                className="rounded-xl border border-[#E4E0D7] bg-[#F4F0E7]/60 p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#183C36]">
                    {s.icon}
                  </span>
                  <span className="text-xs font-bold text-[#777F79]">{s.step}</span>
                </div>
                <h3 className="mt-4 text-base font-bold text-[#242B28]">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#777F79]">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* H. Why FarmGate Connect (Bento Grid) */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-[#242B28]">Why FarmGate Connect</h2>
          <p className="mt-1 text-sm text-[#777F79]">
            Built for transparent agricultural commerce without middlemen
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Direct Farm-to-Buyer Exchange",
              desc: "Buyers connect directly with growers, eliminating broker markups.",
              icon: <Truck className="h-5 w-5 text-[#E18B48]" />,
            },
            {
              title: "Verified Local Farmers",
              desc: "Administrator-reviewed farmer accounts and traceable farm locations.",
              icon: <ShieldCheck className="h-5 w-5 text-[#3D956C]" />,
            },
            {
              title: "Transparent Pricing",
              desc: "Clear per-unit pricing and locked quoted totals at request time.",
              icon: <DollarSign className="h-5 w-5 text-[#E18B48]" />,
            },
            {
              title: "Fresh Agricultural Produce",
              desc: "Recorded harvest dates and freshness tracking on every listing.",
              icon: <Leaf className="h-5 w-5 text-[#3D956C]" />,
            },
            {
              title: "Local Agricultural Community",
              desc: "Follow favourite farms and support regional growers directly.",
              icon: <Users className="h-5 w-5 text-[#183C36]" />,
            },
            {
              title: "Convenient Farm-Gate Pickup",
              desc: "Slot-based scheduling with QR/OTP collection confirmation.",
              icon: <MapPin className="h-5 w-5 text-[#E18B48]" />,
            },
          ].map((b) => (
            <div
              key={b.title}
              className="rounded-xl border border-[#E4E0D7] bg-white p-6 shadow-xs"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F4F0E7]">
                {b.icon}
              </div>
              <h3 className="mt-4 text-base font-bold text-[#242B28]">{b.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#777F79]">{b.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* I. Promotional CTA Section */}
      <section className="w-full bg-[#183C36] text-white">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-8 px-4 py-12 sm:px-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <span className="inline-block rounded-full bg-[#E18B48]/20 px-3 py-1 text-xs font-semibold text-[#E18B48]">
              For Local Farmers & Growers
            </span>
            <h2 className="text-3xl font-bold leading-tight">
              Are You a Farmer? Sell Directly to Your Customers.
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-white/80">
              Publish harvest quantities, manage inventory batches, confirm purchase requests
              without overselling, and track your farm revenue in one dashboard.
            </p>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-[#E18B48] px-6 py-3 text-sm font-semibold text-white hover:bg-[#cc7735]"
            >
              Start Selling Today <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-white/15">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/farmer-banner.jpg"
                alt="Local farmer holding fresh harvested produce crate"
                className="h-64 w-full object-cover sm:h-72"
              />
            </div>
          </div>
        </div>
      </section>

      {/* J. Testimonials */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-8">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#242B28]">What Our Community Says</h2>
            <p className="mt-1 text-xs text-[#777F79]">
              Verified purchase feedback & demonstration community reviews
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {(reviews.length > 0
            ? reviews.map((r) => ({
                id: String(r._id),
                name: (r.buyerId as unknown as { name?: string } | null)?.name ?? "Verified Buyer",
                comment: r.comment || "Fresh produce and timely farm-gate pickup.",
                rating: r.overallRating,
              }))
            : [
                {
                  id: "sample-1",
                  name: "Sample Buyer — Anitha Retail Mart",
                  comment:
                    "Direct farm-gate pricing and clear harvest dates make weekly sourcing effortless.",
                  rating: 5,
                },
                {
                  id: "sample-2",
                  name: "Sample Buyer — Karthik Household",
                  comment:
                    "Scheduled pickup slots saved us time and the produce freshness was unmatched.",
                  rating: 5,
                },
                {
                  id: "sample-3",
                  name: "Sample Grower — Green Valley Farm",
                  comment:
                    "Atomic stock reservation eliminated overlapping phone orders during peak harvest.",
                  rating: 5,
                },
              ]
          ).map((t) => (
            <div
              key={t.id}
              className="rounded-xl border border-[#E4E0D7] bg-white p-6 shadow-xs"
            >
              <div className="flex items-center gap-1 text-[#E18B48]">
                {Array.from({ length: t.rating }).map((_, idx) => (
                  <Star key={idx} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#242B28]">
                &ldquo;{t.comment}&rdquo;
              </p>
              <div className="mt-4 flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#183C36] text-xs font-bold text-[#E18B48]">
                  {t.name.slice(0, 2).toUpperCase()}
                </span>
                <span className="text-xs font-semibold text-[#777F79]">{t.name}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* K. Multi-Column Deep Teal Footer */}
      <footer className="w-full bg-[#183C36] text-white">
        <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-4 py-12 sm:px-8 md:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-lg font-bold">
              <Sprout className="h-5 w-5 text-[#E18B48]" />
              <span>FarmGate Connect</span>
            </div>
            <p className="text-xs leading-relaxed text-white/75">
              Direct farm-to-buyer agricultural marketplace connecting verified growers with
              households, retailers, and bulk buyers.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-semibold text-[#E18B48]">Marketplace</div>
            <div>
              <Link href="/marketplace" className="text-white/80 hover:text-white">
                Browse Produce
              </Link>
            </div>
            <div>
              <Link href="/#how-it-works" className="text-white/80 hover:text-white">
                How It Works
              </Link>
            </div>
            <div>
              <Link href="/register" className="text-white/80 hover:text-white">
                For Farmers
              </Link>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-semibold text-[#E18B48]">Account & Policies</div>
            <div>
              <Link href="/login" className="text-white/80 hover:text-white">
                Sign In
              </Link>
            </div>
            <div>
              <Link href="/register" className="text-white/80 hover:text-white">
                Create Account
              </Link>
            </div>
            <div className="text-white/65">Privacy Policy • Terms &amp; Conditions</div>
          </div>

          <div className="space-y-2 text-xs text-white/80">
            <div className="font-semibold text-[#E18B48]">Customer Support</div>
            <div className="flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-[#E18B48]" /> support@farmgate.local
            </div>
            <div className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[#E18B48]" /> +91 90000 00000
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-[11px] text-white/60">
          © {new Date().getFullYear()} FarmGate Connect. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
