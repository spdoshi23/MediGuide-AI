import { useEffect, useRef, useState } from "react";
import { Link, useSearch } from "wouter";
import { Building2, FlaskConical, ListIcon, LocateFixed, MapIcon, Pill, Search, Stethoscope, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MapView } from "@/components/Map";
import { trpc } from "@/lib/trpc";
import { PageHeader } from "@/components/mg/Layout";
import { FacilityCard, FacilityDialog, type Facility } from "@/components/mg/Listing";
import { toast } from "sonner";

const TABS = [
  { k: "hospital", label: "Hospitals", icon: Building2 },
  { k: "clinic", label: "Clinics", icon: Stethoscope },
  { k: "diagnostic", label: "Diagnostics", icon: FlaskConical },
  { k: "pharmacy", label: "Pharmacies", icon: Pill },
] as const;
type Cat = (typeof TABS)[number]["k"];
const PAGE = 24;

function LiveMap({ items, onPick }: { items: Facility[]; onPick: (f: Facility) => void }) {
  const mapRef = useRef<google.maps.Map | null>(null);
  const markers = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    markers.current.forEach((m) => (m.map = null));
    markers.current = [];
    const b = new google.maps.LatLngBounds();
    items.forEach((f) => {
      const el = document.createElement("div");
      el.style.cssText = "width:16px;height:16px;border-radius:50%;background:#0f9d94;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)";
      const m = new google.maps.marker.AdvancedMarkerElement({ map, position: { lat: f.lat, lng: f.lng }, title: f.name, content: el });
      m.addListener("click", () => onPick(f));
      markers.current.push(m);
      b.extend({ lat: f.lat, lng: f.lng });
    });
    if (items.length > 1) map.fitBounds(b, 50);
  }, [items, ready]);
  return (
    <div className="overflow-hidden rounded-2xl border" data-testid="live-map">
      <MapView className="h-[480px] !h-[480px]" initialCenter={{ lat: 12.9716, lng: 77.5946 }} initialZoom={11} onMapReady={(m) => { mapRef.current = m; setReady(true); }} />
      <div className="border-t bg-slate-50 px-3 py-2 text-xs text-slate-600">Marker positions are volunteer-mapped coordinates from OpenStreetMap contributors, not verified. Showing up to 300 matches. No directions are offered.</div>
    </div>
  );
}

export default function Facilities() {
  const [cat, setCat] = useState<Cat>("hospital");
  const initialQ = new URLSearchParams(useSearch()).get("q") ?? "";
  const [q, setQ] = useState(initialQ);
  const [dq, setDq] = useState(initialQ);
  const [locality, setLocality] = useState("");
  const [speciality, setSpeciality] = useState("");
  const [hasPhone, setHasPhone] = useState(false);
  const [hasHours, setHasHours] = useState(false);
  const [hasAddress, setHasAddress] = useState(false);
  const [near, setNear] = useState<{ lat: number; lng: number } | null>(null);
  const [page, setPage] = useState(0);
  const [view, setView] = useState<"list" | "map">("list");
  const [open, setOpen] = useState<Facility | null>(null);
  useEffect(() => { const t = setTimeout(() => { setDq(q); setPage(0); }, 300); return () => clearTimeout(t); }, [q]);
  const filters = { q: dq || undefined, category: cat, locality: locality || undefined, speciality: speciality || undefined, hasPhone: hasPhone || undefined, hasHours: hasHours || undefined, hasAddress: hasAddress || undefined, near: near ?? undefined };
  const facets = trpc.directory.facets.useQuery();
  const list = trpc.directory.search.useQuery({ ...filters, page, pageSize: PAGE }, { enabled: view === "list", placeholderData: (p) => p });
  const mapQ = trpc.directory.search.useQuery({ ...filters, mapMode: true }, { enabled: view === "map" });
  const status = trpc.directory.status.useQuery();
  const total = (view === "list" ? list.data?.total : mapQ.data?.total) ?? 0;
  const count = (k: string) => facets.data?.categories.find((c) => c.k === k)?.n;
  const reset = () => { setQ(""); setLocality(""); setSpeciality(""); setHasPhone(false); setHasHours(false); setHasAddress(false); setNear(null); setPage(0); };
  const locate = () => {
    if (!navigator.geolocation) return toast.error("Location is not available in this browser");
    navigator.geolocation.getCurrentPosition(
      (p) => { setNear({ lat: p.coords.latitude, lng: p.coords.longitude }); setPage(0); toast.success("Sorted by straight-line proximity. This is not a route or travel time."); },
      () => toast.error("Location permission denied"), { timeout: 8000 });
  };
  const Chip = ({ on, set, children }: any) => <button aria-pressed={on} onClick={() => { set(!on); setPage(0); }} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${on ? "border-[#0f9d94] bg-teal-50 text-teal-800" : "border-slate-200 bg-white text-slate-600"}`}>{children}</button>;
  const s = status.data;
  const err = list.error || mapQ.error;
  return (
    <div>
      <PageHeader eyebrow="Live directory · Bengaluru · OpenStreetMap data" title="Hospitals, clinics, labs & pharmacies" desc="Real places mapped by the OpenStreetMap community. Not independently verified: confirm by phone before you go.">
        <div className="mt-5 flex max-w-xl items-center gap-2 rounded-xl bg-white p-1.5 shadow-lg">
          <Search className="ml-2 h-5 w-5 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, area or address…" className="h-10 flex-1 bg-transparent text-slate-900 outline-none" aria-label="Search facilities" />
          {q && <button onClick={() => setQ("")} aria-label="Clear search" className="mr-2 text-slate-400"><X className="h-4 w-4" /></button>}
        </div>
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-900"><b>Not for emergencies.</b> This directory cannot confirm that any place is open, staffed or able to treat emergencies, and has no bed or ambulance data. Call <a href="tel:112" className="font-bold underline">112</a> or see the <Link href="/emergency" className="font-bold underline">Emergency page</Link>.</div>
        <div className={`mb-4 rounded-xl border px-4 py-2.5 text-xs ${s?.stale ? "border-amber-300 bg-amber-50 text-amber-900" : "border-slate-200 bg-slate-50 text-slate-600"}`} data-testid="freshness">
          {!s ? "Checking data freshness…" : !s.lastSuccessAt ? <><b>No data has been fetched yet.</b> The directory is empty until the first successful refresh.</> :
            <>Data © OpenStreetMap contributors (ODbL). Last successful refresh: <b>{new Date(s.lastSuccessAt).toLocaleString("en-IN")}</b>{s.stale && <b> · STALE: older than 48 hours</b>}{s.lastRunStatus === "failed" && <b className="text-red-700"> · latest refresh FAILED, showing previous data</b>}. <Link href="/integrations" className="underline">Sources & status</Link>. Hospitals appear only if volunteers mapped them; coverage is uneven.</>}
        </div>
        <div className="flex flex-wrap items-center gap-2" role="tablist">
          {TABS.map((t) => <button role="tab" aria-selected={cat === t.k} key={t.k} onClick={() => { setCat(t.k); setPage(0); }} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${cat === t.k ? "bg-[#0b1f44] text-white shadow" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}><t.icon className="h-4 w-4" />{t.label}{count(t.k) !== undefined && <span className="rounded bg-white/20 px-1.5 text-xs">{count(t.k)}</span>}</button>)}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select aria-label="Locality" value={locality} onChange={(e) => { setLocality(e.target.value); setPage(0); }} className="h-9 max-w-[200px] rounded-md border bg-white px-2 text-sm">
            <option value="">Any locality</option>{facets.data?.localities.map((l) => <option key={l.k} value={l.k!}>{l.k} ({l.n})</option>)}
          </select>
          <select aria-label="Speciality tag" value={speciality} onChange={(e) => { setSpeciality(e.target.value); setPage(0); }} className="h-9 max-w-[200px] rounded-md border bg-white px-2 text-sm">
            <option value="">Any source-tagged speciality</option>{facets.data?.specialities.map((l) => <option key={l.k} value={l.k}>{l.k} ({l.n})</option>)}
          </select>
          <Chip on={hasPhone} set={setHasPhone}>Has phone</Chip><Chip on={hasHours} set={setHasHours}>Has opening hours</Chip><Chip on={hasAddress} set={setHasAddress}>Has address</Chip>
          <Button size="sm" variant="outline" onClick={near ? () => setNear(null) : locate}><LocateFixed className="mr-1 h-4 w-4" />{near ? "Clear near-me" : "Sort near me"}</Button>
          <div className="ml-auto inline-flex rounded-lg border bg-white p-0.5">
            <button onClick={() => setView("list")} className={`rounded-md px-3 py-1.5 text-sm ${view === "list" ? "bg-[#0b1f44] text-white" : "text-slate-600"}`}><ListIcon className="mr-1 inline h-4 w-4" />List</button>
            <button onClick={() => setView("map")} className={`rounded-md px-3 py-1.5 text-sm ${view === "map" ? "bg-[#0b1f44] text-white" : "text-slate-600"}`}><MapIcon className="mr-1 inline h-4 w-4" />Map</button>
          </div>
        </div>
        <div className="mt-2 text-sm text-slate-500" data-testid="result-count">{total} results {near && "· nearest first (straight-line)"} · <button className="text-[#0f9d94] underline" onClick={reset}>Reset filters</button></div>
        {err ? <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-red-800">Could not load the directory ({err.message}). Please retry. In an emergency call 112.</div>
          : view === "map" ? <div className="mt-3">{mapQ.isLoading ? <div className="h-[480px] animate-pulse rounded-2xl bg-slate-100" /> : <LiveMap items={mapQ.data?.items ?? []} onPick={setOpen} />}</div>
          : list.isLoading ? <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-56 animate-pulse rounded-2xl bg-slate-100" />)}</div>
          : (list.data?.items.length ?? 0) === 0 ? <div className="mt-8 rounded-2xl border border-dashed p-12 text-center text-slate-500">{s?.lastSuccessAt ? "No listings match these filters." : "No data yet: the first refresh has not completed."}</div>
          : <>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.data!.items.map((f) => <FacilityCard key={f.id} f={f} onOpen={() => setOpen(f)} />)}</div>
            <div className="mt-6 flex items-center justify-center gap-3">
              <Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button>
              <span className="text-sm text-slate-600">Page {page + 1} of {Math.max(1, Math.ceil(total / PAGE))}</span>
              <Button variant="outline" disabled={(page + 1) * PAGE >= total} onClick={() => setPage(page + 1)}>Next</Button>
            </div></>}
        <p className="mt-8 text-center text-xs text-slate-500">Looking for a doctor? <Link href="/doctors" className="font-semibold text-[#0f9d94] underline">How to find and verify one safely</Link> · Listing wrong? Open it and choose “Report incorrect listing”.</p>
      </div>
      <FacilityDialog f={open} onClose={() => setOpen(null)} />
    </div>
  );
}
