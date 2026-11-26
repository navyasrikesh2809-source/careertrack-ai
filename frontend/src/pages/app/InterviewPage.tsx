import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Bookmark, CheckCircle2, MessageSquareText } from 'lucide-react'
import { Button, ErrorState, LoadingState, StateView } from '../../components/Ui'
import { getApiErrorMessage } from '../../services/apiError'
import {
  createPracticeSession,
  fetchPracticeSessions,
  fetchSavedQuestions,
  generateQuestions,
  interviewCategories,
  saveQuestion,
  type InterviewQuestion,
  type InterviewCategory,
  type PracticeSession,
  type SavedQuestion,
} from '../../services/interviews'
import {
  interviewGenerationSchema,
  type InterviewGenerationValues,
} from '../../schemas/interview'

type Tab = 'practice' | 'saved' | 'history'

export function InterviewPage() {
  const [tab, setTab] = useState<Tab>('practice')
  const [savedQuestions, setSavedQuestions] = useState<SavedQuestion[]>([])
  const [sessions, setSessions] = useState<PracticeSession[]>([])
  const [generated, setGenerated] = useState<InterviewQuestion[]>([])
  const [provider, setProvider] = useState('')
  const [practice, setPractice] = useState<{
    role: string
    category: InterviewCategory
    experience_level: string
    started_at: string
  } | null>(null)
  const [score, setScore] = useState('')
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<InterviewGenerationValues>({
    resolver: zodResolver(interviewGenerationSchema),
    defaultValues: {
      target_role: '',
      experience_level: 'Mid-level',
      category: 'Python',
      count: 5,
    },
  })

  useEffect(() => {
    let active = true
    Promise.all([fetchSavedQuestions(), fetchPracticeSessions()])
      .then(([questions, practiceSessions]) => {
        if (!active) return
        setSavedQuestions(questions)
        setSessions(practiceSessions)
      })
      .catch((reason: unknown) => {
        if (active) setError(getApiErrorMessage(reason, 'Could not load interview practice history.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function submitGeneration(values: InterviewGenerationValues) {
    setError('')
    setNotice('')
    setGenerating(true)
    const startedAt = new Date().toISOString()
    try {
      const result = await generateQuestions(values)
      setGenerated(result.questions)
      setProvider(result.provider)
      setPractice({
        role: values.target_role,
        category: values.category,
        experience_level: values.experience_level,
        started_at: startedAt,
      })
      setExpanded(new Set())
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not generate interview questions.'))
    } finally {
      setGenerating(false)
    }
  }

  async function handleSave(question: InterviewQuestion) {
    const values = getValues()
    setError('')
    try {
      const saved = await saveQuestion({
        ...question,
        category: practice?.category ?? values.category,
        experience_level: practice?.experience_level ?? values.experience_level,
      })
      setSavedQuestions((current) => [saved, ...current])
      setNotice('Question saved to your private question list.')
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not save this question.'))
    }
  }

  async function finishPractice() {
    if (!practice) return
    setError('')
    try {
      const session = await createPracticeSession({
        ...practice,
        score: score === '' ? undefined : Number(score),
        is_completed: true,
      })
      setSessions((current) => [session, ...current])
      setPractice(null)
      setGenerated([])
      setScore('')
      setNotice('Practice session recorded.')
      setTab('history')
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not record this practice session.'))
    }
  }

  function toggleAnswer(index: number) {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  if (loading) return <LoadingState label="Loading interview practice..." />

  const tabs: { value: Tab; label: string }[] = [
    { value: 'practice', label: 'Practice' },
    { value: 'saved', label: `Saved (${savedQuestions.length})` },
    { value: 'history', label: `Sessions (${sessions.length})` },
  ]

  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">Practice</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Interview preparation</h1></div>
      {error && <div role="alert"><ErrorState title="Interview practice error" description={error} /></div>}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      <nav className="flex flex-wrap gap-2" aria-label="Interview sections">
        {tabs.map(({ value, label }) => <button key={value} type="button" onClick={() => setTab(value)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === value ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200'}`}>{label}</button>)}
      </nav>

      {tab === 'practice' && (
        <div className="space-y-5">
          <form className="card grid gap-4 p-5 sm:grid-cols-2" onSubmit={handleSubmit(submitGeneration)} noValidate>
            <label className="text-sm font-semibold text-slate-700" htmlFor="interview-role">Target role
              <input id="interview-role" className="field mt-2" placeholder="e.g. Data Engineer" {...register('target_role')} />
              {errors.target_role && <span className="mt-1 block text-xs text-red-700">{errors.target_role.message}</span>}
            </label>
            <label className="text-sm font-semibold text-slate-700" htmlFor="interview-level">Experience level
              <select id="interview-level" className="field mt-2" {...register('experience_level')}>
                {['Entry-level', 'Junior', 'Mid-level', 'Senior', 'Lead'].map((level) => <option key={level}>{level}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700" htmlFor="interview-category">Category
              <select id="interview-category" className="field mt-2" {...register('category')}>
                {interviewCategories.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700" htmlFor="interview-count">Number of questions
              <input id="interview-count" className="field mt-2" type="number" min={1} max={10} {...register('count', { valueAsNumber: true })} />
              {errors.count && <span className="mt-1 block text-xs text-red-700">{errors.count.message}</span>}
            </label>
            <div className="sm:col-span-2"><Button type="submit" disabled={generating}><MessageSquareText size={17} /> {generating ? 'Generating…' : 'Generate questions'}</Button></div>
          </form>

          {provider === 'development_mock' && generated.length > 0 && <p className="text-xs font-semibold text-amber-800">Development mock — generated locally, not by a live AI model.</p>}
          {generated.map((question, index) => {
            const alreadySaved = savedQuestions.some((saved) => saved.question === question.question)
            return (
              <article key={`${index}-${question.question}`} className="card p-5">
                <div className="flex items-start justify-between gap-4">
                  <h2 className="font-bold text-slate-900">{index + 1}. {question.question}</h2>
                  <Button variant="secondary" onClick={() => void handleSave(question)} disabled={alreadySaved}><Bookmark size={16} /> {alreadySaved ? 'Saved' : 'Save'}</Button>
                </div>
                <Button variant="secondary" className="mt-4" onClick={() => toggleAnswer(index)}>{expanded.has(index) ? 'Hide guidance' : 'Reveal suggested answer and explanation'}</Button>
                {expanded.has(index) && <div className="mt-4 space-y-3 rounded-lg bg-slate-50 p-4"><div><h3 className="text-sm font-bold text-slate-800">Suggested answer framework</h3><p className="mt-1 text-sm leading-6 text-slate-700">{question.suggested_answer}</p></div><div><h3 className="text-sm font-bold text-slate-800">Why this is asked</h3><p className="mt-1 text-sm leading-6 text-slate-700">{question.explanation}</p></div></div>}
              </article>
            )
          })}
          {practice && generated.length > 0 && (
            <section className="card flex flex-wrap items-end justify-between gap-4 p-5">
              <div><h2 className="font-bold text-slate-900">Complete practice session</h2><p className="mt-1 text-sm text-slate-600">Your role, category, completion status, and optional score will be saved privately.</p></div>
              <div className="flex flex-wrap items-end gap-3">
                <label className="text-sm font-semibold text-slate-700" htmlFor="practice-score">Score (optional, 0–100)
                  <input id="practice-score" className="field mt-2 w-32" type="number" min={0} max={100} value={score} onChange={(event) => setScore(event.target.value)} />
                </label>
                <Button onClick={() => void finishPractice()}><CheckCircle2 size={17} /> Mark complete</Button>
              </div>
            </section>
          )}
          {generated.length === 0 && <StateView title="Ready when you are" description="Choose a role, experience level, and topic to generate tailored practice questions." icon={MessageSquareText} />}
        </div>
      )}

      {tab === 'saved' && (savedQuestions.length ? (
        <div className="space-y-4">{savedQuestions.map((question) => <article key={question.id} className="card p-5"><p className="text-xs font-semibold text-indigo-700">{question.category} · {question.experience_level}</p><h2 className="mt-2 font-bold text-slate-900">{question.question}</h2><details className="mt-3"><summary className="cursor-pointer text-sm font-semibold text-indigo-700">Show answer and explanation</summary><p className="mt-3 text-sm leading-6 text-slate-700">{question.suggested_answer}</p><p className="mt-2 text-sm leading-6 text-slate-600">{question.explanation}</p></details></article>)}</div>
      ) : <StateView title="No saved questions" description="Save useful questions from the Practice tab to revisit them here." />)}

      {tab === 'history' && (sessions.length ? (
        <div className="grid gap-3">{sessions.map((session) => <article key={session.id} className="card flex flex-wrap items-center justify-between gap-3 p-5"><div><h2 className="font-semibold text-slate-900">{session.role}</h2><p className="mt-1 text-sm text-slate-600">{session.category} · {new Date(session.started_at).toLocaleString()}</p></div><div className="text-right text-sm"><p className="font-semibold text-emerald-700">{session.is_completed ? 'Completed' : 'In progress'}</p><p className="text-slate-600">{session.score === null ? 'No score' : `${session.score}/100`}</p></div></article>)}</div>
      ) : <StateView title="No practice sessions yet" description="Complete a generated practice session to start your history." />)}
    </div>
  )
}
