import { NextRequest, NextResponse } from 'next/server'
import { accurateTester } from '@/lib/accurate-test'
import { z } from 'zod'

const testSchema = z.object({
  testType: z.enum(['connectivity', 'employees', 'journals', 'validation', 'sync', 'logs', 'loan-posting', 'all']),
  testEmail: z.string().email().optional(),
  loanTestData: z.object({
    employeeName: z.string().min(2),
    employeeId: z.string(),
    loanType: z.enum(['REGULAR', 'SPECIAL', 'GOODS', 'TRAVEL']),
    amount: z.number().positive(),
  }).optional(),
})

// GET /api/accurate/test - Run Accurate.id integration tests
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const testType = searchParams.get('testType') as any || 'all'
    const testEmail = searchParams.get('testEmail')

    const { testType: validatedType, testEmail: validatedEmail } = testSchema.parse({
      testType,
      testEmail,
    })

    switch (validatedType) {
      case 'connectivity':
        const connectivityResult = await accurateTester.testConnectivity()
        return NextResponse.json(connectivityResult)

      case 'employees':
        const employeesResult = await accurateTester.testEmployeeFetching()
        return NextResponse.json(employeesResult)

      case 'journals':
        const journalsResult = await accurateTester.testJournalVoucherFetching()
        return NextResponse.json(journalsResult)

      case 'validation':
        if (!validatedEmail) {
          return NextResponse.json(
            { error: 'testEmail is required for validation test' },
            { status: 400 }
          )
        }
        const validationResult = await accurateTester.testEmployeeValidation(validatedEmail)
        return NextResponse.json(validationResult)

      case 'sync':
        const syncResult = await accurateTester.testDatabaseSync()
        return NextResponse.json(syncResult)

      case 'logs':
        const logsResult = await accurateTester.testSyncLogs()
        return NextResponse.json(logsResult)

      case 'all':
        const allResults = await accurateTester.runAllTests(validatedEmail)
        return NextResponse.json({
          message: 'All tests completed',
          ...allResults,
        })

      default:
        return NextResponse.json(
          { error: 'Invalid test type' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Accurate test API error:', error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/accurate/test - Run specific tests with data
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { testType, testEmail, loanTestData } = testSchema.parse(body)

    switch (testType) {
      case 'validation':
        if (!testEmail) {
          return NextResponse.json(
            { error: 'testEmail is required for validation test' },
            { status: 400 }
          )
        }
        const validationResult = await accurateTester.testEmployeeValidation(testEmail)
        return NextResponse.json(validationResult)

      case 'loan-posting':
        if (!loanTestData) {
          return NextResponse.json(
            { error: 'loanTestData is required for loan posting test' },
            { status: 400 }
          )
        }
        const loanResult = await accurateTester.testLoanPosting(loanTestData)
        return NextResponse.json(loanResult)

      default:
        return NextResponse.json(
          { error: 'POST method only supports validation and loan-posting tests' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('Accurate test POST API error:', error)

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}