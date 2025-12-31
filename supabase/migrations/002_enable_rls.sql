-- Enable Row Level Security (RLS) on all tables
-- This migration fixes the security warnings from Supabase

-- Enable RLS on all tables
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaction_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;

-- ============================================
-- RLS Policies
-- ============================================
-- For internal ERP system, we allow authenticated users to access all data
-- In production, you may want more granular policies based on user roles

-- Categories policies
CREATE POLICY "Allow all for authenticated users" ON categories
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Products policies
CREATE POLICY "Allow all for authenticated users" ON products
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Inventory policies
CREATE POLICY "Allow all for authenticated users" ON inventory
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Inventory movements policies
CREATE POLICY "Allow all for authenticated users" ON inventory_movements
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Customers policies
CREATE POLICY "Allow all for authenticated users" ON customers
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Transactions policies
CREATE POLICY "Allow all for authenticated users" ON transactions
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Transaction items policies
CREATE POLICY "Allow all for authenticated users" ON transaction_items
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Delivery notes policies
CREATE POLICY "Allow all for authenticated users" ON delivery_notes
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Invoices policies
CREATE POLICY "Allow all for authenticated users" ON invoices
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Invoice items policies
CREATE POLICY "Allow all for authenticated users" ON invoice_items
    FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- ============================================
-- Anonymous/Public Access (for development)
-- ============================================
-- IMPORTANT: For development/MVP, we allow public access
-- In production, remove these policies and implement proper authentication

-- Allow public read access for development
CREATE POLICY "Allow public read access for dev" ON categories
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "Allow public read access for dev" ON products
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "Allow public read access for dev" ON inventory
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "Allow public read access for dev" ON inventory_movements
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "Allow public read access for dev" ON customers
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "Allow public read access for dev" ON transactions
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "Allow public read access for dev" ON transaction_items
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "Allow public read access for dev" ON delivery_notes
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "Allow public read access for dev" ON invoices
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "Allow public read access for dev" ON invoice_items
    FOR SELECT
    TO anon
    USING (true);

-- Allow public write access for development (INSERT, UPDATE, DELETE)
-- WARNING: This is ONLY for development/MVP. Remove in production!
CREATE POLICY "Allow public write access for dev" ON categories
    FOR ALL
    TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow public write access for dev" ON products
    FOR ALL
    TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow public write access for dev" ON inventory
    FOR ALL
    TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow public write access for dev" ON inventory_movements
    FOR ALL
    TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow public write access for dev" ON customers
    FOR ALL
    TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow public write access for dev" ON transactions
    FOR ALL
    TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow public write access for dev" ON transaction_items
    FOR ALL
    TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow public write access for dev" ON delivery_notes
    FOR ALL
    TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow public write access for dev" ON invoices
    FOR ALL
    TO anon
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow public write access for dev" ON invoice_items
    FOR ALL
    TO anon
    USING (true)
    WITH CHECK (true);

-- ============================================
-- Notes
-- ============================================
-- This migration enables RLS on all tables and creates basic policies:
-- 1. Authenticated users: Full access (FOR ALL)
-- 2. Anonymous users (dev): Full access (FOR ALL) - REMOVE IN PRODUCTION!
--
-- For production deployment:
-- 1. Remove all "anon" policies
-- 2. Implement Supabase Auth (Phase 8)
-- 3. Create role-based policies (Kasir, Admin, Owner)
-- 4. Use auth.uid() for user-specific data access
