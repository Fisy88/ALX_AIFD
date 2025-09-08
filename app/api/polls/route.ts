import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      return NextResponse.json(
        { error: 'You must be logged in to create a poll' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { question, options } = body

    if (!question || !options || !Array.isArray(options)) {
      return NextResponse.json(
        { error: 'Question and options are required' },
        { status: 400 }
      )
    }

    // Basic validation
    if (!question.trim()) {
      return NextResponse.json(
        { error: 'Question is required' },
        { status: 400 }
      )
    }

    const validOptions = options.filter((option: string) => option.trim())
    if (validOptions.length < 2) {
      return NextResponse.json(
        { error: 'At least 2 options are required' },
        { status: 400 }
      )
    }

    // Create poll
    const { data: pollData, error: pollError } = await supabase
      .from('polls')
      .insert({
        question: question.trim(),
        user_id: user.id,
      })
      .select()
      .single()

    if (pollError) {
      return NextResponse.json(
        { error: `Failed to create poll: ${pollError.message}` },
        { status: 500 }
      )
    }

    // Create poll options
    const { error: optionsError } = await supabase
      .from('poll_options')
      .insert(
        validOptions.map((option: string) => ({
          poll_id: pollData.id,
          text: option.trim(),
        }))
      )

    if (optionsError) {
      return NextResponse.json(
        { error: `Failed to create poll options: ${optionsError.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      pollId: pollData.id
    })

  } catch (error) {
    console.error('Create poll API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}