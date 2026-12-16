"use client";

import {
  Camera,
  CheckCircle2,
  ExternalLink,
  Factory,
  Loader2,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  SwitchCamera,
  User,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useUiLang } from "@/components/app/lang-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatISTTime } from "@/lib/attendance-rules";
import { cn } from "@/lib/utils";
import { createLead, type LeadCardRow } from "./actions";

const ROLE_BADGE: Record<string, string> = {
  admin: "Owner",
  sales: "Sales",
  logistics: "Logistics",
  accounts: "Munim",
};

function shortRole(role: string | null): string {
  if (!role) return "Staff";
  const first = role.split(",")[0]?.trim() ?? "";
  return ROLE_BADGE[first] ?? first;
}

/** Compresses a live video frame into a lightweight JPEG data URL (max 800px). */
function captureVideoFrame(video: HTMLVideoElement): string {
  const maxDim = 800;
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;
  const scale = Math.min(1, maxDim / Math.max(vw, vh));
  const w = Math.max(1, Math.round(vw * scale));
  const h = Math.max(1, Math.round(vh * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.drawImage(video, 0, 0, w, h);
  return canvas.toDataURL("image/jpeg", 0.72);
}

export function LeadsView({
  isAdmin,
  currentUserId,
  initialLeads,
}: {
  isAdmin: boolean;
  currentUserId: string;
  initialLeads: LeadCardRow[];
}) {
  const { t } = useUiLang();
  const [items, setItems] = useState<LeadCardRow[]>(initialLeads);
  useEffect(() => {
    setItems(initialLeads);
  }, [initialLeads]);

  // Form open/close
  const [formOpen, setFormOpen] = useState(initialLeads.length === 0);

  // Lead form fields
  const [leadType, setLeadType] = useState<"plant" | "individual">("plant");
  const [name, setName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");

  // Live Camera state (strictly getUserMedia — no gallery upload)
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [photoDataUrl, setPhotoDataUrl] = useState<string>("");
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Location & Address state
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [address, setAddress] = useState("");
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  // Submit & UI state
  const [err, setErr] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const [pending, start] = useTransition();

  // Filters & Lightbox
  const [typeFilter, setTypeFilter] = useState<"all" | "plant" | "individual">("all");
  const [staffFilter, setStaffFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [previewPhoto, setPreviewPhoto] = useState<LeadCardRow | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(
    async (mode: "environment" | "user" = facingMode) => {
      setCameraError(null);
      stopCamera();
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError(t("Camera is not supported on this browser.", "Is browser me camera support nahi hai."));
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: mode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        streamRef.current = stream;
        setCameraActive(true);
        requestAnimationFrame(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            void videoRef.current.play().catch(() => {});
          }
        });
      } catch {
        setCameraError(
          t(
            "Camera permission denied or unavailable. Please allow camera access.",
            "Camera permission nahi mili ya camera available nahi hai. Camera allow karein.",
          ),
        );
      }
    },
    [facingMode, stopCamera, t],
  );

  const fetchLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocError(t("Location not supported on this device.", "Is device par location support nahi hai."));
      return;
    }
    setLocLoading(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatitude(lat);
        setLongitude(lng);
        try {
          const res = await fetch(`/api/geocode?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
          if (res.ok) {
            const data = (await res.json()) as { address?: string };
            if (data.address) {
              setAddress(data.address);
            }
          }
        } catch {
          // Keep coordinates even if reverse geocode fails
        } finally {
          setLocLoading(false);
        }
      },
      () => {
        setLocLoading(false);
        setLocError(
          t(
            "Could not get GPS location. Please allow location access or type address.",
            "GPS location nahi mil saki. Location allow karein ya address likhein.",
          ),
        );
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 15_000 },
    );
  }, [t]);

  // Auto-fetch GPS when form opens, and clean up camera on close/unmount
  useEffect(() => {
    if (formOpen && latitude === null && !locLoading) {
      fetchLocation();
    }
    if (!formOpen) {
      stopCamera();
    }
  }, [formOpen, latitude, locLoading, fetchLocation, stopCamera]);

  useEffect(() => stopCamera, [stopCamera]);

  function handleSnap() {
    if (!videoRef.current) return;
    const dataUrl = captureVideoFrame(videoRef.current);
    if (dataUrl) {
      setPhotoDataUrl(dataUrl);
      stopCamera();
      // Refresh location at the moment of capture if not yet fetched
      if (latitude === null) fetchLocation();
    }
  }

  function handleSwitchCamera() {
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    void startCamera(next);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setSavedBanner(false);
    start(async () => {
      const res = await createLead({
        leadType,
        name,
        contactName,
        phone,
        note,
        photoDataUrl,
        latitude,
        longitude,
        address,
      });
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      setItems((prev) => [res.lead, ...prev]);
      setName("");
      setContactName("");
      setPhone("");
      setNote("");
      setPhotoDataUrl("");
      setSavedBanner(true);
      setFormOpen(false);
      stopCamera();
    });
  }

  const staffOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      if (!map.has(item.userId)) map.set(item.userId, item.userName);
    }
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (typeFilter !== "all" && item.leadType !== typeFilter) return false;
      if (isAdmin && staffFilter !== "all" && item.userId !== staffFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.contactName.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q) ||
        item.userName.toLowerCase().includes(q)
      );
    });
  }, [items, typeFilter, staffFilter, search, isAdmin]);

  const counts = useMemo(() => {
    let plant = 0;
    let individual = 0;
    for (const item of items) {
      if (item.leadType === "plant") plant++;
      else individual++;
    }
    return { total: items.length, plant, individual };
  }, [items]);

  return (
    <div className="flex flex-col gap-4">
      {/* Top Summary Card + New Lead Trigger */}
      <div className="rounded-2xl bg-[#164BB8] p-4 text-white shadow-[0_8px_24px_-6px_rgba(22,75,184,0.45)]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
              {isAdmin ? t("All Field Leads", "Sabhi Field Leads") : t("My Field Leads", "Meri Field Leads")}
            </p>
            <div className="mt-1 flex items-baseline gap-3">
              <span className="text-3xl font-black tabular">{counts.total}</span>
              <span className="text-xs font-semibold text-blue-100">
                {counts.plant} {t("Plant", "Plant")} · {counts.individual} {t("Individual", "Individual")}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setErr(null);
              setSavedBanner(false);
              setFormOpen((v) => !v);
            }}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#D1FAE5] px-4 text-xs font-extrabold text-[#065F46] transition-transform active:scale-95"
          >
            {formOpen ? <X className="size-4" /> : <Plus className="size-4" />}
            {formOpen ? t("Close", "Band Karein") : t("New Lead", "Naya Lead")}
          </button>
        </div>
      </div>

      {savedBanner && (
        <div className="flex items-center gap-2 rounded-2xl bg-[#D1FAE5] px-4 py-3 text-xs font-bold text-[#065F46]">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{t("Lead saved with live photo & location!", "Lead live photo aur location ke saath save ho gaya!")}</span>
        </div>
      )}

      {/* Lead Generate Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="animate-in-up flex flex-col gap-3.5 rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.08)]"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#0F172A]">
              {t("Add Visit / Lead", "Naya Visit / Lead Daalein")}
            </h2>
            <span className="text-[11px] font-semibold text-slate-400">
              {t("Live camera only", "Sirf live camera")}
            </span>
          </div>

          {/* Plant vs Individual Toggle */}
          <div className="grid grid-cols-2 gap-1.5 rounded-full bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setLeadType("plant")}
              className={cn(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-colors",
                leadType === "plant" ? "bg-[#164BB8] text-white shadow-sm" : "text-slate-600",
              )}
            >
              <Factory className="size-3.5" />
              {t("Plant", "Plant")}
            </button>
            <button
              type="button"
              onClick={() => setLeadType("individual")}
              className={cn(
                "inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-colors",
                leadType === "individual" ? "bg-[#047857] text-white shadow-sm" : "text-slate-600",
              )}
            >
              <User className="size-3.5" />
              {t("Individual", "Individual")}
            </button>
          </div>

          {/* Name */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {leadType === "plant" ? t("Plant Name *", "Plant ka Naam *") : t("Person Name *", "Vyakti ka Naam *")}
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={leadType === "plant" ? "e.g. Shree Balaji RMC Plant" : "e.g. Rajesh Kumar"}
              required
              className="h-11 rounded-xl"
            />
          </div>

          {/* Contact Person (helpful for Plant) */}
          {leadType === "plant" && (
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {t("Contact Person Name", "Contact Person ka Naam")}
              </label>
              <Input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder={t("e.g. Manager / Owner name", "e.g. Manager / Malik ka naam")}
                className="h-11 rounded-xl"
              />
            </div>
          )}

          {/* Phone */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t("Phone Number *", "Mobile Number *")}
            </label>
            <Input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
              required
              className="h-11 rounded-xl"
            />
          </div>

          {/* Visit Note */}
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              {t("Visit Details (Where & Purpose)", "Aaj Kahan Gaye / Baat-Cheet")}
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder={t("e.g. Met owner for OPC 53 rate enquiry, 500 bags/month", "e.g. Rate ke liye mile, mahine me 500 bori chahiye")}
              className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {/* Live Camera Capture (NO gallery file input) */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {t("Live Camera Photo *", "Live Camera Photo *")}
              </label>
              {photoDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoDataUrl("");
                    void startCamera();
                  }}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#164BB8]"
                >
                  <RotateCcw className="size-3.5" />
                  {t("Retake", "Dubara Le")}
                </button>
              )}
            </div>

            {photoDataUrl ? (
              <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-950">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoDataUrl} alt="Captured lead" className="h-52 w-full object-cover" />
                <span className="absolute bottom-2 left-2 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-bold text-white">
                  {t("Live Capture", "Live Photo")}
                </span>
              </div>
            ) : cameraActive ? (
              <div className="relative overflow-hidden rounded-xl bg-black">
                <video ref={videoRef} autoPlay playsInline muted className="h-60 w-full object-cover" />
                <div className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-3 px-3">
                  <button
                    type="button"
                    onClick={handleSwitchCamera}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur"
                    aria-label="Switch camera"
                  >
                    <SwitchCamera className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleSnap}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#D1FAE5] px-5 text-xs font-extrabold text-[#065F46] shadow-lg active:scale-95"
                  >
                    <Camera className="size-4" />
                    {t("Capture Photo", "Photo Kheeche")}
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur"
                    aria-label="Close camera"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void startCamera()}
                className="flex h-28 flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-600 transition-colors hover:border-[#164BB8] hover:text-[#164BB8]"
              >
                <Camera className="size-6" />
                <span className="text-xs font-bold">{t("Open Live Camera", "Live Camera Kholein")}</span>
                <span className="text-[10px] text-slate-400">
                  {t("Gallery upload is disabled", "Gallery se upload band hai")}
                </span>
              </button>
            )}

            {cameraError && <p className="text-xs font-semibold text-[#DC2626]">{cameraError}</p>}
          </div>

          {/* Location & Auto Address */}
          <div className="flex flex-col gap-1.5 rounded-xl bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <MapPin className="size-3.5 text-[#164BB8]" />
                {t("Location & Address", "Location aur Address")}
              </div>
              <button
                type="button"
                onClick={fetchLocation}
                disabled={locLoading}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#164BB8] disabled:opacity-50"
              >
                {locLoading ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                {locLoading ? t("Locating...", "Dhoondh rahe hain...") : t("Refresh GPS", "GPS Refresh")}
              </button>
            </div>

            {latitude !== null && longitude !== null && (
              <div className="flex items-center justify-between text-[11px] font-medium text-[#047857]">
                <span>
                  GPS: {latitude.toFixed(5)}, {longitude.toFixed(5)}
                </span>
                <a
                  href={`https://www.google.com/maps?q=${latitude},${longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-bold text-[#164BB8] hover:underline"
                >
                  Map <ExternalLink className="size-3" />
                </a>
              </div>
            )}

            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={
                locLoading
                  ? t("Fetching address from GPS...", "GPS se address la rahe hain...")
                  : t("Auto-filled from GPS (or type address)", "GPS se auto-fill (ya address likhein)")
              }
              className="h-10 rounded-lg bg-white text-xs"
            />
            {locError && <p className="text-[11px] font-medium text-amber-700">{locError}</p>}
          </div>

          {err && <p className="text-xs font-semibold text-[#DC2626]">{err}</p>}

          <Button type="submit" disabled={pending || !photoDataUrl} className="h-11 rounded-full font-bold">
            {pending ? t("Saving...", "Save ho raha hai...") : t("Save Lead", "Lead Save Karein")}
          </Button>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Search name, phone, address...", "Naam, phone ya address khojein...")}
              className="h-10 rounded-full bg-white pl-9 text-xs"
            />
          </div>
          {isAdmin && staffOptions.length > 1 && (
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="h-10 max-w-36 rounded-full border border-input bg-white px-3 text-xs font-semibold text-slate-700"
            >
              <option value="all">{t("All Staff", "Sabhi Staff")}</option>
              {staffOptions.map(([id, label]) => (
                <option key={id} value={id}>
                  {id === currentUserId ? `${label} (You)` : label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex gap-1.5">
          {(["all", "plant", "individual"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTypeFilter(k)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
                typeFilter === k ? "bg-[#0F172A] text-white" : "bg-white text-slate-600",
              )}
            >
              {k === "all" ? t("All", "Sabhi") : k === "plant" ? t("Plant", "Plant") : t("Individual", "Individual")}
            </button>
          ))}
        </div>
      </div>

      {/* Lead Cards List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-400 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          {t("No leads recorded yet.", "Abhi koi lead nahi hai.")}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((lead) => (
            <div
              key={lead.id}
              className="overflow-hidden rounded-2xl bg-white p-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
            >
              <div className="flex gap-3">
                {/* Photo Thumbnail */}
                <button
                  type="button"
                  onClick={() => setPreviewPhoto(lead)}
                  className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={lead.photoDataUrl} alt={lead.name} className="h-full w-full object-cover" />
                </button>

                {/* Main Info */}
                <div className="flex min-w-0 flex-1 flex-col justify-between gap-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase",
                        lead.leadType === "plant" ? "bg-blue-50 text-[#164BB8]" : "bg-[#D1FAE5] text-[#065F46]",
                      )}
                    >
                      {lead.leadType === "plant" ? <Factory className="size-3" /> : <User className="size-3" />}
                      {lead.leadType === "plant" ? "Plant" : "Individual"}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {lead.day} · {formatISTTime(lead.createdAt)}
                    </span>
                  </div>

                  <div>
                    <p className="truncate text-sm font-extrabold text-[#0F172A]">{lead.name}</p>
                    {lead.contactName && (
                      <p className="truncate text-xs font-medium text-slate-500">
                        {t("Contact:", "Contact:")} {lead.contactName}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <a
                      href={`tel:${lead.phone}`}
                      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-[#164BB8] hover:bg-slate-200"
                    >
                      <Phone className="size-3" />
                      {lead.phone}
                    </a>
                    {isAdmin && (
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        {lead.userName} · {shortRole(lead.userRole)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {lead.note && (
                <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">{lead.note}</p>
              )}

              {(lead.address || (lead.latitude !== null && lead.longitude !== null)) && (
                <div className="mt-2 flex items-start justify-between gap-2 text-xs text-slate-500">
                  <div className="flex min-w-0 items-start gap-1.5">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#164BB8]" />
                    <span className="line-clamp-2">
                      {lead.address || `${lead.latitude?.toFixed(5)}, ${lead.longitude?.toFixed(5)}`}
                    </span>
                  </div>
                  {lead.latitude !== null && lead.longitude !== null && (
                    <a
                      href={`https://www.google.com/maps?q=${lead.latitude},${lead.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-0.5 font-bold text-[#164BB8] hover:underline"
                    >
                      Map <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen Photo Lightbox */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div className="relative max-h-[85vh] w-full max-w-md overflow-hidden rounded-2xl bg-white" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setPreviewPhoto(null)}
              className="absolute top-3 right-3 z-10 flex size-8 items-center justify-center rounded-full bg-black/60 text-white"
              aria-label="Close preview"
            >
              <X className="size-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewPhoto.photoDataUrl} alt={previewPhoto.name} className="max-h-[70vh] w-full object-contain bg-black" />
            <div className="p-3 text-xs">
              <p className="font-extrabold text-[#0F172A]">{previewPhoto.name}</p>
              {previewPhoto.address && <p className="mt-0.5 text-slate-500">{previewPhoto.address}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
