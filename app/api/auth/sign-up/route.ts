import { createClient } from '@/lib/supabase'
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'

const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(2),
  phone: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, fullName, phone } = signUpSchema.parse(body)

    const supabase = createClient()

    // Create user account
    const { data: { user }, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    })

    if (signUpError || !user) {
      return NextResponse.json(
        { error: 'Failed to create account', details: signUpError?.message },
        { status: 400 }
      )
    }

    // The profile will be created automatically by the database trigger
    // But we can update additional fields here
    if (phone) {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ phone })
        .eq('id', user.id)

      if (updateError) {
        console.error('Error updating profile:', updateError)
      }
    }

    return NextResponse.json({
      message: 'Account created successfully',
      user: {
        id: user.id,
        email: user.email,
      },
    })
  } catch (error) {
    console.error('Sign up error:', error)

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