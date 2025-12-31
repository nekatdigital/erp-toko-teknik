import { supabase } from '@/config/supabase';
import { Product, ProductSearchResult } from '@/types';

export class ProductService {
    /**
     * Search products by SKU, name, or category with full-text search
     */
    static async searchProducts(query: string): Promise<ProductSearchResult[]> {
        try {
            // If query is empty, return recent products
            if (!query.trim()) {
                const { data, error } = await supabase
                    .from('products')
                    .select(`
            *,
            category:categories(name),
            inventory(stock_offline, stock_online, min_stock)
          `)
                    .eq('is_active', true)
                    .order('created_at', { ascending: false })
                    .limit(20);

                if (error) throw error;
                return this.formatSearchResults(data || []);
            }

            // Full-text search
            const { data, error } = await supabase
                .from('products')
                .select(`
          *,
          category:categories(name),
          inventory(stock_offline, stock_online, min_stock)
        `)
                .or(`sku.ilike.%${query}%,name.ilike.%${query}%`)
                .eq('is_active', true)
                .order('name')
                .limit(50);

            if (error) throw error;
            return this.formatSearchResults(data || []);
        } catch (error) {
            console.error('Error searching products:', error);
            throw error;
        }
    }

    /**
     * Get product by ID with inventory info
     */
    static async getProductById(id: string): Promise<ProductSearchResult | null> {
        try {
            const { data, error } = await supabase
                .from('products')
                .select(`
          *,
          category:categories(name),
          inventory(stock_offline, stock_online, min_stock)
        `)
                .eq('id', id)
                .single();

            if (error) throw error;
            if (!data) return null;

            return this.formatSearchResult(data);
        } catch (error) {
            console.error('Error fetching product:', error);
            return null;
        }
    }

    /**
     * Get all products with inventory
     */
    static async getAllProducts(): Promise<ProductSearchResult[]> {
        try {
            const { data, error } = await supabase
                .from('products')
                .select(`
          *,
          category:categories(name),
          inventory(stock_offline, stock_online, min_stock)
        `)
                .eq('is_active', true)
                .order('name');

            if (error) throw error;
            return this.formatSearchResults(data || []);
        } catch (error) {
            console.error('Error fetching products:', error);
            return [];
        }
    }

    /**
     * Get products with low stock
     */
    static async getLowStockProducts(): Promise<ProductSearchResult[]> {
        try {
            const { data, error } = await supabase
                .from('products')
                .select(`
          *,
          category:categories(name),
          inventory!inner(stock_offline, stock_online, min_stock)
        `)
                .eq('is_active', true)
                .filter('inventory.stock_offline', 'lte', 'inventory.min_stock')
                .order('name');

            if (error) throw error;
            return this.formatSearchResults(data || []);
        } catch (error) {
            console.error('Error fetching low stock products:', error);
            return [];
        }
    }

    /**
     * Create new product with inventory record
     */
    static async createProduct(
        productData: Partial<Product>,
        initialStock: { offline: number; online: number } = { offline: 0, online: 0 }
    ): Promise<Product | null> {
        try {
            // Insert product
            const { data: product, error: productError } = await supabase
                .from('products')
                .insert({
                    sku: productData.sku,
                    name: productData.name,
                    description: productData.description,
                    category_id: productData.category_id,
                    unit: productData.unit || 'pcs',
                    price: productData.price,
                    is_active: true,
                })
                .select()
                .single();

            if (productError) throw productError;

            // Create inventory record
            const { error: inventoryError } = await supabase
                .from('inventory')
                .insert({
                    product_id: product.id,
                    stock_offline: initialStock.offline,
                    stock_online: initialStock.online,
                    min_stock: 5,
                });

            if (inventoryError) throw inventoryError;

            return product;
        } catch (error) {
            console.error('Error creating product:', error);
            throw error;
        }
    }

    /**
     * Update product
     */
    static async updateProduct(id: string, updates: Partial<Product>): Promise<boolean> {
        try {
            const { error } = await supabase
                .from('products')
                .update(updates)
                .eq('id', id);

            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error updating product:', error);
            return false;
        }
    }

    /**
     * Format search results with stock info
     */
    private static formatSearchResults(data: any[]): ProductSearchResult[] {
        return data.map(item => this.formatSearchResult(item));
    }

    private static formatSearchResult(item: any): ProductSearchResult {
        const inventory = Array.isArray(item.inventory) ? item.inventory[0] : item.inventory;
        const stockOffline = inventory?.stock_offline || 0;
        const minStock = inventory?.min_stock || 5;

        return {
            ...item,
            stock_offline: stockOffline,
            stock_online: inventory?.stock_online || 0,
            is_low_stock: stockOffline <= minStock,
        };
    }
}
