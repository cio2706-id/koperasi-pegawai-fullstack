import axios, { AxiosInstance, AxiosResponse } from 'axios'
import crypto from 'crypto'
import { supabaseAdmin } from '@/lib/supabase'

// Accurate.id API configuration
const ACCURATE_BASE_URL = 'https://account.accurate.id'
const ACCURATE_API_BASE_URL = 'https://account.accurate.id/api/open-db'

// Loan type COA mapping
export const LOAN_COA_MAPPING = {
  REGULAR: '110304',
  SPECIAL: '110305',
  GOODS: '110306',
  TRAVEL: '110307'
}

export const BANK_COA = '123456789' // Bank Mandiri Koperasi

// Types for Accurate.id API responses
export interface AccurateEmployee {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  department: string
  employeeNo: string
  active: boolean
}

export interface AccurateJournalVoucher {
  id: string
  transNo: string
  transDate: string
  description: string
  details: AccurateJournalDetail[]
}

export interface AccurateJournalDetail {
  id: string
  accountNo: string
  accountName: string
  debit: number
  credit: number
  memo: string
}

export interface AccurateAuthResponse {
  accessToken: string
  refreshToken: string
  expiresIn: number
  tokenType: string
  scope: string
}

export interface SyncLogData {
  operation: 'FETCH_EMPLOYEES' | 'POST_LOAN' | 'FETCH_JOURNALS'
  status: 'SUCCESS' | 'FAILED' | 'PENDING'
  requestData: any
  responseData?: any
  errorMessage?: string
}

class AccurateAPI {
  private accessToken: string | null = null
  private tokenExpiry: Date | null = null
  private client: AxiosInstance
  private cache: Map<string, { data: any; expiry: Date }> = new Map()

  constructor() {
    this.client = axios.create({
      baseURL: ACCURATE_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    })

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      async (config) => {
        if (this.needsNewToken()) {
          await this.authenticate()
        }
        if (this.accessToken) {
          config.headers.Authorization = `Bearer ${this.accessToken}`
        }
        return config
      },
      (error) => Promise.reject(error)
    )

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401 && this.shouldRetry(error)) {
          await this.authenticate()
          return this.client.request(error.config)
        }
        return Promise.reject(error)
      }
    )
  }

  private needsNewToken(): boolean {
    return !this.accessToken || !this.tokenExpiry || new Date() >= this.tokenExpiry
  }

  private shouldRetry(error: any): boolean {
    return !error.config._retry && error.response?.status === 401
  }

  private async authenticate(): Promise<void> {
    try {
      const clientId = process.env.ACCURATE_CLIENT_ID
      const clientSecret = process.env.ACCURATE_CLIENT_SECRET
      const databaseId = process.env.ACCURATE_DATABASE_ID

      if (!clientId || !clientSecret || !databaseId) {
        throw new Error('Missing Accurate.id configuration')
      }

      const authString = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')

      const response: AxiosResponse<AccurateAuthResponse> = await this.client.post(
        '/oauth/authorize',
        {
          grant_type: 'client_credentials',
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: 'http://localhost:3000/auth/callback',
          response_type: 'code',
          database_id: databaseId,
        },
        {
          headers: {
            'Authorization': `Basic ${authString}`,
          },
        }
      )

      const { accessToken, expiresIn } = response.data
      this.accessToken = accessToken
      this.tokenExpiry = new Date(Date.now() + (expiresIn - 60) * 1000) // 1 minute buffer

      await this.logSync({
        operation: 'FETCH_EMPLOYEES',
        status: 'SUCCESS',
        requestData: { timestamp: new Date().toISOString() },
        responseData: { tokenReceived: true },
      })
    } catch (error) {
      await this.logSync({
        operation: 'FETCH_EMPLOYEES',
        status: 'FAILED',
        requestData: { timestamp: new Date().toISOString() },
        errorMessage: error instanceof Error ? error.message : 'Authentication failed',
      })
      throw new Error('Failed to authenticate with Accurate.id')
    }
  }

  private async logSync(data: SyncLogData): Promise<void> {
    try {
      await supabaseAdmin
        .from('accurate_sync_logs')
        .insert({
          operation: data.operation,
          status: data.status,
          request_data: data.requestData,
          response_data: data.responseData || null,
          error_message: data.errorMessage || null,
        })
    } catch (error) {
      console.error('Failed to log sync:', error)
    }
  }

  private getCacheKey(prefix: string, params: any = {}): string {
    const paramString = JSON.stringify(params)
    const hash = crypto.createHash('md5').update(paramString).digest('hex')
    return `${prefix}:${hash}`
  }

  private getFromCache(key: string): any | null {
    const cached = this.cache.get(key)
    if (cached && new Date() < cached.expiry) {
      return cached.data
    }
    this.cache.delete(key)
    return null
  }

  private setCache(key: string, data: any, ttlMinutes: number = 15): void {
    this.cache.set(key, {
      data,
      expiry: new Date(Date.now() + ttlMinutes * 60 * 1000),
    })
  }

  /**
   * Fetch all employees from Accurate.id
   */
  async fetchEmployees(): Promise<AccurateEmployee[]> {
    const cacheKey = this.getCacheKey('employees')
    const cached = this.getFromCache(cacheKey)
    if (cached) {
      return cached
    }

    try {
      const databaseId = process.env.ACCURATE_DATABASE_ID
      if (!databaseId) {
        throw new Error('Database ID not configured')
      }

      const response = await this.client.get(
        `${ACCURATE_API_BASE_URL}/${databaseId}/employee/list`,
        {
          params: {
            fields: 'id,firstName,lastName,email,phone,department,employeeNo,active',
            limit: 1000, // Adjust based on your needs
          },
        }
      )

      const employees: AccurateEmployee[] = response.data.d || []

      await this.logSync({
        operation: 'FETCH_EMPLOYEES',
        status: 'SUCCESS',
        requestData: { limit: 1000 },
        responseData: { count: employees.length },
      })

      this.setCache(cacheKey, employees, 60) // Cache for 1 hour
      return employees
    } catch (error) {
      await this.logSync({
        operation: 'FETCH_EMPLOYEES',
        status: 'FAILED',
        requestData: { limit: 1000 },
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      })
      throw new Error('Failed to fetch employees from Accurate.id')
    }
  }

  /**
   * Fetch journal vouchers for specific loan types and employee
   */
  async fetchJournalVouchers(employeeName?: string, loanType?: keyof typeof LOAN_COA_MAPPING): Promise<AccurateJournalVoucher[]> {
    const cacheKey = this.getCacheKey('journals', { employeeName, loanType })
    const cached = this.getFromCache(cacheKey)
    if (cached) {
      return cached
    }

    try {
      const databaseId = process.env.ACCURATE_DATABASE_ID
      if (!databaseId) {
        throw new Error('Database ID not configured')
      }

      const params: any = {
        fields: 'id,transNo,transDate,description,details.id,details.accountNo,details.accountName,details.debit,details.credit,details.memo',
        limit: 1000,
      }

      // Filter by loan type COA
      if (loanType && LOAN_COA_MAPPING[loanType]) {
        params.filterAccountNo = LOAN_COA_MAPPING[loanType]
      }

      // Add date range filter (last 2 years)
      const endDate = new Date()
      const startDate = new Date()
      startDate.setFullYear(startDate.getFullYear() - 2)

      params.filterTransDate = `gte:${startDate.toISOString().split('T')[0]},lte:${endDate.toISOString().split('T')[0]}`

      const response = await this.client.get(
        `${ACCURATE_API_BASE_URL}/${databaseId}/journal-voucher/list`,
        { params }
      )

      let vouchers: AccurateJournalVoucher[] = response.data.d || []

      // Filter by employee name in description if provided
      if (employeeName) {
        vouchers = vouchers.filter(voucher =>
          voucher.description.toLowerCase().includes(employeeName.toLowerCase())
        )
      }

      await this.logSync({
        operation: 'FETCH_JOURNALS',
        status: 'SUCCESS',
        requestData: { employeeName, loanType, limit: 1000 },
        responseData: { count: vouchers.length },
      })

      this.setCache(cacheKey, vouchers, 30) // Cache for 30 minutes
      return vouchers
    } catch (error) {
      await this.logSync({
        operation: 'FETCH_JOURNALS',
        status: 'FAILED',
        requestData: { employeeName, loanType },
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      })
      throw new Error('Failed to fetch journal vouchers from Accurate.id')
    }
  }

  /**
   * Post approved loan to Accurate.id as journal voucher
   */
  async postLoanVoucher(loanData: {
    employeeName: string
    employeeId: string
    loanType: keyof typeof LOAN_COA_MAPPING
    amount: number
    description: string
    referenceNumber: string
  }): Promise<{ voucherId: string; transNo: string }> {
    try {
      const databaseId = process.env.ACCURATE_DATABASE_ID
      if (!databaseId) {
        throw new Error('Database ID not configured')
      }

      const coaCode = LOAN_COA_MAPPING[loanType]
      if (!coaCode) {
        throw new Error(`Invalid loan type: ${loanType}`)
      }

      const voucherData = {
        transDate: new Date().toISOString().split('T')[0],
        description: `Pinjaman ${loanType} - ${employeeName} (${referenceNumber})`,
        details: [
          {
            accountNo: coaCode,
            debit: loanData.amount,
            credit: 0,
            memo: `Pinjaman ${loanType} untuk ${employeeName}`,
          },
          {
            accountNo: BANK_COA,
            debit: 0,
            credit: loanData.amount,
            memo: `Transfer ke Bank Mandiri Koperasi`,
          },
        ],
      }

      const response = await this.client.post(
        `${ACCURATE_API_BASE_URL}/${databaseId}/journal-voucher/save`,
        voucherData
      )

      const voucherId = response.data.id
      const transNo = response.data.transNo

      await this.logSync({
        operation: 'POST_LOAN',
        status: 'SUCCESS',
        requestData: loanData,
        responseData: { voucherId, transNo },
      })

      return { voucherId, transNo }
    } catch (error) {
      await this.logSync({
        operation: 'POST_LOAN',
        status: 'FAILED',
        requestData: loanData,
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      })
      throw new Error('Failed to post loan voucher to Accurate.id')
    }
  }

  /**
   * Sync employee data with local profiles
   */
  async syncEmployeeProfiles(): Promise<{ synced: number; errors: string[] }> {
    try {
      const employees = await this.fetchEmployees()
      let synced = 0
      const errors: string[] = []

      for (const employee of employees) {
        if (!employee.email || !employee.active) continue

        try {
          // Check if profile already exists
          const { data: existingProfile } = await supabaseAdmin
            .from('profiles')
            .select('id, role')
            .eq('email', employee.email)
            .single()

          const profileData = {
            email: employee.email,
            full_name: `${employee.firstName} ${employee.lastName}`.trim(),
            phone: employee.phone || null,
            employee_id: employee.employeeNo,
            department: employee.department || null,
          }

          if (existingProfile) {
            // Update existing profile (preserve role)
            await supabaseAdmin
              .from('profiles')
              .update(profileData)
              .eq('id', existingProfile.id)
          } else {
            // Create new profile (will be created by auth trigger when user signs up)
            // For now, just skip - profile will be created when user registers
            continue
          }

          synced++
        } catch (error) {
          errors.push(`Failed to sync ${employee.email}: ${error instanceof Error ? error.message : 'Unknown error'}`)
        }
      }

      return { synced, errors }
    } catch (error) {
      throw new Error(`Failed to sync employee profiles: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get loan history for a specific employee
   */
  async getEmployeeLoanHistory(employeeName: string): Promise<{
    regular: AccurateJournalVoucher[]
    special: AccurateJournalVoucher[]
    goods: AccurateJournalVoucher[]
    travel: AccurateJournalVoucher[]
  }> {
    try {
      const [regular, special, goods, travel] = await Promise.all([
        this.fetchJournalVouchers(employeeName, 'REGULAR'),
        this.fetchJournalVouchers(employeeName, 'SPECIAL'),
        this.fetchJournalVouchers(employeeName, 'GOODS'),
        this.fetchJournalVouchers(employeeName, 'TRAVEL'),
      ])

      return {
        regular,
        special,
        goods,
        travel,
      }
    } catch (error) {
      throw new Error(`Failed to get loan history: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }
}

// Singleton instance
export const accurateAPI = new AccurateAPI()

// Utility functions
export async function validateEmployeeEmail(email: string): Promise<boolean> {
  try {
    const employees = await accurateAPI.fetchEmployees()
    return employees.some(emp => emp.email.toLowerCase() === email.toLowerCase())
  } catch (error) {
    console.error('Error validating employee email:', error)
    return false
  }
}

export async function getEmployeeByEmail(email: string): Promise<AccurateEmployee | null> {
  try {
    const employees = await accurateAPI.fetchEmployees()
    return employees.find(emp => emp.email.toLowerCase() === email.toLowerCase()) || null
  } catch (error) {
    console.error('Error getting employee by email:', error)
    return null
  }
}

export function formatLoanAmount(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount)
}

export function calculateLoanSimulation(
  amount: number,
  interestRate: number = 0.12, // 12% annual interest
  tenureMonths: number
): {
  monthlyPayment: number
  totalPayment: number
  totalInterest: number
} {
  const monthlyRate = interestRate / 12
  const monthlyPayment = amount * (monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) / (Math.pow(1 + monthlyRate, tenureMonths) - 1)
  const totalPayment = monthlyPayment * tenureMonths
  const totalInterest = totalPayment - amount

  return {
    monthlyPayment: Math.round(monthlyPayment),
    totalPayment: Math.round(totalPayment),
    totalInterest: Math.round(totalInterest),
  }
}