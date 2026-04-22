import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect, useState } from "react";

// Pages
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

const App = () => {
  const [isAuth, setIsAuth] = useState(false);

  // ✅ Proper auth check
  useEffect(() => {
    const checkAuth = () => {
      setIsAuth(localStorage.getItem("auth") === "true");
    };

    checkAuth();
    window.addEventListener("storage", checkAuth);

    return () => {
      window.removeEventListener("storage", checkAuth);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>

            {/* ✅ DEFAULT ROUTE → ALWAYS LOGIN */}
            <Route path="/" element={<Navigate to="/doctor-login" />} />

            {/* ✅ AUTH ROUTES */}
            <Route
              path="/doctor-login"
              element={!isAuth ? <DoctorLogin /> : <Navigate to="/dashboard" />}
            />
            <Route
              path="/patient-login"
              element={!isAuth ? <PatientLogin /> : <Navigate to="/dashboard" />}
            />

            {/* ✅ PROTECTED ROUTES */}
            <Route
              path="/dashboard"
              element={isAuth ? <Dashboard /> : <Navigate to="/doctor-login" />}
            />

            <Route
              path="/patients"
              element={isAuth ? <Patients /> : <Navigate to="/doctor-login" />}
            />
            <Route
              path="/patients/:id"
              element={isAuth ? <PatientDetail /> : <Navigate to="/doctor-login" />}
            />
            <Route
              path="/appointments"
              element={isAuth ? <Appointments /> : <Navigate to="/doctor-login" />}
            />
            <Route
              path="/alerts"
              element={isAuth ? <Alerts /> : <Navigate to="/doctor-login" />}
            />
            <Route
              path="/analytics"
              element={isAuth ? <Analytics /> : <Navigate to="/doctor-login" />}
            />
            <Route
              path="/reports"
              element={isAuth ? <Reports /> : <Navigate to="/doctor-login" />}
            />
            <Route
              path="/model-evaluation"
              element={isAuth ? <ModelEvaluation /> : <Navigate to="/doctor-login" />}
            />

            {/* Patient Portal */}
            <Route
              path="/patient-portal"
              element={isAuth ? <PatientPortal /> : <Navigate to="/patient-login" />}
            />

            {/* Fallback */}
            <Route path="*" element={<NotFound />} />

          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;