import { AlertCircle, Inbox, LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function Button({ children, variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'danger'
}) {
  const styles = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
    secondary: 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50',
    danger: 'bg-red-600 text-white hover:bg-red-700',
  }
  return <button {...props} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}>{children}</button>
}

export function StateView({ title, description, icon: Icon = Inbox }: { title: string; description: string; icon?: LucideIcon }) {
  return (
    <div className="card flex min-h-64 flex-col items-center justify-center px-6 py-10 text-center">
      <div className="mb-4 rounded-full bg-slate-100 p-3 text-slate-500"><Icon size={24} /></div>
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">{description}</p>
    </div>
  )
}

export function LoadingState({ label = 'Loading...' }: { label?: string }) {
  return <div className="flex min-h-48 items-center justify-center gap-3 text-sm font-medium text-slate-500" role="status"><LoaderCircle className="animate-spin" size={20} /> {label}</div>
}

export function ErrorState({ title = 'Unable to load data', description }: { title?: string; description: string }) {
  return <StateView title={title} description={description} icon={AlertCircle} />
}
