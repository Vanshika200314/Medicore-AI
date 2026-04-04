import { AppLayout } from "@/components/AppLayout";
import { patients, riskPredictions } from "@/data/mockData";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend,
} from "recharts";

const ageGroups = [
  { range: "20-30", count: patients.filter((p) => p.age >= 20 && p.age < 30).length },
  { range: "30-40", count: patients.filter((p) => p.age >= 30 && p.age < 40).length },
  { range: "40-50", count: patients.filter((p) => p.age >= 40 && p.age < 50).length },
  { range: "50-60", count: patients.filter((p) => p.age >= 50 && p.age < 60).length },
  { range: "60+", count: patients.filter((p) => p.age >= 60).length },
];

const riskDist = [
  { name: "Low", value: patients.filter((p) => p.riskLevel === "Low").length },
  { name: "Medium", value: patients.filter((p) => p.riskLevel === "Medium").length },
  { name: "High", value: patients.filter((p) => p.riskLevel === "High").length },
  { name: "Critical", value: patients.filter((p) => p.riskLevel === "Critical").length },
];
const COLORS = ["hsl(152,60%,40%)", "hsl(38,92%,50%)", "hsl(0,72%,51%)", "hsl(0,84%,40%)"];

const genderDist = [
  { name: "Male", value: patients.filter((p) => p.gender === "Male").length },
  { name: "Female", value: patients.filter((p) => p.gender === "Female").length },
];
const GCOLORS = ["hsl(199,89%,38%)", "hsl(168,71%,39%)"];

// Average vitals over time (all patients combined)
const avgVitals = patients[0].vitals.slice(-6).map((_, idx) => {
  const vals = patients.map((p) => p.vitals[Math.min(idx, p.vitals.length - 1)]).filter(Boolean);
  return {
    month: patients[0].vitals[idx]?.date.slice(5) || "",
    avgGlucose: Math.round(vals.reduce((s, v) => s + v.glucose, 0) / vals.length),
    avgBP: Math.round(vals.reduce((s, v) => s + v.systolicBP, 0) / vals.length),
  };
});

export default function Analytics() {
  return (
    <AppLayout title="Analytics">
      <div className="space-y-6 animate-slide-in">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-elevated p-5">
            <h3 className="font-heading font-semibold text-sm mb-4">Patient Age Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={ageGroups}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" />
                <XAxis dataKey="range" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: "0.5rem", fontSize: 12 }} />
                <Bar dataKey="count" fill="hsl(199,89%,38%)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card-elevated p-5">
            <h3 className="font-heading font-semibold text-sm mb-4">Risk Level Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={riskDist} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" paddingAngle={4}>
                  {riskDist.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: "0.5rem", fontSize: 12 }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="card-elevated p-5">
            <h3 className="font-heading font-semibold text-sm mb-4">Average Vitals Trend</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={avgVitals}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,20%,90%)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ borderRadius: "0.5rem", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="avgGlucose" stroke="hsl(199,89%,38%)" strokeWidth={2} name="Avg Glucose" />
                <Line type="monotone" dataKey="avgBP" stroke="hsl(168,71%,39%)" strokeWidth={2} name="Avg Systolic BP" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="card-elevated p-5">
            <h3 className="font-heading font-semibold text-sm mb-4">Gender Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={genderDist} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value" paddingAngle={4}>
                  {genderDist.map((_, i) => <Cell key={i} fill={GCOLORS[i]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: "0.5rem", fontSize: 12 }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Risk Predictions */}
        <div className="card-elevated p-5">
          <h3 className="font-heading font-semibold text-sm mb-4">Top Risk Predictions</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="pb-2 text-left text-xs text-muted-foreground">Patient</th>
                  <th className="pb-2 text-left text-xs text-muted-foreground">Disease</th>
                  <th className="pb-2 text-left text-xs text-muted-foreground">Probability</th>
                  <th className="pb-2 text-left text-xs text-muted-foreground">Category</th>
                </tr>
              </thead>
              <tbody>
                {riskPredictions
                  .sort((a, b) => b.probability - a.probability)
                  .map((r, i) => {
                    const p = patients.find((pt) => pt.id === r.patientId);
                    return (
                      <tr key={i} className="border-b last:border-0">
                        <td className="py-2.5 font-medium">{p?.name}</td>
                        <td className="py-2.5">{r.disease}</td>
                        <td className="py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${r.probability}%`,
                                  backgroundColor: r.probability > 60 ? "hsl(0,72%,51%)" : r.probability > 30 ? "hsl(38,92%,50%)" : "hsl(152,60%,40%)",
                                }}
                              />
                            </div>
                            <span className="text-xs">{r.probability}%</span>
                          </div>
                        </td>
                        <td className="py-2.5">
                          <span className={`badge-status ${
                            r.category === "High" ? "bg-destructive/10 text-destructive" :
                            r.category === "Medium" ? "bg-warning/10 text-warning" :
                            "bg-success/10 text-success"
                          }`}>
                            {r.category}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
