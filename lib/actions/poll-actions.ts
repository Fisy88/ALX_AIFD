'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function createPollAction(formData: FormData) {
  const supabase = createClient()

  // Get current user
  const { data: { user }, error: userError } = await supabase.auth.getUser()

  if (userError || !user) {
    throw new Error('You must be logged in to create a poll')
  }

  const question = formData.get('question') as string
  const options = formData.getAll('options') as string[]

  // Basic validation
  if (!question?.trim()) {
    throw new Error('Question is required')
  }

  const validOptions = options.filter(option => option.trim())
  if (validOptions.length < 2) {
    throw new Error('At least 2 options are required')
  }

  try {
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
      throw new Error(`Failed to create poll: ${pollError.message}`)
    }

    // Create poll options
    const { error: optionsError } = await supabase
      .from('poll_options')
      .insert(
        validOptions.map(option => ({
          poll_id: pollData.id,
          text: option.trim(),
        }))
      )

    if (optionsError) {
      throw new Error(`Failed to create poll options: ${optionsError.message}`)
    }

    revalidatePath('/dashboard')
    redirect('/dashboard')
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Failed to create poll')
  }
}

export async function voteOnPollAction(pollId: string, optionId: string) {
  const supabase = createClient()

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
      throw new Error('You have already voted on this poll')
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
    throw new Error('Poll not found or inactive')
  }

  // Verify the option exists for this poll
  const { data: option, error: optionError } = await supabase
    .from('poll_options')
    .select('id')
    .eq('id', optionId)
    .eq('poll_id', pollId)
    .single()

  if (optionError || !option) {
    throw new Error('Invalid option for this poll')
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
    throw new Error('Failed to submit vote')
  }

  revalidatePath(`/poll/${pollId}`)
}