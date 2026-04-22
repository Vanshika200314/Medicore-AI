import { AppLayout } from "@/components/AppLayout";
import { patients } from "@/data/mockData";
import { FileText, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import jsPDF from "jspdf";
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
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const doctorName = user?.name || "Doctor";
  const data = patients;

  const generateSummary = () => {
    if (!patient) return "";
    const lastVitals = patient.vitals[patient.vitals.length - 1];
    const glucoseTrend = patient.vitals.length > 1
      ? patient.vitals[patient.vitals.length - 1].glucose > patient.vitals[patient.vitals.length - 2].glucose
        ? "increasing"
        : "stable/decreasing"
      : "insufficient data";

    return `CLINICAL SUMMARY — ${patient.name} (${patient.id})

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

Disclaimer: This is an AI-generated decision support summary. All clinical decisions must be validated by qualified healthcare professionals.`;
  };

  const summary = generateSummary();

  const exportPDF = () => {
    if (!patient) return;
    const lastVitals = patient.vitals[patient.vitals.length - 1];
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 20;

    const addText = (text: string, size: number, bold = false, color: [number, number, number] = [33, 33, 33]) => {
      doc.setFontSize(size);
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setTextColor(...color);
      const lines = doc.splitTextToSize(text, pageWidth - 40);
      for (const line of lines) {
        if (y > 275) { doc.addPage(); y = 20; }
        doc.text(line, 20, y);
        y += size * 0.5 + 2;
      }
    };

    const addLine = () => {
      doc.setDrawColor(200, 200, 200);
      doc.line(20, y, pageWidth - 20, y);
      y += 6;
    };

    // Header
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, pageWidth, 40, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont("helvetica", "bold");
    doc.text("MediCore Clinical Report", 20, 18);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Prepared by: Dr. ${doctorName}`, 20, 28);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 20, 34);
    y = 52;

    // Patient Info
    addText("PATIENT INFORMATION", 14, true, [37, 99, 235]);
    y += 2;
    addText(`Name: ${patient.name}`, 11);
    addText(`ID: ${patient.id}  |  Age: ${patient.age}  |  Gender: ${patient.gender}  |  Blood Type: ${patient.bloodType}`, 10);
    addText(`Primary Condition: ${patient.condition}`, 10);
    addText(`Risk Level: ${patient.riskLevel}`, 10, false, patient.riskLevel === "Critical" || patient.riskLevel === "High" ? [220, 38, 38] : [33, 33, 33]);
    y += 4;
    addLine();

    // Vitals
    addText("LATEST VITALS", 14, true, [37, 99, 235]);
    y += 2;
    addText(`Date: ${lastVitals.date}`, 10);
    addText(`Glucose: ${lastVitals.glucose} mg/dL ${lastVitals.glucose > 126 ? "(ABOVE NORMAL)" : "(Normal)"}`, 10);
    addText(`Blood Pressure: ${lastVitals.systolicBP}/${lastVitals.diastolicBP} mmHg ${lastVitals.systolicBP > 140 ? "(ELEVATED)" : "(Normal)"}`, 10);
    addText(`Cholesterol: ${lastVitals.cholesterol} mg/dL ${lastVitals.cholesterol > 200 ? "(HIGH)" : "(Normal)"}`, 10);
    addText(`Heart Rate: ${lastVitals.heartRate} bpm  |  Weight: ${lastVitals.weight} kg`, 10);
    y += 4;
    addLine();

    // Medications
    addText("CURRENT MEDICATIONS", 14, true, [37, 99, 235]);
    y += 2;
    patient.medications.forEach((m) => addText(`  •  ${m}`, 10));
    y += 4;
    addLine();

    // History
    addText("MEDICAL HISTORY", 14, true, [37, 99, 235]);
    y += 2;
    patient.history.forEach((h) => addText(`  •  ${h}`, 10));
    y += 4;
    addLine();

    // AI Observations
    addText("AI-GENERATED OBSERVATIONS", 14, true, [37, 99, 235]);
    y += 2;
    if (lastVitals.glucose > 140) addText(`•  Patient shows elevated glucose levels (${lastVitals.glucose} mg/dL) indicating potential diabetes risk.`, 10);
    else addText("•  Glucose levels within acceptable range.", 10);
    if (lastVitals.systolicBP > 140) addText(`•  Systolic BP (${lastVitals.systolicBP} mmHg) exceeds threshold. Consider medication review.`, 10);
    else addText("•  Blood pressure within normal limits.", 10);
    if (patient.riskLevel === "High" || patient.riskLevel === "Critical") addText("•  Patient requires close monitoring due to elevated risk profile.", 10);
    else addText("•  Continue routine monitoring schedule.", 10);
    y += 6;

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(130, 130, 130);
    doc.text("Disclaimer: AI-generated decision support summary. All clinical decisions must be validated by qualified healthcare professionals.", 20, y);
    y += 10;
    doc.text(`Generated by MediCore CDSS  |  Dr. ${doctorName}  |  ${new Date().toLocaleString()}`, 20, y);

    doc.save(`clinical_report_${patient.id}.pdf`);
  };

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
              <Button size="sm" variant="outline" onClick={exportPDF}>
                <Download className="h-3 w-3 mr-1" /> Export PDF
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
