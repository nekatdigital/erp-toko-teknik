import React, { useState, useEffect } from 'react';
import { ReportsService } from '@/services/reports.service';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format, subDays } from 'date-fns';

export const DashboardPage: React.FC = () => {
    const [summary, setSummary] = useState<any>(null);
    const [salesChartData, setSalesChartData] = useState<any[]>([]);
    const [topProducts, setTopProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        setLoading(true);
        try {
            // Get dashboard summary
            const summaryData = await ReportsService.getDashboardSummary();
            setSummary(summaryData);

            // Get last 7 days sales for chart
            const endDate = new Date();
            const startDate = subDays(endDate, 6);
            const chartData = await ReportsService.getSalesByDate(startDate, endDate);
            setSalesChartData(chartData);

            // Get top 5 products this month
            const monthStart = new Date(new Date().setDate(1));
            const products = await ReportsService.getTopProducts(5, monthStart, endDate);
            setTopProducts(products);
        } catch (error) {
            console.error('Failed to load dashboard:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="page-header">
                <h1 className="page-title">📊 Dashboard</h1>
                <div className="empty-state">
                    <p>Loading dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">📊 Dashboard</h1>
                <p className="page-subtitle">Overview sistem ERP</p>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-3" style={{ marginBottom: 'var(--space-xl)' }}>
                <div className="card" style={{ background: 'linear-gradient(135deg, hsla(220, 90%, 56%, 0.1), hsla(220, 90%, 66%, 0.05))' }}>
                    <h4 style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-sm)' }}>
                        Penjualan Hari Ini
                    </h4>
                    <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700, color: 'var(--color-primary)', marginBottom: 'var(--space-xs)' }}>
                        Rp {(summary?.today?.totalSales || 0).toLocaleString('id-ID')}
                    </div>
                    <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                        {summary?.today?.transactionCount || 0} transaksi
                    </div>
                </div>

                <div className="card" style={{ background: 'linear-gradient(135deg, hsla(142, 71%, 45%, 0.1), hsla(142, 71%, 55%, 0.05))' }}>
                    <h4 style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-sm)' }}>
                        Penjualan Bulan Ini
                    </h4>
                    <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700, color: 'var(--color-success)', marginBottom: 'var(--space-xs)' }}>
                        Rp {(summary?.thisMonth?.totalSales || 0).toLocaleString('id-ID')}
                    </div>
                    <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                        {summary?.thisMonth?.transactionCount || 0} transaksi
                    </div>
                </div>

                <div className="card" style={{ background: 'linear-gradient(135deg, hsla(38, 92%, 50%, 0.1), hsla(38, 92%, 60%, 0.05))' }}>
                    <h4 style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-sm)' }}>
                        Produk Stock Rendah
                    </h4>
                    <div style={{ fontSize: 'var(--font-size-3xl)', fontWeight: 700, color: 'var(--color-warning)', marginBottom: 'var(--space-xs)' }}>
                        {summary?.lowStockProducts?.length || 0}
                    </div>
                    <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                        produk perlu restock
                    </div>
                </div>
            </div>

            <div className="grid grid-2" style={{ marginBottom: 'var(--space-xl)', gap: 'var(--space-xl)' }}>
                {/* Sales Chart */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Penjualan 7 Hari Terakhir</h3>
                    </div>
                    {salesChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={salesChartData}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                                <XAxis
                                    dataKey="date"
                                    tickFormatter={(value) => format(new Date(value), 'dd/MM')}
                                    stroke="var(--color-text-secondary)"
                                />
                                <YAxis
                                    tickFormatter={(value) => `Rp ${(value / 1000).toFixed(0)}k`}
                                    stroke="var(--color-text-secondary)"
                                />
                                <Tooltip
                                    contentStyle={{
                                        background: 'var(--color-bg-elevated)',
                                        border: '1px solid var(--color-border)',
                                        borderRadius: 'var(--radius-md)',
                                    }}
                                    formatter={(value: any) => `Rp ${value.toLocaleString('id-ID')}`}
                                    labelFormatter={(label) => format(new Date(label), 'dd MMM yyyy')}
                                />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="total"
                                    stroke="var(--color-primary)"
                                    strokeWidth={2}
                                    name="Total Penjualan"
                                />
                                <Line
                                    type="monotone"
                                    dataKey="cash"
                                    stroke="var(--color-success)"
                                    strokeWidth={2}
                                    name="Tunai"
                                />
                                <Line
                                    type="monotone"
                                    dataKey="credit"
                                    stroke="var(--color-warning)"
                                    strokeWidth={2}
                                    name="Kredit"
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="empty-state">
                            <p>Belum ada data penjualan</p>
                        </div>
                    )}
                </div>

                {/* Top Products Chart */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Top 5 Produk Bulan Ini</h3>
                    </div>
                    {topProducts.length > 0 ? (
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={topProducts} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                                <XAxis
                                    type="number"
                                    tickFormatter={(value) => `Rp ${(value / 1000).toFixed(0)}k`}
                                    stroke="var(--color-text-secondary)"
                                />
                                <YAxis
                                    dataKey="productName"
                                    type="category"
                                    width={150}
                                    stroke="var(--color-text-secondary)"
                                    tick={{ fontSize: 12 }}
                                />
                                <Tooltip
                                    contentStyle={{
                                        background: 'var(--color-bg-elevated)',
                                        border: '1px solid var(--color-border)',
                                        borderRadius: 'var(--radius-md)',
                                    }}
                                    formatter={(value: any) => `Rp ${value.toLocaleString('id-ID')}`}
                                />
                                <Bar dataKey="totalRevenue" fill="var(--color-primary)" name="Revenue" />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="empty-state">
                            <p>Belum ada data produk</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Recent Transactions & Low Stock */}
            <div className="grid grid-2" style={{ gap: 'var(--space-xl)' }}>
                {/* Recent Transactions */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Transaksi Terbaru</h3>
                    </div>
                    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        {(summary?.recentTransactions || []).length === 0 ? (
                            <div className="empty-state">
                                <p>Belum ada transaksi</p>
                            </div>
                        ) : (
                            summary.recentTransactions.map((tx: any) => {
                                const customer = Array.isArray(tx.customer) ? tx.customer[0] : tx.customer;
                                return (
                                    <div
                                        key={tx.id}
                                        style={{
                                            padding: 'var(--space-md)',
                                            borderBottom: '1px solid var(--color-border)',
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-xs)' }}>
                                            <div>
                                                <strong>{tx.transaction_number}</strong>
                                                <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                                                    {customer?.name || 'Unknown'}
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                <div style={{ fontWeight: 600 }}>
                                                    Rp {tx.total_amount.toLocaleString('id-ID')}
                                                </div>
                                                <div className="text-muted" style={{ fontSize: 'var(--font-size-xs)' }}>
                                                    {format(new Date(tx.transaction_date), 'dd MMM HH:mm')}
                                                </div>
                                            </div>
                                        </div>
                                        {tx.transaction_type === 'SALE_CASH' ? (
                                            <span className="badge badge-success">Tunai</span>
                                        ) : (
                                            <span className="badge badge-warning">Kredit</span>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Low Stock Products */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">Produk Stock Rendah</h3>
                    </div>
                    <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
                        {(summary?.lowStockProducts || []).length === 0 ? (
                            <div className="empty-state">
                                <p>Semua produk stock aman ✅</p>
                            </div>
                        ) : (
                            summary.lowStockProducts.map((product: any) => {
                                const inventory = Array.isArray(product.inventory)
                                    ? product.inventory[0]
                                    : product.inventory;
                                return (
                                    <div
                                        key={product.id}
                                        style={{
                                            padding: 'var(--space-md)',
                                            borderBottom: '1px solid var(--color-border)',
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <div>
                                                <strong>{product.name}</strong>
                                                <div className="text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                                                    {product.sku}
                                                </div>
                                            </div>
                                            <div style={{ textAlign: 'right' }}>
                                                {inventory?.stock_offline === 0 ? (
                                                    <span className="badge badge-error">
                                                        Habis
                                                    </span>
                                                ) : (
                                                    <span className="badge badge-warning">
                                                        {inventory?.stock_offline || 0} {product.unit}
                                                    </span>
                                                )}
                                                <div className="text-muted" style={{ fontSize: 'var(--font-size-xs)' }}>
                                                    Min: {inventory?.min_stock || 0}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
