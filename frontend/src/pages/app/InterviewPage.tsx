import { MessageSquareText } from 'lucide-react'
import { StateView } from '../../components/Ui'

export function InterviewPage() {
  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">Practice</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Interview preparation</h1></div>
      <StateView title="Question generation unavailable" description="Role, experience level, category, saved questions, and practice sessions will be connected after the interview AI service is implemented." icon={MessageSquareText} />
    </div>
  )
}
