/**
 * Admin Authentication Utilities
 * Provides role-based access control for admin operations
 */

import { createClient } from '@/lib/supabase/server';

export interface UserRole {
  id: string;
  user_id: string;
  role: 'admin' | 'user';
  created_at: string;
}

/**
 * Check if current user has admin privileges
 * @throws Error if user is not authenticated or not admin
 */
export async function requireAdmin(): Promise<{ user: any; role: UserRole }> {
  const supabase = await createClient();
  
  // Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  
  if (userError || !user) {
    throw new Error('Authentication required');
  }

  // Check user role
  const { data: roleData, error: roleError } = await supabase
    .from('user_roles')
    .select('*')
    .eq('user_id', user.id)
    .single();

  if (roleError || !roleData) {
    throw new Error('Access denied: Admin privileges required');
  }

  if (roleData.role !== 'admin') {
    throw new Error('Access denied: Admin privileges required');
  }

  return { user, role: roleData };
}

/**
 * Check if user has admin privileges (non-throwing version)
 * @returns boolean indicating admin status
 */
export async function isAdmin(userId?: string): Promise<boolean> {
  try {
    const supabase = await createClient();
    
    let targetUserId = userId;
    
    if (!targetUserId) {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;
      targetUserId = user.id;
    }

    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', targetUserId)
      .single();

    return roleData?.role === 'admin';
  } catch {
    return false;
  }
}

/**
 * Create admin role for a user (only callable by existing admins)
 */
export async function createAdminRole(userId: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Verify current user is admin
    await requireAdmin();
    
    const supabase = await createClient();
    
    const { error } = await supabase
      .from('user_roles')
      .insert({
        user_id: userId,
        role: 'admin'
      });

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to create admin role' 
    };
  }
}

