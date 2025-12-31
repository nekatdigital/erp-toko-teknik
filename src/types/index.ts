// Type definitions for ERP Toko Teknik

export interface Category {
    id: string;
    name: string;
    description?: string;
    parent_id?: string;
    created_at: string;
    updated_at: string;
}

export interface Product {
    id: string;
    sku: string;
    name: string;
    description?: string;
    category_id?: string;
    unit: string;
    price: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;

    // Joined data
    category?: Category;
    inventory?: Inventory;
    suppliers?: ProductSupplier[];
}

// ============================================================================
// SUPPLIER TYPES
// ============================================================================

export type OwnershipType = 'OWNED' | 'CONSIGNMENT';

export interface Supplier {
    id: string;
    code: string;
    name: string;
    phone?: string;
    address?: string;
    contact_person?: string;
    email?: string;
    payment_type: 'CASH' | 'CREDIT';
    payment_term_days: number;
    bank_name?: string;
    bank_account?: string;
    bank_account_name?: string;
    notes?: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface ProductSupplier {
    id: string;
    product_id: string;
    supplier_id: string;
    cost_price: number;
    ownership_type: OwnershipType;
    is_primary: boolean;
    min_order_qty: number;
    lead_time_days: number;
    notes?: string;
    created_at: string;
    updated_at: string;

    // Joined data
    supplier?: Supplier;
    product?: Product;
}

export interface Inventory {
    id: string;
    product_id: string;
    stock_offline: number;
    stock_online: number;
    // Ownership-based stock tracking
    stock_offline_owned: number;
    stock_offline_consignment: number;
    stock_online_owned: number;
    stock_online_consignment: number;
    min_stock: number;
    created_at: string;
    updated_at: string;
}

export interface InventoryMovement {
    id: string;
    product_id: string;
    movement_type: 'SALE' | 'PURCHASE' | 'ADJUSTMENT' | 'TRANSFER';
    quantity: number;
    stock_type: 'OFFLINE' | 'ONLINE';
    ownership_type?: OwnershipType;
    supplier_id?: string;
    cost_price?: number;
    reference_type?: string;
    reference_id?: string;
    notes?: string;
    created_by?: string;
    created_at: string;

    // Joined data
    supplier?: Supplier;
    product?: Product;
}

export interface Customer {
    id: string;
    code: string;
    name: string;
    phone?: string;
    address?: string;
    payment_type: 'CASH' | 'CREDIT';
    credit_limit: number;
    current_debt: number;
    payment_term_days: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface Transaction {
    id: string;
    transaction_number: string;
    transaction_type: 'SALE_CASH' | 'SALE_CREDIT';
    customer_id?: string;
    total_amount: number;
    total_cost?: number; // Total HPP for this transaction
    payment_status: 'PAID' | 'UNPAID' | 'PARTIAL';
    paid_amount: number;
    transaction_date: string;
    notes?: string;
    created_by?: string;
    created_at: string;
    updated_at: string;

    // Joined data
    customer?: Customer;
    items?: TransactionItem[];
    delivery_note?: DeliveryNote;
}

export interface TransactionItem {
    id: string;
    transaction_id: string;
    product_id: string;
    product_name: string;
    sku: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
    // HPP (COGS) tracking
    cost_price: number;
    ownership_type: OwnershipType;
    supplier_id?: string;
    created_at: string;

    // Joined data
    supplier?: Supplier;
    product?: Product;
}

export interface DeliveryNote {
    id: string;
    delivery_note_number: string;
    transaction_id: string;
    customer_id: string;
    delivery_date: string;
    invoiced: boolean;
    invoice_id?: string;
    notes?: string;
    created_at: string;

    // Joined data
    customer?: Customer;
    transaction?: Transaction;
}

export interface Invoice {
    id: string;
    invoice_number: string;
    customer_id: string;
    invoice_date: string;
    due_date?: string;
    total_amount: number;
    paid_amount: number;
    payment_status: 'PAID' | 'UNPAID' | 'PARTIAL';
    notes?: string;
    created_by?: string;
    created_at: string;
    updated_at: string;

    // Joined data
    customer?: Customer;
    items?: InvoiceItem[];
}

export interface InvoiceItem {
    id: string;
    invoice_id: string;
    delivery_note_id: string;
    amount: number;
    created_at: string;

    // Joined data
    delivery_note?: DeliveryNote;
}

// Cart types for POS
export interface CartItem {
    product: Product;
    quantity: number;
    subtotal: number;
    // For HPP tracking at checkout
    cost_price?: number;
    ownership_type?: OwnershipType;
    supplier_id?: string;
}

// Search result with stock info
export interface ProductSearchResult extends Product {
    stock_offline: number;
    stock_online: number;
    stock_offline_owned?: number;
    stock_offline_consignment?: number;
    is_low_stock: boolean;
    // Primary supplier info for HPP
    primary_cost_price?: number;
    primary_supplier_id?: string;
    primary_ownership_type?: OwnershipType;
}

// ============================================================================
// AUTHENTICATION & USER MANAGEMENT TYPES
// ============================================================================

export type UserRole = 'kasir' | 'admin' | 'owner';

export interface UserProfile {
    id: string;
    full_name: string;
    phone?: string;
    role: UserRole;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface ActivityLog {
    id: string;
    user_id: string;
    action: string;
    resource_type?: string;
    resource_id?: string;
    old_values?: Record<string, unknown>;
    new_values?: Record<string, unknown>;
    ip_address?: string;
    user_agent?: string;
    created_at: string;

    // Joined data
    user?: UserProfile;
}

export interface AuthUser {
    id: string;
    email: string;
    profile?: UserProfile;
}

// ============================================================================
// EXPENSE TYPES (for Operational Expenses)
// ============================================================================

export interface ExpenseCategory {
    id: string;
    name: string;
    description?: string;
    is_active: boolean;
    created_at: string;
}

export interface Expense {
    id: string;
    expense_number: string;
    category_id?: string;
    amount: number;
    expense_date: string;
    description?: string;
    payment_method: 'CASH' | 'TRANSFER';
    reference_number?: string;
    created_by?: string;
    created_at: string;
    updated_at: string;

    // Joined data
    category?: ExpenseCategory;
    user?: UserProfile;
}

// ============================================================================
// CONSIGNMENT PAYABLES (for Konsinyasi)
// ============================================================================

export interface ConsignmentPayable {
    id: string;
    supplier_id: string;
    product_id: string;
    transaction_item_id: string;
    quantity_sold: number;
    cost_price: number;
    total_amount: number;
    payment_status: 'PAID' | 'UNPAID' | 'PARTIAL';
    paid_amount: number;
    paid_at?: string;
    created_at: string;
    updated_at: string;

    // Joined data
    supplier?: Supplier;
    product?: Product;
    transaction_item?: TransactionItem;
}
