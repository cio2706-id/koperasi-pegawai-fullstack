'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabaseClient } from '@/lib/supabase'
import { Database } from '@/types/database'

type Profile = Database['public']['Tables']['profiles']['Row']

interface AuthContextType {
  user: User | null
  profile: Profile | null
  loading: boolean
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    const getInitialSession = async () => {
      try {
        const { data: { session } } = await supabaseClient.auth.getSession()

        if (session?.user) {
          setUser(session.user)
          await fetchProfile(session.user.id)
        }
      } catch (error) {
        console.error('Error getting initial session:', error)
      } finally {
        setLoading(false)
      }
    }

    getInitialSession()

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabaseClient.auth.onAuthStateChange(async (event, session) => {
      console.log('Auth state changed:', event, session)

      if (session?.user) {
        setUser(session.user)
        await fetchProfile(session.user.id)
      } else {
        setUser(null)
        setProfile(null)
      }
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabaseClient
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (error) {
        console.error('Error fetching profile:', error)
        return
      }

      setProfile(data)
    } catch (error) {
      console.error('Error fetching profile:', error)
    }
  }

  const signOut = async () => {
    try {
      await supabaseClient.auth.signOut()
      setUser(null)
      setProfile(null)
    } catch (error) {
      console.error('Error signing out:', error)
    }
  }

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id)
    }
  }

  const value = {
    user,
    profile,
    loading,
    signOut,
    refreshProfile,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Helper hooks for role-based access
export function useUserRole() {
  const { profile } = useAuth()
  return profile?.role || null
}

export function useHasRole(requiredRole: Profile['role']) {
  const { profile } = useAuth()

  if (!profile) return false

  const roleHierarchy = {
    'MEMBER': 0,
    'STAFF': 1,
    'MANAGER': 2,
    'TREASURER': 3,
    'CHAIR': 4,
  }

  return roleHierarchy[profile.role] >= roleHierarchy[requiredRole]
}

export function useCanAccess(action: string) {
  const { profile } = useAuth()

  if (!profile) return false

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

  return permissions[profile.role]?.includes(action) || false
}