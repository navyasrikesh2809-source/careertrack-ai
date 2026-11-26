import { useEffect, useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { Button, ErrorState, LoadingState, StateView } from '../../components/Ui'
import { getApiErrorMessage } from '../../services/apiError'
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NOTIFICATIONS_UPDATED_EVENT,
  type NotificationItem,
} from '../../services/dashboard'

export function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    let active = true
    fetchNotifications()
      .then((response) => {
        if (!active) return
        setNotifications(response.items)
        setUnreadCount(response.unread_count)
      })
      .catch((reason: unknown) => {
        if (active) setError(getApiErrorMessage(reason, 'Could not load notifications.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function markRead(item: NotificationItem) {
    if (item.is_read) return
    setError('')
    setUpdating(true)
    try {
      await markNotificationRead(item.id)
      setNotifications((current) => current.map((notification) => notification.id === item.id ? { ...notification, is_read: true } : notification))
      setUnreadCount((count) => Math.max(0, count - 1))
      setNotice('Notification marked as read.')
      window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT))
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not update this notification.'))
    } finally {
      setUpdating(false)
    }
  }

  async function markAllRead() {
    setError('')
    setUpdating(true)
    try {
      await markAllNotificationsRead()
      setNotifications((current) => current.map((notification) => ({ ...notification, is_read: true })))
      setUnreadCount(0)
      setNotice('All notifications marked as read.')
      window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT))
    } catch (reason) {
      setError(getApiErrorMessage(reason, 'Could not update notifications.'))
    } finally {
      setUpdating(false)
    }
  }

  if (loading) return <LoadingState label="Loading notifications..." />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold text-indigo-600">Updates</p><h1 className="mt-1 text-2xl font-bold text-slate-950 dark:text-slate-50">Notifications</h1><p className="mt-1 text-sm text-slate-500">{unreadCount} unread</p></div>
        {unreadCount > 0 && <Button variant="secondary" onClick={() => void markAllRead()} disabled={updating}><CheckCheck size={17} /> Mark all read</Button>}
      </div>
      {error && <div role="alert"><ErrorState title="Notifications unavailable" description={error} /></div>}
      {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {notifications.length === 0 ? <StateView title="No notifications" description="Application updates and interview reminders will appear here." icon={Bell} /> : (
        <ul className="space-y-3">
          {notifications.map((item) => (
            <li key={item.id} className={`card flex flex-wrap items-start justify-between gap-4 p-5 ${item.is_read ? 'opacity-75' : 'border-indigo-200'}`}>
              <div className="flex gap-3">
                <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${item.is_read ? 'bg-slate-300' : 'bg-indigo-600'}`} aria-label={item.is_read ? 'Read' : 'Unread'} />
                <div><h2 className="font-bold text-slate-900 dark:text-slate-100">{item.title}</h2><p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{item.message}</p><p className="mt-2 text-xs text-slate-500">{new Date(item.created_at).toLocaleString()}</p></div>
              </div>
              {!item.is_read && <Button variant="secondary" onClick={() => void markRead(item)} disabled={updating}>Mark read</Button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
