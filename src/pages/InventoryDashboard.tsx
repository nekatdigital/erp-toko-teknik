import React, { useState, useEffect } from 'react';
import { ProductService } from '../services/product.service';
import { InventoryService } from '../services/inventory.service';
import { ProductSearchResult } from '../types';
import './InventoryDashboard.css';

export const InventoryDashboard: React.FC = () => {
    const [products, setProducts] = useState<ProductSearchResult[]>([]);
    const [lowStockProducts, setLowStockProducts] = useState<ProductSearchResult[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedProduct, setSelectedProduct] = useState<ProductSearchResult | null>(null);
    const [adjustmentQty, setAdjustmentQty] = useState(0);
    const [transferQty, setTransferQty] = useState(0);
    const [transferDirection, setTransferDirection] = useState<'to-online' | 'to-offline'>('to-online');

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const [allProducts, lowStock] = await Promise.all([
                ProductService.getAllProducts(),
                ProductService.getLowStockProducts(),
            ]);
            setProducts(allProducts);
            setLowStockProducts(lowStock);
        } catch (error) {
            console.error('Error loading inventory:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleStockAdjustment = async () => {
        if (!selectedProduct || adjustmentQty === 0) return;

        try {
            await InventoryService.adjustStock(
                selectedProduct.id,
                'OFFLINE',
                adjustmentQty,
                `Manual adjustment: ${adjustmentQty > 0 ? '+' : ''}${adjustmentQty}`
            );

            alert(`Stok berhasil disesuaikan ${adjustmentQty > 0 ? '+' : ''}${adjustmentQty}`);
            setAdjustmentQty(0);
            setSelectedProduct(null);
            loadData();
        } catch (error: any) {
            alert(`Error: ${error.message}`);
        }
    };

    const handleStockTransfer = async () => {
        if (!selectedProduct || transferQty <= 0) return;

        const fromType = transferDirection === 'to-online' ? 'OFFLINE' : 'ONLINE';
        const toType = transferDirection === 'to-online' ? 'ONLINE' : 'OFFLINE';

        try {
            await InventoryService.transferStock(
                selectedProduct.id,
                fromType,
                toType,
                transferQty
            );

            alert(`Berhasil transfer ${transferQty} ${selectedProduct.unit} ke ${toType}`);
            setTransferQty(0);
            setSelectedProduct(null);
            loadData();
        } catch (error: any) {
            alert(`Error: ${error.message}`);
        }
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(price);
    };

    if (isLoading) {
        return (
            <div className="inventory-dashboard">
                <h1>Inventory Dashboard</h1>
                <p className="text-muted">Loading...</p>
            </div>
        );
    }

    return (
        <div className="inventory-dashboard">
            <div className="dashboard-header">
                <h1>Inventory Dashboard</h1>
                <button className="btn btn-primary" onClick={loadData}>
                    ⟳ Refresh
                </button>
            </div>

            {/* Low Stock Alert */}
            {lowStockProducts.length > 0 && (
                <div className="alert-card">
                    <h3>⚠️ Stok Menipis ({lowStockProducts.length} produk)</h3>
                    <div className="low-stock-grid">
                        {lowStockProducts.map(product => (
                            <div key={product.id} className="low-stock-item">
                                <strong>{product.name}</strong>
                                <span className="badge badge-warning">
                                    Stok: {product.stock_offline} {product.unit}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* All Products Table */}
            <div className="card">
                <div className="card-header">
                    <h3 className="card-title">Semua Produk ({products.length})</h3>
                </div>

                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>SKU</th>
                                <th>Nama Produk</th>
                                <th>Harga</th>
                                <th>Stok Toko</th>
                                <th>Stok Online</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {products.map(product => (
                                <tr key={product.id}>
                                    <td><code>{product.sku}</code></td>
                                    <td>{product.name}</td>
                                    <td>{formatPrice(product.price)}</td>
                                    <td>
                                        <strong className={product.is_low_stock ? 'text-warning' : ''}>
                                            {product.stock_offline} {product.unit}
                                        </strong>
                                    </td>
                                    <td>{product.stock_online} {product.unit}</td>
                                    <td>
                                        {product.stock_offline === 0 ? (
                                            <span className="badge badge-error">Habis</span>
                                        ) : product.is_low_stock ? (
                                            <span className="badge badge-warning">Menipis</span>
                                        ) : (
                                            <span className="badge badge-success">OK</span>
                                        )}
                                    </td>
                                    <td>
                                        <button
                                            className="btn btn-sm btn-primary"
                                            onClick={() => setSelectedProduct(product)}
                                        >
                                            Kelola Stok
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Stock Management Modal */}
            {selectedProduct && (
                <div className="modal-overlay" onClick={() => setSelectedProduct(null)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{selectedProduct.name}</h3>
                            <button className="btn btn-sm btn-secondary" onClick={() => setSelectedProduct(null)}>
                                ✕
                            </button>
                        </div>

                        <div className="modal-body">
                            <div className="stock-summary">
                                <div className="stock-summary-item">
                                    <span>Stok Toko:</span>
                                    <strong>{selectedProduct.stock_offline} {selectedProduct.unit}</strong>
                                </div>
                                <div className="stock-summary-item">
                                    <span>Stok Online:</span>
                                    <strong>{selectedProduct.stock_online} {selectedProduct.unit}</strong>
                                </div>
                            </div>

                            <div className="stock-actions">
                                {/* Adjustment */}
                                <div className="action-section">
                                    <h4>Adjusment Stok Toko</h4>
                                    <div className="flex gap-md items-center">
                                        <input
                                            type="number"
                                            className="form-input"
                                            placeholder="Jumlah (+/-)"
                                            value={adjustmentQty || ''}
                                            onChange={(e) => setAdjustmentQty(parseInt(e.target.value) || 0)}
                                        />
                                        <button
                                            className="btn btn-success"
                                            onClick={handleStockAdjustment}
                                            disabled={adjustmentQty === 0}
                                        >
                                            Adjust
                                        </button>
                                    </div>
                                    <p className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                                        Gunakan angka negatif untuk mengurangi, positif untuk menambah
                                    </p>
                                </div>

                                {/* Transfer */}
                                <div className="action-section">
                                    <h4>Transfer Stok</h4>
                                    <div className="form-group">
                                        <select
                                            className="form-select"
                                            value={transferDirection}
                                            onChange={(e) => setTransferDirection(e.target.value as any)}
                                        >
                                            <option value="to-online">Toko → Online</option>
                                            <option value="to-offline">Online → Toko</option>
                                        </select>
                                    </div>
                                    <div className="flex gap-md items-center">
                                        <input
                                            type="number"
                                            className="form-input"
                                            placeholder="Jumlah"
                                            value={transferQty || ''}
                                            onChange={(e) => setTransferQty(parseInt(e.target.value) || 0)}
                                            min="1"
                                        />
                                        <button
                                            className="btn btn-primary"
                                            onClick={handleStockTransfer}
                                            disabled={transferQty <= 0}
                                        >
                                            Transfer
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
