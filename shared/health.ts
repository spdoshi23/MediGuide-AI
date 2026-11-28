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

/** Plain-language descriptions of what each speciality generally covers. Guidance only: not a referral or a named doctor. */
export const SPECIALITY_INFO: Record<string, string> = {
  "General Physician": "Assesses common or unclear problems, coordinates tests and refers to specialists when needed.",
  Cardiology: "Heart and blood-vessel problems such as chest discomfort, palpitations or blood pressure concerns.",
  Dermatology: "Skin, hair and nail conditions such as rashes, acne or persistent itching.",
  Orthopaedics: "Bones, joints, muscles and spine, such as injuries, joint pain or back pain.",
  Neurology: "Brain and nerve problems such as recurring headaches, numbness, dizziness or seizures.",
  Gastroenterology: "Digestive system problems such as stomach pain, acidity, vomiting or bowel changes.",
  ENT: "Ear, nose and throat problems such as ear pain, sinus trouble or a persistent sore throat.",
  Paediatrics: "Health care for infants, children and adolescents.",
  Gynaecology: "Women's reproductive health, including menstrual, pelvic and pregnancy-related concerns.",
  Pulmonology: "Lung and breathing problems such as long-standing cough or wheeze.",
  Psychiatry: "Mental health concerns such as low mood, anxiety or sleep problems.",
  Ophthalmology: "Eye problems such as vision changes, redness or eye pain.",
  Endocrinology: "Hormone and metabolic conditions such as diabetes or thyroid concerns.",
  Urology: "Urinary tract and male reproductive system problems.",
  Dentistry: "Teeth, gums and mouth problems such as toothache or gum bleeding.",
};

/** Friendly names for the speciality selector. Values are SPECIALITIES. */
export const SPECIALITY_ALIASES: Record<string, string> = {
  "General Physician": "General physician", Cardiology: "Cardiologist", Dermatology: "Dermatologist", Orthopaedics: "Orthopaedic doctor",
  Neurology: "Neurologist", Gastroenterology: "Gastroenterologist", ENT: "ENT specialist", Paediatrics: "Paediatrician",
  Gynaecology: "Gynaecologist", Pulmonology: "Pulmonologist", Psychiatry: "Psychiatrist", Ophthalmology: "Eye doctor (ophthalmologist)",
  Endocrinology: "Endocrinologist", Urology: "Urologist", Dentistry: "Dentist",
};
