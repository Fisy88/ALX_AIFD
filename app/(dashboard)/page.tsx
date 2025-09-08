'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/lib/contexts/auth-context'
import { createClient } from '@/lib/supabase/client'
import { PollWithOptions } from '@/lib/types/database'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { BarChart3, Users, Eye, Share2, Trash2, Edit } from 'lucide-react'
import Link from 'next/link'

export default function DashboardPage() {
  const { user } = useAuth()
  const [polls, setPolls] = useState<PollWithOptions[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    if (user) {
      fetchPolls()
    }
  }, [user])

  const fetchPolls = async () => {
    try {
      const { data: pollsData, error: pollsError } = await supabase
        .from('polls')
        .select(`
          *,
          options:poll_options(*),
          vote_counts:votes(option_id, count)
        `)
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })

      if (pollsError) {
        console.error('Error fetching polls:', pollsError)
        return
      }

      // Process vote counts
      const processedPolls = pollsData?.map(poll => ({
        ...poll,
        vote_counts: poll.vote_counts?.reduce((acc: any, vote: any) => {
          acc[vote.option_id] = (acc[vote.option_id] || 0) + 1
          return acc
        }, {}) || {}
      })) || []

      setPolls(processedPolls)
    } catch (error) {
      console.error('Error fetching polls:', error)
    } finally {
      setLoading(false)
    }
  }

  const deletePoll = async (pollId: string) => {
    if (!confirm('Are you sure you want to delete this poll?')) return

    try {
      const { error } = await supabase
        .from('polls')
        .delete()
        .eq('id', pollId)

      if (error) {
        console.error('Error deleting poll:', error)
        return
      }

      fetchPolls()
    } catch (error) {
      console.error('Error deleting poll:', error)
    }
  }

  const getTotalVotes = (poll: PollWithOptions) => {
    return Object.values(poll.vote_counts).reduce((sum: number, count: any) => sum + count, 0)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Polls</h1>
          <p className="text-gray-600">Manage and view your polls</p>
        </div>
        <Link href="/dashboard/create">
          <Button>
            <BarChart3 className="h-4 w-4 mr-2" />
            Create New Poll
          </Button>
        </Link>
      </div>

      {polls.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BarChart3 className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No polls yet</h3>
            <p className="text-gray-500 mb-4">Create your first poll to get started</p>
            <Link href="/dashboard/create">
              <Button>Create Poll</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {polls.map((poll) => (
            <Card key={poll.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <CardTitle className="text-lg line-clamp-2">{poll.question}</CardTitle>
                    <CardDescription className="mt-2">
                      Created {new Date(poll.created_at).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <Badge variant={poll.is_active ? "default" : "secondary"}>
                    {poll.is_active ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <Users className="h-4 w-4 mr-2" />
                    {getTotalVotes(poll)} votes
                  </div>
                  
                  <div className="space-y-2">
                    {poll.options.slice(0, 3).map((option) => (
                      <div key={option.id} className="text-sm">
                        <div className="flex justify-between">
                          <span className="truncate">{option.text}</span>
                          <span className="text-gray-500 ml-2">
                            {poll.vote_counts[option.id] || 0}
                          </span>
                        </div>
                      </div>
                    ))}
                    {poll.options.length > 3 && (
                      <div className="text-sm text-gray-500">
                        +{poll.options.length - 3} more options
                      </div>
                    )}
                  </div>

                  <div className="flex space-x-2 pt-2">
                    <Link href={`/poll/${poll.id}`} className="flex-1">
                      <Button variant="outline" size="sm" className="w-full">
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                    </Link>
                    <Link href={`/dashboard/edit/${poll.id}`}>
                      <Button variant="outline" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deletePoll(poll.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}


