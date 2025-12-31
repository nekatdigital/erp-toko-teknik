-- ERP Toko Alat Teknik - Database Schema
-- Migration: 001_initial_schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- CATEGORIES TABLE - Hierarchical product categories
-- ============================================================================
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_categories_parent ON categories(parent_id);

-- ============================================================================
-- PRODUCTS TABLE - Product master data
-- ============================================================================
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sku VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(500) NOT NULL,
  description TEXT,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  unit VARCHAR(50) NOT NULL DEFAULT 'pcs', -- pcs, box, meter, kg, etc.
  price DECIMAL(15, 2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Search optimization
  search_vector TSVECTOR
);

-- Full-text search index
CREATE INDEX idx_products_search ON products USING GIN(search_vector);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_active ON products(is_active);

-- Auto-update search vector
CREATE OR REPLACE FUNCTION products_search_trigger() RETURNS trigger AS $$
BEGIN
  NEW.search_vector := 
    setweight(to_tsvector('indonesian', COALESCE(NEW.sku, '')), 'A') ||
    setweight(to_tsvector('indonesian', COALESCE(NEW.name, '')), 'B') ||
    setweight(to_tsvector('indonesian', COALESCE(NEW.description, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER products_search_update 
  BEFORE INSERT OR UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION products_search_trigger();

-- ============================================================================
-- INVENTORY TABLE - Stock tracking (offline and online separate)
-- ============================================================================
CREATE TABLE inventory (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  stock_offline INTEGER NOT NULL DEFAULT 0,
  stock_online INTEGER NOT NULL DEFAULT 0,
  min_stock INTEGER DEFAULT 5, -- Low stock threshold
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_product_inventory UNIQUE(product_id)
);

CREATE INDEX idx_inventory_product ON inventory(product_id);
CREATE INDEX idx_inventory_low_stock ON inventory(stock_offline) WHERE stock_offline <= min_stock;

-- ============================================================================
-- INVENTORY MOVEMENTS TABLE - Audit trail for stock changes
-- ============================================================================
CREATE TABLE inventory_movements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  movement_type VARCHAR(50) NOT NULL, -- SALE, PURCHASE, ADJUSTMENT, TRANSFER
  quantity INTEGER NOT NULL,
  stock_type VARCHAR(20) NOT NULL, -- OFFLINE or ONLINE
  reference_type VARCHAR(50), -- TRANSACTION, DELIVERY_NOTE, MANUAL
  reference_id UUID,
  notes TEXT,
  created_by UUID, -- Reference to auth.users
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_movements_product ON inventory_movements(product_id);
CREATE INDEX idx_movements_created ON inventory_movements(created_at DESC);

-- ============================================================================
-- CUSTOMERS TABLE
-- ============================================================================
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  address TEXT,
  payment_type VARCHAR(20) NOT NULL DEFAULT 'CASH', -- CASH or CREDIT
  credit_limit DECIMAL(15, 2) DEFAULT 0,
  current_debt DECIMAL(15, 2) DEFAULT 0,
  payment_term_days INTEGER DEFAULT 30, -- For credit customers
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_customers_code ON customers(code);
CREATE INDEX idx_customers_payment_type ON customers(payment_type);

-- ============================================================================
-- TRANSACTIONS TABLE - Main sales transactions
-- ============================================================================
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_number VARCHAR(100) UNIQUE NOT NULL,
  transaction_type VARCHAR(20) NOT NULL, -- SALE_CASH or SALE_CREDIT
  customer_id UUID REFERENCES customers(id),
  total_amount DECIMAL(15, 2) NOT NULL,
  payment_status VARCHAR(20) DEFAULT 'UNPAID', -- PAID, UNPAID, PARTIAL
  paid_amount DECIMAL(15, 2) DEFAULT 0,
  transaction_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  notes TEXT,
  created_by UUID, -- Reference to auth.users
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_transactions_number ON transactions(transaction_number);
CREATE INDEX idx_transactions_customer ON transactions(customer_id);
CREATE INDEX idx_transactions_date ON transactions(transaction_date DESC);
CREATE INDEX idx_transactions_type ON transactions(transaction_type);

-- ============================================================================
-- TRANSACTION ITEMS TABLE - Line items
-- ============================================================================
CREATE TABLE transaction_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id),
  product_name VARCHAR(500) NOT NULL, -- Snapshot at time of sale
  sku VARCHAR(100) NOT NULL, -- Snapshot at time of sale
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(15, 2) NOT NULL,
  subtotal DECIMAL(15, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_transaction_items_transaction ON transaction_items(transaction_id);
CREATE INDEX idx_transaction_items_product ON transaction_items(product_id);

-- ============================================================================
-- DELIVERY NOTES TABLE - Surat Jalan for credit sales
-- ============================================================================
CREATE TABLE delivery_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  delivery_note_number VARCHAR(100) UNIQUE NOT NULL,
  transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES customers(id),
  delivery_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  invoiced BOOLEAN DEFAULT FALSE, -- True when converted to invoice
  invoice_id UUID, -- Reference to invoices table
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_transaction_delivery UNIQUE(transaction_id)
);

CREATE INDEX idx_delivery_notes_customer ON delivery_notes(customer_id);
CREATE INDEX idx_delivery_notes_invoiced ON delivery_notes(invoiced);
CREATE INDEX idx_delivery_notes_date ON delivery_notes(delivery_date DESC);

-- ============================================================================
-- INVOICES TABLE - Final invoices for credit customers (monthly billing)
-- ============================================================================
CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_number VARCHAR(100) UNIQUE NOT NULL,
  customer_id UUID NOT NULL REFERENCES customers(id),
  invoice_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  due_date TIMESTAMP WITH TIME ZONE,
  total_amount DECIMAL(15, 2) NOT NULL,
  paid_amount DECIMAL(15, 2) DEFAULT 0,
  payment_status VARCHAR(20) DEFAULT 'UNPAID', -- PAID, UNPAID, PARTIAL
  notes TEXT,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_invoices_customer ON invoices(customer_id);
CREATE INDEX idx_invoices_number ON invoices(invoice_number);
CREATE INDEX idx_invoices_date ON invoices(invoice_date DESC);
CREATE INDEX idx_invoices_status ON invoices(payment_status);

-- ============================================================================
-- INVOICE ITEMS TABLE - Links delivery notes to invoices
-- ============================================================================
CREATE TABLE invoice_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  delivery_note_id UUID NOT NULL REFERENCES delivery_notes(id),
  amount DECIMAL(15, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_invoice_items_invoice ON invoice_items(invoice_id);
CREATE INDEX idx_invoice_items_delivery ON invoice_items(delivery_note_id);

-- ============================================================================
-- UPDATED_AT TRIGGER FUNCTION
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Apply updated_at trigger to all tables
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_updated_at BEFORE UPDATE ON inventory
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- SAMPLE DATA (Optional for testing)
-- ============================================================================

-- Sample categories
INSERT INTO categories (name, description) VALUES
  ('Alat Listrik', 'Peralatan dan komponen listrik'),
  ('Alat Plambing', 'Pipa, fitting, dan alat plambing'),
  ('Alat Mekanik', 'Perkakas dan alat mekanik'),
  ('Cat & Bahan Finishing', 'Cat, thinner, dan bahan finishing');

-- Sample customer
INSERT INTO customers (code, name, phone, payment_type, credit_limit) VALUES
  ('CASH001', 'Pelanggan Umum', '-', 'CASH', 0),
  ('CREDIT001', 'PT Konstruksi Jaya', '081234567890', 'CREDIT', 50000000);

-- Note: Add sample products and inventory in your application
