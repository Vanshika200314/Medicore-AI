import { AppLayout } from "@/components/AppLayout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, Legend, Cell, PieChart, Pie,
} from "recharts";
import {
  modelMetrics, trainingConfig, featureImportance, rocCurveData, bestModel,
  predictRisk,
} from "@/data/modelEvaluation";
import { patients } from "@/data/mockData";
import { CheckCircle, Brain, Target, TrendingUp, AlertTriangle, Database, FlaskConical } from "lucide-react";
import { useMemo } from "react";

const METRIC_COLORS = {
  accuracy: "hsl(199,89%,38%)",
  precision: "hsl(168,71%,39%)",
  recall: "hsl(38,92%,50%)",
  f1Score: "hsl(280,60%,50%)",
};

function ConfusionMatrixViz({ matrix, name }: { matrix: typeof modelMetrics[0]["confusionMatrix"]; name: string }) {
  const total = matrix.truePositive + matrix.trueNegative + matrix.falsePositive + matrix.falseNegative;
  const cells = [
    { label: "True Neg", value: matrix.trueNegative, pct: ((matrix.trueNegative / total) * 100).toFixed(1), color: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400", row: "Actual Neg", col: "Pred Neg" },
    { label: "False Pos", value: matrix.falsePositive, pct: ((matrix.falsePositive / total) * 100).toFixed(1), color: "bg-red-500/20 text-red-700 dark:text-red-400", row: "Actual Neg", col: "Pred Pos" },
    { label: "False Neg", value: matrix.falseNegative, pct: ((matrix.falseNegative / total) * 100).toFixed(1), color: "bg-orange-500/20 text-orange-700 dark:text-orange-400", row: "Actual Pos", col: "Pred Neg" },
    { label: "True Pos", value: matrix.truePositive, pct: ((matrix.truePositive / total) * 100).toFixed(1), color: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400", row: "Actual Pos", col: "Pred Pos" },
  ];

  return (
    <div>
      <h4 className="text-xs font-semibold mb-2 text-center">{name}</h4>
      <div className="grid grid-cols-3 gap-1 text-center text-xs">
        <div />
        <div className="font-medium text-muted-foreground py-1">Pred Neg</div>
        <div className="font-medium text-muted-foreground py-1">Pred Pos</div>
        <div className="font-medium text-muted-foreground py-1 text-right pr-2">Actual Neg</div>
        <div className={`rounded-md p-3 ${cells[0].color}`}>
          <div className="font-bold text-lg">{cells[0].value}</div>
          <div className="text-[10px] opacity-70">{cells[0].pct}%</div>
        </div>
        <div className={`rounded-md p-3 ${cells[1].color}`}>
          <div className="font-bold text-lg">{cells[1].value}</div>
          <div className="text-[10px] opacity-70">{cells[1].pct}%</div>
        </div>
        <div className="font-medium text-muted-foreground py-1 text-right pr-2">Actual Pos</div>
        <div className={`rounded-md p-3 ${cells[2].color}`}>
          <div className="font-bold text-lg">{cells[2].value}</div>
          <div className="text-[10px] opacity-70">{cells[2].pct}%</div>
        </div>
        <div className={`rounded-md p-3 ${cells[3].color}`}>
          <div className="font-bold text-lg">{cells[3].value}</div>
          <div className="text-[10px] opacity-70">{cells[3].pct}%</div>
        </div>
      </div>
    </div>
  );
}

export default function ModelEvaluation() {
  const metricsComparison = [
    { metric: "Accuracy", "Logistic Regression": modelMetrics[0].accuracy, "Random Forest": modelMetrics[1].accuracy },
    { metric: "Precision", "Logistic Regression": modelMetrics[0].precision, "Random Forest": modelMetrics[1].precision },
    { metric: "Recall", "Logistic Regression": modelMetrics[0].recall, "Random Forest": modelMetrics[1].recall },
    { metric: "F1-Score", "Logistic Regression": modelMetrics[0].f1Score, "Random Forest": modelMetrics[1].f1Score },
  ];

  const patientPredictions = useMemo(() =>
    patients.map((p) => {
      const latestVitals = p.vitals[p.vitals.length - 1];
      if (!latestVitals) return null;
      const result = predictRisk({
        glucose: latestVitals.glucose,
        systolicBP: latestVitals.systolicBP,
        diastolicBP: latestVitals.diastolicBP,
        cholesterol: latestVitals.cholesterol,
        heartRate: latestVitals.heartRate,
        weight: latestVitals.weight,
        age: p.age,
      });
      return { ...p, prediction: result };
    }).filter(Boolean),
  []);

  return (
    <AppLayout title="AI Model Evaluation">
      <div className="space-y-6 animate-slide-in">
        {/* Header Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/10"><Database className="h-4 w-4 text-primary" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Dataset</p>
              <p className="text-sm font-semibold">{trainingConfig.datasetName}</p>
              <p className="text-xs text-muted-foreground">{trainingConfig.datasetSize} samples</p>
            </div>
          </Card>
          <Card className="p-4 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/10"><FlaskConical className="h-4 w-4 text-primary" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Split</p>
              <p className="text-sm font-semibold">{trainingConfig.splitRatio}</p>
              <p className="text-xs text-muted-foreground">Train: {trainingConfig.trainSize} | Test: {trainingConfig.testSize}</p>
            </div>
          </Card>
          <Card className="p-4 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/10"><CheckCircle className="h-4 w-4 text-emerald-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Best Model</p>
              <p className="text-sm font-semibold">{bestModel.name}</p>
              <p className="text-xs text-muted-foreground">Recall: {(bestModel.recall * 100).toFixed(1)}%</p>
            </div>
          </Card>
          <Card className="p-4 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/10"><Target className="h-4 w-4 text-primary" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Features</p>
              <p className="text-sm font-semibold">{trainingConfig.features.length} Selected</p>
              <p className="text-xs text-muted-foreground">{trainingConfig.target}</p>
            </div>
          </Card>
        </div>

        <Tabs defaultValue="comparison" className="space-y-4">
          <TabsList>
            <TabsTrigger value="comparison">Model Comparison</TabsTrigger>
            <TabsTrigger value="confusion">Confusion Matrices</TabsTrigger>
            <TabsTrigger value="features">Feature Importance</TabsTrigger>
            <TabsTrigger value="roc">ROC Curve</TabsTrigger>
            <TabsTrigger value="predictions">Live Predictions</TabsTrigger>
            <TabsTrigger value="pipeline">Training Pipeline</TabsTrigger>
          </TabsList>

          {/* Metrics Comparison */}
          <TabsContent value="comparison">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-5">
                <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-primary" /> Metrics Comparison
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={metricsComparison} barGap={8}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                    <Tooltip formatter={(v: number) => `${(v * 100).toFixed(1)}%`} contentStyle={{ borderRadius: "0.5rem", fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="Logistic Regression" fill="hsl(199,89%,38%)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Random Forest" fill="hsl(168,71%,39%)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>

              <div className="space-y-4">
                {modelMetrics.map((m) => (
                  <Card key={m.name} className={`p-4 ${m.name === bestModel.name ? "ring-2 ring-emerald-500/50" : ""}`}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Brain className="h-4 w-4 text-primary" />
                        <h4 className="font-semibold text-sm">{m.name}</h4>
                      </div>
                      {m.name === bestModel.name && <Badge variant="default" className="bg-emerald-600 text-xs">Best Model</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground mb-3">{m.description}</p>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      {[
                        { label: "Accuracy", value: m.accuracy },
                        { label: "Precision", value: m.precision },
                        { label: "Recall", value: m.recall },
                        { label: "F1-Score", value: m.f1Score },
                      ].map((metric) => (
                        <div key={metric.label} className="bg-muted rounded-md p-2">
                          <div className="text-xs text-muted-foreground">{metric.label}</div>
                          <div className="font-bold text-sm">{(metric.value * 100).toFixed(1)}%</div>
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-2">Training time: {m.trainingTime}</p>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>

          {/* Confusion Matrices */}
          <TabsContent value="confusion">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {modelMetrics.map((m) => (
                <Card key={m.name} className="p-5">
                  <ConfusionMatrixViz matrix={m.confusionMatrix} name={m.name} />
                  <div className="mt-3 text-xs text-muted-foreground space-y-1">
                    <p>Total samples: {trainingConfig.testSize}</p>
                    <p>Sensitivity (Recall): {(m.recall * 100).toFixed(1)}% — {m.name === bestModel.name ? "✅ Higher recall catches more at-risk patients" : "⚠️ Lower recall may miss some at-risk patients"}</p>
                    <p>Specificity: {((m.confusionMatrix.trueNegative / (m.confusionMatrix.trueNegative + m.confusionMatrix.falsePositive)) * 100).toFixed(1)}%</p>
                  </div>
                </Card>
              ))}
            </div>
            <Card className="p-4 mt-4 bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800">
              <div className="flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-amber-800 dark:text-amber-400">Why Recall Matters in Healthcare</p>
                  <p className="text-amber-700 dark:text-amber-500 mt-1">
                    In clinical risk prediction, a false negative (missing a high-risk patient) is far more dangerous than a false positive.
                    Random Forest achieves {(bestModel.recall * 100).toFixed(1)}% recall vs {(modelMetrics[0].recall * 100).toFixed(1)}% for Logistic Regression,
                    meaning it catches {bestModel.confusionMatrix.truePositive - modelMetrics[0].confusionMatrix.truePositive} more at-risk patients.
                  </p>
                </div>
              </div>
            </Card>
          </TabsContent>

          {/* Feature Importance */}
          <TabsContent value="features">
            <Card className="p-5">
              <h3 className="font-semibold text-sm mb-4">Random Forest Feature Importance</h3>
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={featureImportance} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" domain={[0, 0.35]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                  <YAxis dataKey="feature" type="category" tick={{ fontSize: 10 }} width={160} />
                  <Tooltip formatter={(v: number) => `${(v * 100).toFixed(1)}%`} contentStyle={{ borderRadius: "0.5rem", fontSize: 12 }} />
                  <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
                    {featureImportance.map((entry, i) => (
                      <Cell key={i} fill={
                        entry.category === "Metabolic" ? "hsl(199,89%,38%)" :
                        entry.category === "Physical" ? "hsl(168,71%,39%)" :
                        entry.category === "Cardiovascular" ? "hsl(38,92%,50%)" :
                        entry.category === "Demographic" ? "hsl(280,60%,50%)" :
                        "hsl(0,72%,51%)"
                      } />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="flex gap-4 mt-3 text-xs text-muted-foreground justify-center flex-wrap">
                {["Metabolic", "Physical", "Cardiovascular", "Demographic", "Genetic"].map((cat) => (
                  <div key={cat} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{
                      backgroundColor: cat === "Metabolic" ? "hsl(199,89%,38%)" :
                        cat === "Physical" ? "hsl(168,71%,39%)" :
                        cat === "Cardiovascular" ? "hsl(38,92%,50%)" :
                        cat === "Demographic" ? "hsl(280,60%,50%)" : "hsl(0,72%,51%)"
                    }} />
                    {cat}
                  </div>
                ))}
              </div>
            </Card>
          </TabsContent>

          {/* ROC Curve */}
          <TabsContent value="roc">
            <Card className="p-5">
              <h3 className="font-semibold text-sm mb-4">ROC Curve — Model Comparison</h3>
              <ResponsiveContainer width="100%" height={350}>
                <LineChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="fpr" type="number" domain={[0, 1]} tick={{ fontSize: 11 }} label={{ value: "False Positive Rate", position: "insideBottom", offset: -5, fontSize: 11 }} />
                  <YAxis domain={[0, 1]} tick={{ fontSize: 11 }} label={{ value: "True Positive Rate", angle: -90, position: "insideLeft", fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: "0.5rem", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line data={rocCurveData.filter((d) => d.model === "Logistic Regression")} dataKey="tpr" stroke="hsl(199,89%,38%)" strokeWidth={2} dot={false} name="Logistic Regression (AUC=0.82)" />
                  <Line data={rocCurveData.filter((d) => d.model === "Random Forest")} dataKey="tpr" stroke="hsl(168,71%,39%)" strokeWidth={2} dot={false} name="Random Forest (AUC=0.88)" />
                  <Line data={[{ fpr: 0, tpr: 0 }, { fpr: 1, tpr: 1 }]} dataKey="tpr" stroke="hsl(var(--muted-foreground))" strokeWidth={1} strokeDasharray="5 5" dot={false} name="Random (AUC=0.50)" />
                </LineChart>
              </ResponsiveContainer>
            </Card>
          </TabsContent>

          {/* Live Predictions */}
          <TabsContent value="predictions">
            <Card className="p-5">
              <h3 className="font-semibold text-sm mb-1">Live Patient Risk Predictions</h3>
              <p className="text-xs text-muted-foreground mb-4">Using Random Forest model on current patient vitals</p>
              <div className="space-y-3">
                {patientPredictions.map((p: any) => (
                  <div key={p.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <span className="font-semibold text-sm">{p.name}</span>
                        <span className="text-xs text-muted-foreground ml-2">({p.id})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="text-right">
                          <span className="text-lg font-bold">{p.prediction.score}%</span>
                        </div>
                        <Badge variant={p.prediction.category === "High" ? "destructive" : p.prediction.category === "Medium" ? "secondary" : "default"}>
                          {p.prediction.category} Risk
                        </Badge>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden mb-2">
                      <div className="h-full rounded-full transition-all" style={{
                        width: `${p.prediction.score}%`,
                        backgroundColor: p.prediction.score >= 70 ? "hsl(0,72%,51%)" : p.prediction.score >= 40 ? "hsl(38,92%,50%)" : "hsl(152,60%,40%)",
                      }} />
                    </div>
                    <p className="text-xs text-muted-foreground">{p.prediction.explanation}</p>
                    {p.prediction.factors.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {p.prediction.factors.map((f: string, i: number) => (
                          <Badge key={i} variant="outline" className="text-[10px]">{f.split("(")[0].trim()}</Badge>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-3 mt-3 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
              <p className="text-xs text-blue-700 dark:text-blue-400">
                ⚠️ <strong>Disclaimer:</strong> These predictions are AI-assisted insights based on clinical data patterns and are NOT medical diagnoses. Always apply clinical judgment.
              </p>
            </Card>
          </TabsContent>

          {/* Training Pipeline */}
          <TabsContent value="pipeline">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="p-5">
                <h3 className="font-semibold text-sm mb-3">Data Preprocessing Pipeline</h3>
                <div className="space-y-2">
                  {trainingConfig.preprocessing.map((step, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs">
                      <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-[10px]">{i + 1}</div>
                      {step}
                    </div>
                  ))}
                </div>
              </Card>
              <Card className="p-5">
                <h3 className="font-semibold text-sm mb-3">Selected Features ({trainingConfig.features.length})</h3>
                <div className="flex flex-wrap gap-1.5">
                  {trainingConfig.features.map((f) => (
                    <Badge key={f} variant="outline" className="text-xs">{f}</Badge>
                  ))}
                </div>
                <div className="mt-4 pt-3 border-t">
                  <p className="text-xs text-muted-foreground"><strong>Target:</strong> {trainingConfig.target}</p>
                  <p className="text-xs text-muted-foreground mt-1"><strong>Dataset:</strong> {trainingConfig.datasetName} ({trainingConfig.datasetSize} samples)</p>
                  <p className="text-xs text-muted-foreground mt-1"><strong>Validation:</strong> 5-fold stratified cross-validation</p>
                </div>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
