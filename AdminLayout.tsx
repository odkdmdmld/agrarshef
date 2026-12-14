import { useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useAuth, useLang, useTheme } from './ctx'
import logo from './logo.png'

const items: [string, string, boolean][] = [
  ['/admin', 'overview', true], ['/admin/records/new', 'add_record', false], ['/admin/records', 'manage_records', true], ['/admin/qr', 'qr_mgmt', false],
  ['/admin/pages', 'manage_pages', false], ['/admin/stats', 'stats', false], ['/admin/backup', 'backup', false], ['/admin/settings', 'settings', false],
  ['/admin/account', 'account', false], ['/admin/logs', 'logs', false]
]
export default function AdminLayout() {
  const { t, lang, setLang } = useLang()
  const { dark, toggle } = useTheme()
  const { isAdmin, loading, signOut } = useAuth()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  if (loading) return <p className="p-8">{t('loading')}</p>
  if (!isAdmin) return <Navigate to="/admin/login" replace />
  const cls = ({ isActive }: { isActive: boolean }) => `block rounded px-3 py-2 text-sm font-semibold ${isActive ? 'bg-emerald text-white' : 'text-slate-200 hover:bg-white/10'}`
  return (
    <div className="min-h-screen md:flex">
      <aside className={`${open ? 'block' : 'hidden'} bg-navy p-4 md:block md:w-60 md:shrink-0`}>
        <div className="mb-4 flex items-center gap-2 text-gold-300"><img src={logo} alt="" className="h-10 w-10 rounded-full" /><span className="font-display font-bold">{t('admin_panel')}</span></div>
        <nav className="space-y-1" onClick={() => setOpen(false)}>
          {items.map(([to, k, end]) => <NavLink key={to} to={to} end={end || to === '/admin/records/new'} className={cls}>{t(k)}</NavLink>)}
        </nav>
      </aside>
      <div className="flex-1">
        <div className="flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-2 dark:border-white/10 dark:bg-navy">
          <button className="btn-ghost !px-3 !py-1 md:hidden" onClick={() => setOpen(!open)}>☰</button>
          <Link to="/" className="text-sm font-semibold text-emerald">{t('open_site')}</Link>
          <div className="ms-auto flex gap-2">
            <button className="btn-ghost !px-3 !py-1" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'EN' : 'عربي'}</button>
            <button className="btn-ghost !px-3 !py-1" onClick={toggle}>{dark ? '☀' : '☾'}</button>
            <button className="btn-navy !py-1" onClick={async () => { await signOut(); nav('/admin/login') }}>{t('sign_out')}</button>
          </div>
        </div>
        <main className="p-4 sm:p-6"><Outlet /></main>
      </div>
    </div>
  )
}
