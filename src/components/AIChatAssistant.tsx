import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Bot,
  Send,
  X,
  MessageCircle,
  Loader2,
  Bell,
  Users,
  Calendar,
  AlertTriangle,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import ReactMarkdown from "react-markdown";
import { patients, appointments, clinicalAlerts, riskPredictions } from "@/data/mockData";

type Msg = { role: "user" | "assistant"; content: string };

interface ReminderData {
  patientId: string;
  appointmentId: string;
  patientName: string;
  date: string;
  time: string;
}

const QUICK_PROMPTS = [
  { icon: Users, label: "My Patients", prompt: "Show me a summary of all my patients with their conditions and risk levels" },
  { icon: Calendar, label: "Today's Schedule", prompt: "What are my upcoming appointments for today and this week?" },
  { icon: AlertTriangle, label: "Alerts", prompt: "Show me all unacknowledged clinical alerts" },
  { icon: Sparkles, label: "High Risk", prompt: "Which of my patients are high-risk and need immediate attention?" },
];

function extractReminders(text: string): ReminderData[] {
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

function stripReminderBlocks(text: string): string {
  return text.replace(/```reminder\s*\n?[\s\S]*?```/g, "").trim();
}

export function AIChatAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "👋 Hello, Doctor! I'm your **MediCore AI Assistant**. I have access to your patient records, appointments, and alerts.\n\nTry asking me:\n- *\"Tell me about patient John\"*\n- *\"Send appointment reminder to Sarah\"*\n- *\"Who are my high-risk patients?\"*\n\nOr use the quick actions below!",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingReminder, setSendingReminder] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages]);

  const streamChat = useCallback(
    async (allMessages: Msg[]) => {
      const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-chat`;

      // Build dashboard context from mock data to keep AI in sync with what the doctor sees
      const dashboardContext = {
        patients: patients.map(p => ({
          id: p.id, name: p.name, age: p.age, gender: p.gender, bloodType: p.bloodType,
          phone: p.phone, email: p.email, condition: p.condition, riskLevel: p.riskLevel,
          medications: p.medications, history: p.history, lastVisit: p.lastVisit,
        })),
        appointments: appointments.map(a => ({
          id: a.id, patientId: a.patientId, patientName: a.patientName,
          date: a.date, time: a.time, type: a.type, status: a.status, notes: a.notes,
        })),
        alerts: clinicalAlerts.map(a => ({
          id: a.id, patientId: a.patientId, patientName: a.patientName,
          type: a.type, message: a.message, acknowledged: a.acknowledged,
        })),
        riskPredictions: riskPredictions,
      };

      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: allMessages.map((m) => ({ role: m.role, content: m.content })),
          dashboardContext,
        }),
      });

      if (resp.status === 429) {
        throw new Error("Rate limit reached. Please try again in a moment.");
      }
      if (resp.status === 402) {
        throw new Error("AI credits exhausted. Please add funds in workspace settings.");
      }
      if (!resp.ok || !resp.body) throw new Error("Failed to start stream");

      return resp.body;
    },
    []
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
            return prev.map((m, i) =>
              i === prev.length - 1 ? { ...m, content: assistantContent } : m
            );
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
          if (jsonStr === "[DONE]") {
            streamDone = true;
            break;
          }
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
      const body = await streamChat(newMessages);
      await processStream(body, newMessages);
    } catch (err: any) {
      console.error("AI chat error:", err);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `⚠️ ${err.message || "Sorry, I encountered an error. Please try again."}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const handleSendReminder = async (reminder: ReminderData) => {
    const key = `${reminder.patientId}-${reminder.appointmentId}`;
    setSendingReminder(key);
    try {
      const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-chat`;
      const resp = await fetch(CHAT_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          action: "send-reminder",
          payload: {
            patientId: reminder.patientId,
            appointmentId: reminder.appointmentId,
          },
          messages: [],
        }),
      });
      const data = await resp.json();
      if (data.success) {
        toast({
          title: "Reminder Sent!",
          description: data.message,
        });
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: `✅ **Reminder sent successfully!**\n\n${data.message}\n\n> *"${data.reminder}"*`,
          },
        ]);
      } else {
        throw new Error(data.error || "Failed to send reminder");
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSendingReminder(null);
    }
  };

  const renderMessage = (msg: Msg, i: number) => {
    const reminders = msg.role === "assistant" ? extractReminders(msg.content) : [];
    const cleanContent = msg.role === "assistant" ? stripReminderBlocks(msg.content) : msg.content;

    return (
      <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
        <div
          className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
            msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
          }`}
        >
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
                      <Button
                        key={ri}
                        size="sm"
                        variant="outline"
                        className="w-full justify-start gap-2 text-xs"
                        disabled={sendingReminder === key}
                        onClick={() => handleSendReminder(r)}
                      >
                        {sendingReminder === key ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Bell className="h-3 w-3" />
                        )}
                        Send Reminder to {r.patientName} ({r.date} {r.time})
                      </Button>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            msg.content
          )}
        </div>
      </div>
    );
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/90 transition-all hover:scale-105"
      >
        <MessageCircle className="h-6 w-6" />
      </button>
    );
  }

  return (
    <Card className="fixed bottom-6 right-6 z-50 w-[420px] h-[560px] flex flex-col shadow-2xl border-primary/20">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b bg-primary rounded-t-lg">
        <div className="flex items-center gap-2 text-primary-foreground">
          <Bot className="h-5 w-5" />
          <div>
            <span className="font-semibold text-sm block leading-tight">MediCore AI Assistant</span>
            <span className="text-[10px] opacity-80">Clinical Decision Support</span>
          </div>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="text-primary-foreground/80 hover:text-primary-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Actions */}
      {messages.length <= 1 && (
        <div className="p-2 border-b grid grid-cols-2 gap-1.5">
          {QUICK_PROMPTS.map((qp, i) => (
            <button
              key={i}
              onClick={() => sendMessage(qp.prompt)}
              disabled={loading}
              className="flex items-center gap-1.5 px-2 py-1.5 text-xs rounded-md bg-muted hover:bg-accent transition-colors text-left"
            >
              <qp.icon className="h-3.5 w-3.5 text-primary shrink-0" />
              {qp.label}
            </button>
          ))}
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-auto p-3 space-y-3">
        {messages.map(renderMessage)}
        {loading && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start">
            <div className="bg-muted rounded-lg px-3 py-2 flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Thinking...
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-3 border-t flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about patients, appointments..."
          className="flex-1 h-9 text-sm"
          disabled={loading}
        />
        <Button type="submit" size="sm" disabled={loading || !input.trim()}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </Card>
  );
}
