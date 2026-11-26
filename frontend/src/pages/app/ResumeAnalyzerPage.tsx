import { BrainCircuit } from 'lucide-react'
import { StateView } from '../../components/Ui'

export function ResumeAnalyzerPage() {
  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">AI workspace</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Resume analyzer</h1></div>
      <StateView title="AI analysis unavailable" description="Resume and target-role selection will be enabled after PDF extraction and structured AI integration are implemented. Suggestions will not be presented as hiring guarantees." icon={BrainCircuit} />
    </div>
  )
}
