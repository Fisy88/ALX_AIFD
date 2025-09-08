import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createClient } from '@/lib/supabase/client'
import PollPage from '@/app/poll/[id]/page'

// Mock the Supabase client
jest.mock('@/lib/supabase/client')

// Mock Next.js router
const mockPush = jest.fn()
jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'test-poll-id' }),
  useRouter: () => ({
    push: mockPush,
  }),
}))

// Mock QRCode
jest.mock('qrcode', () => ({
  toDataURL: jest.fn(() => Promise.resolve('data:image/png;base64,mock-qr-code')),
}))

describe('Poll Voting Integration Tests', () => {
  const mockSupabase = {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(() => Promise.resolve({ 
            data: {
              id: 'test-poll-id',
              question: 'What is your favorite programming language?',
              is_active: true,
              created_at: '2023-01-01T00:00:00Z',
              updated_at: '2023-01-01T00:00:00Z',
              user_id: 'test-user-id',
              options: [
                { id: 'option-1', poll_id: 'test-poll-id', text: 'JavaScript', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' },
                { id: 'option-2', poll_id: 'test-poll-id', text: 'Python', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' },
                { id: 'option-3', poll_id: 'test-poll-id', text: 'TypeScript', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' }
              ],
              vote_counts: []
            }, 
            error: null 
          })),
        })),
      })),
      insert: jest.fn(() => Promise.resolve({ data: null, error: null })),
    })),
  }

  beforeEach(() => {
    jest.clearAllMocks()
    ;(createClient as jest.Mock).mockReturnValue(mockSupabase)
  })

  describe('Happy Path Integration', () => {
    it('should successfully load and display a poll', async () => {
      render(<PollPage />)

      // Wait for poll to load
      await waitFor(() => {
        expect(screen.getByText('What is your favorite programming language?')).toBeInTheDocument()
      })

      // Should display all options
      expect(screen.getByText('JavaScript')).toBeInTheDocument()
      expect(screen.getByText('Python')).toBeInTheDocument()
      expect(screen.getByText('TypeScript')).toBeInTheDocument()

      // Should show submit button
      expect(screen.getByText('Submit Vote')).toBeInTheDocument()
    })

    it('should allow user to vote and see results', async () => {
      const user = userEvent.setup()
      
      render(<PollPage />)

      // Wait for poll to load
      await waitFor(() => {
        expect(screen.getByText('What is your favorite programming language?')).toBeInTheDocument()
      })

      // Select an option
      const javascriptOption = screen.getByText('JavaScript')
      await user.click(javascriptOption)

      // Submit vote
      const submitButton = screen.getByText('Submit Vote')
      await user.click(submitButton)

      // Wait for vote to be processed
      await waitFor(() => {
        expect(screen.getByText('Thank you for voting!')).toBeInTheDocument()
      })

      // Should show results
      expect(screen.getByText('Total votes: 0')).toBeInTheDocument()
      expect(screen.getByText('You voted')).toBeInTheDocument()
    })

    it('should display QR code for sharing', async () => {
      render(<PollPage />)

      // Wait for poll to load
      await waitFor(() => {
        expect(screen.getByText('What is your favorite programming language?')).toBeInTheDocument()
      })

      // Should show QR code section
      expect(screen.getByText('Share This Poll')).toBeInTheDocument()
      expect(screen.getByText('QR Code')).toBeInTheDocument()
    })

    it('should allow copying poll link', async () => {
      const user = userEvent.setup()
      
      // Mock clipboard API
      Object.assign(navigator, {
        clipboard: {
          writeText: jest.fn(() => Promise.resolve()),
        },
      })

      render(<PollPage />)

      // Wait for poll to load
      await waitFor(() => {
        expect(screen.getByText('What is your favorite programming language?')).toBeInTheDocument()
      })

      // Click copy link button
      const copyButton = screen.getByText('Copy Link')
      await user.click(copyButton)

      // Should copy the correct URL
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('http://localhost:3000/poll/test-poll-id')
    })
  })

  describe('Error Handling Integration', () => {
    it('should handle poll not found error', async () => {
      // Mock poll not found
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Poll not found' }
      })

      render(<PollPage />)

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText('Poll not found or inactive')).toBeInTheDocument()
      })

      // Should show go home button
      expect(screen.getByText('Go Home')).toBeInTheDocument()
    })

    it('should handle inactive poll', async () => {
      // Mock inactive poll
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: {
          id: 'test-poll-id',
          question: 'What is your favorite programming language?',
          is_active: false,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z',
          user_id: 'test-user-id',
          options: [],
          vote_counts: []
        },
        error: null
      })

      render(<PollPage />)

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText('Poll not found or inactive')).toBeInTheDocument()
      })
    })

    it('should handle vote submission error', async () => {
      const user = userEvent.setup()
      
      // Mock vote submission error
      mockSupabase.from().insert.mockResolvedValueOnce({
        data: null,
        error: { message: 'Vote submission failed' }
      })

      render(<PollPage />)

      // Wait for poll to load
      await waitFor(() => {
        expect(screen.getByText('What is your favorite programming language?')).toBeInTheDocument()
      })

      // Select an option and submit
      const javascriptOption = screen.getByText('JavaScript')
      await user.click(javascriptOption)

      const submitButton = screen.getByText('Submit Vote')
      await user.click(submitButton)

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText('Failed to submit vote')).toBeInTheDocument()
      })
    })
  })

  describe('Vote Results Integration', () => {
    it('should display vote results with percentages', async () => {
      // Mock poll with existing votes
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: {
          id: 'test-poll-id',
          question: 'What is your favorite programming language?',
          is_active: true,
          created_at: '2023-01-01T00:00:00Z',
          updated_at: '2023-01-01T00:00:00Z',
          user_id: 'test-user-id',
          options: [
            { id: 'option-1', poll_id: 'test-poll-id', text: 'JavaScript', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' },
            { id: 'option-2', poll_id: 'test-poll-id', text: 'Python', created_at: '2023-01-01T00:00:00Z', updated_at: '2023-01-01T00:00:00Z' }
          ],
          vote_counts: []
        },
        error: null
      })

      // Mock votes data
      mockSupabase.from().select().eq.mockResolvedValueOnce({
        data: [
          { option_id: 'option-1' },
          { option_id: 'option-1' },
          { option_id: 'option-2' }
        ],
        error: null
      })

      render(<PollPage />)

      // Wait for poll to load
      await waitFor(() => {
        expect(screen.getByText('What is your favorite programming language?')).toBeInTheDocument()
      })

      // Should show vote counts and percentages
      await waitFor(() => {
        expect(screen.getByText('2 votes')).toBeInTheDocument()
        expect(screen.getByText('1 votes')).toBeInTheDocument()
        expect(screen.getByText('66.7%')).toBeInTheDocument()
        expect(screen.getByText('33.3%')).toBeInTheDocument()
      })
    })

    it('should prevent multiple votes from same user', async () => {
      const user = userEvent.setup()
      
      // Mock that user has already voted
      mockSupabase.from().select().eq().not().limit.mockResolvedValueOnce({
        data: [{ id: 'existing-vote' }],
        error: null
      })

      render(<PollPage />)

      // Wait for poll to load
      await waitFor(() => {
        expect(screen.getByText('Thank you for voting!')).toBeInTheDocument()
      })

      // Should show results instead of voting interface
      expect(screen.queryByText('Submit Vote')).not.toBeInTheDocument()
      expect(screen.getByText('You voted')).toBeInTheDocument()
    })
  })

  describe('User Interface Integration', () => {
    it('should show loading state while fetching poll', () => {
      // Mock slow response
      mockSupabase.from().select().eq().eq().single.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({ data: null, error: null }), 100))
      )

      render(<PollPage />)

      // Should show loading spinner
      expect(screen.getByRole('status', { hidden: true })).toBeInTheDocument()
    })

    it('should disable submit button until option is selected', async () => {
      const user = userEvent.setup()
      
      render(<PollPage />)

      // Wait for poll to load
      await waitFor(() => {
        expect(screen.getByText('What is your favorite programming language?')).toBeInTheDocument()
      })

      // Submit button should be disabled initially
      const submitButton = screen.getByText('Submit Vote')
      expect(submitButton).toBeDisabled()

      // Select an option
      const javascriptOption = screen.getByText('JavaScript')
      await user.click(javascriptOption)

      // Submit button should now be enabled
      expect(submitButton).toBeEnabled()
    })

    it('should show voting state during submission', async () => {
      const user = userEvent.setup()
      
      // Mock slow vote submission
      mockSupabase.from().insert.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({ data: null, error: null }), 100))
      )

      render(<PollPage />)

      // Wait for poll to load
      await waitFor(() => {
        expect(screen.getByText('What is your favorite programming language?')).toBeInTheDocument()
      })

      // Select an option and submit
      const javascriptOption = screen.getByText('JavaScript')
      await user.click(javascriptOption)

      const submitButton = screen.getByText('Submit Vote')
      await user.click(submitButton)

      // Should show loading state
      expect(screen.getByText('Submitting...')).toBeInTheDocument()
      expect(submitButton).toBeDisabled()
    })
  })
})
