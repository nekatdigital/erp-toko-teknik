import React, { useState, useEffect } from 'react';
import { ProductSearchResult, Category } from '@/types';
import { ProductService } from '@/services/product.service';
import { supabase } from '@/config/supabase';
import { Modal } from '@/components/Modal';
import { ProductForm } from '@/components/admin/ProductForm';

export const ProductsPage: React.FC = () => {
    const [products, setProducts] = useState<ProductSearchResult[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterCategory, setFilterCategory] = useState<string>('');
    const [categories, setCategories] = useState<Category[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [editingProduct, setEditingProduct] = useState<ProductSearchResult | null>(null);

    useEffect(() => {
        loadProducts();
        loadCategories();
    }, []);

    const loadProducts = async () => {
        setLoading(true);
        try {
            const data = await ProductService.getAllProducts();
            setProducts(data);
        } catch (error) {
            console.error('Failed to load products:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadCategories = async () => {
        try {
            const { data, error } = await supabase
                .from('categories')
                .select('*')
                .order('name');

            if (error) throw error;
            setCategories(data || []);
        } catch (error) {
            console.error('Failed to load categories:', error);
        }
    };

    const handleSearch = async () => {
        if (!searchQuery.trim()) {
            loadProducts();
            return;
        }

        setLoading(true);
        try {
            const data = await ProductService.searchProducts(searchQuery);
            setProducts(data);
        } catch (error) {
            console.error('Search failed:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (product: ProductSearchResult) => {
        if (!confirm(`Hapus produk "${product.name}"?`)) return;

        try {
            await ProductService.updateProduct(product.id, { is_active: false });
            loadProducts();
            alert('Product berhasil dihapus');
        } catch (error) {
            console.error('Delete failed:', error);
            alert('Gagal menghapus product');
        }
    };

    const handleEdit = (product: ProductSearchResult) => {
        setEditingProduct(product);
        setShowModal(true);
    };

    const handleAdd = () => {
        setEditingProduct(null);
        setShowModal(true);
    };

    const handleCloseModal = () => {
        setShowModal(false);
        setEditingProduct(null);
    };

    const handleSaveSuccess = () => {
        handleCloseModal();
        loadProducts();
    };

    const filteredProducts = products.filter((p) => {
        if (filterCategory && p.category_id !== filterCategory) return false;
        return true;
    });

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">📦 Products</h1>
                <p className="page-subtitle">Manage product master data</p>
                <div className="page-actions">
                    <button className="btn btn-primary" onClick={handleAdd}>
                        ➕ Add Product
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
                            placeholder="Search by SKU or name..."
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
                            value={filterCategory}
                            onChange={(e) => setFilterCategory(e.target.value)}
                        >
                            <option value="">All Categories</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                        <button className="btn btn-secondary" onClick={loadProducts}>
                            🔄 Refresh
                        </button>
                    </div>
                </div>

                <div className="table-container">
                    {loading ? (
                        <div className="empty-state">
                            <p>Loading...</p>
                        </div>
                    ) : filteredProducts.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">📦</div>
                            <h3 className="empty-state-title">No Products Found</h3>
                            <p className="empty-state-text">
                                {searchQuery
                                    ? 'Try different search keywords'
                                    : 'Click "Add Product" to create your first product'}
                            </p>
                        </div>
                    ) : (
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>SKU</th>
                                    <th>Product Name</th>
                                    <th>Category</th>
                                    <th>Unit</th>
                                    <th>Price</th>
                                    <th>Stock Offline</th>
                                    <th>Stock Online</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredProducts.map((product) => (
                                    <tr key={product.id}>
                                        <td>
                                            <strong>{product.sku}</strong>
                                        </td>
                                        <td>{product.name}</td>
                                        <td>
                                            <span className="text-muted">
                                                {product.category?.name || '-'}
                                            </span>
                                        </td>
                                        <td>{product.unit}</td>
                                        <td>
                                            Rp {product.price.toLocaleString('id-ID')}
                                        </td>
                                        <td>
                                            {product.is_low_stock ? (
                                                <span className="badge badge-warning">
                                                    {product.stock_offline}
                                                </span>
                                            ) : product.stock_offline === 0 ? (
                                                <span className="badge badge-error">
                                                    {product.stock_offline}
                                                </span>
                                            ) : (
                                                <span className="badge badge-success">
                                                    {product.stock_offline}
                                                </span>
                                            )}
                                        </td>
                                        <td>{product.stock_online}</td>
                                        <td>
                                            <span className="badge badge-success">Active</span>
                                        </td>
                                        <td>
                                            <div className="table-actions">
                                                <button
                                                    className="icon-btn"
                                                    onClick={() => handleEdit(product)}
                                                    title="Edit"
                                                >
                                                    ✏️
                                                </button>
                                                <button
                                                    className="icon-btn danger"
                                                    onClick={() => handleDelete(product)}
                                                    title="Delete"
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

                <div className="table-footer" style={{ padding: '1rem', borderTop: '1px solid var(--color-border)', color: 'var(--color-text-secondary)' }}>
                    Showing {filteredProducts.length} product(s)
                </div>
            </div>

            {showModal && (
                <Modal
                    isOpen={showModal}
                    onClose={handleCloseModal}
                    title={editingProduct ? 'Edit Product' : 'Add New Product'}
                    size="lg"
                >
                    <ProductForm
                        product={editingProduct}
                        categories={categories}
                        onSuccess={handleSaveSuccess}
                        onCancel={handleCloseModal}
                    />
                </Modal>
            )}
        </div>
    );
};
