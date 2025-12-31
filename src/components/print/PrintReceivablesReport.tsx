import React, { forwardRef } from 'react';
import { format } from 'date-fns';

interface AgingBucket {
    label: string;
    amount: number;
    count: number;
    invoices: any[];
}

interface ReceivablesReportData {
    aging: {
        current: AgingBucket;
        days31_60: AgingBucket;
        days61_90: AgingBucket;
        over90: AgingBucket;
    };
    totalOutstanding: number;
    totalCount: number;
}

export const PrintReceivablesReport = forwardRef<HTMLDivElement, ReceivablesReportData>(
    ({ aging, totalOutstanding, totalCount }, ref) => {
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
            marginTop: '15px',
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

        const agingBuckets = [
            { key: 'current', data: aging?.current, color: '#16a34a' },
            { key: 'days31_60', data: aging?.days31_60, color: '#ca8a04' },
            { key: 'days61_90', data: aging?.days61_90, color: '#ea580c' },
            { key: 'over90', data: aging?.over90, color: '#dc2626' },
        ];

        return (
            <div ref={ref} style={printStyles}>
                {/* Header */}
                <div style={headerStyles}>
                    <h1 style={{ margin: 0, fontSize: '24px' }}>LAPORAN PIUTANG / AGING REPORT</h1>
                    <p style={{ margin: '10px 0 0 0', color: '#666' }}>
                        Per Tanggal: {format(new Date(), 'dd MMMM yyyy')}
                    </p>
                    <p style={{ margin: '5px 0 0 0', fontSize: '12px', color: '#999' }}>
                        Dicetak: {format(new Date(), 'dd MMMM yyyy HH:mm')}
                    </p>
                </div>

                {/* Total Outstanding */}
                <div style={{ textAlign: 'center', marginBottom: '25px', padding: '20px', background: '#fff5f5', border: '2px solid #fecaca', borderRadius: '8px' }}>
                    <div style={{ fontSize: '14px', color: '#666' }}>Total Piutang Outstanding</div>
                    <div style={{ fontSize: '32px', fontWeight: 700, color: '#dc2626' }}>
                        Rp {(totalOutstanding || 0).toLocaleString('id-ID')}
                    </div>
                    <div style={{ fontSize: '13px', color: '#999', marginTop: '5px' }}>
                        {totalCount || 0} Invoice
                    </div>
                </div>

                {/* Aging Summary Table */}
                <h3 style={{ marginBottom: '10px' }}>Ringkasan Aging</h3>
                <table style={tableStyles}>
                    <thead>
                        <tr>
                            <th style={thStyles}>Kategori Umur</th>
                            <th style={{ ...thStyles, textAlign: 'center' }}>Jumlah Invoice</th>
                            <th style={{ ...thStyles, textAlign: 'right' }}>Outstanding</th>
                            <th style={{ ...thStyles, textAlign: 'right' }}>% Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {agingBuckets.map((bucket) => {
                            const percentage = totalOutstanding > 0
                                ? ((bucket.data?.amount || 0) / totalOutstanding * 100).toFixed(1)
                                : '0.0';
                            return (
                                <tr key={bucket.key}>
                                    <td style={{ ...tdStyles, fontWeight: 600, color: bucket.color }}>
                                        {bucket.data?.label || '-'}
                                    </td>
                                    <td style={{ ...tdStyles, textAlign: 'center' }}>
                                        {bucket.data?.count || 0}
                                    </td>
                                    <td style={{ ...tdStyles, textAlign: 'right', fontWeight: 600 }}>
                                        Rp {(bucket.data?.amount || 0).toLocaleString('id-ID')}
                                    </td>
                                    <td style={{ ...tdStyles, textAlign: 'right' }}>
                                        {percentage}%
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                    <tfoot>
                        <tr>
                            <td style={{ ...tdStyles, fontWeight: 700 }}>TOTAL</td>
                            <td style={{ ...tdStyles, textAlign: 'center', fontWeight: 700 }}>{totalCount || 0}</td>
                            <td style={{ ...tdStyles, textAlign: 'right', fontWeight: 700 }}>
                                Rp {(totalOutstanding || 0).toLocaleString('id-ID')}
                            </td>
                            <td style={{ ...tdStyles, textAlign: 'right', fontWeight: 700 }}>100%</td>
                        </tr>
                    </tfoot>
                </table>

                {/* Outstanding Invoices by Aging */}
                {agingBuckets.map((bucket) => {
                    if (!bucket.data?.invoices?.length) return null;
                    return (
                        <div key={bucket.key} style={{ marginTop: '25px' }}>
                            <h4 style={{ color: bucket.color, marginBottom: '10px' }}>
                                {bucket.data.label} - {bucket.data.count} Invoice (Rp {bucket.data.amount.toLocaleString('id-ID')})
                            </h4>
                            <table style={tableStyles}>
                                <thead>
                                    <tr>
                                        <th style={thStyles}>No. Invoice</th>
                                        <th style={thStyles}>Pelanggan</th>
                                        <th style={thStyles}>Tanggal Jatuh Tempo</th>
                                        <th style={{ ...thStyles, textAlign: 'right' }}>Outstanding</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {bucket.data.invoices.slice(0, 20).map((inv: any) => {
                                        const customer = Array.isArray(inv.customer) ? inv.customer[0] : inv.customer;
                                        return (
                                            <tr key={inv.id}>
                                                <td style={tdStyles}>{inv.invoice_number}</td>
                                                <td style={tdStyles}>{customer?.name || '-'}</td>
                                                <td style={tdStyles}>
                                                    {inv.due_date ? format(new Date(inv.due_date), 'dd/MM/yyyy') : '-'}
                                                </td>
                                                <td style={{ ...tdStyles, textAlign: 'right', fontWeight: 600 }}>
                                                    Rp {(inv.outstanding || 0).toLocaleString('id-ID')}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                            {bucket.data.invoices.length > 20 && (
                                <p style={{ fontSize: '11px', color: '#999', marginTop: '5px' }}>
                                    * Menampilkan 20 dari {bucket.data.invoices.length} invoice
                                </p>
                            )}
                        </div>
                    );
                })}

                {/* Footer */}
                <div style={{ marginTop: '40px', borderTop: '1px solid #ccc', paddingTop: '15px', fontSize: '11px', color: '#999', textAlign: 'center' }}>
                    <p>ERP Toko Alat Teknik - Laporan Piutang / Aging Report</p>
                </div>
            </div>
        );
    }
);

PrintReceivablesReport.displayName = 'PrintReceivablesReport';
