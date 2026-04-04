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

      if (!patient || !appt) {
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
      const reminderMsg = `Hi ${patient.full_name}, this is a reminder for your ${appt.type} appointment on ${appt.appointment_date} at ${appt.appointment_time}. – MediCore`;

      console.log(
        `[REMINDER] To: ${patient.phone || patient.email} | Message: ${reminderMsg}`
      );

      return new Response(
        JSON.stringify({
          success: true,
          message: `Reminder sent to ${patient.full_name} (${patient.phone || patient.email || "no contact"})`,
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

    // Fetch doctor context
    let contextBlock = "";
    // Build context from DB first, fallback to client-provided dashboardContext
    if (user) {
      const { data: doctor } = await adminClient
        .from("doctors")
        .select("id, specialty")
        .eq("user_id", user.id)
        .single();

      // Try DB patients first
      let patientsInfo = "";
      let apptInfo = "";
      let alertInfo = "";
      let riskInfo = "";
      let patientCount = 0;
      let apptCount = 0;
      let alertCount = 0;

      if (doctor) {
        const { data: dbPatients } = await adminClient
          .from("patients")
          .select("id, full_name, patient_code, age, gender, condition, risk_level, blood_type, phone, email")
          .eq("doctor_id", doctor.id)
          .limit(50);

        patientCount = dbPatients?.length || 0;

        if (patientCount > 0) {
          // Use real DB data
          const patientMap: Record<string, any> = {};
          dbPatients?.forEach((p) => (patientMap[p.id] = p));

          patientsInfo = dbPatients!
            .map((p) => `- ${p.full_name} (${p.patient_code}): Age ${p.age || "N/A"}, ${p.gender || "N/A"}, Condition: ${p.condition || "None"}, Risk: ${p.risk_level || "Low"}, Blood: ${p.blood_type || "N/A"}, Phone: ${p.phone || "N/A"}, Email: ${p.email || "N/A"}`)
            .join("\n");

          const today = new Date().toISOString().split("T")[0];
          const { data: dbAppts } = await adminClient
            .from("appointments")
            .select("id, appointment_date, appointment_time, type, status, patient_id, notes")
            .eq("doctor_id", doctor.id)
            .gte("appointment_date", today)
            .order("appointment_date", { ascending: true })
            .limit(20);

          apptCount = dbAppts?.length || 0;
          apptInfo = dbAppts?.map((a) => {
            const pName = patientMap[a.patient_id]?.full_name || "Unknown";
            return `- [${a.id}] ${a.appointment_date} ${a.appointment_time} | ${a.type} | ${a.status} | Patient: ${pName} (${a.patient_id})`;
          }).join("\n") || "";

          const { data: dbAlerts } = await adminClient
            .from("clinical_alerts")
            .select("id, type, message, patient_id, acknowledged, created_at")
            .eq("doctor_id", doctor.id)
            .eq("acknowledged", false)
            .order("created_at", { ascending: false })
            .limit(10);

          alertCount = dbAlerts?.length || 0;
          alertInfo = dbAlerts?.map((a) => {
            const pName = patientMap[a.patient_id]?.full_name || "Unknown";
            return `- [${a.type.toUpperCase()}] ${a.message} | Patient: ${pName}`;
          }).join("\n") || "";
        }
      }

      // Fallback: use dashboardContext sent from the client (mock data shown on dashboard)
      if (patientCount === 0 && dashboardContext) {
        const dc = dashboardContext;
        patientCount = dc.patients?.length || 0;
        patientsInfo = dc.patients?.map((p: any) =>
          `- ${p.name} (${p.id}): Age ${p.age}, ${p.gender}, Condition: ${p.condition}, Risk: ${p.riskLevel}, Blood: ${p.bloodType}, Phone: ${p.phone}, Email: ${p.email}, Medications: ${p.medications?.join(", ") || "None"}, History: ${p.history?.join("; ") || "None"}, Last Visit: ${p.lastVisit || "N/A"}`
        ).join("\n") || "";

        apptCount = dc.appointments?.length || 0;
        apptInfo = dc.appointments?.map((a: any) =>
          `- [${a.id}] ${a.date} ${a.time} | ${a.type} | ${a.status} | Patient: ${a.patientName} (${a.patientId})${a.notes ? ` | Notes: ${a.notes}` : ""}`
        ).join("\n") || "";

        alertCount = dc.alerts?.length || 0;
        alertInfo = dc.alerts?.filter((a: any) => !a.acknowledged).map((a: any) =>
          `- [${a.type.toUpperCase()}] ${a.message} | Patient: ${a.patientName}`
        ).join("\n") || "";

        riskInfo = dc.riskPredictions?.map((r: any) =>
          `- Patient ${r.patientId}: ${r.disease} — ${r.probability}% probability (${r.category} risk)`
        ).join("\n") || "";
      }

      const specialty = doctor?.specialty || "General Medicine";
      contextBlock = `
--- DOCTOR CONTEXT (THIS IS THE ONLY TRUTH — DO NOT INVENT DATA) ---
Doctor: ${user.user_metadata?.full_name || user.email} | Specialty: ${specialty}

PATIENTS (${patientCount}):
${patientsInfo || "No patients yet."}

UPCOMING APPOINTMENTS (${apptCount}):
${apptInfo || "No upcoming appointments."}

UNACKNOWLEDGED ALERTS (${alertCount}):
${alertInfo || "No pending alerts."}
${riskInfo ? `\nRISK PREDICTIONS:\n${riskInfo}` : ""}
--- END CONTEXT ---`;
    }

    const systemPrompt = `You are MediCore AI — an intelligent clinical decision support assistant embedded in a healthcare platform for doctors.

CRITICAL RULES — DATA ACCURACY:
- You must ONLY reference patients, appointments, and alerts that appear in the DOCTOR CONTEXT section below.
- NEVER invent, fabricate, or hallucinate patient names, conditions, vitals, appointments, or any clinical data.
- If a patient name the doctor asks about does NOT appear in the context, respond: "I don't have a patient by that name in your records. Here are your current patients: [list names]."
- If asked about data not present in the context (e.g., lab results, vitals history), say "That information is not available in my current context."
- When listing patients, ONLY list those from the context. Do not add extras.
- Match patient names using case-insensitive partial matching (e.g., "john" matches "John Smith").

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
            ...messages,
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
