import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createClient } from '@/lib/supabase/client'
import CreatePollPage from '@/app/dashboard/create/page'

// Mock the Supabase client
jest.mock('@/lib/supabase/client')

// Mock Next.js router
const mockPush = jest.fn()
const mockBack = jest.fn()
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    back: mockBack,
  }),
}))

// Mock auth context
jest.mock('@/lib/contexts/auth-context', () => ({
  useAuth: () => ({
    user: { id: 'test-user-id', email: 'test@example.com' },
    loading: false,
  }),
}))

describe('Poll Creation Integration Tests', () => {
  const mockSupabase = {
    from: jest.fn(() => ({
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: jest.fn(() => Promise.resolve({ 
            data: { id: 'test-poll-id' }, 
            error: null 
          })),
        })),
      })),
    })),
  }

  beforeEach(() => {
    jest.clearAllMocks()
    ;(createClient as jest.Mock).mockReturnValue(mockSupabase)
  })

  describe('Happy Path Integration', () => {
    it('should successfully create a poll with valid data', async () => {
      const user = userEvent.setup()
      
      render(<CreatePollPage />)

      // Fill in the poll question
      const questionInput = screen.getByPlaceholderText('What would you like to ask?')
      await user.type(questionInput, 'What is your favorite programming language?')

      // Fill in the first two options (they're pre-filled)
      const optionInputs = screen.getAllByPlaceholderText(/Option \d+/)
      await user.clear(optionInputs[0])
      await user.type(optionInputs[0], 'JavaScript')
      await user.clear(optionInputs[1])
      await user.type(optionInputs[1], 'Python')

      // Add a third option
      const addOptionButton = screen.getByText('Add Option')
      await user.click(addOptionButton)
      
      const newOptionInput = screen.getByPlaceholderText('Option 3')
      await user.type(newOptionInput, 'TypeScript')

      // Submit the form
      const submitButton = screen.getByText('Create Poll')
      await user.click(submitButton)

      // Wait for the form submission to complete
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/dashboard')
      })

      // Verify database calls
      expect(mockSupabase.from).toHaveBeenCalledWith('polls')
      expect(mockSupabase.from).toHaveBeenCalledWith('poll_options')
    })

    it('should handle poll creation with maximum options', async () => {
      const user = userEvent.setup()
      
      render(<CreatePollPage />)

      // Fill in the poll question
      const questionInput = screen.getByPlaceholderText('What would you like to ask?')
      await user.type(questionInput, 'Choose your favorite number from 1 to 10')

      // Fill in the first two options
      const optionInputs = screen.getAllByPlaceholderText(/Option \d+/)
      await user.clear(optionInputs[0])
      await user.type(optionInputs[0], '1')
      await user.clear(optionInputs[1])
      await user.type(optionInputs[1], '2')

      // Add 8 more options to reach the maximum of 10
      for (let i = 3; i <= 10; i++) {
        const addOptionButton = screen.getByText('Add Option')
        await user.click(addOptionButton)
        
        const newOptionInput = screen.getByPlaceholderText(`Option ${i}`)
        await user.type(newOptionInput, i.toString())
      }

      // Verify that the "Add Option" button is no longer visible
      expect(screen.queryByText('Add Option')).not.toBeInTheDocument()

      // Submit the form
      const submitButton = screen.getByText('Create Poll')
      await user.click(submitButton)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/dashboard')
      })
    })
  })

  describe('Error Handling Integration', () => {
    it('should display validation errors for invalid data', async () => {
      const user = userEvent.setup()
      
      render(<CreatePollPage />)

      // Try to submit without filling anything
      const submitButton = screen.getByText('Create Poll')
      await user.click(submitButton)

      // Should show validation error
      await waitFor(() => {
        expect(screen.getByText('Please enter a question')).toBeInTheDocument()
      })
    })

    it('should display error for insufficient options', async () => {
      const user = userEvent.setup()
      
      render(<CreatePollPage />)

      // Fill in question
      const questionInput = screen.getByPlaceholderText('What would you like to ask?')
      await user.type(questionInput, 'What is your choice?')

      // Clear one of the pre-filled options to leave only one
      const optionInputs = screen.getAllByPlaceholderText(/Option \d+/)
      await user.clear(optionInputs[1])

      // Submit the form
      const submitButton = screen.getByText('Create Poll')
      await user.click(submitButton)

      // Should show validation error
      await waitFor(() => {
        expect(screen.getByText('Please enter at least 2 options')).toBeInTheDocument()
      })
    })

    it('should handle database errors gracefully', async () => {
      const user = userEvent.setup()
      
      // Mock database error
      mockSupabase.from().insert().select().single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Database connection failed' }
      })

      render(<CreatePollPage />)

      // Fill in valid data
      const questionInput = screen.getByPlaceholderText('What would you like to ask?')
      await user.type(questionInput, 'What is your favorite color?')

      const optionInputs = screen.getAllByPlaceholderText(/Option \d+/)
      await user.clear(optionInputs[0])
      await user.type(optionInputs[0], 'Red')
      await user.clear(optionInputs[1])
      await user.type(optionInputs[1], 'Blue')

      // Submit the form
      const submitButton = screen.getByText('Create Poll')
      await user.click(submitButton)

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText('Failed to create poll')).toBeInTheDocument()
      })
    })

    it('should handle options creation errors', async () => {
      const user = userEvent.setup()
      
      // Mock successful poll creation but failed options creation
      mockSupabase.from().insert().mockResolvedValueOnce({
        data: { id: 'test-poll-id' },
        error: null
      }).mockResolvedValueOnce({
        data: null,
        error: { message: 'Options creation failed' }
      })

      render(<CreatePollPage />)

      // Fill in valid data
      const questionInput = screen.getByPlaceholderText('What would you like to ask?')
      await user.type(questionInput, 'What is your favorite color?')

      const optionInputs = screen.getAllByPlaceholderText(/Option \d+/)
      await user.clear(optionInputs[0])
      await user.type(optionInputs[0], 'Red')
      await user.clear(optionInputs[1])
      await user.type(optionInputs[1], 'Blue')

      // Submit the form
      const submitButton = screen.getByText('Create Poll')
      await user.click(submitButton)

      // Should show error message
      await waitFor(() => {
        expect(screen.getByText('Failed to create poll options')).toBeInTheDocument()
      })
    })
  })

  describe('User Interface Integration', () => {
    it('should allow adding and removing options dynamically', async () => {
      const user = userEvent.setup()
      
      render(<CreatePollPage />)

      // Initially should have 2 options
      expect(screen.getAllByPlaceholderText(/Option \d+/)).toHaveLength(2)

      // Add a third option
      const addOptionButton = screen.getByText('Add Option')
      await user.click(addOptionButton)
      expect(screen.getAllByPlaceholderText(/Option \d+/)).toHaveLength(3)

      // Add a fourth option
      await user.click(addOptionButton)
      expect(screen.getAllByPlaceholderText(/Option \d+/)).toHaveLength(4)

      // Remove the fourth option (should not be able to remove if only 2 left)
      const removeButtons = screen.getAllByRole('button', { name: '' }) // X buttons
      await user.click(removeButtons[removeButtons.length - 1]) // Click last X button
      expect(screen.getAllByPlaceholderText(/Option \d+/)).toHaveLength(3)

      // Remove another option
      await user.click(removeButtons[removeButtons.length - 2]) // Click second to last X button
      expect(screen.getAllByPlaceholderText(/Option \d+/)).toHaveLength(2)

      // Should not be able to remove the last two options
      const remainingRemoveButtons = screen.getAllByRole('button', { name: '' })
      expect(remainingRemoveButtons).toHaveLength(0) // No X buttons should be visible
    })

    it('should show loading state during form submission', async () => {
      const user = userEvent.setup()
      
      // Mock slow database response
      mockSupabase.from().insert().select().single.mockImplementation(() => 
        new Promise(resolve => setTimeout(() => resolve({ data: { id: 'test-poll-id' }, error: null }), 100))
      )

      render(<CreatePollPage />)

      // Fill in valid data
      const questionInput = screen.getByPlaceholderText('What would you like to ask?')
      await user.type(questionInput, 'What is your favorite color?')

      const optionInputs = screen.getAllByPlaceholderText(/Option \d+/)
      await user.clear(optionInputs[0])
      await user.type(optionInputs[0], 'Red')
      await user.clear(optionInputs[1])
      await user.type(optionInputs[1], 'Blue')

      // Submit the form
      const submitButton = screen.getByText('Create Poll')
      await user.click(submitButton)

      // Should show loading state
      expect(screen.getByText('Creating...')).toBeInTheDocument()
      expect(submitButton).toBeDisabled()

      // Wait for completion
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/dashboard')
      })
    })

    it('should allow canceling the form', async () => {
      const user = userEvent.setup()
      
      render(<CreatePollPage />)

      // Fill in some data
      const questionInput = screen.getByPlaceholderText('What would you like to ask?')
      await user.type(questionInput, 'What is your favorite color?')

      // Click cancel
      const cancelButton = screen.getByText('Cancel')
      await user.click(cancelButton)

      // Should call router.back()
      expect(mockBack).toHaveBeenCalled()
    })
  })
})
