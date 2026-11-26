import { Settings } from 'lucide-react'
import { StateView } from '../../components/Ui'

export function SettingsPage() {
  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">Preferences</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Account settings</h1></div>
      <StateView title="Settings unavailable" description="Theme, password, notification, and account controls will be implemented with the account APIs." icon={Settings} />
    </div>
  )
}
