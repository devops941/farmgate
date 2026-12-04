"use client";

import { useEffect, useState, useCallback, FormEvent } from "react";
import { Leaf, Camera, Award, Plus, Trash2, Save } from "lucide-react";

type FarmingSizeUnit = "acres" | "hectares" | "guntas" | "cents";
type FarmingMethod = "organic" | "conventional" | "integrated" | "natural" | "biodynamic";

interface Certification {
  name: string;
  issuedBy: string;
  validUntil: string;
  documentUrl: string;
}

const FARMING_METHODS: FarmingMethod[] = [
  "organic",
  "conventional",
  "integrated",
  "natural",
  "biodynamic",
];

const FARM_SIZE_UNITS: FarmingSizeUnit[] = ["acres", "hectares", "guntas", "cents"];

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  // Account fields
  const [role, setRole] = useState("");
  const [accountStatus, setAccountStatus] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [district, setDistrict] = useState("");
  const [town, setTown] = useState("");
  const [address, setAddress] = useState("");

  // Farm fields (used when role === "farmer")
  const [hasFarmRecord, setHasFarmRecord] = useState(false);
  const [description, setDescription] = useState("");
  const [stateName, setStateName] = useState("Tamil Nadu");
  const [postalCode, setPostalCode] = useState("");
  const [farmSize, setFarmSize] = useState<number>(0);
  const [farmSizeUnit, setFarmSizeUnit] = useState<FarmingSizeUnit>("acres");
  const [farmingMethods, setFarmingMethods] = useState<FarmingMethod[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [newPhotoUrl, setNewPhotoUrl] = useState("");
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [showCertForm, setShowCertForm] = useState(false);
  const [newCert, setNewCert] = useState<Certification>({
    name: "",
    issuedBy: "",
    validUntil: "",
    documentUrl: "",
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const profileRes = await fetch("/api/profile").then((r) => r.json());
      if (profileRes.ok && profileRes.data) {
        const u = profileRes.data;
        setRole(u.role || "");
        setAccountStatus(u.accountStatus || "");
        setName(u.name || "");
        setPhone(u.phone || "");
        setDistrict(u.location?.district || "");
        setTown(u.location?.town || "");
        setAddress(u.location?.address || "");

        if (u.role === "farmer") {
          const farmRes = await fetch("/api/farmer/farm").then((r) => r.json());
          if (farmRes.ok && farmRes.data) {
            if (farmRes.data.farm) {
              const f = farmRes.data.farm;
              setHasFarmRecord(true);
              if (!u.name && f.farmName) setName(f.farmName);
              setDescription(f.description || "");
              setStateName(f.state || "Tamil Nadu");
              setPostalCode(f.postalCode || "");
              setFarmSize(f.farmSize || 0);
              setFarmSizeUnit(f.farmSizeUnit || "acres");
              setFarmingMethods(f.farmingMethods || []);
              setPhotos(f.photos || []);
              setCertifications(
                (f.certifications || []).map((c: Certification) => ({
                  name: c.name || "",
                  issuedBy: c.issuedBy || "",
                  validUntil: c.validUntil ? new Date(c.validUntil).toISOString().slice(0, 10) : "",
                  documentUrl: c.documentUrl || "",
                }))
              );
              if (f.district && !u.location?.district) {
                setDistrict(f.district);
              }
            } else {
              setHasFarmRecord(false);
            }
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function toggleMethod(method: FarmingMethod) {
    setFarmingMethods((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
    );
  }

  function addPhoto() {
    const url = newPhotoUrl.trim();
    if (!url) return;
    if (photos.length >= 10) {
      setFeedback({ type: "error", msg: "Maximum 10 farm photos allowed." });
      return;
    }
    setPhotos((prev) => [...prev, url]);
    setNewPhotoUrl("");
  }

  function addCertification() {
    if (!newCert.name.trim() || !newCert.issuedBy.trim() || !newCert.validUntil) {
      setFeedback({ type: "error", msg: "Fill certification name, issuer, and valid-until date." });
      return;
    }
    setCertifications((prev) => [...prev, { ...newCert }]);
    setNewCert({ name: "", issuedBy: "", validUntil: "", documentUrl: "" });
    setShowCertForm(false);
    setFeedback(null);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (role === "farmer") {
      if (name.trim().length < 2) {
        setFeedback({ type: "error", msg: "Name must be at least 2 characters." });
        return;
      }
      if (!district.trim()) {
        setFeedback({ type: "error", msg: "District is required for your farm profile." });
        return;
      }
      if (farmingMethods.length === 0) {
        setFeedback({ type: "error", msg: "Select at least one farming method." });
        return;
      }
    }

    setSaving(true);
    try {
      const profileRes = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          farmName: role === "farmer" ? name.trim() : undefined,
          location: { district, town, address },
        }),
      });
      const profileJson = await profileRes.json();
      if (!profileRes.ok) {
        setFeedback({ type: "error", msg: profileJson.error || "Failed to update account details." });
        return;
      }

      if (role === "farmer") {
        const fullAddress = [town, address].filter(Boolean).join(", ");
        const farmRes = await fetch("/api/farmer/farm", {
          method: hasFarmRecord ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            farmName: name.trim(),
            description: description.trim(),
            district: district.trim(),
            state: stateName.trim() || "Tamil Nadu",
            postalCode: postalCode.trim() || undefined,
            fullAddress,
            farmSize: Number(farmSize) || 0,
            farmSizeUnit,
            farmingMethods,
            photos,
            certifications,
          }),
        });
        const farmJson = await farmRes.json();
        if (!farmRes.ok) {
          setFeedback({ type: "error", msg: farmJson.error || "Failed to save farm profile." });
          return;
        }
        setHasFarmRecord(true);
      }

      setFeedback({ type: "success", msg: "Account & Farm Profile saved successfully!" });
      await loadAll();
    } catch {
      setFeedback({ type: "error", msg: "Network error while saving profile." });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="py-10 text-center text-sm text-[#777F79]">Loading profile...</div>;
  }

  return (
    <div className="w-full rounded-2xl border border-[#E4E0D7] bg-white p-6 shadow-sm space-y-6">
      {/* Unified Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E0D7] pb-4">
        <div>
          <h1 className="text-xl font-bold text-[#242B28]">
            {role === "farmer" ? "Account & Farm Profile" : "Account Profile"}
          </h1>
          <p className="mt-0.5 text-xs text-[#777F79]">
            {role === "farmer"
              ? "Manage your personal contact details and farm profile in one place."
              : "Manage your personal contact details and location."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#F4F0E7] px-3 py-1 text-xs font-semibold capitalize text-[#183C36]">
            {role} • {accountStatus}
          </span>
        </div>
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

      {/* Unified Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Personal & Location */}
        <div className="space-y-4">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-[#777F79]">
            Personal & Location Details
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#777F79] mb-1">
                {role === "farmer" ? "Farmer / Farm Name *" : "Full Name *"}
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#777F79] mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#777F79] mb-1">
                District {role === "farmer" && <span className="text-red-500">*</span>}
              </label>
              <input
                type="text"
                required={role === "farmer"}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="e.g. Coimbatore"
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#777F79] mb-1">Town</label>
              <input
                type="text"
                value={town}
                onChange={(e) => setTown(e.target.value)}
                placeholder="e.g. Pollachi"
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#777F79] mb-1">Street / Farm Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Door no, village / road name..."
                className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Farm Profile (Farmers only) */}
        {role === "farmer" && (
          <>
            <div className="border-t border-[#E4E0D7] pt-5 space-y-4">
              <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#777F79]">
                <Leaf className="h-3.5 w-3.5 text-[#183C36]" /> Farm Profile Details
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#777F79] mb-1">State</label>
                  <input
                    type="text"
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#777F79] mb-1">Postal Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="6-digit PIN"
                    className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#777F79] mb-1">Farm Size</label>
                  <input
                    type="number"
                    min={0}
                    step="0.1"
                    value={farmSize}
                    onChange={(e) => setFarmSize(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#777F79] mb-1">Size Unit</label>
                  <select
                    value={farmSizeUnit}
                    onChange={(e) => setFarmSizeUnit(e.target.value as FarmingSizeUnit)}
                    className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm bg-white"
                  >
                    {FARM_SIZE_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#777F79] mb-1">Farm Description</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tell buyers about your farm, soil, crops, and practices..."
                    className="w-full rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm resize-none"
                  />
                </div>
              </div>

              {/* Farming Methods */}
              <div>
                <label className="block text-xs font-medium text-[#777F79] mb-2">
                  Farming Methods <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {FARMING_METHODS.map((method) => {
                    const active = farmingMethods.includes(method);
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => toggleMethod(method)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                          active
                            ? "bg-[#183C36] text-white"
                            : "border border-[#E4E0D7] bg-[#F4F0E7] text-[#777F79] hover:text-[#242B28]"
                        }`}
                      >
                        {method}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Farm Photos */}
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#777F79]">
                  <Camera className="h-3.5 w-3.5" /> Farm Photos (up to 10 URLs)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={newPhotoUrl}
                    onChange={(e) => setNewPhotoUrl(e.target.value)}
                    placeholder="https://example.com/farm-photo.jpg"
                    className="flex-1 rounded-lg border border-[#E4E0D7] px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={addPhoto}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E4E0D7] bg-[#F4F0E7] px-3 py-2 text-xs font-semibold text-[#183C36]"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
                {photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 pt-1 sm:grid-cols-4">
                    {photos.map((url, idx) => (
                      <div key={idx} className="relative overflow-hidden rounded-lg border border-[#E4E0D7]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt={`Farm ${idx + 1}`} className="h-20 w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute right-1 top-1 rounded bg-white/90 p-1 text-red-600 shadow"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Certifications */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[#777F79]">
                    <Award className="h-3.5 w-3.5" /> Certifications
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowCertForm((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#183C36] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Certification
                  </button>
                </div>

                {showCertForm && (
                  <div className="grid grid-cols-1 gap-2 rounded-xl border border-[#E4E0D7] bg-[#F4F0E7]/50 p-3 sm:grid-cols-4">
                    <input
                      type="text"
                      placeholder="Certification Name"
                      value={newCert.name}
                      onChange={(e) => setNewCert((p) => ({ ...p, name: e.target.value }))}
                      className="rounded-lg border border-[#E4E0D7] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Issued By"
                      value={newCert.issuedBy}
                      onChange={(e) => setNewCert((p) => ({ ...p, issuedBy: e.target.value }))}
                      className="rounded-lg border border-[#E4E0D7] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="date"
                      value={newCert.validUntil}
                      onChange={(e) => setNewCert((p) => ({ ...p, validUntil: e.target.value }))}
                      className="rounded-lg border border-[#E4E0D7] bg-white px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        placeholder="Doc URL (optional)"
                        value={newCert.documentUrl}
                        onChange={(e) => setNewCert((p) => ({ ...p, documentUrl: e.target.value }))}
                        className="flex-1 rounded-lg border border-[#E4E0D7] bg-white px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={addCertification}
                        className="rounded-lg bg-[#183C36] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}

                {certifications.length > 0 && (
                  <div className="space-y-1.5">
                    {certifications.map((cert, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-lg border border-[#E4E0D7] px-3 py-2 text-xs"
                      >
                        <span>
                          <strong>{cert.name}</strong> · {cert.issuedBy} · Valid until{" "}
                          {cert.validUntil || "—"}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCertifications((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        <div className="flex justify-end border-t border-[#E4E0D7] pt-4">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#183C36] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#132f2a] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : role === "farmer" ? "Save Account & Farm Profile" : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
