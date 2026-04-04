import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

type UserRole = "doctor" | "patient" | null;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: UserRole;
  profile: { full_name: string; avatar_url: string | null } | null;
  doctorId: string | null;
  patientId: string | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string, role: "doctor" | "patient", extra?: Record<string, string>) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<UserRole>(null);
  const [profile, setProfile] = useState<{ full_name: string; avatar_url: string | null } | null>(null);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [patientId, setPatientId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchUserData = async (userId: string) => {
    // Fetch role
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .limit(1);
    
    const userRole = roles?.[0]?.role as UserRole ?? null;
    setRole(userRole);

    // Fetch profile
    const { data: prof } = await supabase
      .from("profiles")
      .select("full_name, avatar_url")
      .eq("user_id", userId)
      .single();
    setProfile(prof);

    if (userRole === "doctor") {
      const { data: doc } = await supabase
        .from("doctors")
        .select("id")
        .eq("user_id", userId)
        .single();
      setDoctorId(doc?.id ?? null);
    } else if (userRole === "patient") {
      const { data: pat } = await supabase
        .from("patients")
        .select("id")
        .eq("user_id", userId)
        .single();
      setPatientId(pat?.id ?? null);
    }
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          setTimeout(() => fetchUserData(session.user.id), 0);
        } else {
          setRole(null);
          setProfile(null);
          setDoctorId(null);
          setPatientId(null);
        }
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchUserData(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, fullName: string, selectedRole: "doctor" | "patient", extra?: Record<string, string>) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) return { error };

    const userId = data.user?.id;
    if (!userId) return { error: new Error("Signup failed") };

    // Insert role
    await supabase.from("user_roles").insert({ user_id: userId, role: selectedRole });

    if (selectedRole === "doctor") {
      await supabase.from("doctors").insert({
        user_id: userId,
        specialty: extra?.specialty || "General Medicine",
        license_number: extra?.license || "",
        phone: extra?.phone || "",
      });
    } else {
      // Create patient record
      const code = "P-" + Math.floor(1000 + Math.random() * 9000);
      await supabase.from("patients").insert({
        user_id: userId,
        patient_code: code,
        full_name: fullName,
        phone: extra?.phone || "",
        email,
      });
    }

    return { error: null };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setRole(null);
    setProfile(null);
    setDoctorId(null);
    setPatientId(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, role, profile, doctorId, patientId, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
