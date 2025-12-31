-- ============================================================================
-- EMERGENCY FIX: Completely Disable RLS Temporarily for Testing
-- ============================================================================
-- This will allow us to confirm RLS is the problem

-- Step 1: Disable RLS completely
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs DISABLE ROW LEVEL SECURITY;

-- Step 2: Verify it's disabled
SELECT 
    tablename, 
    rowsecurity 
FROM pg_tables 
WHERE tablename IN ('user_profiles', 'activity_logs');

-- Expected result: rowsecurity should be FALSE for both tables

-- ============================================================================
-- After testing and confirming login works, run the PROPER FIX below:
-- ============================================================================

/*
-- Re-enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- Drop all policies
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Allow profile creation" ON user_profiles;
DROP POLICY IF EXISTS "Owners can update all profiles" ON user_profiles;

-- Create SIMPLE policies without circular dependencies
CREATE POLICY "enable_read_own_profile" ON user_profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "enable_update_own_profile" ON user_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id);

-- For activity_logs
DROP POLICY IF EXISTS "Users can view own activity" ON activity_logs;
DROP POLICY IF EXISTS "Admins can view all activity" ON activity_logs;
DROP POLICY IF EXISTS "Authenticated users can log activity" ON activity_logs;

CREATE POLICY "enable_read_own_activity" ON activity_logs
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "enable_insert_activity" ON activity_logs
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
*/
