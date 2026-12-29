-- Fix admin_roles RLS policy - remove circular dependency
-- Users should be able to read their own admin role

DROP POLICY IF EXISTS "Admins can read admin roles" ON public.admin_roles;
DROP POLICY IF EXISTS "Users can read own admin role" ON public.admin_roles;

-- Allow users to read their own admin role (no circular dependency)
CREATE POLICY "Users can read own admin role"
  ON public.admin_roles
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Keep super admin policy for managing others
DROP POLICY IF EXISTS "Super admins can manage admin roles" ON public.admin_roles;

CREATE POLICY "Super admins can manage admin roles"
  ON public.admin_roles
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid() OR role = 'super_admin');
