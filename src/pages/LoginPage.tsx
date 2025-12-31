// Login page component

import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './LoginPage.css';

export function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { user, signIn } = useAuth();
    const navigate = useNavigate();

    // Redirect if already logged in
    if (user) {
        return <Navigate to="/admin/dashboard" replace />;
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await signIn(email, password);
            // Redirect to admin dashboard after successful login
            navigate('/admin/dashboard', { replace: true });
        } catch (err) {
            console.error('Login error:', err);
            setError(
                err instanceof Error
                    ? err.message
                    : 'Login failed. Please check your credentials.'
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-container">
            <div className="login-card">
                <div className="login-header">
                    <div className="login-icon">🔧</div>
                    <h1 className="login-title">ERP Toko Teknik</h1>
                    <p className="login-subtitle">Masuk ke sistem manajemen toko</p>
                </div>

                <form className="login-form" onSubmit={handleSubmit}>
                    {error && (
                        <div className="error-message">
                            <span>⚠️</span>
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="form-group">
                        <label htmlFor="email">Email</label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="admin@example.com"
                            required
                            disabled={loading}
                            autoComplete="email"
                            autoFocus
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">Password</label>
                        <input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            required
                            disabled={loading}
                            autoComplete="current-password"
                        />
                    </div>

                    <button
                        type="submit"
                        className="login-button"
                        disabled={loading}
                    >
                        {loading ? 'Memproses...' : 'Masuk'}
                    </button>
                </form>

                <div className="login-footer">
                    <a href="#" className="forgot-password" onClick={(e) => {
                        e.preventDefault();
                        alert('Silakan hubungi administrator untuk reset password.');
                    }}>
                        Lupa password?
                    </a>
                </div>
            </div>
        </div>
    );
}
