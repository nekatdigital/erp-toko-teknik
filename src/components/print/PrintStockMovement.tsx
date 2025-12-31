import React from 'react';
import { format } from 'date-fns';

interface MovementWithProduct {
    id: string;
    movement_type: 'SALE' | 'PURCHASE' | 'ADJUSTMENT' | 'TRANSFER';
    quantity: number;
    stock_type: 'OFFLINE' | 'ONLINE';
    notes?: string;
    created_at: string;
    product?: {
        sku: string;
        name: string;
        unit: string;
    };
}

interface PrintStockMovementProps {
    movements: MovementWithProduct[];
    startDate: string;
    endDate: string;
    summary: { totalIn: number; totalOut: number };
}

export const PrintStockMovement = React.forwardRef<HTMLDivElement, PrintStockMovementProps>(
    ({ movements, startDate, endDate, summary }, ref) => {
        return (
            <div
                ref={ref}
                style={{
                    width: '210mm',
                    padding: '15mm',
                    fontFamily: 'Arial, sans-serif',
                    fontSize: '10pt',
                    color: '#000',
                    background: '#fff',
                }}
            >
                {/* Header */}
                <div style={{ borderBottom: '2px solid #000', paddingBottom: '10px', marginBottom: '15px' }}>
                    <div style={{ fontSize: '18pt', fontWeight: 'bold' }}>TOKO ALAT TEKNIK</div>
                    <div style={{ fontSize: '14pt', fontWeight: 'bold', marginTop: '5px' }}>
                        LAPORAN STOCK MOVEMENT
                    </div>
                    <div style={{ fontSize: '10pt', marginTop: '5px', color: '#555' }}>
                        Periode: {format(new Date(startDate), 'dd MMM yyyy')} - {format(new Date(endDate), 'dd MMM yyyy')}
                    </div>
                </div>

                {/* Summary */}
                <div style={{ display: 'flex', gap: '20px', marginBottom: '15px' }}>
                    <div style={{ padding: '10px', border: '1px solid #000', flex: 1, textAlign: 'center' }}>
                        <div style={{ fontSize: '9pt', color: '#555' }}>Total Masuk</div>
                        <div style={{ fontSize: '14pt', fontWeight: 'bold', color: '#28a745' }}>
                            +{summary.totalIn.toLocaleString('id-ID')}
                        </div>
                    </div>
                    <div style={{ padding: '10px', border: '1px solid #000', flex: 1, textAlign: 'center' }}>
                        <div style={{ fontSize: '9pt', color: '#555' }}>Total Keluar</div>
                        <div style={{ fontSize: '14pt', fontWeight: 'bold', color: '#dc3545' }}>
                            -{summary.totalOut.toLocaleString('id-ID')}
                        </div>
                    </div>
                    <div style={{ padding: '10px', border: '1px solid #000', flex: 1, textAlign: 'center' }}>
                        <div style={{ fontSize: '9pt', color: '#555' }}>Net Change</div>
                        <div
                            style={{
                                fontSize: '14pt',
                                fontWeight: 'bold',
                                color: summary.totalIn - summary.totalOut >= 0 ? '#28a745' : '#dc3545',
                            }}
                        >
                            {summary.totalIn - summary.totalOut >= 0 ? '+' : ''}
                            {(summary.totalIn - summary.totalOut).toLocaleString('id-ID')}
                        </div>
                    </div>
                </div>

                {/* Table */}
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '9pt' }}>
                    <thead>
                        <tr style={{ background: '#f0f0f0', borderTop: '2px solid #000', borderBottom: '2px solid #000' }}>
                            <th style={{ padding: '8px', textAlign: 'left' }}>Tanggal</th>
                            <th style={{ padding: '8px', textAlign: 'left' }}>SKU</th>
                            <th style={{ padding: '8px', textAlign: 'left' }}>Produk</th>
                            <th style={{ padding: '8px', textAlign: 'center' }}>Tipe</th>
                            <th style={{ padding: '8px', textAlign: 'center' }}>Stock</th>
                            <th style={{ padding: '8px', textAlign: 'right' }}>Qty</th>
                            <th style={{ padding: '8px', textAlign: 'left' }}>Notes</th>
                        </tr>
                    </thead>
                    <tbody>
                        {movements.map((m) => (
                            <tr key={m.id} style={{ borderBottom: '1px solid #ddd' }}>
                                <td style={{ padding: '6px' }}>
                                    {format(new Date(m.created_at), 'dd/MM/yyyy HH:mm')}
                                </td>
                                <td style={{ padding: '6px', fontFamily: 'monospace' }}>
                                    {m.product?.sku || '-'}
                                </td>
                                <td style={{ padding: '6px' }}>{m.product?.name || '-'}</td>
                                <td style={{ padding: '6px', textAlign: 'center' }}>{m.movement_type}</td>
                                <td style={{ padding: '6px', textAlign: 'center' }}>{m.stock_type}</td>
                                <td
                                    style={{
                                        padding: '6px',
                                        textAlign: 'right',
                                        fontWeight: 'bold',
                                        color: m.quantity >= 0 ? '#28a745' : '#dc3545',
                                    }}
                                >
                                    {m.quantity >= 0 ? '+' : ''}
                                    {m.quantity} {m.product?.unit || ''}
                                </td>
                                <td style={{ padding: '6px', fontSize: '8pt', color: '#555' }}>
                                    {m.notes || '-'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Footer */}
                <div style={{ marginTop: '20px', fontSize: '8pt', color: '#555', textAlign: 'center' }}>
                    <div>Dicetak pada: {format(new Date(), 'dd MMMM yyyy HH:mm')}</div>
                    <div>Total {movements.length} record(s)</div>
                </div>
            </div>
        );
    }
);

PrintStockMovement.displayName = 'PrintStockMovement';
