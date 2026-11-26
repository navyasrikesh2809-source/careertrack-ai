import { UserRound } from 'lucide-react'
import { StateView } from '../../components/Ui'

export function ProfilePage() {
  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">Account</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Profile</h1></div>
      <StateView title="Profile unavailable" description="Profile retrieval and editing require the authentication and profile APIs." icon={UserRound} />
    </div>
  )
}
