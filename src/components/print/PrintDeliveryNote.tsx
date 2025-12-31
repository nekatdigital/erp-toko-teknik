import React from 'react';
import { format } from 'date-fns';
import { DeliveryNote, TransactionItem } from '@/types';

interface PrintDeliveryNoteProps {
    deliveryNote: DeliveryNote;
    items: TransactionItem[];
}

export const PrintDeliveryNote = React.forwardRef<HTMLDivElement, PrintDeliveryNoteProps>(
    ({ deliveryNote, items }, ref) => {
        const customer = deliveryNote.customer;

        return (
            <div
                ref={ref}
                style={{
                    width: '210mm',
                    padding: '15mm',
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

                {/* Document Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '25px' }}>
                    <div>
                        <div style={{ fontSize: '18pt', fontWeight: 'bold', marginBottom: '10px' }}>
                            SURAT JALAN
                        </div>
                        <div style={{ fontSize: '10pt' }}>
                            <strong>No. Surat Jalan:</strong> {deliveryNote.delivery_note_number}<br />
                            <strong>Tanggal:</strong> {format(new Date(deliveryNote.delivery_date), 'dd MMMM yyyy')}
                        </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '10pt' }}>
                            <strong>Kepada Yth:</strong><br />
                            <div style={{ marginTop: '5px', fontSize: '12pt', fontWeight: 'bold' }}>
                                {customer?.name}
                            </div>
                            {customer?.phone && <div>{customer.phone}</div>}
                            {customer?.address && (
                                <div style={{ maxWidth: '200px', marginTop: '5px' }}>{customer.address}</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Items Table */}
                <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '30px' }}>
                    <thead>
                        <tr style={{ background: '#f0f0f0', borderTop: '2px solid #000', borderBottom: '2px solid #000' }}>
                            <th style={{ padding: '10px', textAlign: 'center', width: '50px' }}>No</th>
                            <th style={{ padding: '10px', textAlign: 'left' }}>SKU</th>
                            <th style={{ padding: '10px', textAlign: 'left' }}>Nama Barang</th>
                            <th style={{ padding: '10px', textAlign: 'center' }}>Satuan</th>
                            <th style={{ padding: '10px', textAlign: 'center' }}>Qty</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={item.id} style={{ borderBottom: '1px solid #ddd' }}>
                                <td style={{ padding: '8px', textAlign: 'center' }}>{index + 1}</td>
                                <td style={{ padding: '8px', fontFamily: 'monospace' }}>{item.sku}</td>
                                <td style={{ padding: '8px' }}>{item.product_name}</td>
                                <td style={{ padding: '8px', textAlign: 'center' }}>-</td>
                                <td style={{ padding: '8px', textAlign: 'center', fontWeight: 'bold' }}>
                                    {item.quantity}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Notes */}
                {deliveryNote.notes && (
                    <div style={{ marginBottom: '30px', padding: '10px', background: '#f9f9f9', fontSize: '10pt' }}>
                        <strong>Catatan:</strong> {deliveryNote.notes}
                    </div>
                )}

                {/* Important Notice */}
                <div style={{ fontSize: '9pt', color: '#666', marginBottom: '30px', fontStyle: 'italic' }}>
                    * Barang yang sudah dikirim menjadi tanggung jawab penerima<br />
                    * Surat jalan ini merupakan bukti pengiriman barang
                </div>

                {/* Signatures */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '40px' }}>
                    <div style={{ textAlign: 'center', width: '150px' }}>
                        <div style={{ marginBottom: '60px' }}>Pengirim,</div>
                        <div style={{ borderTop: '1px solid #000', paddingTop: '5px' }}>
                            ( __________________ )
                        </div>
                    </div>
                    <div style={{ textAlign: 'center', width: '150px' }}>
                        <div style={{ marginBottom: '60px' }}>Driver,</div>
                        <div style={{ borderTop: '1px solid #000', paddingTop: '5px' }}>
                            ( __________________ )
                        </div>
                    </div>
                    <div style={{ textAlign: 'center', width: '150px' }}>
                        <div style={{ marginBottom: '60px' }}>Penerima,</div>
                        <div style={{ borderTop: '1px solid #000', paddingTop: '5px' }}>
                            ( {customer?.name} )
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div style={{ marginTop: '40px', textAlign: 'center', fontSize: '8pt', color: '#999' }}>
                    Dokumen ini dicetak secara otomatis oleh sistem ERP Toko Alat Teknik
                </div>
            </div>
        );
    }
);

PrintDeliveryNote.displayName = 'PrintDeliveryNote';
