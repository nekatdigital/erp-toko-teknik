import React, { useState, useEffect, useRef } from 'react';
import { ProductSearch } from '../components/ProductSearch';
import { ProductSearchResult, CartItem, Customer, Transaction, DeliveryNote, TransactionItem } from '../types';
import { TransactionService } from '../services/transaction.service';
import { PrintService } from '../services/print.service';
import { PrintReceipt } from '../components/print/PrintReceipt';
import { PrintDeliveryNote } from '../components/print/PrintDeliveryNote';
import { Modal } from '../components/Modal';
import { supabase } from '../config/supabase';
import './CashierPOS.css';

export const CashierPOS: React.FC = () => {
    const [cart, setCart] = useState<CartItem[]>([]);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);
    const [successMessage, setSuccessMessage] = useState('');
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [lastTransaction, setLastTransaction] = useState<Transaction | null>(null);
    const [lastDeliveryNote, setLastDeliveryNote] = useState<DeliveryNote | null>(null);
    const [lastItems, setLastItems] = useState<TransactionItem[]>([]);
    const receiptRef = useRef<HTMLDivElement>(null);
    const deliveryNoteRef = useRef<HTMLDivElement>(null);

    // Load customers on mount
    useEffect(() => {
        loadCustomers();
    }, []);

    const loadCustomers = async () => {
        const { data } = await supabase
            .from('customers')
            .select('*')
            .eq('is_active', true)
            .order('name');

        if (data) {
            setCustomers(data);
            // Auto-select "Pelanggan Umum" (cash customer) if exists
            const cashCustomer = data.find(c => c.payment_type === 'CASH');
            if (cashCustomer) setSelectedCustomer(cashCustomer);
        }
    };

    const handleAddProduct = (product: ProductSearchResult) => {
        const stockOffline = product.stock_offline ?? product.inventory?.stock_offline ?? 0;
        if (stockOffline === 0) {
            alert('Stok produk habis!');
            return;
        }

        const existingItem = cart.find(item => item.product.id === product.id);

        if (existingItem) {
            // Increase quantity
            updateQuantity(product.id, existingItem.quantity + 1);
        } else {
            // Add new item - store product with stock info
            setCart([...cart, {
                product: product as any, // ProductSearchResult extends Product
                quantity: 1,
                subtotal: product.price,
            }]);
        }
    };

    const getProductStock = (product: any): number => {
        return product.stock_offline ?? product.inventory?.stock_offline ?? 0;
    };

    const updateQuantity = (productId: string, newQuantity: number) => {
        if (newQuantity <= 0) {
            removeItem(productId);
            return;
        }

        setCart(cart.map(item => {
            if (item.product.id === productId) {
                // Check stock
                const stockAvailable = getProductStock(item.product);
                if (newQuantity > stockAvailable) {
                    alert(`Stok tidak cukup! Tersedia: ${stockAvailable}`);
                    return item;
                }
                return {
                    ...item,
                    quantity: newQuantity,
                    subtotal: item.product.price * newQuantity,
                };
            }
            return item;
        }));
    };

    const removeItem = (productId: string) => {
        setCart(cart.filter(item => item.product.id !== productId));
    };

    const calculateTotal = () => {
        return cart.reduce((sum, item) => sum + item.subtotal, 0);
    };

    const handleCheckout = async (isCash: boolean) => {
        if (cart.length === 0) {
            alert('Keranjang masih kosong!');
            return;
        }

        if (!selectedCustomer) {
            alert('Pilih customer terlebih dahulu!');
            return;
        }

        setIsProcessing(true);

        try {
            if (isCash || selectedCustomer.payment_type === 'CASH') {
                // Process cash sale
                const transaction = await TransactionService.processCashSale(
                    cart,
                    selectedCustomer,
                    undefined
                );

                // Fetch full transaction with items
                const fullTransaction = await TransactionService.getTransactionById(transaction.id);
                if (fullTransaction) {
                    setLastTransaction(fullTransaction);
                    setLastItems(fullTransaction.items || []);
                }
                setLastDeliveryNote(null);
                setSuccessMessage(`Transaksi berhasil! Nota: ${transaction.transaction_number}`);
                setShowSuccessModal(true);
            } else {
                // Process credit sale 
                const result = await TransactionService.processCreditSale(
                    cart,
                    selectedCustomer,
                    undefined
                );

                // Fetch full transaction with items
                const fullTransaction = await TransactionService.getTransactionById(result.transaction.id);
                if (fullTransaction) {
                    setLastItems(fullTransaction.items || []);
                }
                setLastTransaction(result.transaction);
                setLastDeliveryNote({
                    ...result.deliveryNote,
                    customer: selectedCustomer,
                });
                setSuccessMessage(
                    `Surat Jalan berhasil dibuat! No: ${result.deliveryNote.delivery_note_number}`
                );
                setShowSuccessModal(true);
            }

            // Clear cart
            setCart([]);
        } catch (error: any) {
            alert(`Error: ${error.message || 'Terjadi kesalahan'}`);
        } finally {
            setIsProcessing(false);
        }
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(price);
    };

    const total = calculateTotal();
    const isCreditCustomer = selectedCustomer?.payment_type === 'CREDIT';

    return (
        <div className="cashier-pos">
            <div className="pos-header">
                <h1>Kasir / Point of Sale</h1>
                <div className="customer-select">
                    <label className="form-label">Customer:</label>
                    <select
                        className="form-select"
                        value={selectedCustomer?.id || ''}
                        onChange={(e) => {
                            const customer = customers.find(c => c.id === e.target.value);
                            setSelectedCustomer(customer || null);
                        }}
                    >
                        <option value="">Pilih Customer</option>
                        {customers.map(customer => (
                            <option key={customer.id} value={customer.id}>
                                {customer.name} ({customer.payment_type})
                                {customer.payment_type === 'CREDIT' && ` - Limit: ${formatPrice(customer.credit_limit)}`}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {successMessage && (
                <div className="success-banner fade-in">
                    ✓ {successMessage}
                </div>
            )}

            <div className="pos-grid">
                {/* Left: Product Search & Cart */}
                <div className="pos-main">
                    <div className="card">
                        <ProductSearch onSelectProduct={handleAddProduct} />
                    </div>

                    <div className="card mt-lg">
                        <div className="card-header">
                            <h3 className="card-title">Keranjang ({cart.length} item)</h3>
                            {cart.length > 0 && (
                                <button
                                    className="btn btn-secondary btn-sm"
                                    onClick={() => setCart([])}
                                >
                                    Kosongkan
                                </button>
                            )}
                        </div>

                        {cart.length === 0 ? (
                            <p className="text-muted text-center">Keranjang kosong. Cari produk di atas.</p>
                        ) : (
                            <div className="cart-items">
                                {cart.map(item => (
                                    <div key={item.product.id} className="cart-item">
                                        <div className="cart-item-info">
                                            <div className="cart-item-name">{item.product.name}</div>
                                            <div className="cart-item-sku">{item.product.sku}</div>
                                            <div className="cart-item-price">{formatPrice(item.product.price)} / {item.product.unit}</div>
                                        </div>

                                        <div className="cart-item-actions">
                                            <div className="quantity-controls">
                                                <button
                                                    className="btn btn-sm btn-secondary"
                                                    onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                                                >
                                                    -
                                                </button>
                                                <input
                                                    type="number"
                                                    className="quantity-input"
                                                    value={item.quantity}
                                                    onChange={(e) => updateQuantity(item.product.id, parseInt(e.target.value) || 0)}
                                                    min="1"
                                                    max={getProductStock(item.product)}
                                                />
                                                <button
                                                    className="btn btn-sm btn-secondary"
                                                    onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                                                    disabled={item.quantity >= getProductStock(item.product)}
                                                >
                                                    +
                                                </button>
                                            </div>

                                            <div className="cart-item-subtotal">
                                                {formatPrice(item.subtotal)}
                                            </div>

                                            <button
                                                className="btn btn-sm btn-danger"
                                                onClick={() => removeItem(item.product.id)}
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right: Summary & Checkout */}
                <div className="pos-sidebar">
                    <div className="card summary-card">
                        <h3 className="card-title">Ringkasan</h3>

                        <div className="summary-row">
                            <span>Jumlah Item:</span>
                            <strong>{cart.length}</strong>
                        </div>

                        <div className="summary-row">
                            <span>Total Qty:</span>
                            <strong>{cart.reduce((sum, item) => sum + item.quantity, 0)}</strong>
                        </div>

                        <div className="summary-divider"></div>

                        <div className="summary-total">
                            <span>TOTAL:</span>
                            <strong className="total-amount">{formatPrice(total)}</strong>
                        </div>

                        {isCreditCustomer && selectedCustomer && (
                            <div className="credit-info">
                                <div className="summary-row">
                                    <span>Hutang Saat Ini:</span>
                                    <span className="text-warning">{formatPrice(selectedCustomer.current_debt)}</span>
                                </div>
                                <div className="summary-row">
                                    <span>Hutang Setelah Transaksi:</span>
                                    <span className="text-warning">{formatPrice(selectedCustomer.current_debt + total)}</span>
                                </div>
                                <div className="summary-row">
                                    <span>Limit Kredit:</span>
                                    <span>{formatPrice(selectedCustomer.credit_limit)}</span>
                                </div>
                            </div>
                        )}

                        <div className="checkout-actions">
                            {(!selectedCustomer || selectedCustomer.payment_type === 'CASH') ? (
                                <button
                                    className="btn btn-success btn-lg"
                                    onClick={() => handleCheckout(true)}
                                    disabled={cart.length === 0 || isProcessing}
                                    style={{ width: '100%' }}
                                >
                                    {isProcessing ? 'Memproses...' : 'BAYAR TUNAI'}
                                </button>
                            ) : (
                                <button
                                    className="btn btn-primary btn-lg"
                                    onClick={() => handleCheckout(false)}
                                    disabled={cart.length === 0 || isProcessing}
                                    style={{ width: '100%' }}
                                >
                                    {isProcessing ? 'Memproses...' : 'BUAT SURAT JALAN'}
                                </button>
                            )}
                        </div>

                        <p className="text-muted text-center mt-md" style={{ fontSize: 'var(--font-size-sm)' }}>
                            {isCreditCustomer
                                ? 'Customer kredit - akan dibuatkan surat jalan'
                                : 'Pembayaran tunai - akan dibuatkan nota'
                            }
                        </p>
                    </div>
                </div>
            </div>

            {/* Success Modal with Print Options */}
            {showSuccessModal && (
                <Modal
                    isOpen={showSuccessModal}
                    onClose={() => setShowSuccessModal(false)}
                    title={lastDeliveryNote ? '✅ Surat Jalan Berhasil' : '✅ Transaksi Berhasil'}
                    size="md"
                >
                    <div style={{ textAlign: 'center', padding: 'var(--space-lg)' }}>
                        <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600, marginBottom: 'var(--space-md)' }}>
                            {successMessage}
                        </div>

                        <div style={{ display: 'flex', gap: 'var(--space-md)', flexDirection: 'column', marginTop: 'var(--space-lg)' }}>
                            {lastDeliveryNote ? (
                                <>
                                    <button
                                        className="btn btn-primary btn-lg"
                                        onClick={() => {
                                            if (deliveryNoteRef.current && lastDeliveryNote) {
                                                PrintService.print(deliveryNoteRef.current, `Surat Jalan - ${lastDeliveryNote.delivery_note_number}`);
                                            }
                                        }}
                                    >
                                        🖨️ Print Surat Jalan
                                    </button>
                                    <button
                                        className="btn btn-secondary"
                                        onClick={async () => {
                                            if (deliveryNoteRef.current && lastDeliveryNote) {
                                                await PrintService.exportToPDF(
                                                    deliveryNoteRef.current,
                                                    `surat-jalan-${lastDeliveryNote.delivery_note_number}.pdf`
                                                );
                                            }
                                        }}
                                    >
                                        📄 Export PDF
                                    </button>
                                </>
                            ) : lastTransaction && (
                                <>
                                    <button
                                        className="btn btn-success btn-lg"
                                        onClick={() => {
                                            if (receiptRef.current && lastTransaction) {
                                                PrintService.print(receiptRef.current, `Nota - ${lastTransaction.transaction_number}`);
                                            }
                                        }}
                                    >
                                        🖨️ Print Nota
                                    </button>
                                    <button
                                        className="btn btn-secondary"
                                        onClick={async () => {
                                            if (receiptRef.current && lastTransaction) {
                                                await PrintService.exportToPDF(
                                                    receiptRef.current,
                                                    `nota-${lastTransaction.transaction_number}.pdf`
                                                );
                                            }
                                        }}
                                    >
                                        📄 Export PDF
                                    </button>
                                </>
                            )}

                            <button
                                className="btn btn-secondary"
                                onClick={() => setShowSuccessModal(false)}
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </Modal>
            )}

            {/* Hidden Print Templates */}
            <div style={{ display: 'none' }}>
                {lastTransaction && (
                    <PrintReceipt
                        ref={receiptRef}
                        transaction={{ ...lastTransaction, items: lastItems }}
                    />
                )}
                {lastDeliveryNote && (
                    <PrintDeliveryNote
                        ref={deliveryNoteRef}
                        deliveryNote={lastDeliveryNote}
                        items={lastItems}
                    />
                )}
            </div>
        </div>
    );
};
