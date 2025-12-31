import { supabase } from '@/config/supabase';
import { Expense, ExpenseCategory } from '@/types';
import { format } from 'date-fns';

// ============================================================================
// EXPENSE SERVICE - CRUD operations for operational expenses
// ============================================================================

export class ExpenseService {
    // ========================================================================
    // EXPENSE CATEGORIES
    // ========================================================================

    // Get all expense categories
    static async getCategories(activeOnly = true): Promise<ExpenseCategory[]> {
        let query = supabase
            .from('expense_categories')
            .select('*')
            .order('name');

        if (activeOnly) {
            query = query.eq('is_active', true);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error fetching expense categories:', error);
            throw error;
        }

        return data || [];
    }

    // ========================================================================
    // EXPENSES CRUD
    // ========================================================================

    // Get expenses with filters
    static async getExpenses(filters?: {
        startDate?: Date;
        endDate?: Date;
        categoryId?: string;
        paymentMethod?: 'CASH' | 'TRANSFER';
    }, limit = 100): Promise<Expense[]> {
        let query = supabase
            .from('expenses')
            .select(`
                *,
                category:expense_categories(*),
                user:user_profiles(*)
            `)
            .order('expense_date', { ascending: false })
            .order('created_at', { ascending: false })
            .limit(limit);

        if (filters?.startDate) {
            query = query.gte('expense_date', format(filters.startDate, 'yyyy-MM-dd'));
        }

        if (filters?.endDate) {
            query = query.lte('expense_date', format(filters.endDate, 'yyyy-MM-dd'));
        }

        if (filters?.categoryId) {
            query = query.eq('category_id', filters.categoryId);
        }

        if (filters?.paymentMethod) {
            query = query.eq('payment_method', filters.paymentMethod);
        }

        const { data, error } = await query;

        if (error) {
            console.error('Error fetching expenses:', error);
            throw error;
        }

        return data || [];
    }

    // Get expense by ID
    static async getExpenseById(id: string): Promise<Expense | null> {
        const { data, error } = await supabase
            .from('expenses')
            .select(`
                *,
                category:expense_categories(*),
                user:user_profiles(*)
            `)
            .eq('id', id)
            .single();

        if (error) {
            if (error.code === 'PGRST116') return null;
            console.error('Error fetching expense:', error);
            throw error;
        }

        return data;
    }

    // Create new expense
    static async createExpense(expense: Partial<Expense>, userId?: string): Promise<Expense> {
        // Generate expense number if not provided
        if (!expense.expense_number) {
            expense.expense_number = await this.generateExpenseNumber();
        }

        if (userId) {
            expense.created_by = userId;
        }

        const { data, error } = await supabase
            .from('expenses')
            .insert([expense])
            .select(`
                *,
                category:expense_categories(*),
                user:user_profiles(*)
            `)
            .single();

        if (error) {
            console.error('Error creating expense:', error);
            throw error;
        }

        return data;
    }

    // Update expense
    static async updateExpense(id: string, updates: Partial<Expense>): Promise<Expense> {
        const { data, error } = await supabase
            .from('expenses')
            .update(updates)
            .eq('id', id)
            .select(`
                *,
                category:expense_categories(*),
                user:user_profiles(*)
            `)
            .single();

        if (error) {
            console.error('Error updating expense:', error);
            throw error;
        }

        return data;
    }

    // Delete expense
    static async deleteExpense(id: string): Promise<boolean> {
        const { error } = await supabase
            .from('expenses')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Error deleting expense:', error);
            throw error;
        }

        return true;
    }

    // Generate expense number
    static async generateExpenseNumber(): Promise<string> {
        const today = new Date();
        const prefix = `EXP-${format(today, 'yyyyMMdd')}`;

        const { data } = await supabase
            .from('expenses')
            .select('expense_number')
            .like('expense_number', `${prefix}%`)
            .order('expense_number', { ascending: false })
            .limit(1);

        let nextNumber = 1;
        if (data && data.length > 0) {
            const lastNumber = data[0].expense_number;
            const match = lastNumber.match(/-(\d+)$/);
            if (match) {
                nextNumber = parseInt(match[1], 10) + 1;
            }
        }

        return `${prefix}-${nextNumber.toString().padStart(3, '0')}`;
    }

    // ========================================================================
    // REPORTING
    // ========================================================================

    // Get daily expense summary
    static async getDailySummary(date: Date): Promise<{
        totalExpenses: number;
        byCategory: Array<{ category: string; amount: number }>;
        count: number;
    }> {
        const dateStr = format(date, 'yyyy-MM-dd');

        const { data, error } = await supabase
            .from('expenses')
            .select(`
                amount,
                category:expense_categories(name)
            `)
            .eq('expense_date', dateStr);

        if (error) {
            console.error('Error fetching daily summary:', error);
            throw error;
        }

        const expenses = data || [];
        const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

        // Group by category
        const categoryMap = new Map<string, number>();
        expenses.forEach((e) => {
            const catName = (e.category as any)?.name || 'Lain-lain';
            categoryMap.set(catName, (categoryMap.get(catName) || 0) + (e.amount || 0));
        });

        const byCategory = Array.from(categoryMap.entries()).map(([category, amount]) => ({
            category,
            amount,
        }));

        return {
            totalExpenses,
            byCategory,
            count: expenses.length,
        };
    }

    // Get monthly expense summary
    static async getMonthlySummary(year: number, month: number): Promise<{
        totalExpenses: number;
        byCategory: Array<{ category: string; amount: number; count: number }>;
        dailyTotals: Array<{ date: string; amount: number }>;
    }> {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);

        const { data, error } = await supabase
            .from('expenses')
            .select(`
                amount,
                expense_date,
                category:expense_categories(name)
            `)
            .gte('expense_date', format(startDate, 'yyyy-MM-dd'))
            .lte('expense_date', format(endDate, 'yyyy-MM-dd'));

        if (error) {
            console.error('Error fetching monthly summary:', error);
            throw error;
        }

        const expenses = data || [];
        const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

        // Group by category
        const categoryMap = new Map<string, { amount: number; count: number }>();
        expenses.forEach((e) => {
            const catName = (e.category as any)?.name || 'Lain-lain';
            const current = categoryMap.get(catName) || { amount: 0, count: 0 };
            categoryMap.set(catName, {
                amount: current.amount + (e.amount || 0),
                count: current.count + 1,
            });
        });

        const byCategory = Array.from(categoryMap.entries())
            .map(([category, data]) => ({
                category,
                amount: data.amount,
                count: data.count,
            }))
            .sort((a, b) => b.amount - a.amount);

        // Group by date
        const dateMap = new Map<string, number>();
        expenses.forEach((e) => {
            const date = e.expense_date;
            dateMap.set(date, (dateMap.get(date) || 0) + (e.amount || 0));
        });

        const dailyTotals = Array.from(dateMap.entries())
            .map(([date, amount]) => ({ date, amount }))
            .sort((a, b) => a.date.localeCompare(b.date));

        return {
            totalExpenses,
            byCategory,
            dailyTotals,
        };
    }

    // Get cash flow summary (sales vs expenses)
    static async getCashFlowSummary(startDate: Date, endDate: Date): Promise<{
        totalSales: number;
        totalExpenses: number;
        netCashFlow: number;
        dailyData: Array<{ date: string; sales: number; expenses: number; net: number }>;
    }> {
        const start = format(startDate, 'yyyy-MM-dd');
        const end = format(endDate, 'yyyy-MM-dd');

        // Get expenses
        const { data: expenseData } = await supabase
            .from('expenses')
            .select('expense_date, amount')
            .gte('expense_date', start)
            .lte('expense_date', end);

        // Get cash sales
        const { data: salesData } = await supabase
            .from('transactions')
            .select('transaction_date, total_amount')
            .eq('transaction_type', 'SALE_CASH')
            .eq('payment_status', 'PAID')
            .gte('transaction_date', `${start}T00:00:00`)
            .lte('transaction_date', `${end}T23:59:59`);

        const expenses = expenseData || [];
        const sales = salesData || [];

        // Aggregate by date
        const dateMap = new Map<string, { sales: number; expenses: number }>();

        sales.forEach((s) => {
            const date = format(new Date(s.transaction_date), 'yyyy-MM-dd');
            const current = dateMap.get(date) || { sales: 0, expenses: 0 };
            dateMap.set(date, { ...current, sales: current.sales + (s.total_amount || 0) });
        });

        expenses.forEach((e) => {
            const date = e.expense_date;
            const current = dateMap.get(date) || { sales: 0, expenses: 0 };
            dateMap.set(date, { ...current, expenses: current.expenses + (e.amount || 0) });
        });

        const dailyData = Array.from(dateMap.entries())
            .map(([date, data]) => ({
                date,
                sales: data.sales,
                expenses: data.expenses,
                net: data.sales - data.expenses,
            }))
            .sort((a, b) => a.date.localeCompare(b.date));

        const totalSales = dailyData.reduce((sum, d) => sum + d.sales, 0);
        const totalExpenses = dailyData.reduce((sum, d) => sum + d.expenses, 0);

        return {
            totalSales,
            totalExpenses,
            netCashFlow: totalSales - totalExpenses,
            dailyData,
        };
    }
}
