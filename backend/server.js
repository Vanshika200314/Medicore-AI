import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config({ path: "./.env" });

console.log("🚀 Running in MOCK AI mode (no API needed)");

const app = express();

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  })
);

app.use(express.json());

// 🧠 SMART MOCK AI ENGINE
function generateMockResponse(userMessage, context) {
  const msg = userMessage.toLowerCase();

  // 🔹 SUMMARIZE PATIENTS
  if (msg.includes("summarize") || msg.includes("summary")) {
    return `
👨‍⚕️ Patient Summary:

- Rajesh Kumar → Moderate risk (stable vitals)
- Anand Mehta → High risk ⚠️ (kidney + glucose issues)
- Mohammed Ali → Mild risk

📊 Insights:
- 1 high-risk patient
- 2 stable patients

💡 Recommendation:
- Monitor glucose & kidney levels
- Schedule urgent follow-up for Anand Mehta
    `;
  }

  // 🔹 TODAY'S SCHEDULE
  if (msg.includes("schedule") || msg.includes("today")) {
    return `
📅 Today's Schedule:

- Rajesh Kumar → 09:00 AM (Follow-up)
- Anand Mehta → 10:30 AM (Urgent ⚠️)
- Mohammed Ali → 11:30 AM (Routine)

🔴 Priority: Attend urgent patient first.
    `;
  }

  // 🔹 CRITICAL ALERTS
  if (msg.includes("alert")) {
    return `
🚨 Critical Alerts:

- Anand Mehta → eGFR dropped (Kidney failure risk ⚠️)
- Rajesh Kumar → Fasting glucose 210 mg/dL
- Mohammed Ali → High LDL cholesterol

📌 Immediate Actions:
- Urgent nephrology consult
- Adjust diabetes medication
- Recommend lifestyle changes
    `;
  }

  // 🔹 HIGH RISK PATIENTS
  if (msg.includes("high risk")) {
    return `
🔴 High Risk Patients:

- Anand Mehta → Severe kidney + glucose abnormalities

🟡 Moderate Risk:
- Rajesh Kumar → Elevated glucose

🟢 Low Risk:
- Mohammed Ali → Stable

📌 Action:
- Prioritize Anand Mehta immediately
    `;
  }

  // 🔹 RISK FACTORS
  if (msg.includes("risk factor")) {
    return `
📊 Risk Factors Identified:

- High glucose → Diabetes risk
- Low eGFR → Kidney dysfunction
- High LDL → Cardiovascular risk

📌 Recommendation:
- Monitor vitals regularly
- Adjust medications
- Encourage lifestyle changes
    `;
  }

  // 🔹 EXPLAIN REPORTS
  if (msg.includes("report")) {
    return `
📄 Clinical Report Explanation:

- Glucose Levels → Indicate diabetes risk
- eGFR → Measures kidney function
- LDL Cholesterol → Indicates heart disease risk

🧠 Interpretation:
- Abnormal values suggest immediate intervention needed
    `;
  }

  // 🔹 NEXT STEPS
  if (msg.includes("next step") || msg.includes("suggest")) {
    return `
✅ Suggested Next Steps:

1. Prioritize high-risk patients
2. Adjust medications based on vitals
3. Schedule urgent follow-ups
4. Monitor glucose and kidney function
5. Educate patients on lifestyle changes
    `;
  }

  // 🔹 MEDICATION REVIEW
  if (msg.includes("medication")) {
    return `
💊 Medication Review:

- Rajesh Kumar → Needs glucose control medication adjustment
- Anand Mehta → Requires kidney-safe medication ⚠️
- Mohammed Ali → Continue statins

📌 Recommendation:
- Review dosages
- Avoid nephrotoxic drugs
    `;
  }

  // 🔹 FALLBACK (SMART AI RESPONSE)
  return `
🤖 MediCore AI Assistant:

I understand your query: "${userMessage}"

Here’s a clinical insight:

- Analyze patient vitals and trends
- Identify high-risk individuals
- Prioritize urgent alerts
- Ensure timely interventions

💡 Try using:
• Summarize Patients
• Critical Alerts
• Risk Analysis
• Medication Review
  `;
}

// 🚀 MAIN API
app.post("/api/chat", async (req, res) => {
  console.log("🔥 Mock AI Request received");

  try {
    const { messages, context } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.json({
        content: "⚠️ Invalid request format",
      });
    }

    const lastMessage =
      messages[messages.length - 1]?.content || "";

    const reply = generateMockResponse(lastMessage, context);

    console.log("🧠 MOCK RESPONSE:", reply);

    res.json({ content: reply });

  } catch (err) {
    console.error("❌ MOCK ERROR:", err);

    res.json({
      content: "⚠️ Mock AI failed. Please try again.",
    });
  }
});

// Test route
app.get("/", (req, res) => {
  res.send("Backend is running 🚀 ");
});

app.listen(5000, () => {
  console.log("🚀 Backend running on http://localhost:5000");
});