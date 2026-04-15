import { Loader2, Zap } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const auth = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()

  if (auth.isAuthenticated) return <Navigate to="/projects" replace />

  const validate = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!name.trim()) return 'Full name is required.'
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
      await auth.register(name.trim(), email.trim(), password)
      addToast('Account created! Welcome to TaskFlow.', 'success')
      navigate('/projects', { replace: true })
    } catch (e: unknown) {
      addToast(e instanceof Error ? e.message : 'Registration failed. Try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-screen overflow-hidden relative flex items-center justify-center p-4 bg-[#07071a]">
      {/* Background layers */}
      <div className="absolute inset-0 bg-gradient-to-br from-violet-950/80 via-[#07071a] to-indigo-950/60" />
      <div className="auth-orb auth-orb-a" style={{ animationDelay: '-3s' }} />
      <div className="auth-orb auth-orb-b" style={{ animationDelay: '-7s' }} />
      <div className="auth-orb auth-orb-c" style={{ animationDelay: '-1s' }} />

      {/* Subtle grid overlay */}
      <div className="absolute inset-0 auth-grid-overlay" />

      {/* Card */}
      <div className="w-full max-w-[360px] relative z-10 animate-in fade-in zoom-in-95 duration-500">
        <div className="bg-white/[0.055] backdrop-blur-2xl border border-white/[0.09] rounded-3xl p-6 shadow-[0_32px_80px_rgba(0,0,0,0.6)]">

          {/* Logo */}
          <div className="flex items-center justify-center gap-2.5 mb-4">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.5)]">
              <Zap size={17} className="fill-white text-white" />
            </div>
            <span className="font-black tracking-tighter text-[1.2rem] text-white">TaskFlow</span>
          </div>

          {/* Heading */}
          <div className="text-center mb-4">
            <h1 className="text-[1.55rem] font-black tracking-tighter text-white leading-none mb-1.5">
              Create account
            </h1>
            <p className="text-white/35 text-[11px] font-semibold tracking-wide">
              Set up your free workspace
            </p>
          </div>

          {/* Form */}
          <form onSubmit={onSubmit} className="space-y-2.5" noValidate>
            <div className="space-y-1">
              <label className="text-[9px] font-black uppercase text-white/35 tracking-[0.15em] ml-0.5">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                autoFocus
                autoComplete="name"
                className="w-full bg-white/[0.07] border border-white/[0.1] rounded-xl py-2.5 px-3.5 font-semibold text-sm text-white outline-none focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder:text-white/20"
                placeholder="Jane Doe"
              />
            </div>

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
                autoComplete="new-password"
                className="w-full bg-white/[0.07] border border-white/[0.1] rounded-xl py-2.5 px-3.5 font-semibold text-sm text-white outline-none focus:border-indigo-500/60 focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder:text-white/20"
                placeholder="••••••••"
              />
              <p className="text-[9px] text-white/25 font-semibold ml-0.5 mt-0.5">
                Minimum 8 characters
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full auth-btn-gradient text-white py-3 rounded-xl font-black text-sm active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2 mt-1"
            >
              {loading ? <Loader2 className="animate-spin" size={15} /> : 'Create Account'}
            </button>
          </form>

          {/* Login link */}
          <p className="mt-3.5 text-center text-[11px] font-semibold text-white/30">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-indigo-400 font-black hover:text-indigo-300 transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>

      </div>

      {/* Footer */}
      <p className="absolute bottom-6 left-4 right-4 z-10 text-center text-[10px] text-white/20 font-semibold tracking-widest uppercase">
        Free forever. No credit card.
      </p>
    </div>
  )
}
