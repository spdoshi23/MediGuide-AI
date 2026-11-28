import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ChatMsg, Guidance } from "@shared/health";
import type { HealthSummary } from "../../../server/mediguide";
import { DEFAULT_CITY } from "@/data/providers";

// PRIVACY: everything here lives only in this browser's localStorage. Nothing is sent to a
// server except the chat text (and optional profile context) needed to get an AI reply.
export type Profile = {
  name: string; age: string; sex: string; bloodGroup: string; conditions: string; allergies: string; medications: string;
  emergencyContactName: string; emergencyContactPhone: string; shareWithAI: boolean;
};
export type Appointment = {
  id: string; providerId: string; doctorName: string; speciality: string; hospital: string; city: string;
  date: string; slot: string; mode: "In-person" | "Video"; patientName: string; reason: string; createdAt: number; status: "Requested";
};
export type UiMsg = ChatMsg & { guidance?: Guidance; id: string };
type State = {
  city: string; profile: Profile; saved: string[]; appointments: Appointment[];
  messages: UiMsg[]; guidance: Guidance | null; summary: HealthSummary | null; consent: boolean;
};
const EMPTY_PROFILE: Profile = { name: "", age: "", sex: "", bloodGroup: "", conditions: "", allergies: "", medications: "", emergencyContactName: "", emergencyContactPhone: "", shareWithAI: false };
const INITIAL: State = { city: DEFAULT_CITY, profile: EMPTY_PROFILE, saved: [], appointments: [], messages: [], guidance: null, summary: null, consent: false };
const KEY = "mediguide.v1";

type Ctx = State & {
  set: (patch: Partial<State>) => void;
  toggleSaved: (id: string) => void;
  addAppointment: (a: Appointment) => void;
  cancelAppointment: (id: string) => void;
  resetChat: () => void;
  clearAll: () => void;
};
const C = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(() => {
    try { return { ...INITIAL, ...JSON.parse(localStorage.getItem(KEY) || "{}"), city: DEFAULT_CITY, appointments: [] }; } catch { return INITIAL; }
  });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* quota */ } }, [s]);
  const value = useMemo<Ctx>(() => ({
    ...s,
    set: (p) => setS((x) => ({ ...x, ...p })),
    toggleSaved: (id) => setS((x) => ({ ...x, saved: x.saved.includes(id) ? x.saved.filter((i) => i !== id) : [...x.saved, id] })),
    addAppointment: (a) => setS((x) => ({ ...x, appointments: [a, ...x.appointments] })),
    cancelAppointment: (id) => setS((x) => ({ ...x, appointments: x.appointments.filter((a) => a.id !== id) })),
    resetChat: () => setS((x) => ({ ...x, messages: [], guidance: null, summary: null })),
    clearAll: () => { localStorage.removeItem(KEY); setS(INITIAL); },
  }), [s]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export const useStore = () => { const v = useContext(C); if (!v) throw new Error("StoreProvider missing"); return v; };

export function profileContext(p: Profile): string {
  if (!p.shareWithAI) return "";
  const parts = [p.age && `age ${p.age}`, p.sex && `sex ${p.sex}`, p.conditions && `known conditions: ${p.conditions}`, p.allergies && `allergies: ${p.allergies}`, p.medications && `current medicines: ${p.medications}`].filter(Boolean);
  return parts.join("; ");
}

export const URGENCY_META: Record<string, { label: string; tone: string; desc: string }> = {
  emergency: { label: "Emergency", tone: "bg-red-600 text-white", desc: "Call 112 now" },
  urgent: { label: "Urgent", tone: "bg-orange-500 text-white", desc: "Be seen within hours" },
  soon: { label: "See a doctor soon", tone: "bg-amber-400 text-amber-950", desc: "Within 1-3 days" },
  routine: { label: "Routine", tone: "bg-teal-600 text-white", desc: "Book a routine visit" },
  selfcare: { label: "Self-care", tone: "bg-emerald-600 text-white", desc: "Monitor at home" },
  unknown: { label: "Assessing", tone: "bg-slate-500 text-white", desc: "Gathering information" },
};
