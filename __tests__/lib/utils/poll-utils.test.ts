import { validatePollData, createPoll, calculateVoteStats, generatePollUrl } from '@/lib/utils/poll-utils'
import { createClient } from '@/lib/supabase/client'
import { PollWithOptions } from '@/lib/types/database'

// Mock the Supabase client
jest.mock('@/lib/supabase/client')

describe('Poll Utils', () => {
  const mockSupabase = {
    from: jest.fn(() => ({
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: jest.fn(() => Promise.resolve({ data: { id: 'test-poll-id' }, error: null })),
        })),
      })),
    })),
  }

  beforeEach(() => {
    jest.clearAllMocks()
    ;(createClient as jest.Mock).mockReturnValue(mockSupabase)
  })

  describe('validatePollData', () => {
    describe('Happy Path Cases', () => {
      it('should validate correct poll data', () => {
        const validData = {
          question: 'What is your favorite color?',
          options: ['Red', 'Blue', 'Green']
        }

        const result = validatePollData(validData)

        expect(result.isValid).toBe(true)
        expect(result.errors).toHaveLength(0)
      })

      it('should validate poll data with minimum required options', () => {
        const validData = {
          question: 'Yes or No?',
          options: ['Yes', 'No']
        }

        const result = validatePollData(validData)

        expect(result.isValid).toBe(true)
        expect(result.errors).toHaveLength(0)
      })

      it('should validate poll data with maximum allowed options', () => {
        const validData = {
          question: 'Choose your favorite number',
          options: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10']
        }

        const result = validatePollData(validData)

        expect(result.isValid).toBe(true)
        expect(result.errors).toHaveLength(0)
      })
    })

    describe('Edge Cases and Validation Errors', () => {
      it('should reject empty question', () => {
        const invalidData = {
          question: '',
          options: ['Option 1', 'Option 2']
        }

        const result = validatePollData(invalidData)

        expect(result.isValid).toBe(false)
        expect(result.errors).toContain('Question is required')
      })

      it('should reject question that is too short', () => {
        const invalidData = {
          question: 'Hi?',
          options: ['Option 1', 'Option 2']
        }

        const result = validatePollData(invalidData)

        expect(result.isValid).toBe(false)
        expect(result.errors).toContain('Question must be at least 3 characters long')
      })

      it('should reject question that is too long', () => {
        const invalidData = {
          question: 'A'.repeat(501),
          options: ['Option 1', 'Option 2']
        }

        const result = validatePollData(invalidData)

        expect(result.isValid).toBe(false)
        expect(result.errors).toContain('Question must be less than 500 characters')
      })

      it('should reject poll with insufficient options', () => {
        const invalidData = {
          question: 'What is your choice?',
          options: ['Only option']
        }

        const result = validatePollData(invalidData)

        expect(result.isValid).toBe(false)
        expect(result.errors).toContain('At least 2 options are required')
      })

      it('should reject poll with too many options', () => {
        const invalidData = {
          question: 'Choose a number',
          options: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11']
        }

        const result = validatePollData(invalidData)

        expect(result.isValid).toBe(false)
        expect(result.errors).toContain('Maximum 10 options allowed')
      })

      it('should reject poll with duplicate options', () => {
        const invalidData = {
          question: 'What is your favorite?',
          options: ['Apple', 'Banana', 'Apple']
        }

        const result = validatePollData(invalidData)

        expect(result.isValid).toBe(false)
        expect(result.errors).toContain('Duplicate options are not allowed')
      })

      it('should reject poll with case-insensitive duplicate options', () => {
        const invalidData = {
          question: 'What is your favorite?',
          options: ['Apple', 'Banana', 'apple']
        }

        const result = validatePollData(invalidData)

        expect(result.isValid).toBe(false)
        expect(result.errors).toContain('Duplicate options are not allowed')
      })

      it('should reject poll with options that are too long', () => {
        const invalidData = {
          question: 'What is your choice?',
          options: ['A'.repeat(201), 'Option 2']
        }

        const result = validatePollData(invalidData)

        expect(result.isValid).toBe(false)
        expect(result.errors).toContain('Each option must be less than 200 characters')
      })

      it('should handle multiple validation errors', () => {
        const invalidData = {
          question: 'Hi?',
          options: ['Only option']
        }

        const result = validatePollData(invalidData)

        expect(result.isValid).toBe(false)
        expect(result.errors).toHaveLength(2)
        expect(result.errors).toContain('Question must be at least 3 characters long')
        expect(result.errors).toContain('At least 2 options are required')
      })

      it('should filter out empty options before validation', () => {
        const dataWithEmptyOptions = {
          question: 'What is your favorite?',
          options: ['Apple', '', 'Banana', '   ', 'Orange']
        }

        const result = validatePollData(dataWithEmptyOptions)

        expect(result.isValid).toBe(true)
        expect(result.errors).toHaveLength(0)
      })
    })
  })

  describe('createPoll', () => {
    describe('Happy Path Cases', () => {
      it('should successfully create a poll with valid data', async () => {
        const pollData = {
          question: 'What is your favorite programming language?',
          options: ['JavaScript', 'Python', 'TypeScript']
        }

        const result = await createPoll(pollData, 'test-user-id')

        expect(result.success).toBe(true)
        expect(result.pollId).toBe('test-poll-id')
        expect(result.error).toBeUndefined()
        expect(mockSupabase.from).toHaveBeenCalledWith('polls')
        expect(mockSupabase.from).toHaveBeenCalledWith('poll_options')
      })

      it('should create poll with trimmed question and options', async () => {
        const pollData = {
          question: '  What is your choice?  ',
          options: ['  Option 1  ', '  Option 2  ']
        }

        const result = await createPoll(pollData, 'test-user-id')

        expect(result.success).toBe(true)
        expect(mockSupabase.from().insert).toHaveBeenCalledWith({
          question: 'What is your choice?',
          user_id: 'test-user-id',
        })
      })
    })

    describe('Error Cases', () => {
      it('should return error for invalid data', async () => {
        const invalidData = {
          question: '',
          options: ['Only option']
        }

        const result = await createPoll(invalidData, 'test-user-id')

        expect(result.success).toBe(false)
        expect(result.error).toContain('Question is required')
        expect(result.pollId).toBeUndefined()
      })

      it('should handle database error when creating poll', async () => {
        const pollData = {
          question: 'What is your favorite?',
          options: ['Option 1', 'Option 2']
        }

        // Mock database error
        mockSupabase.from().insert().select().single.mockResolvedValueOnce({
          data: null,
          error: { message: 'Database connection failed' }
        })

        const result = await createPoll(pollData, 'test-user-id')

        expect(result.success).toBe(false)
        expect(result.error).toContain('Failed to create poll: Database connection failed')
      })

      it('should handle database error when creating options', async () => {
        const pollData = {
          question: 'What is your favorite?',
          options: ['Option 1', 'Option 2']
        }

        // Mock successful poll creation but failed options creation
        mockSupabase.from().insert().mockResolvedValueOnce({
          data: { id: 'test-poll-id' },
          error: null
        }).mockResolvedValueOnce({
          data: null,
          error: { message: 'Options creation failed' }
        })

        const result = await createPoll(pollData, 'test-user-id')

        expect(result.success).toBe(false)
        expect(result.error).toContain('Failed to create poll options: Options creation failed')
      })

      it('should handle unexpected errors', async () => {
        const pollData = {
          question: 'What is your favorite?',
          options: ['Option 1', 'Option 2']
        }

        // Mock unexpected error
        mockSupabase.from().insert().select().single.mockRejectedValueOnce(
          new Error('Unexpected error')
        )

        const result = await createPoll(pollData, 'test-user-id')

        expect(result.success).toBe(false)
        expect(result.error).toContain('Unexpected error: Unexpected error')
      })
    })
  })

  describe('calculateVoteStats', () => {
    it('should calculate correct vote statistics', () => {
      const mockPoll: PollWithOptions = {
        id: 'test-poll-id',
        question: 'What is your favorite color?',
        user_id: 'test-user-id',
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z',
        is_active: true,
        options: [
          { id: 'option-1', poll_id: 'test-poll-id', text: 'Red', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' },
          { id: 'option-2', poll_id: 'test-poll-id', text: 'Blue', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' },
          { id: 'option-3', poll_id: 'test-poll-id', text: 'Green', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' }
        ],
        vote_counts: {
          'option-1': 3,
          'option-2': 2,
          'option-3': 1
        }
      }

      const stats = calculateVoteStats(mockPoll)

      expect(stats.totalVotes).toBe(6)
      expect(stats.optionsWithStats).toHaveLength(3)
      
      expect(stats.optionsWithStats[0]).toEqual({
        id: 'option-1',
        poll_id: 'test-poll-id',
        text: 'Red',
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z',
        voteCount: 3,
        percentage: 50
      })

      expect(stats.optionsWithStats[1]).toEqual({
        id: 'option-2',
        poll_id: 'test-poll-id',
        text: 'Blue',
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z',
        voteCount: 2,
        percentage: 33.33
      })

      expect(stats.optionsWithStats[2]).toEqual({
        id: 'option-3',
        poll_id: 'test-poll-id',
        text: 'Green',
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z',
        voteCount: 1,
        percentage: 16.67
      })
    })

    it('should handle poll with no votes', () => {
      const mockPoll: PollWithOptions = {
        id: 'test-poll-id',
        question: 'What is your favorite color?',
        user_id: 'test-user-id',
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z',
        is_active: true,
        options: [
          { id: 'option-1', poll_id: 'test-poll-id', text: 'Red', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' },
          { id: 'option-2', poll_id: 'test-poll-id', text: 'Blue', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' }
        ],
        vote_counts: {}
      }

      const stats = calculateVoteStats(mockPoll)

      expect(stats.totalVotes).toBe(0)
      expect(stats.optionsWithStats[0].voteCount).toBe(0)
      expect(stats.optionsWithStats[0].percentage).toBe(0)
      expect(stats.optionsWithStats[1].voteCount).toBe(0)
      expect(stats.optionsWithStats[1].percentage).toBe(0)
    })

    it('should handle poll with missing vote counts for some options', () => {
      const mockPoll: PollWithOptions = {
        id: 'test-poll-id',
        question: 'What is your favorite color?',
        user_id: 'test-user-id',
        created_at: '2023-01-01T00:00:00Z',
        updated_at: '2023-01-01T00:00:00Z',
        is_active: true,
        options: [
          { id: 'option-1', poll_id: 'test-poll-id', text: 'Red', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' },
          { id: 'option-2', poll_id: 'test-poll-id', text: 'Blue', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' }
        ],
        vote_counts: {
          'option-1': 5
          // option-2 has no votes
        }
      }

      const stats = calculateVoteStats(mockPoll)

      expect(stats.totalVotes).toBe(5)
      expect(stats.optionsWithStats[0].voteCount).toBe(5)
      expect(stats.optionsWithStats[0].percentage).toBe(100)
      expect(stats.optionsWithStats[1].voteCount).toBe(0)
      expect(stats.optionsWithStats[1].percentage).toBe(0)
    })
  })

  describe('generatePollUrl', () => {
    it('should generate correct poll URL with default base URL', () => {
      const pollId = 'test-poll-id'
      const url = generatePollUrl(pollId)

      expect(url).toBe('http://localhost:3000/poll/test-poll-id')
    })

    it('should generate correct poll URL with custom base URL', () => {
      const pollId = 'test-poll-id'
      const baseUrl = 'https://mydomain.com'
      const url = generatePollUrl(pollId, baseUrl)

      expect(url).toBe('https://mydomain.com/poll/test-poll-id')
    })

    it('should handle special characters in poll ID', () => {
      const pollId = 'test-poll-id-with-special-chars-123'
      const url = generatePollUrl(pollId)

      expect(url).toBe('http://localhost:3000/poll/test-poll-id-with-special-chars-123')
    })
  })
})
