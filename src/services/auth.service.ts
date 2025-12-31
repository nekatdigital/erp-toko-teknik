// Authentication service for Supabase Auth

import { supabase } from '../config/supabase';
import { AuthUser, UserProfile, UserRole } from '../types';

/**
 * Sign in with email and password
 */
export async function signIn(email: string, password: string): Promise<AuthUser> {
    const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
    });

    if (error) throw error;
    if (!data.user) throw new Error('No user returned from sign in');

    // Fetch user profile
    const profile = await getUserProfile(data.user.id);

    return {
        id: data.user.id,
        email: data.user.email!,
        profile,
    };
}

/**
 * Sign up a new user
 */
export async function signUp(
    email: string,
    password: string,
    fullName: string,
    role: UserRole = 'kasir'
): Promise<AuthUser> {
    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                full_name: fullName,
                role,
            },
        },
    });

    if (error) throw error;
    if (!data.user) throw new Error('No user returned from sign up');

    // Profile will be created automatically by trigger
    // Wait a bit for trigger to complete
    await new Promise(resolve => setTimeout(resolve, 500));

    const profile = await getUserProfile(data.user.id);

    return {
        id: data.user.id,
        email: data.user.email!,
        profile,
    };
}

/**
 * Sign out current user
 */
export async function signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
}

/**
 * Get current authenticated user
 * Returns user immediately, profile may be fetched separately
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
    console.log('🔐 getCurrentUser: Getting session...');

    // Use getSession first - it's faster and doesn't make a network request
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
        console.error('❌ getCurrentUser: Session error -', sessionError.message);
        throw sessionError;
    }

    if (!session?.user) {
        console.log('ℹ️ getCurrentUser: No session');
        return null;
    }

    console.log('✅ getCurrentUser: Session found for', session.user.email);

    // Return user immediately without waiting for profile
    // Profile will be fetched by onAuthStateChange in background
    return {
        id: session.user.id,
        email: session.user.email!,
        profile: undefined,
    };
}

/**
 * Get user profile from database
 */
export async function getUserProfile(userId: string): Promise<UserProfile | undefined> {
    console.log('🔍 getUserProfile: Starting for', userId);

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
        console.warn('⏰ getUserProfile: Timeout after 8 seconds');
        controller.abort();
    }, 8000);

    try {
        const startTime = Date.now();

        const { data, error } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('id', userId)
            .abortSignal(controller.signal)
            .single();

        const duration = Date.now() - startTime;
        console.log(`⏱️ getUserProfile: Query took ${duration}ms`);

        if (error) {
            console.error('❌ getUserProfile: Error -', error.message);
            return undefined;
        }

        if (!data) {
            console.warn('⚠️ getUserProfile: No profile found');
            return undefined;
        }

        console.log('✅ getUserProfile: Success -', data.role);
        return data;
    } catch (err: any) {
        if (err.name === 'AbortError') {
            console.error('🕐 getUserProfile: TIMEOUT - Database query hanging!');
        } else {
            console.error('💥 getUserProfile: Exception -', err);
        }
        return undefined;
    } finally {
        clearTimeout(timeoutId);
    }
}

/**
 * Update user profile
 */
export async function updateProfile(
    userId: string,
    updates: Partial<Pick<UserProfile, 'full_name' | 'phone'>>
): Promise<UserProfile> {
    const { data, error } = await supabase
        .from('user_profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

    if (error) throw error;
    return data;
}

/**
 * Send password reset email
 */
export async function resetPassword(email: string): Promise<void> {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) throw error;
}

/**
 * Update password
 */
export async function updatePassword(newPassword: string): Promise<void> {
    const { error } = await supabase.auth.updateUser({
        password: newPassword,
    });

    if (error) throw error;
}

/**
 * Subscribe to auth state changes
 * IMPORTANT: This callback must NOT block! We call callback immediately with user,
 * then fetch profile separately.
 */
export function onAuthStateChange(
    callback: (user: AuthUser | null) => void
): () => void {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
        (_event, session) => {
            console.log('🔄 onAuthStateChange fired:', _event, session?.user?.email || 'no session');

            if (session?.user) {
                // IMMEDIATELY call back with user (without profile)
                // This unblocks the auth flow!
                const basicUser: AuthUser = {
                    id: session.user.id,
                    email: session.user.email!,
                    profile: undefined, // Will be fetched separately
                };
                callback(basicUser);

                // Fetch profile in background (non-blocking)
                getUserProfile(session.user.id)
                    .then(profile => {
                        if (profile) {
                            console.log('👤 Profile loaded in background:', profile.role);
                            // Update with full user including profile
                            callback({
                                id: session.user.id,
                                email: session.user.email!,
                                profile,
                            });
                        }
                    })
                    .catch(err => {
                        console.error('❌ Background profile fetch failed:', err);
                        // Keep using basicUser without profile
                    });
            } else {
                callback(null);
            }
        }
    );

    return () => {
        subscription.unsubscribe();
    };
}
