"use client";

import { useEffect, useState, useCallback, FormEvent } from "react";
import { Download, AlertTriangle, Calendar, QrCode, FileText, Bell, MessageSquare, Send, RefreshCw, PackageCheck } from "lucide-react";

interface BatchItem {
  _id: string;
  batchNumber: string;
  batchSource: string;
  totalQuantity: number;
  availableQuantity: number;
  damagedQuantity: number;
  wastageQuantity: number;
  sellingUnit: string;
  listingId?: { _id: string; title: string };
}

interface MovementItem {
  _id: string;
  movementType: string;
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  createdAt: string;
  listingId?: { title: string; sellingUnit: string };
}

interface PlanItem {
  _id: string;
  cropName: string;
  cropVariety?: string;
  plannedHarvestDate: string;
  estimatedQuantity: number;
  actualQuantity?: number;
  sellingUnit: string;
  status: string;
  hasBeenConvertedToInventory: boolean;
  listingId?: { _id: string; title: string };
}

interface SlotItem {
  _id: string;
  slotDate: string;
  startTime: string;
  endTime: string;
  location: string;
  district: string;
  maxCapacity: number;
  bookedCount: number;
  isActive: boolean;
}

interface ExpenseItem {
  _id: string;
  category: string;
  description: string;
  amount: number;
  expenseDate: string;
}

interface LiveStockItem {
  _id: string;
  title: string;
  variety?: string;
  pricePerUnit: number;
  sellingUnit: string;
  initialQuantity: number;
  availableQuantity: number;
  reservedQuantity?: number;
  status: string;
  updatedAt?: string;
}

export function FarmerInventoryTab({ listings }: { listings: { _id: string; title: string }[] }) {
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [movements, setMovements] = useState<MovementItem[]>([]);
  const [lowStock, setLowStock] = useState<{ _id: string; title: string; availableQuantity: number; sellingUnit: string }[]>([]);
  const [liveStock, setLiveStock] = useState<LiveStockItem[]>([]);
  const [listingId, setListingId] = useState(listings[0]?._id || "");
  const [quantity, setQuantity] = useState(25);
  const [batchSource, setBatchSource] = useState<"harvest" | "purchase" | "adjustment">("harvest");
  const [msg, setMsg] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const res = await fetch("/api/farmer/inventory").then((r) => r.json());
      if (res.ok) {
        setBatches(res.data.batches ?? []);
        setMovements(res.data.movements ?? []);
        setLowStock(res.data.lowStockListings ?? []);
        setLiveStock(res.data.liveStock ?? []);
      }
    } finally {
      if (showSpinner) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      load(false);
    }, 15000);
    return () => clearInterval(timer);
  }, [autoRefresh, load]);

  async function addBatch(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    const targetId = listingId || listings[0]?._id;
    if (!targetId) {
      setMsg("Create a produce listing first before adding inventory.");
      return;
    }
    const res = await fetch("/api/farmer/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId: targetId, quantity, batchSource }),
    });
    if (res.ok) {
      setMsg("New inventory batch added and live stock updated.");
      load();
    }
  }

  async function adjustBatch(batchId: string, adjustmentType: "wastage" | "damaged" | "adjustment_in", qty: number, reason: string) {
    await fetch("/api/farmer/inventory", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        batchId,
        adjustmentType,
        quantity: qty,
        reason,
      }),
    });
    load();
  }

  const totalAvailable = liveStock.reduce((s, i) => s + (i.availableQuantity || 0), 0);
  const totalReserved = liveStock.reduce((s, i) => s + (i.reservedQuantity || 0), 0);
  const totalWastage = batches.reduce((s, b) => s + (b.wastageQuantity || 0) + (b.damagedQuantity || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#242B28]">Live Stock & Inventory Management</h2>
          <p className="text-xs text-[#777F79]">
            Monitor real-time produce availability, reserved order stock, batches, and wastage.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              autoRefresh
                ? "border-emerald-200 bg-emerald-50 text-[#183C36]"
                : "border-[#E4E0D7] bg-white text-[#777F79]"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${autoRefresh ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
            {autoRefresh ? "Live Auto-Sync (15s)" : "Auto-Sync Off"}
          </button>
          <button
            type="button"
            onClick={() => load(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E0D7] bg-white px-3 py-1.5 text-xs font-semibold text-[#242B28] hover:bg-[#F4F0E7]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} /> Refresh
          </button>
          <a
            href="/api/farmer/inventory/export"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#183C36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#132f2a]"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
          <div className="text-xs text-[#777F79]">Live Available Stock</div>
          <div className="mt-1 text-2xl font-bold text-[#183C36]">{totalAvailable}</div>
        </div>
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
          <div className="text-xs text-[#777F79]">Reserved in Orders</div>
          <div className="mt-1 text-2xl font-bold text-[#E18B48]">{totalReserved}</div>
        </div>
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
          <div className="text-xs text-[#777F79]">Low-Stock Items</div>
          <div className="mt-1 text-2xl font-bold text-amber-600">{lowStock.length}</div>
        </div>
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
          <div className="text-xs text-[#777F79]">Total Wastage / Loss</div>
          <div className="mt-1 text-2xl font-bold text-[#242B28]">{totalWastage}</div>
        </div>
      </div>

      {lowStock.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <span>Low-Stock Alerts ({lowStock.length})</span>
          </div>
          <div className="mt-1 flex flex-wrap gap-3">
            {lowStock.map((l) => (
              <span key={l._id}>
                {l.title}: <strong>{l.availableQuantity}</strong> {l.sellingUnit} left
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Live Stock Monitor */}
      <div className="rounded-xl border border-[#E4E0D7] bg-white p-4 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
          <PackageCheck className="h-4 w-4 text-[#183C36]" /> Live Stock by Produce Listing ({liveStock.length})
        </h3>
        {liveStock.length === 0 ? (
          <p className="text-xs text-[#777F79]">No produce listings yet. Create a listing in My Listings to track live stock.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {liveStock.map((item) => {
              const denom = Math.max(item.initialQuantity || 0, item.availableQuantity || 0, 1);
              const pct = Math.min(100, Math.round(((item.availableQuantity || 0) / denom) * 100));
              const isLow = item.availableQuantity <= 15 && item.availableQuantity > 0;
              const isOut = item.availableQuantity <= 0;
              return (
                <div key={item._id} className="rounded-xl border border-[#E4E0D7] bg-[#F4F0E7]/40 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#242B28]">{item.title}</div>
                      <div className="text-[11px] text-[#777F79]">
                        {item.variety ? `${item.variety} · ` : ""}₹{item.pricePerUnit}/{item.sellingUnit}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                        isOut
                          ? "bg-red-100 text-red-700"
                          : isLow
                            ? "bg-amber-100 text-amber-700"
                            : "bg-emerald-100 text-[#183C36]"
                      }`}
                    >
                      {isOut ? "Out of Stock" : isLow ? "Low Stock" : item.status}
                    </span>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-semibold text-[#183C36]">
                        {item.availableQuantity} {item.sellingUnit} live
                      </span>
                      <span className="text-[#777F79]">
                        Reserved: {item.reservedQuantity || 0} {item.sellingUnit}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E4E0D7]">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isOut ? "bg-red-500" : isLow ? "bg-[#E18B48]" : "bg-[#183C36]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setListingId(item._id)}
                    className="w-full rounded-lg border border-[#E4E0D7] bg-white py-1.5 text-xs font-semibold text-[#183C36] hover:bg-[#F4F0E7]"
                  >
                    + Select to Restock
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {msg && <div className="rounded-lg bg-[#F4F0E7] p-3 text-xs text-[#183C36]">{msg}</div>}

      {/* Add Batch Form */}
      <form onSubmit={addBatch} className="flex flex-wrap items-end gap-3 rounded-xl border border-[#E4E0D7] bg-white p-4">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-[#777F79]">Produce Listing</label>
          <select
            value={listingId || listings[0]?._id || ""}
            onChange={(e) => setListingId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm bg-white"
          >
            {listings.map((l) => (
              <option key={l._id} value={l._id}>{l.title}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#777F79]">Source</label>
          <select
            value={batchSource}
            onChange={(e) => setBatchSource(e.target.value as "harvest" | "purchase" | "adjustment")}
            className="mt-1 rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm bg-white"
          >
            <option value="harvest">Harvest</option>
            <option value="purchase">Purchase</option>
            <option value="adjustment">Adjustment</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[#777F79]">Batch Quantity</label>
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="mt-1 w-32 rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-[#183C36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#132f2a]"
        >
          Add Batch
        </button>
      </form>

      {/* Batches & Stock Movements */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-[#777F79]">Batches ({batches.length})</h3>
          {batches.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white p-6 text-center text-xs text-[#777F79]">
              No inventory batches yet. Add a batch above to start tracking stock.
            </div>
          ) : (
            batches.map((b) => (
              <div key={b._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E0D7] bg-white p-3.5 text-xs">
                <div>
                  <div className="font-bold text-[#242B28]">
                    {b.batchNumber} • {b.listingId?.title}
                  </div>
                  <div className="text-[#777F79]">
                    Avail: {b.availableQuantity}/{b.totalQuantity} {b.sellingUnit} • Wastage: {b.wastageQuantity}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustBatch(b._id, "adjustment_in", 5, "Quick restock +5")}
                    className="rounded-lg border border-[#E4E0D7] px-2.5 py-1 font-semibold text-[#183C36] hover:bg-[#F4F0E7]"
                  >
                    +5 Stock
                  </button>
                  {b.availableQuantity > 0 && (
                    <button
                      type="button"
                      onClick={() => adjustBatch(b._id, "wastage", 1, "Spoilage / grading loss")}
                      className="rounded-lg border border-amber-200 px-2.5 py-1 font-semibold text-amber-700 hover:bg-amber-50"
                    >
                      -1 Wastage
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-bold text-[#777F79]">Recent Stock Movements</h3>
          {movements.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white p-6 text-center text-xs text-[#777F79]">
              No stock movements recorded yet.
            </div>
          ) : (
            movements.slice(0, 10).map((m) => (
              <div key={m._id} className="rounded-xl border border-[#E4E0D7] bg-white p-3 text-xs">
                <div className="flex justify-between font-semibold text-[#242B28]">
                  <span className="capitalize">{m.movementType.replace(/_/g, " ")}</span>
                  <span>{m.previousQuantity} → {m.newQuantity}</span>
                </div>
                <div className="text-[#777F79]">{m.listingId?.title} • {m.reason}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function FarmerHarvestTab({ listings }: { listings: { _id: string; title: string }[] }) {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [cropName, setCropName] = useState("");
  const [plannedHarvestDate, setPlannedHarvestDate] = useState(new Date().toISOString().slice(0, 10));
  const [estimatedQuantity, setEstimatedQuantity] = useState(100);
  const sellingUnit = "kg";
  const [targetListingId, setTargetListingId] = useState(listings[0]?._id || "");

  const load = useCallback(async () => {
    const res = await fetch("/api/farmer/harvest-plans").then((r) => r.json());
    if (res.ok) setPlans(res.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createPlan(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/farmer/harvest-plans", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cropName,
        plannedHarvestDate,
        estimatedQuantity,
        sellingUnit,
        listingId: targetListingId || listings[0]?._id,
      }),
    });
    if (res.ok) {
      setCropName("");
      load();
    }
  }

  async function updatePlan(planId: string, action: "complete" | "delay" | "convert_to_inventory") {
    await fetch("/api/farmer/harvest-plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        planId,
        action,
        listingId: targetListingId || listings[0]?._id,
      }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={createPlan} className="grid grid-cols-1 gap-3 rounded-xl border border-[#E4E0D7] bg-white p-4 sm:grid-cols-5">
        <input
          type="text"
          required
          placeholder="Crop Name"
          value={cropName}
          onChange={(e) => setCropName(e.target.value)}
          className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
        />
        <input
          type="date"
          required
          value={plannedHarvestDate}
          onChange={(e) => setPlannedHarvestDate(e.target.value)}
          className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
        />
        <input
          type="number"
          min={1}
          required
          value={estimatedQuantity}
          onChange={(e) => setEstimatedQuantity(Number(e.target.value))}
          className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
        />
        <select
          value={targetListingId || listings[0]?._id || ""}
          onChange={(e) => setTargetListingId(e.target.value)}
          className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
        >
          {listings.map((l) => (
            <option key={l._id} value={l._id}>{l.title}</option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-lg bg-[#183C36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#183C36]"
        >
          Plan Harvest
        </button>
      </form>

      <div className="space-y-3">
        {plans.map((p) => (
          <div key={p._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E0D7] bg-white p-4 text-sm">
            <div>
              <div className="flex items-center gap-2 font-bold text-[#242B28]">
                <Calendar className="h-4 w-4 text-[#183C36]" />
                <span>{p.cropName}</span>
                <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 text-xs capitalize">{p.status}</span>
              </div>
              <div className="text-xs text-[#777F79]">
                Planned: {new Date(p.plannedHarvestDate).toLocaleDateString()} • Est: {p.estimatedQuantity} {p.sellingUnit}
                {p.actualQuantity ? ` • Actual: ${p.actualQuantity} ${p.sellingUnit}` : ""}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {p.status === "planned" && (
                <>
                  <button
                    onClick={() => updatePlan(p._id, "complete")}
                    className="rounded-lg bg-[#183C36] px-3 py-1 text-xs font-semibold text-white"
                  >
                    Mark Harvested
                  </button>
                  <button
                    onClick={() => updatePlan(p._id, "delay")}
                    className="rounded-lg border border-amber-300 px-3 py-1 text-xs font-semibold text-amber-700"
                  >
                    Delay
                  </button>
                </>
              )}
              {p.status === "harvested" && !p.hasBeenConvertedToInventory && (
                <button
                  onClick={() => updatePlan(p._id, "convert_to_inventory")}
                  className="rounded-lg bg-[#183C36] px-3 py-1 text-xs font-semibold text-white"
                >
                  Convert to Inventory Batch
                </button>
              )}
              {p.hasBeenConvertedToInventory && (
                <span className="text-xs font-semibold text-[#183C36]">Converted to Stock</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FarmerPickupSlotsTab({ orders }: { orders: { _id: string; orderNumber: string; status: string }[] }) {
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [slotDate, setSlotDate] = useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("11:00");
  const [location, setLocation] = useState("Farm Gate 1");
  const district = "Coimbatore";
  const [maxCapacity, setMaxCapacity] = useState(10);

  const [selectedOrderId, setSelectedOrderId] = useState(orders[0]?._id || "");
  const [otpInput, setOtpInput] = useState("");
  const [qrResult, setQrResult] = useState<{ qrCodeData?: string; verificationCode?: string } | null>(null);
  const [msg, setMsg] = useState("");
  const [slotMsg, setSlotMsg] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/farmer/pickup-slots").then((r) => r.json());
    if (res.ok) setSlots(res.data ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createSlot(e: FormEvent) {
    e.preventDefault();
    setSlotMsg("");
    const res = await fetch("/api/farmer/pickup-slots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotDate, startTime, endTime, location, district, maxCapacity }),
    });
    const json = await res.json();
    if (res.ok) {
      setSlotMsg("Pickup slot added.");
      load();
    } else {
      setSlotMsg(json.error || "Could not create pickup slot.");
    }
  }

  async function toggleSlot(slotId: string, isActive: boolean) {
    const res = await fetch("/api/farmer/pickup-slots", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotId, isActive: !isActive }),
    });
    if (res.ok) load();
  }

  async function generateQr() {
    const id = selectedOrderId || orders[0]?._id;
    if (!id) {
      setMsg("No order selected.");
      return;
    }
    const res = await fetch("/api/farmer/pickup-verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: id }),
    });
    const json = await res.json();
    if (json.ok) {
      setQrResult(json.data);
      setMsg("Generated one-time pickup QR & OTP.");
    } else {
      setMsg(json.error || "Failed to generate QR/OTP.");
    }
  }

  async function verifyOtp(e: FormEvent) {
    e.preventDefault();
    const id = selectedOrderId || orders[0]?._id;
    if (!id) {
      setMsg("No order selected.");
      return;
    }
    const res = await fetch("/api/farmer/pickup-verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: id, verificationCode: otpInput }),
    });
    const json = await res.json();
    setMsg(json.ok ? "Pickup verified! Order marked collected." : json.error || "Invalid code.");
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-base font-bold text-[#242B28]">Farm-Gate Pickup Slots & OTP Verification</h3>
        <p className="text-xs text-[#777F79]">
          Configure available farm pickup windows for buyers and verify order collection using QR/OTP.
        </p>
      </div>

      {slotMsg && <div className="rounded-lg bg-[#F4F0E7] p-2.5 text-xs text-[#183C36]">{slotMsg}</div>}

      <form onSubmit={createSlot} className="grid grid-cols-1 gap-3 rounded-xl border border-[#E4E0D7] bg-white p-4 sm:grid-cols-6 items-end">
        <div>
          <label className="block text-[11px] font-medium text-[#777F79] mb-1">Slot Date</label>
          <input type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-2.5 py-2 text-xs" />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[#777F79] mb-1">Start (HH:MM)</label>
          <input type="text" value={startTime} onChange={(e) => setStartTime(e.target.value)} placeholder="08:00" className="w-full rounded-lg border border-[#E4E0D7] px-2.5 py-2 text-xs" />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[#777F79] mb-1">End (HH:MM)</label>
          <input type="text" value={endTime} onChange={(e) => setEndTime(e.target.value)} placeholder="11:00" className="w-full rounded-lg border border-[#E4E0D7] px-2.5 py-2 text-xs" />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[#777F79] mb-1">Pickup Gate</label>
          <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Farm Gate 1" className="w-full rounded-lg border border-[#E4E0D7] px-2.5 py-2 text-xs" />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-[#777F79] mb-1">Max Capacity</label>
          <input type="number" min={1} value={maxCapacity} onChange={(e) => setMaxCapacity(Number(e.target.value))} className="w-full rounded-lg border border-[#E4E0D7] px-2.5 py-2 text-xs" />
        </div>
        <button type="submit" className="rounded-lg bg-[#183C36] px-3 py-2 text-xs font-semibold text-white hover:bg-[#132f2a]">
          Add Pickup Slot
        </button>
      </form>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-[#777F79]">Configured Slots ({slots.length})</h3>
          {slots.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white p-6 text-center text-xs text-[#777F79]">
              No pickup slots configured yet. Add a slot above so buyers can book pickup times.
            </div>
          ) : (
            slots.map((s) => (
              <div key={s._id} className="flex items-center justify-between gap-2 rounded-xl border border-[#E4E0D7] bg-white p-3 text-xs">
                <div>
                  <div className="font-semibold text-[#242B28]">
                    {new Date(s.slotDate).toLocaleDateString()} ({s.startTime}–{s.endTime})
                  </div>
                  <div className="text-[#777F79]">{s.location}, {s.district}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 font-semibold text-[#183C36]">
                    {s.bookedCount}/{s.maxCapacity} booked
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleSlot(s._id, s.isActive)}
                    className={`rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                      s.isActive
                        ? "border-emerald-200 bg-emerald-50 text-[#183C36]"
                        : "border-[#E4E0D7] bg-[#F4F0E7] text-[#777F79]"
                    }`}
                  >
                    {s.isActive ? "Active" : "Paused"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
            <QrCode className="h-4 w-4 text-[#183C36]" /> Order Pickup QR & One-Time OTP Verification
          </h3>
          {msg && <div className="rounded-lg bg-[#F4F0E7] p-2 text-xs text-[#183C36]">{msg}</div>}
          {orders.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#E4E0D7] bg-[#F4F0E7]/40 p-4 text-center text-xs text-[#777F79]">
              No confirmed orders available for pickup verification yet.
            </div>
          ) : (
            <>
              <div className="flex gap-2">
                <select
                  value={selectedOrderId || orders[0]?._id || ""}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="flex-1 rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs bg-white"
                >
                  {orders.map((o) => (
                    <option key={o._id} value={o._id}>{o.orderNumber} ({o.status})</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={generateQr}
                  className="rounded-lg bg-[#183C36] px-3 py-2 text-xs font-semibold text-white hover:bg-[#132f2a]"
                >
                  Generate QR/OTP
                </button>
              </div>
              {qrResult?.qrCodeData && (
                <div className="flex items-center gap-4 rounded-lg bg-[#F4F0E7] p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qrResult.qrCodeData} alt="Pickup QR" className="h-24 w-24 rounded border bg-white" />
                  <div className="text-xs">
                    <div className="text-[#777F79]">One-Time Pickup Code:</div>
                    <div className="text-xl font-bold tracking-widest text-[#183C36]">{qrResult.verificationCode}</div>
                  </div>
                </div>
              )}
              <form onSubmit={verifyOtp} className="flex gap-2">
                <input
                  type="text"
                  required
                  placeholder="Enter 6-digit OTP to verify collection"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  className="flex-1 rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs"
                />
                <button type="submit" className="rounded-lg border border-[#183C36] px-3 py-2 text-xs font-semibold text-[#183C36] hover:bg-[#F4F0E7]">
                  Verify Collection
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export function FarmerFinanceTab() {
  const [summary, setSummary] = useState<{
    realizedRevenue: number;
    confirmedPayments: number;
    outstandingPayments: number;
    totalExpenses: number;
    estimatedProfit: number;
  }>({
    realizedRevenue: 0,
    confirmedPayments: 0,
    outstandingPayments: 0,
    totalExpenses: 0,
    estimatedProfit: 0,
  });
  const [expenses, setExpenses] = useState<ExpenseItem[]>([]);
  const [category, setCategory] = useState("seeds");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState(500);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/farmer/finance").then((r) => r.json());
      if (res.ok && res.data) {
        if (res.data.summary) setSummary(res.data.summary);
        setExpenses(res.data.expenses ?? []);
      }
    } catch {
      setMsg("Could not load financial summary.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addExpense(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/farmer/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, description, amount }),
    });
    const json = await res.json();
    if (res.ok) {
      setDescription("");
      setMsg("Expense recorded.");
      load();
    } else {
      setMsg(json.error || "Could not record expense.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-[#242B28]">Sales, Expenses & Profit Ledger</h2>
        <a
          href="/api/farmer/finance?format=pdf"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#183C36] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#132f2a]"
        >
          <FileText className="h-3.5 w-3.5" /> Download PDF Sales Report
        </a>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
          <div className="text-xs text-[#777F79]">Realized Revenue</div>
          <div className="mt-1 text-xl font-bold text-[#242B28]">₹{summary.realizedRevenue.toFixed(0)}</div>
        </div>
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
          <div className="text-xs text-[#777F79]">Confirmed Payments</div>
          <div className="mt-1 text-xl font-bold text-[#183C36]">₹{summary.confirmedPayments.toFixed(0)}</div>
        </div>
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
          <div className="text-xs text-[#777F79]">Recorded Expenses</div>
          <div className="mt-1 text-xl font-bold text-amber-700">₹{summary.totalExpenses.toFixed(0)}</div>
        </div>
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
          <div className="text-xs text-[#777F79]">Estimated Profit</div>
          <div className="mt-1 text-xl font-bold text-[#242B28]">₹{summary.estimatedProfit.toFixed(0)}</div>
        </div>
      </div>

      {msg && <div className="rounded-lg bg-[#F4F0E7] p-2.5 text-xs text-[#183C36]">{msg}</div>}

      <form onSubmit={addExpense} className="grid grid-cols-1 gap-3 rounded-xl border border-[#E4E0D7] bg-white p-4 sm:grid-cols-4">
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm bg-white">
          {["seeds", "fertilizer", "pesticides", "labor", "irrigation", "equipment", "transport", "packaging", "other"].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input type="text" required placeholder="Expense description" value={description} onChange={(e) => setDescription(e.target.value)} className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
        <input type="number" min={1} required value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-[#183C36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#132f2a]">Record Expense</button>
      </form>

      <div className="space-y-2">
        {expenses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white p-6 text-center text-xs text-[#777F79]">
            No expenses recorded yet. Use the form above to log farm expenses.
          </div>
        ) : (
          expenses.map((ex) => (
            <div key={ex._id} className="flex justify-between rounded-xl border border-[#E4E0D7] bg-white p-3 text-xs">
              <span><strong className="capitalize">{ex.category}:</strong> {ex.description}</span>
              <span className="font-bold text-[#242B28]">₹{ex.amount}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

interface ConversationItem {
  _id: string;
  subject?: string;
  lastMessage?: string;
  lastMessageAt?: string;
  participants: { _id: string; name: string; role?: string }[];
}

interface ThreadMessage {
  _id: string;
  senderId?: { _id: string; name: string; role?: string };
  senderRole?: string;
  content: string;
  createdAt: string;
}

export function CommunicationSupportTab() {
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeConvId, setActiveConvId] = useState<string>("");
  const [threadMessages, setThreadMessages] = useState<ThreadMessage[]>([]);
  const [replyText, setReplyText] = useState("");
  const [tickets, setTickets] = useState<{ _id: string; ticketNumber: string; subject: string; status: string }[]>([]);
  const [notifications, setNotifications] = useState<{ _id: string; title: string; message: string; isRead: boolean }[]>([]);
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("other");
  const [description, setDescription] = useState("");
  const [ticketMsg, setTicketMsg] = useState("");

  const loadThread = useCallback(async (conversationId: string) => {
    const res = await fetch(`/api/messages?conversationId=${conversationId}`).then((r) => r.json());
    if (res.ok && res.data?.messages) {
      setThreadMessages(res.data.messages);
    }
  }, []);

  const load = useCallback(async () => {
    const [mRes, tRes, nRes] = await Promise.all([
      fetch("/api/messages").then((r) => r.json()),
      fetch("/api/support").then((r) => r.json()),
      fetch("/api/notifications").then((r) => r.json()),
    ]);
    if (mRes.ok && Array.isArray(mRes.data)) {
      setConversations(mRes.data);
      if (mRes.data.length > 0 && !activeConvId) {
        const firstId = mRes.data[0]._id;
        setActiveConvId(firstId);
        loadThread(firstId);
      }
    }
    if (tRes.ok) setTickets(tRes.data);
    if (nRes.ok) setNotifications(nRes.data.notifications);
  }, [activeConvId, loadThread]);

  useEffect(() => {
    load();
  }, [load]);

  async function sendReply(e: FormEvent) {
    e.preventDefault();
    if (!replyText.trim() || !activeConvId) return;
    const activeConv = conversations.find((c) => c._id === activeConvId);
    const recipient = activeConv?.participants.find((p) => p.role !== "farmer") || activeConv?.participants[0];
    if (!recipient?._id) return;

    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipientId: recipient._id,
        subject: activeConv?.subject || "Produce Enquiry",
        body: replyText.trim(),
      }),
    });
    if (res.ok) {
      setReplyText("");
      await loadThread(activeConvId);
      load();
    }
  }

  async function submitTicket(e: FormEvent) {
    e.preventDefault();
    setTicketMsg("");
    const res = await fetch("/api/support", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject, description, category }),
    });
    const json = await res.json();
    if (res.ok) {
      setSubject("");
      setDescription("");
      setTicketMsg("Support ticket submitted successfully!");
      load();
    } else {
      setTicketMsg(json.error || "Could not submit ticket.");
    }
  }

  async function markAllNotificationsRead() {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (res.ok) load();
  }

  return (
    <div className="space-y-6">
      {/* Buyer-Farmer Direct Conversations */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E4E0D7] bg-white p-4 lg:grid-cols-3">
        <div className="space-y-2 border-b border-[#E4E0D7] pb-3 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-4">
          <h3 className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
            <MessageSquare className="h-4 w-4 text-[#183C36]" /> Buyer Conversations ({conversations.length})
          </h3>
          {conversations.length === 0 ? (
            <p className="text-xs text-[#777F79]">No direct buyer conversations yet.</p>
          ) : (
            <div className="space-y-1.5">
              {conversations.map((conv) => {
                const other = conv.participants.find((p) => p.role !== "farmer") || conv.participants[0];
                const isSelected = conv._id === activeConvId;
                return (
                  <button
                    key={conv._id}
                    type="button"
                    onClick={() => {
                      setActiveConvId(conv._id);
                      loadThread(conv._id);
                    }}
                    className={`w-full rounded-lg border p-2.5 text-left text-xs transition ${
                      isSelected
                        ? "border-[#183C36] bg-[#183C36]/5"
                        : "border-[#E4E0D7] bg-[#F4F0E7]/50 hover:bg-[#F4F0E7]"
                    }`}
                  >
                    <div className="font-semibold text-[#242B28]">{other?.name || "Buyer"}</div>
                    <div className="truncate text-[11px] text-[#777F79]">{conv.lastMessage || conv.subject || "Produce Enquiry"}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between space-y-3 lg:col-span-2">
          <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
            {threadMessages.length === 0 ? (
              <p className="text-xs text-[#777F79]">Select a conversation to view messages.</p>
            ) : (
              threadMessages.map((m) => {
                const isFarmer = m.senderRole === "farmer";
                return (
                  <div
                    key={m._id}
                    className={`rounded-lg px-3 py-2 text-xs ${
                      isFarmer ? "ml-8 bg-[#183C36] text-white" : "mr-8 bg-[#F4F0E7] text-[#242B28]"
                    }`}
                  >
                    <div className="mb-0.5 text-[10px] opacity-75">
                      {m.senderId?.name || m.senderRole || "User"}
                    </div>
                    <div>{m.content}</div>
                  </div>
                );
              })
            )}
          </div>
          {activeConvId && (
            <form onSubmit={sendReply} className="flex gap-2">
              <input
                type="text"
                placeholder="Write a reply to the buyer..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="flex-1 rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#E18B48] px-3 py-2 text-xs font-semibold text-white hover:bg-[#c97638]"
              >
                <Send className="h-3.5 w-3.5" /> Send
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Support Tickets & Notifications */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <form onSubmit={submitTicket} className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-4">
            <h3 className="text-sm font-bold text-[#242B28]">Create Support Ticket</h3>
            {ticketMsg && <div className="rounded-lg bg-[#F4F0E7] p-2.5 text-xs text-[#183C36]">{ticketMsg}</div>}
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm bg-white">
              <option value="order_issue">Order Issue</option>
              <option value="payment_issue">Payment Issue</option>
              <option value="listing_issue">Listing Issue</option>
              <option value="account_issue">Account Issue</option>
              <option value="technical">Technical</option>
              <option value="other">Other</option>
            </select>
            <input type="text" required minLength={3} placeholder="Subject (min 3 characters)" value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
            <textarea required minLength={5} rows={2} placeholder="Describe your issue (min 5 characters)..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
            <button type="submit" className="rounded-lg bg-[#183C36] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132f2a]">Submit Ticket</button>
          </form>

          <div className="space-y-2">
            {tickets.map((t) => (
              <div key={t._id} className="flex justify-between rounded-xl border border-[#E4E0D7] bg-white p-3 text-xs">
                <span><strong>{t.ticketNumber}</strong> — {t.subject}</span>
                <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 capitalize">{t.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-[#E4E0D7] bg-white p-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
              <Bell className="h-4 w-4 text-[#183C36]" /> Notifications ({notifications.length})
            </h3>
            {notifications.some((n) => !n.isRead) && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="text-xs font-semibold text-[#183C36] hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-[#777F79]">No notifications yet.</p>
          ) : (
            notifications.map((n) => (
              <div key={n._id} className="rounded-lg border border-[#E4E0D7] bg-[#F4F0E7] p-3 text-xs">
                <div className="font-semibold text-[#242B28]">{n.title}</div>
                <div className="text-[#777F79]">{n.message}</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
