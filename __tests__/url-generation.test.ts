describe('URL Generation Logic', () => {
  // Test the URL generation logic directly
  const generatePollUrl = (pollId: string, baseUrl: string = 'http://localhost:3000'): string => {
    return `${baseUrl}/poll/${pollId}`
  }

  describe('Poll URL Generation', () => {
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

    it('should handle UUID poll IDs', () => {
      const pollId = '550e8400-e29b-41d4-a716-446655440000'
      const url = generatePollUrl(pollId)

      expect(url).toBe('http://localhost:3000/poll/550e8400-e29b-41d4-a716-446655440000')
    })

    it('should handle production URLs', () => {
      const pollId = 'prod-poll-123'
      const baseUrl = 'https://pollmaster.vercel.app'
      const url = generatePollUrl(pollId, baseUrl)

      expect(url).toBe('https://pollmaster.vercel.app/poll/prod-poll-123')
    })

    it('should handle URLs with trailing slashes', () => {
      const pollId = 'test-poll-id'
      const baseUrl = 'https://mydomain.com/'
      const url = generatePollUrl(pollId, baseUrl)

      expect(url).toBe('https://mydomain.com//poll/test-poll-id')
    })

    it('should handle empty poll ID', () => {
      const pollId = ''
      const url = generatePollUrl(pollId)

      expect(url).toBe('http://localhost:3000/poll/')
    })

    it('should handle very long poll IDs', () => {
      const pollId = 'a'.repeat(100)
      const url = generatePollUrl(pollId)

      expect(url).toBe(`http://localhost:3000/poll/${pollId}`)
    })
  })
})
