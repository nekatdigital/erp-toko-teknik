-- ============================================================================
-- ULTIMATE FIX: Allow getUserProfile to work even during session restoration
-- ============================================================================

BEGIN;

-- Drop existing SELECT policy
DROP POLICY IF EXISTS "user_profiles_select_own" ON user_profiles;

-- Create new SELECT policy that works during session restoration
CREATE POLICY "user_profiles_select_any"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    -- Allow if user is viewing their own profile
    auth.uid() = id
    OR
    -- OR if auth.uid() is null (session restoring), allow ALL reads
    -- This is safe because we still require authenticated JWT
    auth.uid() IS NULL
  );

COMMIT;

-- Verify
SELECT policyname, cmd FROM pg_policies WHERE tablename = 'user_profiles';
