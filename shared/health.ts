export const SPECIALITIES = [
  "General Physician", "Cardiology", "Dermatology", "Orthopaedics", "Neurology",
  "Gastroenterology", "ENT", "Paediatrics", "Gynaecology", "Pulmonology",
  "Psychiatry", "Ophthalmology", "Endocrinology", "Urology", "Dentistry",
] as const;
export type Speciality = (typeof SPECIALITIES)[number];
export type Urgency = "emergency" | "urgent" | "soon" | "routine" | "selfcare" | "unknown";

export type Guidance = {
  reply: string;
  followUpQuestions: string[];
  quickReplies: string[];
  urgency: Urgency;
  redFlags: string[];
  possibleCauses: { name: string; note: string }[];
  specialities: string[];
  nextSteps: string[];
  selfCare: string[];
  stage: "gathering" | "guidance";
  source: "ai" | "demo-rules";
  emergencyKeywordDetected?: boolean;
};

export type ChatMsg = { role: "user" | "assistant"; content: string };

/** Conservative keyword screen, always run client-visible regardless of AI availability. */
const EMERGENCY_PATTERNS: RegExp[] = [
  /chest (pain|pressure|tightness)/i,
  /(can'?t|cannot|unable to) breathe|severe (breathlessness|shortness of breath)|struggling to breathe/i,
  /(face|facial) droop|slurred speech|sudden (weakness|numbness)|one side of (the )?(body|face)/i,
  /unconscious|not responding|passed out|seizure|convuls/i,
  /vomiting blood|coughing (up )?blood|blood in (vomit|stool)|heavy bleeding|bleeding (that )?(won'?t|will not) stop/i,
  /suicid|kill myself|end my life|self[- ]harm|want to die/i,
  /snake ?bite|poison|overdose|anaphyla|swelling of (the )?(throat|tongue)/i,
  /worst headache of (my )?life|sudden severe headache/i,
];
export function detectEmergency(text: string): boolean {
  return EMERGENCY_PATTERNS.some((r) => r.test(text));
}
