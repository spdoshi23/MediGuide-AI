import { z } from "zod";
import { invokeLLM } from "./_core/llm";
import { SPECIALITIES, detectEmergency, type Guidance } from "../shared/health";

const SYSTEM = `You are MediGuide AI, a cautious healthcare NAVIGATION assistant for users in India. You are NOT a doctor.
Rules:
- Never give a definitive diagnosis. Say "possible explanations" and use hedged language.
- Never prescribe or recommend specific prescription medicines or doses. You may suggest general self-care (rest, fluids, monitoring) and say to ask a doctor/pharmacist about medicines.
- Ask 1-3 focused follow-up questions at a time (duration, severity 1-10, associated symptoms, age group, existing conditions, pregnancy where relevant, triggers). Prefer gathering info in the first 1-3 turns, then give guidance. If the user's message already has enough detail, or user answered follow-ups, move to stage "guidance".
- Always screen for emergency red flags (chest pain, breathlessness, stroke signs, severe bleeding, unconsciousness, seizures, suicidal thoughts, severe allergic reaction, high fever in infants, etc). If present set urgency "emergency", tell the user to call 112 immediately (India) and go to the nearest emergency department.
- Suggest 1-3 specialities ONLY from this list: ${SPECIALITIES.join(", ")}.
- Mental health crises: encourage calling 112 or Tele-MANAS 14416.
- Keep "reply" short (max ~120 words), warm, plain English, may use light markdown.
Respond with ONLY a JSON object (no code fences) with keys:
reply (string), followUpQuestions (string[] max 3), quickReplies (string[] max 5 short tappable answers to the follow-ups), urgency ("emergency"|"urgent"|"soon"|"routine"|"selfcare"|"unknown"), redFlags (string[] warning signs to watch for, specific to this complaint), possibleCauses ({name,note}[] max 4, cautious, empty while gathering), specialities (string[]), nextSteps (string[] max 4), selfCare (string[] max 4, no prescription drugs), stage ("gathering"|"guidance").
urgency meaning: emergency=call 112 now; urgent=see a doctor/urgent care within hours; soon=within 1-3 days; routine=routine appointment; selfcare=home care and monitor; unknown=still gathering.`;

const GuidanceSchema = z.object({
  reply: z.string(),
  followUpQuestions: z.array(z.string()).default([]),
  quickReplies: z.array(z.string()).default([]),
  urgency: z.enum(["emergency", "urgent", "soon", "routine", "selfcare", "unknown"]).default("unknown"),
  redFlags: z.array(z.string()).default([]),
  possibleCauses: z.array(z.object({ name: z.string(), note: z.string() })).default([]),
  specialities: z.array(z.string()).default([]),
  nextSteps: z.array(z.string()).default([]),
  selfCare: z.array(z.string()).default([]),
  stage: z.enum(["gathering", "guidance"]).default("gathering"),
});

function extractJson(text: string): unknown {
  let t = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  const s = t.indexOf("{"), e = t.lastIndexOf("}");
  if (s >= 0 && e > s) t = t.slice(s, e + 1);
  return JSON.parse(t);
}

async function askJson(system: string, messages: { role: "user" | "assistant"; content: string }[]) {
  const res = await invokeLLM({ messages: [{ role: "system", content: system }, ...messages] });
  const c = res.choices?.[0]?.message?.content;
  const text = typeof c === "string" ? c : Array.isArray(c) ? c.map((p: any) => p.text ?? "").join("") : "";
  if (!text) throw new Error("Empty LLM response");
  return extractJson(text);
}

const RULES: { re: RegExp; spec: string; cause: string; flags: string[] }[] = [
  { re: /heart|palpit|bp|blood pressure/i, spec: "Cardiology", cause: "Heart rhythm or blood-pressure related causes", flags: ["Chest pain or pressure", "Fainting", "Severe breathlessness"] },
  { re: /rash|itch|skin|acne|hair/i, spec: "Dermatology", cause: "Skin irritation, allergy or infection", flags: ["Rapidly spreading rash", "Swelling of lips/face", "Fever with rash"] },
  { re: /knee|back|joint|bone|fracture|shoulder|sprain/i, spec: "Orthopaedics", cause: "Muscle, joint or ligament strain", flags: ["Numbness or weakness in limbs", "Deformity after injury", "Unable to bear weight"] },
  { re: /headache|migraine|dizz|numb|seizure|tremor/i, spec: "Neurology", cause: "Tension, migraine or other nerve-related causes", flags: ["Sudden severe headache", "Weakness on one side", "Slurred speech"] },
  { re: /stomach|abdom|acid|vomit|diarr|nausea|constipat|gas/i, spec: "Gastroenterology", cause: "Digestive upset, infection or acidity", flags: ["Blood in vomit or stool", "Severe persistent abdominal pain", "Signs of dehydration"] },
  { re: /ear|throat|sinus|nose|tonsil/i, spec: "ENT", cause: "Infection or inflammation of ear, nose or throat", flags: ["Difficulty swallowing or breathing", "High fever", "Sudden hearing loss"] },
  { re: /child|baby|infant|toddler|my son|my daughter/i, spec: "Paediatrics", cause: "Common childhood infections", flags: ["Infant under 3 months with fever", "Refusing feeds", "Unusual drowsiness"] },
  { re: /period|pregnan|menstru|pcos/i, spec: "Gynaecology", cause: "Hormonal or reproductive health causes", flags: ["Heavy bleeding", "Severe pelvic pain", "Pregnancy with bleeding"] },
  { re: /cough|breath|asthma|wheez|chest/i, spec: "Pulmonology", cause: "Respiratory infection, allergy or airway irritation", flags: ["Struggling to breathe", "Coughing blood", "Blue lips"] },
  { re: /anxi|depress|stress|sleep|panic|mood/i, spec: "Psychiatry", cause: "Stress, anxiety or mood-related causes", flags: ["Thoughts of self-harm"] },
  { re: /eye|vision|sight/i, spec: "Ophthalmology", cause: "Eye irritation, infection or refractive causes", flags: ["Sudden vision loss", "Eye injury"] },
  { re: /sugar|diabet|thyroid|weight/i, spec: "Endocrinology", cause: "Blood sugar or thyroid related causes", flags: ["Confusion", "Very high thirst and urination with vomiting"] },
  { re: /urin|kidney|stone|prostate/i, spec: "Urology", cause: "Urinary infection or kidney stones", flags: ["Unable to pass urine", "Fever with flank pain", "Blood in urine"] },
  { re: /tooth|teeth|gum|dental/i, spec: "Dentistry", cause: "Cavity, gum infection or tooth sensitivity", flags: ["Facial swelling", "Fever with tooth pain"] },
];

export function fallbackGuidance(messages: { role: string; content: string }[], emergency: boolean): Guidance {
  const userText = messages.filter((m) => m.role === "user").map((m) => m.content).join(" ");
  const turns = messages.filter((m) => m.role === "user").length;
  const hit = RULES.find((r) => r.re.test(userText));
  const spec = hit?.spec ?? "General Physician";
  if (emergency) {
    return {
      reply: "**Some of what you described can be a medical emergency.** Please call **112** now or have someone take you to the nearest emergency department. Do not wait for online guidance.",
      followUpQuestions: [], quickReplies: [], urgency: "emergency",
      redFlags: ["Symptoms you described match emergency warning signs"],
      possibleCauses: [], specialities: ["General Physician"],
      nextSteps: ["Call 112 (India emergency number) immediately", "Do not drive yourself", "Stay with someone and keep the phone nearby"],
      selfCare: [], stage: "guidance", source: "demo-rules", emergencyKeywordDetected: true,
    };
  }
  if (turns < 2) {
    return {
      reply: "Thanks for sharing. *(Demo rules mode: the live AI is unavailable right now.)* A few quick questions so I can guide you safely:",
      followUpQuestions: ["How long have you had this?", "How severe is it from 1 to 10?", "Any fever, breathlessness, or other symptoms along with it?"],
      quickReplies: ["Since today", "2-3 days", "More than a week", "Mild", "Severe"],
      urgency: "unknown", redFlags: hit?.flags ?? [], possibleCauses: [], specialities: [spec],
      nextSteps: [], selfCare: [], stage: "gathering", source: "demo-rules",
    };
  }
  return {
    reply: `Based on what you've shared, a **${spec}** would be a sensible next step. *(Demo rules mode: the live AI is unavailable, so this guidance is generic.)* This is not a diagnosis.`,
    followUpQuestions: [], quickReplies: [], urgency: "soon", redFlags: hit?.flags ?? ["Symptoms suddenly worsen", "Difficulty breathing", "Confusion or fainting"],
    possibleCauses: [{ name: hit?.cause ?? "Common, self-limiting illness", note: "Only a clinician can examine you and tell what is going on." }],
    specialities: [spec], nextSteps: [`Book a visit with a ${spec} specialist in the next 1-3 days`, "Note when symptoms began and what makes them better or worse", "Carry past reports and a list of current medicines"],
    selfCare: ["Rest and drink enough fluids", "Monitor symptoms and keep a short diary"], stage: "guidance", source: "demo-rules",
  };
}

export async function chatGuidance(messages: { role: "user" | "assistant"; content: string }[], context: string): Promise<Guidance> {
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const emergency = messages.filter((m) => m.role === "user").some((m) => detectEmergency(m.content));
  try {
    const sys = SYSTEM + (context ? `\nUser profile context (private, optional): ${context}` : "") +
      (emergency ? "\nNOTE: The user's text matched an emergency keyword screen. Treat as urgency 'emergency' unless clearly negated." : "");
    const raw = await askJson(sys, messages.slice(-16));
    const g = GuidanceSchema.parse(raw);
    const specs = g.specialities.filter((s) => (SPECIALITIES as readonly string[]).includes(s));
    const out: Guidance = { ...g, specialities: specs, source: "ai", emergencyKeywordDetected: emergency };
    if (emergency) out.urgency = "emergency";
    if (out.urgency === "emergency" && !/112/.test(out.reply)) out.reply += "\n\n**Please call 112 now.**";
    return out;
  } catch (e) {
    console.error("[mediguide] LLM failed, using fallback", (e as Error).message);
    void lastUser;
    return fallbackGuidance(messages, emergency);
  }
}

export const SummarySchema = z.object({
  chiefComplaint: z.string(),
  symptoms: z.array(z.object({ name: z.string(), detail: z.string() })).default([]),
  duration: z.string().default("Not stated"),
  severity: z.string().default("Not stated"),
  relevantHistory: z.string().default("Not provided"),
  redFlagsReported: z.array(z.string()).default([]),
  possibleAreasToDiscuss: z.array(z.string()).default([]),
  suggestedSpecialities: z.array(z.string()).default([]),
  urgency: z.string().default("unknown"),
  questionsForDoctor: z.array(z.string()).default([]),
  selfCareSoFar: z.array(z.string()).default([]),
});
export type HealthSummary = z.infer<typeof SummarySchema> & { source: "ai" | "demo-rules" };

export async function buildSummary(messages: { role: "user" | "assistant"; content: string }[], profile: string, guidance: Guidance | null): Promise<HealthSummary> {
  const sys = `You create a concise, structured pre-consultation health summary a patient can hand to a doctor, from a chat with a navigation assistant. Use ONLY facts the user stated; write "Not stated" if missing. Do not diagnose or prescribe; "possibleAreasToDiscuss" must be hedged. Respond with ONLY a JSON object with keys: chiefComplaint (string), symptoms ({name,detail}[]), duration (string), severity (string), relevantHistory (string; include profile data given), redFlagsReported (string[]; only those the user actually reported), possibleAreasToDiscuss (string[]), suggestedSpecialities (string[]), urgency (string), questionsForDoctor (string[] max 5), selfCareSoFar (string[]).`;
  try {
    const raw = await askJson(sys, [{ role: "user", content: `Profile (private): ${profile || "none"}\n\nConversation:\n${messages.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n")}` }]);
    return { ...SummarySchema.parse(raw), source: "ai" };
  } catch (e) {
    console.error("[mediguide] summary fallback", (e as Error).message);
    const users = messages.filter((m) => m.role === "user").map((m) => m.content);
    return {
      chiefComplaint: users[0] ?? "Not stated",
      symptoms: users.map((u, i) => ({ name: i === 0 ? "Initial description" : `Update ${i}`, detail: u })),
      duration: "See conversation", severity: "See conversation", relevantHistory: profile || "Not provided",
      redFlagsReported: [], possibleAreasToDiscuss: guidance?.possibleCauses.map((c) => c.name) ?? [],
      suggestedSpecialities: guidance?.specialities ?? [], urgency: guidance?.urgency ?? "unknown",
      questionsForDoctor: ["What could be causing these symptoms?", "Which tests, if any, do I need?", "When should I seek urgent care?"],
      selfCareSoFar: guidance?.selfCare ?? [], source: "demo-rules",
    };
  }
}
