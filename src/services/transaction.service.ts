import { supabase } from '@/config/supabase';
import { Transaction, DeliveryNote, CartItem, Customer, OwnershipType } from '@/types';
import { InventoryService } from './inventory.service';
import { SupplierService } from './supplier.service';
import { format } from 'date-fns';

// ============================================================================
// HPP (Cost of Goods Sold) Helper Types
// ============================================================================

interface ItemCostInfo {
    productId: string;
    costPrice: number;
    ownershipType: OwnershipType;
    supplierId?: string;
}

export class TransactionService {
    // ========================================================================
    // HPP LOOKUP - Get cost info for products
    // ========================================================================

    /**
     * Get cost information for a list of products
     * This fetches primary supplier data for HPP tracking
     */
    private static async getItemsCostInfo(productIds: string[]): Promise<Map<string, ItemCostInfo>> {
        const costMap = new Map<string, ItemCostInfo>();

        for (const productId of productIds) {
            try {
                const primarySupplier = await SupplierService.getPrimarySupplier(productId);

                if (primarySupplier) {
                    costMap.set(productId, {
                        productId,
                        costPrice: primarySupplier.cost_price || 0,
                        ownershipType: primarySupplier.ownership_type || 'OWNED',
                        supplierId: primarySupplier.supplier_id,
                    });
                } else {
                    // No supplier link - default to owned with 0 cost
                    costMap.set(productId, {
                        productId,
                        costPrice: 0,
                        ownershipType: 'OWNED',
                    });
                }
            } catch (error) {
                console.error(`Error getting cost info for product ${productId}:`, error);
                // Default fallback
                costMap.set(productId, {
                    productId,
                    costPrice: 0,
                    ownershipType: 'OWNED',
                });
            }
        }

        return costMap;
    }

    // ========================================================================
    // CONSIGNMENT PAYABLES - Track debt to suppliers
    // ========================================================================

    /**
     * Create consignment payable record when consignment item is sold
     */
    private static async createConsignmentPayable(
        supplierId: string,
        productId: string,
        transactionItemId: string,
        quantitySold: number,
        costPrice: number
    ): Promise<void> {
        try {
            const totalAmount = quantitySold * costPrice;

            await supabase
                .from('consignment_payables')
                .insert({
                    supplier_id: supplierId,
                    product_id: productId,
                    transaction_item_id: transactionItemId,
                    quantity_sold: quantitySold,
                    cost_price: costPrice,
                    total_amount: totalAmount,
                    payment_status: 'UNPAID',
                    paid_amount: 0,
                });
        } catch (error) {
            console.error('Error creating consignment payable:', error);
            // Don't throw - this shouldn't block the sale
        }
    }

    // ========================================================================
    // CASH SALE WITH HPP TRACKING
    // ========================================================================

    /**
     * Process cash sale - creates transaction with HPP tracking
     */
    static async processCashSale(
        items: CartItem[],
        customer?: Customer,
        notes?: string,
        userId?: string
    ): Promise<Transaction> {
        try {
            // Validate stock availability for all items
            for (const item of items) {
                const { available, currentStock } = await InventoryService.checkStockAvailability(
                    item.product.id,
                    item.quantity,
                    'OFFLINE'
                );

                if (!available) {
                    throw new Error(
                        `Stok tidak cukup untuk ${item.product.name}. Tersedia: ${currentStock}, Dibutuhkan: ${item.quantity}`
                    );
                }
            }

            // Get cost info for all products (HPP lookup)
            const productIds = items.map(item => item.product.id);
            const costInfoMap = await this.getItemsCostInfo(productIds);

            // Calculate totals
            const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
            const totalCost = items.reduce((sum, item) => {
                const costInfo = costInfoMap.get(item.product.id);
                return sum + (item.quantity * (costInfo?.costPrice || 0));
            }, 0);

            // Generate transaction number
            const transactionNumber = await this.generateTransactionNumber('CASH');

            // Create transaction with total_cost for quick profit calculation
            const { data: transaction, error: transactionError } = await supabase
                .from('transactions')
                .insert({
                    transaction_number: transactionNumber,
                    transaction_type: 'SALE_CASH',
                    customer_id: customer?.id,
                    total_amount: totalAmount,
                    total_cost: totalCost, // HPP total
                    payment_status: 'PAID',
                    paid_amount: totalAmount,
                    notes,
                    created_by: userId,
                })
                .select()
                .single();

            if (transactionError) throw transactionError;

            // Create transaction items with cost tracking and deduct stock
            for (const item of items) {
                const costInfo = costInfoMap.get(item.product.id);

                // Insert transaction item with HPP data
                const { data: transactionItem, error: itemError } = await supabase
                    .from('transaction_items')
                    .insert({
                        transaction_id: transaction.id,
                        product_id: item.product.id,
                        product_name: item.product.name,
                        sku: item.product.sku,
                        quantity: item.quantity,
                        unit_price: item.product.price,
                        subtotal: item.subtotal,
                        // HPP tracking fields
                        cost_price: costInfo?.costPrice || 0,
                        ownership_type: costInfo?.ownershipType || 'OWNED',
                        supplier_id: costInfo?.supplierId,
                    })
                    .select()
                    .single();

                if (itemError) throw itemError;

                // If CONSIGNMENT, create payable to supplier
                if (costInfo?.ownershipType === 'CONSIGNMENT' && costInfo?.supplierId) {
                    await this.createConsignmentPayable(
                        costInfo.supplierId,
                        item.product.id,
                        transactionItem.id,
                        item.quantity,
                        costInfo.costPrice
                    );
                }

                // Deduct stock with ownership tracking
                await this.deductStockWithOwnership(
                    item.product.id,
                    item.quantity,
                    transaction.id,
                    costInfo?.ownershipType || 'OWNED'
                );
            }

            // Fetch complete transaction with items
            return await this.getTransactionById(transaction.id) as Transaction;
        } catch (error) {
            console.error('Error processing cash sale:', error);
            throw error;
        }
    }

    // ========================================================================
    // CREDIT SALE WITH HPP TRACKING
    // ========================================================================

    /**
     * Process credit sale - creates transaction and delivery note with HPP tracking
     */
    static async processCreditSale(
        items: CartItem[],
        customer: Customer,
        notes?: string,
        userId?: string
    ): Promise<{ transaction: Transaction; deliveryNote: DeliveryNote }> {
        try {
            if (customer.payment_type !== 'CREDIT') {
                throw new Error('Customer bukan tipe kredit');
            }

            // Validate stock availability
            for (const item of items) {
                const { available, currentStock } = await InventoryService.checkStockAvailability(
                    item.product.id,
                    item.quantity,
                    'OFFLINE'
                );

                if (!available) {
                    throw new Error(
                        `Stok tidak cukup untuk ${item.product.name}. Tersedia: ${currentStock}, Dibutuhkan: ${item.quantity}`
                    );
                }
            }

            // Get cost info for HPP tracking
            const productIds = items.map(item => item.product.id);
            const costInfoMap = await this.getItemsCostInfo(productIds);

            const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);
            const totalCost = items.reduce((sum, item) => {
                const costInfo = costInfoMap.get(item.product.id);
                return sum + (item.quantity * (costInfo?.costPrice || 0));
            }, 0);

            // Check credit limit
            const newDebt = customer.current_debt + totalAmount;
            if (newDebt > customer.credit_limit) {
                throw new Error(
                    `Limit kredit terlampaui. Limit: Rp ${customer.credit_limit.toLocaleString()}, Hutang saat ini: Rp ${customer.current_debt.toLocaleString()}, Total baru: Rp ${newDebt.toLocaleString()}`
                );
            }

            // Generate transaction number
            const transactionNumber = await this.generateTransactionNumber('CREDIT');

            // Create transaction with HPP
            const { data: transaction, error: transactionError } = await supabase
                .from('transactions')
                .insert({
                    transaction_number: transactionNumber,
                    transaction_type: 'SALE_CREDIT',
                    customer_id: customer.id,
                    total_amount: totalAmount,
                    total_cost: totalCost,
                    payment_status: 'UNPAID',
                    paid_amount: 0,
                    notes,
                    created_by: userId,
                })
                .select()
                .single();

            if (transactionError) throw transactionError;

            // Create transaction items with cost tracking
            for (const item of items) {
                const costInfo = costInfoMap.get(item.product.id);

                const { data: transactionItem, error: itemError } = await supabase
                    .from('transaction_items')
                    .insert({
                        transaction_id: transaction.id,
                        product_id: item.product.id,
                        product_name: item.product.name,
                        sku: item.product.sku,
                        quantity: item.quantity,
                        unit_price: item.product.price,
                        subtotal: item.subtotal,
                        // HPP tracking
                        cost_price: costInfo?.costPrice || 0,
                        ownership_type: costInfo?.ownershipType || 'OWNED',
                        supplier_id: costInfo?.supplierId,
                    })
                    .select()
                    .single();

                if (itemError) throw itemError;

                // If CONSIGNMENT, create payable
                if (costInfo?.ownershipType === 'CONSIGNMENT' && costInfo?.supplierId) {
                    await this.createConsignmentPayable(
                        costInfo.supplierId,
                        item.product.id,
                        transactionItem.id,
                        item.quantity,
                        costInfo.costPrice
                    );
                }

                // Deduct stock with ownership
                await this.deductStockWithOwnership(
                    item.product.id,
                    item.quantity,
                    transaction.id,
                    costInfo?.ownershipType || 'OWNED'
                );
            }

            // Create delivery note
            const deliveryNoteNumber = await this.generateDeliveryNoteNumber();
            const { data: deliveryNote, error: deliveryNoteError } = await supabase
                .from('delivery_notes')
                .insert({
                    delivery_note_number: deliveryNoteNumber,
                    transaction_id: transaction.id,
                    customer_id: customer.id,
                    notes,
                })
                .select()
                .single();

            if (deliveryNoteError) throw deliveryNoteError;

            // Update customer debt
            await supabase
                .from('customers')
                .update({ current_debt: newDebt })
                .eq('id', customer.id);

            const completeTransaction = await this.getTransactionById(transaction.id) as Transaction;

            return {
                transaction: completeTransaction,
                deliveryNote,
            };
        } catch (error) {
            console.error('Error processing credit sale:', error);
            throw error;
        }
    }

    // ========================================================================
    // STOCK DEDUCTION WITH OWNERSHIP TRACKING
    // ========================================================================

    /**
     * Deduct stock with ownership type tracking
     * Updates both general stock and ownership-specific stock
     */
    private static async deductStockWithOwnership(
        productId: string,
        quantity: number,
        transactionId: string,
        ownershipType: OwnershipType
    ): Promise<void> {
        try {
            const inventory = await InventoryService.getInventory(productId);
            if (!inventory) throw new Error('Inventory not found');

            // Build update object
            const updates: Record<string, number> = {
                stock_offline: Math.max(0, inventory.stock_offline - quantity),
            };

            // Also update ownership-specific stock
            if (ownershipType === 'CONSIGNMENT') {
                updates.stock_offline_consignment = Math.max(
                    0,
                    (inventory.stock_offline_consignment || 0) - quantity
                );
            } else {
                updates.stock_offline_owned = Math.max(
                    0,
                    (inventory.stock_offline_owned || 0) - quantity
                );
            }

            const { error } = await supabase
                .from('inventory')
                .update(updates)
                .eq('product_id', productId);

            if (error) throw error;

            // Log movement with ownership info
            await supabase
                .from('inventory_movements')
                .insert({
                    product_id: productId,
                    movement_type: 'SALE',
                    quantity: -quantity,
                    stock_type: 'OFFLINE',
                    ownership_type: ownershipType,
                    reference_type: 'TRANSACTION',
                    reference_id: transactionId,
                });
        } catch (error) {
            console.error('Error deducting stock with ownership:', error);
            throw error;
        }
    }

    // ========================================================================
    // TRANSACTION QUERIES
    // ========================================================================

    /**
     * Get transaction by ID with all related data
     */
    static async getTransactionById(id: string): Promise<Transaction | null> {
        try {
            const { data, error } = await supabase
                .from('transactions')
                .select(`
                    *,
                    customer:customers(*),
                    items:transaction_items(*),
                    delivery_note:delivery_notes(*)
                `)
                .eq('id', id)
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error fetching transaction:', error);
            return null;
        }
    }

    /**
     * Get all transactions with filters
     */
    static async getTransactions(
        filters?: {
            type?: 'SALE_CASH' | 'SALE_CREDIT';
            customerId?: string;
            startDate?: Date;
            endDate?: Date;
        },
        limit = 100
    ): Promise<Transaction[]> {
        try {
            let query = supabase
                .from('transactions')
                .select(`
                    *,
                    customer:customers(name, code)
                `)
                .order('transaction_date', { ascending: false })
                .limit(limit);

            if (filters?.type) {
                query = query.eq('transaction_type', filters.type);
            }

            if (filters?.customerId) {
                query = query.eq('customer_id', filters.customerId);
            }

            if (filters?.startDate) {
                query = query.gte('transaction_date', filters.startDate.toISOString());
            }

            if (filters?.endDate) {
                query = query.lte('transaction_date', filters.endDate.toISOString());
            }

            const { data, error } = await query;

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error('Error fetching transactions:', error);
            return [];
        }
    }

    // ========================================================================
    // PROFIT CALCULATION
    // ========================================================================

    /**
     * Get profit summary for date range
     */
    static async getProfitSummary(startDate: Date, endDate: Date): Promise<{
        totalRevenue: number;
        totalCost: number;
        grossProfit: number;
        profitMargin: number;
        transactionCount: number;
    }> {
        try {
            const { data, error } = await supabase
                .from('transactions')
                .select('total_amount, total_cost')
                .in('transaction_type', ['SALE_CASH', 'SALE_CREDIT'])
                .gte('transaction_date', startDate.toISOString())
                .lte('transaction_date', endDate.toISOString());

            if (error) throw error;

            const transactions = data || [];
            const totalRevenue = transactions.reduce((sum, t) => sum + (t.total_amount || 0), 0);
            const totalCost = transactions.reduce((sum, t) => sum + (t.total_cost || 0), 0);
            const grossProfit = totalRevenue - totalCost;
            const profitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

            return {
                totalRevenue,
                totalCost,
                grossProfit,
                profitMargin,
                transactionCount: transactions.length,
            };
        } catch (error) {
            console.error('Error getting profit summary:', error);
            return {
                totalRevenue: 0,
                totalCost: 0,
                grossProfit: 0,
                profitMargin: 0,
                transactionCount: 0,
            };
        }
    }

    // ========================================================================
    // UTILITY METHODS
    // ========================================================================

    /**
     * Generate transaction number
     */
    private static async generateTransactionNumber(type: 'CASH' | 'CREDIT'): Promise<string> {
        const prefix = type === 'CASH' ? 'INV' : 'TRX';
        const date = format(new Date(), 'yyyyMMdd');

        // Get today's transaction count
        const { count } = await supabase
            .from('transactions')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', new Date(new Date().setHours(0, 0, 0, 0)).toISOString());

        const sequence = String((count || 0) + 1).padStart(4, '0');
        return `${prefix}-${date}-${sequence}`;
    }

    /**
     * Generate delivery note number
     */
    private static async generateDeliveryNoteNumber(): Promise<string> {
        const date = format(new Date(), 'yyyyMMdd');

        const { count } = await supabase
            .from('delivery_notes')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', new Date(new Date().setHours(0, 0, 0, 0)).toISOString());

        const sequence = String((count || 0) + 1).padStart(4, '0');
        return `SJ-${date}-${sequence}`;
    }
}
