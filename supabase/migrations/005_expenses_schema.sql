-- ERP Toko Alat Teknik - Operational Expenses Schema
-- Migration: 005_expenses_schema
-- Purpose: Track operational expenses (listrik, makan, transportasi, dll)

-- ============================================================================
-- EXPENSE CATEGORIES TABLE
-- ============================================================================
CREATE TABLE expense_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default categories
INSERT INTO expense_categories (name, description) VALUES
  ('Listrik', 'Biaya listrik bulanan'),
  ('Air/PDAM', 'Biaya air bulanan'),
  ('Makan/Minum', 'Biaya konsumsi karyawan'),
  ('Transportasi', 'Biaya bensin, parkir, ongkir'),
  ('Supplies', 'Peralatan kantor kecil (ATK, plastik, dll)'),
  ('Maintenance', 'Perawatan toko dan peralatan'),
  ('Gaji', 'Gaji dan upah karyawan'),
  ('Sewa', 'Biaya sewa tempat'),
  ('Telepon/Internet', 'Biaya telepon dan internet'),
  ('Lain-lain', 'Biaya operasional lainnya');

-- ============================================================================
-- EXPENSES TABLE
-- ============================================================================
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  expense_number VARCHAR(50) UNIQUE NOT NULL,
  category_id UUID REFERENCES expense_categories(id),
  amount DECIMAL(15, 2) NOT NULL,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT,
  payment_method VARCHAR(20) DEFAULT 'CASH', -- CASH or TRANSFER
  reference_number VARCHAR(100), -- Nomor kuitansi/bukti
  created_by UUID REFERENCES user_profiles(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_expenses_date ON expenses(expense_date DESC);
CREATE INDEX idx_expenses_category ON expenses(category_id);
CREATE INDEX idx_expenses_payment ON expenses(payment_method);
CREATE INDEX idx_expenses_created_by ON expenses(created_by);

-- ============================================================================
-- TRIGGERS
-- ============================================================================
CREATE TRIGGER update_expenses_updated_at 
  BEFORE UPDATE ON expenses
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- CONSIGNMENT PAYABLES TABLE (For tracking debt to suppliers on consignment sales)
-- ============================================================================
CREATE TABLE consignment_payables (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  supplier_id UUID NOT NULL REFERENCES suppliers(id),
  product_id UUID NOT NULL REFERENCES products(id),
  transaction_item_id UUID NOT NULL REFERENCES transaction_items(id),
  quantity_sold INTEGER NOT NULL,
  cost_price DECIMAL(15, 2) NOT NULL,
  total_amount DECIMAL(15, 2) NOT NULL,
  payment_status VARCHAR(20) DEFAULT 'UNPAID', -- PAID, UNPAID, PARTIAL
  paid_amount DECIMAL(15, 2) DEFAULT 0,
  paid_at TIMESTAMP WITH TIME ZONE,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_consignment_payables_supplier ON consignment_payables(supplier_id);
CREATE INDEX idx_consignment_payables_product ON consignment_payables(product_id);
CREATE INDEX idx_consignment_payables_status ON consignment_payables(payment_status);
CREATE INDEX idx_consignment_payables_created ON consignment_payables(created_at DESC);

CREATE TRIGGER update_consignment_payables_updated_at 
  BEFORE UPDATE ON consignment_payables
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- VIEWS FOR REPORTING
-- ============================================================================

-- Daily Cash Flow View (Sales - Expenses)
CREATE OR REPLACE VIEW v_daily_cash_flow AS
SELECT 
  date_trunc('day', t.transaction_date) AS date,
  COALESCE(SUM(CASE WHEN t.payment_status = 'PAID' THEN t.total_amount ELSE 0 END), 0) AS total_sales,
  COALESCE(e.total_expenses, 0) AS total_expenses,
  COALESCE(SUM(CASE WHEN t.payment_status = 'PAID' THEN t.total_amount ELSE 0 END), 0) - COALESCE(e.total_expenses, 0) AS net_cash_flow
FROM transactions t
LEFT JOIN (
  SELECT 
    expense_date::timestamp with time zone AS expense_date,
    SUM(amount) AS total_expenses
  FROM expenses
  GROUP BY expense_date
) e ON date_trunc('day', t.transaction_date) = date_trunc('day', e.expense_date)
WHERE t.transaction_type = 'SALE_CASH'
GROUP BY date_trunc('day', t.transaction_date), e.total_expenses
ORDER BY date DESC;

-- Monthly Expense Summary View
CREATE OR REPLACE VIEW v_monthly_expense_summary AS
SELECT 
  date_trunc('month', expense_date) AS month,
  ec.name AS category_name,
  SUM(e.amount) AS total_amount,
  COUNT(*) AS transaction_count
FROM expenses e
LEFT JOIN expense_categories ec ON e.category_id = ec.id
GROUP BY date_trunc('month', expense_date), ec.name
ORDER BY month DESC, total_amount DESC;

-- ============================================================================
-- RLS POLICIES (Optional - enable if RLS is active)
-- ============================================================================
-- ALTER TABLE expense_categories ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE consignment_payables ENABLE ROW LEVEL SECURITY;

-- CREATE POLICY "All authenticated users can view expense_categories"
--   ON expense_categories FOR SELECT
--   USING (auth.role() = 'authenticated');

-- CREATE POLICY "All authenticated users can view expenses"
--   ON expenses FOR SELECT
--   USING (auth.role() = 'authenticated');

-- CREATE POLICY "Admins and owners can manage expenses"
--   ON expenses FOR ALL
--   USING (
--     EXISTS (
--       SELECT 1 FROM user_profiles
--       WHERE id = auth.uid() AND role IN ('admin', 'owner')
--     )
--   );
