import { createServerClient } from '@/lib/supabase'
import { Database } from '@/types/database'

export interface User {
  id: string
  email: string
  full_name?: string
  role: 'MEMBER' | 'STAFF' | 'MANAGER' | 'TREASURER' | 'CHAIR'
  employee_id?: string
  department?: string
}

export interface AuthResponse {
  user: User | null
  error: string | null
}

// Server-side authentication helper
export async function getServerUser(request: Request): Promise<AuthResponse> {
  try {
    const cookies = {
      get: (name: string) => {
        const cookie = request.headers
          .get('cookie')
          ?.split(';')
          .find(c => c.trim().startsWith(`${name}=`))
        return cookie?.split('=')[1]
      },
      set: () => {},
      remove: () => {},
    }

    const supabase = createServerClient(() => cookies)
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user) {
      return { user: null, error: error?.message || 'User not found' }
    }

    // Get user profile data
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return { user: null, error: 'Profile not found' }
    }

    const authUser: User = {
      id: profile.id,
      email: profile.email,
      full_name: profile.full_name || undefined,
      role: profile.role,
      employee_id: profile.employee_id || undefined,
      department: profile.department || undefined,
    }

    return { user: authUser, error: null }
  } catch (error) {
    return {
      user: null,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Check if user has required role
export function hasRole(user: User | null, requiredRole: User['role']): boolean {
  if (!user) return false

  const roleHierarchy = {
    'MEMBER': 0,
    'STAFF': 1,
    'MANAGER': 2,
    'TREASURER': 3,
    'CHAIR': 4,
  }

  return roleHierarchy[user.role] >= roleHierarchy[requiredRole]
}

// Check if user can access a specific role's features
export function canAccess(user: User | null, action: string): boolean {
  if (!user) return false

  const permissions = {
    'MEMBER': [
      'view_own_profile',
      'update_own_profile',
      'create_loan_application',
      'view_own_loans',
      'view_own_savings',
      'create_payment_request',
      'track_payment_request',
    ],
    'STAFF': [
      'view_all_profiles',
      'view_all_payment_requests',
      'approve_payment_requests',
      'view_all_loan_applications',
      'approve_loan_requests',
      'view_all_savings',
      'manage_savings_records',
      'view_sync_logs',
      'post_approved_loans_to_accurate',
    ],
    'MANAGER': [
      'manage_profiles',
      'approve_payment_requests',
      'approve_loan_requests',
      'view_all_data',
      'manage_savings_records',
      'view_sync_logs',
    ],
    'TREASURER': [
      'manage_profiles',
      'approve_loan_requests',
      'view_all_data',
      'manage_savings_records',
      'view_sync_logs',
    ],
    'CHAIR': [
      'manage_profiles',
      'approve_loan_requests',
      'view_all_data',
      'manage_savings_records',
      'view_sync_logs',
      'create_admin_profiles',
    ],
  }

  return permissions[user.role]?.includes(action) || false
}

// Sync user with accurate.id employee data
export async function syncWithAccurateEmployee(user: User): Promise<boolean> {
  try {
    // This will be implemented in the accurate service
    // For now, return true as placeholder
    return true
  } catch (error) {
    console.error('Error syncing with accurate.id:', error)
    return false
  }
}