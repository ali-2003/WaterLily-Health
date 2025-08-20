import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"

export const supabase = createClientComponentClient()

export interface Survey {
    id: string
    title : string
    description: string | null
    created_at: string
}

export interface Question {
    id : string
    survey_id: string
    title: string
    description: string | null
    type: 'text' | 'radio' | 'checkbox' | 'number'
    options: string[] | null
    required: boolean
    order_number: number
}

export interface UserResponse {
    id: string
    user_id: string
    survery_id: string
    questions_id: string
    response_value: string
    created_at: string
}