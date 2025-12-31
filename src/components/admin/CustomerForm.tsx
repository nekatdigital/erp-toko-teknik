import React, { useState } from 'react';
import { Customer } from '@/types';
import { CustomerService } from '@/services/customer.service';

interface CustomerFormProps {
    customer?: Customer | null;
    onSuccess: () => void;
    onCancel: () => void;
}

export const CustomerForm: React.FC<CustomerFormProps> = ({
    customer,
    onSuccess,
    onCancel,
}) => {
    const [formData, setFormData] = useState({
        code: customer?.code || '',
        name: customer?.name || '',
        phone: customer?.phone || '',
        address: customer?.address || '',
        payment_type: customer?.payment_type || 'CASH',
        credit_limit: customer?.credit_limit || 0,
        payment_term_days: customer?.payment_term_days || 30,
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]:
                name === 'credit_limit' || name === 'payment_term_days'
                    ? parseFloat(value) || 0
                    : value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validation
        if (!formData.code.trim()) {
            setError('Customer code is required');
            return;
        }
        if (!formData.name.trim()) {
            setError('Customer name is required');
            return;
        }
        if (formData.payment_type === 'CREDIT' && formData.credit_limit <= 0) {
            setError('Credit limit must be greater than 0 for credit customers');
            return;
        }

        setSaving(true);
        try {
            if (customer) {
                // Update existing customer
                await CustomerService.updateCustomer(customer.id, {
                    code: formData.code,
                    name: formData.name,
                    phone: formData.phone,
                    address: formData.address,
                    payment_type: formData.payment_type as 'CASH' | 'CREDIT',
                    credit_limit: formData.credit_limit,
                    payment_term_days: formData.payment_term_days,
                });
                alert('Customer updated successfully!');
            } else {
                // Create new customer
                await CustomerService.createCustomer({
                    code: formData.code,
                    name: formData.name,
                    phone: formData.phone,
                    address: formData.address,
                    payment_type: formData.payment_type as 'CASH' | 'CREDIT',
                    credit_limit: formData.credit_limit,
                    payment_term_days: formData.payment_term_days,
                });
                alert('Customer created successfully!');
            }
            onSuccess();
        } catch (err: any) {
            console.error('Save failed:', err);
            setError(err.message || 'Failed to save customer');
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            {error && (
                <div
                    style={{
                        background: 'hsla(0, 72%, 51%, 0.1)',
                        color: 'var(--color-error)',
                        padding: 'var(--space-md)',
                        borderRadius: 'var(--radius-md)',
                        marginBottom: 'var(--space-lg)',
                    }}
                >
                    ⚠️ {error}
                </div>
            )}

            <div className="grid grid-2">
                <div className="form-group">
                    <label className="form-label">Customer Code *</label>
                    <input
                        type="text"
                        name="code"
                        className="form-input"
                        value={formData.code}
                        onChange={handleChange}
                        required
                        disabled={!!customer}
                        placeholder="e.g., CUST001"
                    />
                    {customer && (
                        <small style={{ color: 'var(--color-text-tertiary)' }}>
                            Code cannot be changed
                        </small>
                    )}
                </div>

                <div className="form-group">
                    <label className="form-label">Payment Type *</label>
                    <select
                        name="payment_type"
                        className="form-select"
                        value={formData.payment_type}
                        onChange={handleChange}
                        required
                    >
                        <option value="CASH">Cash</option>
                        <option value="CREDIT">Credit</option>
                    </select>
                </div>
            </div>

            <div className="form-group">
                <label className="form-label">Customer Name *</label>
                <input
                    type="text"
                    name="name"
                    className="form-input"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="e.g., PT Konstruksi Jaya"
                />
            </div>

            <div className="form-group">
                <label className="form-label">Phone</label>
                <input
                    type="text"
                    name="phone"
                    className="form-input"
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="e.g., 081234567890"
                />
            </div>

            <div className="form-group">
                <label className="form-label">Address</label>
                <textarea
                    name="address"
                    className="form-textarea"
                    value={formData.address}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Customer address..."
                />
            </div>

            {formData.payment_type === 'CREDIT' && (
                <>
                    <h4
                        style={{
                            marginTop: 'var(--space-lg)',
                            marginBottom: 'var(--space-md)',
                            color: 'var(--color-warning)',
                        }}
                    >
                        Credit Settings
                    </h4>
                    <div className="grid grid-2">
                        <div className="form-group">
                            <label className="form-label">Credit Limit (Rp) *</label>
                            <input
                                type="number"
                                name="credit_limit"
                                className="form-input"
                                value={formData.credit_limit}
                                onChange={handleChange}
                                required={formData.payment_type === 'CREDIT'}
                                min="0"
                                step="1000"
                                placeholder="50000000"
                            />
                            <small style={{ color: 'var(--color-text-tertiary)' }}>
                                Maximum outstanding debt allowed
                            </small>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Payment Term (days)</label>
                            <input
                                type="number"
                                name="payment_term_days"
                                className="form-input"
                                value={formData.payment_term_days}
                                onChange={handleChange}
                                min="1"
                                max="365"
                                placeholder="30"
                            />
                            <small style={{ color: 'var(--color-text-tertiary)' }}>
                                Default payment due after X days
                            </small>
                        </div>
                    </div>
                </>
            )}

            <div
                className="modal-footer"
                style={{ marginTop: 'var(--space-xl)', paddingTop: 'var(--space-lg)' }}
            >
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={onCancel}
                    disabled={saving}
                >
                    Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : customer ? 'Update Customer' : 'Create Customer'}
                </button>
            </div>
        </form>
    );
};
