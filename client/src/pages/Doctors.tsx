import { useEffect, useMemo, useRef, useState } from "react";
import { useSearch, useLocation } from "wouter";
import { CalendarDays, Heart, Languages, MapIcon, Search, Star, Stethoscope, Video, X, CheckCircle2, Building2, IndianRupee, Phone, ListIcon } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapView } from "@/components/Map";
import { CITIES, getProviders, type Doctor, type Facility, type Provider } from "@/data/providers";
import { SPECIALITIES } from "@shared/health";
import { useStore } from "@/lib/store";
import { DemoBadge, PageHeader } from "@/components/mg/Layout";
import { toast } from "sonner";

export function ProviderMap({ items, onPick, height = "h-[480px]" }: { items: Provider[]; onPick?: (p: Provider) => void; height?: string }) {
  const { city } = useStore();
  const mapRef = useRef<google.maps.Map | null>(null);
  const markers = useRef<google.maps.marker.AdvancedMarkerElement[]>([]);
  const [ready, setReady] = useState(false);
  const c = CITIES.find((x) => x.name === city) ?? CITIES[0];
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;
    markers.current.forEach((m) => (m.map = null));
    markers.current = [];
    const bounds = new google.maps.LatLngBounds();
    items.forEach((p) => {
      const el = document.createElement("div");
      const color = p.kind === "doctor" ? "#0f9d94" : p.kind === "hospital" ? "#dc2626" : p.kind === "diagnostic" ? "#0b1f44" : "#7c3aed";
      el.style.cssText = `width:22px;height:22px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)`;
      const m = new google.maps.marker.AdvancedMarkerElement({ map, position: { lat: p.lat, lng: p.lng }, title: p.name + " (DEMO)", content: el });
      m.addListener("click", () => onPick?.(p));
      markers.current.push(m);
      bounds.extend({ lat: p.lat, lng: p.lng });
    });
    if (items.length > 1) map.fitBounds(bounds, 60);
    else map.setCenter({ lat: c.lat, lng: c.lng });
  }, [items, ready, c.lat, c.lng]);
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200">
      <MapView className={`${height} !h-full`} initialCenter={{ lat: c.lat, lng: c.lng }} initialZoom={12} onMapReady={(m) => { mapRef.current = m; setReady(true); }} />
      <div className="flex items-center gap-2 border-t bg-slate-50 px-3 py-2 text-xs text-slate-500"><DemoBadge /> Marker positions are approximate and illustrative.</div>
    </div>
  );
}

export function Stars({ r, n }: { r: number; n: number }) {
  return <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700"><Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{r}<span className="font-normal text-slate-400">({n})</span></span>;
}

export function Avatar({ name }: { name: string }) {
  const ini = name.replace("Dr. ", "").split(" ").map((w) => w[0]).join("").slice(0, 2);
  return <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-teal-100 to-sky-100 font-display text-lg font-bold text-[#0b1f44]">{ini}</div>;
}

const nextDays = () => Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return { iso: d.toISOString().slice(0, 10), label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) }; });

export function BookingDialog({ doc, onClose }: { doc: Doctor | null; onClose: () => void }) {
  const { profile, addAppointment } = useStore();
  const days = useMemo(nextDays, []);
  const [date, setDate] = useState(days[0].iso);
  const [slot, setSlot] = useState("");
  const [mode, setMode] = useState<"In-person" | "Video">("In-person");
  const [name, setName] = useState(profile.name);
  const [reason, setReason] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => { setDone(false); setSlot(""); setReason(""); setName(profile.name); }, [doc?.id]);
  if (!doc) return null;
  const submit = () => {
    if (!slot) return toast.error("Please choose a time slot");
    if (!name.trim()) return toast.error("Please enter the patient name");
    addAppointment({ id: Math.random().toString(36).slice(2), providerId: doc.id, doctorName: doc.name, speciality: doc.speciality, hospital: doc.hospital, city: doc.city, date, slot, mode, patientName: name.trim(), reason: reason.trim(), createdAt: Date.now(), status: "Requested" });
    setDone(true);
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        {done ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-[#0f9d94]" />
            <h3 className="mt-3 text-xl font-bold">Appointment request saved</h3>
            <p className="mt-2 text-sm text-slate-600">{doc.name} · {date} at {slot} ({mode}). Saved on this device in <b>My Health</b>.</p>
            <div className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-900"><b>DEMO:</b> this doctor is fictional and no real booking was made or sent. A real integration would confirm via the clinic's scheduling API.</div>
            <Button className="mt-4 bg-[#0b1f44]" onClick={onClose}>Done</Button>
          </div>
        ) : (
          <>
            <DialogHeader><DialogTitle>Request appointment</DialogTitle><DialogDescription>{doc.name} · {doc.speciality} · {doc.hospital} <DemoBadge className="ml-1" /></DialogDescription></DialogHeader>
            <div className="space-y-4">
              <div><div className="mb-1.5 text-sm font-semibold">Consultation type</div>
                <div className="grid grid-cols-2 gap-2">{(["In-person", "Video"] as const).map((m) => <button key={m} disabled={m === "Video" && !doc.teleconsult} onClick={() => setMode(m)} className={`rounded-lg border p-2.5 text-sm font-medium disabled:opacity-40 ${mode === m ? "border-[#0f9d94] bg-teal-50 text-[#0b1f44]" : "border-slate-200"}`}>{m === "Video" ? <Video className="mr-1 inline h-4 w-4" /> : <Building2 className="mr-1 inline h-4 w-4" />}{m}</button>)}</div></div>
              <div><div className="mb-1.5 text-sm font-semibold">Date</div>
                <div className="flex gap-2 overflow-x-auto pb-1">{days.map((d) => <button key={d.iso} onClick={() => setDate(d.iso)} className={`shrink-0 rounded-lg border px-3 py-2 text-sm ${date === d.iso ? "border-[#0f9d94] bg-teal-50 font-semibold" : "border-slate-200"}`}>{d.label}</button>)}</div></div>
              <div><div className="mb-1.5 text-sm font-semibold">Time slot</div>
                <div className="flex flex-wrap gap-2">{doc.slots.map((s) => <button key={s} onClick={() => setSlot(s)} className={`rounded-lg border px-3 py-1.5 text-sm ${slot === s ? "border-[#0f9d94] bg-[#0f9d94] text-white" : "border-slate-200"}`}>{s}</button>)}</div></div>
              <div><label className="mb-1.5 block text-sm font-semibold">Patient name</label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" /></div>
              <div><label className="mb-1.5 block text-sm font-semibold">Reason for visit (optional)</label><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Fever for 3 days" /></div>
              <Button onClick={submit} className="w-full bg-[#0f9d94] hover:bg-[#0c857d]">Request appointment · ₹{doc.fee}</Button>
              <p className="text-center text-[11px] text-slate-500">Demo flow: stored privately on this device only.</p>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function DoctorCard({ d, onOpen, onBook }: { d: Doctor; onOpen: () => void; onBook: () => void }) {
  const { saved, toggleSaved } = useStore();
  const fav = saved.includes(d.id);
  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md">
      <div className="flex gap-3">
        <Avatar name={d.name} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <button onClick={onOpen} className="text-left"><h3 className="truncate font-display text-base font-bold text-[#0b1f44] hover:text-[#0f9d94]">{d.name}</h3></button>
            <button onClick={() => { toggleSaved(d.id); toast(fav ? "Removed from saved" : "Saved to My Health"); }} aria-label="Save doctor" className="shrink-0"><Heart className={`h-5 w-5 ${fav ? "fill-red-500 text-red-500" : "text-slate-400"}`} /></button>
          </div>
          <div className="text-sm font-medium text-teal-700">{d.speciality}</div>
          <div className="text-xs text-slate-500">{d.qualification} · {d.experience} yrs</div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
        <Stars r={d.rating} n={d.reviews} />
        <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{d.hospital}, {d.area}</span>
        <span className="inline-flex items-center gap-1"><Languages className="h-3.5 w-3.5" />{d.languages.join(", ")}</span>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <div><div className="font-display text-lg font-bold">₹{d.fee}</div>
          <div className={`text-xs font-semibold ${d.availability === "today" ? "text-emerald-600" : "text-slate-500"}`}>{d.availability === "today" ? "Available today" : d.availability === "tomorrow" ? "Available tomorrow" : "Available this week"}{d.teleconsult && " · Video"}</div></div>
        <div className="flex gap-2"><Button size="sm" variant="outline" onClick={onOpen}>Profile</Button><Button size="sm" className="bg-[#0f9d94] hover:bg-[#0c857d]" onClick={onBook}>Book</Button></div>
      </div>
      <div className="mt-3 border-t pt-2"><DemoBadge /> <span className="text-[11px] text-slate-400">Fictional, unverified listing</span></div>
    </div>
  );
}

export default function Doctors() {
  const { city } = useStore();
  const search = useSearch();
  const [, nav] = useLocation();
  const params = new URLSearchParams(search);
  const [q, setQ] = useState("");
  const [spec, setSpec] = useState(params.get("speciality") || "all");
  const [lang, setLang] = useState("all");
  const [avail, setAvail] = useState("all");
  const [maxFee, setMaxFee] = useState("all");
  const [minRating, setMinRating] = useState("all");
  const [sort, setSort] = useState("rating");
  const [view, setView] = useState<"list" | "map">("list");
  const [open, setOpen] = useState<Doctor | null>(null);
  const [book, setBook] = useState<Doctor | null>(null);
  useEffect(() => { setSpec(new URLSearchParams(search).get("speciality") || "all"); }, [search]);
  const all = useMemo(() => getProviders(city).doctors, [city]);
  const langs = useMemo(() => Array.from(new Set(all.flatMap((d) => d.languages))).sort(), [all]);
  const list = useMemo(() => {
    const ql = q.toLowerCase();
    return all.filter((d) =>
      (spec === "all" || d.speciality === spec) && (lang === "all" || d.languages.includes(lang)) &&
      (avail === "all" || (avail === "today" ? d.availability === "today" : avail === "video" ? d.teleconsult : true)) &&
      (maxFee === "all" || d.fee <= +maxFee) && (minRating === "all" || d.rating >= +minRating) &&
      (!ql || `${d.name} ${d.speciality} ${d.hospital} ${d.area}`.toLowerCase().includes(ql))
    ).sort((a, b) => sort === "fee" ? a.fee - b.fee : sort === "exp" ? b.experience - a.experience : b.rating - a.rating);
  }, [all, q, spec, lang, avail, maxFee, minRating, sort]);
  const reset = () => { setQ(""); setSpec("all"); setLang("all"); setAvail("all"); setMaxFee("all"); setMinRating("all"); nav("/doctors"); };
  const Sel = ({ v, set, ph, opts }: { v: string; set: (v: string) => void; ph: string; opts: [string, string][] }) => (
    <Select value={v} onValueChange={set}><SelectTrigger className="h-10 bg-white" aria-label={ph}><SelectValue placeholder={ph} /></SelectTrigger>
      <SelectContent>{opts.map(([val, l]) => <SelectItem key={val} value={val}>{l}</SelectItem>)}</SelectContent></Select>
  );
  return (
    <div>
      <PageHeader eyebrow={`${all.length} demo doctors in ${city}`} title={`Find a doctor in ${city}`} desc="Search by name, speciality or hospital, then filter by language, fee, rating and availability.">
        <div className="mt-5 flex max-w-xl items-center gap-2 rounded-xl bg-white p-1.5 shadow-lg">
          <Search className="ml-2 h-5 w-5 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search doctors, specialities, hospitals…" className="h-10 flex-1 bg-transparent text-slate-900 outline-none" aria-label="Search doctors" />
          {q && <button onClick={() => setQ("")} className="mr-2 text-slate-400"><X className="h-4 w-4" /></button>}
        </div>
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900"><b>DEMO DATA:</b> all doctors below are fictional and unverified. Do not use for real appointments.</div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <Sel v={spec} set={setSpec} ph="Speciality" opts={[["all", "All specialities"], ...SPECIALITIES.map((s) => [s, s] as [string, string])]} />
          <Sel v={lang} set={setLang} ph="Language" opts={[["all", "Any language"], ...langs.map((s) => [s, s] as [string, string])]} />
          <Sel v={avail} set={setAvail} ph="Availability" opts={[["all", "Any availability"], ["today", "Available today"], ["video", "Video consult"]]} />
          <Sel v={maxFee} set={setMaxFee} ph="Fee" opts={[["all", "Any fee"], ["500", "Up to ₹500"], ["800", "Up to ₹800"], ["1200", "Up to ₹1200"]]} />
          <Sel v={minRating} set={setMinRating} ph="Rating" opts={[["all", "Any rating"], ["4", "4.0+"], ["4.5", "4.5+"]]} />
          <Sel v={sort} set={setSort} ph="Sort" opts={[["rating", "Top rated"], ["fee", "Lowest fee"], ["exp", "Most experienced"]]} />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div className="text-sm text-slate-600"><b>{list.length}</b> doctors {spec !== "all" && <>in <b>{spec}</b></>} · <button onClick={reset} className="text-[#0f9d94] underline">Reset filters</button></div>
          <div className="inline-flex rounded-lg border bg-white p-0.5">
            <button onClick={() => setView("list")} className={`rounded-md px-3 py-1.5 text-sm ${view === "list" ? "bg-[#0b1f44] text-white" : "text-slate-600"}`}><ListIcon className="mr-1 inline h-4 w-4" />List</button>
            <button onClick={() => setView("map")} className={`rounded-md px-3 py-1.5 text-sm ${view === "map" ? "bg-[#0b1f44] text-white" : "text-slate-600"}`}><MapIcon className="mr-1 inline h-4 w-4" />Map</button>
          </div>
        </div>
        {list.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed p-12 text-center"><Stethoscope className="mx-auto h-10 w-10 text-slate-300" /><p className="mt-2 font-semibold">No doctors match these filters</p><Button className="mt-3" variant="outline" onClick={reset}>Clear filters</Button></div>
        ) : view === "map" ? (
          <div className="mt-4"><ProviderMap items={list} onPick={(p) => setOpen(p as Doctor)} /></div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((d) => <DoctorCard key={d.id} d={d} onOpen={() => setOpen(d)} onBook={() => setBook(d)} />)}</div>
        )}
      </div>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          {open && (<>
            <DialogHeader><div className="flex gap-3"><Avatar name={open.name} /><div><DialogTitle>{open.name}</DialogTitle><DialogDescription>{open.speciality} · {open.qualification}</DialogDescription><div className="mt-1"><DemoBadge /></div></div></div></DialogHeader>
            <div className="space-y-3 text-sm">
              <p className="text-slate-600">{open.about}</p>
              <div className="grid grid-cols-2 gap-2">
                {[[CalendarDays, "Experience", `${open.experience} years`], [IndianRupee, "Consultation fee", `₹${open.fee}`], [Star, "Rating", `${open.rating} (${open.reviews})`], [Languages, "Languages", open.languages.join(", ")]].map(([I, l, v]: any) => <div key={l} className="rounded-lg bg-slate-50 p-3"><I className="mb-1 h-4 w-4 text-[#0f9d94]" /><div className="text-xs text-slate-500">{l}</div><div className="font-semibold">{v}</div></div>)}
              </div>
              <div className="rounded-lg bg-slate-50 p-3"><div className="text-xs text-slate-500">Practises at</div><div className="font-semibold">{open.hospital}</div><div className="text-slate-600">{open.area}, {open.city}</div></div>
              <div><div className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">Next available slots</div><div className="flex flex-wrap gap-1.5">{open.slots.map((s) => <span key={s} className="rounded-md bg-teal-50 px-2 py-1 text-xs font-medium text-teal-800">{s}</span>)}</div></div>
              <div className="flex items-center gap-2 rounded-lg border border-dashed p-2.5 text-xs text-slate-500"><Phone className="h-3.5 w-3.5" />{open.phone} (placeholder, not a real number)</div>
              <Button className="w-full bg-[#0f9d94] hover:bg-[#0c857d]" onClick={() => { setBook(open); setOpen(null); }}>Request appointment</Button>
            </div>
          </>)}
        </DialogContent>
      </Dialog>
      <BookingDialog doc={book} onClose={() => setBook(null)} />
    </div>
  );
}
