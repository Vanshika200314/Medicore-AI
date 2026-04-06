import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Heart, Calendar, FileText, Activity, LogOut, Clock, Plus, Bell, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface DoctorWithName {
  id: string;
  specialty: string;
  full_name: string;
}

export default function PatientPortal() {
  const { user, profile, patientId, signOut } = useAuth();
  const { toast } = useToast();
  const [appointments, setAppointments] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [vitals, setVitals] = useState<any[]>([]);
  const [medications, setMedications] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<DoctorWithName[]>([]);
  const [reminders, setReminders] = useState<any[]>([]);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [bookDate, setBookDate] = useState("");
  const [bookTime, setBookTime] = useState("");
  const [bookType, setBookType] = useState("Check-up");
  const [bookDoctorId, setBookDoctorId] = useState("");
  const [bookNotes, setBookNotes] = useState("");
  const [reminderMedName, setReminderMedName] = useState("");
  const [reminderDosage, setReminderDosage] = useState("");
  const [reminderTime, setReminderTime] = useState("08:00");
  const [activeReminders, setActiveReminders] = useState<Record<string, NodeJS.Timeout>>({});

  useEffect(() => {
    if (!patientId) return;
    loadData();
  }, [patientId]);

  // In-app reminder notifications
  useEffect(() => {
    if (reminders.length === 0) return;

    const checkReminders = () => {
      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5); // HH:MM
      const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const today = dayNames[now.getDay()];

      reminders.forEach((r) => {
        if (!r.active) return;
        const days = r.days_of_week || [];
        if (!days.includes(today)) return;
        if (r.reminder_time?.slice(0, 5) === currentTime) {
          toast({
            title: `💊 Medicine Reminder`,
            description: `Time to take ${r.medication_name}${r.dosage ? ` (${r.dosage})` : ""}`,
          });
          // Show browser notification if permitted
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("MediCore Medicine Reminder", {
              body: `Time to take ${r.medication_name}${r.dosage ? ` (${r.dosage})` : ""}`,
              icon: "/favicon.ico",
            });
          }
        }
      });
    };

    // Request notification permission
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }

    const interval = setInterval(checkReminders, 60000); // check every minute
    return () => clearInterval(interval);
  }, [reminders, toast]);

  const loadData = async () => {
    if (!patientId) return;

    const [apptRes, reportRes, vitalRes, medRes, reminderRes] = await Promise.all([
      supabase.from("appointments").select("*").eq("patient_id", patientId).order("appointment_date", { ascending: false }),
      supabase.from("medical_reports").select("*").eq("patient_id", patientId).order("created_at", { ascending: false }),
      supabase.from("patient_vitals").select("*").eq("patient_id", patientId).order("recorded_date", { ascending: false }).limit(10),
      supabase.from("patient_medications").select("*").eq("patient_id", patientId).eq("active", true),
      supabase.from("medicine_reminders").select("*").eq("patient_id", patientId).eq("active", true).order("reminder_time"),
    ]);

    setAppointments(apptRes.data || []);
    setReports(reportRes.data || []);
    setVitals(vitalRes.data || []);
    setMedications(medRes.data || []);
    setReminders(reminderRes.data || []);

    // Fetch doctors with their names from profiles
    const { data: docData } = await supabase.from("doctors").select("id, specialty, user_id");
    if (docData && docData.length > 0) {
      const userIds = docData.map((d) => d.user_id);
      const { data: profileData } = await supabase.from("profiles").select("user_id, full_name").in("user_id", userIds);
      const profileMap = new Map((profileData || []).map((p) => [p.user_id, p.full_name]));
      setDoctors(
        docData.map((d) => ({
          id: d.id,
          specialty: d.specialty,
          full_name: profileMap.get(d.user_id) || "Doctor",
        }))
      );
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !bookDoctorId) return;

    const { error } = await supabase.from("appointments").insert({
      patient_id: patientId,
      doctor_id: bookDoctorId,
      appointment_date: bookDate,
      appointment_time: bookTime,
      type: bookType,
      notes: bookNotes || null,
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Appointment booked!", description: `Scheduled for ${bookDate} at ${bookTime}` });
      setBookingOpen(false);
      setBookDate("");
      setBookTime("");
      setBookNotes("");
      loadData();
    }
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId) return;

    const { error } = await supabase.from("medicine_reminders").insert({
      patient_id: patientId,
      medication_name: reminderMedName,
      dosage: reminderDosage || null,
      reminder_time: reminderTime,
      phone: null,
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Reminder set!", description: `${reminderMedName} at ${reminderTime} daily` });
      setReminderOpen(false);
      setReminderMedName("");
      setReminderDosage("");
      setReminderTime("08:00");
      loadData();
    }
  };

  const handleDeleteReminder = async (id: string) => {
    await supabase.from("medicine_reminders").delete().eq("id", id);
    toast({ title: "Reminder removed" });
    loadData();
  };

  const upcomingAppointments = appointments.filter((a) => a.status === "Scheduled");
  const pastAppointments = appointments.filter((a) => a.status !== "Scheduled");

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <Heart className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold">MediCore</span>
            <Badge variant="secondary" className="text-xs">Patient Portal</Badge>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{profile?.full_name}</span>
            <Button variant="ghost" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4 mr-1" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-heading font-bold">Welcome, {profile?.full_name || "Patient"}</h1>
          <p className="text-muted-foreground">View your health records and manage appointments</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
          <Card>
            <CardContent className="pt-4 flex items-center gap-3">
              <Calendar className="h-8 w-8 text-primary" />
              <div>
                <p className="text-2xl font-bold">{upcomingAppointments.length}</p>
                <p className="text-xs text-muted-foreground">Upcoming</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 flex items-center gap-3">
              <FileText className="h-8 w-8 text-chart-2" />
              <div>
                <p className="text-2xl font-bold">{reports.length}</p>
                <p className="text-xs text-muted-foreground">Reports</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 flex items-center gap-3">
              <Activity className="h-8 w-8 text-chart-3" />
              <div>
                <p className="text-2xl font-bold">{vitals.length}</p>
                <p className="text-xs text-muted-foreground">Vitals</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 flex items-center gap-3">
              <Clock className="h-8 w-8 text-chart-4" />
              <div>
                <p className="text-2xl font-bold">{medications.length}</p>
                <p className="text-xs text-muted-foreground">Medications</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 flex items-center gap-3">
              <Bell className="h-8 w-8 text-chart-5" />
              <div>
                <p className="text-2xl font-bold">{reminders.length}</p>
                <p className="text-xs text-muted-foreground">Reminders</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="appointments">
          <TabsList>
            <TabsTrigger value="appointments">Appointments</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
            <TabsTrigger value="vitals">Health Trends</TabsTrigger>
            <TabsTrigger value="medications">Medications</TabsTrigger>
            <TabsTrigger value="reminders">
              <Bell className="h-3 w-3 mr-1" /> Reminders
            </TabsTrigger>
          </TabsList>

          {/* Appointments Tab */}
          <TabsContent value="appointments" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">Your Appointments</h2>
              <Dialog open={bookingOpen} onOpenChange={setBookingOpen}>
                <DialogTrigger asChild>
                  <Button><Plus className="h-4 w-4 mr-1" /> Book Appointment</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Book an Appointment</DialogTitle>
                    <DialogDescription>Choose a doctor, date, and time</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleBookAppointment} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Doctor</Label>
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={bookDoctorId}
                        onChange={(e) => setBookDoctorId(e.target.value)}
                        required
                      >
                        <option value="">Select a doctor</option>
                        {doctors.map((d) => (
                          <option key={d.id} value={d.id}>
                            Dr. {d.full_name} — {d.specialty}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Date</Label>
                        <Input type="date" value={bookDate} onChange={(e) => setBookDate(e.target.value)} required />
                      </div>
                      <div className="space-y-2">
                        <Label>Time</Label>
                        <Input type="time" value={bookTime} onChange={(e) => setBookTime(e.target.value)} required />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Type</Label>
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={bookType}
                        onChange={(e) => setBookType(e.target.value)}
                      >
                        <option>Check-up</option>
                        <option>Follow-up</option>
                        <option>Consultation</option>
                        <option>Lab Review</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label>Notes (optional)</Label>
                      <Input value={bookNotes} onChange={(e) => setBookNotes(e.target.value)} placeholder="Any specific concerns..." />
                    </div>
                    <Button type="submit" className="w-full">Confirm Booking</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {upcomingAppointments.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-muted-foreground">Upcoming</h3>
                {upcomingAppointments.map((a) => (
                  <Card key={a.id}>
                    <CardContent className="pt-4 flex justify-between items-center">
                      <div>
                        <p className="font-medium">{a.type}</p>
                        <p className="text-sm text-muted-foreground">{a.appointment_date} at {a.appointment_time}</p>
                        {a.notes && <p className="text-xs text-muted-foreground mt-1">{a.notes}</p>}
                      </div>
                      <Badge>{a.status}</Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {pastAppointments.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium text-muted-foreground">Past</h3>
                {pastAppointments.map((a) => (
                  <Card key={a.id} className="opacity-70">
                    <CardContent className="pt-4 flex justify-between items-center">
                      <div>
                        <p className="font-medium">{a.type}</p>
                        <p className="text-sm text-muted-foreground">{a.appointment_date} at {a.appointment_time}</p>
                      </div>
                      <Badge variant="secondary">{a.status}</Badge>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {appointments.length === 0 && (
              <Card><CardContent className="pt-6 text-center text-muted-foreground">No appointments yet. Book your first one!</CardContent></Card>
            )}
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports" className="space-y-4">
            <h2 className="text-lg font-semibold">Medical Reports</h2>
            {reports.length > 0 ? reports.map((r) => (
              <Card key={r.id}>
                <CardContent className="pt-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium">{r.title}</p>
                      <p className="text-sm text-muted-foreground">{r.report_type} — {new Date(r.created_at).toLocaleDateString()}</p>
                    </div>
                    <Badge variant="outline">{r.report_type || "General"}</Badge>
                  </div>
                  {r.content && <p className="text-sm mt-2 bg-secondary/50 p-3 rounded-lg">{r.content}</p>}
                  {r.findings && (
                    <div className="mt-2 text-sm">
                      <p className="font-medium text-xs text-muted-foreground mb-1">Findings:</p>
                      <pre className="bg-secondary/50 p-3 rounded-lg text-xs whitespace-pre-wrap">{JSON.stringify(r.findings, null, 2)}</pre>
                    </div>
                  )}
                </CardContent>
              </Card>
            )) : (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  <FileText className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  <p>No reports available yet.</p>
                  <p className="text-xs mt-1">Reports will appear here when your doctor adds them.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Vitals Tab */}
          <TabsContent value="vitals" className="space-y-4">
            <h2 className="text-lg font-semibold">Health Trends</h2>
            {vitals.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 px-3">Date</th>
                      <th className="text-left py-2 px-3">Glucose</th>
                      <th className="text-left py-2 px-3">BP</th>
                      <th className="text-left py-2 px-3">Cholesterol</th>
                      <th className="text-left py-2 px-3">Heart Rate</th>
                      <th className="text-left py-2 px-3">Weight</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vitals.map((v) => (
                      <tr key={v.id} className="border-b">
                        <td className="py-2 px-3">{v.recorded_date}</td>
                        <td className="py-2 px-3">{v.glucose} mg/dL</td>
                        <td className="py-2 px-3">{v.systolic_bp}/{v.diastolic_bp}</td>
                        <td className="py-2 px-3">{v.cholesterol}</td>
                        <td className="py-2 px-3">{v.heart_rate} bpm</td>
                        <td className="py-2 px-3">{v.weight} kg</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Card><CardContent className="pt-6 text-center text-muted-foreground">No vitals recorded yet.</CardContent></Card>
            )}
          </TabsContent>

          {/* Medications Tab */}
          <TabsContent value="medications" className="space-y-4">
            <h2 className="text-lg font-semibold">Active Medications</h2>
            {medications.length > 0 ? medications.map((m) => (
              <Card key={m.id}>
                <CardContent className="pt-4">
                  <p className="font-medium">{m.medication_name}</p>
                  <p className="text-sm text-muted-foreground">{m.dosage} — {m.frequency}</p>
                </CardContent>
              </Card>
            )) : (
              <Card><CardContent className="pt-6 text-center text-muted-foreground">No active medications.</CardContent></Card>
            )}
          </TabsContent>

          {/* Reminders Tab */}
          <TabsContent value="reminders" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">Medicine Reminders</h2>
              <Dialog open={reminderOpen} onOpenChange={setReminderOpen}>
                <DialogTrigger asChild>
                  <Button><Plus className="h-4 w-4 mr-1" /> Add Reminder</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Set Medicine Reminder</DialogTitle>
                    <DialogDescription>Get notified when it's time to take your medicine</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAddReminder} className="space-y-4">
                    <div className="space-y-2">
                      <Label>Medicine Name</Label>
                      <Input value={reminderMedName} onChange={(e) => setReminderMedName(e.target.value)} placeholder="e.g. Metformin" required />
                    </div>
                    <div className="space-y-2">
                      <Label>Dosage</Label>
                      <Input value={reminderDosage} onChange={(e) => setReminderDosage(e.target.value)} placeholder="e.g. 500mg" />
                    </div>
                    <div className="space-y-2">
                      <Label>Reminder Time</Label>
                      <Input type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} required />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      You'll receive browser notifications at the scheduled time. Make sure to allow notifications when prompted.
                    </p>
                    <Button type="submit" className="w-full">Set Reminder</Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {reminders.length > 0 ? reminders.map((r) => (
              <Card key={r.id}>
                <CardContent className="pt-4 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Bell className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{r.medication_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {r.dosage && `${r.dosage} • `}Every day at {r.reminder_time?.slice(0, 5)}
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteReminder(r.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </CardContent>
              </Card>
            )) : (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  <Bell className="h-10 w-10 mx-auto mb-2 opacity-30" />
                  <p>No medicine reminders set.</p>
                  <p className="text-xs mt-1">Add reminders to get notified when it's time for your medication.</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
