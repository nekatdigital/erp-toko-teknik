import { supabase } from '@/config/supabase';
import { Supplier, ProductSupplier, OwnershipType } from '@/types';

// ============================================================================
// SUPPLIER SERVICE - CRUD operations for suppliers and product-supplier links
// ============================================================================

export class SupplierService {
    // ========================================================================
    // SUPPLIER CRUD
    // ========================================================================

    // Get all suppliers
    static async getSuppliers(activeOnly = true): Promise<Supplier[]> {
        let query = supabase
            .from('suppliers')
            .select('*')
            .order('name');

        if (activeOnly) {
            query = query.eq('is_active', true);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error fetching suppliers:', error);
            throw error;
        }

        return data || [];
    }

    // Get supplier by ID
    static async getSupplierById(id: string): Promise<Supplier | null> {
        const { data, error } = await supabase
            .from('suppliers')
            .select('*')
            .eq('id', id)
            .single();

        if (error) {
            if (error.code === 'PGRST116') return null;
            console.error('Error fetching supplier:', error);
            throw error;
        }

        return data;
    }

    // Create new supplier
    static async createSupplier(supplier: Partial<Supplier>): Promise<Supplier> {
        // Generate supplier code if not provided
        if (!supplier.code) {
            supplier.code = await this.generateSupplierCode();
        }

        const { data, error } = await supabase
            .from('suppliers')
            .insert([supplier])
            .select()
            .single();

        if (error) {
            console.error('Error creating supplier:', error);
            throw error;
        }

        return data;
    }

    // Update supplier
    static async updateSupplier(id: string, updates: Partial<Supplier>): Promise<Supplier> {
        const { data, error } = await supabase
            .from('suppliers')
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (error) {
            console.error('Error updating supplier:', error);
            throw error;
        }

        return data;
    }

    // Delete supplier (soft delete)
    static async deleteSupplier(id: string): Promise<boolean> {
        const { error } = await supabase
            .from('suppliers')
            .update({ is_active: false })
            .eq('id', id);

        if (error) {
            console.error('Error deleting supplier:', error);
            throw error;
        }

        return true;
    }

    // Generate supplier code
    static async generateSupplierCode(): Promise<string> {
        const { data } = await supabase
            .from('suppliers')
            .select('code')
            .like('code', 'SUP-%')
            .order('code', { ascending: false })
            .limit(1);

        let nextNumber = 1;
        if (data && data.length > 0) {
            const lastCode = data[0].code;
            const match = lastCode.match(/SUP-(\d+)/);
            if (match) {
                nextNumber = parseInt(match[1], 10) + 1;
            }
        }

        return `SUP-${nextNumber.toString().padStart(4, '0')}`;
    }

    // ========================================================================
    // PRODUCT-SUPPLIER LINKS
    // ========================================================================

    // Get suppliers for a product
    static async getProductSuppliers(productId: string): Promise<ProductSupplier[]> {
        const { data, error } = await supabase
            .from('product_suppliers')
            .select(`
                *,
                supplier:suppliers(*)
            `)
            .eq('product_id', productId)
            .order('is_primary', { ascending: false });

        if (error) {
            console.error('Error fetching product suppliers:', error);
            throw error;
        }

        return data || [];
    }

    // Get products for a supplier
    static async getSupplierProducts(supplierId: string): Promise<ProductSupplier[]> {
        const { data, error } = await supabase
            .from('product_suppliers')
            .select(`
                *,
                product:products(*)
            `)
            .eq('supplier_id', supplierId);

        if (error) {
            console.error('Error fetching supplier products:', error);
            throw error;
        }

        return data || [];
    }

    // Link product to supplier
    static async linkProductToSupplier(
        productId: string,
        supplierId: string,
        costPrice: number,
        ownershipType: OwnershipType = 'OWNED',
        isPrimary = false
    ): Promise<ProductSupplier> {
        // If setting as primary, first unset other primaries
        if (isPrimary) {
            await supabase
                .from('product_suppliers')
                .update({ is_primary: false })
                .eq('product_id', productId);
        }

        const { data, error } = await supabase
            .from('product_suppliers')
            .upsert([{
                product_id: productId,
                supplier_id: supplierId,
                cost_price: costPrice,
                ownership_type: ownershipType,
                is_primary: isPrimary
            }], { onConflict: 'product_id,supplier_id' })
            .select(`
                *,
                supplier:suppliers(*)
            `)
            .single();

        if (error) {
            console.error('Error linking product to supplier:', error);
            throw error;
        }

        return data;
    }

    // Update product-supplier link
    static async updateProductSupplier(
        id: string,
        updates: Partial<ProductSupplier>
    ): Promise<ProductSupplier> {
        // If setting as primary, first unset other primaries
        if (updates.is_primary) {
            const { data: current } = await supabase
                .from('product_suppliers')
                .select('product_id')
                .eq('id', id)
                .single();

            if (current) {
                await supabase
                    .from('product_suppliers')
                    .update({ is_primary: false })
                    .eq('product_id', current.product_id)
                    .neq('id', id);
            }
        }

        const { data, error } = await supabase
            .from('product_suppliers')
            .update(updates)
            .eq('id', id)
            .select(`
                *,
                supplier:suppliers(*)
            `)
            .single();

        if (error) {
            console.error('Error updating product supplier:', error);
            throw error;
        }

        return data;
    }

    // Unlink product from supplier
    static async unlinkProductFromSupplier(productId: string, supplierId: string): Promise<boolean> {
        const { error } = await supabase
            .from('product_suppliers')
            .delete()
            .eq('product_id', productId)
            .eq('supplier_id', supplierId);

        if (error) {
            console.error('Error unlinking product from supplier:', error);
            throw error;
        }

        return true;
    }

    // Get primary supplier for a product (used for HPP calculation)
    static async getPrimarySupplier(productId: string): Promise<ProductSupplier | null> {
        const { data, error } = await supabase
            .from('product_suppliers')
            .select(`
                *,
                supplier:suppliers(*)
            `)
            .eq('product_id', productId)
            .eq('is_primary', true)
            .single();

        if (error) {
            if (error.code === 'PGRST116') {
                // No primary, try to get any supplier
                const { data: anySupplier } = await supabase
                    .from('product_suppliers')
                    .select(`
                        *,
                        supplier:suppliers(*)
                    `)
                    .eq('product_id', productId)
                    .limit(1)
                    .single();

                return anySupplier || null;
            }
            console.error('Error fetching primary supplier:', error);
            throw error;
        }

        return data;
    }

    // ========================================================================
    // REPORTING
    // ========================================================================

    // Get all products with their supplier info
    static async getProductsWithSuppliers(): Promise<any[]> {
        const { data, error } = await supabase
            .from('products')
            .select(`
                *,
                category:categories(*),
                inventory(*),
                suppliers:product_suppliers(
                    *,
                    supplier:suppliers(*)
                )
            `)
            .eq('is_active', true)
            .order('name');

        if (error) {
            console.error('Error fetching products with suppliers:', error);
            throw error;
        }

        return data || [];
    }

    // Get consignment products (for reporting)
    static async getConsignmentProducts(): Promise<any[]> {
        const { data, error } = await supabase
            .from('product_suppliers')
            .select(`
                *,
                product:products(*),
                supplier:suppliers(*)
            `)
            .eq('ownership_type', 'CONSIGNMENT');

        if (error) {
            console.error('Error fetching consignment products:', error);
            throw error;
        }

        return data || [];
    }

    // Search suppliers
    static async searchSuppliers(query: string): Promise<Supplier[]> {
        const { data, error } = await supabase
            .from('suppliers')
            .select('*')
            .eq('is_active', true)
            .or(`name.ilike.%${query}%,code.ilike.%${query}%`)
            .order('name')
            .limit(20);

        if (error) {
            console.error('Error searching suppliers:', error);
            throw error;
        }

        return data || [];
    }
}
