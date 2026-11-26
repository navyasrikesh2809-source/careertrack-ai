import { Bell } from 'lucide-react'
import { StateView } from '../../components/Ui'

export function NotificationsPage() {
  return (
    <div className="space-y-6">
      <div><p className="text-sm font-semibold text-indigo-600">Updates</p><h1 className="mt-1 text-2xl font-bold text-slate-950">Notifications</h1></div>
      <StateView title="No notifications" description="Notifications will be loaded from the authenticated user's database records." icon={Bell} />
    </div>
  )
}
