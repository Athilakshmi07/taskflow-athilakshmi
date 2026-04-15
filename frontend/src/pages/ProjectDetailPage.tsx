import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Filter,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Search,
  Trash2,
  User,
  X,
  Zap,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { mockApi } from '../api/mock'
import Badge from '../components/Badge'
import DatePicker from '../components/DatePicker'
import KanbanBoard from '../components/KanbanBoard'
import Select from '../components/Select'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useRealtime, type ConnectionType } from '../hooks/useRealtime'
import type { Project, Task, TaskPriority, TaskStatus, User as UserType } from '../types'
import { computeProjectStats, paginate } from '../utils/taskflow-utils'

type TaskSort = 'default' | 'priority-high' | 'priority-low' | 'due-asc' | 'title-asc'

const PAGE_SIZE = 3

const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 }

interface TaskFilter {
  status: string
  assignee: string
}

const CONNECTION_DOT: Record<ConnectionType, { color: string; label: string }> = {
  websocket: { color: 'bg-emerald-400', label: 'Live' },
  broadcast: { color: 'bg-blue-400', label: 'Synced' },
  disconnected: { color: 'bg-slate-300 dark:bg-slate-600', label: 'Offline' },
}

export default function ProjectDetailPage() {
  const { projectId = '' } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { addToast } = useToast()

  const [project, setProject] = useState<Project | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [teamUsers, setTeamUsers] = useState<UserType[]>([])
  const [loading, setLoading] = useState(true)
  const [syncId, setSyncId] = useState<string | null>(null)
  const [filter, setFilter] = useState<TaskFilter>({ status: 'all', assignee: 'all' })
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<TaskSort>('default')
  const [page, setPage] = useState(1)
  const [showModal, setShowModal] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [saving, setSaving] = useState(false)
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list')
  const [showFilters, setShowFilters] = useState(false)

  // ── Controlled modal field state ──────────────────────────────
  const [fTitle, setFTitle] = useState('')
  const [fDescription, setFDescription] = useState('')
  const [fStatus, setFStatus] = useState<TaskStatus>('todo')
  const [fPriority, setFPriority] = useState<TaskPriority>('medium')
  const [fAssignee, setFAssignee] = useState('')
  const [fDueDate, setFDueDate] = useState('')

  // ── Load ─────────────────────────────────────────────────────
  const load = useCallback(async () => {
    if (!projectId) { navigate('/projects'); return }
    try {
      const [detail, users] = await Promise.all([
        mockApi.getProjectDetail(projectId),
        mockApi.getUsers(),
      ])
      setProject(detail)
      setTasks(detail.tasks)
      setTeamUsers(users)
    } catch {
      addToast('Failed to load project', 'error')
      navigate('/projects')
    } finally {
      setLoading(false)
    }
  }, [projectId, navigate, addToast])

  useEffect(() => { void load() }, [load])

  // Lock body scroll while the task modal is open
  useEffect(() => {
    document.body.style.overflow = showModal ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [showModal])

  // ── Real-time ─────────────────────────────────────────────────
  const { connectionType } = useRealtime({
    projectId,
    onEvent: useCallback((event) => {
      if (event.type === 'task.created') {
        setTasks(prev => [event.task, ...prev.filter(t => t.id !== event.task.id)])
        addToast('New task added from another tab', 'info')
      } else if (event.type === 'task.updated') {
        setTasks(prev => prev.map(t => (t.id === event.task.id ? event.task : t)))
      } else if (event.type === 'task.deleted') {
        setTasks(prev => prev.filter(t => t.id !== event.taskId))
      }
    }, [addToast]),
  })

  // ── Stats ─────────────────────────────────────────────────────
  const stats = useMemo(() => computeProjectStats(tasks), [tasks])
  const totalTasks = stats.total

  // ── Filter + search + sort ────────────────────────────────────
  const sortedFiltered = useMemo(() => {
    const q = search.trim().toLowerCase()
    let result = tasks.filter(t =>
      (filter.status === 'all' || t.status === filter.status) &&
      (filter.assignee === 'all' || t.assignee_id === filter.assignee) &&
      (!q || t.title.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q)),
    )

    switch (sort) {
      case 'priority-high':
        result = [...result].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority])
        break
      case 'priority-low':
        result = [...result].sort((a, b) => PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority])
        break
      case 'due-asc':
        result = [...result].sort((a, b) => {
          if (!a.due_date && !b.due_date) return 0
          if (!a.due_date) return 1
          if (!b.due_date) return -1
          return a.due_date.localeCompare(b.due_date)
        })
        break
      case 'title-asc':
        result = [...result].sort((a, b) => a.title.localeCompare(b.title))
        break
    }
    return result
  }, [tasks, filter, search, sort])

  const totalPages = Math.ceil(sortedFiltered.length / PAGE_SIZE)
  const paginated = paginate(sortedFiltered, page, PAGE_SIZE)

  const applyFilter = (key: keyof TaskFilter, value: string) => {
    setFilter(prev => ({ ...prev, [key]: value }))
    setPage(1)
  }

  const clearFilters = () => {
    setFilter({ status: 'all', assignee: 'all' })
    setSearch('')
    setSort('default')
    setPage(1)
  }

  const hasActiveFilters =
    filter.status !== 'all' || filter.assignee !== 'all' || search !== '' || sort !== 'default'

  // ── Mutations ─────────────────────────────────────────────────
  const changeStatus = useCallback(async (taskId: string, newStatus: TaskStatus) => {
    const snapshot = [...tasks]
    setTasks(prev => prev.map(t => (t.id === taskId ? { ...t, status: newStatus } : t)))
    setSyncId(taskId)
    try {
      await mockApi.updateTask(taskId, { status: newStatus })
      addToast(`Moved to ${newStatus.replace(/_/g, ' ')}`, 'success')
    } catch {
      setTasks(snapshot)
      addToast('Status update failed — reverted', 'error')
    } finally {
      setSyncId(null)
    }
  }, [tasks, addToast])

  const toggleDone = (task: Task): void => {
    void changeStatus(task.id, task.status === 'done' ? 'todo' : 'done')
  }

  const deleteTask = async (taskId: string) => {
    if (!confirm('Delete this task? This cannot be undone.')) return
    const snapshot = [...tasks]
    setTasks(prev => prev.filter(t => t.id !== taskId))
    try {
      await mockApi.deleteTask(taskId)
      addToast('Task deleted', 'info')
    } catch {
      setTasks(snapshot)
      addToast('Delete failed', 'error')
    }
  }

  const openModal = (task?: Task) => {
    setEditingTask(task ?? null)
    setFTitle(task?.title ?? '')
    setFDescription(task?.description ?? '')
    setFStatus(task?.status ?? 'todo')
    setFPriority(task?.priority ?? 'medium')
    setFAssignee(task?.assignee_id ?? user?.id ?? '')
    setFDueDate(task?.due_date ?? '')
    setShowModal(true)
  }

  const closeModal = () => { setShowModal(false); setEditingTask(null) }

  const saveTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!fTitle.trim()) return
    const payload = {
      title: fTitle.trim(),
      description: fDescription.trim() || undefined,
      status: fStatus,
      priority: fPriority,
      assignee_id: fAssignee || undefined,
      due_date: fDueDate || undefined,
    }
    setSaving(true)
    try {
      if (editingTask) {
        const updated = await mockApi.updateTask(editingTask.id, payload)
        setTasks(prev => prev.map(t => (t.id === updated.id ? updated : t)))
        addToast('Task updated', 'success')
      } else {
        const created = await mockApi.createTask(projectId, payload)
        setTasks(prev => [created, ...prev])
        addToast('Task created', 'success')
      }
      closeModal()
    } catch {
      addToast('Failed to save task', 'error')
    } finally {
      setSaving(false)
    }
  }

  const openEdit = (task: Task) => openModal(task)

  // ── Loading state ─────────────────────────────────────────────
  if (loading || !project) {
    return (
      <div className="flex flex-col items-center justify-center py-48 gap-4">
        <Loader2 className="animate-spin text-indigo-600" size={48} />
        <span className="text-[10px] font-black uppercase text-slate-400 tracking-[0.3em]">
          Loading Project…
        </span>
      </div>
    )
  }

  const dot = CONNECTION_DOT[connectionType]

  return (
    <div className="animate-in fade-in duration-700">
      {/* ── Header ───────────────────────────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between mb-8 gap-5">
        <div className="flex-1 min-w-0">
          <button
            onClick={() => navigate('/projects')}
            className="text-[10px] font-black uppercase text-slate-400 mb-4 flex items-center gap-1.5 hover:text-indigo-600 transition-colors group"
          >
            <ChevronRight size={13} className="rotate-180 group-hover:-translate-x-1 transition-transform" />
            Back to Projects
          </button>
          <div className="flex flex-wrap items-center gap-3 mb-2">
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tighter text-slate-900 dark:text-white truncate">
              {project.name}
            </h1>
            <Badge variant="in_progress">Active</Badge>
          </div>
          {project.description && (
            <p className="text-slate-500 font-medium max-w-2xl leading-relaxed text-sm">
              {project.description}
            </p>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 self-start lg:self-auto">
          {/* View toggle */}
          <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1 gap-0.5">
            <button
              onClick={() => setViewMode('list')}
              title="List view"
              className={`p-2.5 rounded-lg transition-all ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 shadow-sm'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
              }`}
            >
              <List size={16} />
            </button>
            <button
              onClick={() => setViewMode('board')}
              title="Board view"
              className={`p-2.5 rounded-lg transition-all ${
                viewMode === 'board'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 shadow-sm'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
              }`}
            >
              <LayoutGrid size={16} />
            </button>
          </div>

          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 px-5 py-3 bg-indigo-600 text-white rounded-2xl font-black shadow-xl active:scale-95 hover:bg-indigo-700 transition-all text-sm"
          >
            <Plus size={16} />
            <span className="hidden xs:inline">New Task</span>
            <span className="xs:hidden">New</span>
          </button>
        </div>
      </div>

      {/* ── Mobile filter toggle ──────────────────────────── */}
      <div className="lg:hidden flex items-center gap-2 mb-4">
        <button
          onClick={() => setShowFilters(prev => !prev)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all border ${
            showFilters || (filter.status !== 'all' || filter.assignee !== 'all')
              ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 border-indigo-200 dark:border-indigo-800'
              : 'bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-800'
          }`}
        >
          <Filter size={13} />
          Filters
          {(filter.status !== 'all' || filter.assignee !== 'all') && (
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
          )}
        </button>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-xs font-black text-rose-400 hover:text-rose-600 transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10">
        {/* ── Sidebar ───────────────────────────────────── */}
        <aside className={`lg:col-span-3 ${showFilters ? 'block' : 'hidden lg:block'}`}>
          <div className="bg-white dark:bg-slate-900 p-6 lg:p-8 rounded-3xl lg:rounded-[3rem] border border-slate-100 dark:border-slate-800 lg:sticky lg:top-24 shadow-sm space-y-6 lg:space-y-8">

            {/* Status filter */}
            <div>
              <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-3 flex items-center gap-2">
                <Filter size={11} /> Status
              </h3>
              <div className="flex flex-col gap-0.5">
                {(['all', 'todo', 'in_progress', 'done'] as const).map(s => (
                  <button
                    key={s}
                    onClick={() => applyFilter('status', s)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-black capitalize transition-all ${
                      filter.status === s
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600'
                        : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span>{s.replace('_', ' ')}</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                      {s === 'all' ? totalTasks : stats.byStatus[s]}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Assignee filter */}
            <div>
              <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-3 flex items-center gap-2">
                <User size={11} /> Assignee
              </h3>
              <div className="flex flex-col gap-0.5 max-h-44 overflow-y-auto">
                <button
                  onClick={() => applyFilter('assignee', 'all')}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-black transition-all ${
                    filter.assignee === 'all'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600'
                      : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>Everyone</span>
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">{totalTasks}</span>
                </button>
                {teamUsers.map(u => (
                  <button
                    key={u.id}
                    onClick={() => applyFilter('assignee', u.id)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-black transition-all ${
                      filter.assignee === u.id
                        ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600'
                        : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate pr-2">{u.name}</span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                      {stats.byAssignee[u.id] ?? 0}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Progress bar */}
            <div className="pt-5 border-t border-slate-100 dark:border-slate-800">
              <div className="flex justify-between text-[10px] font-black text-slate-400 mb-2.5 uppercase tracking-widest">
                <span>Progress</span>
                <span>{stats.completionPercent}%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-1000 ease-out rounded-full"
                  style={{ width: `${stats.completionPercent}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-slate-400 mt-1.5 font-semibold">
                <span>{stats.byStatus.done} done</span>
                <span>{totalTasks} total</span>
              </div>
            </div>
          </div>
        </aside>

        {/* ── Main content ───────────────────────────────── */}
        <section className="lg:col-span-9 min-w-0">

          {/* Search + Sort bar */}
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <div className="relative flex-1">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                size={14}
              />
              <input
                value={search}
                onChange={e => { setSearch(e.target.value); setPage(1) }}
                placeholder="Search tasks by title or description…"
                className="w-full pl-10 pr-9 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm font-medium outline-none focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/50 transition-all placeholder:text-slate-400"
              />
              {search && (
                <button
                  onClick={() => { setSearch(''); setPage(1) }}
                  title="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <Select
              value={sort}
              onChange={v => { setSort(v as TaskSort); setPage(1) }}
              className="w-full sm:w-44"
              options={[
                { value: 'default',       label: 'Default' },
                { value: 'priority-high', label: 'Priority: High first' },
                { value: 'priority-low',  label: 'Priority: Low first' },
                { value: 'due-asc',       label: 'Due Date' },
                { value: 'title-asc',     label: 'Name A → Z' },
              ]}
            />
          </div>

          {/* Content header */}
          <div className="flex items-center justify-between px-1 pb-4 border-b border-slate-100 dark:border-slate-800 mb-5">
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
              {viewMode === 'list'
                ? `${sortedFiltered.length} task${sortedFiltered.length !== 1 ? 's' : ''}`
                : `${totalTasks} task${totalTasks !== 1 ? 's' : ''}`}
              {hasActiveFilters && viewMode === 'list' && (
                <button
                  onClick={clearFilters}
                  className="ml-3 text-rose-400 hover:text-rose-600 transition-colors normal-case font-bold"
                >
                  Clear filters
                </button>
              )}
            </span>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-slate-400">
                <span className={`w-2 h-2 rounded-full shrink-0 ${dot.color} ${connectionType === 'broadcast' ? 'animate-pulse' : ''}`} />
                {dot.label}
              </span>
              {viewMode === 'list' && sortedFiltered.length > 0 && (
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
                  {Math.min((page - 1) * PAGE_SIZE + 1, sortedFiltered.length)}–{Math.min(page * PAGE_SIZE, sortedFiltered.length)} of {sortedFiltered.length}
                </span>
              )}
            </div>
          </div>

          {/* ── Board view ──────────────────────────────── */}
          {viewMode === 'board' && (
            <KanbanBoard
              tasks={tasks}
              teamUsers={teamUsers}
              onStatusChange={(taskId, newStatus) => { void changeStatus(taskId, newStatus) }}
              onEdit={openEdit}
              onDelete={(taskId) => { void deleteTask(taskId) }}
            />
          )}

          {/* ── List view ───────────────────────────────── */}
          {viewMode === 'list' && (
            <div className="space-y-3">
              {/* Empty state */}
              {paginated.length === 0 && (
                <div className="py-24 text-center bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center animate-in fade-in duration-500">
                  <Search className="text-slate-200 dark:text-slate-700 mb-5" size={48} />
                  <h4 className="text-xl sm:text-2xl font-black mb-2 text-slate-700 dark:text-slate-300">
                    No Tasks Found
                  </h4>
                  <p className="text-slate-400 text-sm italic max-w-xs mx-auto mb-4">
                    Adjust your filters or create a new task to get started.
                  </p>
                  {hasActiveFilters && (
                    <button
                      onClick={clearFilters}
                      className="text-sm font-black text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Clear all filters
                    </button>
                  )}
                </div>
              )}

              {/* Task cards */}
              {paginated.map(t => (
                <div
                  key={t.id}
                  className={`group bg-white dark:bg-slate-900 p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-lg transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6 ${
                    t.status === 'done'
                      ? 'opacity-60 hover:opacity-100'
                      : ''
                  }`}
                >
                  <div className="flex items-start gap-3 sm:gap-5 min-w-0">
                    {/* Toggle done */}
                    <button
                      onClick={() => toggleDone(t)}
                      title={t.status === 'done' ? 'Mark incomplete' : 'Mark complete'}
                      aria-label={t.status === 'done' ? 'Mark incomplete' : 'Mark complete'}
                      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl flex items-center justify-center shrink-0 shadow-sm transition-all duration-300 ${
                        t.status === 'done'
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/40'
                      }`}
                    >
                      {syncId === t.id ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : t.status === 'done' ? (
                        <Check size={20} strokeWidth={3} />
                      ) : (
                        <Zap size={18} />
                      )}
                    </button>

                    {/* Task info */}
                    <div className="min-w-0 flex-1">
                      <h4
                        className={`text-base sm:text-lg font-black tracking-tight mb-1 leading-snug ${
                          t.status === 'done'
                            ? 'line-through text-slate-400 decoration-2'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {t.title}
                      </h4>
                      {t.description && (
                        <p className="text-xs sm:text-sm text-slate-400 dark:text-slate-500 mb-2 line-clamp-1">
                          {t.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <Badge variant={t.status}>{t.status.replace('_', ' ')}</Badge>
                        <Badge variant={t.priority}>{t.priority}</Badge>
                        {t.due_date && (
                          <span className="text-[10px] font-black text-slate-400 uppercase flex items-center gap-1">
                            <Clock size={10} />
                            {t.due_date}
                          </span>
                        )}
                        <span className="flex items-center gap-1 text-[10px] font-black uppercase text-indigo-500 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded-md">
                          <User size={10} />
                          {teamUsers.find(u => u.id === t.assignee_id)?.name ?? 'Unassigned'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Actions — always visible on mobile, hover on desktop */}
                  <div className="flex items-center gap-1.5 sm:opacity-0 sm:group-hover:opacity-100 sm:translate-x-2 sm:group-hover:translate-x-0 transition-all shrink-0 self-end sm:self-auto">
                    {t.status !== 'done' && (
                      <button
                        type="button"
                        onClick={() => openEdit(t)}
                        title="Edit task"
                        aria-label="Edit task"
                        className="p-2.5 sm:p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 active:scale-90 transition-all"
                      >
                        <Edit3 size={15} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => { void deleteTask(t.id) }}
                      title="Delete task"
                      className="p-2.5 sm:p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-400 hover:text-rose-500 active:scale-90 transition-all"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-6 flex-wrap">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(p => p - 1)}
                    title="Previous page"
                    aria-label="Previous page"
                    className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl disabled:opacity-25 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-90 shadow-sm"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
                    <button
                      key={n}
                      onClick={() => setPage(n)}
                      className={`w-10 h-10 rounded-xl text-sm font-black transition-all shadow-sm ${
                        page === n
                          ? 'bg-indigo-600 text-white shadow-indigo-200 dark:shadow-indigo-900/50'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {n}
                    </button>
                  ))}

                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage(p => p + 1)}
                    title="Next page"
                    aria-label="Next page"
                    className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl disabled:opacity-25 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-90 shadow-sm"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* ── Task modal ────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xl animate-in fade-in duration-200">
          <form
            onSubmit={saveTask}
            className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-3xl p-4 sm:p-10 shadow-2xl animate-in zoom-in-95 duration-300 relative"
          >
            {/* Close */}
            <button
              type="button"
              onClick={() => { setShowModal(false); setEditingTask(null) }}
              title="Close modal"
              className="absolute top-3.5 right-3.5 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            >
              <X size={16} />
            </button>

            <h2 className="text-lg sm:text-2xl font-black mb-3 sm:mb-6 tracking-tighter">
              {editingTask ? 'Edit Task' : 'New Task'}
            </h2>

            <div className="space-y-3">
              {/* Title */}
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">
                  Task Title
                </label>
                <input
                  required
                  autoFocus
                  value={fTitle}
                  onChange={e => setFTitle(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all"
                  placeholder="What needs to be done?"
                />
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">
                  Description <span className="normal-case font-medium">(optional)</span>
                </label>
                <textarea
                  value={fDescription}
                  onChange={e => setFDescription(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 font-medium text-sm resize-none outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all"
                  placeholder="Add more context…"
                />
              </div>

              {/* Status + Priority */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Status</label>
                  <Select
                    value={fStatus}
                    onChange={v => setFStatus(v as TaskStatus)}
                    options={[
                      { value: 'todo',        label: 'To Do' },
                      { value: 'in_progress', label: 'In Progress' },
                      { value: 'done',        label: 'Done' },
                    ]}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Priority</label>
                  <Select
                    value={fPriority}
                    onChange={v => setFPriority(v as TaskPriority)}
                    options={[
                      { value: 'low',    label: 'Low' },
                      { value: 'medium', label: 'Medium' },
                      { value: 'high',   label: 'High' },
                    ]}
                  />
                </div>
              </div>

              {/* Assignee + Due date */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Assignee</label>
                  <Select
                    value={fAssignee}
                    onChange={setFAssignee}
                    placeholder="Unassigned"
                    options={[
                      { value: '', label: 'Unassigned' },
                      ...teamUsers.map(u => ({ value: u.id, label: u.name })),
                    ]}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Due Date</label>
                  <DatePicker value={fDueDate} onChange={setFDueDate} placeholder="Pick a date" />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 py-3 font-black text-slate-400 hover:text-slate-600 transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  disabled={saving || !fTitle.trim()}
                  className="flex-1 bg-slate-900 dark:bg-white dark:text-slate-900 text-white py-3 rounded-xl font-black active:scale-95 shadow-xl disabled:opacity-60 flex items-center justify-center gap-2 transition-all text-sm"
                >
                  {saving ? (
                    <Loader2 className="animate-spin" size={16} />
                  ) : editingTask ? (
                    'Save Changes'
                  ) : (
                    'Create Task'
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
