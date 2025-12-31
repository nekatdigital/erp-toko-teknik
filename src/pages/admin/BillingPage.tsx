import React, { useState, useEffect, useRef } from 'react';
import { Customer, DeliveryNote, Invoice } from '@/types';
import { BillingService } from '@/services/billing.service';
import { CustomerService } from '@/services/customer.service';
import { PrintService } from '@/services/print.service';
import { PrintInvoice } from '@/components/print/PrintInvoice';
import { Modal } from '@/components/Modal';
import { format } from 'date-fns';

export const BillingPage: React.FC = () => {
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
    const [deliveryNotes, setDeliveryNotes] = useState<DeliveryNote[]>([]);
    const [selectedNotes, setSelectedNotes] = useState<string[]>([]);
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [loading, setLoading] = useState(false);
    const [showInvoiceModal, setShowInvoiceModal] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
    const [paymentAmount, setPaymentAmount] = useState(0);
    const invoicePrintRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        loadCreditCustomers();
        loadInvoices();
    }, []);

    const loadCreditCustomers = async () => {
        const allCustomers = await CustomerService.getAllCustomers();
        setCustomers(allCustomers.filter((c) => c.payment_type === 'CREDIT'));
    };

    const loadInvoices = async () => {
        const data = await BillingService.getInvoices();
        setInvoices(data);
    };

    const handleCustomerChange = async (customerId: string) => {
        setSelectedCustomerId(customerId);
        setSelectedNotes([]);

        if (!customerId) {
            setDeliveryNotes([]);
            return;
        }

        const notes = await BillingService.getOutstandingDeliveryNotes(customerId);
        setDeliveryNotes(notes);
    };

    const toggleNoteSelection = (noteId: string) => {
        setSelectedNotes((prev) =>
            prev.includes(noteId)
                ? prev.filter((id) => id !== noteId)
                : [...prev, noteId]
        );
    };

    const handleGenerateInvoice = async () => {
        if (!selectedCustomerId) {
            alert('Please select a customer');
            return;
        }

        if (selectedNotes.length === 0) {
            alert('Please select at least one delivery note');
            return;
        }

        if (!confirm(`Generate invoice for ${selectedNotes.length} delivery note(s)?`)) return;

        setLoading(true);
        try {
            await BillingService.createInvoiceFromDeliveryNotes(
                selectedCustomerId,
                selectedNotes
            );
            alert('Invoice generated successfully!');

            // Reset and reload
            setSelectedCustomerId('');
            setDeliveryNotes([]);
            setSelectedNotes([]);
            loadInvoices();
        } catch (error: any) {
            console.error('Generate invoice failed:', error);
            alert(`Failed to generate invoice: ${error.message}`);
        } finally {
            setLoading(false);
        }
    };

    const handleViewInvoice = async (invoice: Invoice) => {
        const full = await BillingService.getInvoiceById(invoice.id);
        setSelectedInvoice(full);
        setPaymentAmount(0);
        setShowInvoiceModal(true);
    };

    const handleRecordPayment = async () => {
        if (!selectedInvoice) return;

        if (paymentAmount <= 0) {
            alert('Payment amount must be greater than 0');
            return;
        }

        const remaining = selectedInvoice.total_amount - selectedInvoice.paid_amount;
        if (paymentAmount > remaining) {
            alert(`Payment amount cannot exceed remaining amount: Rp ${remaining.toLocaleString('id-ID')}`);
            return;
        }

        if (!confirm(`Record payment of Rp ${paymentAmount.toLocaleString('id-ID')}?`)) return;

        try {
            await BillingService.recordPayment(selectedInvoice.id, paymentAmount);
            alert('Payment recorded successfully!');
            setShowInvoiceModal(false);
            loadInvoices();
        } catch (error: any) {
            console.error('Record payment failed:', error);
            alert(`Failed to record payment: ${error.message}`);
        }
    };

    const totalSelectedAmount = deliveryNotes
        .filter((note) => selectedNotes.includes(note.id))
        .reduce((sum, note) => {
            const transaction = Array.isArray(note.transaction)
                ? note.transaction[0]
                : note.transaction;
            return sum + (transaction?.total_amount || 0);
        }, 0);

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">🧾 Billing</h1>
                <p className="page-subtitle">Generate monthly invoices for credit customers</p>
            </div>

            <div className="grid grid-2" style={{ alignItems: 'start', gap: 'var(--space-xl)' }}>
                {/* Generate Invoice Section */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Generate New Invoice</h3>
                    </div>

                    <div className="form-group">
                        <label className="form-label">Select Credit Customer *</label>
                        <select
                            className="form-select"
                            value={selectedCustomerId}
                            onChange={(e) => handleCustomerChange(e.target.value)}
                        >
                            <option value="">-- Choose Customer --</option>
                            {customers.map((customer) => (
                                <option key={customer.id} value={customer.id}>
                                    {customer.name} ({customer.code})
                                </option>
                            ))}
                        </select>
                    </div>

                    {selectedCustomerId && (
                        <>
                            <h4 style={{ marginTop: 'var(--space-lg)', marginBottom: 'var(--space-md)' }}>
                                Outstanding Delivery Notes
                            </h4>

                            {deliveryNotes.length === 0 ? (
                                <div className="empty-state">
                                    <p>No outstanding delivery notes for this customer</p>
                                </div>
                            ) : (
                                <>
                                    <div style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: 'var(--space-md)' }}>
                                        {deliveryNotes.map((note) => {
                                            const transaction = Array.isArray(note.transaction)
                                                ? note.transaction[0]
                                                : note.transaction;
                                            const amount = transaction?.total_amount || 0;

                                            return (
                                                <div
                                                    key={note.id}
                                                    style={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 'var(--space-md)',
                                                        padding: 'var(--space-md)',
                                                        background: selectedNotes.includes(note.id)
                                                            ? 'hsla(220, 90%, 56%, 0.1)'
                                                            : 'var(--color-bg-tertiary)',
                                                        borderRadius: 'var(--radius-md)',
                                                        marginBottom: 'var(--space-sm)',
                                                        cursor: 'pointer',
                                                        border: selectedNotes.includes(note.id)
                                                            ? '2px solid var(--color-primary)'
                                                            : '2px solid transparent',
                                                    }}
                                                    onClick={() => toggleNoteSelection(note.id)}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedNotes.includes(note.id)}
                                                        onChange={() => toggleNoteSelection(note.id)}
                                                        style={{ cursor: 'pointer' }}
                                                    />
                                                    <div style={{ flex: 1 }}>
                                                        <div>
                                                            <strong>{note.delivery_note_number}</strong>
                                                        </div>
                                                        <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                                                            {format(new Date(note.delivery_date), 'dd MMM yyyy')}
                                                        </div>
                                                    </div>
                                                    <div style={{ textAlign: 'right' }}>
                                                        <div className="text-success" style={{ fontWeight: 600 }}>
                                                            Rp {amount.toLocaleString('id-ID')}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {selectedNotes.length > 0 && (
                                        <div
                                            style={{
                                                padding: 'var(--space-lg)',
                                                background: 'var(--color-bg-elevated)',
                                                borderRadius: 'var(--radius-md)',
                                                marginBottom: 'var(--space-md)',
                                            }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-sm)' }}>
                                                <span>Selected Notes:</span>
                                                <strong>{selectedNotes.length}</strong>
                                            </div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                                <span>Total Amount:</span>
                                                <strong style={{ fontSize: 'var(--font-size-xl)', color: 'var(--color-primary)' }}>
                                                    Rp {totalSelectedAmount.toLocaleString('id-ID')}
                                                </strong>
                                            </div>
                                        </div>
                                    )}

                                    <button
                                        className="btn btn-primary btn-lg"
                                        style={{ width: '100%' }}
                                        onClick={handleGenerateInvoice}
                                        disabled={loading || selectedNotes.length === 0}
                                    >
                                        {loading ? 'Generating...' : `✅ Generate Invoice (${selectedNotes.length} notes)`}
                                    </button>
                                </>
                            )}
                        </>
                    )}
                </div>

                {/* Invoices List */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Recent Invoices</h3>
                    </div>

                    <div style={{ maxHeight: '600px', overflowY: 'auto' }}>
                        {invoices.length === 0 ? (
                            <div className="empty-state">
                                <p>No invoices yet</p>
                            </div>
                        ) : (
                            invoices.map((invoice) => {
                                const customer = Array.isArray(invoice.customer)
                                    ? invoice.customer[0]
                                    : invoice.customer;
                                const remaining = invoice.total_amount - invoice.paid_amount;

                                return (
                                    <div
                                        key={invoice.id}
                                        style={{
                                            padding: 'var(--space-md)',
                                            borderBottom: '1px solid var(--color-border)',
                                            cursor: 'pointer',
                                        }}
                                        onClick={() => handleViewInvoice(invoice)}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = 'var(--color-bg-tertiary)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = 'transparent';
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-xs)' }}>
                                            <div>
                                                <strong>{invoice.invoice_number}</strong>
                                                <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                                                    {customer?.name}
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                {invoice.payment_status === 'PAID' ? (
                                                    <span className="badge badge-success">PAID</span>
                                                ) : invoice.payment_status === 'PARTIAL' ? (
                                                    <span className="badge badge-warning">PARTIAL</span>
                                                ) : (
                                                    <span className="badge badge-error">UNPAID</span>
                                                )}
                                            </div>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                                                {format(new Date(invoice.invoice_date), 'dd MMM yyyy')}
                                            </div>
                                            <div>
                                                <span className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                                                    Rp {invoice.total_amount.toLocaleString('id-ID')}
                                                </span>
                                                {remaining > 0 && (
                                                    <div className="text-error" style={{ fontSize: 'var(--font-size-sm)' }}>
                                                        Outstanding: Rp {remaining.toLocaleString('id-ID')}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>

            {/* Invoice Detail Modal */}
            {showInvoiceModal && selectedInvoice && (
                <Modal
                    isOpen={showInvoiceModal}
                    onClose={() => setShowInvoiceModal(false)}
                    title={`Invoice: ${selectedInvoice.invoice_number}`}
                    size="lg"
                >
                    <div>
                        <div style={{ marginBottom: 'var(--space-lg)' }}>
                            <div className="grid grid-2">
                                <div>
                                    <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>Customer</div>
                                    <div><strong>{selectedInvoice.customer?.name}</strong></div>
                                </div>
                                <div>
                                    <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>Invoice Date</div>
                                    <div>{format(new Date(selectedInvoice.invoice_date), 'dd MMM yyyy')}</div>
                                </div>
                            </div>
                        </div>

                        <h4 style={{ marginBottom: 'var(--space-md)' }}>Invoice Summary</h4>
                        <div style={{ background: 'var(--color-bg-elevated)', padding: 'var(--space-lg)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-lg)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-sm)' }}>
                                <span>Total Amount:</span>
                                <strong>Rp {selectedInvoice.total_amount.toLocaleString('id-ID')}</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-sm)' }}>
                                <span>Paid Amount:</span>
                                <span className="text-success">Rp {selectedInvoice.paid_amount.toLocaleString('id-ID')}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 'var(--space-sm)', borderTop: '1px solid var(--color-border)' }}>
                                <span>Remaining:</span>
                                <strong className="text-error" style={{ fontSize: 'var(--font-size-xl)' }}>
                                    Rp {(selectedInvoice.total_amount - selectedInvoice.paid_amount).toLocaleString('id-ID')}
                                </strong>
                            </div>
                        </div>

                        {selectedInvoice.payment_status !== 'PAID' && (
                            <>
                                <h4 style={{ marginBottom: 'var(--space-md)' }}>Record Payment</h4>
                                <div className="form-group">
                                    <label className="form-label">Payment Amount (Rp)</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        value={paymentAmount}
                                        onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                                        placeholder="Enter payment amount..."
                                        min="0"
                                        max={selectedInvoice.total_amount - selectedInvoice.paid_amount}
                                    />
                                </div>
                                <button
                                    className="btn btn-success"
                                    style={{ width: '100%' }}
                                    onClick={handleRecordPayment}
                                    disabled={paymentAmount <= 0}
                                >
                                    Record Payment
                                </button>
                            </>
                        )}

                        {/* Print Buttons */}
                        <div style={{ marginTop: 'var(--space-lg)', display: 'flex', gap: 'var(--space-sm)' }}>
                            <button
                                className="btn btn-primary"
                                style={{ flex: 1 }}
                                onClick={() => {
                                    if (invoicePrintRef.current) {
                                        PrintService.print(invoicePrintRef.current, `Invoice - ${selectedInvoice.invoice_number}`);
                                    }
                                }}
                            >
                                🖨️ Print Invoice
                            </button>
                            <button
                                className="btn btn-secondary"
                                style={{ flex: 1 }}
                                onClick={async () => {
                                    if (invoicePrintRef.current) {
                                        await PrintService.exportToPDF(
                                            invoicePrintRef.current,
                                            `invoice-${selectedInvoice.invoice_number}.pdf`
                                        );
                                    }
                                }}
                            >
                                📄 Export PDF
                            </button>
                        </div>
                    </div>
                </Modal>
            )}

            {/* Hidden Print Template */}
            {selectedInvoice && (
                <div style={{ display: 'none' }}>
                    <PrintInvoice
                        ref={invoicePrintRef}
                        invoice={selectedInvoice}
                    />
                </div>
            )}
        </div>
    );
};
