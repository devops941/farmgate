"use client";

import { useEffect, useState, useCallback, FormEvent } from "react";
import { ShieldCheck, FileText, Settings, AlertCircle } from "lucide-react";

export function AdminVerificationsTab() {
  const [requests, setRequests] = useState<{ _id: string; status: string; farmerNotes?: string; farmerId?: { name: string; email: string }; farmId?: { farmName?: string; name?: string; district?: string } }[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/verifications").then((r) => r.json());
      if (res.ok) {
        setRequests(res.data);
      } else {
        setError(res.error || "Failed to load verification requests.");
      }
    } catch {
      setError("Unable to load verification requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(verificationId: string, action: "approve" | "reject" | "revoke") {
    await fetch("/api/admin/verifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verificationId, action }),
    });
    load();
  }

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          {error}
        </div>
      )}
      {loading ? (
        <div className="rounded-xl border border-[#E4E0D7] bg-white py-12 text-center text-sm text-[#777F79]">
          Loading verification requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E4E0D7] bg-white py-12 text-center text-sm text-[#777F79]">
          No farmer verification requests in queue.
        </div>
      ) : (
        requests.map((r) => (
          <div key={r._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E0D7] bg-white p-4 text-xs">
            <div>
              <div className="flex items-center gap-1.5 font-bold text-[#242B28]">
                <ShieldCheck className="h-4 w-4 text-[#183C36]" />
                <span>{r.farmerId?.name || "Farmer"} ({r.farmId?.farmName || r.farmId?.name || "Farm"})</span>
              </div>
              <div className="text-[#777F79]">{r.farmerId?.email} {r.farmId?.district ? `• ${r.farmId.district}` : ""}</div>
              {r.farmerNotes && <div className="mt-1 text-[#777F79]">{r.farmerNotes}</div>}
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 font-semibold capitalize">{r.status.replace(/_/g, " ")}</span>
              {(r.status === "pending" || r.status === "under_review" || r.status === "info_requested") && (
                <>
                  <button onClick={() => act(r._id, "approve")} className="rounded-lg bg-[#183C36] px-3 py-1 font-semibold text-white">Approve</button>
                  <button onClick={() => act(r._id, "reject")} className="rounded-lg border border-red-200 px-3 py-1 font-semibold text-red-600">Reject</button>
                </>
              )}
              {r.status === "approved" && (
                <button onClick={() => act(r._id, "revoke")} className="rounded-lg border border-amber-200 px-3 py-1 font-semibold text-amber-700">Revoke</button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export function AdminFinanceTab() {
  const [summary, setSummary] = useState<{ grossMarketplaceSales: number; verifiedTotal: number; pendingPaymentsCount: number } | null>(null);
  const [payments, setPayments] = useState<{ _id: string; paymentMethod: string; amount: number; paymentStatus?: string; status?: string; orderId?: { orderNumber: string }; buyerId?: { name: string } }[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/finance").then((r) => r.json());
    if (res.ok) {
      setSummary(res.data.summary);
      setPayments(res.data.payments);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function verifyPayment(paymentId: string, status: "verified" | "rejected") {
    await fetch("/api/admin/finance", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentId, status }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-[#242B28]">Financial & Payment Verification</h2>
        <a href="/api/admin/finance?format=pdf" className="inline-flex items-center gap-1.5 rounded-lg bg-[#183C36] px-3 py-1.5 text-xs font-semibold text-white">
          <FileText className="h-3.5 w-3.5" /> Export Financial PDF
        </a>
      </div>

      {summary && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
            <div className="text-xs text-[#777F79]">Gross Marketplace Sales</div>
            <div className="mt-1 text-xl font-bold text-[#242B28]">₹{summary.grossMarketplaceSales.toFixed(2)}</div>
          </div>
          <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
            <div className="text-xs text-[#777F79]">Verified Payments</div>
            <div className="mt-1 text-xl font-bold text-[#183C36]">₹{summary.verifiedTotal.toFixed(2)}</div>
          </div>
          <div className="rounded-xl border border-[#E4E0D7] bg-white p-4">
            <div className="text-xs text-[#777F79]">Pending Payment Reviews</div>
            <div className="mt-1 text-xl font-bold text-amber-700">{summary.pendingPaymentsCount}</div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {payments.map((p) => {
          const pStatus = p.paymentStatus ?? p.status ?? "pending";
          return (
            <div key={p._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E4E0D7] bg-white p-3 text-xs">
              <span><strong>{p.orderId?.orderNumber}</strong> • {p.buyerId?.name} • {p.paymentMethod.replace(/_/g, " ")} • ₹{p.amount}</span>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 capitalize">{pStatus}</span>
                {pStatus === "submitted" && (
                  <>
                    <button onClick={() => verifyPayment(p._id, "verified")} className="rounded-lg bg-[#183C36] px-2.5 py-1 font-semibold text-white">Verify</button>
                    <button onClick={() => verifyPayment(p._id, "rejected")} className="rounded-lg border border-red-200 px-2.5 py-1 font-semibold text-red-600">Reject</button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminDisputesTab() {
  const [disputes, setDisputes] = useState<{ _id: string; disputeNumber: string; disputeType?: string; reason?: string; status: string; orderId?: { orderNumber: string } }[]>([]);
  const [tickets, setTickets] = useState<{ _id: string; ticketNumber: string; subject: string; status: string }[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/disputes").then((r) => r.json());
    if (res.ok) {
      setDisputes(res.data.disputes);
      setTickets(res.data.tickets);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function resolve(kind: "dispute" | "ticket", id: string, status: string) {
    await fetch("/api/admin/disputes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, status }),
    });
    load();
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#242B28]">
          <AlertCircle className="h-4 w-4 text-red-600" /> Order Disputes ({disputes.length})
        </h3>
        {disputes.map((d) => (
          <div key={d._id} className="flex items-center justify-between rounded-xl border border-[#E4E0D7] bg-white p-3 text-xs">
            <span><strong>{d.disputeNumber}</strong> ({d.orderId?.orderNumber}) • {(d.disputeType || d.reason || "other").replace(/_/g, " ")}</span>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 capitalize">{d.status.replace(/_/g, " ")}</span>
              {(d.status === "open" ||
                d.status === "under_review" ||
                d.status === "awaiting_evidence" ||
                d.status === "escalated") && (
                <button onClick={() => resolve("dispute", d._id, "resolved_mutual")} className="rounded-lg bg-[#183C36] px-2.5 py-1 font-semibold text-white">Resolve</button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#242B28]">Support Tickets ({tickets.length})</h3>
        {tickets.map((t) => (
          <div key={t._id} className="flex items-center justify-between rounded-xl border border-[#E4E0D7] bg-white p-3 text-xs">
            <span><strong>{t.ticketNumber}</strong> • {t.subject}</span>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#F4F0E7] px-2.5 py-0.5 capitalize">{t.status.replace(/_/g, " ")}</span>
              {t.status !== "resolved" && t.status !== "closed" && (
                <button onClick={() => resolve("ticket", t._id, "resolved")} className="rounded-lg bg-[#183C36] px-2.5 py-1 font-semibold text-white">Resolve</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminSettingsAuditTab() {
  const [platformName, setPlatformName] = useState("FarmGate Connect");
  const [defaultCurrency, setDefaultCurrency] = useState("INR");
  const [cancellationWindowHours, setCancellationWindowHours] = useState(24);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [announcementBanner, setAnnouncementBanner] = useState("");
  const [logs, setLogs] = useState<{ _id: string; action: string; entityType: string; entityIdentifier?: string; actorEmail?: string; description?: string; createdAt: string }[]>([]);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/settings").then((r) => r.json());
    if (res.ok) {
      setPlatformName(res.data.settings.platformName || "FarmGate Connect");
      setDefaultCurrency(res.data.settings.defaultCurrency || "INR");
      setCancellationWindowHours(res.data.settings.cancellationWindowHours || 24);
      setMaintenanceMode(Boolean(res.data.settings.maintenanceMode));
      setAnnouncementBanner(res.data.settings.announcementBanner || "");
      setLogs(res.data.auditLogs);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    setMsg("");
    setError("");
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platformName,
        defaultCurrency,
        cancellationWindowHours,
        maintenanceMode,
        announcementBanner,
      }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      setMsg("System settings saved and logged.");
      load();
    } else {
      setError(data.error || "Failed to save settings.");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <form onSubmit={saveSettings} className="space-y-3 rounded-xl border border-[#E4E0D7] bg-white p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#242B28]">
          <Settings className="h-4 w-4 text-[#183C36]" /> Platform Settings
        </h3>
        {msg && <div className="rounded-lg bg-[#F4F0E7] p-2 text-xs text-[#183C36]">{msg}</div>}
        {error && <div className="rounded-lg bg-red-50 p-2 text-xs text-red-700">{error}</div>}
        <div>
          <label className="mb-1 block text-xs font-medium text-[#777F79]">Platform Name</label>
          <input type="text" value={platformName} onChange={(e) => setPlatformName(e.target.value)} placeholder="Platform Name" className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#777F79]">Default Currency</label>
            <input type="text" value={defaultCurrency} onChange={(e) => setDefaultCurrency(e.target.value)} placeholder="Currency" className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#777F79]">Cancel Window (Hours)</label>
            <input type="number" min={1} value={cancellationWindowHours} onChange={(e) => setCancellationWindowHours(Number(e.target.value))} placeholder="Cancel Window (hrs)" className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#777F79]">Announcement Banner</label>
          <input type="text" value={announcementBanner} onChange={(e) => setAnnouncementBanner(e.target.value)} placeholder="Marketplace announcement banner..." className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm" />
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-[#242B28]">
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="h-4 w-4 rounded border-[#E4E0D7] accent-[#183C36]"
          />
          Enable Maintenance Mode
        </label>
        <button type="submit" className="rounded-lg bg-[#183C36] px-4 py-2 text-xs font-semibold text-white">Save Settings</button>
      </form>

      <div className="space-y-2 rounded-xl border border-[#E4E0D7] bg-white p-5">
        <h3 className="text-sm font-bold text-[#242B28]">Recent Audit Logs ({logs.length})</h3>
        <div className="max-h-72 space-y-2 overflow-y-auto">
          {logs.map((l) => (
            <div key={l._id} className="rounded-lg border border-[#E4E0D7] bg-[#F4F0E7] p-2.5 text-xs">
              <div className="flex justify-between font-semibold text-[#242B28]">
                <span>{l.action} ({l.entityType})</span>
                <span className="text-[#777F79]">{new Date(l.createdAt).toLocaleString()}</span>
              </div>
              {(l.entityIdentifier || l.description || l.actorEmail) && (
                <div className="mt-0.5 text-[#777F79]">
                  {l.entityIdentifier || l.description}
                  {l.actorEmail ? ` • ${l.actorEmail}` : ""}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
