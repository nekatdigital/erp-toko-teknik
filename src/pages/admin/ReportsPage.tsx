import React, { useState, useEffect, useRef } from 'react';
import { format, startOfMonth, endOfMonth, startOfDay, subDays, subMonths, startOfYear } from 'date-fns';
import { ReportsService } from '@/services/reports.service';
import { PrintService } from '@/services/print.service';
import {
    LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

type TabType = 'sales' | 'customers' | 'receivables' | 'products';

const COLORS = ['#4f8cff', '#22c55e', '#eab308', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

export const ReportsPage: React.FC = () => {
    const [activeTab, setActiveTab] = useState<TabType>('sales');
    const [startDate, setStartDate] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [loading, setLoading] = useState(false);

    // Sales data
    const [salesSummary, setSalesSummary] = useState<any>(null);
    const [salesByDate, setSalesByDate] = useState<any[]>([]);
    const [salesByCategory, setSalesByCategory] = useState<any[]>([]);

    // Customer data
    const [topCustomers, setTopCustomers] = useState<any[]>([]);

    // Receivables data
    const [receivablesAging, setReceivablesAging] = useState<any>(null);

    // Products data
    const [topProducts, setTopProducts] = useState<any[]>([]);
    const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);

    const printRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        loadData();
    }, [activeTab, startDate, endDate]);

    const loadData = async () => {
        setLoading(true);
        const start = new Date(startDate);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        try {
            switch (activeTab) {
                case 'sales':
                    const [summary, byDate, byCategory] = await Promise.all([
                        ReportsService.getSalesSummary(start, end),
                        ReportsService.getSalesByDate(start, end),
                        ReportsService.getSalesByCategory(start, end),
                    ]);
                    setSalesSummary(summary);
                    setSalesByDate(byDate);
                    setSalesByCategory(byCategory);
                    break;

                case 'customers':
                    const customers = await ReportsService.getSalesByCustomer(start, end, 10);
                    setTopCustomers(customers);
                    break;

                case 'receivables':
                    const aging = await ReportsService.getReceivablesAging();
                    setReceivablesAging(aging);
                    break;

                case 'products':
                    const [products, dashboardData] = await Promise.all([
                        ReportsService.getTopProducts(10, start, end),
                        ReportsService.getDashboardSummary(),
                    ]);
                    setTopProducts(products);
                    setLowStockProducts(dashboardData.lowStockProducts || []);
                    break;
            }
        } catch (error) {
            console.error('Error loading report data:', error);
        } finally {
            setLoading(false);
        }
    };

    const applyPreset = (preset: string) => {
        const now = new Date();
        switch (preset) {
            case 'today':
                setStartDate(format(startOfDay(now), 'yyyy-MM-dd'));
                setEndDate(format(now, 'yyyy-MM-dd'));
                break;
            case 'week':
                setStartDate(format(subDays(now, 7), 'yyyy-MM-dd'));
                setEndDate(format(now, 'yyyy-MM-dd'));
                break;
            case 'month':
                setStartDate(format(startOfMonth(now), 'yyyy-MM-dd'));
                setEndDate(format(endOfMonth(now), 'yyyy-MM-dd'));
                break;
            case 'lastMonth':
                const lastMonth = subMonths(now, 1);
                setStartDate(format(startOfMonth(lastMonth), 'yyyy-MM-dd'));
                setEndDate(format(endOfMonth(lastMonth), 'yyyy-MM-dd'));
                break;
            case 'year':
                setStartDate(format(startOfYear(now), 'yyyy-MM-dd'));
                setEndDate(format(now, 'yyyy-MM-dd'));
                break;
        }
    };

    const handlePrint = () => {
        if (printRef.current) {
            PrintService.print(printRef.current, `Laporan ${activeTab}`);
        }
    };

    const handleExportPDF = async () => {
        if (printRef.current) {
            await PrintService.exportToPDF(
                printRef.current,
                `report-${activeTab}-${format(new Date(), 'yyyyMMdd')}.pdf`
            );
        }
    };

    const renderTabContent = () => {
        if (loading) {
            return (
                <div className="empty-state">
                    <p>Loading...</p>
                </div>
            );
        }

        switch (activeTab) {
            case 'sales':
                return renderSalesReport();
            case 'customers':
                return renderCustomersReport();
            case 'receivables':
                return renderReceivablesReport();
            case 'products':
                return renderProductsReport();
            default:
                return null;
        }
    };

    const renderSalesReport = () => {
        const paymentTypeData = salesSummary ? [
            { name: 'Tunai', value: salesSummary.cashSales || 0 },
            { name: 'Kredit', value: salesSummary.creditSales || 0 },
        ] : [];

        return (
            <div ref={printRef} className="print-content">
                {/* Summary Cards */}
                <div className="grid grid-4" style={{ marginBottom: 'var(--space-lg)', gap: 'var(--space-md)' }}>
                    <div className="card" style={{ background: 'linear-gradient(135deg, hsla(220, 90%, 56%, 0.1), hsla(220, 90%, 66%, 0.05))' }}>
                        <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-xs)' }}>
                            Total Penjualan
                        </div>
                        <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-primary)' }}>
                            Rp {(salesSummary?.totalSales || 0).toLocaleString('id-ID')}
                        </div>
                    </div>
                    <div className="card" style={{ background: 'linear-gradient(135deg, hsla(142, 71%, 45%, 0.1), hsla(142, 71%, 55%, 0.05))' }}>
                        <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-xs)' }}>
                            Penjualan Tunai
                        </div>
                        <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-success)' }}>
                            Rp {(salesSummary?.cashSales || 0).toLocaleString('id-ID')}
                        </div>
                    </div>
                    <div className="card" style={{ background: 'linear-gradient(135deg, hsla(38, 92%, 50%, 0.1), hsla(38, 92%, 60%, 0.05))' }}>
                        <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-xs)' }}>
                            Penjualan Kredit
                        </div>
                        <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'var(--color-warning)' }}>
                            Rp {(salesSummary?.creditSales || 0).toLocaleString('id-ID')}
                        </div>
                    </div>
                    <div className="card" style={{ background: 'linear-gradient(135deg, hsla(280, 70%, 50%, 0.1), hsla(280, 70%, 60%, 0.05))' }}>
                        <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-xs)' }}>
                            Jumlah Transaksi
                        </div>
                        <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 700, color: 'hsl(280, 70%, 50%)' }}>
                            {salesSummary?.transactionCount || 0}
                        </div>
                    </div>
                </div>

                {/* Charts Row */}
                <div className="grid grid-2" style={{ marginBottom: 'var(--space-lg)', gap: 'var(--space-lg)' }}>
                    {/* Sales Trend Chart */}
                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">Trend Penjualan</h3>
                        </div>
                        {salesByDate.length > 0 ? (
                            <ResponsiveContainer width="100%" height={280}>
                                <LineChart data={salesByDate}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                                    <XAxis
                                        dataKey="date"
                                        tickFormatter={(v) => format(new Date(v), 'dd/MM')}
                                        stroke="var(--color-text-secondary)"
                                    />
                                    <YAxis
                                        tickFormatter={(v) => `${(v / 1000000).toFixed(1)}jt`}
                                        stroke="var(--color-text-secondary)"
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            background: 'var(--color-bg-elevated)',
                                            border: '1px solid var(--color-border)',
                                            borderRadius: 'var(--radius-md)',
                                        }}
                                        formatter={(v: any) => `Rp ${v.toLocaleString('id-ID')}`}
                                        labelFormatter={(l) => format(new Date(l), 'dd MMM yyyy')}
                                    />
                                    <Legend />
                                    <Line type="monotone" dataKey="total" stroke="var(--color-primary)" strokeWidth={2} name="Total" />
                                    <Line type="monotone" dataKey="cash" stroke="var(--color-success)" strokeWidth={2} name="Tunai" />
                                    <Line type="monotone" dataKey="credit" stroke="var(--color-warning)" strokeWidth={2} name="Kredit" />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="empty-state"><p>Belum ada data penjualan</p></div>
                        )}
                    </div>

                    {/* Payment Type Pie Chart */}
                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">Breakdown Pembayaran</h3>
                        </div>
                        {paymentTypeData.some(d => d.value > 0) ? (
                            <ResponsiveContainer width="100%" height={280}>
                                <PieChart>
                                    <Pie
                                        data={paymentTypeData}
                                        dataKey="value"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={100}
                                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                                    >
                                        <Cell fill="var(--color-success)" />
                                        <Cell fill="var(--color-warning)" />
                                    </Pie>
                                    <Tooltip formatter={(v: any) => `Rp ${v.toLocaleString('id-ID')}`} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="empty-state"><p>Belum ada data pembayaran</p></div>
                        )}
                    </div>
                </div>

                {/* Category Chart */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Penjualan per Kategori</h3>
                    </div>
                    {salesByCategory.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={salesByCategory} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                                <XAxis type="number" tickFormatter={(v) => `Rp ${(v / 1000000).toFixed(1)}jt`} stroke="var(--color-text-secondary)" />
                                <YAxis dataKey="categoryName" type="category" width={120} stroke="var(--color-text-secondary)" tick={{ fontSize: 12 }} />
                                <Tooltip formatter={(v: any) => `Rp ${v.toLocaleString('id-ID')}`} contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }} />
                                <Bar dataKey="totalSales" fill="var(--color-primary)" name="Total Penjualan" />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="empty-state"><p>Belum ada data kategori</p></div>
                    )}
                </div>
            </div>
        );
    };

    const renderCustomersReport = () => (
        <div ref={printRef} className="print-content">
            <div className="grid grid-2" style={{ gap: 'var(--space-lg)' }}>
                {/* Top Customers Chart */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Top 10 Pelanggan</h3>
                    </div>
                    {topCustomers.length > 0 ? (
                        <ResponsiveContainer width="100%" height={400}>
                            <BarChart data={topCustomers} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                                <XAxis type="number" tickFormatter={(v) => `Rp ${(v / 1000000).toFixed(1)}jt`} stroke="var(--color-text-secondary)" />
                                <YAxis dataKey="customerName" type="category" width={150} stroke="var(--color-text-secondary)" tick={{ fontSize: 12 }} />
                                <Tooltip formatter={(v: any) => `Rp ${v.toLocaleString('id-ID')}`} contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }} />
                                <Bar dataKey="totalSales" name="Total Penjualan">
                                    {topCustomers.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="empty-state"><p>Belum ada data pelanggan</p></div>
                    )}
                </div>

                {/* Top Customers Table */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Detail Pelanggan</h3>
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Pelanggan</th>
                                    <th style={{ textAlign: 'right' }}>Total</th>
                                    <th style={{ textAlign: 'right' }}>Transaksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {topCustomers.length === 0 ? (
                                    <tr><td colSpan={4} style={{ textAlign: 'center' }}>Tidak ada data</td></tr>
                                ) : (
                                    topCustomers.map((c: any, i) => (
                                        <tr key={c.customerId}>
                                            <td>{i + 1}</td>
                                            <td>
                                                <strong>{c.customerName}</strong>
                                                <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>{c.customerCode}</div>
                                            </td>
                                            <td style={{ textAlign: 'right', fontWeight: 600 }}>Rp {c.totalSales.toLocaleString('id-ID')}</td>
                                            <td style={{ textAlign: 'right' }}>{c.transactionCount}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderReceivablesReport = () => {
        const agingData = receivablesAging ? [
            { name: '0-30 hari', value: receivablesAging.aging.current.amount, count: receivablesAging.aging.current.count },
            { name: '31-60 hari', value: receivablesAging.aging.days31_60.amount, count: receivablesAging.aging.days31_60.count },
            { name: '61-90 hari', value: receivablesAging.aging.days61_90.amount, count: receivablesAging.aging.days61_90.count },
            { name: '> 90 hari', value: receivablesAging.aging.over90.amount, count: receivablesAging.aging.over90.count },
        ] : [];

        return (
            <div ref={printRef} className="print-content">
                {/* Summary Card */}
                <div className="card" style={{ marginBottom: 'var(--space-lg)', background: 'linear-gradient(135deg, hsla(0, 70%, 50%, 0.1), hsla(0, 70%, 60%, 0.05))' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                            <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>Total Piutang Outstanding</div>
                            <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700, color: 'var(--color-error)' }}>
                                Rp {(receivablesAging?.totalOutstanding || 0).toLocaleString('id-ID')}
                            </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>Jumlah Invoice</div>
                            <div style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 600 }}>
                                {receivablesAging?.totalCount || 0}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-2" style={{ gap: 'var(--space-lg)', marginBottom: 'var(--space-lg)' }}>
                    {/* Aging Chart */}
                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">Aging Report</h3>
                        </div>
                        {agingData.some(d => d.value > 0) ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={agingData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                                    <XAxis dataKey="name" stroke="var(--color-text-secondary)" />
                                    <YAxis tickFormatter={(v) => `Rp ${(v / 1000000).toFixed(1)}jt`} stroke="var(--color-text-secondary)" />
                                    <Tooltip formatter={(v: any) => `Rp ${v.toLocaleString('id-ID')}`} contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }} />
                                    <Bar dataKey="value" name="Outstanding">
                                        <Cell fill="var(--color-success)" />
                                        <Cell fill="var(--color-warning)" />
                                        <Cell fill="var(--color-error)" />
                                        <Cell fill="hsl(0, 70%, 40%)" />
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="empty-state"><p>Tidak ada piutang outstanding ✅</p></div>
                        )}
                    </div>

                    {/* Aging Summary Cards */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                        {agingData.map((bucket, i) => (
                            <div key={bucket.name} className="card" style={{ padding: 'var(--space-md)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <span className="badge" style={{ background: i === 0 ? 'var(--color-success)' : i === 1 ? 'var(--color-warning)' : 'var(--color-error)', color: 'white' }}>
                                            {bucket.name}
                                        </span>
                                        <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)', marginTop: 'var(--space-xs)' }}>
                                            {bucket.count} invoice
                                        </div>
                                    </div>
                                    <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 600 }}>
                                        Rp {bucket.value.toLocaleString('id-ID')}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    };

    const renderProductsReport = () => (
        <div ref={printRef} className="print-content">
            <div className="grid grid-2" style={{ gap: 'var(--space-lg)' }}>
                {/* Top Products */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Top 10 Produk Terlaris</h3>
                    </div>
                    {topProducts.length > 0 ? (
                        <ResponsiveContainer width="100%" height={400}>
                            <BarChart data={topProducts} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                                <XAxis type="number" tickFormatter={(v) => `Rp ${(v / 1000000).toFixed(1)}jt`} stroke="var(--color-text-secondary)" />
                                <YAxis dataKey="productName" type="category" width={150} stroke="var(--color-text-secondary)" tick={{ fontSize: 11 }} />
                                <Tooltip formatter={(v: any) => `Rp ${v.toLocaleString('id-ID')}`} contentStyle={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }} />
                                <Bar dataKey="totalRevenue" fill="var(--color-primary)" name="Revenue" />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="empty-state"><p>Belum ada data produk</p></div>
                    )}
                </div>

                {/* Low Stock Alert */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">⚠️ Produk Stock Rendah ({lowStockProducts.length})</h3>
                    </div>
                    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        {lowStockProducts.length === 0 ? (
                            <div className="empty-state"><p>Semua produk stock aman ✅</p></div>
                        ) : (
                            <table className="table">
                                <thead>
                                    <tr>
                                        <th>Produk</th>
                                        <th style={{ textAlign: 'right' }}>Stock</th>
                                        <th style={{ textAlign: 'right' }}>Min</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {lowStockProducts.map((p: any) => {
                                        const inv = Array.isArray(p.inventory) ? p.inventory[0] : p.inventory;
                                        return (
                                            <tr key={p.id}>
                                                <td>
                                                    <strong>{p.name}</strong>
                                                    <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>{p.sku}</div>
                                                </td>
                                                <td style={{ textAlign: 'right' }}>
                                                    {inv?.stock_offline === 0 ? (
                                                        <span className="badge badge-error">Habis</span>
                                                    ) : (
                                                        <span className="badge badge-warning">{inv?.stock_offline || 0}</span>
                                                    )}
                                                </td>
                                                <td style={{ textAlign: 'right' }} className="text-muted">{inv?.min_stock || 0}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        )}
                    </div>
                </div>
            </div>

            {/* Top Products Table */}
            <div className="card" style={{ marginTop: 'var(--space-lg)' }}>
                <div className="card-header">
                    <h3 className="card-title">Detail Produk Terlaris</h3>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table className="table">
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>SKU</th>
                                <th>Produk</th>
                                <th style={{ textAlign: 'right' }}>Qty</th>
                                <th style={{ textAlign: 'right' }}>Revenue</th>
                            </tr>
                        </thead>
                        <tbody>
                            {topProducts.length === 0 ? (
                                <tr><td colSpan={5} style={{ textAlign: 'center' }}>Tidak ada data</td></tr>
                            ) : (
                                topProducts.map((p: any, i) => (
                                    <tr key={p.productId}>
                                        <td>{i + 1}</td>
                                        <td><code style={{ fontSize: 'var(--font-size-sm)' }}>{p.sku}</code></td>
                                        <td>{p.productName}</td>
                                        <td style={{ textAlign: 'right' }}>{p.totalQuantity?.toLocaleString('id-ID') || 0}</td>
                                        <td style={{ textAlign: 'right', fontWeight: 600 }}>Rp {(p.totalRevenue || 0).toLocaleString('id-ID')}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">📈 Reports & Analytics</h1>
                <p className="page-subtitle">Laporan dan analisis data penjualan</p>
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: 'var(--space-xs)', marginBottom: 'var(--space-lg)', borderBottom: '1px solid var(--color-border)', paddingBottom: 'var(--space-sm)' }}>
                {[
                    { id: 'sales', label: '💰 Sales', icon: '💰' },
                    { id: 'customers', label: '👥 Customers', icon: '👥' },
                    { id: 'receivables', label: '📋 Piutang', icon: '📋' },
                    { id: 'products', label: '📦 Produk', icon: '📦' },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        className={`btn ${activeTab === tab.id ? 'btn-primary' : 'btn-ghost'}`}
                        onClick={() => setActiveTab(tab.id as TabType)}
                        style={{ borderRadius: 'var(--radius-md) var(--radius-md) 0 0' }}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Date Filters */}
            <div className="card" style={{ marginBottom: 'var(--space-lg)' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-md)', alignItems: 'flex-end' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Dari Tanggal</label>
                        <input
                            type="date"
                            className="form-input"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Sampai Tanggal</label>
                        <input
                            type="date"
                            className="form-input"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>
                    <div style={{ display: 'flex', gap: 'var(--space-xs)' }}>
                        <button className="btn btn-ghost" onClick={() => applyPreset('today')}>Hari Ini</button>
                        <button className="btn btn-ghost" onClick={() => applyPreset('week')}>7 Hari</button>
                        <button className="btn btn-ghost" onClick={() => applyPreset('month')}>Bulan Ini</button>
                        <button className="btn btn-ghost" onClick={() => applyPreset('lastMonth')}>Bulan Lalu</button>
                        <button className="btn btn-ghost" onClick={() => applyPreset('year')}>Tahun Ini</button>
                    </div>
                    <div style={{ marginLeft: 'auto', display: 'flex', gap: 'var(--space-sm)' }}>
                        <button className="btn btn-secondary" onClick={handlePrint}>
                            🖨️ Print
                        </button>
                        <button className="btn btn-secondary" onClick={handleExportPDF}>
                            📄 PDF
                        </button>
                    </div>
                </div>
            </div>

            {/* Tab Content */}
            {renderTabContent()}
        </div>
    );
};
