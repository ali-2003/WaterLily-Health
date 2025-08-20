'use client'

import { useState, useEffect } from 'react'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'

export default function SurveyForm() {
  const [questions, setQuestions] = useState<any[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [responses, setResponses] = useState<Record<string, any>>({})
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  
  const router = useRouter()
  const params = useParams()
  const supabase = createClientComponentClient()
  const surveyId = params.id as string

  const currentQuestion = questions[currentIndex]
  const progress = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0

  useEffect(() => {
    const loadData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) router.push('/auth')
      setUser(user)

      // Check if already completed
      const { data: existing } = await supabase
        .from('survey_submissions')
        .select('id')
        .eq('user_id', user.id)
        .eq('survey_id', surveyId)
        .single()

      if (existing) router.push('/results')

      // Load questions
      const { data } = await supabase
        .from('questions')
        .select('*')
        .eq('survey_id', surveyId)
        .order('order_number')
      
      const processedQuestions = (data || []).map(q => ({
        ...q,
        options: q.options ? (Array.isArray(q.options) ? q.options : JSON.parse(q.options)) : []
      }))
      
      setQuestions(processedQuestions)
      setLoading(false)
    }
    loadData()
  }, [])

  const canProceed = () => {
    if (!currentQuestion?.required) return true
    const response = responses[currentQuestion.id]
    return Array.isArray(response) ? response.length > 0 : response?.toString().trim()
  }

  const handleSubmit = async () => {
    try {
      const responseData = questions
        .filter(q => responses[q.id])
        .map(q => ({
          user_id: user.id,
          survey_id: surveyId,
          question_id: q.id,
          response_value: Array.isArray(responses[q.id]) 
            ? responses[q.id].join(',') 
            : responses[q.id].toString()
        }))

      if (responseData.length > 0) {
        await supabase.from('user_responses').insert(responseData)
      }

      await supabase.from('survey_submissions').insert({
        user_id: user.id,
        survey_id: surveyId
      })

      router.push('/results')
    } catch (error) {
      alert('Failed to submit survey')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full"></div>
      </div>
    )
  }

  if (!currentQuestion) {
    return <div className="text-center p-8">No questions found</div>
  }

  const renderInput = () => {
    const value = responses[currentQuestion.id] || (currentQuestion.type === 'checkbox' ? [] : '')
    
    if (currentQuestion.type === 'text') {
      return (
        <textarea
          value={value}
          onChange={(e) => setResponses(prev => ({ ...prev, [currentQuestion.id]: e.target.value }))}
          className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          placeholder="Enter your response..."
          rows={3}
        />
      )
    }

    if (currentQuestion.type === 'number') {
      return (
        <input
          type="number"
          value={value}
          onChange={(e) => setResponses(prev => ({ ...prev, [currentQuestion.id]: e.target.value }))}
          className="w-full p-4 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Enter a number..."
        />
      )
    }

    if (currentQuestion.type === 'radio') {
      return (
        <div className="space-y-3">
          {currentQuestion.options.map((option: string, i: number) => (
            <label key={i} className="flex items-center p-4 border border-gray-200 rounded-xl hover:bg-blue-50 cursor-pointer transition-colors">
              <input
                type="radio"
                name={currentQuestion.id}
                value={option}
                checked={value === option}
                onChange={(e) => setResponses(prev => ({ ...prev, [currentQuestion.id]: e.target.value }))}
                className="w-4 h-4 text-blue-600 mr-3"
              />
              <span className="text-gray-700">{option}</span>
            </label>
          ))}
        </div>
      )
    }

    if (currentQuestion.type === 'checkbox') {
      const selectedValues = Array.isArray(value) ? value : []
      
      return (
        <div className="space-y-3">
          {currentQuestion.options.map((option: string, i: number) => (
            <label key={i} className="flex items-center p-4 border border-gray-200 rounded-xl hover:bg-blue-50 cursor-pointer transition-colors">
              <input
                type="checkbox"
                value={option}
                checked={selectedValues.includes(option)}
                onChange={(e) => {
                  const newValues = e.target.checked
                    ? [...selectedValues, option]
                    : selectedValues.filter((v: string) => v !== option)
                  setResponses(prev => ({ ...prev, [currentQuestion.id]: newValues }))
                }}
                className="w-4 h-4 text-blue-600 mr-3 rounded"
              />
              <span className="text-gray-700">{option}</span>
            </label>
          ))}
        </div>
      )
    }

    return <div className="text-red-500">Unsupported question type</div>
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-green-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/survey" className="text-blue-600 hover:text-blue-800">← Back</Link>
          <span className="text-sm text-gray-500">{currentIndex + 1} of {questions.length}</span>
        </div>
      </div>

      {/* Progress */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200">
        <div className="max-w-2xl mx-auto px-4 py-3">
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div 
              className="bg-gradient-to-r from-blue-600 to-green-600 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      {/* Question */}
      <div className="max-w-2xl mx-auto p-6">
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg p-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {currentQuestion.title}
              {currentQuestion.required && <span className="text-red-500 ml-1">*</span>}
            </h2>
            
            {currentQuestion.description && (
              <p className="text-gray-600 mb-6">{currentQuestion.description}</p>
            )}
            
            {renderInput()}
            
            {currentQuestion.required && !canProceed() && (
              <p className="mt-3 text-sm text-red-600">This field is required</p>
            )}
          </div>

          {/* Navigation */}
          <div className="flex justify-between">
            <button
              onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
              disabled={currentIndex === 0}
              className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl disabled:opacity-50 hover:bg-gray-200 transition-colors"
            >
              Previous
            </button>

            {currentIndex === questions.length - 1 ? (
              <button
                onClick={handleSubmit}
                disabled={!canProceed()}
                className="px-8 py-3 bg-gradient-to-r from-blue-600 to-green-600 text-white rounded-xl disabled:opacity-50 hover:shadow-lg transition-all"
              >
                Submit
              </button>
            ) : (
              <button
                onClick={() => canProceed() && setCurrentIndex(prev => prev + 1)}
                disabled={!canProceed()}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-green-600 text-white rounded-xl disabled:opacity-50 hover:shadow-lg transition-all"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}