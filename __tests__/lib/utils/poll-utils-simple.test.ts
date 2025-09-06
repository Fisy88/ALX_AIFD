import { validatePollData, calculateVoteStats, generatePollUrl } from '@/lib/utils/poll-utils'

describe('Poll Utils - Core Functions', () => {
  describe('validatePollData', () => {
    it('should validate correct poll data', () => {
      const validData = {
        question: 'What is your favorite color?',
        options: ['Red', 'Blue', 'Green']
      }

      const result = validatePollData(validData)

      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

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
  })

  describe('calculateVoteStats', () => {
    it('should calculate correct vote statistics', () => {
      const mockPoll = {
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
      
      expect(stats.optionsWithStats[0].voteCount).toBe(3)
      expect(stats.optionsWithStats[0].percentage).toBe(50)
      
      expect(stats.optionsWithStats[1].voteCount).toBe(2)
      expect(stats.optionsWithStats[1].percentage).toBe(33.33)
      
      expect(stats.optionsWithStats[2].voteCount).toBe(1)
      expect(stats.optionsWithStats[2].percentage).toBe(16.67)
    })

    it('should handle poll with no votes', () => {
      const mockPoll = {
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
  })
})
