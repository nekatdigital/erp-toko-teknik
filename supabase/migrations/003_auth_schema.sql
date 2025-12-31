-- ERP Toko Alat Teknik - Authentication & User Management Schema
-- Migration: 003_auth_schema

-- ============================================================================
-- USER ROLES ENUM
-- ============================================================================
CREATE TYPE user_role AS ENUM ('kasir', 'admin', 'owner');

-- ============================================================================
-- USER PROFILES TABLE - Extended user information
-- ============================================================================
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  role user_role NOT NULL DEFAULT 'kasir',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_user_profiles_role ON user_profiles(role);
CREATE INDEX idx_user_profiles_active ON user_profiles(is_active);

-- ============================================================================
-- ACTIVITY LOGS TABLE - Audit trail for user actions
-- ============================================================================
CREATE TABLE activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  action VARCHAR(100) NOT NULL, -- LOGIN, LOGOUT, CREATE, UPDATE, DELETE, etc.
  resource_type VARCHAR(100), -- TRANSACTION, PRODUCT, CUSTOMER, USER, etc.
  resource_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_activity_logs_user ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_created ON activity_logs(created_at DESC);
CREATE INDEX idx_activity_logs_resource ON activity_logs(resource_type, resource_id);
CREATE INDEX idx_activity_logs_action ON activity_logs(action);

-- ============================================================================
-- AUTO-CREATE USER PROFILE TRIGGER
-- ============================================================================
CREATE OR REPLACE FUNCTION create_user_profile()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_profiles (id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'kasir')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION create_user_profile();

-- ============================================================================
-- UPDATED_AT TRIGGER FOR USER PROFILES
-- ============================================================================
CREATE TRIGGER update_user_profiles_updated_at 
  BEFORE UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS on user_profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Users can view their own profile
CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile (except role)
CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id AND 
    role = (SELECT role FROM user_profiles WHERE id = auth.uid())
  );

-- Admins and owners can view all profiles
CREATE POLICY "Admins can view all profiles"
  ON user_profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role IN ('admin', 'owner')
    )
  );

-- Allow trigger to insert profiles (bypasses RLS via SECURITY DEFINER)
-- Owners can also create new users manually
CREATE POLICY "Allow profile creation"
  ON user_profiles FOR INSERT
  WITH CHECK (
    -- Allow if no existing profiles (first user)
    (SELECT COUNT(*) FROM user_profiles) = 0
    OR
    -- Or if creator is an owner
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'owner'
    )
  );

-- Only owners can update user roles
CREATE POLICY "Owners can update all profiles"
  ON user_profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role = 'owner'
    )
  );

-- Enable RLS on activity_logs
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

-- Users can view their own activity logs
CREATE POLICY "Users can view own activity"
  ON activity_logs FOR SELECT
  USING (auth.uid() = user_id);

-- Admins and owners can view all activity logs
CREATE POLICY "Admins can view all activity"
  ON activity_logs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_profiles
      WHERE id = auth.uid() AND role IN ('admin', 'owner')
    )
  );

-- All authenticated users can insert activity logs (for audit trail)
CREATE POLICY "Authenticated users can log activity"
  ON activity_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to check if user has specific role
CREATE OR REPLACE FUNCTION has_role(required_role user_role)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid() AND role = required_role AND is_active = TRUE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to check if user has any of the specified roles
CREATE OR REPLACE FUNCTION has_any_role(required_roles user_role[])
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_profiles
    WHERE id = auth.uid() AND role = ANY(required_roles) AND is_active = TRUE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to get current user role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM user_profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;

-- ============================================================================
-- UPDATE EXISTING TABLES TO REFERENCE USER PROFILES
-- ============================================================================

-- Add foreign key constraints to existing created_by columns
ALTER TABLE transactions
  ADD CONSTRAINT fk_transactions_created_by 
  FOREIGN KEY (created_by) REFERENCES user_profiles(id);

ALTER TABLE invoices
  ADD CONSTRAINT fk_invoices_created_by 
  FOREIGN KEY (created_by) REFERENCES user_profiles(id);

ALTER TABLE inventory_movements
  ADD CONSTRAINT fk_inventory_movements_created_by 
  FOREIGN KEY (created_by) REFERENCES user_profiles(id);

-- ============================================================================
-- SAMPLE DATA (Create initial admin user manually via Supabase Dashboard)
-- ============================================================================
-- After running this migration, create a user via Supabase Dashboard:
-- 1. Go to Authentication > Users
-- 2. Create a new user with:
--    - Email: admin@example.com
--    - Password: (your secure password)
--    - User Metadata: {"full_name": "Admin User", "role": "owner"}
-- 3. The trigger will automatically create the user_profile
