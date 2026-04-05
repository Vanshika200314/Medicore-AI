import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import Patients from "./pages/Patients";
import PatientDetail from "./pages/PatientDetail";
import Appointments from "./pages/Appointments";
import Alerts from "./pages/Alerts";
import Analytics from "./pages/Analytics";
import Reports from "./pages/Reports";
import ModelEvaluation from "./pages/ModelEvaluation";
import DoctorLogin from "./pages/DoctorLogin";
import PatientLogin from "./pages/PatientLogin";
import PatientPortal from "./pages/PatientPortal";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Auth routes */}
            <Route path="/doctor-login" element={<DoctorLogin />} />
            <Route path="/patient-login" element={<PatientLogin />} />

            {/* Doctor routes */}
            <Route path="/" element={<ProtectedRoute requiredRole="doctor"><Dashboard /></ProtectedRoute>} />
            <Route path="/patients" element={<ProtectedRoute requiredRole="doctor"><Patients /></ProtectedRoute>} />
            <Route path="/patients/:id" element={<ProtectedRoute requiredRole="doctor"><PatientDetail /></ProtectedRoute>} />
            <Route path="/appointments" element={<ProtectedRoute requiredRole="doctor"><Appointments /></ProtectedRoute>} />
            <Route path="/alerts" element={<ProtectedRoute requiredRole="doctor"><Alerts /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute requiredRole="doctor"><Analytics /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute requiredRole="doctor"><Reports /></ProtectedRoute>} />
            <Route path="/model-evaluation" element={<ProtectedRoute requiredRole="doctor"><ModelEvaluation /></ProtectedRoute>} />

            {/* Patient routes */}
            <Route path="/patient-portal" element={<ProtectedRoute requiredRole="patient"><PatientPortal /></ProtectedRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
