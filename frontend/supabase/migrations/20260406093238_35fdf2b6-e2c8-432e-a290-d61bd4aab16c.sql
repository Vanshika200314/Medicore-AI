CREATE TABLE public.medicine_reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  medication_name text NOT NULL,
  dosage text,
  reminder_time time NOT NULL,
  days_of_week text[] DEFAULT ARRAY['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
  active boolean DEFAULT true,
  phone text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.medicine_reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view own reminders"
  ON public.medicine_reminders FOR SELECT
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

CREATE POLICY "Patients can insert own reminders"
  ON public.medicine_reminders FOR INSERT
  WITH CHECK (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

CREATE POLICY "Patients can update own reminders"
  ON public.medicine_reminders FOR UPDATE
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

CREATE POLICY "Patients can delete own reminders"
  ON public.medicine_reminders FOR DELETE
  USING (patient_id IN (SELECT id FROM patients WHERE user_id = auth.uid()));

CREATE POLICY "Doctors can view patient reminders"
  ON public.medicine_reminders FOR SELECT
  USING (patient_id IN (
    SELECT p.id FROM patients p
    WHERE p.doctor_id IN (SELECT d.id FROM doctors d WHERE d.user_id = auth.uid())
  ));