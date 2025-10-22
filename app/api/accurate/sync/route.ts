import { NextRequest, NextResponse } from 'next/server'
import { accurateAPI } from '@/lib/accurate'
import { supabaseAdmin } from '@/lib/supabase'
import { z } from 'zod'

const syncSchema = z.object({
  type: z.enum(['employees', 'all']),
  force: z.boolean().optional().default(false),
})

// GET /api/accurate/sync - Get sync status and logs
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '50')
    const operation = searchParams.get('operation')

    let query = supabaseAdmin
      .from('accurate_sync_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (operation) {
      query = query.eq('operation', operation)
    }

    const { data: logs, error } = await query

    if (error) {
      console.error('Error fetching sync logs:', error)
      return NextResponse.json(
        { error: 'Failed to fetch sync logs' },
        { status: 500 }
      )
    }

    // Get sync statistics
    const { data: stats } = await supabaseAdmin
      .from('accurate_sync_logs')
      .select('operation, status')
      .order('created_at', { ascending: false })
      .limit(1000)

    const statistics = {
      total: stats?.length || 0,
      success: stats?.filter(log => log.status === 'SUCCESS').length || 0,
      failed: stats?.filter(log => log.status === 'FAILED').length || 0,
      pending: stats?.filter(log => log.status === 'PENDING').length || 0,
      byOperation: stats?.reduce((acc, log) => {
        if (!acc[log.operation]) {
          acc[log.operation] = { total: 0, success: 0, failed: 0 }
        }
        acc[log.operation].total++
        if (log.status === 'SUCCESS') acc[log.operation].success++
        if (log.status === 'FAILED') acc[log.operation].failed++
        return acc
      }, {} as Record<string, { total: number; success: number; failed: number }>) || {},
    }

    return NextResponse.json({
      logs: logs || [],
      statistics,
      filters: { limit, operation },
    })
  } catch (error) {
    console.error('Sync status error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST /api/accurate/sync - Trigger sync operations
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, force } = syncSchema.parse(body)

    const results = {
      employees: { success: false, count: 0, errors: [] as string[] },
      timestamp: new Date().toISOString(),
    }

    // Sync employees
    if (type === 'employees' || type === 'all') {
      try {
        const syncResult = await accurateAPI.syncEmployeeProfiles()
        results.employees = {
          success: true,
          count: syncResult.synced,
          errors: syncResult.errors,
        }
      } catch (error) {
        results.employees.errors.push(error instanceof Error ? error.message : 'Unknown error')
      }
    }

    // Log the sync operation
    await supabaseAdmin
      .from('accurate_sync_logs')
      .insert({
        operation: 'FETCH_EMPLOYEES',
        status: results.employees.success ? 'SUCCESS' : 'FAILED',
        request_data: { type, force, timestamp: results.timestamp },
        response_data: results,
        error_message: results.employees.errors.length > 0 ? results.employees.errors.join('; ') : null,
      })

    return NextResponse.json({
      message: 'Sync operation completed',
      results,
      success: results.employees.success,
    })
  } catch (error) {
    console.error('Sync operation error:', error)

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

// DELETE /api/accurate/sync - Clear old sync logs
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const days = parseInt(searchParams.get('days') || '30')

    const cutoffDate = new Date()
    cutoffDate.setDate(cutoffDate.getDate() - days)

    const { error } = await supabaseAdmin
      .from('accurate_sync_logs')
      .delete()
      .lt('created_at', cutoffDate.toISOString())

    if (error) {
      console.error('Error clearing sync logs:', error)
      return NextResponse.json(
        { error: 'Failed to clear sync logs' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      message: `Sync logs older than ${days} days cleared successfully`,
      cutoffDate: cutoffDate.toISOString(),
    })
  } catch (error) {
    console.error('Clear sync logs error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}