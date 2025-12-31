import React from 'react';
import { format } from 'date-fns';

interface PrintInvoiceProps {
    invoice: any;
}

export const PrintInvoice = React.forwardRef<HTMLDivElement, PrintInvoiceProps>(
    ({ invoice }, ref) => {
        const customer = Array.isArray(invoice.customer) ? invoice.customer[0] : invoice.customer;
        const items = invoice.items || [];

        return (
            <div
                ref={ref}
                style={{
                    width: '210mm',
                    padding: '20mm',
                    fontFamily: 'Arial, sans-serif',
                    fontSize: '11pt',
                    color: '#000',
                    background: '#fff',
                }}
            >
                {/* Letterhead */}
                <div style={{ borderBottom: '3px solid #000', paddingBottom: '15px', marginBottom: '20px' }}>
                    <div style={{ fontSize: '24pt', fontWeight: 'bold' }}>TOKO ALAT TEKNIK</div>
                    <div style={{ fontSize: '10pt', marginTop: '5px', color: '#555' }}>
                        Jl. Contoh No. 123, Kota | Telp: 021-12345678 | Email: info@tokoalat.com
                    </div>
                </div>

                {/* Invoice Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '30px' }}>
                    <div>
                        <div style={{ fontSize: '18pt', fontWeight: 'bold', marginBottom: '10px' }}>INVOICE</div>
                        <div style={{ fontSize: '10pt' }}>
                            <strong>No. Invoice:</strong> {invoice.invoice_number}<br />
                            <strong>Tanggal:</strong> {format(new Date(invoice.invoice_date), 'dd MMMM yyyy')}<br />
                            <strong>Jatuh Tempo:</strong> {format(new Date(invoice.due_date), 'dd MMMM yyyy')}
                        </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '10pt' }}>
                            <strong>Kepada:</strong><br />
                            <div style={{ marginTop: '5px', fontSize: '12pt', fontWeight: 'bold' }}>
                                {customer?.name}
                            </div>
                            {customer?.phone && <div>{customer.phone}</div>}
                            {customer?.address && <div style={{ maxWidth: '200px', marginTop: '5px' }}>{customer.address}</div>}
                        </div>
                    </div>
                </div>

                {/* Items Table */}
                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
                    <thead>
                        <tr style={{ background: '#f0f0f0', borderTop: '2px solid #000', borderBottom: '2px solid #000' }}>
                            <th style={{ padding: '10px', textAlign: 'left' }}>No. Surat Jalan</th>
                            <th style={{ padding: '10px', textAlign: 'left' }}>Tanggal</th>
                            <th style={{ padding: '10px', textAlign: 'right' }}>Jumlah</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item: any, index: number) => {
                            const dn = item.delivery_note;
                            return (
                                <tr key={index} style={{ borderBottom: '1px solid #ddd' }}>
                                    <td style={{ padding: '8px' }}>{dn?.delivery_note_number || '-'}</td>
                                    <td style={{ padding: '8px' }}>
                                        {dn?.delivery_date
                                            ? format(new Date(dn.delivery_date), 'dd/MM/yyyy')
                                            : '-'}
                                    </td>
                                    <td style={{ padding: '8px', textAlign: 'right' }}>
                                        Rp {(item.amount || 0).toLocaleString('id-ID')}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>

                {/* Total */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '30px' }}>
                    <div style={{ width: '300px', border: '2px solid #000', padding: '15px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <span>Total:</span>
                            <strong>Rp {invoice.total_amount.toLocaleString('id-ID')}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#28a745' }}>
                            <span>Dibayar:</span>
                            <strong>Rp {invoice.paid_amount.toLocaleString('id-ID')}</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid #000', fontSize: '14pt', fontWeight: 'bold' }}>
                            <span>Sisa:</span>
                            <span style={{ color: invoice.paid_amount >= invoice.total_amount ? '#28a745' : '#dc3545' }}>
                                Rp {(invoice.total_amount - invoice.paid_amount).toLocaleString('id-ID')}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Payment Info */}
                <div style={{ padding: '15px', background: '#f9f9f9', marginBottom: '30px', fontSize: '10pt' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>INFORMASI PEMBAYARAN:</div>
                    <div>Bank: BCA - No. Rek: 1234567890 a.n. Toko Alat Teknik</div>
                    <div>Atau pembayaran tunai di toko</div>
                </div>

                {/* Terms */}
                <div style={{ fontSize: '9pt', color: '#666', marginBottom: '40px' }}>
                    <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>Syarat & Ketentuan:</div>
                    <ol style={{ margin: '0', paddingLeft: '20px' }}>
                        <li>Pembayaran dilakukan paling lambat sesuai tanggal jatuh tempo</li>
                        <li>Keterlambatan pembayaran dikenakan denda 2% per bulan</li>
                        <li>Pengiriman dilakukan setelah pembayaran diterima</li>
                    </ol>
                </div>

                {/* Signature */}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <div style={{ textAlign: 'center', width: '200px' }}>
                        <div style={{ marginBottom: '60px' }}>Penerima,</div>
                        <div style={{ borderTop: '1px solid #000', paddingTop: '5px' }}>
                            ({customer?.name})
                        </div>
                    </div>
                    <div style={{ textAlign: 'center', width: '200px' }}>
                        <div style={{ marginBottom: '60px' }}>Hormat kami,</div>
                        <div style={{ borderTop: '1px solid #000', paddingTop: '5px' }}>
                            (Toko Alat Teknik)
                        </div>
                    </div>
                </div>
            </div>
        );
    }
);

PrintInvoice.displayName = 'PrintInvoice';
