import React, { useState } from 'react';
import { ProductSearchResult, Category } from '@/types';
import { ProductService } from '@/services/product.service';

interface ProductFormProps {
    product?: ProductSearchResult | null;
    categories: Category[];
    onSuccess: () => void;
    onCancel: () => void;
}

export const ProductForm: React.FC<ProductFormProps> = ({
    product,
    categories,
    onSuccess,
    onCancel,
}) => {
    const [formData, setFormData] = useState({
        sku: product?.sku || '',
        name: product?.name || '',
        description: product?.description || '',
        category_id: product?.category_id || '',
        unit: product?.unit || 'pcs',
        price: product?.price || 0,
        stock_offline: product?.stock_offline || 0,
        stock_online: product?.stock_online || 0,
    });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: name === 'price' || name === 'stock_offline' || name === 'stock_online'
                ? parseFloat(value) || 0
                : value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        // Validation
        if (!formData.sku.trim()) {
            setError('SKU is required');
            return;
        }
        if (!formData.name.trim()) {
            setError('Name is required');
            return;
        }
        if (formData.price <= 0) {
            setError('Price must be greater than 0');
            return;
        }

        setSaving(true);
        try {
            if (product) {
                // Update existing product
                await ProductService.updateProduct(product.id, {
                    sku: formData.sku,
                    name: formData.name,
                    description: formData.description,
                    category_id: formData.category_id || undefined,
                    unit: formData.unit,
                    price: formData.price,
                });
                alert('Product updated successfully!');
            } else {
                // Create new product
                await ProductService.createProduct(
                    {
                        sku: formData.sku,
                        name: formData.name,
                        description: formData.description,
                        category_id: formData.category_id || undefined,
                        unit: formData.unit,
                        price: formData.price,
                    },
                    {
                        offline: formData.stock_offline,
                        online: formData.stock_online,
                    }
                );
                alert('Product created successfully!');
            }
            onSuccess();
        } catch (err: any) {
            console.error('Save failed:', err);
            setError(err.message || 'Failed to save product');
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
                    <label className="form-label">SKU *</label>
                    <input
                        type="text"
                        name="sku"
                        className="form-input"
                        value={formData.sku}
                        onChange={handleChange}
                        required
                        disabled={!!product}
                        placeholder="e.g., BOLT-M10"
                    />
                    {product && (
                        <small style={{ color: 'var(--color-text-tertiary)' }}>
                            SKU cannot be changed
                        </small>
                    )}
                </div>

                <div className="form-group">
                    <label className="form-label">Unit *</label>
                    <select
                        name="unit"
                        className="form-select"
                        value={formData.unit}
                        onChange={handleChange}
                        required
                    >
                        <option value="pcs">pcs</option>
                        <option value="box">box</option>
                        <option value="meter">meter</option>
                        <option value="kg">kg</option>
                        <option value="liter">liter</option>
                        <option value="set">set</option>
                    </select>
                </div>
            </div>

            <div className="form-group">
                <label className="form-label">Product Name *</label>
                <input
                    type="text"
                    name="name"
                    className="form-input"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="e.g., Baut M10 x 50mm"
                />
            </div>

            <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                    name="description"
                    className="form-textarea"
                    value={formData.description}
                    onChange={handleChange}
                    rows={3}
                    placeholder="Optional product description..."
                />
            </div>

            <div className="grid grid-2">
                <div className="form-group">
                    <label className="form-label">Category</label>
                    <select
                        name="category_id"
                        className="form-select"
                        value={formData.category_id}
                        onChange={handleChange}
                    >
                        <option value="">No Category</option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="form-group">
                    <label className="form-label">Price (Rp) *</label>
                    <input
                        type="number"
                        name="price"
                        className="form-input"
                        value={formData.price}
                        onChange={handleChange}
                        required
                        min="0"
                        step="100"
                        placeholder="10000"
                    />
                </div>
            </div>

            {!product && (
                <>
                    <h4 style={{ marginTop: 'var(--space-lg)', marginBottom: 'var(--space-md)' }}>
                        Initial Stock
                    </h4>
                    <div className="grid grid-2">
                        <div className="form-group">
                            <label className="form-label">Stock Offline (Toko)</label>
                            <input
                                type="number"
                                name="stock_offline"
                                className="form-input"
                                value={formData.stock_offline}
                                onChange={handleChange}
                                min="0"
                                placeholder="0"
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Stock Online</label>
                            <input
                                type="number"
                                name="stock_online"
                                className="form-input"
                                value={formData.stock_online}
                                onChange={handleChange}
                                min="0"
                                placeholder="0"
                            />
                        </div>
                    </div>
                </>
            )}

            <div className="modal-footer" style={{ marginTop: 'var(--space-xl)', paddingTop: 'var(--space-lg)' }}>
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={onCancel}
                    disabled={saving}
                >
                    Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
                </button>
            </div>
        </form>
    );
};
