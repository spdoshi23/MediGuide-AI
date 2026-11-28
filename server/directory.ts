import { and, desc, eq, gt, inArray, like, or, sql, count } from "drizzle-orm";
import { facilities, listingReports, sourceRuns } from "../drizzle/schema";
import { getDb } from "./db";
import { inBengaluruUrban, postcodeConflicts, validLocality, findPlaces } from "./geo";

/* ------------------------------------------------------------------ */
/* Source registry: every source we evaluated and its real status.     */
/* ------------------------------------------------------------------ */
export type SourceInfo = {
  id: string; name: string; covers: string; status: "connected" | "blocked" | "manual_only" | "not_evaluated";
  summary: string; accessNeeded?: string; fields: string[]; permittedUse: string; updateLimits: string; url: string; checkedOn: string;
};
export const SOURCES: SourceInfo[] = [
  {
    id: "osm", name: "OpenStreetMap (Overpass API)", covers: "Hospitals, clinics, diagnostic labs, pharmacies",
    status: "connected", url: "https://www.openstreetmap.org/copyright", checkedOn: "2026-11-28",
    summary: "Community-mapped open data, queried through the public Overpass API for the Bengaluru administrative boundary. Records are NOT verified by any health authority.",
    fields: ["name", "category", "coordinates", "address parts (when mapped)", "phone (when mapped)", "opening hours (when mapped)", "website", "operator", "facility-level speciality tag", "record last-edited date"],
    permittedUse: "Open Database Licence (ODbL): attribution to 'OpenStreetMap contributors' is required and shown. Overpass public instance is for fair use.",
    updateLimits: "Public Overpass guideline: under ~10,000 requests/day and ~1 GB/day. MediGuide makes at most one full-city query per refresh, no more than once every 20 hours, never per user request.",
  },
  {
    id: "abdm_hfr", name: "ABDM Health Facility Registry (HFR)", covers: "Verified public + private facilities across systems of medicine",
    status: "blocked", url: "https://facility.abdm.gov.in/", checkedOn: "2026-11-28",
    summary: "The authoritative national facility registry. No public open API or bulk download is documented. Automated requests from our server to the portal are rejected (HTTP 403), and ABDM APIs are issued to onboarded organisations through the ABDM sandbox. We did not scrape or try to bypass this.",
    accessNeeded: "Register the organisation on the ABDM sandbox (sandbox.abdm.gov.in), obtain client credentials, complete ABDM's onboarding / production approval, and get written confirmation that facility-search data may be displayed in a consumer directory. Contact: abdm@nha.gov.in, 1800-11-4477.",
    fields: ["HFR facility ID", "registered name", "facility type & ownership", "systems of medicine", "address, state/district", "geo-location", "services offered", "status / verification by ABDM"],
    permittedUse: "Only under ABDM onboarding terms (not yet agreed).", updateLimits: "Not published; set by ABDM agreement.",
  },
  {
    id: "abdm_nmr", name: "National Medical Register (NMR) / Healthcare Professionals Registry (HPR)", covers: "Registered doctors (and other professionals) - registration verification",
    status: "blocked", url: "https://nmr.abdm.gov.in/", checkedOn: "2026-11-28",
    summary: "Authoritative doctor registration data. No public API is documented; portal requests from our server are rejected (HTTP 403). Access is through ABDM onboarding. Therefore MediGuide lists NO doctors and verifies NO registrations itself.",
    accessNeeded: "ABDM sandbox + production onboarding with HPR/NMR lookup scope, plus data-use approval from NMC/NHA. Doctor consent flows (HPR) are required before showing practice details such as workplace or availability.",
    fields: ["registration number & council", "name", "qualification", "registration status (active / suspended / removed)", "speciality (if provided)", "HPR ID", "linked facilities (if consented)"],
    permittedUse: "Only under ABDM / NMC approval (not yet obtained).", updateLimits: "Not published.",
  },
  {
    id: "nmc_imr", name: "NMC Indian Medical Register (web search)", covers: "State-council registered doctors",
    status: "manual_only", url: "https://www.nmc.org.in/information-desk/indian-medical-register/", checkedOn: "2026-11-28",
    summary: "Public web search form intended for individuals. NMC's terms forbid obtaining information 'through any means not intentionally made available'; there is no published API. MediGuide therefore does not automate it - it links users to search themselves.",
    accessNeeded: "A written API/data-sharing agreement with NMC. Third-party 'NMC verification APIs' exist commercially but are not NMC-authorised sources, so we did not use them.",
    fields: ["name", "registration number", "state medical council", "year of registration", "qualification"],
    permittedUse: "Manual, individual lookups only.", updateLimits: "Not applicable.",
  },
  {
    id: "ka_arogya", name: "Karnataka empanelled hospital list (Arogya Karnataka / SAST)", covers: "Hospitals empanelled under a state health scheme (not all hospitals)",
    status: "not_evaluated", url: "https://sast.karnataka.gov.in/sast/arogya/hos.php", checkedOn: "2026-11-28",
    summary: "A scheme-specific web list, not a general directory and with no published API or reuse licence. Not integrated. A data-sharing request to the Karnataka health department would be needed.",
    accessNeeded: "Written permission / open-data licence from SAST / Department of Health & Family Welfare, Karnataka.",
    fields: ["hospital name", "district", "scheme empanelment"], permittedUse: "Unknown - not assumed.", updateLimits: "Unknown.",
  },
  {
    id: "booking", name: "Appointment booking & doctor availability", covers: "Real slots and confirmations",
    status: "blocked", url: "", checkedOn: "2026-11-28",
    summary: "No booking or scheduling integration exists. MediGuide never shows availability and never confirms an appointment.",
    accessNeeded: "Partnership APIs with clinics / hospital HIS or ABDM Scan & Share / scheduling services.",
    fields: ["available slots", "booking confirmation", "fees"], permittedUse: "Partner agreement.", updateLimits: "Per partner.",
  },
  {
    id: "beds", name: "Emergency-bed availability & ambulance dispatch", covers: "Live emergency capacity",
    status: "blocked", url: "", checkedOn: "2026-11-28",
    summary: "No source connected. MediGuide shows no emergency-bed data and no ambulance tracking. Call 112.",
    accessNeeded: "Karnataka health department / hospital information-system feeds; 108/112 service partnership.",
    fields: ["ICU / ER bed counts", "ambulance status"], permittedUse: "Government / hospital agreement.", updateLimits: "Per agreement.",
  },
];

/* ------------------------------------------------------------------ */
/* OSM ingestion                                                       */
/* ------------------------------------------------------------------ */
const OVERPASS = "https://overpass-api.de/api/interpreter";
const UA = "MediGuideAI/0.1 (healthcare directory MVP; respects Overpass fair-use; contact via app)";
const MIN_SUCCESS_INTERVAL_MS = 20 * 3600_000;
const MIN_RETRY_AFTER_FAIL_MS = 30 * 60_000;
export const STALE_AFTER_MS = 48 * 3600_000;
const QUERY = `[out:json][timeout:120];
area["name"="Bengaluru"]["boundary"="administrative"]->.a;
( nwr["amenity"~"^(hospital|clinic|doctors|pharmacy|dentist)$"](area.a);
  nwr["healthcare"~"^(hospital|clinic|doctor|centre|pharmacy|laboratory|dentist|diagnostic)$"](area.a); );
out center tags meta;`;

type OsmEl = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; timestamp?: string; tags?: Record<string, string> };

function classify(t: Record<string, string>): { category: "hospital" | "clinic" | "diagnostic" | "pharmacy"; subtype: string } | null {
  const a = t.amenity, h = t.healthcare;
  if (a === "hospital" || h === "hospital") return { category: "hospital", subtype: "Hospital" };
  if (h === "laboratory" || h === "diagnostic" || /radiology|diagnostic/i.test(t["healthcare:speciality"] || "") && !a) return { category: "diagnostic", subtype: "Diagnostic / laboratory" };
  if (a === "pharmacy" || h === "pharmacy") return { category: "pharmacy", subtype: "Pharmacy" };
  if (a === "dentist" || h === "dentist") return { category: "clinic", subtype: "Dental clinic" };
  if (a === "doctors" || h === "doctor") return { category: "clinic", subtype: "Doctor's practice (listing only)" };
  if (a === "clinic" || h === "clinic" || h === "centre") return { category: "clinic", subtype: "Clinic / health centre" };
  return null;
}
const clip = (v: string | undefined, n: number) => (v ? v.trim().slice(0, n) || null : null);

export function mapElement(e: OsmEl, fetchedAt: Date) {
  const t = e.tags ?? {};
  const name = (t.name || t["name:en"] || "").trim();
  const lat = e.lat ?? e.center?.lat, lng = e.lon ?? e.center?.lon;
  const cls = classify(t);
  if (!name || lat === undefined || lng === undefined || !cls) return { skip: !name ? ("noname" as const) : ("other" as const) };
  // Scope: coordinates must fall inside the Bengaluru Urban boundary; address text that contradicts it is excluded.
  if (!inBengaluruUrban(lat, lng) || postcodeConflicts(t["addr:postcode"])) return { skip: "outside" as const };
  const street = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ") || null;
  const rawLocality = t["addr:suburb"] || t["addr:neighbourhood"] || t["addr:locality"] || null;
  const locality = validLocality(rawLocality, lat, lng) ? rawLocality : null;
  const addressFull = t["addr:full"] || [street, locality, /bengal|bangal|banglaor|bengal/i.test(t["addr:city"] ?? "") ? t["addr:city"] : null, t["addr:postcode"]].filter(Boolean).join(", ") || null;
  const phone = t.phone || t["contact:phone"] || t["contact:mobile"] || null;
  const website = t.website || t["contact:website"] || null;
  return {
    row: {
      id: `osm:${e.type}/${e.id}`, sourceId: "osm", sourceRef: `${e.type}/${e.id}`, name: name.slice(0, 300),
      category: cls.category, subtype: cls.subtype, speciality: clip(t["healthcare:speciality"], 300),
      lat, lng, street: clip(street ?? undefined, 300), locality: clip(locality ?? undefined, 150), postcode: clip(t["addr:postcode"], 16),
      addressFull: clip(addressFull ?? undefined, 500), phone: clip(phone ?? undefined, 200),
      website: website && /^https?:\/\//i.test(website) ? website.slice(0, 500) : null,
      openingHours: clip(t.opening_hours, 500), operator: clip(t.operator, 200), emergencyTag: clip(t.emergency, 16),
      sourceUpdatedAt: e.timestamp ? new Date(e.timestamp) : null, sourceCheckDate: clip(t.check_date, 16),
      fetchedAt, verificationStatus: "source_listed" as const, verifiedAt: null, active: true,
    },
  };
}

let running = false;
export async function refreshOsm(trigger: "schedule" | "manual" | "startup"): Promise<{ ok: boolean; message: string; runId?: number }> {
  const db = await getDb();
  if (!db) return { ok: false, message: "Database unavailable" };
  if (running) return { ok: false, message: "A refresh is already running" };
  // rate-limit policy (also across instances via DB)
  const [last] = await db.select().from(sourceRuns).where(eq(sourceRuns.sourceId, "osm")).orderBy(desc(sourceRuns.id)).limit(1);
  const now = Date.now();
  if (last) {
    const age = now - last.startedAt.getTime();
    if (last.status === "running" && age < 10 * 60_000) return { ok: false, message: "A refresh is already running" };
    if (last.status === "success" && age < MIN_SUCCESS_INTERVAL_MS) return { ok: false, message: `Skipped: last successful refresh was ${Math.round(age / 3600_000)}h ago. Source fair-use policy allows one refresh per ~20h.` };
    if (last.status === "failed" && age < MIN_RETRY_AFTER_FAIL_MS) return { ok: false, message: `Skipped: last attempt failed ${Math.round(age / 60_000)} min ago; retrying is limited to every 30 min.` };
  }
  running = true;
  const [ins] = await db.insert(sourceRuns).values({ sourceId: "osm", status: "running", trigger });
  const runId = (ins as any).insertId as number;
  try {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 150_000);
    const res = await fetch(OVERPASS, { method: "POST", headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(QUERY), signal: ctrl.signal });
    clearTimeout(to);
    if (!res.ok) throw new Error(`Overpass responded HTTP ${res.status}${res.status === 429 ? " (rate limited)" : res.status === 504 ? " (server busy)" : ""}`);
    const json = (await res.json()) as { elements?: OsmEl[]; osm3s?: { timestamp_osm_base?: string }; remark?: string };
    if (json.remark && /error|timed out|out of memory/i.test(json.remark)) throw new Error("Overpass remark: " + json.remark.slice(0, 200));
    const els = json.elements ?? [];
    const fetchedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
    const rows: any[] = [];
    let noName = 0;
    for (const e of els) { const m = mapElement(e, fetchedAt); if ("row" in m && m.row) rows.push(m.row); else if (m.skip === "noname") noName++; }
    const [{ n: prev }] = await db.select({ n: count() }).from(facilities).where(eq(facilities.active, true));
    if (rows.length < 200 || (prev > 0 && rows.length < prev * 0.5)) throw new Error(`Sanity check failed: only ${rows.length} usable records (previously ${prev}). Existing data kept.`);
    for (let i = 0; i < rows.length; i += 300) {
      const chunk = rows.slice(i, i + 300);
      await db.insert(facilities).values(chunk).onDuplicateKeyUpdate({ set: {
        name: sql`VALUES(name)`, category: sql`VALUES(category)`, subtype: sql`VALUES(subtype)`, speciality: sql`VALUES(speciality)`, lat: sql`VALUES(lat)`, lng: sql`VALUES(lng)`,
        street: sql`VALUES(street)`, locality: sql`VALUES(locality)`, postcode: sql`VALUES(postcode)`, addressFull: sql`VALUES(addressFull)`, phone: sql`VALUES(phone)`,
        website: sql`VALUES(website)`, openingHours: sql`VALUES(openingHours)`, operator: sql`VALUES(operator)`, emergencyTag: sql`VALUES(emergencyTag)`,
        sourceUpdatedAt: sql`VALUES(sourceUpdatedAt)`, sourceCheckDate: sql`VALUES(sourceCheckDate)`, fetchedAt: sql`VALUES(fetchedAt)`, active: sql`VALUES(active)`,
      } });
    }
    // records not seen in this successful full run are no longer listed by the source
    const gone = await db.update(facilities).set({ active: false }).where(and(eq(facilities.sourceId, "osm"), eq(facilities.active, true), sql`${facilities.fetchedAt} < ${fetchedAt}`));
    const deactivated = (gone as any)[0]?.affectedRows ?? 0;
    await db.update(sourceRuns).set({ status: "success", finishedAt: new Date(), fetched: els.length, upserted: rows.length, deactivated, excludedNoName: noName, sourceTimestamp: json.osm3s?.timestamp_osm_base ?? null }).where(eq(sourceRuns.id, runId));
    return { ok: true, message: `Refreshed ${rows.length} listings`, runId };
  } catch (e) {
    const msg = e instanceof Error ? (e.name === "AbortError" ? "Timed out waiting for Overpass" : e.message) : String(e);
    console.error("[directory] refresh failed:", msg);
    await db.update(sourceRuns).set({ status: "failed", finishedAt: new Date(), error: msg.slice(0, 900) }).where(eq(sourceRuns.id, runId));
    return { ok: false, message: msg, runId };
  } finally { running = false; }
}

/** Called on boot and hourly: refresh only if the policy allows and data is missing/old. */
export function startRefreshScheduler() {
  const tick = async (trigger: "startup" | "schedule") => {
    try {
      const db = await getDb(); if (!db) return;
      const [{ n }] = await db.select({ n: count() }).from(facilities);
      const [ok] = await db.select().from(sourceRuns).where(and(eq(sourceRuns.sourceId, "osm"), eq(sourceRuns.status, "success"))).orderBy(desc(sourceRuns.id)).limit(1);
      if (n === 0 || !ok || Date.now() - ok.startedAt.getTime() > 24 * 3600_000) await refreshOsm(trigger);
    } catch (e) { console.error("[directory] scheduler error", e); }
  };
  setTimeout(() => void tick("startup"), 8000);
  setInterval(() => void tick("schedule"), 3600_000);
}

/* ------------------------------------------------------------------ */
/* Queries                                                             */
/* ------------------------------------------------------------------ */
export type SearchInput = { q?: string; category?: "hospital" | "clinic" | "diagnostic" | "pharmacy"; locality?: string; speciality?: string; hasPhone?: boolean; hasHours?: boolean; hasAddress?: boolean; page: number; pageSize: number; near?: { lat: number; lng: number }; mapMode?: boolean };

export async function searchFacilities(i: SearchInput) {
  const db = await getDb();
  if (!db) return { items: [], total: 0 };
  const conds = [eq(facilities.active, true)];
  if (i.category) conds.push(eq(facilities.category, i.category));
  if (i.locality) conds.push(eq(facilities.locality, i.locality));
  if (i.speciality) conds.push(like(facilities.speciality, `%${i.speciality.replace(/[%_]/g, "")}%`));
  if (i.hasPhone) conds.push(sql`${facilities.phone} IS NOT NULL`);
  if (i.hasHours) conds.push(sql`${facilities.openingHours} IS NOT NULL`);
  if (i.hasAddress) conds.push(sql`${facilities.addressFull} IS NOT NULL`);
  if (i.q?.trim()) {
    const t = `%${i.q.trim().replace(/[%_]/g, "")}%`;
    conds.push(or(like(facilities.name, t), like(facilities.locality, t), like(facilities.addressFull, t), like(facilities.operator, t), like(facilities.speciality, t))!);
  }
  const where = and(...conds);
  const [{ n }] = await db.select({ n: count() }).from(facilities).where(where);
  const order = i.near ? sql`(POW(${facilities.lat} - ${i.near.lat}, 2) + POW((${facilities.lng} - ${i.near.lng}) * 0.975, 2)) ASC` : sql`${facilities.name} ASC`;
  const items = await db.select().from(facilities).where(where).orderBy(order).limit(i.mapMode ? 300 : i.pageSize).offset(i.mapMode ? 0 : i.page * i.pageSize);
  return { items, total: n };
}

export async function facets() {
  const db = await getDb();
  if (!db) return { categories: [], localities: [], specialities: [], total: 0 };
  const act = eq(facilities.active, true);
  const categories = await db.select({ k: facilities.category, n: count() }).from(facilities).where(act).groupBy(facilities.category);
  const localities = await db.select({ k: facilities.locality, n: count() }).from(facilities).where(and(act, sql`${facilities.locality} IS NOT NULL`)).groupBy(facilities.locality).orderBy(desc(count())).limit(60);
  const specs = await db.select({ s: facilities.speciality }).from(facilities).where(and(act, sql`${facilities.speciality} IS NOT NULL`));
  const sc = new Map<string, number>();
  for (const r of specs) for (const p of (r.s ?? "").split(";")) { const k = p.trim().toLowerCase().replace(/_/g, " "); if (k) sc.set(k, (sc.get(k) ?? 0) + 1); }
  const specialities = Array.from(sc.entries()).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, n]) => ({ k, n }));
  return { categories, localities, specialities, total: categories.reduce((a, c) => a + c.n, 0) };
}

export async function getByIds(ids: string[]) {
  const db = await getDb();
  if (!db || ids.length === 0) return [];
  return db.select().from(facilities).where(inArray(facilities.id, ids.slice(0, 100)));
}

export async function sourceStatus() {
  const db = await getDb();
  const runs = db ? await db.select().from(sourceRuns).where(eq(sourceRuns.sourceId, "osm")).orderBy(desc(sourceRuns.id)).limit(8) : [];
  const lastOk = runs.find((r) => r.status === "success");
  const lastRun = runs[0];
  let coverage: any = null;
  if (db) {
    const act = eq(facilities.active, true);
    const [t] = await db.select({
      total: count(),
      withAddress: sql<number>`SUM(${facilities.addressFull} IS NOT NULL)`, withPhone: sql<number>`SUM(${facilities.phone} IS NOT NULL)`,
      withHours: sql<number>`SUM(${facilities.openingHours} IS NOT NULL)`, withLocality: sql<number>`SUM(${facilities.locality} IS NOT NULL)`,
      withCheckDate: sql<number>`SUM(${facilities.sourceCheckDate} IS NOT NULL)`, olderThan2y: sql<number>`SUM(${facilities.sourceUpdatedAt} < DATE_SUB(NOW(), INTERVAL 2 YEAR))`,
    }).from(facilities).where(act);
    // coarse zones relative to the city centre (12.9716, 77.5946)
    const zones = await db.select({
      z: sql<string>`CONCAT(IF(${facilities.lat} >= 12.9716, 'N', 'S'), IF(${facilities.lng} >= 77.5946, 'E', 'W'))`, n: count(),
      ph: sql<number>`SUM(${facilities.phone} IS NOT NULL)`,
    }).from(facilities).where(act).groupBy(sql`1`);
    const [reports] = await db.select({ n: count() }).from(listingReports).where(eq(listingReports.status, "open"));
    coverage = { ...t, zones, openReports: reports.n };
  }
  const ageMs = lastOk ? Date.now() - lastOk.startedAt.getTime() : null;
  return {
    sources: SOURCES, runs, lastSuccessAt: lastOk?.finishedAt ?? null, lastRunStatus: lastRun?.status ?? null, lastError: lastRun?.status === "failed" ? lastRun.error : null,
    stale: ageMs === null || ageMs > STALE_AFTER_MS, ageHours: ageMs === null ? null : Math.round(ageMs / 3600_000), sourceTimestamp: lastOk?.sourceTimestamp ?? null, coverage,
  };
}

const rate = new Map<string, number[]>();
export async function addReport(ip: string, input: { facilityId: string; reason: any; details?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database unavailable");
  const hits = (rate.get(ip) ?? []).filter((t) => Date.now() - t < 3600_000);
  if (hits.length >= 10) throw new Error("Too many reports from this connection. Please try again later.");
  const [f] = await db.select({ id: facilities.id }).from(facilities).where(eq(facilities.id, input.facilityId)).limit(1);
  if (!f) throw new Error("Listing not found");
  rate.set(ip, [...hits, Date.now()]);
  await db.insert(listingReports).values({ facilityId: input.facilityId, reason: input.reason, details: input.details?.slice(0, 1000) });
}

/* ------------------------------------------------------------------ */
/* Speciality search over OpenStreetMap practice/clinic listings.      */
/* The speciality is the tag volunteers put on the PLACE. It never      */
/* proves that a named individual practises there.                      */
/* ------------------------------------------------------------------ */
const SPEC_TAGS: Record<string, string[]> = {
  "General Physician": ["general", "internal", "family"], Cardiology: ["cardio"], Dermatology: ["dermat"], Orthopaedics: ["orthop"],
  Neurology: ["neuro"], Gastroenterology: ["gastro", "hepat"], ENT: ["otolaryn", "ent", "ear"], Paediatrics: ["paediatric", "pediatric"],
  Gynaecology: ["gynae", "gyne", "obstet"], Pulmonology: ["pulmon", "chest"], Psychiatry: ["psychiat"], Ophthalmology: ["ophthal", "eye"],
  Endocrinology: ["endocrin", "diabet"], Urology: ["urolog"], Dentistry: ["dent", "orthodont", "endodont"],
};
export async function doctorSearch(i: { speciality: string; locality?: string; limit?: number }) {
  const db = await getDb();
  const tags = SPEC_TAGS[i.speciality];
  if (!db || !tags) return { items: [], total: 0, area: null as null | { name: string; radiusKm: number }, matchedBy: "none" as const };
  const conds = [eq(facilities.active, true), or(eq(facilities.category, "clinic"), eq(facilities.category, "hospital"))!];
  // match on the START of a semicolon-separated tag, so "ent" cannot match "dentist"
  const tagConds = tags.map((t) => sql`CONCAT(";", LOWER(${facilities.speciality})) LIKE ${`%;${t}%`}`);
  if (i.speciality === "Dentistry") tagConds.push(eq(facilities.subtype, "Dental clinic"));
  conds.push(or(...tagConds)!);
  let area: null | { name: string; radiusKm: number } = null;
  const loc = i.locality?.trim();
  let near: { lat: number; lng: number } | null = null;
  if (loc) {
    const hit = findPlaces(loc);
    if (hit) { near = hit; area = { name: loc, radiusKm: 4 }; }
    else { const t = `%${loc.replace(/[%_]/g, "")}%`; conds.push(or(like(facilities.addressFull, t), like(facilities.locality, t), like(facilities.name, t))!); }
  }
  if (near) {
    const d = sql`(POW((${facilities.lat} - ${near.lat}) * 111.2, 2) + POW((${facilities.lng} - ${near.lng}) * 108.4, 2))`;
    conds.push(sql`${d} <= 16`);
    const where = and(...conds);
    const [{ n }] = await db.select({ n: count() }).from(facilities).where(where);
    const items = await db.select().from(facilities).where(where).orderBy(d).limit(i.limit ?? 30);
    return { items, total: n, area, matchedBy: "place" as const };
  }
  const where = and(...conds);
  const [{ n }] = await db.select({ n: count() }).from(facilities).where(where);
  const items = await db.select().from(facilities).where(where).orderBy(sql`${facilities.phone} IS NULL`, facilities.name).limit(i.limit ?? 30);
  return { items, total: n, area, matchedBy: loc ? ("text" as const) : ("none" as const) };
}
