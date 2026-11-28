import { Link, useSearch } from "wouter";
import { Phone, Search, AlertTriangle, BadgeCheck, ExternalLink, Lock, SearchX, Stethoscope } from "lucide-react";
import { SPECIALITIES, SPECIALITY_ALIASES, SPECIALITY_INFO } from "@shared/health";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { DirectionsLink, NA } from "@/components/mg/Listing";
import { doctorSearchUrl, searchUrl } from "@/lib/maps";
import { PageHeader } from "@/components/mg/Layout";

const ext = "inline-flex items-center gap-1 font-semibold text-[#0f9d94] underline";
export default function Doctors() {
  const spec = new URLSearchParams(useSearch()).get("speciality");
  const [selSpec, setSelSpec] = useState(spec && (SPECIALITIES as readonly string[]).includes(spec) ? spec : "");
  const [locality, setLocality] = useState("");
  const [submitted, setSubmitted] = useState<{ spec: string; loc: string } | null>(spec && (SPECIALITIES as readonly string[]).includes(spec) ? { spec, loc: "" } : null);
  const q = trpc.directory.doctorSearch.useQuery({ speciality: submitted?.spec ?? "", locality: submitted?.loc || undefined }, { enabled: !!submitted });
  const gUrl = submitted ? searchUrl(`${submitted.spec} doctors ${submitted.loc ? submitted.loc + " " : ""}Bengaluru`) : "";
  return (
    <div>
      <PageHeader eyebrow="Doctor listings: not connected" title="Find a doctor safely" desc="MediGuide AI does not list doctors yet, because no authorised, accessible doctor registry or booking source is connected." />
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        {spec && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900"><Stethoscope className="mr-1 inline h-4 w-4" />The assistant suggested the speciality <b>{spec}</b>: {SPECIALITY_INFO[spec] ?? "a speciality that may be relevant."} This is guidance, not a diagnosis or a referral. A general physician can also refer you. <b>MediGuide cannot recommend or book a specific doctor yet.</b> Use the official registers below, then <Link href={`/facilities?q=${encodeURIComponent(spec)}`} className="font-semibold underline">search facilities mentioning {spec}</Link> (a facility listing does not prove a doctor works there).</div>}
        <a href="tel:112" className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-bold text-white"><Phone className="h-4 w-4" />Emergency? Call 112. Do not search for a doctor.</a>
        <section className="rounded-2xl border-2 border-[#0f9d94] bg-white p-4 sm:p-5" data-testid="doctor-search-block">
          <h2 className="font-display text-lg font-bold">Search by speciality and area</h2>
          <form onSubmit={(e) => { e.preventDefault(); setSubmitted({ spec: selSpec, loc: locality.trim() }); }} className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <label className="text-sm font-medium">Speciality
              <select aria-label="Speciality" value={selSpec} onChange={(e) => setSelSpec(e.target.value)} className="mt-1 h-11 w-full rounded-md border bg-white px-2">
                <option value="">Choose a speciality…</option>
                {SPECIALITIES.map((x) => <option key={x} value={x}>{SPECIALITY_ALIASES[x]} ({x})</option>)}
              </select></label>
            <label className="text-sm font-medium">Locality in Bengaluru (optional)
              <input aria-label="Locality" value={locality} onChange={(e) => setLocality(e.target.value)} placeholder="e.g. Koramangala, Whitefield" className="mt-1 h-11 w-full rounded-md border bg-white px-3" /></label>
            <Button type="submit" disabled={!selSpec} className="h-11 self-end bg-[#0f9d94] hover:bg-[#0c857d]"><Search className="mr-2 h-4 w-4" />Search</Button>
          </form>
          {!submitted && <p className="mt-2 text-xs text-slate-500">Pick a speciality to see clinics and hospitals that OpenStreetMap volunteers have tagged with it, with directions.</p>}
        </section>
        {submitted && (
          <section data-testid="doctor-results" className="space-y-3">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"><b>Source: OpenStreetMap contributors (ODbL), community-mapped and possibly incomplete or outdated.</b> The speciality is a tag on the <i>clinic or hospital</i>, not a check of any individual doctor. MediGuide has not verified any listing and cannot say which doctors work at a place, whether they are registered, or if they are available. Phone the clinic to confirm.</div>
            {q.isLoading ? <div className="h-32 animate-pulse rounded-2xl bg-slate-100" /> : q.error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Could not load results ({q.error.message}). Use the Google Maps search below.</div> : (<>
              <div className="text-sm text-slate-600" data-testid="doctor-result-count"><b>{q.data!.total}</b> {SPECIALITY_ALIASES[submitted.spec]} clinic/hospital listing{q.data!.total === 1 ? "" : "s"} in OpenStreetMap{q.data!.matchedBy === "place" ? <> within ~{q.data!.area!.radiusKm} km of <b>{submitted.loc}</b>, nearest first</> : submitted.loc ? <> matching the text “{submitted.loc}” in the address or name</> : " in Bengaluru"}{q.data!.total > q.data!.items.length && ` (showing ${q.data!.items.length})`}.</div>
              {q.data!.items.length === 0 && <div className="rounded-xl border border-dashed p-6 text-center text-sm text-slate-600"><b>No matching facilities found.</b> That does not mean none exist: OpenStreetMap coverage is incomplete. Use the Google Maps doctor search below{submitted.loc && ", or clear the locality"}.</div>}
              <div className="grid gap-3 sm:grid-cols-2">{q.data!.items.map((f) => (
                <div key={f.id} data-testid="doctor-result" className="flex flex-col rounded-2xl border bg-white p-4 shadow-sm">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{f.subtype ?? "Clinic"} · listed name</div>
                  <h3 className="font-display text-base font-bold text-[#0b1f44]">{f.name}</h3>
                  {/^dr\.?\s/i.test(f.name) && <div className="text-[11px] text-slate-500">The source names a doctor in this listing. Qualifications and speciality of that person are not verified.</div>}
                  <dl className="mt-2 space-y-1 text-sm text-slate-700">
                    <div><dt className="inline font-semibold">Speciality tag on this place: </dt><dd className="inline">{f.speciality ? f.speciality.replace(/_/g, " ").split(";").slice(0, 6).join(", ") : `${submitted.spec} (from the facility type)`}</dd></div>
                    <div><dt className="inline font-semibold">Address: </dt><dd className="inline">{f.addressFull ?? NA}</dd></div>
                    <div><dt className="inline font-semibold">Phone: </dt><dd className="inline">{f.phone ?? NA}</dd></div>
                  </dl>
                  <div className="mt-3 flex-1" />
                  <DirectionsLink f={f} label="Get directions (Google Maps)" />
                  <div className="mt-2 border-t pt-1.5 text-[10px] text-slate-500">Source: OpenStreetMap {f.sourceRef} · last edited {f.sourceUpdatedAt ? new Date(f.sourceUpdatedAt).toLocaleDateString("en-IN") : "unknown"} · may be outdated</div>
                </div>))}</div>
            </>)}
            <div className="rounded-2xl border bg-white p-4" data-testid="google-search-block">
              <a href={gUrl} target="_blank" rel="noopener noreferrer" data-testid="doctor-search-button" className="flex items-center justify-center gap-2 rounded-xl bg-[#0b1f44] px-4 py-3 font-semibold text-white hover:bg-[#12356f]"><Stethoscope className="h-5 w-5" />{`Find ${submitted.spec} doctors in ${submitted.loc || "Bengaluru"}`}<ExternalLink className="h-4 w-4" /></a>
              <p className="mt-2 text-xs text-slate-600"><b>External Google Maps search.</b> Opens in a new tab. Google supplies those results; MediGuide has not verified those doctors, their qualifications, clinic affiliations or availability, and does not recommend any of them. Details may be outdated.</p>
            </div>
          </section>
        )}
        {!submitted && (
          <div className="rounded-2xl border bg-white p-4">
            <a href={spec ? doctorSearchUrl(spec) : searchUrl("doctors Bengaluru")} target="_blank" rel="noopener noreferrer" data-testid="doctor-search-button" className="flex items-center justify-center gap-2 rounded-xl bg-[#0b1f44] px-4 py-3 font-semibold text-white hover:bg-[#12356f]"><Stethoscope className="h-5 w-5" />{spec ? `Find ${spec} doctors in Bengaluru` : "Find doctors in Bengaluru"}<ExternalLink className="h-4 w-4" /></a>
            <p className="mt-2 text-xs text-slate-600"><b>External results.</b> Opens Google Maps in a new tab. Google supplies the results; MediGuide has not verified those doctors or clinics and does not recommend any of them.</p>
          </div>
        )}
        <div className="rounded-2xl border bg-white p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold"><SearchX className="h-5 w-5 text-[#0f9d94]" />Why there are no doctor profiles here</h2>
          <p className="mt-2 text-sm text-slate-600">India's National Medical Register (NMR) and the ABDM Healthcare Professionals Registry have no public API or bulk download, and the National Medical Commission's terms prohibit obtaining register data by means it has not made available. Unofficial "NMC APIs" sold by third parties are not authorised, so we do not use them. Rather than invent or scrape profiles, we show none. We never show ratings, fees, availability or "book now" for doctors.</p>
          <Link href="/integrations" className="mt-2 inline-block text-sm font-semibold text-[#0f9d94] underline">See exactly what access is needed →</Link>
        </div>
        <div className="rounded-2xl border bg-white p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold"><BadgeCheck className="h-5 w-5 text-[#0f9d94]" />Verify a doctor yourself (official portals)</h2>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-slate-600">
            <li>Search the <a className={ext} target="_blank" rel="noopener noreferrer" href="https://www.nmc.org.in/information-desk/indian-medical-register/">NMC Indian Medical Register <ExternalLink className="h-3 w-3" /></a> by name, registration number or state council, and check that the registration is current.</li>
            <li>Check the <a className={ext} target="_blank" rel="noopener noreferrer" href="https://nmr.abdm.gov.in/">ABDM National Medical Register <ExternalLink className="h-3 w-3" /></a> / <a className={ext} target="_blank" rel="noopener noreferrer" href="https://hpr.abdm.gov.in/">Healthcare Professionals Registry <ExternalLink className="h-3 w-3" /></a> where available.</li>
            <li>Confirm the speciality matches the registered qualification, and ask the clinic directly which doctors consult there and when.</li>
          </ol>
          <p className="mt-3 text-xs text-slate-500">These are external government sites. MediGuide does not operate them and cannot guarantee their availability.</p>
        </div>
        <div className="rounded-2xl border bg-white p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold"><AlertTriangle className="h-5 w-5 text-amber-600" />What a facility listing does and does not mean</h2>
          <p className="mt-2 text-sm text-slate-600">A hospital or clinic in our directory does <b>not</b> prove that any particular doctor works there, practises a speciality there, or is available. There is no booking integration, so MediGuide cannot book or confirm appointments. Phone the facility to ask. <Link href="/facilities" className="font-semibold text-[#0f9d94] underline">Browse hospitals, clinics, labs & pharmacies in Bengaluru</Link>.</p>
        </div>
        <div className="rounded-2xl bg-[#0b1f44] p-5 text-sm text-white"><Lock className="mb-1 inline h-4 w-4 text-[#2dd4bf]" /> Emergency? Do not search for a doctor. Call <a href="tel:112" className="font-bold underline">112</a>.
          <div className="mt-2 text-xs text-white/60">Want to preview the product with fictional data? <Link href="/demo/doctors" className="underline">Demo mode</Link> (clearly marked, not real).</div></div>
      </div>
    </div>
  );
}
