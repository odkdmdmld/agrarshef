import { FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLang } from './ctx'
import { fetchStats, queryRecords, Stats, useSettings } from './data'
import { supabase } from './supabase'
import RecordCard from './RecordCard'
import { CATEGORIES, AcademicRecord } from './types'
import logo from './logo.png'

export default function Home() {
  const { t, lang } = useLang()
  const s = useSettings()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [stats, setStats] = useState<Stats | null>(null)
  const [latest, setLatest] = useState<AcademicRecord[]>([])
  const [recent, setRecent] = useState<AcademicRecord[]>([])
  const [err, setErr] = useState(false)
  useEffect(() => {
    fetchStats().then(setStats).catch(() => setErr(true))
    supabase.from('academic_records').select('*').order('created_at', { ascending: false }).limit(6).then(({ data, error }) => { if (error) setErr(true); else setLatest((data || []) as AcademicRecord[]) })
    queryRecords({ sort: 'new', page: 1, size: 6 }).then((r) => setRecent(r.rows)).catch(() => setErr(true))
  }, [])
  const submit = (e: FormEvent) => { e.preventDefault(); nav(`/archive?q=${encodeURIComponent(q)}`) }
  return (
    <div className="space-y-12">
      <section className="rounded-xl bg-navy px-6 py-12 text-center text-white shadow-lg">
        <img src={logo} alt="" className="mx-auto h-28 w-28 rounded-full border-4 border-gold" />
        <h1 className="mt-5 text-3xl font-bold text-gold-300 sm:text-4xl">{t('college')}</h1>
        <p className="font-display text-xl">{t('university')}</p>
        <p className="mx-auto mt-4 max-w-2xl leading-8 text-slate-200">{(lang === 'ar' ? s.intro_ar : s.intro_en) || ''}</p>
        <form onSubmit={submit} className="mx-auto mt-6 flex max-w-xl gap-2">
          <input className="input !bg-white !text-slate-900" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search_ph')} />
          <button className="btn-primary" type="submit">{t('search')}</button>
        </form>
        <div className="mt-8 inline-block rounded-lg border border-gold/60 px-8 py-3">
          <div className="text-4xl font-bold text-gold-300">{stats ? stats.total : '—'}</div>
          <div className="text-sm">{t('total_records')}</div>
        </div>
      </section>
      {err && <p className="text-center text-red-600">{t('error_load')}</p>}
      <section>
        <h2 className="mb-4 text-2xl font-bold text-navy dark:text-gold-300">{t('categories')}</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {CATEGORIES.map((c) => (
            <Link key={c} to={`/archive?category=${c}`} className="card text-center transition hover:border-emerald">
              <div className="font-display text-2xl font-bold text-emerald">{t(c)}</div>
              <div className="mt-1 text-3xl font-bold">{stats?.by_category?.[c] ?? 0}</div>
            </Link>
          ))}
        </div>
      </section>
      <Section title={t('latest')} rows={latest} all={t('view_all')} />
      <Section title={t('recent_pub')} rows={recent} all={t('view_all')} />
    </div>
  )
}
function Section({ title, rows, all }: { title: string; rows: AcademicRecord[]; all: string }) {
  if (!rows.length) return null
  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-2xl font-bold text-navy dark:text-gold-300">{title}</h2>
        <Link to="/archive" className="text-sm font-semibold text-emerald">{all}</Link>
      </div>
      <div className="grid gap-4 md:grid-cols-2">{rows.map((r) => <RecordCard key={r.id} r={r} />)}</div>
    </section>
  )
}
