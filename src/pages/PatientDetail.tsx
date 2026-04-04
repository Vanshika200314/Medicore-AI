import { AppLayout } from "@/components/AppLayout";
import { patients, riskPredictions, appointments } from "@/data/mockData";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Pill, FileText, Calendar, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadialBarChart, RadialBar,
} from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const riskColor = (level: string) => {
  switch (level) {
    case "Low": return "bg-success/10 text-success";
    case "Medium": return "bg-warning/10 text-warning";
    case "High": return "bg-destructive/10 text-destructive";
    case "Critical": return "bg-destructive text-destructive-foreground";
    default: return "";
  }
};

export default function PatientDetail() {
  const { id } = useParams();
  const patient = patients.find((p) => p.id === id);
  if (!patient) {
    return (
      <AppLayout title="Patient Not Found">
        <p className="text-muted-foreground">No patient found with ID {id}</p>
        <Link to="/patients" className="text-primary text-sm hover:underline mt-2 inline-block">
          ← Back to Patients
        </Link>
      </AppLayout>
    );
  }

  const predictions = riskPredictions.filter((r) => r.patientId === patient.id);
  const patientAppts = appointments.filter((a) => a.patientId === patient.id);

  const vitalsData = patient.vitals.map((v) => ({
    date: v.date.slice(5),
    glucose: v.glucose,
    systolicBP: v.systolicBP,
    diastolicBP: v.diastolicBP,
    cholesterol: v.cholesterol,
    heartRate: v.heartRate,
  }));

  const lastVitals = patient.vitals[patient.vitals.length - 1];

  return (
    <AppLayout title={patient.name}>
      <div className="space-y-6 animate-slide-in">
        <Link to="/patients" className="text-sm text-primary flex items-center gap-1 hover:underline">
          <ArrowLeft className="h-3 w-3" /> Back to Patients
        </Link>

        {/* Patient Header */}
        <div className="card-elevated p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                <span className="text-xl font-bold text-primary">{patient.name.charAt(0)}</span>
              </div>
              <div>
                <h2 className="font-heading text-xl font-bold">{patient.name}</h2>
                <p className="text-sm text-muted-foreground">
                  {patient.id} • {patient.age}y • {patient.gender} • Blood: {patient.bloodType}
                </p>
                <p className="text-sm mt-1">{patient.condition}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`badge-status text-sm ${riskColor(patient.riskLevel)}`}>
                Risk: {patient.riskLevel}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: "Glucose", value: `${lastVitals.glucose} mg/dL`, warn: lastVitals.glucose > 126 },
            { label: "Blood Pressure", value: `${lastVitals.systolicBP}/${lastVitals.diastolicBP}`, warn: lastVitals.systolicBP > 140 },
            { label: "Heart Rate", value: `${lastVitals.heartRate} bpm`, warn: lastVitals.heartRate > 100 },
            { label: "Cholesterol", value: `${lastVitals.cholesterol} mg/dL`, warn: lastVitals.cholesterol > 200 },
          ].map((s) => (
            <div key={s.label} className="card-metric">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className={`text-lg font-bold font-heading mt-1 ${s.warn ? "text-destructive" : ""}`}>
                {s.value}
              </p>
              {s.warn && <p className="text-[10px] text-destructive mt-0.5">Above normal</p>}
            </div>
          ))}
        </div>

        <Tabs defaultValue="trends" className="w-full">
          <TabsList>
            <TabsTrigger value="trends"><TrendingUp className="h-3 w-3 mr-1" /> Trends</TabsTrigger>
            <TabsTrigger value="risk"><FileText className="h-3 w-3 mr-1" /> Risk</TabsTrigger>
            <TabsTrigger value="meds"><Pill className="h-3 w-3 mr-1" /> Meds</TabsTrigger>
            <TabsTrigger value="appts"><Calendar className="h-3 w-3 mr-1" /> Appointments</TabsTrigger>
          </TabsList>

          <TabsContent value="trends" className="mt-4">
            <div className="card-elevated p-5">
              <h3 className="font-heading font-semibold text-sm mb-4">Health Vitals Over Time</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={vitalsData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 20%, 90%)" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: "0.5rem", fontSize: 12 }} />
                  <Line type="monotone" dataKey="glucose" stroke="hsl(199, 89%, 38%)" strokeWidth={2} name="Glucose" />
                  <Line type="monotone" dataKey="systolicBP" stroke="hsl(168, 71%, 39%)" strokeWidth={2} name="Systolic BP" />
                  <Line type="monotone" dataKey="cholesterol" stroke="hsl(262, 60%, 55%)" strokeWidth={2} name="Cholesterol" />
                  <Line type="monotone" dataKey="heartRate" stroke="hsl(38, 92%, 50%)" strokeWidth={2} name="Heart Rate" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="risk" className="mt-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {predictions.map((pred, i) => {
                const rData = [{ name: pred.disease, value: pred.probability, fill: pred.probability > 60 ? "hsl(0,72%,51%)" : pred.probability > 30 ? "hsl(38,92%,50%)" : "hsl(152,60%,40%)" }];
                return (
                  <div key={i} className="card-elevated p-5">
                    <h4 className="font-heading font-semibold text-sm">{pred.disease}</h4>
                    <div className="flex items-center gap-4 mt-2">
                      <ResponsiveContainer width={100} height={100}>
                        <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" data={rData} startAngle={90} endAngle={-270}>
                          <RadialBar dataKey="value" cornerRadius={10} background={{ fill: "hsl(210, 15%, 93%)" }} />
                        </RadialBarChart>
                      </ResponsiveContainer>
                      <div>
                        <p className="text-3xl font-bold font-heading">{pred.probability}%</p>
                        <Badge variant="outline" className={`text-[10px] mt-1 ${riskColor(pred.category)}`}>
                          {pred.category} Risk
                        </Badge>
                      </div>
                    </div>
                  </div>
                );
              })}
              {predictions.length === 0 && <p className="text-sm text-muted-foreground">No risk predictions available.</p>}
            </div>
          </TabsContent>

          <TabsContent value="meds" className="mt-4">
            <div className="card-elevated p-5">
              <h3 className="font-heading font-semibold text-sm mb-4">Current Medications</h3>
              <div className="space-y-2">
                {patient.medications.map((med, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
                    <Pill className="h-4 w-4 text-primary" />
                    <span className="text-sm">{med}</span>
                  </div>
                ))}
              </div>
              <h3 className="font-heading font-semibold text-sm mt-6 mb-3">Medical History</h3>
              <ul className="space-y-1.5">
                {patient.history.map((h, i) => (
                  <li key={i} className="text-sm text-muted-foreground flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          </TabsContent>

          <TabsContent value="appts" className="mt-4">
            <div className="card-elevated p-5">
              <h3 className="font-heading font-semibold text-sm mb-4">Appointments</h3>
              <div className="space-y-3">
                {patientAppts.map((apt) => (
                  <div key={apt.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
                    <Calendar className="h-4 w-4 text-primary" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{apt.type}</p>
                      <p className="text-xs text-muted-foreground">{apt.date} at {apt.time}</p>
                    </div>
                    <Badge variant="outline" className="text-[10px]">{apt.status}</Badge>
                  </div>
                ))}
                {patientAppts.length === 0 && <p className="text-sm text-muted-foreground">No appointments.</p>}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
