import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient()
    const pollId = params.id

    const body = await request.json()
    const { optionId } = body

    if (!optionId) {
      return NextResponse.json(
        { error: 'Option ID is required' },
        { status: 400 }
      )
    }

    // Get current user (optional for anonymous voting)
    const { data: { user } } = await supabase.auth.getUser()

    // Check if user has already voted (for authenticated users)
    if (user) {
      const { data: existingVote } = await supabase
        .from('votes')
        .select('id')
        .eq('poll_id', pollId)
        .eq('user_id', user.id)
        .single()

      if (existingVote) {
        return NextResponse.json(
          { error: 'You have already voted on this poll' },
          { status: 400 }
        )
      }
    }

    // Verify the poll exists and is active
    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .select('id, is_active')
      .eq('id', pollId)
      .eq('is_active', true)
      .single()

    if (pollError || !poll) {
      return NextResponse.json(
        { error: 'Poll not found or inactive' },
        { status: 404 }
      )
    }

    // Verify the option exists for this poll
    const { data: option, error: optionError } = await supabase
      .from('poll_options')
      .select('id')
      .eq('id', optionId)
      .eq('poll_id', pollId)
      .single()

    if (optionError || !option) {
      return NextResponse.json(
        { error: 'Invalid option for this poll' },
        { status: 400 }
      )
    }

    // Insert the vote
    const { error: voteError } = await supabase
      .from('votes')
      .insert({
        poll_id: pollId,
        option_id: optionId,
        user_id: user?.id || null,
        ip_address: null // Will be set by database trigger for anonymous users
      })

    if (voteError) {
      return NextResponse.json(
        { error: 'Failed to submit vote' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Vote submitted successfully'
    })

  } catch (error) {
    console.error('Vote API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}