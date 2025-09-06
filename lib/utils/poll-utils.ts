import { createClient } from '@/lib/supabase/client'
import { PollWithOptions } from '@/lib/types/database'

export interface CreatePollData {
  question: string
  options: string[]
}

export interface PollValidationResult {
  isValid: boolean
  errors: string[]
}

/**
 * Validates poll creation data
 */
export function validatePollData(data: CreatePollData): PollValidationResult {
  const errors: string[] = []

  if (!data.question || data.question.trim().length === 0) {
    errors.push('Question is required')
  }

  if (data.question && data.question.trim().length < 3) {
    errors.push('Question must be at least 3 characters long')
  }

  if (data.question && data.question.trim().length > 500) {
    errors.push('Question must be less than 500 characters')
  }

  const validOptions = data.options.filter(option => option.trim().length > 0)
  
  if (validOptions.length < 2) {
    errors.push('At least 2 options are required')
  }

  if (validOptions.length > 10) {
    errors.push('Maximum 10 options allowed')
  }

  // Check for duplicate options
  const uniqueOptions = new Set(validOptions.map(option => option.trim().toLowerCase()))
  if (uniqueOptions.size !== validOptions.length) {
    errors.push('Duplicate options are not allowed')
  }

  // Check option length
  for (const option of validOptions) {
    if (option.trim().length > 200) {
      errors.push('Each option must be less than 200 characters')
      break
    }
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * Creates a new poll with options
 */
export async function createPoll(data: CreatePollData, userId: string): Promise<{ success: boolean; pollId?: string; error?: string }> {
  try {
    const supabase = createClient()
    
    // Validate data first
    const validation = validatePollData(data)
    if (!validation.isValid) {
      return {
        success: false,
        error: validation.errors.join(', ')
      }
    }

    // Create poll
    const { data: pollData, error: pollError } = await supabase
      .from('polls')
      .insert({
        question: data.question.trim(),
        user_id: userId,
      })
      .select()
      .single()

    if (pollError) {
      return {
        success: false,
        error: `Failed to create poll: ${pollError.message}`
      }
    }

    // Create poll options
    const validOptions = data.options.filter(option => option.trim().length > 0)
    const { error: optionsError } = await supabase
      .from('poll_options')
      .insert(
        validOptions.map(option => ({
          poll_id: pollData.id,
          text: option.trim(),
        }))
      )

    if (optionsError) {
      return {
        success: false,
        error: `Failed to create poll options: ${optionsError.message}`
      }
    }

    return {
      success: true,
      pollId: pollData.id
    }
  } catch (error) {
    return {
      success: false,
      error: `Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`
    }
  }
}

/**
 * Calculates vote statistics for a poll
 */
export function calculateVoteStats(poll: PollWithOptions) {
  const totalVotes = Object.values(poll.vote_counts).reduce((sum, count) => sum + count, 0)
  
  const optionsWithStats = poll.options.map(option => {
    const voteCount = poll.vote_counts[option.id] || 0
    const percentage = totalVotes > 0 ? (voteCount / totalVotes) * 100 : 0
    
    return {
      ...option,
      voteCount,
      percentage: Math.round(percentage * 100) / 100 // Round to 2 decimal places
    }
  })

  return {
    totalVotes,
    optionsWithStats
  }
}

/**
 * Generates a shareable poll URL
 */
export function generatePollUrl(pollId: string, baseUrl: string = 'http://localhost:3000'): string {
  return `${baseUrl}/poll/${pollId}`
}
