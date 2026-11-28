import { Link, useSearch } from "wouter";
import { AlertTriangle, BadgeCheck, ExternalLink, Lock, SearchX, Stethoscope } from "lucide-react";
import { SPECIALITY_INFO } from "@shared/health";
import { doctorSearchUrl, searchUrl } from "@/lib/maps";
import { PageHeader } from "@/components/mg/Layout";

const ext = "inline-flex items-center gap-1 font-semibold text-[#0f9d94] underline";
export default function Doctors() {
  const spec = new URLSearchParams(useSearch()).get("speciality");
  return (
    <div>
      <PageHeader eyebrow="Doctor listings: not connected" title="Find a doctor safely" desc="MediGuide AI does not list doctors yet, because no authorised, accessible doctor registry or booking source is connected." />
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        {spec && <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900"><Stethoscope className="mr-1 inline h-4 w-4" />The assistant suggested the speciality <b>{spec}</b>: {SPECIALITY_INFO[spec] ?? "a speciality that may be relevant."} This is guidance, not a diagnosis or a referral. A general physician can also refer you. <b>MediGuide cannot recommend or book a specific doctor yet.</b> Use the official registers below, then <Link href={`/facilities?q=${encodeURIComponent(spec)}`} className="font-semibold underline">search facilities mentioning {spec}</Link> (a facility listing does not prove a doctor works there).</div>}
        <div className="rounded-2xl border-2 border-[#0f9d94] bg-white p-4" data-testid="doctor-search-block">
          <a href={spec ? doctorSearchUrl(spec) : searchUrl("doctors Bengaluru")} target="_blank" rel="noopener noreferrer" data-testid="doctor-search-button" className="flex items-center justify-center gap-2 rounded-xl bg-[#0b1f44] px-4 py-3.5 text-base font-semibold text-white hover:bg-[#12356f]"><Stethoscope className="h-5 w-5" />{spec ? `Find ${spec} doctors in Bengaluru` : "Find doctors in Bengaluru"}<ExternalLink className="h-4 w-4" /></a>
          <p className="mt-2 text-xs text-slate-600"><b>External results.</b> This opens Google Maps in a new tab. Google supplies the results; MediGuide has not verified those doctors, their qualifications, clinic affiliations or availability, and does not recommend any of them. Check registration on the official registers below before you book.</p>
        </div>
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
