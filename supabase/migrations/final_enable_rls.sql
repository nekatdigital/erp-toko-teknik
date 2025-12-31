-- ============================================================================
-- FINAL FIX: Re-enable RLS with CORRECT policies (no circular dependencies)
-- ============================================================================

BEGIN;

-- Re-enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- Drop ALL existing policies first
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Allow profile creation" ON user_profiles;
DROP POLICY IF EXISTS "Owners can create users" ON user_profiles;
DROP POLICY IF EXISTS "Owners can update all profiles" ON user_profiles;
DROP POLICY IF EXISTS "enable_read_own_profile" ON user_profiles;
DROP POLICY IF EXISTS "enable_update_own_profile" ON user_profiles;

DROP POLICY IF EXISTS "Users can view own activity" ON activity_logs;
DROP POLICY IF EXISTS "Admins can view all activity" ON activity_logs;
DROP POLICY IF EXISTS "Authenticated users can log activity" ON activity_logs;
DROP POLICY IF EXISTS "enable_read_own_activity" ON activity_logs;
DROP POLICY IF EXISTS "enable_insert_activity" ON activity_logs;

-- ============================================================================
-- SIMPLE policies that won't cause infinite loops
-- ============================================================================

-- user_profiles policies
CREATE POLICY "user_profiles_select_own"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "user_profiles_update_own"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "user_profiles_insert"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (true);  -- Allow inserts (trigger handles this)

-- activity_logs policies  
CREATE POLICY "activity_logs_select_own"
  ON activity_logs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "activity_logs_insert"
  ON activity_logs FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

COMMIT;

-- Verify
SELECT tablename, policyname 
FROM pg_policies 
WHERE tablename IN ('user_profiles', 'activity_logs')
ORDER BY tablename, policyname;
