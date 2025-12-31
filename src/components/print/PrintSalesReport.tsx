import React, { forwardRef } from 'react';
import { format } from 'date-fns';

interface SalesReportData {
    summary: {
        totalSales: number;
        cashSales: number;
        creditSales: number;
        transactionCount: number;
    };
    transactions?: any[];
    startDate: string;
    endDate: string;
}

export const PrintSalesReport = forwardRef<HTMLDivElement, SalesReportData>(
    ({ summary, transactions = [], startDate, endDate }, ref) => {
        const printStyles: React.CSSProperties = {
            fontFamily: 'Arial, sans-serif',
            padding: '20px',
            background: 'white',
            color: 'black',
            maxWidth: '210mm',
        };

        const headerStyles: React.CSSProperties = {
            textAlign: 'center',
            marginBottom: '20px',
            borderBottom: '2px solid #333',
            paddingBottom: '15px',
        };

        const tableStyles: React.CSSProperties = {
            width: '100%',
            borderCollapse: 'collapse',
            marginTop: '20px',
            fontSize: '12px',
        };

        const thStyles: React.CSSProperties = {
            border: '1px solid #ccc',
            padding: '8px',
            background: '#f5f5f5',
            textAlign: 'left',
            fontWeight: 600,
        };

        const tdStyles: React.CSSProperties = {
            border: '1px solid #ccc',
            padding: '8px',
        };

        const summaryCardStyles: React.CSSProperties = {
            display: 'inline-block',
            width: '23%',
            padding: '15px',
            margin: '1%',
            border: '1px solid #ddd',
            borderRadius: '8px',
            textAlign: 'center',
            verticalAlign: 'top',
        };

        return (
            <div ref={ref} style={printStyles}>
                {/* Header */}
                <div style={headerStyles}>
                    <h1 style={{ margin: 0, fontSize: '24px' }}>LAPORAN PENJUALAN</h1>
                    <p style={{ margin: '10px 0 0 0', color: '#666' }}>
                        Periode: {format(new Date(startDate), 'dd MMMM yyyy')} - {format(new Date(endDate), 'dd MMMM yyyy')}
                    </p>
                    <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#999' }}>
                        Dicetak: {format(new Date(), 'dd MMMM yyyy HH:mm')}
                    </p>
                </div>

                {/* Summary Cards */}
                <div style={{ marginBottom: '20px' }}>
                    <div style={summaryCardStyles}>
                        <div style={{ fontSize: '12px', color: '#666' }}>Total Penjualan</div>
                        <div style={{ fontSize: '18px', fontWeight: 700, color: '#2563eb' }}>
                            Rp {(summary?.totalSales || 0).toLocaleString('id-ID')}
                        </div>
                    </div>
                    <div style={summaryCardStyles}>
                        <div style={{ fontSize: '12px', color: '#666' }}>Penjualan Tunai</div>
                        <div style={{ fontSize: '18px', fontWeight: 700, color: '#16a34a' }}>
                            Rp {(summary?.cashSales || 0).toLocaleString('id-ID')}
                        </div>
                    </div>
                    <div style={summaryCardStyles}>
                        <div style={{ fontSize: '12px', color: '#666' }}>Penjualan Kredit</div>
                        <div style={{ fontSize: '18px', fontWeight: 700, color: '#ca8a04' }}>
                            Rp {(summary?.creditSales || 0).toLocaleString('id-ID')}
                        </div>
                    </div>
                    <div style={summaryCardStyles}>
                        <div style={{ fontSize: '12px', color: '#666' }}>Jumlah Transaksi</div>
                        <div style={{ fontSize: '18px', fontWeight: 700 }}>
                            {summary?.transactionCount || 0}
                        </div>
                    </div>
                </div>

                {/* Transaction List */}
                {transactions.length > 0 && (
                    <>
                        <h3 style={{ marginBottom: '10px' }}>Detail Transaksi</h3>
                        <table style={tableStyles}>
                            <thead>
                                <tr>
                                    <th style={thStyles}>Tanggal</th>
                                    <th style={thStyles}>No. Transaksi</th>
                                    <th style={thStyles}>Jenis</th>
                                    <th style={{ ...thStyles, textAlign: 'right' }}>Total</th>
                                </tr>
                            </thead>
                            <tbody>
                                {transactions.slice(0, 50).map((tx: any) => (
                                    <tr key={tx.id}>
                                        <td style={tdStyles}>{format(new Date(tx.transaction_date), 'dd/MM/yyyy')}</td>
                                        <td style={tdStyles}>{tx.transaction_number}</td>
                                        <td style={tdStyles}>
                                            {tx.transaction_type === 'SALE_CASH' ? 'Tunai' : 'Kredit'}
                                        </td>
                                        <td style={{ ...tdStyles, textAlign: 'right', fontWeight: 600 }}>
                                            Rp {tx.total_amount.toLocaleString('id-ID')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td colSpan={3} style={{ ...tdStyles, fontWeight: 700, textAlign: 'right' }}>
                                        TOTAL
                                    </td>
                                    <td style={{ ...tdStyles, fontWeight: 700, textAlign: 'right' }}>
                                        Rp {(summary?.totalSales || 0).toLocaleString('id-ID')}
                                    </td>
                                </tr>
                            </tfoot>
                        </table>
                        {transactions.length > 50 && (
                            <p style={{ fontSize: '11px', color: '#999', marginTop: '10px' }}>
                                * Menampilkan 50 dari {transactions.length} transaksi
                            </p>
                        )}
                    </>
                )}

                {/* Footer */}
                <div style={{ marginTop: '40px', borderTop: '1px solid #ccc', paddingTop: '15px', fontSize: '11px', color: '#999', textAlign: 'center' }}>
                    <p>ERP Toko Alat Teknik - Laporan Penjualan</p>
                </div>
            </div>
        );
    }
);

PrintSalesReport.displayName = 'PrintSalesReport';
