// User management service (admin/owner only)

import { supabase } from '../config/supabase';
import { UserProfile, UserRole } from '../types';

/**
 * Get all users with profiles
 */
export async function getAllUsers(): Promise<UserProfile[]> {
    const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string): Promise<UserProfile> {
    const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

    if (error) throw error;
    return data;
}

/**
 * Update user role (owner only)
 */
export async function updateUserRole(userId: string, role: UserRole): Promise<UserProfile> {
    const { data, error } = await supabase
        .from('user_profiles')
        .update({ role })
        .eq('id', userId)
        .select()
        .single();

    if (error) throw error;
    return data;
}

/**
 * Deactivate user (soft delete)
 */
export async function deactivateUser(userId: string): Promise<UserProfile> {
    const { data, error } = await supabase
        .from('user_profiles')
        .update({ is_active: false })
        .eq('id', userId)
        .select()
        .single();

    if (error) throw error;
    return data;
}

/**
 * Activate user
 */
export async function activateUser(userId: string): Promise<UserProfile> {
    const { data, error } = await supabase
        .from('user_profiles')
        .update({ is_active: true })
        .eq('id', userId)
        .select()
        .single();

    if (error) throw error;
    return data;
}

/**
 * Update user profile (admin/owner can update any user)
 */
export async function updateUser(
    userId: string,
    updates: Partial<Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>>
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
