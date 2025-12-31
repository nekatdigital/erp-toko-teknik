import { supabase } from '@/config/supabase';
import { Customer } from '@/types';

export class CustomerService {
    /**
     * Get all customers
     */
    static async getAllCustomers(): Promise<Customer[]> {
        try {
            const { data, error } = await supabase
                .from('customers')
                .select('*')
                .eq('is_active', true)
                .order('name');

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error('Error fetching customers:', error);
            return [];
        }
    }

    /**
     * Search customers by code, name, or phone
     */
    static async searchCustomers(query: string): Promise<Customer[]> {
        try {
            const { data, error } = await supabase
                .from('customers')
                .select('*')
                .or(`code.ilike.%${query}%,name.ilike.%${query}%,phone.ilike.%${query}%`)
                .eq('is_active', true)
                .order('name')
                .limit(50);

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error('Error searching customers:', error);
            return [];
        }
    }

    /**
     * Get customer by ID
     */
    static async getCustomerById(id: string): Promise<Customer | null> {
        try {
            const { data, error } = await supabase
                .from('customers')
                .select('*')
                .eq('id', id)
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error fetching customer:', error);
            return null;
        }
    }

    /**
     * Create new customer
     */
    static async createCustomer(customerData: Partial<Customer>): Promise<Customer | null> {
        try {
            const { data, error } = await supabase
                .from('customers')
                .insert({
                    code: customerData.code,
                    name: customerData.name,
                    phone: customerData.phone,
                    address: customerData.address,
                    payment_type: customerData.payment_type || 'CASH',
                    credit_limit: customerData.credit_limit || 0,
                    payment_term_days: customerData.payment_term_days || 30,
                    is_active: true,
                })
                .select()
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error creating customer:', error);
            throw error;
        }
    }

    /**
     * Update customer
     */
    static async updateCustomer(id: string, updates: Partial<Customer>): Promise<boolean> {
        try {
            const { error } = await supabase
                .from('customers')
                .update(updates)
                .eq('id', id);

            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error updating customer:', error);
            return false;
        }
    }

    /**
     * Delete customer (soft delete)
     */
    static async deleteCustomer(id: string): Promise<boolean> {
        try {
            const { error } = await supabase
                .from('customers')
                .update({ is_active: false })
                .eq('id', id);

            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error deleting customer:', error);
            return false;
        }
    }

    /**
     * Get customer transactions
     */
    static async getCustomerTransactions(customerId: string) {
        try {
            const { data, error } = await supabase
                .from('transactions')
                .select(`
                    *,
                    items:transaction_items(*)
                `)
                .eq('customer_id', customerId)
                .order('transaction_date', { ascending: false })
                .limit(50);

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error('Error fetching customer transactions:', error);
            return [];
        }
    }

    /**
     * Get customer delivery notes (unpaid)
     */
    static async getCustomerDeliveryNotes(customerId: string) {
        try {
            const { data, error } = await supabase
                .from('delivery_notes')
                .select(`
                    *,
                    transaction:transactions(*)
                `)
                .eq('customer_id', customerId)
                .eq('invoiced', false)
                .order('delivery_date', { ascending: false });

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error('Error fetching delivery notes:', error);
            return [];
        }
    }
}
