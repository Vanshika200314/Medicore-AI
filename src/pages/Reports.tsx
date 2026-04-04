import { AppLayout } from "@/components/AppLayout";
import { patients } from "@/data/mockData";
import { FileText, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Reports() {
  const [selectedPatient, setSelectedPatient] = useState<string>("");
  const patient = patients.find((p) => p.id === selectedPatient);

  const generateSummary = () => {
    if (!patient) return "";
    const lastVitals = patient.vitals[patient.vitals.length - 1];
    const glucoseTrend = patient.vitals.length > 1
      ? patient.vitals[patient.vitals.length - 1].glucose > patient.vitals[patient.vitals.length - 2].glucose
        ? "increasing"
        : "stable/decreasing"
      : "insufficient data";

    return `CLINICAL SUMMARY — ${patient.name} (${patient.id})
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Demographics: ${patient.age}y ${patient.gender}, Blood Type: ${patient.bloodType}
Primary Condition: ${patient.condition}
Risk Level: ${patient.riskLevel}

Latest Vitals (${lastVitals.date}):
  • Glucose: ${lastVitals.glucose} mg/dL ${lastVitals.glucose > 126 ? "⚠ ABOVE NORMAL" : "✓ Normal"}
  • Blood Pressure: ${lastVitals.systolicBP}/${lastVitals.diastolicBP} mmHg ${lastVitals.systolicBP > 140 ? "⚠ ELEVATED" : "✓ Normal"}
  • Cholesterol: ${lastVitals.cholesterol} mg/dL ${lastVitals.cholesterol > 200 ? "⚠ HIGH" : "✓ Normal"}
  • Heart Rate: ${lastVitals.heartRate} bpm
  • Weight: ${lastVitals.weight} kg

Trend Analysis:
  • Glucose trend: ${glucoseTrend}
  • Data points: ${patient.vitals.length} records

Current Medications:
${patient.medications.map((m) => `  • ${m}`).join("\n")}

Medical History:
${patient.history.map((h) => `  • ${h}`).join("\n")}

AI-Generated Observations:
  • ${lastVitals.glucose > 140 ? `Patient shows elevated glucose levels (${lastVitals.glucose} mg/dL) indicating potential diabetes risk or poor glycemic control.` : "Glucose levels within acceptable range."}
  • ${lastVitals.systolicBP > 140 ? `Systolic blood pressure (${lastVitals.systolicBP} mmHg) exceeds recommended threshold. Consider medication review.` : "Blood pressure within normal limits."}
  • ${patient.riskLevel === "High" || patient.riskLevel === "Critical" ? "Patient requires close monitoring due to elevated risk profile." : "Continue routine monitoring schedule."}

Disclaimer: This is an AI-generated decision support summary. All clinical decisions must be validated by qualified healthcare professionals.

Generated: ${new Date().toLocaleString()}`;
  };

  const summary = generateSummary();

  return (
    <AppLayout title="Clinical Reports">
      <div className="space-y-6 animate-slide-in max-w-3xl">
        <div className="card-elevated p-5">
          <h3 className="font-heading font-semibold text-sm mb-4">Generate Clinical Summary</h3>
          <div className="flex items-center gap-3">
            <Select value={selectedPatient} onValueChange={setSelectedPatient}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Select patient" />
              </SelectTrigger>
              <SelectContent>
                {patients.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} ({p.id})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {patient && (
          <div className="card-elevated p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <h3 className="font-heading font-semibold text-sm">Generated Summary</h3>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const blob = new Blob([summary], { type: "text/plain" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `clinical_summary_${patient.id}.txt`;
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                <Download className="h-3 w-3 mr-1" /> Export
              </Button>
            </div>
            <pre className="text-xs bg-secondary/50 p-4 rounded-lg overflow-x-auto whitespace-pre-wrap font-body leading-relaxed">
              {summary}
            </pre>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
