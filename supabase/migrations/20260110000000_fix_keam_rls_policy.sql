-- Fix KEAM RLS policy to allow anon and authenticated users

DROP POLICY IF EXISTS "Anyone can read KEAM rank data" ON public.keam_rank_data;

CREATE POLICY "Anyone can read KEAM rank data"
  ON public.keam_rank_data
  FOR SELECT
  TO anon, authenticated
  USING (true);
