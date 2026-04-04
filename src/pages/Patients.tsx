import { AppLayout } from "@/components/AppLayout";
import { patients } from "@/data/mockData";
import { Link } from "react-router-dom";
import { Search, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";

const riskColor = (level: string) => {
  switch (level) {
    case "Low": return "bg-success/10 text-success";
    case "Medium": return "bg-warning/10 text-warning";
    case "High": return "bg-destructive/10 text-destructive";
    case "Critical": return "bg-destructive text-destructive-foreground";
    default: return "";
  }
};

export default function Patients() {
  const [search, setSearch] = useState("");
  const filtered = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase()) ||
      p.condition.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout title="Patients">
      <div className="space-y-6 animate-slide-in">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, ID, or condition..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button size="sm">
            <Plus className="h-4 w-4 mr-1" /> Add Patient
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <Link
              key={p.id}
              to={`/patients/${p.id}`}
              className="card-metric group cursor-pointer"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-heading font-semibold group-hover:text-primary transition-colors">{p.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{p.id} • {p.age}y • {p.gender} • {p.bloodType}</p>
                </div>
                <span className={`badge-status ${riskColor(p.riskLevel)}`}>{p.riskLevel}</span>
              </div>
              <p className="text-xs mt-3">{p.condition}</p>
              <div className="flex items-center gap-2 mt-3">
                <Badge variant="outline" className="text-[10px]">{p.medications.length} medications</Badge>
                <span className="text-[10px] text-muted-foreground">Last: {p.lastVisit}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
