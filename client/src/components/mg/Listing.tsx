import { useState } from "react";
import { Link } from "wouter";
import { BadgeCheck, CircleHelp, Clock, ExternalLink, Flag, Globe, Heart, MapPin, Navigation, Phone, ShieldAlert } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { useStore } from "@/lib/store";
import { validCoords, directionsUrl, searchUrl, doctorSearchUrl, mapsLinkFor } from "@/lib/maps";
import { toast } from "sonner";
import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "../../../../server/routers";

export type Facility = inferRouterOutputs<AppRouter>["directory"]["search"]["items"][number];

export const CAT_LABEL: Record<string, string> = { hospital: "Hospital", clinic: "Clinic", diagnostic: "Diagnostic / lab", pharmacy: "Pharmacy" };

const fmtDate = (d: string | Date | null | undefined) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null);

export function VerificationBadge({ status }: { status: string }) {
  if (status === "verified")
    return <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800"><BadgeCheck className="h-3 w-3" />Verified</span>;
  if (status === "unavailable")
    return <span className="inline-flex items-center gap-1 rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-700"><CircleHelp className="h-3 w-3" />Unavailable</span>;
  return <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-sky-800"><ShieldAlert className="h-3 w-3" />Source-listed, not independently verified</span>;
}

export { validCoords, directionsUrl, searchUrl, doctorSearchUrl, mapsLinkFor };
export function DirectionsLink({ f, label }: { f: { lat: number; lng: number; name: string }; label?: string }) {
  const m = mapsLinkFor(f);
  if (m.kind === "none") return null;
  const dir = m.kind === "directions";
  return (
    <div>
      <a href={m.href} target="_blank" rel="noopener noreferrer" data-testid={dir ? "directions-link" : "search-link"} className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ${dir ? "bg-[#0f9d94] text-white hover:bg-[#0c857d]" : "border border-slate-300 text-[#0b1f44] hover:bg-slate-50"}`}>
        <Navigation className="h-4 w-4" />{dir ? (label ?? "Directions via Google Maps") : "Find on Google Maps"}<ExternalLink className="h-3 w-3" />
      </a>
      <p className="mt-1 text-[11px] leading-snug text-slate-500">{dir ? "Opens Google Maps (external) with this listing's exact coordinates." : "No coordinates in the source, so this is a Google Maps search by name and city, not a verified location."} MediGuide has not independently verified this facility, its current status, or whether it can provide the care you need. Not for emergencies: call 112.</p>
    </div>
  );
}
export const NA = <span className="italic text-slate-400">Not available in source</span>;

export function osmUrl(f: { sourceRef: string }) {
  return `https://www.openstreetmap.org/${f.sourceRef}`;
}

export function FacilityCard({ f, onOpen }: { f: Facility; onOpen: () => void }) {
  const { saved, toggleSaved } = useStore();
  const fav = saved.includes(f.id);
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-300 hover:shadow-md" data-testid="facility-card">
      <div className="flex items-start justify-between gap-2">
        <button onClick={onOpen} className="min-w-0 text-left"><h3 className="font-display text-base font-bold leading-snug text-[#0b1f44] hover:text-[#0f9d94]">{f.name}</h3></button>
        <button onClick={() => { toggleSaved(f.id); toast(fav ? "Removed from saved" : "Saved to My Health (this device only)"); }} aria-label={fav ? "Remove from saved" : "Save listing"} className="shrink-0"><Heart className={`h-5 w-5 ${fav ? "fill-red-500 text-red-500" : "text-slate-400"}`} /></button>
      </div>
      <div className="mt-0.5 text-xs font-medium text-teal-700">{f.subtype ?? CAT_LABEL[f.category]}{f.operator ? ` · ${f.operator}` : ""}</div>
      <dl className="mt-3 space-y-1.5 text-sm text-slate-600">
        <div className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><dd>{f.addressFull ?? NA}</dd></div>
        <div className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><dd>{f.phone ?? NA}</dd></div>
        <div className="flex gap-2"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" /><dd>{f.openingHours ?? NA}</dd></div>
      </dl>
      <div className="mt-3 flex-1" />
      <div className="space-y-1.5 border-t pt-2.5">
        <VerificationBadge status={f.verificationStatus} />
        <div className="text-[11px] leading-snug text-slate-500">
          Source: OpenStreetMap contributors (ODbL). Last edited in source: {fmtDate(f.sourceUpdatedAt) ?? "unknown"}. Fetched {fmtDate(f.fetchedAt)}. Last verified by MediGuide: <b>never</b>.
        </div>
      </div>
      <div className="mt-3"><DirectionsLink f={f} /></div>
      <Button variant="outline" size="sm" className="mt-2" onClick={onOpen}>Details & report</Button>
    </div>
  );
}

const REASONS: [string, string][] = [["wrong_phone", "Wrong phone number"], ["wrong_address", "Wrong address"], ["closed", "Permanently closed / does not exist"], ["wrong_location", "Wrong map location"], ["wrong_category", "Wrong type"], ["duplicate", "Duplicate listing"], ["other", "Other"]];

export function ReportForm({ id, onDone }: { id: string; onDone: () => void }) {
  const [reason, setReason] = useState("wrong_phone");
  const [details, setDetails] = useState("");
  const m = trpc.directory.report.useMutation({
    onSuccess: () => { toast.success("Thank you. Your report was recorded for review."); onDone(); },
    onError: (e) => toast.error(e.message || "Could not send report"),
  });
  return (
    <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
      <div className="text-sm font-semibold">Report an incorrect listing</div>
      <select aria-label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} className="h-10 w-full rounded-md border bg-white px-2 text-sm">
        {REASONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
      </select>
      <textarea value={details} maxLength={1000} onChange={(e) => setDetails(e.target.value)} rows={3} placeholder="What is wrong? (do not include personal or medical information)" className="w-full rounded-md border bg-white px-3 py-2 text-sm" />
      <p className="text-[11px] text-slate-600">Reports are stored for review. To fix the underlying data, edit it on OpenStreetMap, and the correction will arrive on the next refresh.</p>
      <Button size="sm" disabled={m.isPending} onClick={() => m.mutate({ facilityId: id, reason: reason as any, details: details.trim() || undefined })} className="bg-[#0b1f44]">{m.isPending ? "Sending…" : "Submit report"}</Button>
    </div>
  );
}

export function FacilityDialog({ f, onClose }: { f: Facility | null; onClose: () => void }) {
  const [reporting, setReporting] = useState(false);
  return (
    <Dialog open={!!f} onOpenChange={(o) => { if (!o) { setReporting(false); onClose(); } }}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        {f && (<>
          <DialogHeader><DialogTitle>{f.name}</DialogTitle><DialogDescription>{f.subtype ?? CAT_LABEL[f.category]}</DialogDescription></DialogHeader>
          <div className="space-y-3 text-sm">
            <VerificationBadge status={f.verificationStatus} />
            <div className="grid gap-2 rounded-lg bg-slate-50 p-3">
              <Row l="Address" v={f.addressFull} />
              <Row l="Phone" v={f.phone ? <a className="font-semibold text-[#0b1f44] underline" href={`tel:${f.phone.split(";")[0].replace(/[^+\d]/g, "")}`}>{f.phone}</a> : null} />
              <Row l="Opening hours (as tagged)" v={f.openingHours} />
              <Row l="Website" v={f.website ? <a className="inline-flex items-center gap-1 underline" href={f.website} target="_blank" rel="noopener noreferrer nofollow"><Globe className="h-3.5 w-3.5" />{f.website.replace(/^https?:\/\//, "").slice(0, 40)}</a> : null} />
              <Row l="Source-tagged speciality" v={f.speciality?.replace(/_/g, " ").replace(/;/g, ", ")} />
              <Row l="Emergency tag in source" v={f.emergencyTag ? `emergency=${f.emergencyTag} (a volunteer tag, NOT confirmation of emergency services)` : null} />
              <Row l="Coordinates" v={`${f.lat.toFixed(5)}, ${f.lng.toFixed(5)}`} />
            </div>
            <div className="rounded-lg border p-3 text-xs text-slate-600">
              <div className="font-semibold text-slate-800">Provenance</div>
              <div>Source: <a className="underline" target="_blank" rel="noopener noreferrer" href={osmUrl(f)}>OpenStreetMap {f.sourceRef} <ExternalLink className="inline h-3 w-3" /></a>, © OpenStreetMap contributors, ODbL.</div>
              <div>Last edited in source: {fmtDate(f.sourceUpdatedAt) ?? "unknown"}{f.sourceCheckDate ? ` · check_date tag: ${f.sourceCheckDate}` : ""}</div>
              <div>Fetched by MediGuide: {fmtDate(f.fetchedAt)} · Independently verified by MediGuide: <b>never</b></div>
              <div className="mt-1">Doctors, availability, ratings, fees, beds and appointment booking: <b>not available</b>. This listing does not show which doctors work here.</div>
            </div>
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900"><b>Not for emergencies.</b> We cannot confirm this place is open or can treat emergencies. Call <a href="tel:112" className="font-bold underline">112</a>. Phone the facility to confirm before travelling.</div>
            <DirectionsLink f={f} />
            {reporting ? <ReportForm id={f.id} onDone={() => setReporting(false)} /> : <Button variant="outline" onClick={() => setReporting(true)}><Flag className="mr-2 h-4 w-4" />Report incorrect listing</Button>}
          </div>
        </>)}
      </DialogContent>
    </Dialog>
  );
}
function Row({ l, v }: { l: string; v: React.ReactNode }) {
  return <div><div className="text-[11px] uppercase tracking-wide text-slate-500">{l}</div><div>{v || NA}</div></div>;
}
export { Link };
