// ALL LISTINGS BELOW ARE FICTIONAL DEMO DATA. Names, ratings, fees, phone numbers and
// availability are procedurally generated for demonstration only and are NOT real or verified.
// Integration point: replace `getProviders(city)` with a call to a verified provider directory API.
import { SPECIALITIES } from "@shared/health";

export type City = { name: string; state: string; lat: number; lng: number; areas: { name: string; lat: number; lng: number }[] };
export const CITIES: City[] = [
  { name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946, areas: [
    ["Indiranagar", 12.9784, 77.6408], ["Koramangala", 12.9352, 77.6245], ["Jayanagar", 12.9308, 77.5838], ["Whitefield", 12.9698, 77.75],
    ["HSR Layout", 12.9116, 77.6389], ["Malleshwaram", 13.0035, 77.5646], ["Hebbal", 13.0358, 77.597], ["Electronic City", 12.8452, 77.6602],
    ["Yelahanka", 13.1007, 77.5963], ["Banashankari", 12.9255, 77.5468]].map(([name, lat, lng]) => ({ name: name as string, lat: lat as number, lng: lng as number })) },
  { name: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777, areas: [["Bandra", 19.0596, 72.8295], ["Andheri", 19.1136, 72.8697], ["Powai", 19.1176, 72.906], ["Dadar", 19.0178, 72.8478], ["Thane", 19.2183, 72.9781], ["Colaba", 18.9067, 72.8147]].map(([name, lat, lng]) => ({ name: name as string, lat: lat as number, lng: lng as number })) },
  { name: "Delhi", state: "Delhi NCR", lat: 28.6139, lng: 77.209, areas: [["Saket", 28.5245, 77.2066], ["Dwarka", 28.5921, 77.046], ["Rohini", 28.7495, 77.0565], ["Lajpat Nagar", 28.5677, 77.2433], ["Karol Bagh", 28.6519, 77.1909], ["Vasant Kunj", 28.52, 77.1589]].map(([name, lat, lng]) => ({ name: name as string, lat: lat as number, lng: lng as number })) },
  { name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707, areas: [["Adyar", 13.0012, 80.2565], ["T Nagar", 13.0418, 80.2341], ["Anna Nagar", 13.085, 80.2101], ["Velachery", 12.9815, 80.218], ["Porur", 13.0382, 80.1565]].map(([name, lat, lng]) => ({ name: name as string, lat: lat as number, lng: lng as number })) },
  { name: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867, areas: [["Banjara Hills", 17.4156, 78.4347], ["Gachibowli", 17.4401, 78.3489], ["Madhapur", 17.4486, 78.3908], ["Secunderabad", 17.4399, 78.4983], ["Kondapur", 17.46, 78.364]].map(([name, lat, lng]) => ({ name: name as string, lat: lat as number, lng: lng as number })) },
  { name: "Pune", state: "Maharashtra", lat: 18.5204, lng: 73.8567, areas: [["Kothrud", 18.5074, 73.8077], ["Hinjewadi", 18.5912, 73.7389], ["Viman Nagar", 18.5679, 73.9143], ["Baner", 18.559, 73.7868], ["Kharadi", 18.5514, 73.9407]].map(([name, lat, lng]) => ({ name: name as string, lat: lat as number, lng: lng as number })) },
];
export const DEFAULT_CITY = "Bengaluru";

export type Doctor = {
  id: string; kind: "doctor"; name: string; speciality: string; qualification: string; experience: number;
  languages: string[]; fee: number; rating: number; reviews: number; hospitalId: string; hospital: string;
  area: string; city: string; lat: number; lng: number; availability: "today" | "tomorrow" | "this-week"; slots: string[];
  teleconsult: boolean; about: string; phone: string; demo: true;
};
export type FacilityType = "hospital" | "diagnostic" | "pharmacy";
export type Facility = {
  id: string; kind: FacilityType; name: string; area: string; city: string; lat: number; lng: number;
  rating: number; reviews: number; phone: string; address: string; open24x7: boolean; emergency?: boolean;
  beds?: number; specialities?: string[]; services: string[]; homeDelivery?: boolean; homeCollection?: boolean;
  distanceKm?: number; demo: true;
};
export type Provider = Doctor | Facility;

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const hash = (str: string) => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

const FIRST = ["Aarav", "Meera", "Kiran", "Ananya", "Rohan", "Sneha", "Vikram", "Divya", "Arjun", "Lakshmi", "Imran", "Priya", "Suresh", "Kavya", "Rahul", "Nandini", "Farah", "Harish", "Pooja", "Naveen", "Shalini", "Deepak", "Ritu", "Manoj", "Tara", "Gautam", "Isha", "Sanjay", "Neha", "Varun"];
const LAST = ["Rao", "Iyer", "Nair", "Sharma", "Gowda", "Menon", "Kulkarni", "Reddy", "Bhat", "Das", "Khan", "Patel", "Shetty", "Joshi", "Verma", "Pillai", "Hegde", "Mehta", "Naidu", "Banerjee"];
const LANGS = ["English", "Hindi", "Kannada", "Tamil", "Telugu", "Malayalam", "Marathi"];
const CITY_LANGS: Record<string, string[]> = { Bengaluru: ["Kannada", "Hindi", "Tamil", "Telugu"], Mumbai: ["Marathi", "Hindi"], Delhi: ["Hindi"], Chennai: ["Tamil", "Telugu"], Hyderabad: ["Telugu", "Hindi"], Pune: ["Marathi", "Hindi"] };
const QUAL: Record<string, string> = { "General Physician": "MBBS, MD (Internal Medicine)", Cardiology: "MBBS, MD, DM (Cardiology)", Dermatology: "MBBS, MD (Dermatology)", Orthopaedics: "MBBS, MS (Orthopaedics)", Neurology: "MBBS, MD, DM (Neurology)", Gastroenterology: "MBBS, MD, DM (Gastroenterology)", ENT: "MBBS, MS (ENT)", Paediatrics: "MBBS, MD (Paediatrics)", Gynaecology: "MBBS, MS (Obs & Gyn)", Pulmonology: "MBBS, MD (Pulmonary Medicine)", Psychiatry: "MBBS, MD (Psychiatry)", Ophthalmology: "MBBS, MS (Ophthalmology)", Endocrinology: "MBBS, MD, DM (Endocrinology)", Urology: "MBBS, MS, MCh (Urology)", Dentistry: "BDS, MDS" };
const HOSP_A = ["Lakeview", "Sunrise", "Cedar", "Banyan", "Harmony", "Evergreen", "Meridian", "Crescent", "Orchid", "Lotus", "Pinnacle", "Serene"];
const HOSP_B = ["Multispeciality Hospital", "Medical Centre", "Care Hospital", "Institute of Medicine", "Heart & Wellness Hospital", "Specialty Hospital"];
const DIAG_B = ["Diagnostics", "Imaging & Labs", "Pathology Centre", "Scan & Lab"];
const PHARM_B = ["Pharmacy", "MedPoint", "Chemists", "Health Store"];

const slotsFor = (r: () => number, av: string) => {
  const all = ["09:00", "09:30", "10:00", "10:30", "11:30", "12:00", "14:00", "14:30", "15:30", "16:00", "17:00", "18:00", "18:30"];
  const n = av === "today" ? 3 : 5;
  return all.filter(() => r() > 0.5).slice(0, n).concat(all[1]).filter((v, i, a) => a.indexOf(v) === i).sort();
};

const cache = new Map<string, { doctors: Doctor[]; facilities: Facility[] }>();
export function getProviders(cityName: string) {
  if (cache.has(cityName)) return cache.get(cityName)!;
  const city = CITIES.find((c) => c.name === cityName) ?? CITIES[0];
  const r = rng(hash(city.name));
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const jitter = (v: number) => v + (r() - 0.5) * 0.012;
  const facilities: Facility[] = [];
  const nH = city.name === "Bengaluru" ? 12 : 7, nD = city.name === "Bengaluru" ? 8 : 4, nP = city.name === "Bengaluru" ? 10 : 5;
  const used = new Set<string>();
  const uniq = (gen: () => string) => { let n = gen(); let t = 0; while (used.has(n) && t++ < 30) n = gen(); used.add(n); return n; };
  for (let i = 0; i < nH; i++) {
    const a = city.areas[i % city.areas.length];
    const name = uniq(() => `${pick(HOSP_A)} ${pick(HOSP_B)}`);
    const specs = [...SPECIALITIES].filter(() => r() > 0.4);
    facilities.push({ id: `${city.name}-h${i}`, kind: "hospital", name, area: a.name, city: city.name, lat: jitter(a.lat), lng: jitter(a.lng), rating: +(3.8 + r() * 1.1).toFixed(1), reviews: 120 + Math.floor(r() * 2400), phone: `+91 00000 ${10000 + Math.floor(r() * 89999)}`, address: `${10 + Math.floor(r() * 400)}, Main Road, ${a.name}, ${city.name}`, open24x7: true, emergency: i % 4 !== 3, beds: 60 + Math.floor(r() * 450), specialities: specs.length ? specs : ["General Physician"], services: ["24x7 Emergency", "ICU", "Pharmacy", "Ambulance (demo)", "Pathology", "Radiology"].filter(() => r() > 0.25), demo: true });
  }
  for (let i = 0; i < nD; i++) {
    const a = city.areas[(i * 3 + 1) % city.areas.length];
    facilities.push({ id: `${city.name}-d${i}`, kind: "diagnostic", name: uniq(() => `${pick(HOSP_A)} ${pick(DIAG_B)}`), area: a.name, city: city.name, lat: jitter(a.lat), lng: jitter(a.lng), rating: +(3.9 + r() * 1.0).toFixed(1), reviews: 60 + Math.floor(r() * 900), phone: `+91 00000 ${10000 + Math.floor(r() * 89999)}`, address: `${5 + Math.floor(r() * 200)}, ${a.name} Cross Road, ${city.name}`, open24x7: r() > 0.8, services: ["Blood tests", "X-Ray", "Ultrasound", "MRI", "CT Scan", "ECG", "Full-body health checks"].filter(() => r() > 0.35), homeCollection: r() > 0.3, demo: true });
  }
  for (let i = 0; i < nP; i++) {
    const a = city.areas[(i * 2) % city.areas.length];
    facilities.push({ id: `${city.name}-p${i}`, kind: "pharmacy", name: uniq(() => `${pick(HOSP_A)} ${pick(PHARM_B)}`), area: a.name, city: city.name, lat: jitter(a.lat), lng: jitter(a.lng), rating: +(3.9 + r() * 1.0).toFixed(1), reviews: 30 + Math.floor(r() * 600), phone: `+91 00000 ${10000 + Math.floor(r() * 89999)}`, address: `${1 + Math.floor(r() * 99)}, ${a.name}, ${city.name}`, open24x7: i % 3 === 0, services: ["Prescription medicines", "OTC & wellness", "Baby care", "Medical devices"].filter(() => r() > 0.3), homeDelivery: r() > 0.35, demo: true });
  }
  const hospitals = facilities.filter((f) => f.kind === "hospital");
  const doctors: Doctor[] = [];
  const perSpec = city.name === "Bengaluru" ? 3 : 2;
  let n = 0;
  for (const spec of SPECIALITIES) {
    for (let k = 0; k < perSpec + (spec === "General Physician" ? 2 : 0); k++) {
      const h = pick(hospitals);
      const nm = uniq(() => `Dr. ${pick(FIRST)} ${pick(LAST)}`);
      const av = pick(["today", "today", "tomorrow", "this-week"] as const);
      const langs = ["English", ...CITY_LANGS[city.name].filter(() => r() > 0.4)];
      const exp = 4 + Math.floor(r() * 28);
      doctors.push({ id: `${city.name}-doc${n++}`, kind: "doctor", name: nm, speciality: spec, qualification: QUAL[spec], experience: exp, languages: Array.from(new Set(langs.concat(r() > 0.7 ? [pick(LANGS)] : []))), fee: Math.round((300 + r() * 1100 + (exp > 15 ? 250 : 0)) / 50) * 50, rating: +(3.9 + r() * 1.05).toFixed(1), reviews: 20 + Math.floor(r() * 700), hospitalId: h.id, hospital: h.name, area: h.area, city: city.name, lat: h.lat + (r() - 0.5) * 0.002, lng: h.lng + (r() - 0.5) * 0.002, availability: av, slots: slotsFor(r, av), teleconsult: r() > 0.4, about: `Fictional demo profile. Sees patients with common ${spec.toLowerCase()} concerns, focusing on clear explanations and shared decision-making.`, phone: `+91 00000 ${10000 + Math.floor(r() * 89999)}`, demo: true });
    }
  }
  const res = { doctors, facilities };
  cache.set(cityName, res);
  return res;
}

export function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
export function findProvider(id: string): Provider | undefined {
  const cityName = id.split("-")[0];
  const { doctors, facilities } = getProviders(cityName);
  return [...doctors, ...facilities].find((p) => p.id === id);
}
