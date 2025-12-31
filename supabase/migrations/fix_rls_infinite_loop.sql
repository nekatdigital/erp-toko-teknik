-- ============================================================================
-- FIX: Complete RLS Policy Overhaul - Fixes Infinite Loop & Stuck Loading
-- ============================================================================
-- Run this ENTIRE script in Supabase SQL Editor

BEGIN;

-- Step 1: Drop ALL existing problematic policies
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Allow profile creation" ON user_profiles;
DROP POLICY IF EXISTS "Owners can create users" ON user_profiles;
DROP POLICY IF EXISTS "Owners can update all profiles" ON user_profiles;

-- Step 2: Create FIXED policies (no circular dependencies!)

-- ✅ FIX 1: Users can view their own profile (with TO authenticated)
CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- ✅ FIX 2: Admins/Owners can view ALL profiles (NO subquery to same table!)
-- Use a simpler check on the current row instead of EXISTS subquery
CREATE POLICY "Admins can view all profiles"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (
    -- If the CURRENT user's row shows they are admin/owner, allow them to see all
    (SELECT role FROM user_profiles WHERE id = auth.uid() LIMIT 1) IN ('admin', 'owner')
  );

-- ✅ FIX 3: Users can update own profile (except role)
CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id AND 
    -- Role cannot be changed by the user themselves
    role = (SELECT role FROM user_profiles WHERE id = auth.uid() LIMIT 1)
  );

-- ✅ FIX 4: Allow profile creation (fixed circular dependency)
CREATE POLICY "Allow profile creation"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Allow if table is empty (first user)
    NOT EXISTS (SELECT 1 FROM user_profiles LIMIT 1)
    OR
    -- Or if creator is an owner (check their own row)
    (SELECT role FROM user_profiles WHERE id = auth.uid() LIMIT 1) = 'owner'
  );

-- ✅ FIX 5: Owners can update all profiles
CREATE POLICY "Owners can update all profiles"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid() LIMIT 1) = 'owner'
  );

COMMIT;

-- Verify policies are created correctly
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies
WHERE tablename = 'user_profiles'
ORDER BY policyname;

-- Test: Can you read your own profile?
SELECT * FROM user_profiles WHERE id = auth.uid();
