// Auth utility functions for role-based access control

import { AuthUser, UserRole } from '../types';

/**
 * Check if user has a specific role
 */
export function hasRole(user: AuthUser | null, role: UserRole): boolean {
    if (!user?.profile) return false;
    return user.profile.role === role && user.profile.is_active;
}

/**
 * Check if user has any of the specified roles
 */
export function hasAnyRole(user: AuthUser | null, roles: UserRole[]): boolean {
    if (!user?.profile) return false;
    return roles.includes(user.profile.role) && user.profile.is_active;
}

/**
 * Check if user can access a specific route
 */
export function canAccessRoute(user: AuthUser | null, route: string): boolean {
    if (!user?.profile || !user.profile.is_active) return false;

    const role = user.profile.role;

    // Owner can access everything
    if (role === 'owner') return true;

    // Admin can access all routes except user management
    if (role === 'admin') {
        return !route.includes('/admin/users');
    }

    // Kasir can only access POS and read-only inventory
    if (role === 'kasir') {
        return route === '/' || route.startsWith('/inventory');
    }

    return false;
}

/**
 * Check if user can perform a specific action
 */
export function canPerformAction(
    user: AuthUser | null,
    action: 'create' | 'read' | 'update' | 'delete',
    resource: string
): boolean {
    if (!user?.profile || !user.profile.is_active) return false;

    const role = user.profile.role;

    // Owner can do everything
    if (role === 'owner') return true;

    // Admin permissions
    if (role === 'admin') {
        // Admins can do everything except manage users
        if (resource === 'user') return action === 'read';
        return true;
    }

    // Kasir permissions
    if (role === 'kasir') {
        // Can create and view transactions
        if (resource === 'transaction') return action === 'create' || action === 'read';
        // Can only read products and inventory
        if (resource === 'product' || resource === 'inventory') return action === 'read';
        // Can read customers
        if (resource === 'customer') return action === 'read';
        return false;
    }

    return false;
}

/**
 * Get user display name
 */
export function getUserDisplayName(user: AuthUser | null): string {
    if (!user) return 'Guest';
    return user.profile?.full_name || user.email || 'User';
}

/**
 * Get role display name
 */
export function getRoleDisplayName(role: UserRole): string {
    const roleNames: Record<UserRole, string> = {
        kasir: 'Kasir',
        admin: 'Admin',
        owner: 'Owner',
    };
    return roleNames[role];
}
