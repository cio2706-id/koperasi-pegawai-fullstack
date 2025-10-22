export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          phone: string | null
          role: 'MEMBER' | 'STAFF' | 'MANAGER' | 'TREASURER' | 'CHAIR'
          employee_id: string | null // from accurate.id
          department: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name?: string | null
          phone?: string | null
          role?: 'MEMBER' | 'STAFF' | 'MANAGER' | 'TREASURER' | 'CHAIR'
          employee_id?: string | null
          department?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string | null
          phone?: string | null
          role?: 'MEMBER' | 'STAFF' | 'MANAGER' | 'TREASURER' | 'CHAIR'
          employee_id?: string | null
          department?: string | null
          updated_at?: string
        }
      }
      payment_requests: {
        Row: {
          id: string
          tracking_number: string
          requester_name: string
          requester_email: string
          phone: string
          amount: number
          description: string
          payment_type: 'ATK' | 'OPERATIONAL' | 'OTHER'
          status: 'PENDING' | 'STAFF_APPROVED' | 'MANAGER_APPROVED' | 'REJECTED' | 'COMPLETED'
          staff_notes: string | null
          manager_notes: string | null
          final_amount: number | null
          file_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          tracking_number: string
          requester_name: string
          requester_email: string
          phone: string
          amount: number
          description: string
          payment_type: 'ATK' | 'OPERATIONAL' | 'OTHER'
          status?: 'PENDING' | 'STAFF_APPROVED' | 'MANAGER_APPROVED' | 'REJECTED' | 'COMPLETED'
          staff_notes?: string | null
          manager_notes?: string | null
          final_amount?: number | null
          file_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          tracking_number?: string
          requester_name?: string
          requester_email?: string
          phone?: string
          amount?: number
          description?: string
          payment_type?: 'ATK' | 'OPERATIONAL' | 'OTHER'
          status?: 'PENDING' | 'STAFF_APPROVED' | 'MANAGER_APPROVED' | 'REJECTED' | 'COMPLETED'
          staff_notes?: string | null
          manager_notes?: string | null
          final_amount?: number | null
          file_url?: string | null
          updated_at?: string
        }
      }
      loan_applications: {
        Row: {
          id: string
          profile_id: string
          loan_type: 'REGULAR' | 'SPECIAL' | 'GOODS' | 'TRAVEL'
          amount: number
          purpose: string
          monthly_income: number
          monthly_deduction: number
          repayment_period: number // in months
          status: 'PENDING' | 'STAFF_APPROVED' | 'MANAGER_APPROVED' | 'TREASURER_APPROVED' | 'CHAIR_APPROVED' | 'POSTED_TO_ACCURATE' | 'REJECTED'
          staff_notes: string | null
          manager_notes: string | null
          treasurer_notes: string | null
          chair_notes: string | null
          accurate_voucher_id: string | null
          file_urls: Json // array of file URLs
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          loan_type: 'REGULAR' | 'SPECIAL' | 'GOODS' | 'TRAVEL'
          amount: number
          purpose: string
          monthly_income: number
          monthly_deduction: number
          repayment_period: number
          status?: 'PENDING' | 'STAFF_APPROVED' | 'MANAGER_APPROVED' | 'TREASURER_APPROVED' | 'CHAIR_APPROVED' | 'POSTED_TO_ACCURATE' | 'REJECTED'
          staff_notes?: string | null
          manager_notes?: string | null
          treasurer_notes?: string | null
          chair_notes?: string | null
          accurate_voucher_id?: string | null
          file_urls?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          loan_type?: 'REGULAR' | 'SPECIAL' | 'GOODS' | 'TRAVEL'
          amount?: number
          purpose?: string
          monthly_income?: number
          monthly_deduction?: number
          repayment_period?: number
          status?: 'PENDING' | 'STAFF_APPROVED' | 'MANAGER_APPROVED' | 'TREASURER_APPROVED' | 'CHAIR_APPROVED' | 'POSTED_TO_ACCURATE' | 'REJECTED'
          staff_notes?: string | null
          manager_notes?: string | null
          treasurer_notes?: string | null
          chair_notes?: string | null
          accurate_voucher_id?: string | null
          file_urls?: Json
          updated_at?: string
        }
      }
      savings_records: {
        Row: {
          id: string
          profile_id: string
          month: string // YYYY-MM format
          year: number
          savings_amount: number
          profit_sharing: number
          total_savings: number
          upload_date: string
          uploaded_by: string // profile_id of the admin who uploaded
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          month: string
          year: number
          savings_amount: number
          profit_sharing: number
          total_savings: number
          upload_date: string
          uploaded_by: string
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          profile_id?: string
          month?: string
          year?: number
          savings_amount?: number
          profit_sharing?: number
          total_savings?: number
          upload_date?: string
          uploaded_by?: string
          notes?: string | null
          updated_at?: string
        }
      }
      accurate_sync_logs: {
        Row: {
          id: string
          operation: 'FETCH_EMPLOYEES' | 'POST_LOAN' | 'FETCH_JOURNALS'
          status: 'SUCCESS' | 'FAILED' | 'PENDING'
          request_data: Json
          response_data: Json | null
          error_message: string | null
          created_at: string
        }
        Insert: {
          id?: string
          operation: 'FETCH_EMPLOYEES' | 'POST_LOAN' | 'FETCH_JOURNALS'
          status: 'SUCCESS' | 'FAILED' | 'PENDING'
          request_data: Json
          response_data?: Json | null
          error_message?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          operation?: 'FETCH_EMPLOYEES' | 'POST_LOAN' | 'FETCH_JOURNALS'
          status?: 'SUCCESS' | 'FAILED' | 'PENDING'
          request_data?: Json
          response_data?: Json | null
          error_message?: string | null
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      user_role: 'MEMBER' | 'STAFF' | 'MANAGER' | 'TREASURER' | 'CHAIR'
      payment_status: 'PENDING' | 'STAFF_APPROVED' | 'MANAGER_APPROVED' | 'REJECTED' | 'COMPLETED'
      loan_status: 'PENDING' | 'STAFF_APPROVED' | 'MANAGER_APPROVED' | 'TREASURER_APPROVED' | 'CHAIR_APPROVED' | 'POSTED_TO_ACCURATE' | 'REJECTED'
      loan_type: 'REGULAR' | 'SPECIAL' | 'GOODS' | 'TRAVEL'
      payment_type: 'ATK' | 'OPERATIONAL' | 'OTHER'
      sync_operation: 'FETCH_EMPLOYEES' | 'POST_LOAN' | 'FETCH_JOURNALS'
      sync_status: 'SUCCESS' | 'FAILED' | 'PENDING'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}