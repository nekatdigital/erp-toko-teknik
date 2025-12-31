-- CLEANUP SCRIPT - Run this first to remove partially applied migration
-- Then run the full 003_auth_schema.sql

-- Drop policies first (if they exist)
DROP POLICY IF EXISTS "Users can view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Allow profile creation" ON user_profiles;
DROP POLICY IF EXISTS "Owners can create users" ON user_profiles;
DROP POLICY IF EXISTS "Owners can update all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can view own activity" ON activity_logs;
DROP POLICY IF EXISTS "Admins can view all activity" ON activity_logs;
DROP POLICY IF EXISTS "Authenticated users can log activity" ON activity_logs;

-- Drop triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;

-- Drop functions
DROP FUNCTION IF EXISTS create_user_profile();
DROP FUNCTION IF EXISTS has_role(user_role);
DROP FUNCTION IF EXISTS has_any_role(user_role[]);
DROP FUNCTION IF EXISTS get_user_role();

-- Drop foreign key constraints if they exist
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS fk_transactions_created_by;
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS fk_invoices_created_by;
ALTER TABLE inventory_movements DROP CONSTRAINT IF EXISTS fk_inventory_movements_created_by;

-- Drop tables (CASCADE will remove dependent objects)
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS user_profiles CASCADE;

-- Drop enum type
DROP TYPE IF EXISTS user_role CASCADE;

-- Now the database is clean - you can run 003_auth_schema.sql
