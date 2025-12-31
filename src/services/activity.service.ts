// Activity logging service for audit trail

import { supabase } from '../config/supabase';
import { ActivityLog } from '../types';

export interface LogActivityParams {
    action: string;
    resourceType?: string;
    resourceId?: string;
    oldValues?: Record<string, unknown>;
    newValues?: Record<string, unknown>;
}

/**
 * Log user activity
 */
export async function logActivity(params: LogActivityParams): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        console.warn('Cannot log activity: No authenticated user');
        return;
    }

    const { error } = await supabase
        .from('activity_logs')
        .insert({
            user_id: user.id,
            action: params.action,
            resource_type: params.resourceType,
            resource_id: params.resourceId,
            old_values: params.oldValues,
            new_values: params.newValues,
            user_agent: navigator.userAgent,
        });

    if (error) {
        console.error('Error logging activity:', error);
    }
}

/**
 * Get activity logs with optional filters
 */
export async function getActivityLogs(filters?: {
    userId?: string;
    resourceType?: string;
    action?: string;
    limit?: number;
}): Promise<ActivityLog[]> {
    let query = supabase
        .from('activity_logs')
        .select(`
            *,
            user:user_profiles(*)
        `)
        .order('created_at', { ascending: false });

    if (filters?.userId) {
        query = query.eq('user_id', filters.userId);
    }

    if (filters?.resourceType) {
        query = query.eq('resource_type', filters.resourceType);
    }

    if (filters?.action) {
        query = query.eq('action', filters.action);
    }

    if (filters?.limit) {
        query = query.limit(filters.limit);
    }

    const { data, error } = await query;

    if (error) throw error;
    return data || [];
}

/**
 * Get activity logs for a specific user
 */
export async function getActivityByUser(userId: string, limit = 50): Promise<ActivityLog[]> {
    return getActivityLogs({ userId, limit });
}

/**
 * Get activity logs for a specific resource
 */
export async function getActivityByResource(
    resourceType: string,
    resourceId: string,
    limit = 50
): Promise<ActivityLog[]> {
    const { data, error } = await supabase
        .from('activity_logs')
        .select(`
            *,
            user:user_profiles(*)
        `)
        .eq('resource_type', resourceType)
        .eq('resource_id', resourceId)
        .order('created_at', { ascending: false })
        .limit(limit);

    if (error) throw error;
    return data || [];
}

/**
 * Get recent activity (for dashboard)
 */
export async function getRecentActivity(limit = 20): Promise<ActivityLog[]> {
    return getActivityLogs({ limit });
}
