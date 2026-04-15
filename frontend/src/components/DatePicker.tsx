import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface DatePickerProps {
  value: string        // 'YYYY-MM-DD' or ''
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

// Approximate calendar height: header + weekdays + 6 rows + footer
const CALENDAR_HEIGHT = 310

function parseLocal(dateStr: string): Date | null {
  if (!dateStr) return null
  const [y, m, d] = dateStr.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function DatePicker({ value, onChange, placeholder = 'Pick a date', className = '' }: DatePickerProps) {
  const today = new Date()
  const parsed = parseLocal(value)

  const [open, setOpen] = useState(false)
  const [openUp, setOpenUp] = useState(false)
  const [month, setMonth] = useState(parsed?.getMonth() ?? today.getMonth())
  const [year, setYear] = useState(parsed?.getFullYear() ?? today.getFullYear())
  const containerRef = useRef<HTMLDivElement>(null)

  // Sync calendar view when value changes externally
  useEffect(() => {
    if (parsed) { setMonth(parsed.getMonth()); setYear(parsed.getFullYear()) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  // Close on outside click / Escape
  useEffect(() => {
    const onMouse = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onMouse)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onMouse)
      document.removeEventListener('keydown', onKey)
    }
  }, [])

  const toggle = () => {
    if (!open && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      setOpenUp(rect.bottom + CALENDAR_HEIGHT > window.innerHeight - 8)
    }
    setOpen(o => !o)
  }

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1) } else setMonth(m => m - 1)
  }
  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1) } else setMonth(m => m + 1)
  }

  const selectDay = (day: number) => {
    onChange(toDateStr(new Date(year, month, day)))
    setOpen(false)
  }

  const goToday = () => {
    setMonth(today.getMonth())
    setYear(today.getFullYear())
    onChange(toDateStr(today))
    setOpen(false)
  }

  // Build calendar grid cells
  const firstDayOfWeek = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (number | null)[] = [
    ...Array<null>(firstDayOfWeek).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const isToday = (d: number) =>
    today.getDate() === d && today.getMonth() === month && today.getFullYear() === year
  const isSelected = (d: number) =>
    !!parsed && parsed.getDate() === d && parsed.getMonth() === month && parsed.getFullYear() === year

  const display = parsed
    ? parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : ''

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Trigger button */}
      <button
        type="button"
        onClick={toggle}
        className="w-full flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-semibold hover:border-indigo-400 dark:hover:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all"
      >
        <CalendarDays size={14} className="text-slate-400 shrink-0" />
        <span className={`flex-1 text-left ${display ? 'text-slate-800 dark:text-slate-100' : 'text-slate-400'}`}>
          {display || placeholder}
        </span>
        {value && (
          <span
            role="button"
            tabIndex={0}
            onClick={e => { e.stopPropagation(); onChange('') }}
            onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); onChange('') } }}
            className="text-slate-300 hover:text-slate-500 dark:hover:text-slate-300 transition-colors"
          >
            <X size={13} />
          </span>
        )}
      </button>

      {/* Calendar popover */}
      {open && (
        <div
          className={`absolute z-[200] right-0 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl shadow-slate-200/60 dark:shadow-black/40 p-3.5 animate-in fade-in zoom-in-95 duration-150 w-64 ${
            openUp ? 'bottom-full mb-1.5 origin-bottom' : 'top-full mt-1.5 origin-top'
          }`}
        >
          {/* Month / year navigation */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <ChevronLeft size={14} className="text-slate-500" />
            </button>
            <span className="text-sm font-black text-slate-700 dark:text-slate-200 tracking-tight">
              {MONTHS[month]} {year}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <ChevronRight size={14} className="text-slate-500" />
            </button>
          </div>

          {/* Weekday labels */}
          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map(d => (
              <div key={d} className="text-center text-[10px] font-black text-slate-400 uppercase py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Day grid */}
          <div className="grid grid-cols-7 gap-y-0.5">
            {cells.map((day, i) => (
              <div key={i} className="flex items-center justify-center">
                {day !== null && (
                  <button
                    type="button"
                    onClick={() => selectDay(day)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                      isSelected(day)
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 dark:shadow-indigo-900/50'
                        : isToday(day)
                        ? 'ring-2 ring-indigo-400 text-indigo-600 dark:text-indigo-400 font-black'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {day}
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Today / Clear footer */}
          <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={goToday}
              className="flex-1 text-center text-[11px] font-black text-indigo-500 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
            >
              Today
            </button>
            {value && (
              <button
                type="button"
                onClick={() => { onChange(''); setOpen(false) }}
                className="flex-1 text-center text-[11px] font-black text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
