import { api } from './api'

export const interviewCategories = [
  'Python',
  'React',
  'JavaScript',
  'SQL',
  'FastAPI',
  'Database management',
  'REST APIs',
  'Data structures',
  'HR interviews',
  'Behavioral interviews',
] as const

export type InterviewCategory = (typeof interviewCategories)[number]

export type InterviewQuestion = {
  question: string
  suggested_answer: string
  explanation: string
}

export type SavedQuestion = InterviewQuestion & {
  id: number
  category: InterviewCategory
  experience_level: string | null
  is_saved: boolean
  created_at: string
}

export type PracticeSession = {
  id: number
  role: string | null
  category: InterviewCategory | null
  score: number | null
  is_completed: boolean
  started_at: string
  completed_at: string | null
  created_at: string
}

export async function generateQuestions(input: {
  target_role: string
  experience_level: string
  category: InterviewCategory
  count: number
}) {
  const { data } = await api.post<{ questions: InterviewQuestion[]; provider: string }>(
    '/ai/generate-interview-questions',
    input,
  )
  return data
}

export async function saveQuestion(
  input: InterviewQuestion & { category: InterviewCategory; experience_level: string },
) {
  const { data } = await api.post<SavedQuestion>('/interviews/questions', input)
  return data
}

export async function fetchSavedQuestions() {
  const { data } = await api.get<{ items: SavedQuestion[] }>('/interviews/questions')
  return data.items
}

export async function createPracticeSession(input: {
  role: string
  category: InterviewCategory
  score?: number
  is_completed: boolean
  started_at?: string
}) {
  const { data } = await api.post<PracticeSession>('/interviews/sessions', input)
  return data
}

export async function fetchPracticeSessions() {
  const { data } = await api.get<{ items: PracticeSession[] }>('/interviews/sessions')
  return data.items
}
