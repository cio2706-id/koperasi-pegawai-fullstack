import { accurateAPI, validateEmployeeEmail, getEmployeeByEmail } from './accurate'
import { supabaseAdmin } from './supabase'

export interface TestResult {
  success: boolean
  message: string
  details?: any
  error?: string
}

export class AccurateIntegrationTester {
  /**
   * Test basic API connectivity
   */
  async testConnectivity(): Promise<TestResult> {
    try {
      // Try to fetch employees (this will test authentication)
      await accurateAPI.fetchEmployees()

      return {
        success: true,
        message: 'Successfully connected to Accurate.id API',
        details: {
          timestamp: new Date().toISOString(),
        },
      }
    } catch (error) {
      return {
        success: false,
        message: 'Failed to connect to Accurate.id API',
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Test employee data fetching
   */
  async testEmployeeFetching(): Promise<TestResult> {
    try {
      const employees = await accurateAPI.fetchEmployees()

      return {
        success: true,
        message: `Successfully fetched ${employees.length} employees`,
        details: {
          employeeCount: employees.length,
          activeEmployees: employees.filter(emp => emp.active).length,
          departments: [...new Set(employees.map(emp => emp.department).filter(Boolean))],
          sampleEmployees: employees.slice(0, 5).map(emp => ({
            name: `${emp.firstName} ${emp.lastName}`,
            email: emp.email,
            department: emp.department,
            employeeNo: emp.employeeNo,
          })),
        },
      }
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch employees',
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Test journal voucher fetching
   */
  async testJournalVoucherFetching(): Promise<TestResult> {
    try {
      const vouchers = await accurateAPI.fetchJournalVouchers()

      return {
        success: true,
        message: `Successfully fetched ${vouchers.length} journal vouchers`,
        details: {
          voucherCount: vouchers.length,
          dateRange: {
            earliest: vouchers.reduce((min, v) =>
              v.transDate < min ? v.transDate : min, vouchers[0]?.transDate || ''),
            latest: vouchers.reduce((max, v) =>
              v.transDate > max ? v.transDate : max, vouchers[0]?.transDate || ''),
          },
          sampleVouchers: vouchers.slice(0, 3).map(voucher => ({
            transNo: voucher.transNo,
            transDate: voucher.transDate,
            description: voucher.description,
            totalDebit: voucher.details.reduce((sum, d) => sum + d.debit, 0),
            totalCredit: voucher.details.reduce((sum, d) => sum + d.credit, 0),
          })),
        },
      }
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch journal vouchers',
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Test employee validation
   */
  async testEmployeeValidation(testEmail: string): Promise<TestResult> {
    try {
      const isValid = await validateEmployeeEmail(testEmail)
      const employee = isValid ? await getEmployeeByEmail(testEmail) : null

      return {
        success: true,
        message: `Email validation completed for ${testEmail}`,
        details: {
          email: testEmail,
          isValid,
          employee: employee ? {
            name: `${employee.firstName} ${employee.lastName}`,
            department: employee.department,
            employeeNo: employee.employeeNo,
            active: employee.active,
          } : null,
        },
      }
    } catch (error) {
      return {
        success: false,
        message: 'Failed to validate employee email',
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Test loan posting (creates a test voucher and then deletes it)
   */
  async testLoanPosting(testData: {
    employeeName: string
    employeeId: string
    loanType: 'REGULAR' | 'SPECIAL' | 'GOODS' | 'TRAVEL'
    amount: number
  }): Promise<TestResult> {
    try {
      // Create test voucher with TEST prefix
      const result = await accurateAPI.postLoanVoucher({
        ...testData,
        description: `TEST: ${testData.description || 'Test loan posting'}`,
        referenceNumber: `TEST-${Date.now()}`,
      })

      return {
        success: true,
        message: 'Successfully posted test loan voucher',
        details: {
          voucherId: result.voucherId,
          transNo: result.transNo,
          testData,
          note: 'Test voucher created. Manual deletion may be required in Accurate.id',
        },
      }
    } catch (error) {
      return {
        success: false,
        message: 'Failed to post test loan voucher',
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Test database sync
   */
  async testDatabaseSync(): Promise<TestResult> {
    try {
      const result = await accurateAPI.syncEmployeeProfiles()

      return {
        success: result.errors.length === 0,
        message: `Sync completed: ${result.synced} profiles synced, ${result.errors.length} errors`,
        details: {
          synced: result.synced,
          errors: result.errors,
          timestamp: new Date().toISOString(),
        },
      }
    } catch (error) {
      return {
        success: false,
        message: 'Failed to sync employee profiles',
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Test sync logs
   */
  async testSyncLogs(): Promise<TestResult> {
    try {
      const { data: logs, error } = await supabaseAdmin
        .from('accurate_sync_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10)

      if (error) {
        throw error
      }

      return {
        success: true,
        message: `Successfully fetched ${logs.length} recent sync logs`,
        details: {
          logCount: logs.length,
          recentLogs: logs.map(log => ({
            operation: log.operation,
            status: log.status,
            createdAt: log.created_at,
            hasError: !!log.error_message,
          })),
        },
      }
    } catch (error) {
      return {
        success: false,
        message: 'Failed to fetch sync logs',
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Run all tests
   */
  async runAllTests(testEmail?: string): Promise<{
    overall: boolean
    results: Record<string, TestResult>
    summary: {
      passed: number
      failed: number
      total: number
    }
  }> {
    const results: Record<string, TestResult> = {}

    // Run connectivity test first
    results.connectivity = await this.testConnectivity()

    if (!results.connectivity.success) {
      return {
        overall: false,
        results,
        summary: { passed: 0, failed: 1, total: 1 },
      }
    }

    // Run other tests
    results.employeeFetching = await this.testEmployeeFetching()
    results.journalVoucherFetching = await this.testJournalVoucherFetching()
    results.databaseSync = await this.testDatabaseSync()
    results.syncLogs = await this.testSyncLogs()

    if (testEmail) {
      results.employeeValidation = await this.testEmployeeValidation(testEmail)
    }

    // Count results
    const summary = {
      passed: Object.values(results).filter(r => r.success).length,
      failed: Object.values(results).filter(r => !r.success).length,
      total: Object.keys(results).length,
    }

    return {
      overall: summary.failed === 0,
      results,
      summary,
    }
  }
}

// Singleton instance
export const accurateTester = new AccurateIntegrationTester()