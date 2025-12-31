// Authentication context provider

import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthUser } from '../types';
import * as authService from '../services/auth.service';
import { logActivity } from '../services/activity.service';

interface AuthContextType {
    user: AuthUser | null;
    loading: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
    refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        console.log('🚀 AuthContext: Mounting...');
        let mounted = true;

        // Safety timeout - force loading to false after 5 seconds no matter what
        const safetyTimeout = setTimeout(() => {
            if (mounted) {
                console.warn('⏰ Safety timeout triggered - forcing loading to false');
                setLoading(false);
            }
        }, 5000);

        // Subscribe to auth changes
        console.log('🔔 Setting up auth state subscription...');
        const unsubscribe = authService.onAuthStateChange((user) => {
            console.log('📢 Auth state changed:', user ? `User: ${user.email}` : 'No user');
            if (mounted) {
                setUser(user);
                setLoading(false);
                clearTimeout(safetyTimeout);
            }
        });

        // Initial session check
        console.log('👤 Checking initial session...');
        authService.getCurrentUser()
            .then(currentUser => {
                console.log('✅ Initial session check complete:', currentUser ? `User: ${currentUser.email}` : 'No user');
                if (mounted) {
                    setUser(currentUser);
                    setLoading(false);
                    clearTimeout(safetyTimeout);
                }
            })
            .catch((error) => {
                console.error('❌ Initial session check failed:', error);
                if (mounted) {
                    setUser(null);
                    setLoading(false);
                    clearTimeout(safetyTimeout);
                }
            });

        return () => {
            console.log('🔌 AuthContext: Unmounting...');
            mounted = false;
            clearTimeout(safetyTimeout);
            unsubscribe();
        };
    }, []);

    async function signIn(email: string, password: string) {
        const user = await authService.signIn(email, password);
        setUser(user);

        // Log login activity
        await logActivity({
            action: 'LOGIN',
            resourceType: 'AUTH',
        });
    }

    async function signOut() {
        // Log logout activity before signing out
        await logActivity({
            action: 'LOGOUT',
            resourceType: 'AUTH',
        });

        await authService.signOut();
        setUser(null);
    }

    async function refreshUser() {
        const currentUser = await authService.getCurrentUser();
        setUser(currentUser);
    }

    const value: AuthContextType = {
        user,
        loading,
        signIn,
        signOut,
        refreshUser,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
