-- ERP Toko Alat Teknik - Suppliers & Multi-Supplier Inventory Schema
-- Migration: 004_suppliers_schema
-- Purpose: Enable multi-supplier tracking with ownership type (OWNED/CONSIGNMENT)

-- ============================================================================
-- SUPPLIERS TABLE - Master data for suppliers/vendors
-- ============================================================================
CREATE TABLE suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  address TEXT,
  contact_person VARCHAR(255),
  email VARCHAR(255),
  payment_type VARCHAR(20) DEFAULT 'CASH', -- CASH or CREDIT
  payment_term_days INTEGER DEFAULT 0, -- For credit suppliers
  bank_name VARCHAR(100),
  bank_account VARCHAR(50),
  bank_account_name VARCHAR(255),
  notes TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_suppliers_code ON suppliers(code);
CREATE INDEX idx_suppliers_name ON suppliers(name);
CREATE INDEX idx_suppliers_active ON suppliers(is_active);

-- ============================================================================
-- PRODUCT SUPPLIERS TABLE - Many-to-many product to supplier mapping
-- Allows same product to be sourced from multiple suppliers
-- ============================================================================
CREATE TABLE product_suppliers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES suppliers(id) ON DELETE CASCADE,
  cost_price DECIMAL(15, 2) NOT NULL, -- Harga beli dari supplier ini
  ownership_type VARCHAR(20) NOT NULL DEFAULT 'OWNED', -- OWNED or CONSIGNMENT
  is_primary BOOLEAN DEFAULT FALSE, -- Primary supplier for this product
  min_order_qty INTEGER DEFAULT 1, -- Minimum order quantity
  lead_time_days INTEGER DEFAULT 0, -- Estimated delivery time
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_product_supplier UNIQUE(product_id, supplier_id),
  CONSTRAINT valid_ownership_type CHECK (ownership_type IN ('OWNED', 'CONSIGNMENT'))
);

CREATE INDEX idx_product_suppliers_product ON product_suppliers(product_id);
CREATE INDEX idx_product_suppliers_supplier ON product_suppliers(supplier_id);
CREATE INDEX idx_product_suppliers_ownership ON product_suppliers(ownership_type);

-- ============================================================================
-- EXTEND INVENTORY TABLE - Add ownership-based stock tracking
-- ============================================================================
ALTER TABLE inventory 
  ADD COLUMN IF NOT EXISTS stock_offline_owned INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stock_offline_consignment INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stock_online_owned INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS stock_online_consignment INTEGER NOT NULL DEFAULT 0;

-- Migrate existing stock to OWNED (backward compatible)
UPDATE inventory SET 
  stock_offline_owned = stock_offline,
  stock_online_owned = stock_online
WHERE stock_offline_owned = 0 AND stock_online_owned = 0;

-- ============================================================================
-- EXTEND INVENTORY MOVEMENTS - Add supplier and ownership tracking
-- ============================================================================
ALTER TABLE inventory_movements
  ADD COLUMN IF NOT EXISTS supplier_id UUID REFERENCES suppliers(id),
  ADD COLUMN IF NOT EXISTS ownership_type VARCHAR(20) DEFAULT 'OWNED',
  ADD COLUMN IF NOT EXISTS cost_price DECIMAL(15, 2) DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_movements_supplier ON inventory_movements(supplier_id);
CREATE INDEX IF NOT EXISTS idx_movements_ownership ON inventory_movements(ownership_type);

-- ============================================================================
-- EXTEND TRANSACTION ITEMS - Add HPP (COGS) tracking
-- ============================================================================
ALTER TABLE transaction_items
  ADD COLUMN IF NOT EXISTS cost_price DECIMAL(15, 2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ownership_type VARCHAR(20) DEFAULT 'OWNED',
  ADD COLUMN IF NOT EXISTS supplier_id UUID REFERENCES suppliers(id);

CREATE INDEX IF NOT EXISTS idx_transaction_items_supplier ON transaction_items(supplier_id);
CREATE INDEX IF NOT EXISTS idx_transaction_items_ownership ON transaction_items(ownership_type);

-- ============================================================================
-- TRIGGERS FOR updated_at
-- ============================================================================
CREATE TRIGGER update_suppliers_updated_at 
  BEFORE UPDATE ON suppliers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_product_suppliers_updated_at 
  BEFORE UPDATE ON product_suppliers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SAMPLE DATA - Default supplier
-- ============================================================================
INSERT INTO suppliers (code, name, payment_type) VALUES
  ('SUP-UMUM', 'Supplier Umum', 'CASH')
ON CONFLICT (code) DO NOTHING;

-- ============================================================================
-- RLS POLICIES FOR SUPPLIERS (Enable if RLS is active)
-- ============================================================================
-- Note: Run these only if RLS is enabled on your database

-- ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE product_suppliers ENABLE ROW LEVEL SECURITY;

-- CREATE POLICY "All authenticated users can view suppliers"
--   ON suppliers FOR SELECT
--   USING (auth.role() = 'authenticated');

-- CREATE POLICY "Admins and owners can manage suppliers"
--   ON suppliers FOR ALL
--   USING (
--     EXISTS (
--       SELECT 1 FROM user_profiles
--       WHERE id = auth.uid() AND role IN ('admin', 'owner')
--     )
--   );

-- CREATE POLICY "All authenticated users can view product_suppliers"
--   ON product_suppliers FOR SELECT
--   USING (auth.role() = 'authenticated');

-- CREATE POLICY "Admins and owners can manage product_suppliers"
--   ON product_suppliers FOR ALL
--   USING (
--     EXISTS (
--       SELECT 1 FROM user_profiles
--       WHERE id = auth.uid() AND role IN ('admin', 'owner')
--     )
--   );
