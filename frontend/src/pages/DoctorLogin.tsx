import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Heart, Stethoscope } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function DoctorLogin() {
  const [isSignup, setIsSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [specialty, setSpecialty] = useState("General Medicine");
  const [license, setLicense] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const handleLogout = () => {
  localStorage.removeItem("auth");
  localStorage.removeItem("user");
  navigate("/doctor-login");
};

  const handleSubmit = (e: React.FormEvent) => {
  e.preventDefault();
  setLoading(true);

  try {
    const storedUser = JSON.parse(localStorage.getItem("doctor") || "null");

    // 🔹 SIGNUP FLOW
    if (isSignup) {
      if (!fullName || !email || !password) {
        throw new Error("Please fill all required fields");
      }

      const newUser = {
        fullName,
        email,
        password,
        specialty,
        license,
        role: "doctor",
      };

      localStorage.setItem("doctor", JSON.stringify(newUser));

      toast({
        title: "Account created!",
        description: "You can now login",
      });

      setIsSignup(false);
      setLoading(false);
      return;
    }

    // 🔹 LOGIN FLOW
    if (!storedUser) {
      throw new Error("No account found. Please register first.");
    }

    if (email === storedUser.email && password === storedUser.password) {
      localStorage.setItem("auth", "true");
      localStorage.setItem("user", JSON.stringify(storedUser));

      toast({
        title: "Login successful!",
        description: `Welcome Dr. ${storedUser.fullName}`,
      });

      window.location.href = "/dashboard"; // ✅ FIXED (no reload)
    } else {
      throw new Error("Invalid email or password");
    }

  } catch (err: any) {
    toast({
      title: "Error",
      description: err.message,
      variant: "destructive",
    });
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <div className="h-12 w-12 rounded-xl bg-primary flex items-center justify-center">
              <Heart className="h-6 w-6 text-primary-foreground" />
            </div>
          </div>
          <h1 className="text-2xl font-heading font-bold">MediCore</h1>
          <p className="text-muted-foreground text-sm">Clinical Decision Support System</p>
        </div>

        <Card>
          <CardHeader className="text-center">
            <div className="flex justify-center mb-2">
              <Stethoscope className="h-8 w-8 text-primary" />
            </div>
            <CardTitle>{isSignup ? "Doctor Registration" : "Doctor Login"}</CardTitle>
            <CardDescription>{isSignup ? "Create your doctor account" : "Sign in to your dashboard"}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {isSignup && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input id="fullName" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Dr. John Doe" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="specialty">Specialty</Label>
                    <Input id="specialty" value={specialty} onChange={e => setSpecialty(e.target.value)} placeholder="General Medicine" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="license">License Number</Label>
                    <Input id="license" value={license} onChange={e => setLicense(e.target.value)} placeholder="MCI-XXXXX" />
                  </div>
                </>
              )}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="doctor@hospital.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Please wait..." : isSignup ? "Create Account" : "Sign In"}
              </Button>
            </form>
            <div className="mt-4 text-center text-sm">
              <button onClick={() => setIsSignup(!isSignup)} className="text-primary hover:underline">
                {isSignup ? "Already have an account? Sign in" : "Don't have an account? Register"}
              </button>
            </div>
            <div className="mt-2 text-center">
              <Link to="/patient-login" className="text-sm text-muted-foreground hover:text-primary">
                Are you a patient? Login here →
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
