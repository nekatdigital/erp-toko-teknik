import React, { useState, useEffect, useRef } from 'react';
import { format, startOfMonth, endOfMonth } from 'date-fns';
import { InventoryService } from '@/services/inventory.service';
import { PrintService } from '@/services/print.service';
import { PrintStockMovement } from '@/components/print/PrintStockMovement';

interface MovementWithProduct {
    id: string;
    product_id: string;
    movement_type: 'SALE' | 'PURCHASE' | 'ADJUSTMENT' | 'TRANSFER';
    quantity: number;
    stock_type: 'OFFLINE' | 'ONLINE';
    reference_type?: string;
    reference_id?: string;
    notes?: string;
    created_by?: string;
    created_at: string;
    product?: {
        id: string;
        sku: string;
        name: string;
        unit: string;
    };
}

export const StockMovementPage: React.FC = () => {
    const [movements, setMovements] = useState<MovementWithProduct[]>([]);
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState(format(endOfMonth(new Date()), 'yyyy-MM-dd'));
    const [movementType, setMovementType] = useState<string>('');
    const [stockType, setStockType] = useState<string>('');
    const printRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        loadMovements();
    }, []);

    const loadMovements = async () => {
        setLoading(true);
        try {
            const filters: any = {};
            if (startDate) filters.startDate = new Date(startDate);
            if (endDate) {
                const end = new Date(endDate);
                end.setHours(23, 59, 59, 999);
                filters.endDate = end;
            }
            if (movementType) filters.movementType = movementType;
            if (stockType) filters.stockType = stockType;

            const data = await InventoryService.getAllMovements(filters);
            setMovements(data);
        } catch (error) {
            console.error('Error loading movements:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleFilter = () => {
        loadMovements();
    };

    const handlePrint = () => {
        if (printRef.current) {
            PrintService.print(printRef.current, 'Laporan Stock Movement');
        }
    };

    const handleExportPDF = async () => {
        if (printRef.current) {
            await PrintService.exportToPDF(
                printRef.current,
                `stock-movement-${format(new Date(), 'yyyyMMdd')}.pdf`
            );
        }
    };

    // Calculate summary
    const summary = movements.reduce(
        (acc, m) => {
            if (m.quantity > 0) {
                acc.totalIn += m.quantity;
            } else {
                acc.totalOut += Math.abs(m.quantity);
            }
            return acc;
        },
        { totalIn: 0, totalOut: 0 }
    );

    const getMovementBadge = (type: string) => {
        switch (type) {
            case 'SALE':
                return <span className="badge badge-error">SALE</span>;
            case 'PURCHASE':
                return <span className="badge badge-success">PURCHASE</span>;
            case 'ADJUSTMENT':
                return <span className="badge badge-warning">ADJUSTMENT</span>;
            case 'TRANSFER':
                return <span className="badge badge-info">TRANSFER</span>;
            default:
                return <span className="badge">{type}</span>;
        }
    };

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">📊 Laporan Stock Movement</h1>
                <p className="page-subtitle">Track all inventory movements</p>
            </div>

            {/* Filter Section */}
            <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
                <div className="card-header">
                    <h3 className="card-title">Filter</h3>
                </div>
                <div className="grid grid-4" style={{ gap: 'var(--space-md)' }}>
                    <div className="form-group">
                        <label className="form-label">Dari Tanggal</label>
                        <input
                            type="date"
                            className="form-input"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Sampai Tanggal</label>
                        <input
                            type="date"
                            className="form-input"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Tipe Movement</label>
                        <select
                            className="form-select"
                            value={movementType}
                            onChange={(e) => setMovementType(e.target.value)}
                        >
                            <option value="">Semua</option>
                            <option value="SALE">SALE</option>
                            <option value="PURCHASE">PURCHASE</option>
                            <option value="ADJUSTMENT">ADJUSTMENT</option>
                            <option value="TRANSFER">TRANSFER</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Stock Type</label>
                        <select
                            className="form-select"
                            value={stockType}
                            onChange={(e) => setStockType(e.target.value)}
                        >
                            <option value="">Semua</option>
                            <option value="OFFLINE">OFFLINE (Toko)</option>
                            <option value="ONLINE">ONLINE</option>
                        </select>
                    </div>
                </div>
                <div style={{ marginTop: 'var(--space-md)', display: 'flex', gap: 'var(--space-sm)' }}>
                    <button className="btn btn-primary" onClick={handleFilter} disabled={loading}>
                        {loading ? 'Loading...' : '🔍 Filter'}
                    </button>
                    <button className="btn btn-secondary" onClick={handlePrint}>
                        🖨️ Print
                    </button>
                    <button className="btn btn-secondary" onClick={handleExportPDF}>
                        📄 Export PDF
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-3" style={{ gap: 'var(--space-md)', marginBottom: 'var(--space-lg)' }}>
                <div className="card" style={{ textAlign: 'center' }}>
                    <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>Total Masuk</div>
                    <div className="text-success" style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700 }}>
                        +{summary.totalIn.toLocaleString('id-ID')}
                    </div>
                </div>
                <div className="card" style={{ textAlign: 'center' }}>
                    <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>Total Keluar</div>
                    <div className="text-error" style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700 }}>
                        -{summary.totalOut.toLocaleString('id-ID')}
                    </div>
                </div>
                <div className="card" style={{ textAlign: 'center' }}>
                    <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>Net Change</div>
                    <div
                        style={{
                            fontSize: 'var(--font-size-2xl)',
                            fontWeight: 700,
                            color: summary.totalIn - summary.totalOut >= 0 ? 'var(--color-success)' : 'var(--color-error)',
                        }}
                    >
                        {summary.totalIn - summary.totalOut >= 0 ? '+' : ''}
                        {(summary.totalIn - summary.totalOut).toLocaleString('id-ID')}
                    </div>
                </div>
            </div>

            {/* Movement Table */}
            <div className="card">
                <div className="card-header">
                    <h3 className="card-title">Movement History ({movements.length} records)</h3>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Tanggal</th>
                                <th>SKU</th>
                                <th>Produk</th>
                                <th>Tipe</th>
                                <th>Stock</th>
                                <th style={{ textAlign: 'right' }}>Qty</th>
                                <th>Notes</th>
                            </tr>
                        </thead>
                        <tbody>
                            {movements.length === 0 ? (
                                <tr>
                                    <td colSpan={7} style={{ textAlign: 'center', padding: 'var(--space-xl)' }}>
                                        {loading ? 'Loading...' : 'Tidak ada data movement'}
                                    </td>
                                </tr>
                            ) : (
                                movements.map((m) => (
                                    <tr key={m.id}>
                                        <td>{format(new Date(m.created_at), 'dd/MM/yyyy HH:mm')}</td>
                                        <td>
                                            <code style={{ fontSize: 'var(--font-size-sm)' }}>
                                                {m.product?.sku || '-'}
                                            </code>
                                        </td>
                                        <td>{m.product?.name || '-'}</td>
                                        <td>{getMovementBadge(m.movement_type)}</td>
                                        <td>
                                            <span
                                                className="badge"
                                                style={{
                                                    background:
                                                        m.stock_type === 'OFFLINE'
                                                            ? 'hsla(220, 90%, 56%, 0.2)'
                                                            : 'hsla(280, 90%, 56%, 0.2)',
                                                }}
                                            >
                                                {m.stock_type}
                                            </span>
                                        </td>
                                        <td
                                            style={{
                                                textAlign: 'right',
                                                fontWeight: 600,
                                                color: m.quantity >= 0 ? 'var(--color-success)' : 'var(--color-error)',
                                            }}
                                        >
                                            {m.quantity >= 0 ? '+' : ''}
                                            {m.quantity} {m.product?.unit || ''}
                                        </td>
                                        <td className="text-muted" style={{ fontSize: 'var(--font-size-sm)', maxWidth: '200px' }}>
                                            {m.notes || '-'}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Hidden Print Template */}
            <div style={{ display: 'none' }}>
                <PrintStockMovement
                    ref={printRef}
                    movements={movements}
                    startDate={startDate}
                    endDate={endDate}
                    summary={summary}
                />
            </div>
        </div>
    );
};
