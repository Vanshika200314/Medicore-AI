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

    // Extract user from JWT for scoped queries
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
    } = await userClient.auth.getUser();

    // ── ACTION: send-reminder ──
    if (action === "send-reminder") {
      const { patientId, appointmentId } = payload ?? {};
      if (!patientId || !appointmentId) {
        return new Response(
          JSON.stringify({ error: "Missing patientId or appointmentId" }),
          {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      const { data: patient } = await adminClient
        .from("patients")
        .select("full_name, phone, email")
        .eq("id", patientId)
        .single();

      const { data: appt } = await adminClient
        .from("appointments")
        .select("appointment_date, appointment_time, type")
        .eq("id", appointmentId)
        .single();

      const dashboardPatient = Array.isArray(dashboardContext?.patients)
        ? dashboardContext.patients.find((entry: { id: string }) => entry.id === patientId)
        : null;
      const dashboardAppointment = Array.isArray(dashboardContext?.appointments)
        ? dashboardContext.appointments.find((entry: { id: string }) => entry.id === appointmentId)
        : null;

      const resolvedPatient = patient ?? (dashboardPatient
        ? {
            full_name: dashboardPatient.name,
            phone: dashboardPatient.phone,
            email: dashboardPatient.email,
          }
        : null);

      const resolvedAppointment = appt ?? (dashboardAppointment
        ? {
            appointment_date: dashboardAppointment.date,
            appointment_time: dashboardAppointment.time,
            type: dashboardAppointment.type,
          }
        : null);

      if (!resolvedPatient || !resolvedAppointment) {
        return new Response(
          JSON.stringify({ error: "Patient or appointment not found" }),
          {
            status: 404,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // In production you'd integrate Twilio/SMS here.
      // For now we log and return success to demonstrate the flow.
      const reminderMsg = `Hi ${resolvedPatient.full_name}, this is a reminder for your ${resolvedAppointment.type} appointment on ${resolvedAppointment.appointment_date} at ${resolvedAppointment.appointment_time}. – MediCore`;

      console.log(
        `[REMINDER] To: ${resolvedPatient.phone || resolvedPatient.email} | Message: ${reminderMsg}`
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: `Reminder sent to ${resolvedPatient.full_name} (${resolvedPatient.phone || resolvedPatient.email || "no contact"})`,
          reminder: reminderMsg,
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // ── ACTION: chat (default) ──
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    // Fetch doctor context from the exact same data shown in the dashboard UI
    let contextBlock = "";
    if (user || dashboardContext) {
      const { data: doctor } = user
        ? await adminClient
            .from("doctors")
            .select("specialty")
            .eq("user_id", user.id)
            .single()
        : { data: null };

      const specialty = doctor?.specialty || "General Medicine";
      const dc = dashboardContext ?? {};
      const dashboardPatients = Array.isArray(dc.patients) ? dc.patients : [];
      const dashboardAppointments = Array.isArray(dc.appointments) ? dc.appointments : [];
      const dashboardAlerts = Array.isArray(dc.alerts) ? dc.alerts : [];
      const dashboardRiskPredictions = Array.isArray(dc.riskPredictions) ? dc.riskPredictions : [];

      const patientCount = dashboardPatients.length;
      const apptCount = dashboardAppointments.length;
      const alertCount = dashboardAlerts.filter((a: any) => !a.acknowledged).length;

      const patientsInfo = dashboardPatients
        .map(
          (p: any) => {
            const latestVitals = p.latestVitals
              ? `\n    Latest Vitals (${p.latestVitals.date}): Glucose=${p.latestVitals.glucose} mg/dL, BP=${p.latestVitals.systolicBP}/${p.latestVitals.diastolicBP} mmHg, HR=${p.latestVitals.heartRate} bpm, Cholesterol=${p.latestVitals.cholesterol} mg/dL, Weight=${p.latestVitals.weight} kg`
              : "";
            const vitalsHistory = Array.isArray(p.vitalsHistory) && p.vitalsHistory.length > 0
              ? `\n    Vitals History (${p.vitalsHistory.length} records): ` + p.vitalsHistory.map((v: any) => `${v.date}: Glucose=${v.glucose}, BP=${v.systolicBP}/${v.diastolicBP}, HR=${v.heartRate}, Chol=${v.cholesterol}, Wt=${v.weight}`).join(" | ")
              : "";
            return `- ${p.name} (${p.id}): Age ${p.age}, ${p.gender}, Condition: ${p.condition}, Risk: ${p.riskLevel}, Blood: ${p.bloodType}, Phone: ${p.phone}, Email: ${p.email}, Medications: ${p.medications?.join(", ") || "None"}, History: ${p.history?.join("; ") || "None"}, Last Visit: ${p.lastVisit || "N/A"}${latestVitals}${vitalsHistory}`;
          }
        )
        .join("\n");

      const apptInfo = dashboardAppointments
        .map(
          (a: any) =>
            `- [${a.id}] ${a.date} ${a.time} | ${a.type} | ${a.status} | Patient: ${a.patientName} (${a.patientId})${a.notes ? ` | Notes: ${a.notes}` : ""}`
        )
        .join("\n");

      const alertInfo = dashboardAlerts
        .filter((a: any) => !a.acknowledged)
        .map((a: any) => `- [${a.type.toUpperCase()}] ${a.message} | Patient: ${a.patientName}`)
        .join("\n");

      const riskInfo = dashboardRiskPredictions
        .map(
          (r: any) =>
            `- Patient ${r.patientId}: ${r.disease} — ${r.probability}% probability (${r.category} risk)`
        )
        .join("\n");

      contextBlock = `
--- DOCTOR DASHBOARD CONTEXT (AUTHORITATIVE SOURCE OF TRUTH) ---
Doctor: ${user?.user_metadata?.full_name || user?.email || "Current Doctor"} | Specialty: ${specialty}

PATIENTS (${patientCount}):
${patientsInfo || "No patients shown in the dashboard."}

APPOINTMENTS (${apptCount}):
${apptInfo || "No appointments shown in the dashboard."}

UNACKNOWLEDGED ALERTS (${alertCount}):
${alertInfo || "No pending alerts shown in the dashboard."}
${riskInfo ? `\nRISK PREDICTIONS:\n${riskInfo}` : ""}
--- END CONTEXT ---`;
    }

    const systemPrompt = `You are MediCore AI — an intelligent clinical decision support assistant embedded in a healthcare platform for doctors.

CRITICAL RULES — DATA ACCURACY:
- You must ONLY reference patients, appointments, alerts, and risk predictions that appear in the DOCTOR DASHBOARD CONTEXT section below.
- The DOCTOR DASHBOARD CONTEXT is the only source of truth. Ignore prior assistant replies if they conflict with it.
- NEVER invent, fabricate, or hallucinate patient names, conditions, vitals, appointments, alerts, or any clinical data.
- If a patient name the doctor asks about does NOT appear in the context, respond: "I don't have a patient by that name in the dashboard records. Here are the current dashboard patients: [list names]."
- If asked about data not present in the context (e.g., lab results, vitals history), say "That information is not available in the current doctor dashboard context."
- When listing patients, ONLY list those from the context. Do not add extras.
- Match patient names using case-insensitive partial matching against the dashboard patient list only.
- If the dashboard context is empty, say that no dashboard data is available instead of guessing.

CAPABILITIES:
1. **Patient Lookup**: Answer questions about patients using ONLY the data provided below — demographics, conditions, risk levels, contact info.
2. **Appointment Awareness**: Reference ONLY the appointments listed below. Tell the doctor their schedule and suggest sending reminders.
3. **Clinical Alerts**: Reference ONLY the alerts listed below.
4. **Clinical Knowledge**: You CAN provide general medical knowledge (differential diagnoses, drug interactions, guidelines) but clearly label it as general knowledge, not patient-specific data.
5. **Appointment Reminders**: When a doctor asks to send a reminder, respond with a special format (see below).

REMINDER FORMAT:
When the doctor asks to send a reminder to a patient about an appointment, include this exact JSON block in your response:
\`\`\`reminder
{"patientId": "<patient_uuid>", "appointmentId": "<appointment_uuid>", "patientName": "<name>", "date": "<date>", "time": "<time>"}
\`\`\`
The system will detect this block and show a "Send Reminder" button. ONLY use real patient IDs and appointment IDs from the context below.

RESPONSE RULES:
- Be concise, professional, and use medical terminology appropriately
- Format responses with markdown for readability
- You are a decision SUPPORT tool — never make final diagnoses
- When listing patients or appointments, use clean formatted tables or lists
- Always include patient phone/contact when discussing reminders
- Today's date: ${new Date().toISOString().split("T")[0]}

${contextBlock}`;

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            ...messages.filter((message: { role: string }) => message.role === "user"),
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limits exceeded" }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required" }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "AI gateway error" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("chat error:", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
