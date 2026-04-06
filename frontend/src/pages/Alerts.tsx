import { AppLayout } from "@/components/AppLayout";
import { clinicalAlerts } from "@/data/mockData";
import { AlertTriangle, Bell, CheckCircle, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Link } from "react-router-dom";

const alertIcon = (type: string) => {
  switch (type) {
    case "critical": return <AlertTriangle className="h-5 w-5 text-destructive" />;
    case "warning": return <Bell className="h-5 w-5 text-warning" />;
    default: return <Info className="h-5 w-5 text-info" />;
  }
};

const alertBorder = (type: string) => {
  switch (type) {
    case "critical": return "border-l-4 border-l-destructive";
    case "warning": return "border-l-4 border-l-warning";
    default: return "border-l-4 border-l-info";
  }
};

export default function Alerts() {
  const [alerts, setAlerts] = useState(clinicalAlerts);

  const acknowledge = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)));
  };

  const unacknowledged = alerts.filter((a) => !a.acknowledged);
  const acknowledged = alerts.filter((a) => a.acknowledged);

  return (
    <AppLayout title="Clinical Alerts">
      <div className="space-y-6 animate-slide-in">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card-metric">
            <p className="text-xs text-muted-foreground">Active Alerts</p>
            <p className="text-2xl font-bold font-heading mt-1 text-destructive">{unacknowledged.length}</p>
          </div>
          <div className="card-metric">
            <p className="text-xs text-muted-foreground">Critical</p>
            <p className="text-2xl font-bold font-heading mt-1">{alerts.filter((a) => a.type === "critical").length}</p>
          </div>
          <div className="card-metric">
            <p className="text-xs text-muted-foreground">Acknowledged</p>
            <p className="text-2xl font-bold font-heading mt-1 text-success">{acknowledged.length}</p>
          </div>
        </div>

        {unacknowledged.length > 0 && (
          <div>
            <h3 className="font-heading font-semibold text-sm mb-3">Active Alerts</h3>
            <div className="space-y-3">
              {unacknowledged.map((alert) => (
                <div key={alert.id} className={`card-elevated p-4 ${alertBorder(alert.type)}`}>
                  <div className="flex items-start gap-3">
                    {alertIcon(alert.type)}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Link to={`/patients/${alert.patientId}`} className="text-sm font-semibold hover:text-primary">
                          {alert.patientName}
                        </Link>
                        <Badge variant="outline" className="text-[10px] capitalize">{alert.type}</Badge>
                      </div>
                      <p className="text-sm mt-1">{alert.message}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {new Date(alert.timestamp).toLocaleString()}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => acknowledge(alert.id)}>
                      <CheckCircle className="h-3 w-3 mr-1" /> Acknowledge
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {acknowledged.length > 0 && (
          <div>
            <h3 className="font-heading font-semibold text-sm mb-3 text-muted-foreground">Acknowledged</h3>
            <div className="space-y-2 opacity-60">
              {acknowledged.map((alert) => (
                <div key={alert.id} className="card-elevated p-3 flex items-center gap-3">
                  {alertIcon(alert.type)}
                  <div className="flex-1">
                    <p className="text-sm">
                      <span className="font-medium">{alert.patientName}</span> — {alert.message}
                    </p>
                  </div>
                  <CheckCircle className="h-4 w-4 text-success" />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
