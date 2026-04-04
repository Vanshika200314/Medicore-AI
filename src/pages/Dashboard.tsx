import { AppLayout } from "@/components/AppLayout";
import {
  Users,
  CalendarDays,
  AlertTriangle,
  TrendingUp,
  ArrowRight,
  Clock,
} from "lucide-react";
import { Link } from "react-router-dom";
import { patients, appointments, clinicalAlerts, riskPredictions } from "@/data/mockData";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { Badge } from "@/components/ui/badge";

const todayAppointments = appointments.filter((a) => a.date === "2026-04-04");
const criticalAlerts = clinicalAlerts.filter((a) => a.type === "critical" && !a.acknowledged);

const riskDistribution = [
  { name: "Low", count: patients.filter((p) => p.riskLevel === "Low").length, fill: "hsl(152, 60%, 40%)" },
  { name: "Medium", count: patients.filter((p) => p.riskLevel === "Medium").length, fill: "hsl(38, 92%, 50%)" },
  { name: "High", count: patients.filter((p) => p.riskLevel === "High").length, fill: "hsl(0, 72%, 51%)" },
  { name: "Critical", count: patients.filter((p) => p.riskLevel === "Critical").length, fill: "hsl(0, 84%, 40%)" },
];

// Aggregate vitals for trend chart
const trendData = patients[0].vitals.map((v) => ({
  date: v.date.slice(5),
  glucose: v.glucose,
  systolicBP: v.systolicBP,
}));

const MetricCard = ({
  icon: Icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
}) => (
  <div className="card-metric">
    <div className="flex items-start justify-between">
      <div>
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold font-heading">{value}</p>
        {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
      </div>
      <div
        className="flex h-10 w-10 items-center justify-center rounded-lg"
        style={{ backgroundColor: accent || "hsl(199, 89%, 38%, 0.1)" }}
      >
        <Icon className="h-5 w-5" style={{ color: accent ? "hsl(0,0%,100%)" : "hsl(199, 89%, 38%)" }} />
      </div>
    </div>
  </div>
);

const riskColor = (level: string) => {
  switch (level) {
    case "Low": return "bg-success/10 text-success";
    case "Medium": return "bg-warning/10 text-warning";
    case "High": return "bg-destructive/10 text-destructive";
    case "Critical": return "bg-destructive text-destructive-foreground";
    default: return "";
  }
};

const alertTypeColor = (type: string) => {
  switch (type) {
    case "critical": return "bg-destructive/10 text-destructive border-destructive/20";
    case "warning": return "bg-warning/10 text-warning border-warning/20";
    default: return "bg-info/10 text-info border-info/20";
  }
};

export default function Dashboard() {
  return (
    <AppLayout title="Dashboard">
      <div className="space-y-6 animate-slide-in">
        {/* Metrics Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard icon={Users} label="Total Patients" value={patients.length} sub="2 new this week" />
          <MetricCard icon={CalendarDays} label="Today's Appointments" value={todayAppointments.length} sub="Next: 09:00 AM" />
          <MetricCard icon={AlertTriangle} label="Critical Alerts" value={criticalAlerts.length} sub="Requires attention" accent="hsl(0,72%,51%)" />
          <MetricCard icon={TrendingUp} label="Avg Risk Score" value="48%" sub="Across all patients" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Vitals Trend Chart */}
          <div className="lg:col-span-2 card-elevated p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-sm">Patient Vitals Trend — Rajesh Kumar</h3>
              <Link to="/patients/P-1001" className="text-xs text-primary flex items-center gap-1 hover:underline">
                View details <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 20%, 90%)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(215, 12%, 50%)" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(215, 12%, 50%)" />
                <Tooltip
                  contentStyle={{
                    borderRadius: "0.5rem",
                    border: "1px solid hsl(214, 20%, 90%)",
                    fontSize: 12,
                  }}
                />
                <Line type="monotone" dataKey="glucose" stroke="hsl(199, 89%, 38%)" strokeWidth={2} dot={{ r: 3 }} name="Glucose" />
                <Line type="monotone" dataKey="systolicBP" stroke="hsl(168, 71%, 39%)" strokeWidth={2} dot={{ r: 3 }} name="Systolic BP" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Risk Distribution */}
          <div className="card-elevated p-5">
            <h3 className="font-heading font-semibold text-sm mb-4">Risk Distribution</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={riskDistribution} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(215, 12%, 50%)" />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(215, 12%, 50%)" width={60} />
                <Tooltip contentStyle={{ borderRadius: "0.5rem", border: "1px solid hsl(214, 20%, 90%)", fontSize: 12 }} />
                <Bar dataKey="count" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Today's Appointments */}
          <div className="card-elevated p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-sm">Today's Schedule</h3>
              <Link to="/appointments" className="text-xs text-primary flex items-center gap-1 hover:underline">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-3">
              {todayAppointments.map((apt) => (
                <div key={apt.id} className="flex items-center gap-3 p-3 rounded-lg bg-secondary/50">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                    <Clock className="h-4 w-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{apt.patientName}</p>
                    <p className="text-xs text-muted-foreground">{apt.type} • {apt.time}</p>
                  </div>
                  <Badge variant="outline" className="text-[10px]">{apt.status}</Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Critical Alerts */}
          <div className="card-elevated p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-sm">Clinical Alerts</h3>
              <Link to="/alerts" className="text-xs text-primary flex items-center gap-1 hover:underline">
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-3">
              {clinicalAlerts.slice(0, 4).map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-lg border ${alertTypeColor(alert.type)}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold">{alert.patientName}</p>
                      <p className="text-xs mt-0.5 opacity-80">{alert.message}</p>
                    </div>
                    <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Patients */}
        <div className="card-elevated p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold text-sm">Recent Patients</h3>
            <Link to="/patients" className="text-xs text-primary flex items-center gap-1 hover:underline">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-2 text-xs font-medium text-muted-foreground">ID</th>
                  <th className="pb-2 text-xs font-medium text-muted-foreground">Name</th>
                  <th className="pb-2 text-xs font-medium text-muted-foreground">Age</th>
                  <th className="pb-2 text-xs font-medium text-muted-foreground">Condition</th>
                  <th className="pb-2 text-xs font-medium text-muted-foreground">Risk</th>
                  <th className="pb-2 text-xs font-medium text-muted-foreground">Last Visit</th>
                </tr>
              </thead>
              <tbody>
                {patients.slice(0, 5).map((p) => (
                  <tr key={p.id} className="border-b last:border-0">
                    <td className="py-3 text-xs text-muted-foreground">{p.id}</td>
                    <td className="py-3">
                      <Link to={`/patients/${p.id}`} className="font-medium text-primary hover:underline">
                        {p.name}
                      </Link>
                    </td>
                    <td className="py-3 text-muted-foreground">{p.age}</td>
                    <td className="py-3 text-xs">{p.condition}</td>
                    <td className="py-3">
                      <span className={`badge-status ${riskColor(p.riskLevel)}`}>
                        {p.riskLevel}
                      </span>
                    </td>
                    <td className="py-3 text-xs text-muted-foreground">{p.lastVisit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
