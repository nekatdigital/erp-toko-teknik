// Protected route wrapper for authentication and authorization

import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { hasAnyRole } from '../utils/auth.utils';

interface ProtectedRouteProps {
    children: React.ReactNode;
    requiredRoles?: UserRole[];
}

export function ProtectedRoute({ children, requiredRoles }: ProtectedRouteProps) {
    const { user, loading } = useAuth();

    // Show loading state while checking authentication
    if (loading) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                fontSize: '1.2rem',
                color: '#666'
            }}>
                Loading...
            </div>
        );
    }

    // Redirect to login if not authenticated
    if (!user) {
        return <Navigate to="/login" replace />;
    }

    // If roles are required but profile not loaded yet, show loading
    // This happens when profile is being fetched in background
    if (requiredRoles && requiredRoles.length > 0 && !user.profile) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                fontSize: '1.2rem',
                color: '#666'
            }}>
                Loading profile...
            </div>
        );
    }

    // Check if user's account is active (only if profile loaded)
    if (user.profile && !user.profile.is_active) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '100vh',
                flexDirection: 'column',
                gap: '1rem'
            }}>
                <h2>Account Deactivated</h2>
                <p>Your account has been deactivated. Please contact an administrator.</p>
            </div>
        );
    }

    // Check role-based access if required roles are specified
    if (requiredRoles && requiredRoles.length > 0) {
        if (!hasAnyRole(user, requiredRoles)) {
            return (
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: '100vh',
                    flexDirection: 'column',
                    gap: '1rem'
                }}>
                    <h2>Access Denied</h2>
                    <p>You don't have permission to access this page.</p>
                    <p style={{ color: '#666', fontSize: '0.9rem' }}>
                        Required role: {requiredRoles.join(' or ')}
                    </p>
                </div>
            );
        }
    }

    // User is authenticated and authorized
    return <>{children}</>;
}
