import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "doctor" | "patient";
}

export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/doctor-login" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    if (role === "patient") return <Navigate to="/patient-portal" replace />;
    if (role === "doctor") return <Navigate to="/" replace />;
    return <Navigate to="/doctor-login" replace />;
  }

  return <>{children}</>;
}
