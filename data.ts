import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { sanitizeSearch } from './utils'
import type { AcademicRecord } from './types'

let cache: Promise<Record<string, string>> | null = null
export function getSettings(force = false) {
  if (!cache || force) {
    cache = (async () => {
      const { data } = await supabase.from('site_settings').select('setting_key,setting_value')
      const o: Record<string, string> = {}
      ;(data || []).forEach((r: any) => (o[r.setting_key] = r.setting_value))
      return o
    })()
  }
  return cache
}
export function useSettings() {
  const [s, setS] = useState<Record<string, string>>({})
  useEffect(() => { getSettings().then(setS) }, [])
  return s
}

export interface RecordQuery { q?: string; field?: string; category?: string; year?: string; sort?: 'new' | 'old'; page: number; size: number }
export async function queryRecords(o: RecordQuery) {
  let query = supabase.from('academic_records').select('*', { count: 'exact' })
  const q = sanitizeSearch(o.q || '')
  if (q) {
    const p = `"%${q}%"`
    if (o.field === 'title') query = query.ilike('title', `%${q}%`)
    else if (o.field === 'student') query = query.ilike('student_name', `%${q}%`)
    else if (o.field === 'supervisor') query = query.ilike('supervisor_name', `%${q}%`)
    else query = query.or(`title.ilike.${p},student_name.ilike.${p},supervisor_name.ilike.${p}`)
  }
  if (o.category) query = query.eq('category', o.category)
  if (o.year) query = query.eq('academic_year', o.year)
  const asc = o.sort === 'old'
  query = query.order('publication_date', { ascending: asc }).order('created_at', { ascending: asc })
  const from = (o.page - 1) * o.size
  const { data, count, error } = await query.range(from, from + o.size - 1)
  if (error) throw error
  return { rows: (data || []) as AcademicRecord[], total: count || 0 }
}

export async function fetchAllRecords() {
  const out: AcademicRecord[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('academic_records').select('*').order('created_at').range(from, from + 999)
    if (error) throw error
    out.push(...((data || []) as AcademicRecord[]))
    if (!data || data.length < 1000) break
  }
  return out
}

export async function fetchYears(): Promise<string[]> {
  const { data } = await supabase.rpc('distinct_years')
  return (data as string[]) || []
}
export interface Stats { total: number; by_category: Record<string, number>; by_year: Record<string, number> }
export async function fetchStats(): Promise<Stats> {
  const { data, error } = await supabase.rpc('archive_stats')
  if (error) throw error
  return data as Stats
}
