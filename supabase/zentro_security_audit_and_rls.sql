-- ============================================================================
-- ZENTRO Electronics — Phase 4 Database Audit & RLS Hardening Reference Script
-- Supabase Project: hziblpxisywwujgtthqi
--
-- IMPORTANT:
-- 1. Do NOT run the hardening section blindly before inspecting Part 1 output.
-- 2. Existing tables are NOT deleted or recreated.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PART 1: READ-ONLY AUDIT QUERIES (Run these first in Supabase SQL Editor)
-- ----------------------------------------------------------------------------

-- 1A. Check RLS status on all public tables
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- 1B. Inspect existing RLS policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, cmd, policyname;

-- 1C. Inspect user_roles assignments
-- Note: During testing, ragulkumar5112006@gmail.com (f62d26a2-030b-4550-ada2-bb56261f8153)
-- was observed with role = 'admin'. Verify which users should actually be admin.
SELECT user_id, role, created_at
FROM public.user_roles
ORDER BY created_at;

-- 1D. Inspect foreign key ON DELETE rules (e.g., order_items -> products)
SELECT
  tc.table_name,
  kcu.column_name,
  ccu.table_name AS foreign_table,
  rc.delete_rule
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name
JOIN information_schema.referential_constraints rc
  ON rc.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
ORDER BY tc.table_name;

-- 1E. Inspect place_demo_order RPC and helper functions
SELECT
  p.proname AS function_name,
  p.prosecdef AS security_definer,
  pg_get_functiondef(p.oid) AS definition
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('place_demo_order', 'is_admin');


-- ----------------------------------------------------------------------------
-- PART 2: KEEP ONLY ragulkumar5112006@gmail.com AS ADMIN
-- Removes admin role from hrk205042@gmail.com (800eb089-008f-490c-a2ff-fc9e0646d9fe)
-- so ragulkumar5112006@gmail.com (f62d26a2-030b-4550-ada2-bb56261f8153) is the
-- sole admin, and hrk205042@gmail.com + all other accounts act as customers.
-- ----------------------------------------------------------------------------
-- DELETE FROM public.user_roles
-- WHERE user_id <> 'f62d26a2-030b-4550-ada2-bb56261f8153';


-- ----------------------------------------------------------------------------
-- PART 3: RECOMMENDED RLS HARDENING REFERENCE (Review Part 1 before applying)
-- ----------------------------------------------------------------------------
-- Ensure helper function for admin checks (avoids recursive RLS on user_roles):
-- CREATE OR REPLACE FUNCTION public.is_admin()
-- RETURNS boolean
-- LANGUAGE sql
-- SECURITY DEFINER
-- SET search_path = public
-- AS $$
--   SELECT EXISTS (
--     SELECT 1 FROM public.user_roles
--     WHERE user_id = auth.uid() AND role = 'admin'
--   );
-- $$;
--
-- Restrict user_roles so users only see their own role (prevents enumerating admins):
-- DROP POLICY IF EXISTS "Users can view own role" ON public.user_roles;
-- CREATE POLICY "Users can view own role"
--   ON public.user_roles FOR SELECT
--   TO authenticated
--   USING (auth.uid() = user_id);
--
-- Allow public read on reviews so logged-out visitors see product ratings/reviews,
-- while restricting INSERT/UPDATE/DELETE to the review owner (and delivered purchase):
-- DROP POLICY IF EXISTS "Public can read reviews" ON public.reviews;
-- CREATE POLICY "Public can read reviews"
--   ON public.reviews FOR SELECT
--   TO anon, authenticated
--   USING (true);
