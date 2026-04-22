import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { Bell, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { clinicalAlerts } from "@/data/mockData";
import { AIChatAssistant } from "@/components/AIChatAssistant";

interface AppLayoutProps {
  children: React.ReactNode;
  title?: string;
}

export function AppLayout({ children, title }: AppLayoutProps) {
  const unacknowledgedCount = clinicalAlerts.filter((a) => !a.acknowledged).length;

  // ✅ Replace Supabase auth with localStorage
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const handleLogout = () => {
    localStorage.removeItem("auth");
    localStorage.removeItem("user");
    window.location.href = "/doctor-login";
  };

  // ✅ Generate initials safely
  const initials =
    user?.name
      ?.split(" ")
      .map((n: string) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "DR";

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center justify-between border-b bg-card px-4">
            
            {/* Left */}
            <div className="flex items-center gap-3">
              <SidebarTrigger />
              {title && (
                <h2 className="font-heading text-lg font-semibold">{title}</h2>
              )}
            </div>

            {/* Right */}
            <div className="flex items-center gap-3">
              
              {/* Alerts */}
              <div className="relative">
                <Bell className="h-5 w-5 text-muted-foreground" />
                {unacknowledgedCount > 0 && (
                  <Badge className="absolute -top-2 -right-2 h-4 w-4 p-0 flex items-center justify-center text-[10px] bg-destructive">
                    {unacknowledgedCount}
                  </Badge>
                )}
              </div>

              {/* Avatar */}
<div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
  <span className="text-xs font-bold text-primary-foreground">
    {(user?.fullName || "D")
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)}
  </span>
</div>

{/* Name */}
<span className="text-sm hidden md:inline">
  {user?.fullName || "Doctor"}
</span>
<span className="text-xs text-muted-foreground">
  {user?.specialty}
</span>

              {/* Logout */}
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 overflow-auto p-6">
            {children}
          </main>
        </div>
      </div>

      {/* AI Assistant */}
      <AIChatAssistant />
    </SidebarProvider>
  );
}