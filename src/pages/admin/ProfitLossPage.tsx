import React, { useState, useEffect } from 'react';
import { ReportsService } from '@/services/reports.service';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { id as localeId } from 'date-fns/locale';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    Legend,
    BarChart,
    Bar,
} from 'recharts';

// Color palette
const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#ec4899'];

interface PLReport {
    period: { startDate: string; endDate: string };
    revenue: { totalSales: number; cashSales: number; creditSales: number; transactionCount: number };
    costOfGoodsSold: { totalCOGS: number; ownedCOGS: number; consignmentCOGS: number };
    grossProfit: number;
    grossMarginPercent: number;
    expenses: { totalExpenses: number; byCategory: Array<{ category: string; amount: number }> };
    netProfit: number;
    netMarginPercent: number;
    dailyBreakdown: Array<{ date: string; revenue: number; cogs: number; expenses: number; profit: number }>;
}

export const ProfitLossPage: React.FC = () => {
    const [report, setReport] = useState<PLReport | null>(null);
    const [loading, setLoading] = useState(true);

    // Date filters
    const [startDate, setStartDate] = useState(() => format(startOfMonth(new Date()), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState(() => format(endOfMonth(new Date()), 'yyyy-MM-dd'));

    useEffect(() => {
        loadReport();
    }, []);

    const loadReport = async () => {
        setLoading(true);
        try {
            const data = await ReportsService.getProfitLossReport(
                new Date(startDate),
                new Date(endDate)
            );
            setReport(data);
        } catch (error) {
            console.error('Failed to load P&L report:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleQuickFilter = (months: number) => {
        const now = new Date();
        if (months === 0) {
            // This month
            setStartDate(format(startOfMonth(now), 'yyyy-MM-dd'));
            setEndDate(format(endOfMonth(now), 'yyyy-MM-dd'));
        } else {
            // Previous N months
            const start = startOfMonth(subMonths(now, months));
            setStartDate(format(start, 'yyyy-MM-dd'));
            setEndDate(format(now, 'yyyy-MM-dd'));
        }
    };

    const formatCurrency = (value: number) => {
        return `Rp ${value.toLocaleString('id-ID')}`;
    };

    const formatPercent = (value: number) => {
        return `${value.toFixed(1)}%`;
    };

    if (loading) {
        return (
            <div className="page-loading">
                <div className="loading-spinner"></div>
                <p>Memuat laporan Laba Rugi...</p>
            </div>
        );
    }

    return (
        <div>
            <div className="page-header">
                <h1 className="page-title">📊 Laporan Laba Rugi (P&L)</h1>
                <p className="page-subtitle">Profit & Loss Report - Revenue - COGS - Expenses = Net Profit</p>
            </div>

            {/* Date Filters */}
            <div className="card" style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                    <div>
                        <label className="form-label" style={{ fontSize: '0.75rem' }}>Dari</label>
                        <input
                            type="date"
                            className="form-input"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>
                    <div>
                        <label className="form-label" style={{ fontSize: '0.75rem' }}>Sampai</label>
                        <input
                            type="date"
                            className="form-input"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                        />
                    </div>
                    <button className="btn btn-primary" onClick={loadReport}>
                        🔍 Generate Report
                    </button>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button className="btn btn-secondary" onClick={() => handleQuickFilter(0)}>Bulan Ini</button>
                        <button className="btn btn-secondary" onClick={() => handleQuickFilter(3)}>3 Bulan</button>
                        <button className="btn btn-secondary" onClick={() => handleQuickFilter(6)}>6 Bulan</button>
                    </div>
                </div>
            </div>

            {report && (
                <>
                    {/* Summary Cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
                        {/* Revenue */}
                        <div className="stat-card" style={{
                            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                            padding: '1.5rem',
                            borderRadius: '12px',
                            color: 'white'
                        }}>
                            <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>💰 Total Pendapatan</div>
                            <div style={{ fontSize: '1.75rem', fontWeight: '700', marginTop: '0.5rem' }}>
                                {formatCurrency(report.revenue.totalSales)}
                            </div>
                            <div style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '0.25rem' }}>
                                {report.revenue.transactionCount} transaksi
                            </div>
                        </div>

                        {/* COGS */}
                        <div className="stat-card" style={{
                            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                            padding: '1.5rem',
                            borderRadius: '12px',
                            color: 'white'
                        }}>
                            <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>📦 HPP (COGS)</div>
                            <div style={{ fontSize: '1.75rem', fontWeight: '700', marginTop: '0.5rem' }}>
                                {formatCurrency(report.costOfGoodsSold.totalCOGS)}
                            </div>
                            <div style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '0.25rem' }}>
                                Owned: {formatCurrency(report.costOfGoodsSold.ownedCOGS)}
                            </div>
                        </div>

                        {/* Expenses */}
                        <div className="stat-card" style={{
                            background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                            padding: '1.5rem',
                            borderRadius: '12px',
                            color: 'white'
                        }}>
                            <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>💸 Biaya Operasional</div>
                            <div style={{ fontSize: '1.75rem', fontWeight: '700', marginTop: '0.5rem' }}>
                                {formatCurrency(report.expenses.totalExpenses)}
                            </div>
                            <div style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '0.25rem' }}>
                                {report.expenses.byCategory.length} kategori
                            </div>
                        </div>

                        {/* Net Profit */}
                        <div className="stat-card" style={{
                            background: report.netProfit >= 0
                                ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
                                : 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
                            padding: '1.5rem',
                            borderRadius: '12px',
                            color: 'white'
                        }}>
                            <div style={{ fontSize: '0.875rem', opacity: 0.9 }}>
                                {report.netProfit >= 0 ? '📈' : '📉'} Laba Bersih
                            </div>
                            <div style={{ fontSize: '1.75rem', fontWeight: '700', marginTop: '0.5rem' }}>
                                {formatCurrency(report.netProfit)}
                            </div>
                            <div style={{ fontSize: '0.75rem', opacity: 0.8, marginTop: '0.25rem' }}>
                                Margin: {formatPercent(report.netMarginPercent)}
                            </div>
                        </div>
                    </div>

                    {/* P&L Statement */}
                    <div className="grid grid-2" style={{ gap: '1.5rem', marginBottom: '1.5rem' }}>
                        {/* Detailed P&L */}
                        <div className="card">
                            <div className="card-header">
                                <h3 className="card-title">📋 Laporan Laba Rugi Detail</h3>
                            </div>
                            <table className="data-table" style={{ marginBottom: 0 }}>
                                <tbody>
                                    <tr style={{ background: 'var(--color-bg-tertiary)' }}>
                                        <td colSpan={2}><strong>PENDAPATAN</strong></td>
                                    </tr>
                                    <tr>
                                        <td style={{ paddingLeft: '2rem' }}>Penjualan Cash</td>
                                        <td style={{ textAlign: 'right' }}>{formatCurrency(report.revenue.cashSales)}</td>
                                    </tr>
                                    <tr>
                                        <td style={{ paddingLeft: '2rem' }}>Penjualan Kredit</td>
                                        <td style={{ textAlign: 'right' }}>{formatCurrency(report.revenue.creditSales)}</td>
                                    </tr>
                                    <tr style={{ fontWeight: '600' }}>
                                        <td>Total Pendapatan</td>
                                        <td style={{ textAlign: 'right', color: 'var(--color-success)' }}>
                                            {formatCurrency(report.revenue.totalSales)}
                                        </td>
                                    </tr>

                                    <tr style={{ background: 'var(--color-bg-tertiary)' }}>
                                        <td colSpan={2}><strong>HPP (HARGA POKOK PENJUALAN)</strong></td>
                                    </tr>
                                    <tr>
                                        <td style={{ paddingLeft: '2rem' }}>Barang Owned</td>
                                        <td style={{ textAlign: 'right' }}>({formatCurrency(report.costOfGoodsSold.ownedCOGS)})</td>
                                    </tr>
                                    <tr>
                                        <td style={{ paddingLeft: '2rem' }}>Barang Konsinyasi</td>
                                        <td style={{ textAlign: 'right' }}>({formatCurrency(report.costOfGoodsSold.consignmentCOGS)})</td>
                                    </tr>
                                    <tr style={{ fontWeight: '600' }}>
                                        <td>Total HPP</td>
                                        <td style={{ textAlign: 'right', color: 'var(--color-warning)' }}>
                                            ({formatCurrency(report.costOfGoodsSold.totalCOGS)})
                                        </td>
                                    </tr>

                                    <tr style={{ fontWeight: '700', fontSize: '1.1rem', background: 'var(--color-bg-tertiary)' }}>
                                        <td>LABA KOTOR</td>
                                        <td style={{ textAlign: 'right', color: report.grossProfit >= 0 ? 'var(--color-success)' : 'var(--color-error)' }}>
                                            {formatCurrency(report.grossProfit)} ({formatPercent(report.grossMarginPercent)})
                                        </td>
                                    </tr>

                                    <tr style={{ background: 'var(--color-bg-tertiary)' }}>
                                        <td colSpan={2}><strong>BIAYA OPERASIONAL</strong></td>
                                    </tr>
                                    {report.expenses.byCategory.map((cat, idx) => (
                                        <tr key={idx}>
                                            <td style={{ paddingLeft: '2rem' }}>{cat.category}</td>
                                            <td style={{ textAlign: 'right' }}>({formatCurrency(cat.amount)})</td>
                                        </tr>
                                    ))}
                                    {report.expenses.byCategory.length === 0 && (
                                        <tr>
                                            <td colSpan={2} style={{ textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                                                Tidak ada biaya operasional
                                            </td>
                                        </tr>
                                    )}
                                    <tr style={{ fontWeight: '600' }}>
                                        <td>Total Biaya Operasional</td>
                                        <td style={{ textAlign: 'right', color: 'var(--color-error)' }}>
                                            ({formatCurrency(report.expenses.totalExpenses)})
                                        </td>
                                    </tr>

                                    <tr style={{ fontWeight: '700', fontSize: '1.25rem', background: report.netProfit >= 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)' }}>
                                        <td>LABA BERSIH</td>
                                        <td style={{ textAlign: 'right', color: report.netProfit >= 0 ? 'var(--color-success)' : 'var(--color-error)' }}>
                                            {formatCurrency(report.netProfit)} ({formatPercent(report.netMarginPercent)})
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {/* Expense Breakdown Pie Chart */}
                        <div className="card">
                            <div className="card-header">
                                <h3 className="card-title">📊 Breakdown Biaya Operasional</h3>
                            </div>
                            {report.expenses.byCategory.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie
                                            data={report.expenses.byCategory}
                                            dataKey="amount"
                                            nameKey="category"
                                            cx="50%"
                                            cy="50%"
                                            outerRadius={100}
                                            label={({ category, percent }) => `${category} (${(percent * 100).toFixed(0)}%)`}
                                        >
                                            {report.expenses.byCategory.map((_entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip formatter={(value: number) => formatCurrency(value)} />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="empty-state" style={{ padding: '3rem' }}>
                                    <p>Tidak ada data biaya operasional</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Daily Trend Chart */}
                    <div className="card" style={{ marginBottom: '1.5rem' }}>
                        <div className="card-header">
                            <h3 className="card-title">📈 Trend Harian</h3>
                        </div>
                        {report.dailyBreakdown.length > 0 ? (
                            <ResponsiveContainer width="100%" height={350}>
                                <AreaChart data={report.dailyBreakdown}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis
                                        dataKey="date"
                                        tickFormatter={(value) => format(new Date(value), 'dd/MM', { locale: localeId })}
                                    />
                                    <YAxis tickFormatter={(value) => `${(value / 1000000).toFixed(1)}M`} />
                                    <Tooltip
                                        formatter={(value: number) => formatCurrency(value)}
                                        labelFormatter={(label) => format(new Date(label), 'dd MMM yyyy', { locale: localeId })}
                                    />
                                    <Legend />
                                    <Area
                                        type="monotone"
                                        dataKey="revenue"
                                        stackId="1"
                                        stroke="#10b981"
                                        fill="#10b981"
                                        fillOpacity={0.6}
                                        name="Pendapatan"
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="profit"
                                        stackId="2"
                                        stroke="#3b82f6"
                                        fill="#3b82f6"
                                        fillOpacity={0.8}
                                        name="Laba Bersih"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="empty-state" style={{ padding: '3rem' }}>
                                <p>Tidak ada data dalam periode ini</p>
                            </div>
                        )}
                    </div>

                    {/* Daily Breakdown Bar Chart */}
                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">📊 Perbandingan Revenue vs COGS vs Expenses</h3>
                        </div>
                        {report.dailyBreakdown.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={report.dailyBreakdown}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis
                                        dataKey="date"
                                        tickFormatter={(value) => format(new Date(value), 'dd/MM', { locale: localeId })}
                                    />
                                    <YAxis tickFormatter={(value) => `${(value / 1000000).toFixed(1)}M`} />
                                    <Tooltip
                                        formatter={(value: number) => formatCurrency(value)}
                                        labelFormatter={(label) => format(new Date(label), 'dd MMM yyyy', { locale: localeId })}
                                    />
                                    <Legend />
                                    <Bar dataKey="revenue" fill="#10b981" name="Pendapatan" />
                                    <Bar dataKey="cogs" fill="#f59e0b" name="HPP" />
                                    <Bar dataKey="expenses" fill="#ef4444" name="Biaya Op." />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="empty-state" style={{ padding: '3rem' }}>
                                <p>Tidak ada data dalam periode ini</p>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};
