'use client'

import { useState, useEffect } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function ResultsPage() {
  const [responses, setResponses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  
  const router = useRouter()
  const supabase = createClientComponentClient()

  useEffect(() => {
    const loadResults = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth')
        return
      }
      setUser(user)

      const { data } = await supabase
        .from('user_responses')
        .select(`
          response_value,
          questions(title, type)
        `)
        .eq('user_id', user.id)

      setResponses(data || [])
      setLoading(false)
    }
    loadResults()
  }, [])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading results...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b p-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold">Survey Results</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm">{user?.email}</span>
            <button
              onClick={handleSignOut}
              className="px-3 py-1 bg-gray-200 rounded text-sm"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6">
        {responses.length === 0 ? (
          <div className="text-center py-12">
            <div className="bg-white rounded-lg p-8">
              <h2 className="text-xl mb-4">No Results Yet</h2>
              <p className="text-gray-600 mb-6">You haven't completed any surveys.</p>
              <Link
                href="/survey"
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Take Survey
              </Link>
            </div>
          </div>
        ) : (
          <div>
            {/* Success message */}
            <div className="bg-green-50 border border-green-200 rounded p-4 mb-6">
              <h2 className="text-green-900 font-semibold"> Survey Complete!</h2>
              <p className="text-green-700">Your responses have been saved.</p>
            </div>

            {/* Results */}
            <div className='bg-white rounded-lg shadow p-6'>
              <h3 className='text-lg font-semibold mb-4'> Your Responses</h3>
              <div className='space-y-4'>
                {responses.map((response, index) => (
                  <div key={index} className=' border-l-4 border-blue-500 pl-4'>
                    <h4 className='font-medium'> {index + 1}. {response.questions?.title} </h4>
                    <p className='text-gray-700 bg-gray-50 p-2 rounded mt-1'>
                      {response.response_value}
                    </p>
                  </div>
                ))}

              </div>
            </div>

            <div className='text-center mt-8'>
              <Link
              href="/survey"
              className='px-6 py-3 bg-blue-600 text-white rounded hover:bg-blue-700'
              >
                Take Another Survey
              </Link>

            </div>
          </div>
        )}
      </div>
    </div>
  )
}