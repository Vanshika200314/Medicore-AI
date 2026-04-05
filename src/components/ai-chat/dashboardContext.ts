import { appointments, clinicalAlerts, patients, riskPredictions } from "@/data/mockData";

export function buildDashboardContext() {
  return {
    patients: patients.map((patient) => ({
      id: patient.id,
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
      bloodType: patient.bloodType,
      phone: patient.phone,
      email: patient.email,
      condition: patient.condition,
      riskLevel: patient.riskLevel,
      medications: patient.medications,
      history: patient.history,
      lastVisit: patient.lastVisit,
      latestVitals: patient.vitals.length > 0 ? patient.vitals[patient.vitals.length - 1] : null,
      vitalsHistory: patient.vitals,
    })),
    appointments: appointments.map((appointment) => ({
      id: appointment.id,
      patientId: appointment.patientId,
      patientName: appointment.patientName,
      date: appointment.date,
      time: appointment.time,
      type: appointment.type,
      status: appointment.status,
      notes: appointment.notes,
    })),
    alerts: clinicalAlerts.map((alert) => ({
      id: alert.id,
      patientId: alert.patientId,
      patientName: alert.patientName,
      type: alert.type,
      message: alert.message,
      acknowledged: alert.acknowledged,
    })),
    riskPredictions: [...riskPredictions],
  };
}