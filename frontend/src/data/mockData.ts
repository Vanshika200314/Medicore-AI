export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  bloodType: string;
  phone: string;
  email: string;
  lastVisit: string;
  condition: string;
  riskLevel: "Low" | "Medium" | "High" | "Critical";
  vitals: VitalRecord[];
  medications: string[];
  history: string[];
}

export interface VitalRecord {
  date: string;
  glucose: number;
  systolicBP: number;
  diastolicBP: number;
  cholesterol: number;
  heartRate: number;
  weight: number;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  time: string;
  type: string;
  status: "Scheduled" | "Completed" | "Missed" | "Cancelled";
  notes?: string;
}

export interface ClinicalAlert {
  id: string;
  patientId: string;
  patientName: string;
  type: "critical" | "warning" | "info";
  message: string;
  timestamp: string;
  acknowledged: boolean;
}

const generateVitals = (months: number): VitalRecord[] => {
  const vitals: VitalRecord[] = [];
  const now = new Date();
  for (let i = months - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setMonth(date.getMonth() - i);
    vitals.push({
      date: date.toISOString().split("T")[0],
      glucose: Math.round(85 + Math.random() * 80 + i * 2),
      systolicBP: Math.round(110 + Math.random() * 40),
      diastolicBP: Math.round(65 + Math.random() * 25),
      cholesterol: Math.round(150 + Math.random() * 80),
      heartRate: Math.round(60 + Math.random() * 30),
      weight: Math.round((70 + Math.random() * 20) * 10) / 10,
    });
  }
  return vitals;
};

export const patients: Patient[] = [
  {
    id: "P-1001",
    name: "Rajesh Kumar",
    age: 52,
    gender: "Male",
    bloodType: "B+",
    phone: "+91 98765 43210",
    email: "rajesh.k@email.com",
    lastVisit: "2026-04-02",
    condition: "Type 2 Diabetes, Hypertension",
    riskLevel: "High",
    vitals: generateVitals(8),
    medications: ["Metformin 500mg", "Amlodipine 5mg", "Atorvastatin 10mg"],
    history: ["Diabetes diagnosed 2019", "Hypertension diagnosed 2021", "Family history of cardiac disease"],
  },
  {
    id: "P-1002",
    name: "Priya Sharma",
    age: 34,
    gender: "Female",
    bloodType: "O+",
    phone: "+91 98765 12345",
    email: "priya.s@email.com",
    lastVisit: "2026-04-01",
    condition: "Gestational Diabetes (monitoring)",
    riskLevel: "Medium",
    vitals: generateVitals(6),
    medications: ["Insulin Glargine", "Folic acid"],
    history: ["GDM in current pregnancy", "No prior diabetes"],
  },
  {
    id: "P-1003",
    name: "Anand Mehta",
    age: 67,
    gender: "Male",
    bloodType: "A-",
    phone: "+91 99887 76543",
    email: "anand.m@email.com",
    lastVisit: "2026-03-28",
    condition: "Chronic Kidney Disease Stage 3",
    riskLevel: "Critical",
    vitals: generateVitals(10),
    medications: ["Losartan 50mg", "Erythropoietin", "Calcium Carbonate", "Sodium Bicarbonate"],
    history: ["CKD diagnosed 2023", "Hypertension 15 years", "Previous MI 2020"],
  },
  {
    id: "P-1004",
    name: "Sneha Patel",
    age: 28,
    gender: "Female",
    bloodType: "AB+",
    phone: "+91 88776 65544",
    email: "sneha.p@email.com",
    lastVisit: "2026-03-30",
    condition: "Thyroid disorder",
    riskLevel: "Low",
    vitals: generateVitals(5),
    medications: ["Levothyroxine 50mcg"],
    history: ["Hypothyroidism diagnosed 2024"],
  },
  {
    id: "P-1005",
    name: "Mohammed Ali",
    age: 45,
    gender: "Male",
    bloodType: "O-",
    phone: "+91 77665 54433",
    email: "mohammed.a@email.com",
    lastVisit: "2026-04-03",
    condition: "Coronary Artery Disease",
    riskLevel: "High",
    vitals: generateVitals(12),
    medications: ["Aspirin 75mg", "Clopidogrel 75mg", "Metoprolol 50mg", "Rosuvastatin 20mg"],
    history: ["CAD diagnosed 2024", "Stent placement 2024", "Smoker (quit 2024)", "Family history of CVD"],
  },
  {
    id: "P-1006",
    name: "Kavita Reddy",
    age: 41,
    gender: "Female",
    bloodType: "B-",
    phone: "+91 66554 43322",
    email: "kavita.r@email.com",
    lastVisit: "2026-03-25",
    condition: "Asthma, Obesity",
    riskLevel: "Medium",
    vitals: generateVitals(7),
    medications: ["Salbutamol inhaler", "Fluticasone inhaler", "Orlistat"],
    history: ["Asthma since childhood", "BMI 32 - obese category"],
  },
];

export const appointments: Appointment[] = [
  { id: "A-001", patientId: "P-1001", patientName: "Rajesh Kumar", date: "2026-04-04", time: "09:00", type: "Follow-up", status: "Scheduled", notes: "Review HbA1c results" },
  { id: "A-002", patientId: "P-1003", patientName: "Anand Mehta", date: "2026-04-04", time: "10:30", type: "Urgent", status: "Scheduled", notes: "Kidney function declining" },
  { id: "A-003", patientId: "P-1005", patientName: "Mohammed Ali", date: "2026-04-04", time: "11:30", type: "Check-up", status: "Scheduled" },
  { id: "A-004", patientId: "P-1002", patientName: "Priya Sharma", date: "2026-04-04", time: "14:00", type: "Prenatal", status: "Scheduled" },
  { id: "A-005", patientId: "P-1004", patientName: "Sneha Patel", date: "2026-04-03", time: "09:30", type: "Follow-up", status: "Completed" },
  { id: "A-006", patientId: "P-1006", patientName: "Kavita Reddy", date: "2026-04-03", time: "15:00", type: "Check-up", status: "Missed" },
  { id: "A-007", patientId: "P-1001", patientName: "Rajesh Kumar", date: "2026-04-05", time: "10:00", type: "Lab Review", status: "Scheduled" },
  { id: "A-008", patientId: "P-1003", patientName: "Anand Mehta", date: "2026-04-07", time: "09:00", type: "Dialysis Consult", status: "Scheduled" },
];

export const clinicalAlerts: ClinicalAlert[] = [
  { id: "AL-001", patientId: "P-1003", patientName: "Anand Mehta", type: "critical", message: "eGFR dropped to 28 mL/min — CKD Stage 4 threshold approaching", timestamp: "2026-04-04T08:15:00", acknowledged: false },
  { id: "AL-002", patientId: "P-1001", patientName: "Rajesh Kumar", type: "critical", message: "Fasting glucose 210 mg/dL — significantly above target range", timestamp: "2026-04-04T07:30:00", acknowledged: false },
  { id: "AL-003", patientId: "P-1005", patientName: "Mohammed Ali", type: "warning", message: "LDL cholesterol 165 mg/dL — above target for CAD patient", timestamp: "2026-04-03T16:00:00", acknowledged: false },
  { id: "AL-004", patientId: "P-1002", patientName: "Priya Sharma", type: "warning", message: "Post-prandial glucose trending upward — review insulin dosage", timestamp: "2026-04-03T14:20:00", acknowledged: true },
  { id: "AL-005", patientId: "P-1006", patientName: "Kavita Reddy", type: "info", message: "Missed appointment on April 3 — reschedule recommended", timestamp: "2026-04-03T15:30:00", acknowledged: false },
];

export const riskPredictions = [
  { patientId: "P-1001", disease: "Diabetic Complications", probability: 72, category: "High" as const },
  { patientId: "P-1001", disease: "Cardiovascular Event", probability: 45, category: "Medium" as const },
  { patientId: "P-1003", disease: "CKD Progression", probability: 85, category: "High" as const },
  { patientId: "P-1003", disease: "Cardiovascular Event", probability: 68, category: "High" as const },
  { patientId: "P-1005", disease: "Recurrent MI", probability: 38, category: "Medium" as const },
  { patientId: "P-1002", disease: "Type 2 Diabetes", probability: 31, category: "Medium" as const },
  { patientId: "P-1004", disease: "Cardiovascular Event", probability: 12, category: "Low" as const },
  { patientId: "P-1006", disease: "Type 2 Diabetes", probability: 42, category: "Medium" as const },
];
