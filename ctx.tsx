import { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import { dict, Lang } from './i18n'

/* ---------- Language ---------- */
const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string }>(null as any)
export const useLang = () => useContext(LangCtx)
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>((localStorage.getItem('lang') as Lang) || 'ar')
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr' }, [lang])
  const setLang = (l: Lang) => { localStorage.setItem('lang', l); setLangState(l) }
  const t = useCallback((k: string) => dict[lang][k] ?? k, [lang])
  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>
}

/* ---------- Theme ---------- */
const ThemeCtx = createContext<{ dark: boolean; toggle: () => void }>(null as any)
export const useTheme = () => useContext(ThemeCtx)
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('theme', dark ? 'dark' : 'light') }, [dark])
  return <ThemeCtx.Provider value={{ dark, toggle: () => setDark((d) => !d) }}>{children}</ThemeCtx.Provider>
}

/* ---------- Toasts ---------- */
const ToastCtx = createContext<{ toast: (m: string, type?: 'ok' | 'err') => void }>(null as any)
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<{ id: number; m: string; type: string }[]>([])
  const toast = useCallback((m: string, type: 'ok' | 'err' = 'ok') => {
    const id = Date.now() + Math.random()
    setItems((s) => [...s, { id, m, type }])
    setTimeout(() => setItems((s) => s.filter((x) => x.id !== id)), 4500)
  }, [])
  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-4 start-4 z-50 flex flex-col gap-2" role="status">
        {items.map((i) => (
          <div key={i.id} className={`rounded-md px-4 py-2 text-sm text-white shadow-lg ${i.type === 'err' ? 'bg-red-600' : 'bg-emerald'}`}>{i.m}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------- Auth (single administrator) ---------- */
const IDLE_MS = 30 * 60 * 1000
interface AuthState { session: Session | null; isAdmin: boolean; loading: boolean; signIn: (id: string, pw: string) => Promise<{ ok: boolean; error?: string }>; signOut: () => Promise<void> }
const AuthCtx = createContext<AuthState>(null as any)
export const useAuth = () => useContext(AuthCtx)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()
  const { t } = useLang()
  const timer = useRef<number>()

  const check = async (s: Session | null) => {
    if (!s) { setIsAdmin(false); return false }
    const { data, error } = await supabase.rpc('is_admin')
    const ok = !error && data === true
    setIsAdmin(ok); return ok
  }
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => { setSession(data.session); await check(data.session); setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); if (!s) setIsAdmin(false) })
    return () => sub.subscription.unsubscribe()
  }, [])

  // Session expiration after 30 minutes of inactivity
  useEffect(() => {
    if (!session) return
    const reset = () => {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(async () => { await supabase.auth.signOut(); toast(t('session_expired'), 'err') }, IDLE_MS)
    }
    const evs = ['mousemove', 'keydown', 'click', 'touchstart']
    evs.forEach((e) => window.addEventListener(e, reset)); reset()
    return () => { evs.forEach((e) => window.removeEventListener(e, reset)); window.clearTimeout(timer.current) }
  }, [session])

  const signIn = async (identifier: string, password: string) => {
    const alias = ((import.meta.env.VITE_ADMIN_LOGIN_ALIAS as string) || 'agradmin@2026').toLowerCase()
    const typed = identifier.trim()
    const email = typed.toLowerCase() === alias ? ((import.meta.env.VITE_ADMIN_EMAIL as string) || typed) : typed
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { ok: false, error: error.message }
    const ok = await check(data.session)
    if (!ok) { await supabase.auth.signOut(); return { ok: false, error: 'Not authorized' } }
    return { ok: true }
  }
  const signOut = async () => { await supabase.auth.signOut() }
  return <AuthCtx.Provider value={{ session, isAdmin, loading, signIn, signOut }}>{children}</AuthCtx.Provider>
}
