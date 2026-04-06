import { AppLayout } from "@/components/AppLayout";
import { appointments } from "@/data/mockData";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalendarDays, Clock } from "lucide-react";
import { Link } from "react-router-dom";

const statusStyle = (status: string) => {
  switch (status) {
    case "Scheduled": return "bg-primary/10 text-primary border-primary/20";
    case "Completed": return "bg-success/10 text-success border-success/20";
    case "Missed": return "bg-destructive/10 text-destructive border-destructive/20";
    case "Cancelled": return "bg-muted text-muted-foreground";
    default: return "";
  }
};

export default function Appointments() {
  const today = appointments.filter((a) => a.date === "2026-04-04");
  const upcoming = appointments.filter((a) => a.date > "2026-04-04" && a.status === "Scheduled");
  const past = appointments.filter((a) => a.date < "2026-04-04" || a.status === "Completed" || a.status === "Missed");

  const renderList = (list: typeof appointments) =>
    list.length === 0 ? (
      <p className="text-sm text-muted-foreground py-8 text-center">No appointments</p>
    ) : (
      <div className="space-y-3">
        {list.map((apt) => (
          <div key={apt.id} className="card-metric flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 flex-shrink-0">
              <Clock className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <Link to={`/patients/${apt.patientId}`} className="font-medium text-sm hover:text-primary transition-colors">
                  {apt.patientName}
                </Link>
                <Badge variant="outline" className={`text-[10px] ${statusStyle(apt.status)}`}>
                  {apt.status}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {apt.type} • {apt.date} at {apt.time}
              </p>
              {apt.notes && <p className="text-xs text-muted-foreground mt-1 italic">"{apt.notes}"</p>}
            </div>
          </div>
        ))}
      </div>
    );

  return (
    <AppLayout title="Appointments">
      <div className="space-y-6 animate-slide-in">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card-metric">
            <p className="text-xs text-muted-foreground">Today</p>
            <p className="text-2xl font-bold font-heading mt-1">{today.length}</p>
          </div>
          <div className="card-metric">
            <p className="text-xs text-muted-foreground">Upcoming</p>
            <p className="text-2xl font-bold font-heading mt-1">{upcoming.length}</p>
          </div>
          <div className="card-metric">
            <p className="text-xs text-muted-foreground">Missed This Week</p>
            <p className="text-2xl font-bold font-heading mt-1 text-destructive">
              {appointments.filter((a) => a.status === "Missed").length}
            </p>
          </div>
        </div>

        <Tabs defaultValue="today">
          <TabsList>
            <TabsTrigger value="today"><CalendarDays className="h-3 w-3 mr-1" /> Today ({today.length})</TabsTrigger>
            <TabsTrigger value="upcoming">Upcoming ({upcoming.length})</TabsTrigger>
            <TabsTrigger value="past">Past ({past.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="today" className="mt-4">{renderList(today)}</TabsContent>
          <TabsContent value="upcoming" className="mt-4">{renderList(upcoming)}</TabsContent>
          <TabsContent value="past" className="mt-4">{renderList(past)}</TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
