import React, { useState, useEffect } from 'react';
import { Supplier } from '@/types';
import { SupplierService } from '@/services/supplier.service';
import { Modal } from '@/components/Modal';

interface SupplierFormProps {
    supplier: Supplier | null;
    onSuccess: () => void;
    onCancel: () => void;
}

const SupplierForm: React.FC<SupplierFormProps> = ({ supplier, onSuccess, onCancel }) => {
    const [formData, setFormData] = useState({
        code: '',
        name: '',
        phone: '',
        address: '',
        contact_person: '',
        email: '',
        payment_type: 'CASH' as 'CASH' | 'CREDIT',
        payment_term_days: 0,
        bank_name: '',
        bank_account: '',
        bank_account_name: '',
        notes: '',
    });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (supplier) {
            setFormData({
                code: supplier.code,
                name: supplier.name,
                phone: supplier.phone || '',
                address: supplier.address || '',
                contact_person: supplier.contact_person || '',
                email: supplier.email || '',
                payment_type: supplier.payment_type,
                payment_term_days: supplier.payment_term_days,
                bank_name: supplier.bank_name || '',
                bank_account: supplier.bank_account || '',
                bank_account_name: supplier.bank_account_name || '',
                notes: supplier.notes || '',
            });
        }
    }, [supplier]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);

        try {
            if (supplier) {
                await SupplierService.updateSupplier(supplier.id, formData);
            } else {
                await SupplierService.createSupplier(formData);
            }
            onSuccess();
        } catch (error) {
            console.error('Error saving supplier:', error);
            alert('Gagal menyimpan supplier');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                    <label className="form-label">Kode Supplier</label>
                    <input
                        type="text"
                        className="form-input"
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                        placeholder="Auto-generated jika kosong"
                        disabled={!!supplier}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Nama Supplier *</label>
                    <input
                        type="text"
                        className="form-input"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Contact Person</label>
                    <input
                        type="text"
                        className="form-input"
                        value={formData.contact_person}
                        onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Telepon</label>
                    <input
                        type="tel"
                        className="form-input"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Email</label>
                    <input
                        type="email"
                        className="form-input"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Tipe Pembayaran</label>
                    <select
                        className="form-select"
                        value={formData.payment_type}
                        onChange={(e) => setFormData({ ...formData, payment_type: e.target.value as 'CASH' | 'CREDIT' })}
                    >
                        <option value="CASH">Cash</option>
                        <option value="CREDIT">Credit</option>
                    </select>
                </div>

                {formData.payment_type === 'CREDIT' && (
                    <div className="form-group">
                        <label className="form-label">Term Pembayaran (Hari)</label>
                        <input
                            type="number"
                            className="form-input"
                            value={formData.payment_term_days}
                            onChange={(e) => setFormData({ ...formData, payment_term_days: parseInt(e.target.value) || 0 })}
                            min="0"
                        />
                    </div>
                )}

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Alamat</label>
                    <textarea
                        className="form-input"
                        value={formData.address}
                        onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        rows={2}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Nama Bank</label>
                    <input
                        type="text"
                        className="form-input"
                        value={formData.bank_name}
                        onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">No. Rekening</label>
                    <input
                        type="text"
                        className="form-input"
                        value={formData.bank_account}
                        onChange={(e) => setFormData({ ...formData, bank_account: e.target.value })}
                    />
                </div>

                <div className="form-group">
                    <label className="form-label">Atas Nama Rekening</label>
                    <input
                        type="text"
                        className="form-input"
                        value={formData.bank_account_name}
                        onChange={(e) => setFormData({ ...formData, bank_account_name: e.target.value })}
                    />
                </div>

                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Catatan</label>
                    <textarea
                        className="form-input"
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        rows={2}
                    />
                </div>
            </div>

            <div className="form-actions" style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={onCancel}>
                    Batal
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Menyimpan...' : supplier ? 'Update' : 'Simpan'}
                </button>
            </div>
        </form>
    );
};

export const SuppliersPage: React.FC = () => {
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<string>('');
    const [showModal, setShowModal] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

    useEffect(() => {
        loadSuppliers();
    }, []);

    const loadSuppliers = async () => {
        setLoading(true);
        try {
            const data = await SupplierService.getSuppliers(false);
            setSuppliers(data);
        } catch (error) {
            console.error('Failed to load suppliers:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async () => {
        if (!searchQuery.trim()) {
            loadSuppliers();
            return;
        }

        setLoading(true);
        try {
            const data = await SupplierService.searchSuppliers(searchQuery);
            setSuppliers(data);
        } catch (error) {
            console.error('Search failed:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (supplier: Supplier) => {
        if (!confirm(`Hapus supplier "${supplier.name}"?`)) return;

        try {
            await SupplierService.deleteSupplier(supplier.id);
            loadSuppliers();
            alert('Supplier berhasil dihapus');
        } catch (error) {
            console.error('Delete failed:', error);
            alert('Gagal menghapus supplier');
        }
    };

    const handleEdit = (supplier: Supplier) => {
        setEditingSupplier(supplier);
        setShowModal(true);
    };

    const handleAdd = () => {
        setEditingSupplier(null);
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingSupplier(null);
    };

    const handleSaveSuccess = () => {
        handleCloseModal();
        loadSuppliers();
    };

    const filteredSuppliers = suppliers.filter((s) => {
        if (filterType && s.payment_type !== filterType) return false;
        return true;
    });

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">🏭 Suppliers</h1>
                <p className="page-subtitle">Kelola data supplier dan vendor</p>
                <div className="page-actions">
                    <button className="btn btn-primary" onClick={handleAdd}>
                        ➕ Tambah Supplier
                    </button>
                </div>
            </div>

            <div className="data-table-wrapper">
                <div className="table-toolbar">
                    <div className="table-search">
                        <span className="table-search-icon">🔍</span>
                        <input
                            type="text"
                            className="form-input"
                            placeholder="Cari berdasarkan kode atau nama..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSearch();
                            }}
                        />
                    </div>
                    <div className="table-filters">
                        <select
                            className="form-select filter-select"
                            value={filterType}
                            onChange={(e) => setFilterType(e.target.value)}
                        >
                            <option value="">Semua Tipe</option>
                            <option value="CASH">Cash</option>
                            <option value="CREDIT">Credit</option>
                        </select>
                        <button className="btn btn-secondary" onClick={loadSuppliers}>
                            🔄 Refresh
                        </button>
                    </div>
                </div>

                <div className="table-container">
                    {loading ? (
                        <div className="empty-state">
                            <p>Loading...</p>
                        </div>
                    ) : filteredSuppliers.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">🏭</div>
                            <h3 className="empty-state-title">Belum Ada Supplier</h3>
                            <p className="empty-state-text">
                                {searchQuery
                                    ? 'Coba kata kunci lain'
                                    : 'Klik "Tambah Supplier" untuk menambah supplier baru'}
                            </p>
                        </div>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Kode</th>
                                    <th>Nama</th>
                                    <th>Contact Person</th>
                                    <th>Telepon</th>
                                    <th>Tipe</th>
                                    <th>Term (Hari)</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSuppliers.map((supplier) => (
                                    <tr key={supplier.id}>
                                        <td>
                                            <strong>{supplier.code}</strong>
                                        </td>
                                        <td>{supplier.name}</td>
                                        <td>
                                            <span className="text-muted">
                                                {supplier.contact_person || '-'}
                                            </span>
                                        </td>
                                        <td>
                                            <span className="text-muted">
                                                {supplier.phone || '-'}
                                            </span>
                                        </td>
                                        <td>
                                            {supplier.payment_type === 'CASH' ? (
                                                <span className="badge badge-info">Cash</span>
                                            ) : (
                                                <span className="badge badge-warning">Credit</span>
                                            )}
                                        </td>
                                        <td>
                                            {supplier.payment_type === 'CREDIT'
                                                ? `${supplier.payment_term_days} hari`
                                                : '-'}
                                        </td>
                                        <td>
                                            {supplier.is_active ? (
                                                <span className="badge badge-success">Aktif</span>
                                            ) : (
                                                <span className="badge badge-error">Nonaktif</span>
                                            )}
                                        </td>
                                        <td>
                                            <div className="table-actions">
                                                <button
                                                    className="icon-btn"
                                                    onClick={() => handleEdit(supplier)}
                                                    title="Edit"
                                                >
                                                    ✏️
                                                </button>
                                                <button
                                                    className="icon-btn danger"
                                                    onClick={() => handleDelete(supplier)}
                                                    title="Hapus"
                                                >
                                                    🗑️
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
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
                    Menampilkan {filteredSuppliers.length} supplier
                </div>
            </div>

            {showModal && (
                <Modal
                    isOpen={showModal}
                    onClose={handleCloseModal}
                    title={editingSupplier ? 'Edit Supplier' : 'Tambah Supplier Baru'}
                    size="lg"
                >
                    <SupplierForm
                        supplier={editingSupplier}
                        onSuccess={handleSaveSuccess}
                        onCancel={handleCloseModal}
                    />
                </Modal>
            )}
        </div>
    );
};
