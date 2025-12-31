import { supabase } from '@/config/supabase';
import { Invoice, DeliveryNote } from '@/types';
import { format, addDays } from 'date-fns';

export class BillingService {
    /**
     * Get outstanding delivery notes for a customer
     */
    static async getOutstandingDeliveryNotes(
        customerId: string,
        startDate?: Date,
        endDate?: Date
    ): Promise<DeliveryNote[]> {
        try {
            let query = supabase
                .from('delivery_notes')
                .select(`
          *,
          customer:customers(*),
          transaction:transactions(*)
        `)
                .eq('customer_id', customerId)
                .eq('invoiced', false)
                .order('delivery_date', { ascending: false });

            if (startDate) {
                query = query.gte('delivery_date', startDate.toISOString());
            }

            if (endDate) {
                query = query.lte('delivery_date', endDate.toISOString());
            }

            const { data, error } = await query;

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error('Error fetching outstanding delivery notes:', error);
            return [];
        }
    }

    /**
     * Create invoice from delivery notes
     */
    static async createInvoiceFromDeliveryNotes(
        customerId: string,
        deliveryNoteIds: string[],
        notes?: string,
        userId?: string
    ): Promise<Invoice> {
        try {
            if (deliveryNoteIds.length === 0) {
                throw new Error('No delivery notes selected');
            }

            // Fetch delivery notes with transactions
            const { data: deliveryNotes, error: fetchError } = await supabase
                .from('delivery_notes')
                .select(`
          *,
          transaction:transactions(*)
        `)
                .in('id', deliveryNoteIds)
                .eq('customer_id', customerId)
                .eq('invoiced', false);

            if (fetchError) throw fetchError;
            if (!deliveryNotes || deliveryNotes.length === 0) {
                throw new Error('No valid delivery notes found');
            }

            // Calculate total amount
            const totalAmount = deliveryNotes.reduce((sum, dn) => {
                const transaction = Array.isArray(dn.transaction) ? dn.transaction[0] : dn.transaction;
                return sum + (transaction?.total_amount || 0);
            }, 0);

            // Get customer to calculate due date
            const { data: customer } = await supabase
                .from('customers')
                .select('payment_term_days')
                .eq('id', customerId)
                .single();

            const dueDate = customer?.payment_term_days
                ? addDays(new Date(), customer.payment_term_days)
                : addDays(new Date(), 30);

            // Generate invoice number
            const invoiceNumber = await this.generateInvoiceNumber();

            // Create invoice
            const { data: invoice, error: invoiceError } = await supabase
                .from('invoices')
                .insert({
                    invoice_number: invoiceNumber,
                    customer_id: customerId,
                    total_amount: totalAmount,
                    paid_amount: 0,
                    payment_status: 'UNPAID',
                    due_date: dueDate.toISOString(),
                    notes,
                    created_by: userId,
                })
                .select()
                .single();

            if (invoiceError) throw invoiceError;

            // Create invoice items and mark delivery notes as invoiced
            for (const dn of deliveryNotes) {
                const transaction = Array.isArray(dn.transaction) ? dn.transaction[0] : dn.transaction;

                // Create invoice item
                await supabase
                    .from('invoice_items')
                    .insert({
                        invoice_id: invoice.id,
                        delivery_note_id: dn.id,
                        amount: transaction?.total_amount || 0,
                    });

                // Mark delivery note as invoiced
                await supabase
                    .from('delivery_notes')
                    .update({
                        invoiced: true,
                        invoice_id: invoice.id,
                    })
                    .eq('id', dn.id);
            }

            return await this.getInvoiceById(invoice.id) as Invoice;
        } catch (error) {
            console.error('Error creating invoice:', error);
            throw error;
        }
    }

    /**
     * Record invoice payment
     */
    static async recordPayment(
        invoiceId: string,
        amount: number,
        _userId?: string
    ): Promise<boolean> {
        try {
            const { data: invoice, error: fetchError } = await supabase
                .from('invoices')
                .select('*, customer:customers(*)')
                .eq('id', invoiceId)
                .single();

            if (fetchError) throw fetchError;

            const newPaidAmount = invoice.paid_amount + amount;
            const paymentStatus =
                newPaidAmount >= invoice.total_amount ? 'PAID' :
                    newPaidAmount > 0 ? 'PARTIAL' : 'UNPAID';

            // Update invoice
            await supabase
                .from('invoices')
                .update({
                    paid_amount: newPaidAmount,
                    payment_status: paymentStatus,
                })
                .eq('id', invoiceId);

            // Update customer debt
            const customer = Array.isArray(invoice.customer) ? invoice.customer[0] : invoice.customer;
            if (customer) {
                const newDebt = Math.max(0, customer.current_debt - amount);
                await supabase
                    .from('customers')
                    .update({ current_debt: newDebt })
                    .eq('id', customer.id);
            }

            return true;
        } catch (error) {
            console.error('Error recording payment:', error);
            throw error;
        }
    }

    /**
     * Get invoice by ID
     */
    static async getInvoiceById(id: string): Promise<Invoice | null> {
        try {
            const { data, error } = await supabase
                .from('invoices')
                .select(`
          *,
          customer:customers(*),
          items:invoice_items(
            *,
            delivery_note:delivery_notes(
              *,
              transaction:transactions(*)
            )
          )
        `)
                .eq('id', id)
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error fetching invoice:', error);
            return null;
        }
    }

    /**
     * Get all invoices
     */
    static async getInvoices(
        filters?: {
            customerId?: string;
            status?: 'PAID' | 'UNPAID' | 'PARTIAL';
        },
        limit = 100
    ): Promise<Invoice[]> {
        try {
            let query = supabase
                .from('invoices')
                .select(`
          *,
          customer:customers(name, code)
        `)
                .order('invoice_date', { ascending: false })
                .limit(limit);

            if (filters?.customerId) {
                query = query.eq('customer_id', filters.customerId);
            }

            if (filters?.status) {
                query = query.eq('payment_status', filters.status);
            }

            const { data, error } = await query;

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error('Error fetching invoices:', error);
            return [];
        }
    }

    /**
     * Generate invoice number
     */
    private static async generateInvoiceNumber(): Promise<string> {
        const date = format(new Date(), 'yyyyMMdd');

        const { count } = await supabase
            .from('invoices')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', new Date(new Date().setHours(0, 0, 0, 0)).toISOString());

        const sequence = String((count || 0) + 1).padStart(4, '0');
        return `NOTA-${date}-${sequence}`;
    }
}
