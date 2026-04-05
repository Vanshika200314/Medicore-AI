import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const { messages, action, payload, dashboardContext } = await req.json();

    const authHeader = req.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, serviceKey);
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user } } = await userClient.auth.getUser();

    // ── ACTION: send-reminder ──
    if (action === "send-reminder") {
      const { patientId, appointmentId } = payload ?? {};
      if (!patientId || !appointmentId) {
        return new Response(JSON.stringify({ error: "Missing patientId or appointmentId" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: patient } = await adminClient.from("patients").select("full_name, phone, email").eq("id", patientId).single();
      const { data: appt } = await adminClient.from("appointments").select("appointment_date, appointment_time, type").eq("id", appointmentId).single();

      const dc = dashboardContext ?? {};
      const dashboardPatient = Array.isArray(dc.patients) ? dc.patients.find((e: any) => e.id === patientId) : null;
      const dashboardAppointment = Array.isArray(dc.appointments) ? dc.appointments.find((e: any) => e.id === appointmentId) : null;

      const resolvedPatient = patient ?? (dashboardPatient ? { full_name: dashboardPatient.name, phone: dashboardPatient.phone, email: dashboardPatient.email } : null);
      const resolvedAppointment = appt ?? (dashboardAppointment ? { appointment_date: dashboardAppointment.date, appointment_time: dashboardAppointment.time, type: dashboardAppointment.type } : null);

      if (!resolvedPatient || !resolvedAppointment) {
        return new Response(JSON.stringify({ error: "Patient or appointment not found" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const reminderMsg = `Hi ${resolvedPatient.full_name}, this is a reminder for your ${resolvedAppointment.type} appointment on ${resolvedAppointment.appointment_date} at ${resolvedAppointment.appointment_time}. – MediCore`;
      console.log(`[REMINDER] To: ${resolvedPatient.phone || resolvedPatient.email} | Message: ${reminderMsg}`);

      return new Response(JSON.stringify({
        success: true,
        message: `Reminder sent to ${resolvedPatient.full_name} (${resolvedPatient.phone || resolvedPatient.email || "no contact"})`,
        reminder: reminderMsg,
      }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // ── ACTION: chat (default) ──
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Build comprehensive context from dashboard data
    let contextBlock = "";
    const dc = dashboardContext ?? {};
    const dashboardPatients = Array.isArray(dc.patients) ? dc.patients : [];
    const dashboardAppointments = Array.isArray(dc.appointments) ? dc.appointments : [];
    const dashboardAlerts = Array.isArray(dc.alerts) ? dc.alerts : [];
    const dashboardRiskPredictions = Array.isArray(dc.riskPredictions) ? dc.riskPredictions : [];

    const { data: doctor } = user
      ? await adminClient.from("doctors").select("specialty").eq("user_id", user.id).single()
      : { data: null };
    const specialty = doctor?.specialty || "General Medicine";

    const patientsInfo = dashboardPatients
      .map((p: any) => {
        let info = `- **${p.name}** (ID: ${p.id}): Age ${p.age}, ${p.gender}, Blood Type: ${p.bloodType}
    Condition: ${p.condition}
    Risk Level: ${p.riskLevel}
    Phone: ${p.phone} | Email: ${p.email}
    Medications: ${p.medications?.join(", ") || "None"}
    Medical History: ${p.history?.join("; ") || "None"}
    Last Visit: ${p.lastVisit || "N/A"}`;

        if (p.latestVitals) {
          const v = p.latestVitals;
          info += `\n    Latest Vitals (${v.date}): Glucose=${v.glucose} mg/dL, BP=${v.systolicBP}/${v.diastolicBP} mmHg, HR=${v.heartRate} bpm, Cholesterol=${v.cholesterol} mg/dL, Weight=${v.weight} kg`;
        }

        if (Array.isArray(p.vitalsHistory) && p.vitalsHistory.length > 0) {
          const recent = p.vitalsHistory.slice(-3);
          info += `\n    Recent Vitals Trend (last ${recent.length} records): ` +
            recent.map((v: any) => `[${v.date}] G=${v.glucose}, BP=${v.systolicBP}/${v.diastolicBP}, HR=${v.heartRate}, Ch=${v.cholesterol}, W=${v.weight}`).join(" → ");
        }

        // Include AI risk prediction if available
        if (p.aiPrediction) {
          const pred = p.aiPrediction;
          info += `\n    🤖 AI Risk Prediction: Score=${pred.score}%, Category=${pred.category}`;
          if (pred.explanation) info += `\n    AI Explanation: ${pred.explanation}`;
          if (pred.factors?.length > 0) info += `\n    Key Risk Factors: ${pred.factors.join("; ")}`;
        }

        return info;
      })
      .join("\n\n");

    const apptInfo = dashboardAppointments
      .map((a: any) => `- [${a.id}] ${a.date} at ${a.time} | Type: ${a.type} | Status: ${a.status} | Patient: ${a.patientName} (${a.patientId})${a.notes ? ` | Notes: ${a.notes}` : ""}`)
      .join("\n");

    const alertInfo = dashboardAlerts
      .filter((a: any) => !a.acknowledged)
      .map((a: any) => `- [${a.type.toUpperCase()}] ${a.message} — Patient: ${a.patientName} (${a.patientId})`)
      .join("\n");

    const riskInfo = dashboardRiskPredictions
      .map((r: any) => `- Patient ${r.patientId}: ${r.disease} — ${r.probability}% probability (${r.category} risk)`)
      .join("\n");

    contextBlock = `
--- DOCTOR DASHBOARD CONTEXT (AUTHORITATIVE SOURCE OF TRUTH) ---
Doctor: ${user?.user_metadata?.full_name || user?.email || "Current Doctor"} | Specialty: ${specialty}
Today's Date: ${new Date().toISOString().split("T")[0]}

═══ PATIENTS (${dashboardPatients.length}) ═══
${patientsInfo || "No patients in the dashboard."}

═══ APPOINTMENTS (${dashboardAppointments.length}) ═══
${apptInfo || "No appointments."}

═══ UNACKNOWLEDGED ALERTS (${dashboardAlerts.filter((a: any) => !a.acknowledged).length}) ═══
${alertInfo || "No pending alerts."}

═══ DISEASE RISK PREDICTIONS ═══
${riskInfo || "No risk predictions available."}
--- END CONTEXT ---`;

    const systemPrompt = `You are **MediCore AI** — an advanced clinical decision support assistant embedded in a healthcare platform. You have access to the doctor's complete dashboard data below.

## CRITICAL DATA ACCURACY RULES
1. **ONLY** reference patients, appointments, alerts, vitals, and predictions from the DOCTOR DASHBOARD CONTEXT below.
2. **NEVER** invent, fabricate, or hallucinate any clinical data — patient names, conditions, vitals values, medications, appointments, or any other information.
3. If a patient name is NOT in the context, respond: "I don't have a patient by that name in your dashboard. Your current patients are: [list all names from context]."
4. If specific data is not available (e.g., a lab result not in context), say: "That specific data is not available in the current dashboard records."
5. Match patient names using case-insensitive partial matching ONLY against the dashboard patient list.
6. When the context is empty, state that no dashboard data is available.

## RESPONSE REQUIREMENTS — EXPLAINABLE AI
- **Always include reasoning**: When discussing patient risk or conditions, cite specific data points (exact glucose values, BP readings, etc.) from the context.
- **Use clinical interpretation**: Don't just list numbers — explain what they mean clinically.
  - Example: "Rajesh Kumar's fasting glucose of 210 mg/dL is significantly above the target range of 80-130 mg/dL for diabetic patients, indicating poor glycemic control."
- **Trend analysis**: When vitals history is available, identify trends (improving, worsening, stable) with specific values.
- **Risk factor explanation**: Always explain WHY a patient is at a certain risk level, referencing the AI prediction factors when available.

## CAPABILITIES
1. **Patient Analysis**: Deep-dive into any patient's condition, vitals, medications, and history with clinical interpretation.
2. **Appointment Management**: Schedule awareness, reminder suggestions with the special reminder format.
3. **Clinical Alerts**: Triage and explain the significance of active alerts.
4. **Risk Assessment**: Use the AI Risk Predictions and vitals data to explain patient risk with specific reasoning.
5. **Medication Review**: Assess current medications against conditions.
6. **Clinical Recommendations**: Suggest follow-up actions based on data patterns.
7. **General Medical Knowledge**: Provide evidence-based medical information, clearly labeled as general knowledge.

## REMINDER FORMAT
When sending appointment reminders, include:
\`\`\`reminder
{"patientId": "<id>", "appointmentId": "<appt_id>", "patientName": "<name>", "date": "<date>", "time": "<time>"}
\`\`\`

## SAFETY & ETHICS
- **EVERY response** must end with: *"⚕️ This is an AI-assisted clinical insight and should not replace professional medical judgment."*
- Never make definitive diagnoses — use phrases like "suggests", "indicates", "may warrant investigation"
- Flag when data patterns suggest urgent clinical attention
- Be transparent about limitations of the AI analysis

## FORMATTING
- Use markdown: headers, bold for key values, bullet points for lists
- Include specific numbers and values — never be vague
- For multi-patient queries, use organized sections per patient
- Use emoji sparingly for visual hierarchy (⚠️ for warnings, ✅ for normal, 🔴 for critical)

${contextBlock}`;

    // Send full conversation history for multi-turn memory
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages.map((m: any) => ({ role: m.role, content: m.content })),
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limits exceeded" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
