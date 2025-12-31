import React, { useState, useEffect } from 'react';
import { Expense, ExpenseCategory } from '@/types';
import { ExpenseService } from '@/services/expense.service';
import { Modal } from '@/components/Modal';
import { useAuth } from '@/contexts/AuthContext';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { id as localeId } from 'date-fns/locale';

interface ExpenseFormProps {
    expense: Expense | null;
    categories: ExpenseCategory[];
    onSuccess: () => void;
    onCancel: () => void;
}

const ExpenseForm: React.FC<ExpenseFormProps> = ({ expense, categories, onSuccess, onCancel }) => {
    const { user } = useAuth();
    const [formData, setFormData] = useState({
        category_id: '',
        amount: '',
        expense_date: format(new Date(), 'yyyy-MM-dd'),
        description: '',
        payment_method: 'CASH' as 'CASH' | 'TRANSFER',
        reference_number: '',
    });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (expense) {
            setFormData({
                category_id: expense.category_id || '',
                amount: expense.amount.toString(),
                expense_date: expense.expense_date,
                description: expense.description || '',
                payment_method: expense.payment_method,
                reference_number: expense.reference_number || '',
            });
        }
    }, [expense]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            const data = {
                ...formData,
                amount: parseFloat(formData.amount) || 0,
                category_id: formData.category_id || undefined,
            };

            if (expense) {
                await ExpenseService.updateExpense(expense.id, data);
            } else {
                await ExpenseService.createExpense(data, user?.id);
            }
            onSuccess();
        } catch (error) {
            console.error('Error saving expense:', error);
            alert('Gagal menyimpan biaya');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                    <label className="form-label">Tanggal *</label>
                    <input
                        type="date"
                        className="form-input"
                        value={formData.expense_date}
                        onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })}
                        required
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Kategori</label>
                    <select
                        className="form-select"
                        value={formData.category_id}
                        onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    >
                        <option value="">-- Pilih Kategori --</option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="form-group">
                    <label className="form-label">Jumlah (Rp) *</label>
                    <input
                        type="number"
                        className="form-input"
                        value={formData.amount}
                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                        placeholder="0"
                        min="0"
                        step="1000"
                        required
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Metode Pembayaran</label>
                    <select
                        className="form-select"
                        value={formData.payment_method}
                        onChange={(e) => setFormData({ ...formData, payment_method: e.target.value as 'CASH' | 'TRANSFER' })}
                    >
                        <option value="CASH">Cash</option>
                        <option value="TRANSFER">Transfer</option>
                    </select>
                </div>

                <div className="form-group">
                    <label className="form-label">No. Referensi/Kuitansi</label>
                    <input
                        type="text"
                        className="form-input"
                        value={formData.reference_number}
                        onChange={(e) => setFormData({ ...formData, reference_number: e.target.value })}
                        placeholder="Opsional"
                    />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Keterangan</label>
                    <textarea
                        className="form-input"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        rows={2}
                        placeholder="Deskripsi biaya..."
                    />
                </div>
            </div>

            <div className="form-actions" style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={onCancel}>
                    Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Menyimpan...' : expense ? 'Update' : 'Simpan'}
                </button>
            </div>
        </form>
    );
};

export const ExpensesPage: React.FC = () => {
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [categories, setCategories] = useState<ExpenseCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

    // Filters
    const [startDate, setStartDate] = useState(() => format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState(() => format(endOfMonth(new Date()), 'yyyy-MM-dd'));
    const [filterCategory, setFilterCategory] = useState('');
    const [filterPayment, setFilterPayment] = useState('');

    // Summary
    const [summary, setSummary] = useState<{
        totalExpenses: number;
        byCategory: Array<{ category: string; amount: number }>;
        count: number;
    } | null>(null);

    useEffect(() => {
        loadCategories();
        loadExpenses();
    }, []);

    const loadCategories = async () => {
        try {
            const data = await ExpenseService.getCategories();
            setCategories(data);
        } catch (error) {
            console.error('Failed to load categories:', error);
        }
    };

    const loadExpenses = async () => {
        setLoading(true);
        try {
            const filters: any = {};
            if (startDate) filters.startDate = new Date(startDate);
            if (endDate) filters.endDate = new Date(endDate);
            if (filterCategory) filters.categoryId = filterCategory;
            if (filterPayment) filters.paymentMethod = filterPayment;

            const data = await ExpenseService.getExpenses(filters);
            setExpenses(data);

            // Calculate summary
            const totalExpenses = data.reduce((sum, e) => sum + (e.amount || 0), 0);
            const categoryMap = new Map<string, number>();
            data.forEach((e) => {
                const catName = e.category?.name || 'Lain-lain';
                categoryMap.set(catName, (categoryMap.get(catName) || 0) + (e.amount || 0));
            });
            const byCategory = Array.from(categoryMap.entries())
                .map(([category, amount]) => ({ category, amount }))
                .sort((a, b) => b.amount - a.amount);

            setSummary({ totalExpenses, byCategory, count: data.length });
        } catch (error) {
            console.error('Failed to load expenses:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (expense: Expense) => {
        if (!confirm(`Hapus biaya "${expense.description || expense.expense_number}"?`)) return;

        try {
            await ExpenseService.deleteExpense(expense.id);
            loadExpenses();
            alert('Biaya berhasil dihapus');
        } catch (error) {
            console.error('Delete failed:', error);
            alert('Gagal menghapus biaya');
        }
    };

    const handleEdit = (expense: Expense) => {
        setEditingExpense(expense);
        setShowModal(true);
    };

    const handleAdd = () => {
        setEditingExpense(null);
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingExpense(null);
    };

    const handleSaveSuccess = () => {
        handleCloseModal();
        loadExpenses();
    };

    const handleFilter = () => {
        loadExpenses();
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">💸 Biaya Operasional</h1>
                <p className="page-subtitle">Catat dan kelola biaya operasional harian</p>
                <div className="page-actions">
                    <button className="btn btn-primary" onClick={handleAdd}>
                        ➕ Tambah Biaya
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            {summary && (
                <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                    <div className="stat-card" style={{ background: 'var(--color-bg-elevated)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
                        <div className="stat-label" style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>Total Biaya</div>
                        <div className="stat-value" style={{ fontSize: '1.5rem', fontWeight: '600', color: 'var(--color-error)' }}>
                            Rp {summary.totalExpenses.toLocaleString('id-ID')}
                        </div>
                    </div>
                    <div className="stat-card" style={{ background: 'var(--color-bg-elevated)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
                        <div className="stat-label" style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>Jumlah Transaksi</div>
                        <div className="stat-value" style={{ fontSize: '1.5rem', fontWeight: '600', color: 'var(--color-text-primary)' }}>
                            {summary.count}
                        </div>
                    </div>
                    {summary.byCategory.slice(0, 2).map((cat, idx) => (
                        <div key={idx} className="stat-card" style={{ background: 'var(--color-bg-elevated)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
                            <div className="stat-label" style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>{cat.category}</div>
                            <div className="stat-value" style={{ fontSize: '1.25rem', fontWeight: '600', color: 'var(--color-warning)' }}>
                                Rp {cat.amount.toLocaleString('id-ID')}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <div className="data-table-wrapper">
                <div className="table-toolbar" style={{ flexWrap: 'wrap' }}>
                    <div className="table-filters" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                        <div>
                            <label style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Dari</label>
                            <input
                                type="date"
                                className="form-input"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                style={{ width: '150px' }}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Sampai</label>
                            <input
                                type="date"
                                className="form-input"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                style={{ width: '150px' }}
                            />
                        </div>
                        <div>
                            <label style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Kategori</label>
                            <select
                                className="form-select"
                                value={filterCategory}
                                onChange={(e) => setFilterCategory(e.target.value)}
                                style={{ width: '150px' }}
                            >
                                <option value="">Semua</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>Pembayaran</label>
                            <select
                                className="form-select"
                                value={filterPayment}
                                onChange={(e) => setFilterPayment(e.target.value)}
                                style={{ width: '120px' }}
                            >
                                <option value="">Semua</option>
                                <option value="CASH">Cash</option>
                                <option value="TRANSFER">Transfer</option>
                            </select>
                        </div>
                        <button className="btn btn-primary" onClick={handleFilter} style={{ marginTop: '1rem' }}>
                            🔍 Filter
                        </button>
                        <button className="btn btn-secondary" onClick={loadExpenses} style={{ marginTop: '1rem' }}>
                            🔄 Refresh
                        </button>
                    </div>
                </div>

                <div className="table-container">
                    {loading ? (
                        <div className="empty-state">
                            <p>Loading...</p>
                        </div>
                    ) : expenses.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">💸</div>
                            <h3 className="empty-state-title">Belum Ada Biaya</h3>
                            <p className="empty-state-text">
                                Klik "Tambah Biaya" untuk mencatat biaya operasional
                            </p>
                        </div>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Tanggal</th>
                                    <th>No. Transaksi</th>
                                    <th>Kategori</th>
                                    <th>Keterangan</th>
                                    <th>Metode</th>
                                    <th style={{ textAlign: 'right' }}>Jumlah</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {expenses.map((expense) => (
                                    <tr key={expense.id}>
                                        <td>
                                            {format(new Date(expense.expense_date), 'dd MMM yyyy', { locale: localeId })}
                                        </td>
                                        <td>
                                            <strong>{expense.expense_number}</strong>
                                        </td>
                                        <td>
                                            <span className="badge badge-info">
                                                {expense.category?.name || 'Lain-lain'}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="text-muted">
                                                {expense.description || '-'}
                                            </span>
                                        </td>
                                        <td>
                                            {expense.payment_method === 'CASH' ? (
                                                <span className="badge badge-success">Cash</span>
                                            ) : (
                                                <span className="badge badge-warning">Transfer</span>
                                            )}
                                        </td>
                                        <td style={{ textAlign: 'right', fontWeight: '600', color: 'var(--color-error)' }}>
                                            Rp {expense.amount.toLocaleString('id-ID')}
                                        </td>
                                        <td>
                                            <div className="table-actions">
                                                <button
                                                    className="icon-btn"
                                                    onClick={() => handleEdit(expense)}
                                                    title="Edit"
                                                >
                                                    ✏️
                                                </button>
                                                <button
                                                    className="icon-btn danger"
                                                    onClick={() => handleDelete(expense)}
                                                    title="Hapus"
                                                >
                                                    🗑️
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr style={{ background: 'var(--color-bg-elevated)' }}>
                                    <td colSpan={5} style={{ textAlign: 'right', fontWeight: '600' }}>
                                        Total:
                                    </td>
                                    <td style={{ textAlign: 'right', fontWeight: '700', color: 'var(--color-error)', fontSize: '1.1rem' }}>
                                        Rp {summary?.totalExpenses.toLocaleString('id-ID') || 0}
                                    </td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        </table>
                    )}
                </div>

                <div
                    className="table-footer"
                    style={{
                        padding: '1rem',
                        borderTop: '1px solid var(--color-border)',
                        color: 'var(--color-text-secondary)',
                    }}
                >
                    Menampilkan {expenses.length} biaya dalam periode {format(new Date(startDate), 'dd MMM', { locale: localeId })} - {format(new Date(endDate), 'dd MMM yyyy', { locale: localeId })}
                </div>
            </div>

            {showModal && (
                <Modal
                    isOpen={showModal}
                    onClose={handleCloseModal}
                    title={editingExpense ? 'Edit Biaya' : 'Tambah Biaya Baru'}
                    size="lg"
                >
                    <ExpenseForm
                        expense={editingExpense}
                        categories={categories}
                        onSuccess={handleSaveSuccess}
                        onCancel={handleCloseModal}
                    />
                </Modal>
            )}
        </div>
    );
};
