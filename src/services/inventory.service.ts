import { supabase } from '@/config/supabase';
import { Inventory, InventoryMovement } from '@/types';

export class InventoryService {
    /**
     * Get inventory for a product
     */
    static async getInventory(productId: string): Promise<Inventory | null> {
        try {
            const { data, error } = await supabase
                .from('inventory')
                .select('*')
                .eq('product_id', productId)
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error fetching inventory:', error);
            return null;
        }
    }

    /**
     * Adjust stock manually (add or remove)
     */
    static async adjustStock(
        productId: string,
        stockType: 'OFFLINE' | 'ONLINE',
        quantity: number,
        notes?: string,
        userId?: string
    ): Promise<boolean> {
        try {
            // Get current inventory
            const inventory = await this.getInventory(productId);
            if (!inventory) throw new Error('Inventory not found');

            // Calculate new stock
            const field = stockType === 'OFFLINE' ? 'stock_offline' : 'stock_online';
            const currentStock = inventory[field];
            const newStock = currentStock + quantity;

            if (newStock < 0) {
                throw new Error('Stock cannot be negative');
            }

            // Update inventory
            const { error: updateError } = await supabase
                .from('inventory')
                .update({ [field]: newStock })
                .eq('product_id', productId);

            if (updateError) throw updateError;

            // Log movement
            await this.logMovement({
                product_id: productId,
                movement_type: 'ADJUSTMENT',
                quantity,
                stock_type: stockType,
                reference_type: 'MANUAL',
                notes: notes || `Manual stock adjustment: ${quantity > 0 ? '+' : ''}${quantity}`,
                created_by: userId,
            });

            return true;
        } catch (error) {
            console.error('Error adjusting stock:', error);
            throw error;
        }
    }

    /**
     * Transfer stock between offline and online
     */
    static async transferStock(
        productId: string,
        fromType: 'OFFLINE' | 'ONLINE',
        toType: 'OFFLINE' | 'ONLINE',
        quantity: number,
        userId?: string
    ): Promise<boolean> {
        try {
            if (quantity <= 0) throw new Error('Transfer quantity must be positive');
            if (fromType === toType) throw new Error('Cannot transfer to same stock type');

            const inventory = await this.getInventory(productId);
            if (!inventory) throw new Error('Inventory not found');

            const fromField = fromType === 'OFFLINE' ? 'stock_offline' : 'stock_online';
            const toField = toType === 'OFFLINE' ? 'stock_offline' : 'stock_online';

            const fromStock = inventory[fromField];
            if (fromStock < quantity) {
                throw new Error(`Insufficient ${fromType} stock. Available: ${fromStock}`);
            }

            // Update both stocks
            const { error } = await supabase
                .from('inventory')
                .update({
                    [fromField]: fromStock - quantity,
                    [toField]: inventory[toField] + quantity,
                })
                .eq('product_id', productId);

            if (error) throw error;

            // Log movements
            await this.logMovement({
                product_id: productId,
                movement_type: 'TRANSFER',
                quantity: -quantity,
                stock_type: fromType,
                reference_type: 'MANUAL',
                notes: `Transfer to ${toType}`,
                created_by: userId,
            });

            await this.logMovement({
                product_id: productId,
                movement_type: 'TRANSFER',
                quantity: quantity,
                stock_type: toType,
                reference_type: 'MANUAL',
                notes: `Transfer from ${fromType}`,
                created_by: userId,
            });

            return true;
        } catch (error) {
            console.error('Error transferring stock:', error);
            throw error;
        }
    }

    /**
     * Deduct stock (used during sales)
     */
    static async deductStock(
        productId: string,
        quantity: number,
        transactionId: string,
        stockType: 'OFFLINE' | 'ONLINE' = 'OFFLINE'
    ): Promise<boolean> {
        try {
            const inventory = await this.getInventory(productId);
            if (!inventory) throw new Error('Inventory not found');

            const field = stockType === 'OFFLINE' ? 'stock_offline' : 'stock_online';
            const currentStock = inventory[field];

            if (currentStock < quantity) {
                throw new Error(`Insufficient stock. Available: ${currentStock}, Requested: ${quantity}`);
            }

            const { error } = await supabase
                .from('inventory')
                .update({ [field]: currentStock - quantity })
                .eq('product_id', productId);

            if (error) throw error;

            // Log movement
            await this.logMovement({
                product_id: productId,
                movement_type: 'SALE',
                quantity: -quantity,
                stock_type: stockType,
                reference_type: 'TRANSACTION',
                reference_id: transactionId,
            });

            return true;
        } catch (error) {
            console.error('Error deducting stock:', error);
            throw error;
        }
    }

    /**
     * Check stock availability
     */
    static async checkStockAvailability(
        productId: string,
        quantity: number,
        stockType: 'OFFLINE' | 'ONLINE' = 'OFFLINE'
    ): Promise<{ available: boolean; currentStock: number }> {
        try {
            const inventory = await this.getInventory(productId);
            if (!inventory) {
                return { available: false, currentStock: 0 };
            }

            const field = stockType === 'OFFLINE' ? 'stock_offline' : 'stock_online';
            const currentStock = inventory[field];

            return {
                available: currentStock >= quantity,
                currentStock,
            };
        } catch (error) {
            console.error('Error checking stock availability:', error);
            return { available: false, currentStock: 0 };
        }
    }

    /**
     * Get inventory movements for a product
     */
    static async getMovements(productId: string, limit = 50): Promise<InventoryMovement[]> {
        try {
            const { data, error } = await supabase
                .from('inventory_movements')
                .select('*')
                .eq('product_id', productId)
                .order('created_at', { ascending: false })
                .limit(limit);

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error('Error fetching movements:', error);
            return [];
        }
    }

    /**
     * Log inventory movement
     */
    private static async logMovement(movement: Partial<InventoryMovement>): Promise<void> {
        try {
            const { error } = await supabase
                .from('inventory_movements')
                .insert(movement);

            if (error) throw error;
        } catch (error) {
            console.error('Error logging movement:', error);
            // Don't throw - movement logging shouldn't block the main operation
        }
    }

    /**
     * Receive stock from supplier (batch operation) - LEGACY method for backward compatibility
     */
    static async receiveStock(
        items: Array<{ productId: string; quantity: number; productName: string }>,
        notes?: string,
        userId?: string
    ): Promise<boolean> {
        // Call new method with default values
        return this.receiveStockWithSupplier(
            items.map(item => ({
                ...item,
                costPrice: 0,
                ownershipType: 'OWNED' as const,
            })),
            undefined,
            notes,
            userId
        );
    }

    /**
     * Receive stock from supplier with full tracking (supplier, ownership, cost)
     * This is the main method for receiving stock with proper tracking
     */
    static async receiveStockWithSupplier(
        items: Array<{
            productId: string;
            quantity: number;
            productName: string;
            costPrice: number;
            ownershipType: 'OWNED' | 'CONSIGNMENT';
        }>,
        supplierId?: string,
        notes?: string,
        userId?: string
    ): Promise<boolean> {
        try {
            for (const item of items) {
                const inventory = await this.getInventory(item.productId);
                if (!inventory) {
                    throw new Error(`Inventory not found for product: ${item.productName}`);
                }

                // Determine which stock fields to update based on ownership type
                const isConsignment = item.ownershipType === 'CONSIGNMENT';

                // Update both the general stock_offline AND the ownership-specific field
                const updates: Record<string, number> = {
                    stock_offline: inventory.stock_offline + item.quantity,
                };

                // Also update ownership-specific stock if the columns exist
                if (isConsignment) {
                    updates.stock_offline_consignment = (inventory.stock_offline_consignment || 0) + item.quantity;
                } else {
                    updates.stock_offline_owned = (inventory.stock_offline_owned || 0) + item.quantity;
                }

                const { error: updateError } = await supabase
                    .from('inventory')
                    .update(updates)
                    .eq('product_id', item.productId);

                if (updateError) throw updateError;

                // Log movement with supplier and cost info
                await this.logMovementWithSupplier({
                    product_id: item.productId,
                    movement_type: 'PURCHASE',
                    quantity: item.quantity,
                    stock_type: 'OFFLINE',
                    ownership_type: item.ownershipType,
                    supplier_id: supplierId,
                    cost_price: item.costPrice,
                    reference_type: 'RECEIVING',
                    notes: notes || `Stock received: ${item.productName} (${item.ownershipType})`,
                    created_by: userId,
                });

                // If supplier is specified and cost price > 0, also update/create product_suppliers link
                if (supplierId && item.costPrice > 0) {
                    await this.ensureProductSupplierLink(
                        item.productId,
                        supplierId,
                        item.costPrice,
                        item.ownershipType
                    );
                }
            }

            return true;
        } catch (error) {
            console.error('Error receiving stock with supplier:', error);
            throw error;
        }
    }

    /**
     * Log inventory movement with extended fields (supplier, ownership, cost)
     */
    private static async logMovementWithSupplier(movement: {
        product_id: string;
        movement_type: 'SALE' | 'PURCHASE' | 'ADJUSTMENT' | 'TRANSFER';
        quantity: number;
        stock_type: 'OFFLINE' | 'ONLINE';
        ownership_type?: 'OWNED' | 'CONSIGNMENT';
        supplier_id?: string;
        cost_price?: number;
        reference_type?: string;
        reference_id?: string;
        notes?: string;
        created_by?: string;
    }): Promise<void> {
        try {
            const { error } = await supabase
                .from('inventory_movements')
                .insert(movement);

            if (error) throw error;
        } catch (error) {
            console.error('Error logging movement with supplier:', error);
            // Don't throw - movement logging shouldn't block the main operation
        }
    }

    /**
     * Ensure product-supplier link exists with latest cost price
     */
    private static async ensureProductSupplierLink(
        productId: string,
        supplierId: string,
        costPrice: number,
        ownershipType: 'OWNED' | 'CONSIGNMENT'
    ): Promise<void> {
        try {
            // Check if link already exists
            const { data: existing } = await supabase
                .from('product_suppliers')
                .select('id, cost_price')
                .eq('product_id', productId)
                .eq('supplier_id', supplierId)
                .single();

            if (existing) {
                // Update cost price if different
                if (existing.cost_price !== costPrice) {
                    await supabase
                        .from('product_suppliers')
                        .update({ cost_price: costPrice, ownership_type: ownershipType })
                        .eq('id', existing.id);
                }
            } else {
                // Create new link
                await supabase
                    .from('product_suppliers')
                    .insert({
                        product_id: productId,
                        supplier_id: supplierId,
                        cost_price: costPrice,
                        ownership_type: ownershipType,
                        is_primary: false, // Not automatically primary
                    });
            }
        } catch (error) {
            console.error('Error ensuring product-supplier link:', error);
            // Don't throw - this is a secondary operation
        }
    }

    /**
     * Get receiving history (PURCHASE movements)
     */
    static async getReceivingHistory(limit = 100): Promise<any[]> {
        try {
            const { data, error } = await supabase
                .from('inventory_movements')
                .select(`
                    *,
                    product:products(id, sku, name)
                `)
                .eq('movement_type', 'PURCHASE')
                .order('created_at', { ascending: false })
                .limit(limit);

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error('Error fetching receiving history:', error);
            return [];
        }
    }

    /**
     * Get all stock movements with filters
     */
    static async getAllMovements(
        filters?: {
            startDate?: Date;
            endDate?: Date;
            movementType?: 'SALE' | 'PURCHASE' | 'ADJUSTMENT' | 'TRANSFER';
            stockType?: 'OFFLINE' | 'ONLINE';
            productId?: string;
        },
        limit = 500
    ): Promise<any[]> {
        try {
            let query = supabase
                .from('inventory_movements')
                .select(`
                    *,
                    product:products(id, sku, name, unit)
                `)
                .order('created_at', { ascending: false })
                .limit(limit);

            if (filters?.startDate) {
                query = query.gte('created_at', filters.startDate.toISOString());
            }
            if (filters?.endDate) {
                query = query.lte('created_at', filters.endDate.toISOString());
            }
            if (filters?.movementType) {
                query = query.eq('movement_type', filters.movementType);
            }
            if (filters?.stockType) {
                query = query.eq('stock_type', filters.stockType);
            }
            if (filters?.productId) {
                query = query.eq('product_id', filters.productId);
            }

            const { data, error } = await query;

            if (error) throw error;
            return data || [];
        } catch (error) {
            console.error('Error fetching all movements:', error);
            return [];
        }
    }
}
