import React, { useState, useEffect } from 'react';
import { ProductSearchResult, Supplier, OwnershipType } from '@/types';
import { ProductService } from '@/services/product.service';
import { InventoryService } from '@/services/inventory.service';
import { SupplierService } from '@/services/supplier.service';
import { useAuth } from '@/contexts/AuthContext';

// Extended receiving item with supplier info
interface ReceivingItem {
    product: ProductSearchResult;
    quantity: number;
    costPrice: number;
    ownershipType: OwnershipType;
}

export const ReceivingPage: React.FC = () => {
    const { user } = useAuth();

    // Form state
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<ProductSearchResult[]>([]);
    const [receivingItems, setReceivingItems] = useState<ReceivingItem[]>([]);
    const [notes, setNotes] = useState('');

    // Supplier state
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
    const [selectedSupplierId, setSelectedSupplierId] = useState<string>('');
    const [defaultOwnershipType, setDefaultOwnershipType] = useState<OwnershipType>('OWNED');

    // UI state
    const [history, setHistory] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [loadingSuppliers, setLoadingSuppliers] = useState(true);

    useEffect(() => {
        loadSuppliers();
        loadHistory();
    }, []);

    const loadSuppliers = async () => {
        setLoadingSuppliers(true);
        try {
            const data = await SupplierService.getSuppliers(true);
            setSuppliers(data);
        } catch (error) {
            console.error('Failed to load suppliers:', error);
        } finally {
            setLoadingSuppliers(false);
        }
    };

    const loadHistory = async () => {
        const data = await InventoryService.getReceivingHistory(20);
        setHistory(data);
    };

    const handleSearch = async () => {
        if (!searchQuery.trim()) {
            setSearchResults([]);
            return;
        }

        const results = await ProductService.searchProducts(searchQuery);
        setSearchResults(results);
    };

    const addToReceiving = (product: ProductSearchResult) => {
        // Check if already added
        const exists = receivingItems.find((item) => item.product.id === product.id);
        if (exists) {
            alert('Produk sudah ada dalam daftar penerimaan');
            return;
        }

        // Get default cost price from primary supplier if available
        const defaultCostPrice = product.primary_cost_price || 0;

        setReceivingItems([
            ...receivingItems,
            {
                product,
                quantity: 1,
                costPrice: defaultCostPrice,
                ownershipType: defaultOwnershipType,
            }
        ]);
        setSearchQuery('');
        setSearchResults([]);
    };

    const updateItemQuantity = (productId: string, quantity: number) => {
        setReceivingItems((items) =>
            items.map((item) =>
                item.product.id === productId
                    ? { ...item, quantity: Math.max(1, quantity) }
                    : item
            )
        );
    };

    const updateItemCostPrice = (productId: string, costPrice: number) => {
        setReceivingItems((items) =>
            items.map((item) =>
                item.product.id === productId
                    ? { ...item, costPrice: Math.max(0, costPrice) }
                    : item
            )
        );
    };

    const updateItemOwnershipType = (productId: string, ownershipType: OwnershipType) => {
        setReceivingItems((items) =>
            items.map((item) =>
                item.product.id === productId
                    ? { ...item, ownershipType }
                    : item
            )
        );
    };

    const removeItem = (productId: string) => {
        setReceivingItems((items) => items.filter((item) => item.product.id !== productId));
    };

    const handleSubmit = async () => {
        if (receivingItems.length === 0) {
            alert('Tambahkan minimal satu produk');
            return;
        }

        // Validate: warn if no supplier selected
        if (!selectedSupplierId) {
            if (!confirm('Anda belum memilih supplier. Lanjutkan tanpa supplier?')) {
                return;
            }
        }

        // Validate: warn if any item has 0 cost price
        const zeroCostItems = receivingItems.filter(item => item.costPrice === 0);
        if (zeroCostItems.length > 0) {
            if (!confirm(`${zeroCostItems.length} produk memiliki harga beli Rp 0. Lanjutkan?`)) {
                return;
            }
        }

        if (!confirm(`Terima ${receivingItems.length} produk (${totalItems} unit)?`)) return;

        setLoading(true);
        try {
            const items = receivingItems.map((item) => ({
                productId: item.product.id,
                quantity: item.quantity,
                productName: item.product.name,
                costPrice: item.costPrice,
                ownershipType: item.ownershipType,
            }));

            await InventoryService.receiveStockWithSupplier(
                items,
                selectedSupplierId || undefined,
                notes,
                user?.id
            );

            alert('Stock berhasil diterima!');

            // Reset form
            setReceivingItems([]);
            setNotes('');
            loadHistory();
        } catch (error: any) {
            console.error('Receive failed:', error);
            alert(`Gagal menerima stock: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    const totalItems = receivingItems.reduce((sum, item) => sum + item.quantity, 0);
    const totalCost = receivingItems.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0);

    // Get selected supplier info
    const selectedSupplier = suppliers.find(s => s.id === selectedSupplierId);

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">📥 Receiving Stock</h1>
                <p className="page-subtitle">Penerimaan barang dari supplier dengan tracking kepemilikan</p>
                <div className="page-actions">
                    <button
                        className="btn btn-secondary"
                        onClick={() => setShowHistory(!showHistory)}
                    >
                        {showHistory ? '📋 Sembunyikan History' : '📜 Tampilkan History'}
                    </button>
                </div>
            </div>

            <div className="grid grid-2" style={{ alignItems: 'start', gap: '1.5rem' }}>
                {/* Receiving Form */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Tambah Produk untuk Diterima</h3>
                    </div>

                    {/* Supplier Selection - Top Priority */}
                    <div className="form-group" style={{
                        background: 'var(--color-bg-tertiary)',
                        padding: '1rem',
                        borderRadius: 'var(--radius-md)',
                        marginBottom: '1rem',
                        border: selectedSupplierId ? '2px solid var(--color-success)' : '2px dashed var(--color-border)'
                    }}>
                        <label className="form-label" style={{ fontWeight: '600' }}>
                            🏭 Supplier <span className="text-muted">(Penting!)</span>
                        </label>
                        {loadingSuppliers ? (
                            <div className="text-muted">Loading suppliers...</div>
                        ) : (
                            <select
                                className="form-select"
                                value={selectedSupplierId}
                                onChange={(e) => setSelectedSupplierId(e.target.value)}
                                style={{ fontSize: '1rem', padding: '0.75rem' }}
                            >
                                <option value="">-- Pilih Supplier --</option>
                                {suppliers.map((supplier) => (
                                    <option key={supplier.id} value={supplier.id}>
                                        {supplier.code} - {supplier.name}
                                    </option>
                                ))}
                            </select>
                        )}
                        {selectedSupplier && (
                            <div className="text-muted" style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>
                                📞 {selectedSupplier.phone || '-'} |
                                💳 {selectedSupplier.payment_type === 'CREDIT'
                                    ? `Credit (${selectedSupplier.payment_term_days} hari)`
                                    : 'Cash'}
                            </div>
                        )}
                    </div>

                    {/* Default Ownership Type */}
                    <div className="form-group">
                        <label className="form-label">Tipe Kepemilikan Default</label>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                <input
                                    type="radio"
                                    name="defaultOwnership"
                                    checked={defaultOwnershipType === 'OWNED'}
                                    onChange={() => setDefaultOwnershipType('OWNED')}
                                />
                                <span className="badge badge-success">OWNED</span>
                                <span className="text-muted">Beli Putus</span>
                            </label>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                                <input
                                    type="radio"
                                    name="defaultOwnership"
                                    checked={defaultOwnershipType === 'CONSIGNMENT'}
                                    onChange={() => setDefaultOwnershipType('CONSIGNMENT')}
                                />
                                <span className="badge badge-warning">CONSIGNMENT</span>
                                <span className="text-muted">Titipan</span>
                            </label>
                        </div>
                    </div>

                    {/* Product Search */}
                    <div className="form-group">
                        <label className="form-label">Cari Produk</label>
                        <div style={{ position: 'relative' }}>
                            <input
                                type="text"
                                className="form-input"
                                placeholder="Ketik SKU atau nama produk..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSearch();
                                }}
                            />
                            {searchResults.length > 0 && (
                                <div
                                    style={{
                                        position: 'absolute',
                                        top: '100%',
                                        left: 0,
                                        right: 0,
                                        background: 'var(--color-bg-elevated)',
                                        border: '1px solid var(--color-border)',
                                        borderRadius: 'var(--radius-md)',
                                        marginTop: 'var(--space-xs)',
                                        maxHeight: '300px',
                                        overflowY: 'auto',
                                        zIndex: 10,
                                    }}
                                >
                                    {searchResults.map((product) => (
                                        <div
                                            key={product.id}
                                            onClick={() => addToReceiving(product)}
                                            style={{
                                                padding: 'var(--space-md)',
                                                cursor: 'pointer',
                                                borderBottom: '1px solid var(--color-border)',
                                            }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.background = 'var(--color-bg-tertiary)';
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.background = 'transparent';
                                            }}
                                        >
                                            <div>
                                                <strong>{product.sku}</strong> - {product.name}
                                            </div>
                                            <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                                                Stock saat ini: {product.stock_offline} {product.unit} |
                                                Harga jual: Rp {product.price.toLocaleString('id-ID')}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="form-group">
                        <label className="form-label">Catatan / No. PO</label>
                        <textarea
                            className="form-textarea"
                            rows={2}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Nomor PO, catatan pengiriman, dll..."
                        />
                    </div>

                    {/* Items List */}
                    {receivingItems.length > 0 && (
                        <>
                            <h4 style={{ marginTop: 'var(--space-lg)', marginBottom: 'var(--space-md)' }}>
                                Daftar Barang ({receivingItems.length} produk, {totalItems} unit)
                            </h4>
                            <div style={{ marginBottom: 'var(--space-lg)' }}>
                                {receivingItems.map((item) => (
                                    <div
                                        key={item.product.id}
                                        style={{
                                            padding: 'var(--space-md)',
                                            background: 'var(--color-bg-tertiary)',
                                            borderRadius: 'var(--radius-md)',
                                            marginBottom: 'var(--space-sm)',
                                            border: item.ownershipType === 'CONSIGNMENT'
                                                ? '1px solid var(--color-warning)'
                                                : '1px solid var(--color-border)',
                                        }}
                                    >
                                        {/* Product Info */}
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                                            <div>
                                                <strong>{item.product.sku}</strong>
                                                <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                                                    {item.product.name}
                                                </div>
                                            </div>
                                            <button
                                                className="icon-btn danger"
                                                onClick={() => removeItem(item.product.id)}
                                            >
                                                🗑️
                                            </button>
                                        </div>

                                        {/* Controls Row */}
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem', alignItems: 'end' }}>
                                            {/* Quantity */}
                                            <div>
                                                <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                                                    Qty
                                                </label>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                                    <button
                                                        className="icon-btn"
                                                        onClick={() => updateItemQuantity(item.product.id, item.quantity - 1)}
                                                    >
                                                        −
                                                    </button>
                                                    <input
                                                        type="number"
                                                        className="form-input"
                                                        style={{ width: '60px', textAlign: 'center', padding: '0.5rem' }}
                                                        value={item.quantity}
                                                        onChange={(e) =>
                                                            updateItemQuantity(item.product.id, parseInt(e.target.value) || 1)
                                                        }
                                                        min="1"
                                                    />
                                                    <button
                                                        className="icon-btn"
                                                        onClick={() => updateItemQuantity(item.product.id, item.quantity + 1)}
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Cost Price */}
                                            <div>
                                                <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                                                    Harga Beli/unit
                                                </label>
                                                <input
                                                    type="number"
                                                    className="form-input"
                                                    style={{ padding: '0.5rem' }}
                                                    value={item.costPrice}
                                                    onChange={(e) =>
                                                        updateItemCostPrice(item.product.id, parseFloat(e.target.value) || 0)
                                                    }
                                                    min="0"
                                                    step="1000"
                                                    placeholder="Rp"
                                                />
                                            </div>

                                            {/* Ownership Type */}
                                            <div>
                                                <label className="form-label" style={{ fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                                                    Kepemilikan
                                                </label>
                                                <select
                                                    className="form-select"
                                                    value={item.ownershipType}
                                                    onChange={(e) =>
                                                        updateItemOwnershipType(item.product.id, e.target.value as OwnershipType)
                                                    }
                                                    style={{ padding: '0.5rem' }}
                                                >
                                                    <option value="OWNED">OWNED</option>
                                                    <option value="CONSIGNMENT">CONSIGNMENT</option>
                                                </select>
                                            </div>
                                        </div>

                                        {/* Subtotal */}
                                        <div style={{ textAlign: 'right', marginTop: '0.5rem', fontSize: '0.875rem' }}>
                                            Subtotal: <strong>Rp {(item.quantity * item.costPrice).toLocaleString('id-ID')}</strong>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Summary */}
                            <div style={{
                                background: 'var(--color-bg-tertiary)',
                                padding: '1rem',
                                borderRadius: 'var(--radius-md)',
                                marginBottom: '1rem'
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                    <span>Total Unit:</span>
                                    <strong>{totalItems}</strong>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                    <span>Total Harga Beli:</span>
                                    <strong style={{ color: 'var(--color-error)' }}>
                                        Rp {totalCost.toLocaleString('id-ID')}
                                    </strong>
                                </div>
                                {selectedSupplier && (
                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span>Supplier:</span>
                                        <strong>{selectedSupplier.name}</strong>
                                    </div>
                                )}
                            </div>

                            <button
                                className="btn btn-success btn-lg"
                                style={{ width: '100%' }}
                                onClick={handleSubmit}
                                disabled={loading}
                            >
                                {loading ? 'Processing...' : `✅ Terima ${totalItems} Unit (Rp ${totalCost.toLocaleString('id-ID')})`}
                            </button>
                        </>
                    )}
                </div>

                {/* History Sidebar */}
                {showHistory && (
                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">Riwayat Penerimaan</h3>
                        </div>
                        <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                            {history.length === 0 ? (
                                <div className="empty-state">
                                    <p>Belum ada riwayat penerimaan</p>
                                </div>
                            ) : (
                                history.map((movement) => (
                                    <div
                                        key={movement.id}
                                        style={{
                                            padding: 'var(--space-md)',
                                            borderBottom: '1px solid var(--color-border)',
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <div>
                                                <strong>{movement.product?.name || 'Unknown'}</strong>
                                                <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                                                    {movement.product?.sku}
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div className="badge badge-success">
                                                    +{movement.quantity}
                                                </div>
                                                {movement.ownership_type && (
                                                    <div style={{ marginTop: '0.25rem' }}>
                                                        <span className={`badge ${movement.ownership_type === 'CONSIGNMENT' ? 'badge-warning' : 'badge-info'}`} style={{ fontSize: '0.7rem' }}>
                                                            {movement.ownership_type}
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="text-muted" style={{ fontSize: 'var(--font-size-xs)' }}>
                                                    {new Date(movement.created_at).toLocaleDateString('id-ID')}
                                                </div>
                                            </div>
                                        </div>
                                        {movement.cost_price > 0 && (
                                            <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)', marginTop: 'var(--space-xs)' }}>
                                                Harga beli: Rp {movement.cost_price.toLocaleString('id-ID')}
                                            </div>
                                        )}
                                        {movement.notes && (
                                            <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)', marginTop: 'var(--space-xs)' }}>
                                                {movement.notes}
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
