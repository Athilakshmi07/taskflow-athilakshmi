import { Loader2, Zap } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const auth = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const redirectTo = (location.state as { from?: string } | undefined)?.from ?? '/projects'

  if (auth.isAuthenticated) return <Navigate to={redirectTo} replace />

  const validate = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!email.trim() || !emailRegex.test(email)) return 'A valid email address is required.'
    if (!password || password.length < 8) return 'Password must be at least 8 characters.'
    return null
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const err = validate()
    if (err) return addToast(err, 'error')
    setLoading(true)
    try {
      await auth.login(email.trim(), password)
      addToast('Welcome back!', 'success')
      navigate(redirectTo, { replace: true })
    } catch (e: unknown) {
      addToast(e instanceof Error ? e.message : 'Login failed. Check your credentials.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-screen overflow-hidden relative flex items-center justify-center p-4 bg-[#07071a]">
      {/* Background layers */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/80 via-[#07071a] to-violet-950/60" />
      <div className="auth-orb auth-orb-a" />
      <div className="auth-orb auth-orb-b" />
      <div className="auth-orb auth-orb-c" />

      {/* Subtle grid overlay */}
      <div className="absolute inset-0 auth-grid-overlay" />

      {/* Card */}
      <div className="w-full max-w-[360px] relative z-10 animate-in fade-in zoom-in-95 duration-500">
        <div className="bg-white/[0.055] backdrop-blur-2xl border border-white/[0.09] rounded-3xl p-6 shadow-[0_32px_80px_rgba(0,0,0,0.6)]">

          {/* Logo */}
          <div className="flex items-center justify-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.5)]">
              <Zap size={17} className="fill-white text-white" />
            </div>
            <span className="font-black tracking-tighter text-[1.2rem] text-white">TaskFlow</span>
          </div>

          {/* Heading */}
          <div className="text-center mb-5">
            <h1 className="text-[1.65rem] font-black tracking-tighter text-white leading-none mb-1.5">
              Welcome back
            </h1>
            <p className="text-white/35 text-[11px] font-semibold tracking-wide">
              Sign in to your workspace
            </p>
          </div>

          {/* Form */}
          <form onSubmit={onSubmit} className="space-y-3" noValidate>
            <div className="space-y-1">
              <label className="text-[9px] font-black uppercase text-white/35 tracking-[0.15em] ml-0.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                className="w-full bg-white/[0.07] border border-white/[0.1] rounded-xl py-2.5 px-3.5 font-semibold text-sm text-white outline-none focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder:text-white/20"
                placeholder="jane@example.com"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[9px] font-black uppercase text-white/35 tracking-[0.15em] ml-0.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full bg-white/[0.07] border border-white/[0.1] rounded-xl py-2.5 px-3.5 font-semibold text-sm text-white outline-none focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder:text-white/20"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full auth-btn-gradient text-white py-3 rounded-xl font-black text-sm active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-0.5"
            >
              {loading ? <Loader2 className="animate-spin" size={15} /> : 'Sign In'}
            </button>
          </form>

          {/* Register link */}
          <p className="mt-3.5 text-center text-[11px] font-semibold text-white/30">
            No account?{' '}
            <Link
              to="/register"
              className="text-indigo-400 font-black hover:text-indigo-300 transition-colors"
            >
              Create one free
            </Link>
          </p>

          {/* Demo credentials */}
          {/* <div className="mt-3.5 flex items-center gap-2 bg-emerald-500/[0.07] border border-emerald-500/[0.15] rounded-xl px-3 py-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_6px_rgba(52,211,153,0.8)]" />
            <p className="text-[10px] text-white/30 font-medium leading-snug">
              <span className="text-white/50 font-black">Demo:</span>{' '}
              jane@example.com &nbsp;·&nbsp; password123
            </p>
          </div> */}
        </div>

      </div>

      {/* Footer */}
      <p className="absolute bottom-6 left-4 right-4 z-10 text-center text-[10px] text-white/20 font-semibold tracking-widest uppercase">
        Your tasks. Your flow.
      </p>
    </div>
  )
}
