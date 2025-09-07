/**
 * Poll Authorization Utilities
 * Provides ownership verification and access control for poll operations
 */

import { createClient } from '@/lib/supabase/server';

export interface PollOwnership {
  isOwner: boolean;
  isAdmin: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canView: boolean;
}

/**
 * Check poll ownership and permissions
 */
export async function checkPollPermissions(
  pollId: string, 
  userId?: string
): Promise<PollOwnership> {
  const supabase = await createClient();
  
  // Get current user if not provided
  let currentUserId = userId;
  if (!currentUserId) {
    const { data: { user } } = await supabase.auth.getUser();
    currentUserId = user?.id;
  }

  // Get poll data
  const { data: poll, error: pollError } = await supabase
    .from('polls')
    .select('user_id, is_public')
    .eq('id', pollId)
    .single();

  if (pollError || !poll) {
    return {
      isOwner: false,
      isAdmin: false,
      canEdit: false,
      canDelete: false,
      canView: false
    };
  }

  // Check if user is admin
  const isAdmin = await checkAdminStatus(currentUserId);
  
  // Check ownership
  const isOwner = currentUserId === poll.user_id;
  
  return {
    isOwner,
    isAdmin,
    canEdit: isOwner || isAdmin,
    canDelete: isOwner || isAdmin,
    canView: isOwner || isAdmin || poll.is_public
  };
}

/**
 * Verify poll ownership before operation
 * @throws Error if user doesn't have permission
 */
export async function requirePollOwnership(pollId: string): Promise<void> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    throw new Error('Authentication required');
  }

  const permissions = await checkPollPermissions(pollId, user.id);
  
  if (!permissions.canEdit) {
    throw new Error('Not authorized to perform this action on this poll');
  }
}

/**
 * Check if user is admin (helper function)
 */
async function checkAdminStatus(userId?: string): Promise<boolean> {
  if (!userId) return false;
  
  try {
    const supabase = await createClient();
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', userId)
      .single();
    
    return roleData?.role === 'admin';
  } catch {
    return false;
  }
}

/**
 * Get polls that user can access (own + public)
 */
export async function getAccessiblePolls(userId?: string) {
  const supabase = await createClient();
  
  let query = supabase
    .from('polls')
    .select('*')
    .or(`user_id.eq.${userId},is_public.eq.true`);
  
  if (!userId) {
    // If no user, only show public polls
    query = supabase
      .from('polls')
      .select('*')
      .eq('is_public', true);
  }
  
  return query.order('created_at', { ascending: false });
}

