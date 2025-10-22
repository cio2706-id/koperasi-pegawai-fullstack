import { NextRequest, NextResponse } from 'next/server'
import { accurateAPI, validateEmployeeEmail, getEmployeeByEmail } from '@/lib/accurate'
import { supabaseAdmin } from '@/lib/supabase'
import { z } from 'zod'

const validateEmailSchema = z.object({
  email: z.string().email(),
})

const syncEmployeesSchema = z.object({
  force: z.boolean().optional().default(false),
})

// GET /api/accurate/employees - Fetch all employees
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const email = searchParams.get('email')
    const validate = searchParams.get('validate')
    const sync = searchParams.get('sync')

    // Validate if email belongs to an employee
    if (validate && email) {
      const { email: emailToValidate } = validateEmailSchema.parse({ email })
      const isValid = await validateEmployeeEmail(emailToValidate)

      return NextResponse.json({
        valid: isValid,
        email: emailToValidate,
      })
    }

    // Get specific employee by email
    if (email && !validate) {
      const { email: emailToGet } = validateEmailSchema.parse({ email })
      const employee = await getEmployeeByEmail(emailToGet)

      if (!employee) {
        return NextResponse.json(
          { error: 'Employee not found' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        employee: {
          id: employee.id,
          firstName: employee.firstName,
          lastName: employee.lastName,
          email: employee.email,
          phone: employee.phone,
          department: employee.department,
          employeeNo: employee.employeeNo,
          active: employee.active,
        },
      })
    }

    // Sync employees with local database
    if (sync === 'true') {
      const { force } = syncEmployeesSchema.parse({
        force: searchParams.get('force') === 'true'
      })

      const result = await accurateAPI.syncEmployeeProfiles()

      return NextResponse.json({
        message: 'Employee sync completed',
        ...result,
      })
    }

    // Fetch all employees
    const employees = await accurateAPI.fetchEmployees()

    return NextResponse.json({
      employees: employees.map(emp => ({
        id: emp.id,
        firstName: emp.firstName,
        lastName: emp.lastName,
        email: emp.email,
        phone: emp.phone,
        department: emp.department,
        employeeNo: emp.employeeNo,
        active: emp.active,
      })),
      count: employees.length,
    })
  } catch (error) {
    console.error('Employees API error:', error)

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

// POST /api/accurate/employees - Create/update employee profile
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, employeeId, role } = body

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      )
    }

    // Validate that email belongs to an employee
    const isValidEmployee = await validateEmployeeEmail(email)
    if (!isValidEmployee) {
      return NextResponse.json(
        { error: 'Email does not belong to a valid employee' },
        { status: 400 }
      )
    }

    // Get employee details from Accurate.id
    const employee = await getEmployeeByEmail(email)
    if (!employee) {
      return NextResponse.json(
        { error: 'Employee not found in Accurate.id' },
        { status: 404 }
      )
    }

    // Check if profile already exists
    const { data: existingProfile } = await supabaseAdmin
      .from('profiles')
      .select('id, role')
      .eq('email', email)
      .single()

    const profileData = {
      email: employee.email,
      full_name: `${employee.firstName} ${employee.lastName}`.trim(),
      phone: employee.phone || null,
      employee_id: employee.employeeNo,
      department: employee.department || null,
      ...(role && { role }), // Only update role if provided
    }

    let profile
    if (existingProfile) {
      // Update existing profile
      const { data: updatedProfile } = await supabaseAdmin
        .from('profiles')
        .update(profileData)
        .eq('id', existingProfile.id)
        .select()
        .single()

      profile = updatedProfile
    } else {
      // Create new profile
      const { data: newProfile } = await supabaseAdmin
        .from('profiles')
        .insert({
          ...profileData,
          id: crypto.randomUUID(), // Generate UUID for new profile
          role: role || 'MEMBER',
        })
        .select()
        .single()

      profile = newProfile
    }

    return NextResponse.json({
      message: existingProfile ? 'Profile updated successfully' : 'Profile created successfully',
      profile,
    })
  } catch (error) {
    console.error('Create/update profile error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}