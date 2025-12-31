import React from 'react';
import { format } from 'date-fns';

interface PrintReceiptProps {
    transaction: any;
}

export const PrintReceipt = React.forwardRef<HTMLDivElement, PrintReceiptProps>(
    ({ transaction }, ref) => {
        const items = transaction.items || [];

        return (
            <div
                ref={ref}
                style={{
                    width: '80mm',
                    padding: '10mm',
                    fontFamily: 'monospace',
                    fontSize: '12px',
                    lineHeight: '1.4',
                    color: '#000',
                    background: '#fff',
                }}
            >
                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: '15px', borderBottom: '1px dashed #000', paddingBottom: '10px' }}>
                    <div style={{ fontSize: '16px', fontWeight: 'bold' }}>TOKO ALAT TEKNIK</div>
                    <div style={{ fontSize: '10px', marginTop: '5px' }}>
                        Jl. Contoh No. 123, Kota<br />
                        Telp: 021-12345678
                    </div>
                </div>

                {/* Transaction Info */}
                <div style={{ marginBottom: '10px', fontSize: '11px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>No.:</span>
                        <strong>{transaction.transaction_number}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Tanggal:</span>
                        <span>{format(new Date(transaction.transaction_date), 'dd/MM/yyyy HH:mm')}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>Kasir:</span>
                        <span>Admin</span>
                    </div>
                </div>

                {/* Items */}
                <div style={{ borderTop: '1px dashed #000', borderBottom: '1px dashed #000', padding: '10px 0' }}>
                    {items.map((item: any, index: number) => (
                        <div key={index} style={{ marginBottom: '8px' }}>
                            <div style={{ fontWeight: 'bold' }}>{item.product_name}</div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
                                <span>
                                    {item.quantity} x Rp {item.unit_price.toLocaleString('id-ID')}
                                </span>
                                <strong>Rp {item.subtotal.toLocaleString('id-ID')}</strong>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Total */}
                <div style={{ marginTop: '10px', fontSize: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '14px' }}>
                        <span>TOTAL:</span>
                        <span>Rp {transaction.total_amount.toLocaleString('id-ID')}</span>
                    </div>
                </div>

                {/* Footer */}
                <div style={{ marginTop: '15px', textAlign: 'center', fontSize: '10px', borderTop: '1px dashed #000', paddingTop: '10px' }}>
                    <div>Terima kasih atas kunjungan Anda!</div>
                    <div style={{ marginTop: '5px' }}>Barang yang sudah dibeli tidak dapat ditukar/dikembalikan</div>
                </div>
            </div>
        );
    }
);

PrintReceipt.displayName = 'PrintReceipt';
