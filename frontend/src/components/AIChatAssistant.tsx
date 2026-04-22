import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Bot, Send, X, MessageCircle, Loader2, Bell,
  Users, Calendar, AlertTriangle, Sparkles,
  FileText, Activity, Stethoscope, ShieldAlert,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ReactMarkdown from "react-markdown";
import { buildDashboardContext } from "@/components/ai-chat/dashboardContext";
import { predictRisk } from "@/data/modelEvaluation";
import { patients } from "@/data/mockData";

type Msg = { role: "user" | "assistant"; content: string };

interface ReminderData {
  patientId: string;
  appointmentId: string;
  patientName: string;
  date: string;
  time: string;
}

const SMART_ACTIONS = [
  { icon: Users, label: "Summarize Patients", prompt: "Give me a comprehensive clinical summary of all my patients including their current conditions, risk levels, latest vitals, and any concerning trends." },
  { icon: Calendar, label: "Today's Schedule", prompt: "What are all my upcoming appointments? Include patient names, appointment types, times, and any notes. Highlight urgent ones." },
  { icon: AlertTriangle, label: "Critical Alerts", prompt: "Show me all unacknowledged clinical alerts, sorted by severity. For each alert, explain the clinical significance and recommended immediate actions." },
  { icon: Sparkles, label: "High Risk Patients", prompt: "Which of my patients are high-risk or critical? For each, explain WHY they are high risk based on their vitals, conditions, and trends. Include specific numbers." },
  { icon: Activity, label: "Show Risk Factors", prompt: "Analyze risk factors across all my patients. Which patients have the most concerning vital trends? Show specific glucose, BP, and cholesterol values that are out of range." },
  { icon: FileText, label: "Explain Reports", prompt: "Based on the latest vitals data for all patients, generate a clinical interpretation report. Highlight any values that are outside normal ranges and suggest follow-up actions." },
  { icon: Stethoscope, label: "Suggest Next Steps", prompt: "Based on all patient data, alerts, and upcoming appointments, what are the top 5 clinical priorities I should focus on today? Provide actionable recommendations." },
  { icon: ShieldAlert, label: "Medication Review", prompt: "Review all patient medications. Are there any potential drug interactions, missing medications based on conditions, or dosage concerns? Be specific with patient names and drug names." },
];

function extractReminders(text?: string): ReminderData[] {
  if (!text) return [];

  const regex = /```reminder\s*\n?([\s\S]*?)```/g;
  const results: ReminderData[] = [];
  let match;

  while ((match = regex.exec(text)) !== null) {
    try {
      results.push(JSON.parse(match[1].trim()));
    } catch {}
  }

  return results;
}

function stripReminderBlocks(text?: string): string {
  if (!text) return "";
  return text.replace(/```reminder\s*\n?[\s\S]*?```/g, "").trim();
}
const typeMessage = async (text: string, setMessages: any) => {
  let current = "";

  for (let i = 0; i < text.length; i++) {
    current += text[i];

    setMessages((prev: any) => {
      if (!prev.length) return prev; // safety

      const updated = [...prev];

      updated[updated.length - 1] = {
        ...updated[updated.length - 1],
        role: "assistant",
        content: current + "▌",
      };

      return updated;
    });

    await new Promise((res) => setTimeout(res, 8)); // smoother speed
  }
};

export function AIChatAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "👋 Hello, Doctor! I'm your **MediCore AI Clinical Assistant** with access to your complete patient records, vitals history, appointments, alerts, and AI risk predictions.\n\n**I can help you with:**\n- 🔍 Detailed patient analysis with vitals trends\n- ⚠️ Risk assessment with explainable reasoning\n- 📊 Clinical data interpretation\n- 📅 Appointment management & reminders\n- 💊 Medication reviews\n\nUse the **smart actions** below or ask me anything!",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingReminder, setSendingReminder] = useState<string | null>(null);
  const [showActions, setShowActions] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
  scrollRef.current?.scrollIntoView({ behavior: "smooth" });
}, [messages]);
  const { toast } = useToast();

  const dashboardContext = useMemo(() => {
    const ctx = buildDashboardContext();
    // Enrich context with ML predictions
    const enrichedPatients = ctx.patients.map((p: any) => {
      const latestVitals = p.latestVitals;
      const patientData = patients.find((pt) => pt.id === p.id);
      if (latestVitals && patientData) {
        const prediction = predictRisk({
          glucose: latestVitals.glucose,
          systolicBP: latestVitals.systolicBP,
          diastolicBP: latestVitals.diastolicBP,
          cholesterol: latestVitals.cholesterol,
          heartRate: latestVitals.heartRate,
          weight: latestVitals.weight,
          age: patientData.age,
        });
        return { ...p, aiPrediction: prediction };
      }
      return p;
    });
    return { ...ctx, patients: enrichedPatients };
  }, []);

  const CHAT_URL = "http://127.0.0.1:5000/api/chat";


  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages]);

  const streamChat = useCallback(
  async (allMessages: Msg[]) => {
    const resp = await fetch(CHAT_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: allMessages,
        context: dashboardContext,
      }),
    });

    if (!resp.ok) {
      throw new Error("Server error");
    }

    const data = await resp.json(); // ✅ FIX
    return data;
  },
  [CHAT_URL, dashboardContext]
);

  const processStream = useCallback(
    async (body: ReadableStream, newMessages: Msg[]) => {
      const reader = body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let assistantContent = "";

      const upsertAssistant = (chunk: string) => {
        assistantContent += chunk;
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last?.role === "assistant" && prev.length > newMessages.length) {
            return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantContent } : m);
          }
          return [...prev, { role: "assistant", content: assistantContent }];
        });
      };

      let streamDone = false;
      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") { streamDone = true; break; }
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) upsertAssistant(content);
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }
    },
    []
  );

  const sendMessage = async (text?: string) => {
  const msgText = text || input.trim();
  if (!msgText || loading) return;

  const userMsg: Msg = { role: "user", content: msgText };
  const newMessages = [...messages, userMsg];

  setMessages(newMessages);
  setInput("");
  setLoading(true);

  try {
    const res = await fetch("http://127.0.0.1:5000/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: newMessages,
        context: dashboardContext,
      }),
    });

    // 🔥 HANDLE BAD RESPONSE
    if (!res.ok) {
      throw new Error("Server not responding");
    }

    const data = await res.json();

    const reply =
      typeof data?.content === "string"
        ? data.content
        : "⚠️ AI did not return a valid response";

    // ✅ STOP LOADER
    setLoading(false);

    // ✅ ADD EMPTY MESSAGE FOR TYPING
    setMessages((prev) => [
      ...prev,
      { role: "assistant", content: "" },
    ]);

    // ✅ SMALL DELAY (UX)
    await new Promise((resolve) => setTimeout(resolve, 300));

    // ✅ TYPE ANIMATION
    await typeMessage(reply, setMessages);

  } catch (err: any) {
    console.error("AI ERROR:", err);

    setLoading(false);

    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content: `⚠️ ${err?.message || "Error connecting to AI"}`,
      },
    ]);
  }
};

  const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); sendMessage(); };

  const handleSendReminder = async (reminder: ReminderData) => {
    const key = `${reminder.patientId}-${reminder.appointmentId}`;
    setSendingReminder(key);
    try {
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
        "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "send-reminder", payload: { patientId: reminder.patientId, appointmentId: reminder.appointmentId }, messages: [], dashboardContext }),
      });
      const data = await resp.json();
      if (data.success) {
        toast({ title: "Reminder Sent!", description: data.message });
        setMessages((prev) => [...prev, { role: "assistant", content: `✅ **Reminder sent successfully!**\n\n${data.message}\n\n> *"${data.reminder}"*` }]);
      } else throw new Error(data.error || "Failed to send reminder");
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSendingReminder(null);
    }
  };

  const renderMessage = (msg: Msg, i: number) => {
    const reminders = msg.role === "assistant" ? extractReminders(msg.content) : [];
    const cleanContent = msg.role === "assistant" ? stripReminderBlocks(msg.content) : msg.content;
    return (
      <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
        <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
          {msg.role === "assistant" ? (
            <>
              <div className="prose prose-sm dark:prose-invert max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                <ReactMarkdown>{cleanContent}</ReactMarkdown>
              </div>
              {reminders.length > 0 && (
                <div className="mt-2 space-y-2">
                  {reminders.map((r, ri) => {
                    const key = `${r.patientId}-${r.appointmentId}`;
                    return (
                      <Button key={ri} size="sm" variant="outline" className="w-full justify-start gap-2 text-xs" disabled={sendingReminder === key} onClick={() => handleSendReminder(r)}>
                        {sendingReminder === key ? <Loader2 className="h-3 w-3 animate-spin" /> : <Bell className="h-3 w-3" />}
                        Send Reminder to {r.patientName} ({r.date} {r.time})
                      </Button>
                    );
                  })}
                </div>
              )}
            </>
          ) : msg.content}
        </div>
      </div>
    );
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/90 transition-all hover:scale-105">
        <MessageCircle className="h-6 w-6" />
      </button>
    );
  }

  return (
    <Card className="fixed bottom-6 right-6 z-50 w-[440px] h-[600px] flex flex-col shadow-2xl border-primary/20">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b bg-primary rounded-t-lg">
        <div className="flex items-center gap-2 text-primary-foreground">
          <Bot className="h-5 w-5" />
          <div>
            <span className="font-semibold text-sm block leading-tight">MediCore AI Assistant</span>
            <span className="text-[10px] opacity-80">Context-Aware Clinical Decision Support</span>
          </div>
        </div>
        <button onClick={() => setOpen(false)} className="text-primary-foreground/80 hover:text-primary-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Smart Actions */}
      <div className="p-2 border-b max-h-[140px] overflow-y-auto">
  <div className="grid grid-cols-2 gap-1.5">
    {SMART_ACTIONS.map((action, i) => (
      <button
        key={i}
        onClick={() => sendMessage(action.prompt)}
        disabled={loading}
        className="flex items-center gap-1.5 px-2 py-1.5 text-xs rounded-md bg-muted hover:bg-muted/80"
      >
        <action.icon className="h-3.5 w-3.5 text-primary shrink-0" />
        <span className="truncate">{action.label}</span>
      </button>
    ))}
  </div>
</div>
      

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-auto p-3 space-y-3">
        {messages.map(renderMessage)}
        {loading && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-lg px-3 py-2 flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Analyzing clinical data...
            </div>
          </div>
        )}
      </div>

      {/* Disclaimer */}
      <div className="px-3 py-1 text-[9px] text-muted-foreground text-center border-t bg-muted/30">
        ⚕️ AI-assisted insight only — not a medical diagnosis. Always apply clinical judgment.
      </div>
      {loading && (
  <div className="text-sm text-muted-foreground px-2 py-1">
    🤖 AI is thinking...
  </div>
)}

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-3 border-t flex gap-2">
        <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about patients, vitals, risks..." className="flex-1 h-9 text-sm" disabled={loading} />
        <Button type="submit" size="sm" disabled={loading || !input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </Card>
  );
}
