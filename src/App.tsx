import React from 'react';
import { BrowserRouter, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import { CashierPOS } from './pages/CashierPOS';
import { InventoryDashboard } from './pages/InventoryDashboard';
import { AdminLayout } from './components/AdminLayout';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { UserProfilePage } from './pages/UserProfilePage';
import './App.css';

// Admin pages - will be created next
const ProductsPage = React.lazy(() => import('./pages/admin/ProductsPage').then(m => ({ default: m.ProductsPage })));
const CustomersPage = React.lazy(() => import('./pages/admin/CustomersPage').then(m => ({ default: m.CustomersPage })));
const DashboardPage = React.lazy(() => import('./pages/admin/DashboardPage').then(m => ({ default: m.DashboardPage })));
const ReceivingPage = React.lazy(() => import('./pages/admin/ReceivingPage').then(m => ({ default: m.ReceivingPage })));
const BillingPage = React.lazy(() => import('./pages/admin/BillingPage').then(m => ({ default: m.BillingPage })));
const ReportsPage = React.lazy(() => import('./pages/admin/ReportsPage').then(m => ({ default: m.ReportsPage })));
const StockMovementPage = React.lazy(() => import('./pages/admin/StockMovementPage').then(m => ({ default: m.StockMovementPage })));
const UserManagementPage = React.lazy(() => import('./pages/admin/UserManagementPage').then(m => ({ default: m.UserManagementPage })));
const SuppliersPage = React.lazy(() => import('./pages/admin/SuppliersPage').then(m => ({ default: m.SuppliersPage })));
const ExpensesPage = React.lazy(() => import('./pages/admin/ExpensesPage').then(m => ({ default: m.ExpensesPage })));
const ProfitLossPage = React.lazy(() => import('./pages/admin/ProfitLossPage').then(m => ({ default: m.ProfitLossPage })));

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <div className="app-container">
                    <Routes>
                        {/* Login route - public */}
                        <Route path="/login" element={<LoginPage />} />

                        {/* Protected routes with top nav */}
                        <Route path="/" element={
                            <ProtectedRoute requiredRoles={['kasir', 'admin', 'owner']}>
                                <>
                                    <header className="app-header">
                                        <div className="header-content">
                                            <h2 className="app-title">🔧 ERP Toko Alat Teknik</h2>
                                            <nav className="app-nav">
                                                <NavLink to="/" className={({ isActive }) => isActive ? 'active' : ''}>
                                                    Kasir / POS
                                                </NavLink>
                                                <NavLink to="/inventory" className={({ isActive }) => isActive ? 'active' : ''}>
                                                    Inventory
                                                </NavLink>
                                                <NavLink to="/admin/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>
                                                    Admin Panel
                                                </NavLink>
                                            </nav>
                                        </div>
                                    </header>
                                    <main className="app-main">
                                        <CashierPOS />
                                    </main>
                                    <footer className="app-footer">
                                        <p className="text-muted text-center">
                                            ERP Toko Alat Teknik MVP - {new Date().getFullYear()}
                                        </p>
                                    </footer>
                                </>
                            </ProtectedRoute>
                        } />

                        <Route path="/inventory" element={
                            <ProtectedRoute requiredRoles={['kasir', 'admin', 'owner']}>
                                <>
                                    <header className="app-header">
                                        <div className="header-content">
                                            <h2 className="app-title">🔧 ERP Toko Alat Teknik</h2>
                                            <nav className="app-nav">
                                                <NavLink to="/" className={({ isActive }) => isActive ? 'active' : ''}>
                                                    Kasir / POS
                                                </NavLink>
                                                <NavLink to="/inventory" className={({ isActive }) => isActive ? 'active' : ''}>
                                                    Inventory
                                                </NavLink>
                                                <NavLink to="/admin/dashboard" className={({ isActive }) => isActive ? 'active' : ''}>
                                                    Admin Panel
                                                </NavLink>
                                            </nav>
                                        </div>
                                    </header>
                                    <main className="app-main">
                                        <InventoryDashboard />
                                    </main>
                                    <footer className="app-footer">
                                        <p className="text-muted text-center">
                                            ERP Toko Alat Teknik MVP - {new Date().getFullYear()}
                                        </p>
                                    </footer>
                                </>
                            </ProtectedRoute>
                        } />

                        {/* User profile route */}
                        <Route path="/profile" element={
                            <ProtectedRoute>
                                <UserProfilePage />
                            </ProtectedRoute>
                        } />

                        {/* Admin routes with sidebar layout */}
                        <Route path="/admin" element={
                            <ProtectedRoute requiredRoles={['admin', 'owner']}>
                                <AdminLayout />
                            </ProtectedRoute>
                        }>
                            <Route index element={<Navigate to="/admin/dashboard" replace />} />
                            <Route path="dashboard" element={
                                <React.Suspense fallback={<div>Loading...</div>}>
                                    <DashboardPage />
                                </React.Suspense>
                            } />
                            <Route path="products" element={
                                <React.Suspense fallback={<div>Loading...</div>}>
                                    <ProductsPage />
                                </React.Suspense>
                            } />
                            <Route path="customers" element={
                                <React.Suspense fallback={<div>Loading...</div>}>
                                    <CustomersPage />
                                </React.Suspense>
                            } />
                            <Route path="suppliers" element={
                                <React.Suspense fallback={<div>Loading...</div>}>
                                    <SuppliersPage />
                                </React.Suspense>
                            } />
                            <Route path="receiving" element={
                                <React.Suspense fallback={<div>Loading...</div>}>
                                    <ReceivingPage />
                                </React.Suspense>
                            } />
                            <Route path="billing" element={
                                <React.Suspense fallback={<div>Loading...</div>}>
                                    <BillingPage />
                                </React.Suspense>
                            } />
                            <Route path="expenses" element={
                                <React.Suspense fallback={<div>Loading...</div>}>
                                    <ExpensesPage />
                                </React.Suspense>
                            } />
                            <Route path="stock-movement" element={
                                <React.Suspense fallback={<div>Loading...</div>}>
                                    <StockMovementPage />
                                </React.Suspense>
                            } />
                            <Route path="reports" element={
                                <React.Suspense fallback={<div>Loading...</div>}>
                                    <ReportsPage />
                                </React.Suspense>
                            } />
                            <Route path="profit-loss" element={
                                <React.Suspense fallback={<div>Loading...</div>}>
                                    <ProfitLossPage />
                                </React.Suspense>
                            } />
                            <Route path="users" element={
                                <ProtectedRoute requiredRoles={['owner']}>
                                    <React.Suspense fallback={<div>Loading...</div>}>
                                        <UserManagementPage />
                                    </React.Suspense>
                                </ProtectedRoute>
                            } />
                        </Route>
                    </Routes>
                </div>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;

