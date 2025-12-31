import React, { useState, useEffect } from 'react';
import { Customer } from '@/types';
import { CustomerService } from '@/services/customer.service';
import { Modal } from '@/components/Modal';
import { CustomerForm } from '@/components/admin/CustomerForm';

export const CustomersPage: React.FC = () => {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterType, setFilterType] = useState<string>('');
    const [showModal, setShowModal] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

    useEffect(() => {
        loadCustomers();
    }, []);

    const loadCustomers = async () => {
        setLoading(true);
        try {
            const data = await CustomerService.getAllCustomers();
            setCustomers(data);
        } catch (error) {
            console.error('Failed to load customers:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async () => {
        if (!searchQuery.trim()) {
            loadCustomers();
            return;
        }

        setLoading(true);
        try {
            const data = await CustomerService.searchCustomers(searchQuery);
            setCustomers(data);
        } catch (error) {
            console.error('Search failed:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (customer: Customer) => {
        if (!confirm(`Hapus customer "${customer.name}"?`)) return;

        try {
            await CustomerService.deleteCustomer(customer.id);
            loadCustomers();
            alert('Customer berhasil dihapus');
        } catch (error) {
            console.error('Delete failed:', error);
            alert('Gagal menghapus customer');
        }
    };

    const handleEdit = (customer: Customer) => {
        setEditingCustomer(customer);
        setShowModal(true);
    };

    const handleAdd = () => {
        setEditingCustomer(null);
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingCustomer(null);
    };

    const handleSaveSuccess = () => {
        handleCloseModal();
        loadCustomers();
    };

    const filteredCustomers = customers.filter((c) => {
        if (filterType && c.payment_type !== filterType) return false;
        return true;
    });

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">👥 Customers</h1>
                <p className="page-subtitle">Manage customer data</p>
                <div className="page-actions">
                    <button className="btn btn-primary" onClick={handleAdd}>
                        ➕ Add Customer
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
                            placeholder="Search by code, name, or phone..."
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
                            <option value="">All Types</option>
                            <option value="CASH">Cash</option>
                            <option value="CREDIT">Credit</option>
                        </select>
                        <button className="btn btn-secondary" onClick={loadCustomers}>
                            🔄 Refresh
                        </button>
                    </div>
                </div>

                <div className="table-container">
                    {loading ? (
                        <div className="empty-state">
                            <p>Loading...</p>
                        </div>
                    ) : filteredCustomers.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">👥</div>
                            <h3 className="empty-state-title">No Customers Found</h3>
                            <p className="empty-state-text">
                                {searchQuery
                                    ? 'Try different search keywords'
                                    : 'Click "Add Customer" to create your first customer'}
                            </p>
                        </div>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Code</th>
                                    <th>Name</th>
                                    <th>Phone</th>
                                    <th>Type</th>
                                    <th>Credit Limit</th>
                                    <th>Current Debt</th>
                                    <th>Payment Term</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredCustomers.map((customer) => {
                                    const _creditAvailable = customer.credit_limit - customer.current_debt;
                                    void _creditAvailable; // Reserved for future use

                                    return (
                                        <tr key={customer.id}>
                                            <td>
                                                <strong>{customer.code}</strong>
                                            </td>
                                            <td>{customer.name}</td>
                                            <td>
                                                <span className="text-muted">
                                                    {customer.phone || '-'}
                                                </span>
                                            </td>
                                            <td>
                                                {customer.payment_type === 'CASH' ? (
                                                    <span className="badge badge-info">Cash</span>
                                                ) : (
                                                    <span className="badge badge-warning">Credit</span>
                                                )}
                                            </td>
                                            <td>
                                                {customer.payment_type === 'CREDIT'
                                                    ? `Rp ${customer.credit_limit.toLocaleString('id-ID')}`
                                                    : '-'}
                                            </td>
                                            <td>
                                                {customer.payment_type === 'CREDIT' ? (
                                                    customer.current_debt > 0 ? (
                                                        <span className="text-warning">
                                                            Rp {customer.current_debt.toLocaleString('id-ID')}
                                                        </span>
                                                    ) : (
                                                        <span className="text-success">
                                                            Rp 0
                                                        </span>
                                                    )
                                                ) : (
                                                    '-'
                                                )}
                                            </td>
                                            <td>
                                                {customer.payment_type === 'CREDIT'
                                                    ? `${customer.payment_term_days} days`
                                                    : '-'}
                                            </td>
                                            <td>
                                                <div className="table-actions">
                                                    <button
                                                        className="icon-btn"
                                                        onClick={() => handleEdit(customer)}
                                                        title="Edit"
                                                    >
                                                        ✏️
                                                    </button>
                                                    <button
                                                        className="icon-btn danger"
                                                        onClick={() => handleDelete(customer)}
                                                        title="Delete"
                                                    >
                                                        🗑️
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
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
                    Showing {filteredCustomers.length} customer(s)
                </div>
            </div>

            {showModal && (
                <Modal
                    isOpen={showModal}
                    onClose={handleCloseModal}
                    title={editingCustomer ? 'Edit Customer' : 'Add New Customer'}
                    size="lg"
                >
                    <CustomerForm
                        customer={editingCustomer}
                        onSuccess={handleSaveSuccess}
                        onCancel={handleCloseModal}
                    />
                </Modal>
            )}
        </div>
    );
};
