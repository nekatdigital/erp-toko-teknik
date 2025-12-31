import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getUserDisplayName, getRoleDisplayName, hasRole } from '../utils/auth.utils';
import './AdminLayout.css';

export const AdminLayout: React.FC = () => {
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const { user, signOut } = useAuth();
    const navigate = useNavigate();

    const toggleSidebar = () => {
        setSidebarOpen(!sidebarOpen);
    };

    async function handleLogout() {
        if (confirm('Yakin ingin logout?')) {
            await signOut();
            navigate('/login');
        }
    }

    return (
        <div className="admin-layout">
            {/* Sidebar */}
            <aside className={`admin-sidebar ${sidebarOpen ? '' : 'collapsed'}`}>
                <div className="sidebar-header">
                    <div className="sidebar-brand">
                        <span>⚙️</span>
                        <span>Admin Panel</span>
                    </div>
                </div>

                <nav className="sidebar-nav">
                    <div className="nav-section">
                        <div className="nav-section-title">Main</div>
                        <NavLink to="/admin/dashboard" className="nav-link">
                            <span className="nav-link-icon">📊</span>
                            <span>Dashboard</span>
                        </NavLink>
                        <NavLink to="/" className="nav-link">
                            <span className="nav-link-icon">💰</span>
                            <span>Kasir / POS</span>
                        </NavLink>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">Master Data</div>
                        <NavLink to="/admin/products" className="nav-link">
                            <span className="nav-link-icon">📦</span>
                            <span>Products</span>
                        </NavLink>
                        <NavLink to="/admin/customers" className="nav-link">
                            <span className="nav-link-icon">👥</span>
                            <span>Customers</span>
                        </NavLink>
                        <NavLink to="/inventory" className="nav-link">
                            <span className="nav-link-icon">📋</span>
                            <span>Inventory</span>
                        </NavLink>
                        <NavLink to="/admin/suppliers" className="nav-link">
                            <span className="nav-link-icon">🏭</span>
                            <span>Suppliers</span>
                        </NavLink>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">Operations</div>
                        <NavLink to="/admin/receiving" className="nav-link">
                            <span className="nav-link-icon">📥</span>
                            <span>Receiving Stock</span>
                        </NavLink>
                        <NavLink to="/admin/billing" className="nav-link">
                            <span className="nav-link-icon">🧾</span>
                            <span>Billing</span>
                        </NavLink>
                        <NavLink to="/admin/expenses" className="nav-link">
                            <span className="nav-link-icon">💸</span>
                            <span>Biaya Operasional</span>
                        </NavLink>
                    </div>

                    <div className="nav-section">
                        <div className="nav-section-title">Reports</div>
                        <NavLink to="/admin/reports" className="nav-link">
                            <span className="nav-link-icon">📈</span>
                            <span>Reports & Analytics</span>
                        </NavLink>
                        <NavLink to="/admin/stock-movement" className="nav-link">
                            <span className="nav-link-icon">📊</span>
                            <span>Laporan Stock</span>
                        </NavLink>
                        <NavLink to="/admin/profit-loss" className="nav-link">
                            <span className="nav-link-icon">💰</span>
                            <span>Laba Rugi (P&L)</span>
                        </NavLink>
                    </div>

                    {/* User Management - Only for Owner */}
                    {user && hasRole(user, 'owner') && (
                        <div className="nav-section">
                            <div className="nav-section-title">Settings</div>
                            <NavLink to="/admin/users" className="nav-link">
                                <span className="nav-link-icon">👤</span>
                                <span>User Management</span>
                            </NavLink>
                        </div>
                    )}
                </nav>
            </aside>

            {/* Main Content */}
            <div className={`admin-main ${sidebarOpen ? '' : 'expanded'}`}>
                <header className="admin-header">
                    <div className="admin-header-left">
                        <button
                            className="toggle-sidebar-btn"
                            onClick={toggleSidebar}
                            aria-label="Toggle sidebar"
                        >
                            {sidebarOpen ? '◀' : '▶'}
                        </button>
                    </div>

                    <div className="admin-header-right">
                        {user && (
                            <>
                                <NavLink to="/profile" className="user-profile-link">
                                    <div className="user-info">
                                        <div className="user-name">{getUserDisplayName(user)}</div>
                                        <div className="user-role">
                                            {user.profile ? getRoleDisplayName(user.profile.role) : 'User'}
                                        </div>
                                    </div>
                                </NavLink>
                                <button
                                    onClick={handleLogout}
                                    className="logout-btn"
                                    title="Logout"
                                >
                                    🚪 Logout
                                </button>
                            </>
                        )}
                    </div>
                </header>

                <main className="admin-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

