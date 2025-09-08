'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/lib/contexts/auth-context'
import { createClient } from '@/lib/supabase/client'
import { PollWithOptions } from '@/lib/types/database'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Plus, X, Save, BarChart3, LogOut } from 'lucide-react'
import Link from 'next/link'

export default function EditPollPage() {
  const { user } = useAuth()
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()
  
  const [poll, setPoll] = useState<PollWithOptions | null>(null)
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState<{ id: string; text: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const pollId = params.id as string

  useEffect(() => {
    if (pollId && user) {
      fetchPoll()
    }
  }, [pollId, user])

  const fetchPoll = async () => {
    try {
      const { data: pollData, error: pollError } = await supabase
        .from('polls')
        .select(`
          *,
          options:poll_options(*)
        `)
        .eq('id', pollId)
        .eq('user_id', user?.id)
        .single()

      if (pollError || !pollData) {
        setError('Poll not found or you do not have permission to edit it')
        return
      }

      setPoll(pollData)
      setQuestion(pollData.question)
      setOptions(pollData.options || [])
    } catch (error) {
      console.error('Error fetching poll:', error)
      setError('Failed to load poll')
    } finally {
      setLoading(false)
    }
  }

  const addOption = () => {
    if (options.length < 10) {
      setOptions([...options, { id: '', text: '' }])
    }
  }

  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index))
    }
  }

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options]
    newOptions[index].text = value
    setOptions(newOptions)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError('')

    if (!question.trim()) {
      setError('Please enter a question')
      setSaving(false)
      return
    }

    const validOptions = options.filter(option => option.text.trim())
    if (validOptions.length < 2) {
      setError('Please enter at least 2 options')
      setSaving(false)
      return
    }

    try {
      // Update poll question
      const { error: pollError } = await supabase
        .from('polls')
        .update({ question: question.trim() })
        .eq('id', pollId)

      if (pollError) {
        setError('Failed to update poll')
        console.error('Poll update error:', pollError)
        setSaving(false)
        return
      }

      // Delete existing options
      const { error: deleteError } = await supabase
        .from('poll_options')
        .delete()
        .eq('poll_id', pollId)

      if (deleteError) {
        setError('Failed to update poll options')
        console.error('Options delete error:', deleteError)
        setSaving(false)
        return
      }

      // Insert new options
      const { error: insertError } = await supabase
        .from('poll_options')
        .insert(
          validOptions.map(option => ({
            poll_id: pollId,
            text: option.text.trim(),
          }))
        )

      if (insertError) {
        setError('Failed to update poll options')
        console.error('Options insert error:', insertError)
        setSaving(false)
        return
      }

      router.push('/dashboard')
    } catch (error) {
      setError('An unexpected error occurred')
      console.error('Update poll error:', error)
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  if (error || !poll) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Alert variant="destructive">
              <AlertDescription>{error || 'Poll not found'}</AlertDescription>
            </Alert>
            <Button onClick={() => router.push('/dashboard')} className="mt-4">
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/dashboard" className="text-xl font-bold text-gray-900">
                PollMaster
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="sm">
                  <BarChart3 className="h-4 w-4 mr-2" />
                  My Polls
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={() => {
                supabase.auth.signOut()
                window.location.href = '/'
              }}>
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </nav>
      
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Edit Poll</CardTitle>
              <CardDescription>
                Update your poll question and options
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-6">
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="question">Poll Question</Label>
                  <Input
                    id="question"
                    placeholder="What would you like to ask?"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-4">
                  <Label>Answer Options</Label>
                  {options.map((option, index) => (
                    <div key={index} className="flex space-x-2">
                      <Input
                        placeholder={`Option ${index + 1}`}
                        value={option.text}
                        onChange={(e) => updateOption(index, e.target.value)}
                        required
                      />
                      {options.length > 2 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeOption(index)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  
                  {options.length < 10 && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={addOption}
                      className="w-full"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Option
                    </Button>
                  )}
                </div>

                <div className="flex space-x-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.back()}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving} className="flex-1">
                    <Save className="h-4 w-4 mr-2" />
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}

