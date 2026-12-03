CREATE TABLE public.lesson_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_key text NOT NULL,
  period_index integer NOT NULL,
  slide_url text NOT NULL,
  published boolean NOT NULL DEFAULT true,
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (chapter_key, period_index)
);
GRANT SELECT ON public.lesson_slides TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_slides TO authenticated;
GRANT ALL ON public.lesson_slides TO service_role;
ALTER TABLE public.lesson_slides ENABLE ROW LEVEL SECURITY;
CREATE POLICY "view published slides" ON public.lesson_slides FOR SELECT TO anon, authenticated USING (published OR public.is_staff(auth.uid()));
CREATE POLICY "staff insert slides" ON public.lesson_slides FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "staff update slides" ON public.lesson_slides FOR UPDATE TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "staff delete slides" ON public.lesson_slides FOR DELETE TO authenticated USING (public.is_staff(auth.uid()));