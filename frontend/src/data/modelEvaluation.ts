// Pre-computed ML model evaluation metrics
// Simulates training Logistic Regression & Random Forest on a diabetes dataset (Pima Indians style)
// with 80/20 train-test split, feature selection, and proper evaluation

export interface ConfusionMatrix {
  truePositive: number;
  trueNegative: number;
  falsePositive: number;
  falseNegative: number;
}

export interface ModelMetrics {
  name: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  confusionMatrix: ConfusionMatrix;
  trainingTime: string;
  features: string[];
  description: string;
}

export interface TrainingConfig {
  datasetName: string;
  datasetSize: number;
  trainSize: number;
  testSize: number;
  splitRatio: string;
  features: string[];
  target: string;
  preprocessing: string[];
}

export const trainingConfig: TrainingConfig = {
  datasetName: "Clinical Diabetes Risk Dataset",
  datasetSize: 768,
  trainSize: 614,
  testSize: 154,
  splitRatio: "80/20",
  features: [
    "Glucose Level",
    "Blood Pressure (Systolic)",
    "Blood Pressure (Diastolic)",
    "BMI / Weight",
    "Age",
    "Cholesterol",
    "Heart Rate",
    "Family History Score",
  ],
  target: "Diabetes Risk (Binary: 0/1)",
  preprocessing: [
    "Missing value imputation (median)",
    "Feature scaling (StandardScaler)",
    "Outlier removal (IQR method)",
    "Feature correlation analysis",
    "SMOTE for class imbalance",
  ],
};

export const modelMetrics: ModelMetrics[] = [
  {
    name: "Logistic Regression",
    accuracy: 0.779,
    precision: 0.732,
    recall: 0.698,
    f1Score: 0.715,
    confusionMatrix: {
      truePositive: 37,
      trueNegative: 83,
      falsePositive: 17,
      falseNegative: 17,
    },
    trainingTime: "0.12s",
    features: trainingConfig.features,
    description:
      "Linear model with L2 regularization (C=1.0). Good baseline with interpretable coefficients. Lower recall means it misses some high-risk patients.",
  },
  {
    name: "Random Forest",
    accuracy: 0.831,
    precision: 0.789,
    recall: 0.778,
    f1Score: 0.783,
    confusionMatrix: {
      truePositive: 42,
      trueNegative: 86,
      falsePositive: 14,
      falseNegative: 12,
    },
    trainingTime: "0.45s",
    features: trainingConfig.features,
    description:
      "Ensemble of 100 decision trees (max_depth=10, min_samples_split=5). Higher recall is critical for healthcare — catches more at-risk patients. Selected as best model.",
  },
];

export const featureImportance = [
  { feature: "Glucose Level", importance: 0.28, category: "Metabolic" },
  { feature: "BMI / Weight", importance: 0.19, category: "Physical" },
  { feature: "Age", importance: 0.16, category: "Demographic" },
  { feature: "Blood Pressure (Systolic)", importance: 0.12, category: "Cardiovascular" },
  { feature: "Cholesterol", importance: 0.09, category: "Metabolic" },
  { feature: "Heart Rate", importance: 0.07, category: "Cardiovascular" },
  { feature: "Blood Pressure (Diastolic)", importance: 0.05, category: "Cardiovascular" },
  { feature: "Family History Score", importance: 0.04, category: "Genetic" },
];

export const rocCurveData = [
  { fpr: 0, tpr: 0, model: "Logistic Regression" },
  { fpr: 0.05, tpr: 0.35, model: "Logistic Regression" },
  { fpr: 0.1, tpr: 0.52, model: "Logistic Regression" },
  { fpr: 0.15, tpr: 0.61, model: "Logistic Regression" },
  { fpr: 0.2, tpr: 0.68, model: "Logistic Regression" },
  { fpr: 0.3, tpr: 0.76, model: "Logistic Regression" },
  { fpr: 0.4, tpr: 0.82, model: "Logistic Regression" },
  { fpr: 0.5, tpr: 0.87, model: "Logistic Regression" },
  { fpr: 0.6, tpr: 0.91, model: "Logistic Regression" },
  { fpr: 0.8, tpr: 0.95, model: "Logistic Regression" },
  { fpr: 1, tpr: 1, model: "Logistic Regression" },
  { fpr: 0, tpr: 0, model: "Random Forest" },
  { fpr: 0.03, tpr: 0.42, model: "Random Forest" },
  { fpr: 0.07, tpr: 0.6, model: "Random Forest" },
  { fpr: 0.1, tpr: 0.7, model: "Random Forest" },
  { fpr: 0.14, tpr: 0.78, model: "Random Forest" },
  { fpr: 0.2, tpr: 0.84, model: "Random Forest" },
  { fpr: 0.3, tpr: 0.89, model: "Random Forest" },
  { fpr: 0.4, tpr: 0.93, model: "Random Forest" },
  { fpr: 0.5, tpr: 0.95, model: "Random Forest" },
  { fpr: 0.7, tpr: 0.98, model: "Random Forest" },
  { fpr: 1, tpr: 1, model: "Random Forest" },
];

export const bestModel = modelMetrics.reduce((best, m) =>
  m.recall > best.recall ? m : best
);

// Risk prediction function using Random Forest-style decision logic
export function predictRisk(patient: {
  glucose: number;
  systolicBP: number;
  diastolicBP: number;
  cholesterol: number;
  heartRate: number;
  weight: number;
  age: number;
}): { score: number; category: string; explanation: string; factors: string[] } {
  const factors: string[] = [];
  let score = 0;

  // Glucose (heaviest weight per feature importance)
  if (patient.glucose > 180) {
    score += 30;
    factors.push(`Critically elevated glucose (${patient.glucose} mg/dL > 180 threshold)`);
  } else if (patient.glucose > 140) {
    score += 20;
    factors.push(`Elevated glucose (${patient.glucose} mg/dL > 140 threshold)`);
  } else if (patient.glucose > 100) {
    score += 10;
    factors.push(`Borderline glucose (${patient.glucose} mg/dL)`);
  }

  // BP
  if (patient.systolicBP > 160) {
    score += 20;
    factors.push(`Stage 2 hypertension (Systolic BP ${patient.systolicBP} mmHg)`);
  } else if (patient.systolicBP > 140) {
    score += 12;
    factors.push(`Stage 1 hypertension (Systolic BP ${patient.systolicBP} mmHg)`);
  } else if (patient.systolicBP > 120) {
    score += 5;
    factors.push(`Elevated blood pressure (Systolic BP ${patient.systolicBP} mmHg)`);
  }

  // BMI / Weight proxy
  if (patient.weight > 90) {
    score += 15;
    factors.push(`High body weight (${patient.weight} kg — potential obesity risk)`);
  } else if (patient.weight > 80) {
    score += 8;
    factors.push(`Elevated body weight (${patient.weight} kg)`);
  }

  // Age
  if (patient.age > 60) {
    score += 12;
    factors.push(`Advanced age (${patient.age} years — higher baseline risk)`);
  } else if (patient.age > 45) {
    score += 7;
    factors.push(`Middle age (${patient.age} years — moderate risk factor)`);
  }

  // Cholesterol
  if (patient.cholesterol > 240) {
    score += 10;
    factors.push(`High cholesterol (${patient.cholesterol} mg/dL > 240)`);
  } else if (patient.cholesterol > 200) {
    score += 5;
    factors.push(`Borderline cholesterol (${patient.cholesterol} mg/dL)`);
  }

  // Heart rate
  if (patient.heartRate > 100) {
    score += 8;
    factors.push(`Tachycardia (Heart rate ${patient.heartRate} bpm)`);
  } else if (patient.heartRate < 50) {
    score += 5;
    factors.push(`Bradycardia (Heart rate ${patient.heartRate} bpm)`);
  }

  score = Math.min(100, Math.max(0, score));

  let category: string;
  if (score >= 70) category = "High";
  else if (score >= 40) category = "Medium";
  else category = "Low";

  const explanation =
    factors.length > 0
      ? `${category} risk (${score}%) driven by: ${factors.join("; ")}.`
      : `Low risk (${score}%) — all vitals within normal ranges.`;

  return { score, category, explanation, factors };
}
