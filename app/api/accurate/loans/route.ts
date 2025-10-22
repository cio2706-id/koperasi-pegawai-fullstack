import { NextRequest, NextResponse } from 'next/server'
import { accurateAPI, formatLoanAmount, calculateLoanSimulation } from '@/lib/accurate'
import { supabaseAdmin } from '@/lib/supabase'
import { z } from 'zod'

const getLoanHistorySchema = z.object({
  employeeName: z.string().min(2),
  loanType: z.enum(['REGULAR', 'SPECIAL', 'GOODS', 'TRAVEL']).optional(),
})

const postLoanSchema = z.object({
  loanApplicationId: z.string().uuid(),
  employeeName: z.string().min(2),
  employeeId: z.string(),
  loanType: z.enum(['REGULAR', 'SPECIAL', 'GOODS', 'TRAVEL']),
  amount: z.number().positive(),
  description: z.string().min(5),
})

const simulationSchema = z.object({
  amount: z.number().positive(),
  interestRate: z.number().min(0).max(1).optional().default(0.12),
  tenureMonths: z.number().min(1).max(360).optional().default(12),
})

// GET /api/accurate/loans - Get loan history or simulation
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    // Get loan simulation
    if (action === 'simulate') {
      const { amount, interestRate, tenureMonths } = simulationSchema.parse({
        amount: parseFloat(searchParams.get('amount') || '0'),
        interestRate: parseFloat(searchParams.get('interestRate') || '0.12'),
        tenureMonths: parseInt(searchParams.get('tenureMonths') || '12'),
      })

      const simulation = calculateLoanSimulation(amount, interestRate, tenureMonths)

      return NextResponse.json({
        simulation: {
          ...simulation,
          formattedMonthlyPayment: formatLoanAmount(simulation.monthlyPayment),
          formattedTotalPayment: formatLoanAmount(simulation.totalPayment),
          formattedTotalInterest: formatLoanAmount(simulation.totalInterest),
        },
        input: {
          amount: formatLoanAmount(amount),
          interestRate: `${(interestRate * 100).toFixed(2)}%`,
          tenureMonths,
        },
      })
    }

    // Get loan history for employee
    if (action === 'history') {
      const { employeeName, loanType } = getLoanHistorySchema.parse({
        employeeName: searchParams.get('employeeName'),
        loanType: searchParams.get('loanType') as any,
      })

      if (loanType) {
        // Get history for specific loan type
        const vouchers = await accurateAPI.fetchJournalVouchers(employeeName, loanType)
        return NextResponse.json({
          loanType,
          employeeName,
          vouchers: vouchers.map(voucher => ({
            id: voucher.id,
            transNo: voucher.transNo,
            transDate: voucher.transDate,
            description: voucher.description,
            amount: voucher.details.find(d => d.debit > 0)?.debit || 0,
            formattedAmount: formatLoanAmount(voucher.details.find(d => d.debit > 0)?.debit || 0),
          })),
          count: vouchers.length,
        })
      } else {
        // Get history for all loan types
        const history = await accurateAPI.getEmployeeLoanHistory(employeeName)
        const result = {
          employeeName,
          regular: history.regular.map(voucher => ({
            id: voucher.id,
            transNo: voucher.transNo,
            transDate: voucher.transDate,
            description: voucher.description,
            amount: voucher.details.find(d => d.debit > 0)?.debit || 0,
            formattedAmount: formatLoanAmount(voucher.details.find(d => d.debit > 0)?.debit || 0),
          })),
          special: history.special.map(voucher => ({
            id: voucher.id,
            transNo: voucher.transNo,
            transDate: voucher.transDate,
            description: voucher.description,
            amount: voucher.details.find(d => d.debit > 0)?.debit || 0,
            formattedAmount: formatLoanAmount(voucher.details.find(d => d.debit > 0)?.debit || 0),
          })),
          goods: history.goods.map(voucher => ({
            id: voucher.id,
            transNo: voucher.transNo,
            transDate: voucher.transDate,
            description: voucher.description,
            amount: voucher.details.find(d => d.debit > 0)?.debit || 0,
            formattedAmount: formatLoanAmount(voucher.details.find(d => d.debit > 0)?.debit || 0),
          })),
          travel: history.travel.map(voucher => ({
            id: voucher.id,
            transNo: voucher.transNo,
            transDate: voucher.transDate,
            description: voucher.description,
            amount: voucher.details.find(d => d.debit > 0)?.debit || 0,
            formattedAmount: formatLoanAmount(voucher.details.find(d => d.debit > 0)?.debit || 0),
          })),
          totalCount: history.regular.length + history.special.length + history.goods.length + history.travel.length,
        }

        return NextResponse.json(result)
      }
    }

    // Get all journal vouchers
    const employeeName = searchParams.get('employeeName')
    const loanType = searchParams.get('loanType') as keyof typeof accurateAPI.LOAN_COA_MAPPING || undefined

    const vouchers = await accurateAPI.fetchJournalVouchers(employeeName || undefined, loanType)

    return NextResponse.json({
      vouchers: vouchers.map(voucher => ({
        id: voucher.id,
        transNo: voucher.transNo,
        transDate: voucher.transDate,
        description: voucher.description,
        details: voucher.details.map(detail => ({
          accountNo: detail.accountNo,
          accountName: detail.accountName,
          debit: detail.debit,
          credit: detail.credit,
          formattedDebit: detail.debit > 0 ? formatLoanAmount(detail.debit) : '-',
          formattedCredit: detail.credit > 0 ? formatLoanAmount(detail.credit) : '-',
          memo: detail.memo,
        })),
      })),
      count: vouchers.length,
      filters: { employeeName, loanType },
    })
  } catch (error) {
    console.error('Loans API error:', error)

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

// POST /api/accurate/loans - Post approved loan to Accurate.id
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      loanApplicationId,
      employeeName,
      employeeId,
      loanType,
      amount,
      description,
    } = postLoanSchema.parse(body)

    // Check if loan application exists and is approved by chair
    const { data: loanApplication, error: loanError } = await supabaseAdmin
      .from('loan_applications')
      .select('*')
      .eq('id', loanApplicationId)
      .eq('status', 'CHAIR_APPROVED')
      .single()

    if (loanError || !loanApplication) {
      return NextResponse.json(
        { error: 'Loan application not found or not approved by chair' },
        { status: 404 }
      )
    }

    // Generate reference number
    const referenceNumber = `KOP-LOAN-${Date.now()}-${loanApplicationId.slice(0, 8).toUpperCase()}`

    // Post loan to Accurate.id
    const result = await accurateAPI.postLoanVoucher({
      employeeName,
      employeeId,
      loanType,
      amount,
      description,
      referenceNumber,
    })

    // Update loan application with accurate voucher details
    const { error: updateError } = await supabaseAdmin
      .from('loan_applications')
      .update({
        status: 'POSTED_TO_ACCURATE',
        accurate_voucher_id: result.voucherId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', loanApplicationId)

    if (updateError) {
      console.error('Error updating loan application:', updateError)
      // Don't fail the request, but log the error
    }

    return NextResponse.json({
      message: 'Loan successfully posted to Accurate.id',
      loanApplicationId,
      voucherId: result.voucherId,
      transNo: result.transNo,
      referenceNumber,
      postedAt: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Post loan error:', error)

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