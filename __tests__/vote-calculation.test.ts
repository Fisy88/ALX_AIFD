describe('Vote Calculation Logic', () => {
  // Test the vote calculation logic directly
  const calculateVoteStats = (poll: any) => {
    const totalVotes = Object.values(poll.vote_counts).reduce((sum: number, count: any) => sum + count, 0)
    
    const optionsWithStats = poll.options.map((option: any) => {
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

  describe('Vote Statistics Calculation', () => {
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

    it('should handle poll with missing vote counts for some options', () => {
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

    it('should handle equal vote distribution', () => {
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
        vote_counts: {
          'option-1': 2,
          'option-2': 2
        }
      }

      const stats = calculateVoteStats(mockPoll)

      expect(stats.totalVotes).toBe(4)
      expect(stats.optionsWithStats[0].voteCount).toBe(2)
      expect(stats.optionsWithStats[0].percentage).toBe(50)
      expect(stats.optionsWithStats[1].voteCount).toBe(2)
      expect(stats.optionsWithStats[1].percentage).toBe(50)
    })

    it('should round percentages correctly', () => {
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
        vote_counts: {
          'option-1': 1,
          'option-2': 2
        }
      }

      const stats = calculateVoteStats(mockPoll)

      expect(stats.totalVotes).toBe(3)
      expect(stats.optionsWithStats[0].percentage).toBe(33.33) // 1/3 = 33.333... rounded to 33.33
      expect(stats.optionsWithStats[1].percentage).toBe(66.67) // 2/3 = 66.666... rounded to 66.67
    })
  })
})
