import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLang } from './ctx'
import { fetchYears, queryRecords } from './data'
import RecordCard from './RecordCard'
import Pagination from './Pagination'
import { CATEGORIES, AcademicRecord } from './types'

const SIZE = 10
export default function ArchivePage() {
  const { t } = useLang()
  const [sp, setSp] = useSearchParams()
  const q = sp.get('q') || '', field = sp.get('field') || 'all', category = sp.get('category') || '', year = sp.get('year') || ''
  const sort = (sp.get('sort') as 'new' | 'old') || 'new'
  const page = Math.max(1, Number(sp.get('page')) || 1)
  const [text, setText] = useState(q)
  const [rows, setRows] = useState<AcademicRecord[]>([])
  const [total, setTotal] = useState(0)
  const [years, setYears] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState(false)
  useEffect(() => { fetchYears().then(setYears) }, [])
  useEffect(() => {
    setLoading(true); setErr(false)
    queryRecords({ q, field, category, year, sort, page, size: SIZE })
      .then((r) => { setRows(r.rows); setTotal(r.total) }).catch(() => setErr(true)).finally(() => setLoading(false))
  }, [q, field, category, year, sort, page])
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n) }
  return (
    <div>
      <h1 className="mb-6 text-3xl font-bold text-navy dark:text-gold-300">{t('archive')}</h1>
      <form className="card mb-6 grid gap-3 md:grid-cols-6" onSubmit={(e) => { e.preventDefault(); set('q', text.trim()) }}>
        <input className="input md:col-span-3" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('search_ph')} />
        <select className="input" value={field} onChange={(e) => set('field', e.target.value)} aria-label={t('search_in')}>
          <option value="all">{t('all_fields')}</option><option value="title">{t('title')}</option><option value="student">{t('student')}</option><option value="supervisor">{t('supervisor')}</option>
        </select>
        <select className="input" value={category} onChange={(e) => set('category', e.target.value)} aria-label={t('category')}>
          <option value="">{t('category')}: {t('all')}</option>{CATEGORIES.map((c) => <option key={c} value={c}>{t(c)}</option>)}
        </select>
        <select className="input" value={year} onChange={(e) => set('year', e.target.value)} aria-label={t('year')}>
          <option value="">{t('all_years')}</option>{years.map((y) => <option key={y}>{y}</option>)}
        </select>
        <select className="input md:col-span-2" value={sort} onChange={(e) => set('sort', e.target.value)} aria-label={t('sort')}>
          <option value="new">{t('newest')}</option><option value="old">{t('oldest')}</option>
        </select>
        <button className="btn-primary md:col-span-2" type="submit">{t('search')}</button>
        <button className="btn-ghost md:col-span-2" type="button" onClick={() => { setText(''); setSp(new URLSearchParams()) }}>{t('cancel')}</button>
      </form>
      <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">{total} {t('results')}</p>
      {err && <p className="text-red-600">{t('error_load')}</p>}
      {loading ? <p>{t('loading')}</p> : rows.length === 0 && !err ? <p>{t('no_results')}</p> : (
        <div className="grid gap-4">{rows.map((r) => <RecordCard key={r.id} r={r} />)}</div>
      )}
      <Pagination page={page} total={total} size={SIZE} onChange={(p) => set('page', String(p))} />
    </div>
  )
}
