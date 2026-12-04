"use client";

import { useState, useEffect, useCallback, FormEvent } from "react";
import {
  MapPin,
  Ruler,
  Leaf,
  Camera,
  Award,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  Save,
  X,
} from "lucide-react";

// ------------------------------------------------------------------ types ---
interface Certification {
  _id?: string;
  name: string;
  issuedBy: string;
  validUntil: string;
  documentUrl: string;
}

interface FarmData {
  _id: string;
  farmName: string;
  description: string;
  district: string;
  state: string;
  postalCode: string;
  fullAddress: string;
  farmSize: number;
  farmSizeUnit: "acres" | "hectares" | "guntas" | "cents";
  farmingMethods: string[];
  photos: string[];
  certifications: Certification[];
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

type FarmingSizeUnit = "acres" | "hectares" | "guntas" | "cents";
type FarmingMethod = "organic" | "conventional" | "integrated" | "natural" | "biodynamic";

const FARMING_METHODS: FarmingMethod[] = [
  "organic",
  "conventional",
  "integrated",
  "natural",
  "biodynamic",
];
const FARM_SIZE_UNITS: FarmingSizeUnit[] = ["acres", "hectares", "guntas", "cents"];

const METHOD_LABELS: Record<FarmingMethod, string> = {
  organic: "Organic",
  conventional: "Conventional",
  integrated: "Integrated",
  natural: "Natural",
  biodynamic: "Biodynamic",
};

// --------------------------------------------------------- empty form state ---
const emptyForm = (): Omit<FarmData, "_id" | "isPrimary" | "createdAt" | "updatedAt"> => ({
  farmName: "",
  description: "",
  district: "",
  state: "Tamil Nadu",
  postalCode: "",
  fullAddress: "",
  farmSize: 0,
  farmSizeUnit: "acres",
  farmingMethods: [],
  photos: [],
  certifications: [],
});

// ---------------------------------------------------------- status helpers ---
function VerificationBadge({ status }: { status?: string }) {
  if (!status || status === "not_submitted") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F0E7] px-3 py-1 text-xs font-semibold text-[#777F79]">
        <Clock className="h-3.5 w-3.5" />
        Not Verified
      </span>
    );
  }
  if (status === "pending") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
        <Clock className="h-3.5 w-3.5" />
        Verification Pending
      </span>
    );
  }
  if (status === "approved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-[#183C36]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Verified Farm
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
        <XCircle className="h-3.5 w-3.5" />
        Verification Rejected
      </span>
    );
  }
  return null;
}

// ---------------------------------------------------------------- skeleton ---
function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200 ${className ?? ""}`} />;
}

// ================================================================= MAIN ======
export default function FarmProfileTab() {
  const [farm, setFarm] = useState<FarmData | null>(null);
  const [verificationStatus, setVerificationStatus] = useState<string>("not_submitted");
  const [verificationRequest, setVerificationRequest] = useState<{
    status?: string;
    rejectionReason?: string;
  } | null>(null);
  const [verificationNotes, setVerificationNotes] = useState("");
  const [submittingVerification, setSubmittingVerification] = useState(false);
  const [accountDefaults, setAccountDefaults] = useState<{
    farmName?: string;
    district?: string;
    fullAddress?: string;
  }>({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(emptyForm());
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [newCert, setNewCert] = useState<Certification>({
    name: "",
    issuedBy: "",
    validUntil: "",
    documentUrl: "",
  });
  const [showCertForm, setShowCertForm] = useState(false);

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(
    null
  );

  // ----------------------------------------------------------------- fetch ---
  const loadFarm = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/farmer/farm");
      const json = await res.json();
      if (json.ok && json.data.farm) {
        setFarm(json.data.farm);
        setVerificationStatus(json.data.verificationStatus ?? "not_submitted");
        setVerificationRequest(json.data.verificationRequest ?? null);
      } else {
        setFarm(null);
        setVerificationStatus(json.data?.verificationStatus ?? "not_submitted");
        setVerificationRequest(null);
        setAccountDefaults(json.data?.accountDefaults ?? {});
      }
    } catch {
      setFarm(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFarm();
  }, [loadFarm]);

  // -------------------------------------------------------- form population ---
  function startEdit() {
    if (!farm) return;
    setForm({
      farmName: farm.farmName,
      description: farm.description ?? "",
      district: farm.district,
      state: farm.state ?? "Tamil Nadu",
      postalCode: farm.postalCode ?? "",
      fullAddress: farm.fullAddress ?? "",
      farmSize: farm.farmSize ?? 0,
      farmSizeUnit: farm.farmSizeUnit ?? "acres",
      farmingMethods: farm.farmingMethods ?? [],
      photos: farm.photos ?? [],
      certifications: (farm.certifications ?? []).map((c) => ({
        ...c,
        validUntil: c.validUntil
          ? new Date(c.validUntil).toISOString().slice(0, 10)
          : "",
      })),
    });
    setEditing(true);
    setFeedback(null);
  }

  function startCreate() {
    setForm({
      ...emptyForm(),
      farmName: accountDefaults.farmName ?? "",
      district: accountDefaults.district ?? "",
      fullAddress: accountDefaults.fullAddress ?? "",
    });
    setCreating(true);
    setFeedback(null);
  }

  function cancelEdit() {
    setEditing(false);
    setCreating(false);
    setFeedback(null);
  }

  // -------------------------------------------------------------- helpers ---
  function toggleMethod(method: FarmingMethod) {
    setForm((prev) => ({
      ...prev,
      farmingMethods: prev.farmingMethods.includes(method)
        ? prev.farmingMethods.filter((m) => m !== method)
        : [...prev.farmingMethods, method],
    }));
  }

  function addPhoto() {
    const url = newPhotoUrl.trim();
    if (!url) return;
    if (form.photos.length >= 10) {
      setFeedback({ type: "error", msg: "Maximum 10 photos allowed" });
      return;
    }
    setForm((prev) => ({ ...prev, photos: [...prev.photos, url] }));
    setNewPhotoUrl("");
  }

  function removePhoto(idx: number) {
    setForm((prev) => ({
      ...prev,
      photos: prev.photos.filter((_, i) => i !== idx),
    }));
  }

  function addCertification() {
    if (!newCert.name.trim() || !newCert.issuedBy.trim() || !newCert.validUntil) {
      setFeedback({ type: "error", msg: "Please fill all certification fields" });
      return;
    }
    setForm((prev) => ({ ...prev, certifications: [...prev.certifications, { ...newCert }] }));
    setNewCert({ name: "", issuedBy: "", validUntil: "", documentUrl: "" });
    setShowCertForm(false);
    setFeedback(null);
  }

  function removeCert(idx: number) {
    setForm((prev) => ({
      ...prev,
      certifications: prev.certifications.filter((_, i) => i !== idx),
    }));
  }

  async function submitForVerification() {
    setFeedback(null);
    setSubmittingVerification(true);
    try {
      const res = await fetch("/api/farmer/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ farmerNotes: verificationNotes }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", msg: json.error ?? "Failed to submit verification request" });
        return;
      }
      setFeedback({ type: "success", msg: "Verification request submitted! Admin will review your farm soon." });
      setVerificationNotes("");
      await loadFarm();
    } catch {
      setFeedback({ type: "error", msg: "Network error while submitting verification." });
    } finally {
      setSubmittingVerification(false);
    }
  }

  // --------------------------------------------------------------- submit ---
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);

    // Client-side validation
    if (form.farmName.trim().length < 2) {
      setFeedback({ type: "error", msg: "Farm name must be at least 2 characters" });
      return;
    }
    if (!form.district.trim()) {
      setFeedback({ type: "error", msg: "District is required" });
      return;
    }
    if (form.farmingMethods.length === 0) {
      setFeedback({ type: "error", msg: "Select at least one farming method" });
      return;
    }

    setSaving(true);
    try {
      const method = creating ? "POST" : "PATCH";
      const res = await fetch("/api/farmer/farm", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", msg: json.error ?? "Failed to save farm profile" });
        return;
      }
      setFeedback({ type: "success", msg: creating ? "Farm profile created!" : "Farm profile updated!" });
      setEditing(false);
      setCreating(false);
      await loadFarm();
    } catch {
      setFeedback({ type: "error", msg: "Network error. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  // ================================================================ RENDER ==
  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-9 w-28" />
        </div>
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-6 space-y-4 shadow-sm">
          <Skeleton className="h-5 w-64" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
      </div>
    );
  }

  // -------------------------------------------------- CREATE / EDIT FORM ---
  if (creating || editing) {
    return (
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#242B28]">
            {creating ? "Create Farm Profile" : "Edit Farm Profile"}
          </h2>
          <button
            type="button"
            onClick={cancelEdit}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E0D7] px-3 py-1.5 text-sm font-medium text-[#777F79] hover:bg-[#F4F0E7]"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
        </div>

        {feedback && (
          <div
            className={`rounded-lg border p-3 text-sm ${
              feedback.type === "success"
                ? "border-[#E4E0D7] bg-[#F4F0E7] text-[#183C36]"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {/* Basic Info */}
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-[#777F79] uppercase tracking-wide">
            Basic Information
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#777F79] mb-1">
                Farm Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.farmName}
                onChange={(e) => setForm((p) => ({ ...p, farmName: e.target.value }))}
                placeholder="e.g. Ravi's Green Acres"
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#777F79] mb-1">Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Brief description of your farm..."
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm resize-none focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#777F79] mb-1">
                District <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.district}
                onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))}
                placeholder="e.g. Coimbatore"
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#777F79] mb-1">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                placeholder="e.g. Tamil Nadu"
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#777F79] mb-1">Postal Code</label>
              <input
                type="text"
                maxLength={6}
                value={form.postalCode}
                onChange={(e) => setForm((p) => ({ ...p, postalCode: e.target.value }))}
                placeholder="6-digit PIN"
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-medium text-[#777F79] mb-1">Farm Size</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={form.farmSize}
                  onChange={(e) => setForm((p) => ({ ...p, farmSize: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#777F79] mb-1">Unit</label>
                <select
                  value={form.farmSizeUnit}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, farmSizeUnit: e.target.value as FarmingSizeUnit }))
                  }
                  className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                >
                  {FARM_SIZE_UNITS.map((u) => (
                    <option key={u} value={u} className="capitalize">
                      {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#777F79] mb-1">Full Address</label>
              <textarea
                rows={2}
                value={form.fullAddress}
                onChange={(e) => setForm((p) => ({ ...p, fullAddress: e.target.value }))}
                placeholder="Street, village, town, district..."
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm resize-none focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Farming Methods */}
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-semibold text-[#777F79] uppercase tracking-wide">
            Farming Methods <span className="text-red-500">*</span>
          </h3>
          <div className="flex flex-wrap gap-3">
            {FARMING_METHODS.map((method) => {
              const checked = form.farmingMethods.includes(method);
              return (
                <label
                  key={method}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition ${
                    checked
                      ? "border-[#183C36] bg-[#F4F0E7] text-[#183C36]"
                      : "border-[#E4E0D7] bg-white text-[#777F79] hover:border-[#E4E0D7] hover:bg-[#F4F0E7]"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={() => toggleMethod(method)}
                  />
                  <span
                    className={`h-4 w-4 rounded border flex items-center justify-center ${
                      checked ? "border-[#183C36] bg-[#E18B48]" : "border-[#E4E0D7]"
                    }`}
                  >
                    {checked && (
                      <svg className="h-3 w-3 text-white" viewBox="0 0 12 12" fill="currentColor">
                        <path d="M10 3L5 8.5 2 5.5l-1 1 4 4 6-7z" />
                      </svg>
                    )}
                  </span>
                  {METHOD_LABELS[method]}
                </label>
              );
            })}
          </div>
        </div>

        {/* Photos */}
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-semibold text-[#777F79] uppercase tracking-wide flex items-center gap-2">
            <Camera className="h-4 w-4" /> Farm Photos
          </h3>
          <div className="flex gap-2">
            <input
              type="url"
              value={newPhotoUrl}
              onChange={(e) => setNewPhotoUrl(e.target.value)}
              placeholder="Paste photo URL..."
              className="flex-1 rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <button
              type="button"
              onClick={addPhoto}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#183C36] px-3 py-2 text-sm font-semibold text-white hover:bg-[#183C36]"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          </div>
          {form.photos.length > 0 && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {form.photos.map((url, idx) => (
                <div key={idx} className="group relative overflow-hidden rounded-lg border border-[#E4E0D7]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={url}
                    alt={`Farm photo ${idx + 1}`}
                    className="h-24 w-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='80'%3E%3Crect fill='%23e2e8f0' width='100' height='80'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-size='11'%3ENo Preview%3C/text%3E%3C/svg%3E";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(idx)}
                    className="absolute right-1 top-1 rounded-full bg-red-600 p-1 text-white opacity-0 transition group-hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Certifications */}
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#777F79] uppercase tracking-wide flex items-center gap-2">
              <Award className="h-4 w-4" /> Certifications
            </h3>
            <button
              type="button"
              onClick={() => setShowCertForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#183C36] px-3 py-1.5 text-xs font-semibold text-[#183C36] hover:bg-[#F4F0E7]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Certification
            </button>
          </div>

          {showCertForm && (
            <div className="rounded-lg border border-dashed border-emerald-300 bg-[#F4F0E7] p-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Certification name *"
                  value={newCert.name}
                  onChange={(e) => setNewCert((p) => ({ ...p, name: e.target.value }))}
                  className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <input
                  type="text"
                  placeholder="Issued by *"
                  value={newCert.issuedBy}
                  onChange={(e) => setNewCert((p) => ({ ...p, issuedBy: e.target.value }))}
                  className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                <div>
                  <label className="block text-xs font-medium text-[#777F79] mb-1">Valid Until *</label>
                  <input
                    type="date"
                    value={newCert.validUntil}
                    onChange={(e) => setNewCert((p) => ({ ...p, validUntil: e.target.value }))}
                    className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>
                <input
                  type="url"
                  placeholder="Document URL"
                  value={newCert.documentUrl}
                  onChange={(e) => setNewCert((p) => ({ ...p, documentUrl: e.target.value }))}
                  className="rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={addCertification}
                  className="rounded-lg bg-[#183C36] px-4 py-1.5 text-sm font-semibold text-white hover:bg-[#183C36]"
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setShowCertForm(false)}
                  className="rounded-lg border border-[#E4E0D7] px-4 py-1.5 text-sm font-medium text-[#777F79] hover:bg-[#F4F0E7]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {form.certifications.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#E4E0D7] text-xs text-[#777F79]">
                    <th className="pb-2 text-left font-medium">Name</th>
                    <th className="pb-2 text-left font-medium">Issued By</th>
                    <th className="pb-2 text-left font-medium">Valid Until</th>
                    <th className="pb-2 text-left font-medium">Document</th>
                    <th className="pb-2 text-right font-medium">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {form.certifications.map((cert, idx) => (
                    <tr key={idx}>
                      <td className="py-2 font-medium text-[#242B28]">{cert.name}</td>
                      <td className="py-2 text-[#777F79]">{cert.issuedBy}</td>
                      <td className="py-2 text-[#777F79]">
                        {cert.validUntil
                          ? new Date(cert.validUntil).toLocaleDateString("en-IN")
                          : "—"}
                      </td>
                      <td className="py-2">
                        {cert.documentUrl ? (
                          <a
                            href={cert.documentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#183C36] underline"
                          >
                            View
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => removeCert(idx)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-[#777F79] italic">No certifications added.</p>
          )}
        </div>

        {/* Submit */}
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#183C36] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#183C36] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : creating ? "Create Farm Profile" : "Save Changes"}
          </button>
          <button
            type="button"
            onClick={cancelEdit}
            disabled={saving}
            className="rounded-xl border border-[#E4E0D7] px-6 py-2.5 text-sm font-medium text-[#777F79] hover:bg-[#F4F0E7]"
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  // ----------------------------------------------------- NO FARM YET VIEW ---
  if (!farm) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#E4E0D7] bg-white px-6 py-16 text-center">
        <div className="mb-4 rounded-full bg-emerald-100 p-5">
          <Leaf className="h-8 w-8 text-[#183C36]" />
        </div>
        <h2 className="text-xl font-bold text-[#242B28]">No Farm Profile Yet</h2>
        <p className="mt-2 max-w-sm text-sm text-[#777F79]">
          Create your farm profile to start listing produce, get verified, and build trust with
          buyers.
        </p>
        <button
          onClick={startCreate}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#183C36] px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#183C36]"
        >
          <Plus className="h-4 w-4" />
          Create Farm Profile
        </button>
      </div>
    );
  }

  // ------------------------------------------------------ VIEW MODE ---
  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-lg border p-3 text-sm ${
            feedback.type === "success"
              ? "border-[#E4E0D7] bg-[#F4F0E7] text-[#183C36]"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-bold text-[#242B28]">{farm.farmName}</h2>
            <VerificationBadge status={verificationStatus} />
          </div>
          <p className="mt-1 text-sm text-[#777F79] flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {farm.district}{farm.state ? `, ${farm.state}` : ""}
          </p>
        </div>
        <button
          onClick={startEdit}
          className="inline-flex items-center gap-2 rounded-xl bg-[#183C36] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#183C36]"
        >
          <Edit3 className="h-4 w-4" />
          Edit Farm
        </button>
      </div>

      {/* Verification Alert */}
      {verificationStatus === "pending" && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <Clock className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Verification Under Review</p>
            <p className="mt-0.5 text-xs text-amber-700">
              Your farm profile and documents have been submitted. An administrator will review and verify your farm shortly.
            </p>
          </div>
        </div>
      )}

      {(verificationStatus === "not_submitted" || verificationStatus === "rejected") && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
          <div className="flex-1 space-y-2">
            <p className="text-sm font-semibold text-amber-800">
              {verificationStatus === "rejected"
                ? "Verification Rejected — Update & Resubmit"
                : "Farm Verification Required"}
            </p>
            <p className="text-xs text-amber-700">
              {verificationStatus === "rejected" && verificationRequest?.rejectionReason
                ? `Reason: ${verificationRequest.rejectionReason}`
                : "Submit your farm for verification to increase buyer trust and unlock verified farm badges."}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="text"
                placeholder="Optional note for reviewer (e.g., organic cert / land details)"
                value={verificationNotes}
                onChange={(e) => setVerificationNotes(e.target.value)}
                className="flex-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs text-[#242B28] focus:border-[#183C36] focus:outline-none"
              />
              <button
                type="button"
                onClick={submitForVerification}
                disabled={submittingVerification}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#E18B48] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#c97638] disabled:opacity-60"
              >
                {submittingVerification ? "Submitting..." : "Submit for Verification"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Core Details Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {/* Basic Info */}
        <div className="sm:col-span-2 xl:col-span-2 rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#777F79]">
            Farm Details
          </h3>
          {farm.description && (
            <p className="text-sm text-[#777F79] leading-relaxed">{farm.description}</p>
          )}
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <div>
              <span className="text-xs text-[#777F79]">District</span>
              <p className="font-medium text-[#242B28]">{farm.district}</p>
            </div>
            {farm.state && (
              <div>
                <span className="text-xs text-[#777F79]">State</span>
                <p className="font-medium text-[#242B28]">{farm.state}</p>
              </div>
            )}
            {farm.postalCode && (
              <div>
                <span className="text-xs text-[#777F79]">Postal Code</span>
                <p className="font-medium text-[#242B28]">{farm.postalCode}</p>
              </div>
            )}
            {farm.farmSize > 0 && (
              <div>
                <span className="text-xs text-[#777F79] flex items-center gap-1">
                  <Ruler className="h-3 w-3" /> Farm Size
                </span>
                <p className="font-medium text-[#242B28]">
                  {farm.farmSize} {farm.farmSizeUnit}
                </p>
              </div>
            )}
          </div>
          {farm.fullAddress && (
            <div>
              <span className="text-xs text-[#777F79]">Full Address</span>
              <p className="text-sm text-[#777F79] mt-0.5">{farm.fullAddress}</p>
            </div>
          )}
        </div>

        {/* Farming Methods */}
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#777F79] mb-3 flex items-center gap-1.5">
            <Leaf className="h-3.5 w-3.5" /> Farming Methods
          </h3>
          {farm.farmingMethods && farm.farmingMethods.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {farm.farmingMethods.map((m) => (
                <span
                  key={m}
                  className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold capitalize text-[#183C36]"
                >
                  {m}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#777F79] italic">No methods specified.</p>
          )}
        </div>
      </div>

      {/* Photos */}
      {farm.photos && farm.photos.length > 0 && (
        <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#777F79] mb-3 flex items-center gap-1.5">
            <Camera className="h-3.5 w-3.5" /> Farm Photos
          </h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {farm.photos.map((url, idx) => (
              <div key={idx} className="overflow-hidden rounded-lg border border-[#E4E0D7]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt={`Farm photo ${idx + 1}`}
                  className="h-28 w-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='80'%3E%3Crect fill='%23e2e8f0' width='100' height='80'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2394a3b8' font-size='11'%3ENo Preview%3C/text%3E%3C/svg%3E";
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Certifications */}
      <div className="rounded-xl border border-[#E4E0D7] bg-white p-5 shadow-sm">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#777F79] mb-3 flex items-center gap-1.5">
          <Award className="h-3.5 w-3.5" /> Certifications
        </h3>
        {farm.certifications && farm.certifications.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E4E0D7] text-xs text-[#777F79]">
                  <th className="pb-2 text-left font-medium">Name</th>
                  <th className="pb-2 text-left font-medium">Issued By</th>
                  <th className="pb-2 text-left font-medium">Valid Until</th>
                  <th className="pb-2 text-left font-medium">Document</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {farm.certifications.map((cert, idx) => {
                  const isExpired = cert.validUntil && new Date(cert.validUntil) < new Date();
                  return (
                    <tr key={idx}>
                      <td className="py-2.5 font-medium text-[#242B28]">{cert.name}</td>
                      <td className="py-2.5 text-[#777F79]">{cert.issuedBy}</td>
                      <td className="py-2.5">
                        <span
                          className={`text-sm ${isExpired ? "text-red-600 font-semibold" : "text-[#777F79]"}`}
                        >
                          {cert.validUntil
                            ? new Date(cert.validUntil).toLocaleDateString("en-IN")
                            : "—"}
                          {isExpired && (
                            <span className="ml-1 text-xs font-normal">(Expired)</span>
                          )}
                        </span>
                      </td>
                      <td className="py-2.5">
                        {cert.documentUrl ? (
                          <a
                            href={cert.documentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#183C36] underline text-xs"
                          >
                            View Document
                          </a>
                        ) : (
                          <span className="text-[#777F79]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[#E4E0D7] p-6 text-center">
            <Award className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm text-[#777F79]">No certifications added yet.</p>
            <button
              onClick={startEdit}
              className="mt-3 text-xs font-medium text-[#183C36] underline"
            >
              Add certifications
            </button>
          </div>
        )}
      </div>

      {/* Meta */}
      <p className="text-xs text-[#777F79]">
        Profile created {new Date(farm.createdAt).toLocaleDateString("en-IN")} · Last updated{" "}
        {new Date(farm.updatedAt).toLocaleDateString("en-IN")}
      </p>
    </div>
  );
}
