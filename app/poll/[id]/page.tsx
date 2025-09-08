'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { PollWithOptions } from '@/lib/types/database'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Share2, QrCode, BarChart3, CheckCircle } from 'lucide-react'
import QRCode from 'qrcode'

export default function PollPage() {
  const params = useParams()
  const router = useRouter()
  const supabase = createClient()
  
  const [poll, setPoll] = useState<PollWithOptions | null>(null)
  const [loading, setLoading] = useState(true)
  const [voting, setVoting] = useState(false)
  const [voted, setVoted] = useState(false)
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [qrCodeUrl, setQrCodeUrl] = useState('')

  const pollId = params.id as string

  useEffect(() => {
    if (pollId) {
      fetchPoll()
      checkIfVoted()
    }
  }, [pollId])

  const fetchPoll = async () => {
    try {
      const { data: pollData, error: pollError } = await supabase
        .from('polls')
        .select(`
          *,
          options:poll_options(*)
        `)
        .eq('id', pollId)
        .eq('is_active', true)
        .single()

      if (pollError || !pollData) {
        setError('Poll not found or inactive')
        return
      }

      // Fetch vote counts separately
      const { data: votesData, error: votesError } = await supabase
        .from('votes')
        .select('option_id')
        .eq('poll_id', pollId)

      if (votesError) {
        console.error('Error fetching votes:', votesError)
      }

      const vote_counts = votesData?.reduce((acc: any, vote: any) => {
        acc[vote.option_id] = (acc[vote.option_id] || 0) + 1
        return acc
      }, {}) || {}

      const processedPoll = {
        ...pollData,
        vote_counts
      }

      setPoll(processedPoll)
      generateQRCode()
    } catch (error) {
      console.error('Error fetching poll:', error)
      setError('Failed to load poll')
    } finally {
      setLoading(false)
    }
  }

  const checkIfVoted = async () => {
    try {
      // Check by IP address for anonymous users
      const { data: voteData } = await supabase
        .from('votes')
        .select('id')
        .eq('poll_id', pollId)
        .not('ip_address', 'is', null)
        .limit(1)

      if (voteData && voteData.length > 0) {
        setVoted(true)
      }
    } catch (error) {
      console.error('Error checking vote status:', error)
    }
  }

  const generateQRCode = async () => {
    try {
      const pollUrl = `${window.location.origin}/poll/${pollId}`
      const qrCodeDataURL = await QRCode.toDataURL(pollUrl, {
        width: 200,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      })
      setQrCodeUrl(qrCodeDataURL)
    } catch (error) {
      console.error('Error generating QR code:', error)
    }
  }

  const handleVote = async () => {
    if (!selectedOption || !poll) return

    setVoting(true)
    setError('')

    try {
      const response = await fetch(`/api/polls/${pollId}/vote`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          optionId: selectedOption
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Failed to submit vote')
        return
      }

      setVoted(true)
      fetchPoll() // Refresh poll data
    } catch (error) {
      setError('An unexpected error occurred')
      console.error('Vote error:', error)
    } finally {
      setVoting(false)
    }
  }

  const getTotalVotes = () => {
    if (!poll) return 0
    return Object.values(poll.vote_counts).reduce((sum: number, count: any) => sum + count, 0)
  }

  const getVotePercentage = (optionId: string) => {
    const totalVotes = getTotalVotes()
    if (totalVotes === 0) return 0
    return ((poll?.vote_counts[optionId] || 0) / totalVotes) * 100
  }

  const copyPollLink = () => {
    const pollUrl = `${window.location.origin}/poll/${pollId}`
    navigator.clipboard.writeText(pollUrl)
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
            <Button onClick={() => router.push('/')} className="mt-4">
              Go Home
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">{poll.question}</CardTitle>
          <CardDescription>
            {voted ? 'Thank you for voting!' : 'Select your answer below'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!voted ? (
            <div className="space-y-4">
              {poll.options.map((option) => (
                <Button
                  key={option.id}
                  variant={selectedOption === option.id ? "default" : "outline"}
                  className="w-full justify-start h-auto p-4"
                  onClick={() => setSelectedOption(option.id)}
                >
                  <div className="text-left">
                    <div className="font-medium">{option.text}</div>
                  </div>
                </Button>
              ))}
              
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                onClick={handleVote}
                disabled={!selectedOption || voting}
                className="w-full"
              >
                {voting ? 'Submitting...' : 'Submit Vote'}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {poll.options.map((option) => {
                const voteCount = poll.vote_counts[option.id] || 0
                const percentage = getVotePercentage(option.id)
                
                return (
                  <div key={option.id} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{option.text}</span>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-500">{voteCount} votes</span>
                        <Badge variant="secondary">{percentage.toFixed(1)}%</Badge>
                      </div>
                    </div>
                    <Progress value={percentage} className="h-2" />
                  </div>
                )
              })}
              
              <div className="pt-4 border-t">
                <div className="flex items-center justify-between text-sm text-gray-500">
                  <span>Total votes: {getTotalVotes()}</span>
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span>You voted</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Share2 className="h-5 w-5 mr-2" />
            Share This Poll
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2">
            <Input
              value={`${window.location.origin}/poll/${pollId}`}
              readOnly
              className="flex-1"
            />
            <Button onClick={copyPollLink} variant="outline">
              Copy Link
            </Button>
          </div>
          
          {qrCodeUrl && (
            <div className="flex flex-col items-center space-y-2">
              <div className="text-sm text-gray-500">QR Code</div>
              <img src={qrCodeUrl} alt="QR Code" className="border rounded" />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}


