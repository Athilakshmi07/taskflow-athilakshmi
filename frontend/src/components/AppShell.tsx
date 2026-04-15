import { LogOut, Moon, Sun, Zap } from 'lucide-react'
import { Outlet, useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { useAuth } from '../context/AuthContext'

export default function AppShell() {
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const navigate = useNavigate()

  const onLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased transition-colors duration-300">
      <nav className="w-full border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <button
          onClick={() => navigate('/projects')}
          className="flex items-center gap-3 group"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg group-hover:rotate-12 transition-transform duration-300">
            <Zap size={20} className="fill-current" />
          </div>
          <span className="font-black tracking-tighter text-xl">TaskFlow</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            onClick={toggleTheme}
            title="Toggle theme"
            className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
          </button>

          <div className="hidden sm:block px-4 border-x border-slate-100 dark:border-slate-800 mx-1">
            <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Signed in as</p>
            <p className="text-sm font-black truncate max-w-[140px]">{user?.name}</p>
          </div>

          <button
            onClick={onLogout}
            title="Log out"
            className="p-2.5 text-slate-400 hover:text-red-500 transition-all active:scale-90"
          >
            <LogOut size={20} />
          </button>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-6 py-10 md:px-10">
        <Outlet />
      </main>
    </div>
  )
}
