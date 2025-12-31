import { supabase } from '@/config/supabase';
import { format, startOfMonth, endOfMonth, startOfDay, endOfDay } from 'date-fns';

export class ReportsService {
    /**
     * Get sales summary for a date range
     */
    static async getSalesSummary(startDate: Date, endDate: Date) {
        try {
            const { data, error } = await supabase
                .from('transactions')
                .select('total_amount, payment_status, transaction_date, transaction_type')
                .gte('transaction_date', startDate.toISOString())
                .lte('transaction_date', endDate.toISOString())
                .order('transaction_date', { ascending: false });

            if (error) throw error;

            const transactions = data || [];
            const totalSales = transactions.reduce((sum, t) => sum + t.total_amount, 0);
            const cashSales = transactions
                .filter((t) => t.transaction_type === 'SALE_CASH')
                .reduce((sum, t) => sum + t.total_amount, 0);
            const creditSales = transactions
                .filter((t) => t.transaction_type === 'SALE_CREDIT')
                .reduce((sum, t) => sum + t.total_amount, 0);

            return {
                totalSales,
                cashSales,
                creditSales,
                transactionCount: transactions.length,
                transactions,
            };
        } catch (error) {
            console.error('Error fetching sales summary:', error);
            return {
                totalSales: 0,
                cashSales: 0,
                creditSales: 0,
                transactionCount: 0,
                transactions: [],
            };
        }
    }

    /**
     * Get sales data grouped by date for charts
     */
    static async getSalesByDate(startDate: Date, endDate: Date) {
        try {
            const { data, error } = await supabase
                .from('transactions')
                .select('total_amount, transaction_date, transaction_type')
                .gte('transaction_date', startDate.toISOString())
                .lte('transaction_date', endDate.toISOString())
                .order('transaction_date', { ascending: true });

            if (error) throw error;

            // Group by date
            const groupedData = (data || []).reduce((acc: any, transaction) => {
                const date = format(new Date(transaction.transaction_date), 'yyyy-MM-dd');
                if (!acc[date]) {
                    acc[date] = { date, total: 0, cash: 0, credit: 0, count: 0 };
                }
                acc[date].total += transaction.total_amount;
                acc[date].count += 1;
                if (transaction.transaction_type === 'SALE_CASH') {
                    acc[date].cash += transaction.total_amount;
                } else {
                    acc[date].credit += transaction.total_amount;
                }
                return acc;
            }, {});

            return Object.values(groupedData);
        } catch (error) {
            console.error('Error fetching sales by date:', error);
            return [];
        }
    }

    /**
     * Get top selling products
     */
    static async getTopProducts(limit = 10, startDate?: Date, endDate?: Date) {
        try {
            let query = supabase
                .from('transaction_items')
                .select('product_id, product_name, sku, quantity, unit_price, subtotal');

            if (startDate && endDate) {
                const { data: transactions } = await supabase
                    .from('transactions')
                    .select('id')
                    .gte('transaction_date', startDate.toISOString())
                    .lte('transaction_date', endDate.toISOString());

                const transactionIds = (transactions || []).map((t) => t.id);
                query = query.in('transaction_id', transactionIds);
            }

            const { data, error } = await query;
            if (error) throw error;

            // Group by product and aggregate
            const productStats = (data || []).reduce((acc: any, item) => {
                if (!acc[item.product_id]) {
                    acc[item.product_id] = {
                        productId: item.product_id,
                        productName: item.product_name,
                        sku: item.sku,
                        totalQuantity: 0,
                        totalRevenue: 0,
                        transactionCount: 0,
                    };
                }
                acc[item.product_id].totalQuantity += item.quantity;
                acc[item.product_id].totalRevenue += item.subtotal;
                acc[item.product_id].transactionCount += 1;
                return acc;
            }, {});

            // Sort by revenue and get top N
            return Object.values(productStats)
                .sort((a: any, b: any) => b.totalRevenue - a.totalRevenue)
                .slice(0, limit);
        } catch (error) {
            console.error('Error fetching top products:', error);
            return [];
        }
    }

    /**
     * Get dashboard summary (today, this month, all time)
     */
    static async getDashboardSummary() {
        try {
            const now = new Date();
            const todayStart = startOfDay(now);
            const todayEnd = endOfDay(now);
            const monthStart = startOfMonth(now);
            const monthEnd = endOfMonth(now);

            // Today's sales
            const today = await this.getSalesSummary(todayStart, todayEnd);

            // This month's sales
            const thisMonth = await this.getSalesSummary(monthStart, monthEnd);

            // Get low stock products - use a simpler query
            // Note: PostgREST doesn't support column-to-column comparison in filters
            // We'll fetch and filter in JavaScript instead
            const { data: allProducts, error: stockError } = await supabase
                .from('products')
                .select(`
                    *,
                    inventory(stock_offline, stock_online, min_stock)
                `)
                .eq('is_active', true);

            if (stockError) throw stockError;

            // Filter products where stock_offline <= min_stock
            const lowStock = (allProducts || []).filter(
                (p: any) => p.inventory && p.inventory.stock_offline <= p.inventory.min_stock
            ).slice(0, 10);

            // Get recent transactions
            const { data: recentTransactions, error: txError } = await supabase
                .from('transactions')
                .select(`
                    *,
                    customer:customers(name, code)
                `)
                .order('transaction_date', { ascending: false })
                .limit(10);

            if (txError) throw txError;

            return {
                today,
                thisMonth,
                lowStockProducts: lowStock || [],
                recentTransactions: recentTransactions || [],
            };
        } catch (error) {
            console.error('Error fetching dashboard summary:', error);
            return {
                today: { totalSales: 0, transactionCount: 0 },
                thisMonth: { totalSales: 0, transactionCount: 0 },
                lowStockProducts: [],
                recentTransactions: [],
            };
        }
    }

    /**
     * Get outstanding receivables (unpaid invoices)
     */
    static async getOutstandingReceivables() {
        try {
            const { data, error } = await supabase
                .from('invoices')
                .select(`
                    *,
                    customer:customers(name, code, phone)
                `)
                .in('payment_status', ['UNPAID', 'PARTIAL'])
                .order('due_date', { ascending: true });

            if (error) throw error;

            const totalOutstanding = (data || []).reduce(
                (sum, invoice) => sum + (invoice.total_amount - invoice.paid_amount),
                0
            );

            return {
                invoices: data || [],
                totalOutstanding,
                count: (data || []).length,
            };
        } catch (error) {
            console.error('Error fetching outstanding receivables:', error);
            return {
                invoices: [],
                totalOutstanding: 0,
                count: 0,
            };
        }
    }

    /**
     * Get sales grouped by customer for ranking
     */
    static async getSalesByCustomer(startDate: Date, endDate: Date, limit = 10) {
        try {
            const { data, error } = await supabase
                .from('transactions')
                .select(`
                    total_amount,
                    transaction_type,
                    customer:customers(id, name, code)
                `)
                .gte('transaction_date', startDate.toISOString())
                .lte('transaction_date', endDate.toISOString());

            if (error) throw error;

            // Group by customer
            const customerStats = (data || []).reduce((acc: any, tx) => {
                const customer = Array.isArray(tx.customer) ? tx.customer[0] : tx.customer;
                if (!customer) return acc;

                const customerId = customer.id;
                if (!acc[customerId]) {
                    acc[customerId] = {
                        customerId,
                        customerName: customer.name,
                        customerCode: customer.code,
                        totalSales: 0,
                        transactionCount: 0,
                        cashSales: 0,
                        creditSales: 0,
                    };
                }
                acc[customerId].totalSales += tx.total_amount;
                acc[customerId].transactionCount += 1;
                if (tx.transaction_type === 'SALE_CASH') {
                    acc[customerId].cashSales += tx.total_amount;
                } else {
                    acc[customerId].creditSales += tx.total_amount;
                }
                return acc;
            }, {});

            return Object.values(customerStats)
                .sort((a: any, b: any) => b.totalSales - a.totalSales)
                .slice(0, limit);
        } catch (error) {
            console.error('Error fetching sales by customer:', error);
            return [];
        }
    }

    /**
     * Get sales grouped by product category
     */
    static async getSalesByCategory(startDate: Date, endDate: Date) {
        try {
            // Get transaction IDs in date range
            const { data: transactions } = await supabase
                .from('transactions')
                .select('id')
                .gte('transaction_date', startDate.toISOString())
                .lte('transaction_date', endDate.toISOString());

            const transactionIds = (transactions || []).map((t) => t.id);

            if (transactionIds.length === 0) return [];

            // Get transaction items with products
            const { data: items, error } = await supabase
                .from('transaction_items')
                .select(`
                    subtotal,
                    quantity,
                    product_id
                `)
                .in('transaction_id', transactionIds);

            if (error) throw error;

            // Get products with categories
            const productIds = [...new Set((items || []).map(i => i.product_id))];
            const { data: products } = await supabase
                .from('products')
                .select(`
                    id,
                    category:categories(id, name)
                `)
                .in('id', productIds);

            // Create a product -> category map
            const productCategoryMap = (products || []).reduce((acc: any, p) => {
                const category = Array.isArray(p.category) ? p.category[0] : p.category;
                acc[p.id] = category || { id: 'unknown', name: 'Uncategorized' };
                return acc;
            }, {});

            // Group by category
            const categoryStats = (items || []).reduce((acc: any, item) => {
                const category = productCategoryMap[item.product_id] || { id: 'unknown', name: 'Uncategorized' };
                const categoryId = category.id;

                if (!acc[categoryId]) {
                    acc[categoryId] = {
                        categoryId,
                        categoryName: category.name,
                        totalSales: 0,
                        totalQuantity: 0,
                        itemCount: 0,
                    };
                }
                acc[categoryId].totalSales += item.subtotal;
                acc[categoryId].totalQuantity += item.quantity;
                acc[categoryId].itemCount += 1;
                return acc;
            }, {});

            return Object.values(categoryStats)
                .sort((a: any, b: any) => b.totalSales - a.totalSales);
        } catch (error) {
            console.error('Error fetching sales by category:', error);
            return [];
        }
    }

    /**
     * Get receivables aging report with buckets
     */
    static async getReceivablesAging() {
        try {
            const { data, error } = await supabase
                .from('invoices')
                .select(`
                    *,
                    customer:customers(id, name, code, phone)
                `)
                .in('payment_status', ['UNPAID', 'PARTIAL']);

            if (error) throw error;

            const now = new Date();
            const aging = {
                current: { label: '0-30 days', amount: 0, count: 0, invoices: [] as any[] },
                days31_60: { label: '31-60 days', amount: 0, count: 0, invoices: [] as any[] },
                days61_90: { label: '61-90 days', amount: 0, count: 0, invoices: [] as any[] },
                over90: { label: '> 90 days', amount: 0, count: 0, invoices: [] as any[] },
            };

            (data || []).forEach((invoice) => {
                const dueDate = new Date(invoice.due_date || invoice.invoice_date);
                const daysOverdue = Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));
                const outstanding = invoice.total_amount - invoice.paid_amount;

                let bucket: keyof typeof aging;
                if (daysOverdue <= 30) {
                    bucket = 'current';
                } else if (daysOverdue <= 60) {
                    bucket = 'days31_60';
                } else if (daysOverdue <= 90) {
                    bucket = 'days61_90';
                } else {
                    bucket = 'over90';
                }

                aging[bucket].amount += outstanding;
                aging[bucket].count += 1;
                aging[bucket].invoices.push({
                    ...invoice,
                    daysOverdue,
                    outstanding,
                });
            });

            const totalOutstanding = Object.values(aging).reduce((sum, b) => sum + b.amount, 0);

            return {
                aging,
                totalOutstanding,
                totalCount: (data || []).length,
            };
        } catch (error) {
            console.error('Error fetching receivables aging:', error);
            return {
                aging: {
                    current: { label: '0-30 days', amount: 0, count: 0, invoices: [] },
                    days31_60: { label: '31-60 days', amount: 0, count: 0, invoices: [] },
                    days61_90: { label: '61-90 days', amount: 0, count: 0, invoices: [] },
                    over90: { label: '> 90 days', amount: 0, count: 0, invoices: [] },
                },
                totalOutstanding: 0,
                totalCount: 0,
            };
        }
    }

    /**
     * Get purchase history for a specific customer
     */
    static async getCustomerPurchaseHistory(customerId: string, limit = 50) {
        try {
            const { data, error } = await supabase
                .from('transactions')
                .select(`
                    *,
                    items:transaction_items(*)
                `)
                .eq('customer_id', customerId)
                .order('transaction_date', { ascending: false })
                .limit(limit);

            if (error) throw error;

            return data || [];
        } catch (error) {
            console.error('Error fetching customer purchase history:', error);
            return [];
        }
    }

    // ========================================================================
    // PROFIT & LOSS REPORT
    // ========================================================================

    /**
     * Get comprehensive Profit & Loss report
     * Formula: Net Profit = Revenue - HPP (COGS) - Expenses
     */
    static async getProfitLossReport(startDate: Date, endDate: Date): Promise<{
        period: { startDate: string; endDate: string };
        revenue: {
            totalSales: number;
            cashSales: number;
            creditSales: number;
            transactionCount: number;
        };
        costOfGoodsSold: {
            totalCOGS: number;
            ownedCOGS: number;
            consignmentCOGS: number;
        };
        grossProfit: number;
        grossMarginPercent: number;
        expenses: {
            totalExpenses: number;
            byCategory: Array<{ category: string; amount: number }>;
        };
        netProfit: number;
        netMarginPercent: number;
        dailyBreakdown: Array<{
            date: string;
            revenue: number;
            cogs: number;
            expenses: number;
            profit: number;
        }>;
    }> {
        try {
            const startStr = format(startDate, 'yyyy-MM-dd');
            const endStr = format(endDate, 'yyyy-MM-dd');

            // ================================================================
            // 1. FETCH REVENUE & COGS FROM TRANSACTIONS
            // ================================================================
            const { data: transactions, error: txError } = await supabase
                .from('transactions')
                .select(`
                    transaction_date,
                    transaction_type,
                    total_amount,
                    total_cost,
                    payment_status
                `)
                .in('transaction_type', ['SALE_CASH', 'SALE_CREDIT'])
                .gte('transaction_date', `${startStr}T00:00:00`)
                .lte('transaction_date', `${endStr}T23:59:59`);

            if (txError) throw txError;

            // Calculate revenue totals
            const txData = transactions || [];
            const totalSales = txData.reduce((sum, t) => sum + (t.total_amount || 0), 0);
            const cashSales = txData
                .filter(t => t.transaction_type === 'SALE_CASH')
                .reduce((sum, t) => sum + (t.total_amount || 0), 0);
            const creditSales = txData
                .filter(t => t.transaction_type === 'SALE_CREDIT')
                .reduce((sum, t) => sum + (t.total_amount || 0), 0);
            const transactionCount = txData.length;

            // Calculate COGS from transaction total_cost
            const totalCOGS = txData.reduce((sum, t) => sum + (t.total_cost || 0), 0);

            // ================================================================
            // 2. FETCH COGS BREAKDOWN BY OWNERSHIP TYPE
            // ================================================================
            const { data: transactionIds } = await supabase
                .from('transactions')
                .select('id')
                .in('transaction_type', ['SALE_CASH', 'SALE_CREDIT'])
                .gte('transaction_date', `${startStr}T00:00:00`)
                .lte('transaction_date', `${endStr}T23:59:59`);

            let ownedCOGS = 0;
            let consignmentCOGS = 0;

            if (transactionIds && transactionIds.length > 0) {
                const txIds = transactionIds.map(t => t.id);

                const { data: items } = await supabase
                    .from('transaction_items')
                    .select('quantity, cost_price, ownership_type')
                    .in('transaction_id', txIds);

                if (items) {
                    items.forEach(item => {
                        const itemCost = (item.quantity || 0) * (item.cost_price || 0);
                        if (item.ownership_type === 'CONSIGNMENT') {
                            consignmentCOGS += itemCost;
                        } else {
                            ownedCOGS += itemCost;
                        }
                    });
                }
            }

            // ================================================================
            // 3. FETCH EXPENSES
            // ================================================================
            const { data: expenses, error: expError } = await supabase
                .from('expenses')
                .select(`
                    amount,
                    expense_date,
                    category:expense_categories(name)
                `)
                .gte('expense_date', startStr)
                .lte('expense_date', endStr);

            if (expError) throw expError;

            const expData = expenses || [];
            const totalExpenses = expData.reduce((sum, e) => sum + (e.amount || 0), 0);

            // Group expenses by category
            const categoryMap = new Map<string, number>();
            expData.forEach(e => {
                const catName = (e.category as any)?.name || 'Lain-lain';
                categoryMap.set(catName, (categoryMap.get(catName) || 0) + (e.amount || 0));
            });
            const byCategory = Array.from(categoryMap.entries())
                .map(([category, amount]) => ({ category, amount }))
                .sort((a, b) => b.amount - a.amount);

            // ================================================================
            // 4. CALCULATE PROFITS
            // ================================================================
            const grossProfit = totalSales - totalCOGS;
            const grossMarginPercent = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;
            const netProfit = grossProfit - totalExpenses;
            const netMarginPercent = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;

            // ================================================================
            // 5. DAILY BREAKDOWN
            // ================================================================
            const dailyMap = new Map<string, { revenue: number; cogs: number; expenses: number }>();

            // Add revenue and COGS by date
            txData.forEach(t => {
                const date = format(new Date(t.transaction_date), 'yyyy-MM-dd');
                const current = dailyMap.get(date) || { revenue: 0, cogs: 0, expenses: 0 };
                dailyMap.set(date, {
                    ...current,
                    revenue: current.revenue + (t.total_amount || 0),
                    cogs: current.cogs + (t.total_cost || 0),
                });
            });

            // Add expenses by date
            expData.forEach(e => {
                const date = e.expense_date;
                const current = dailyMap.get(date) || { revenue: 0, cogs: 0, expenses: 0 };
                dailyMap.set(date, {
                    ...current,
                    expenses: current.expenses + (e.amount || 0),
                });
            });

            const dailyBreakdown = Array.from(dailyMap.entries())
                .map(([date, data]) => ({
                    date,
                    revenue: data.revenue,
                    cogs: data.cogs,
                    expenses: data.expenses,
                    profit: data.revenue - data.cogs - data.expenses,
                }))
                .sort((a, b) => a.date.localeCompare(b.date));

            // ================================================================
            // 6. RETURN COMPREHENSIVE REPORT
            // ================================================================
            return {
                period: {
                    startDate: startStr,
                    endDate: endStr,
                },
                revenue: {
                    totalSales,
                    cashSales,
                    creditSales,
                    transactionCount,
                },
                costOfGoodsSold: {
                    totalCOGS,
                    ownedCOGS,
                    consignmentCOGS,
                },
                grossProfit,
                grossMarginPercent,
                expenses: {
                    totalExpenses,
                    byCategory,
                },
                netProfit,
                netMarginPercent,
                dailyBreakdown,
            };
        } catch (error) {
            console.error('Error generating P&L report:', error);
            return {
                period: { startDate: format(startDate, 'yyyy-MM-dd'), endDate: format(endDate, 'yyyy-MM-dd') },
                revenue: { totalSales: 0, cashSales: 0, creditSales: 0, transactionCount: 0 },
                costOfGoodsSold: { totalCOGS: 0, ownedCOGS: 0, consignmentCOGS: 0 },
                grossProfit: 0,
                grossMarginPercent: 0,
                expenses: { totalExpenses: 0, byCategory: [] },
                netProfit: 0,
                netMarginPercent: 0,
                dailyBreakdown: [],
            };
        }
    }

    /**
     * Get consignment payables summary (debt to suppliers)
     */
    static async getConsignmentPayablesSummary(): Promise<{
        totalUnpaid: number;
        bySupplier: Array<{ supplierId: string; supplierName: string; amount: number; count: number }>;
    }> {
        try {
            const { data, error } = await supabase
                .from('consignment_payables')
                .select(`
                    total_amount,
                    paid_amount,
                    payment_status,
                    supplier:suppliers(id, name)
                `)
                .eq('payment_status', 'UNPAID');

            if (error) throw error;

            const payables = data || [];
            const totalUnpaid = payables.reduce((sum, p) => sum + ((p.total_amount || 0) - (p.paid_amount || 0)), 0);

            // Group by supplier
            const supplierMap = new Map<string, { name: string; amount: number; count: number }>();
            payables.forEach(p => {
                const supplier = p.supplier as any;
                if (supplier) {
                    const current = supplierMap.get(supplier.id) || { name: supplier.name, amount: 0, count: 0 };
                    supplierMap.set(supplier.id, {
                        name: supplier.name,
                        amount: current.amount + ((p.total_amount || 0) - (p.paid_amount || 0)),
                        count: current.count + 1,
                    });
                }
            });

            const bySupplier = Array.from(supplierMap.entries())
                .map(([supplierId, data]) => ({
                    supplierId,
                    supplierName: data.name,
                    amount: data.amount,
                    count: data.count,
                }))
                .sort((a, b) => b.amount - a.amount);

            return { totalUnpaid, bySupplier };
        } catch (error) {
            console.error('Error fetching consignment payables summary:', error);
            return { totalUnpaid: 0, bySupplier: [] };
        }
    }
}
