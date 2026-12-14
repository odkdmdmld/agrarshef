import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { configured, supabase } from './supabase'
import { useLang, useTheme } from './ctx'
import { useSettings } from './data'
import logo from './logo.png'

export default function Layout() {
  const { t, lang, setLang } = useLang()
  const { dark, toggle } = useTheme()
  const s = useSettings()
  const [pages, setPages] = useState<{ title: string; slug: string }[]>([])
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => { setOpen(false); window.scrollTo(0, 0) }, [loc.pathname])
  useEffect(() => {
    supabase.from('website_pages').select('title,slug').eq('is_published', true).order('sort_order').then(({ data }) => setPages(data || []))
  }, [])
  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded px-3 py-2 text-sm font-semibold ${isActive ? 'bg-emerald text-white' : 'text-navy hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10'}`
  const name = (lang === 'ar' ? s.site_name_ar : s.site_name_en) || t('archive_name')
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b-2 border-gold bg-white/95 backdrop-blur dark:bg-navy/95">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
          <Link to="/" className="flex items-center gap-3">
            <img src={logo} alt="" className="h-12 w-12 rounded-full" />
            <span className="hidden max-w-xs font-display text-base font-bold leading-tight text-navy dark:text-gold-300 sm:block">{name}</span>
          </Link>
          <nav className="ms-auto hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={link}>{t('home')}</NavLink>
            <NavLink to="/archive" className={link}>{t('archive')}</NavLink>
            {pages.map((p) => <NavLink key={p.slug} to={`/p/${p.slug}`} className={link}>{p.title}</NavLink>)}
          </nav>
          <div className="ms-auto flex items-center gap-2 md:ms-2">
            <button className="btn-ghost !px-3 !py-1" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label="Language">{lang === 'ar' ? 'EN' : 'عربي'}</button>
            <button className="btn-ghost !px-3 !py-1" onClick={toggle} aria-label="Theme">{dark ? '☀' : '☾'}</button>
            <button className="btn-ghost !px-3 !py-1 md:hidden" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
          </div>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-slate-200 px-4 py-2 md:hidden dark:border-white/10">
            <NavLink to="/" end className={link}>{t('home')}</NavLink>
            <NavLink to="/archive" className={link}>{t('archive')}</NavLink>
            {pages.map((p) => <NavLink key={p.slug} to={`/p/${p.slug}`} className={link}>{p.title}</NavLink>)}
          </nav>
        )}
      </header>
      {!configured && <div className="bg-red-600 p-2 text-center text-sm text-white">{t('not_configured')}</div>}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8"><Outlet /></main>
      <footer className="border-t-2 border-gold bg-navy py-6 text-center text-sm text-slate-300">
        <div className="font-display text-base text-gold-300">{t('college')} – {t('university')}</div>
        <div className="mt-1">© {new Date().getFullYear()} {t('rights')}</div>
      </footer>
    </div>
  )
}
