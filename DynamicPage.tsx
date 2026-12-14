import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from './supabase'
import { useLang } from './ctx'
import RichText from './RichText'
import NotFound from './NotFound'
import type { WebsitePage } from './types'

export default function DynamicPage() {
  const { slug } = useParams()
  const { t } = useLang()
  const [p, setP] = useState<WebsitePage | null>(null)
  const [state, setState] = useState<'loading' | 'ok' | 'missing'>('loading')
  useEffect(() => {
    setState('loading')
    supabase.from('website_pages').select('*').eq('slug', slug || '').eq('is_published', true).maybeSingle()
      .then(({ data }) => { if (data) { setP(data as WebsitePage); setState('ok'); document.title = data.title } else setState('missing') })
  }, [slug])
  if (state === 'loading') return <p>{t('loading')}</p>
  if (state === 'missing' || !p) return <NotFound />
  return <article className="card"><h1 className="mb-4 text-3xl font-bold text-navy dark:text-gold-300">{p.title}</h1><RichText text={p.content} /></article>
}
