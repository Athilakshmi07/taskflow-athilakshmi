import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  Briefcase,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Edit3,
  GripVertical,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { mockApi } from '../api/mock'
import DatePicker from '../components/DatePicker'
import Select from '../components/Select'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import type { Project, TaskPriority, User as UserType } from '../types'

type ProjectSort = 'order' | 'date-desc' | 'date-asc' | 'name-asc' | 'name-desc'
type ViewMode = 'grid' | 'list'
const PAGE_SIZE = 4

// ── Priority styles ───────────────────────────────────────────
const PRIORITY_STRIPE: Record<string, string> = {
  high:   'bg-rose-500',
  medium: 'bg-amber-400',
  low:    'bg-emerald-400',
}
const PRIORITY_ICON: Record<string, string> = {
  high:   'bg-rose-50 dark:bg-rose-950/30 text-rose-500',
  medium: 'bg-amber-50 dark:bg-amber-950/30 text-amber-500',
  low:    'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-500',
}
const PRIORITY_BADGE: Record<string, string> = {
  high:   'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400',
  medium: 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400',
  low:    'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400',
}

// ── Shared card action props ──────────────────────────────────
interface CardProps {
  project: Project
  users: UserType[]
  onNavigate: () => void
  onEdit: () => void
  onDelete: () => void
  confirmDeleteId: string | null
  onConfirmDelete: () => void
  onCancelDelete: () => void
  isDragOverlay?: boolean
}

// ── Grid card ─────────────────────────────────────────────────
function ProjectGridCard({ project: p, users, onNavigate, onEdit, onDelete, confirmDeleteId, onConfirmDelete, onCancelDelete, isDragOverlay = false }: CardProps) {
  const pri = p.priority ?? 'medium'
  const assignee = users.find(u => u.id === p.assignee_id)
  const confirming = confirmDeleteId === p.id
  const isOverdue = p.due_date ? new Date(p.due_date + 'T00:00:00') < new Date() : false

  return (
    <div className={`group relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden transition-all duration-300 ${
      isDragOverlay ? 'shadow-2xl scale-[1.03] rotate-1 ring-2 ring-indigo-500/30' : 'shadow-sm hover:shadow-xl hover:-translate-y-0.5'
    }`}>
      <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${PRIORITY_STRIPE[pri]}`} />
      <div className="pl-4 pr-4 pt-3.5 pb-4">
        {/* Top row */}
        <div className="flex items-center justify-between mb-3">
          <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${PRIORITY_BADGE[pri]}`}>{pri}</span>
          <div className="flex items-center gap-0.5">
            {confirming ? (
              <div className="flex items-center gap-1.5 animate-in fade-in duration-150">
                <span className="text-[10px] font-black text-slate-500">Delete?</span>
                <button type="button" onClick={e => { e.stopPropagation(); onConfirmDelete() }} className="px-2 py-1 text-[10px] font-black bg-rose-500 text-white rounded-lg hover:bg-rose-600 transition-colors">Yes</button>
                <button type="button" onClick={e => { e.stopPropagation(); onCancelDelete() }} className="px-2 py-1 text-[10px] font-black bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">No</button>
              </div>
            ) : (
              <>
                <button type="button" onClick={e => { e.stopPropagation(); onEdit() }} className="sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition-all"><Edit3 size={13} /></button>
                <button type="button" onClick={e => { e.stopPropagation(); onDelete() }} className="sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all"><Trash2 size={13} /></button>
              </>
            )}
          </div>
        </div>
        {/* Icon + name */}
        <div className="flex items-start gap-3 mb-2.5 cursor-pointer" onClick={onNavigate}>
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 group-hover:scale-110 ${PRIORITY_ICON[pri]}`}>
            <Briefcase size={16} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-black tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1 leading-snug">{p.name}</h3>
            <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed mt-0.5">{p.description ?? 'No description.'}</p>
          </div>
        </div>
        {/* Chips */}
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {assignee && (
            <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"><User size={9} />{assignee.name}</span>
          )}
          {p.due_date && (
            <span className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${isOverdue ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
              <CalendarDays size={9} />
              {new Date(p.due_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          )}
        </div>
        {/* Footer */}
        <div className="pt-2.5 border-t border-slate-50 dark:border-slate-800 flex items-center justify-between cursor-pointer" onClick={onNavigate}>
          <span className="text-[9px] font-black uppercase text-slate-400 tracking-widest">
            {new Date(p.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
          <ChevronRight size={14} className="text-indigo-400 group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
    </div>
  )
}

// ── List row ──────────────────────────────────────────────────
function ProjectListRow({ project: p, users, onNavigate, onEdit, onDelete, confirmDeleteId, onConfirmDelete, onCancelDelete, isDragOverlay = false }: CardProps) {
  const pri = p.priority ?? 'medium'
  const assignee = users.find(u => u.id === p.assignee_id)
  const confirming = confirmDeleteId === p.id
  const isOverdue = p.due_date ? new Date(p.due_date + 'T00:00:00') < new Date() : false

  return (
    <div className={`group relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden transition-all duration-200 ${
      isDragOverlay ? 'shadow-2xl scale-[1.02] ring-2 ring-indigo-500/30' : 'shadow-sm hover:shadow-md'
    }`}>
      {/* Priority stripe */}
      <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${PRIORITY_STRIPE[pri]}`} />

      <div className="pl-4 pr-3 py-3 flex items-center gap-3">
        {/* Icon */}
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${PRIORITY_ICON[pri]}`}>
          <Briefcase size={14} />
        </div>

        {/* Main info */}
        <div className="flex-1 min-w-0 cursor-pointer" onClick={onNavigate}>
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-black tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
              {p.name}
            </h3>
            <span className={`text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full shrink-0 ${PRIORITY_BADGE[pri]}`}>{pri}</span>
          </div>
          <p className="text-slate-400 text-[11px] truncate mt-0.5 hidden sm:block">{p.description ?? 'No description.'}</p>
        </div>

        {/* Meta chips — hidden on small mobile, shown sm+ */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          {assignee && (
            <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 whitespace-nowrap">
              <User size={9} />{assignee.name}
            </span>
          )}
          {p.due_date && (
            <span className={`flex items-center gap-1 text-[10px] font-bold px-2 py-1 rounded-full whitespace-nowrap ${isOverdue ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-500' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'}`}>
              <CalendarDays size={9} />
              {new Date(p.due_date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-0.5 shrink-0">
          {confirming ? (
            <div className="flex items-center gap-1.5 animate-in fade-in duration-150">
              <span className="text-[10px] font-black text-slate-500 hidden sm:inline">Delete?</span>
              <button type="button" onClick={e => { e.stopPropagation(); onConfirmDelete() }} className="px-2 py-1 text-[10px] font-black bg-rose-500 text-white rounded-lg hover:bg-rose-600 transition-colors">Yes</button>
              <button type="button" onClick={e => { e.stopPropagation(); onCancelDelete() }} className="px-2 py-1 text-[10px] font-black bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg transition-colors">No</button>
            </div>
          ) : (
            <>
              <button type="button" onClick={e => { e.stopPropagation(); onEdit() }} className="sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition-all"><Edit3 size={13} /></button>
              <button type="button" onClick={e => { e.stopPropagation(); onDelete() }} className="sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-all"><Trash2 size={13} /></button>
            </>
          )}
          <button type="button" onClick={onNavigate} className="p-1.5 rounded-lg text-indigo-400 hover:text-indigo-600 transition-colors">
            <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Sortable wrappers ─────────────────────────────────────────
function SortableGridCard(props: CardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.project.id })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`relative group/wrap ${isDragging ? 'opacity-30' : ''}`}>
      <div {...attributes} {...listeners} onClick={e => e.stopPropagation()} className="absolute top-3 left-3.5 z-10 cursor-grab active:cursor-grabbing p-0.5 rounded opacity-0 group-hover/wrap:opacity-100 transition-opacity touch-none">
        <GripVertical size={13} className="text-slate-300 dark:text-slate-600" />
      </div>
      <ProjectGridCard {...props} />
    </div>
  )
}

function SortableListRow(props: CardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.project.id })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`relative group/wrap flex items-center gap-1 ${isDragging ? 'opacity-30' : ''}`}>
      <div {...attributes} {...listeners} onClick={e => e.stopPropagation()} className="cursor-grab active:cursor-grabbing p-1.5 rounded-lg opacity-0 group-hover/wrap:opacity-100 transition-opacity touch-none shrink-0">
        <GripVertical size={13} className="text-slate-400" />
      </div>
      <div className="flex-1 min-w-0">
        <ProjectListRow {...props} />
      </div>
    </div>
  )
}

// ── Project form modal ────────────────────────────────────────
interface ModalProps {
  initialData?: Project | null
  users: UserType[]
  saving: boolean
  onClose: () => void
  onSave: (data: { name: string; description: string; priority: TaskPriority; assignee_id: string; due_date: string }) => void
}

function ProjectFormModal({ initialData, users, saving, onClose, onSave }: ModalProps) {
  const [name, setName] = useState(initialData?.name ?? '')
  const [description, setDescription] = useState(initialData?.description ?? '')
  const [priority, setPriority] = useState<TaskPriority>(initialData?.priority ?? 'medium')
  const [assigneeId, setAssigneeId] = useState(initialData?.assignee_id ?? '')
  const [dueDate, setDueDate] = useState(initialData?.due_date ?? '')

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xl animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-200 relative">
        <button type="button" onClick={onClose} className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
          <X size={16} />
        </button>
        <h2 className="text-xl font-black mb-5 tracking-tighter">{initialData ? 'Edit Project' : 'New Project'}</h2>
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Project Name</label>
            <input autoFocus value={name} onChange={e => setName(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 font-bold text-sm outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all" placeholder="e.g. Project Alpha" />
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Description</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-4 font-medium text-sm resize-none outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400 transition-all" placeholder="Describe the project goals…" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Priority</label>
              <Select value={priority} onChange={v => setPriority(v as TaskPriority)} options={[{ value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' }]} />
            </div>
            <div className="space-y-1">
              <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Assignee</label>
              <Select value={assigneeId} onChange={setAssigneeId} placeholder="Unassigned" options={[{ value: '', label: 'Unassigned' }, ...users.map(u => ({ value: u.id, label: u.name }))]} />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-1">Due Date</label>
            <DatePicker value={dueDate} onChange={setDueDate} placeholder="Pick a date" />
          </div>
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="flex-1 py-3 font-black text-slate-400 hover:text-slate-600 transition-colors text-sm">Cancel</button>
            <button type="button" disabled={saving || !name.trim()} onClick={() => onSave({ name: name.trim(), description: description.trim(), priority, assignee_id: assigneeId, due_date: dueDate })} className="flex-1 bg-slate-900 dark:bg-white dark:text-slate-900 text-white py-3 rounded-xl font-black active:scale-95 shadow-xl disabled:opacity-60 flex items-center justify-center gap-2 transition-all text-sm">
              {saving ? <Loader2 className="animate-spin" size={15} /> : initialData ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────
export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<UserType[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<ProjectSort>('order')
  const [page, setPage] = useState(1)
  const [viewMode, setViewMode] = useState<ViewMode>(
    () => (localStorage.getItem('tf_project_view') as ViewMode | null) ?? 'grid',
  )

  const [showModal, setShowModal] = useState(false)
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)

  const { user } = useAuth()
  const { addToast } = useToast()
  const navigate = useNavigate()
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  useEffect(() => {
    Promise.all([mockApi.getProjects(), mockApi.getUsers()])
      .then(([p, u]) => { setProjects(p); setUsers(u) })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    document.body.style.overflow = showModal ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [showModal])

  const switchView = (v: ViewMode) => {
    setViewMode(v)
    localStorage.setItem('tf_project_view', v)
  }

  // ── Derived list ─────────────────────────────────────────────
  const displayed = useMemo(() => {
    const q = search.trim().toLowerCase()
    let result = q
      ? projects.filter(p => p.name.toLowerCase().includes(q) || (p.description ?? '').toLowerCase().includes(q))
      : [...projects]
    switch (sort) {
      case 'date-asc':  result.sort((a, b) => a.created_at.localeCompare(b.created_at)); break
      case 'date-desc': result.sort((a, b) => b.created_at.localeCompare(a.created_at)); break
      case 'name-asc':  result.sort((a, b) => a.name.localeCompare(b.name)); break
      case 'name-desc': result.sort((a, b) => b.name.localeCompare(a.name)); break
      default: break
    }
    return result
  }, [projects, search, sort])

  const totalPages = Math.ceil(displayed.length / PAGE_SIZE)
  const pageSlice = displayed.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const handleSearch = (val: string) => { setSearch(val); setPage(1) }
  const handleSort = (val: ProjectSort) => { setSort(val); setPage(1) }

  // ── DnD ──────────────────────────────────────────────────────
  const handleDragStart = (e: DragStartEvent) => setActiveId(e.active.id as string)

  const handleDragEnd = (e: DragEndEvent) => {
    setActiveId(null)
    const { active, over } = e
    if (!over || active.id === over.id) return
    const oldIdx = displayed.findIndex(p => p.id === active.id)
    const newIdx = displayed.findIndex(p => p.id === over.id)
    const newDisplayed = arrayMove(displayed, oldIdx, newIdx)
    const displayedSet = new Set(newDisplayed.map(p => p.id))
    const rest = projects.filter(p => !displayedSet.has(p.id))
    const newProjects = [...newDisplayed, ...rest]
    setProjects(newProjects)
    setSort('order')
    void mockApi.reorderProjects(newProjects.map(p => p.id))
  }

  // ── CRUD ─────────────────────────────────────────────────────
  const openCreate = () => { setEditingProject(null); setShowModal(true) }
  const openEdit = (p: Project) => { setEditingProject(p); setShowModal(true) }
  const closeModal = () => { setShowModal(false); setEditingProject(null) }

  const saveProject = async (data: { name: string; description: string; priority: TaskPriority; assignee_id: string; due_date: string }) => {
    setSaving(true)
    try {
      if (editingProject) {
        const updated = await mockApi.updateProject(editingProject.id, { name: data.name, description: data.description || undefined, priority: data.priority, assignee_id: data.assignee_id || null, due_date: data.due_date || null })
        setProjects(prev => prev.map(p => p.id === updated.id ? updated : p))
        addToast('Project updated', 'success')
      } else {
        const created = await mockApi.createProject({ name: data.name, description: data.description || undefined, priority: data.priority, assignee_id: data.assignee_id || null, due_date: data.due_date || null }, user!.id)
        setProjects(prev => [created, ...prev])
        addToast('Project created', 'success')
      }
      closeModal()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : 'Failed to save project', 'error')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!confirmDeleteId) return
    try {
      await mockApi.deleteProject(confirmDeleteId)
      setProjects(prev => prev.filter(p => p.id !== confirmDeleteId))
      addToast('Project deleted', 'success')
    } catch {
      addToast('Failed to delete project', 'error')
    } finally {
      setConfirmDeleteId(null)
    }
  }

  const sharedCardProps = (p: Project) => ({
    project: p,
    users,
    onNavigate: () => navigate(`/projects/${p.id}`),
    onEdit: () => openEdit(p),
    onDelete: () => setConfirmDeleteId(p.id),
    confirmDeleteId,
    onConfirmDelete: confirmDelete,
    onCancelDelete: () => setConfirmDeleteId(null),
  })

  const activeProject = activeId ? projects.find(p => p.id === activeId) : null

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-48 gap-4">
        <Loader2 className="animate-spin text-indigo-600" size={48} />
        <span className="text-[10px] font-black uppercase text-slate-400 tracking-[0.3em]">Loading Projects…</span>
      </div>
    )
  }

  return (
    <div className="animate-in fade-in duration-700">
      {/* ── Header ───────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-4xl sm:text-6xl font-black tracking-tighter mb-1 text-slate-900 dark:text-white">Projects</h1>
          <p className="text-slate-500 font-medium italic text-sm">Your operational hubs</p>
        </div>
        <button type="button" onClick={openCreate} className="flex items-center gap-2 px-6 py-3.5 bg-indigo-600 text-white rounded-2xl font-black shadow-xl hover:bg-indigo-700 transition-all active:scale-95 self-start sm:self-auto text-sm">
          <Plus size={18} />
          New Project
        </button>
      </div>

      {/* ── Toolbar: Search + Sort + View toggle ─────────────── */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={15} />
          <input
            value={search}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Search projects…"
            className="w-full pl-11 pr-10 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-sm font-medium outline-none focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-900/50 transition-all placeholder:text-slate-400"
          />
          {search && (
            <button onClick={() => handleSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 transition-colors">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Sort */}
        <Select
          value={sort}
          onChange={v => handleSort(v as ProjectSort)}
          className="shrink-0 w-full sm:w-44"
          options={[
            { value: 'order',     label: 'Custom Order' },
            { value: 'date-desc', label: 'Newest First' },
            { value: 'date-asc',  label: 'Oldest First' },
            { value: 'name-asc',  label: 'Name A → Z' },
            { value: 'name-desc', label: 'Name Z → A' },
          ]}
        />

        {/* View toggle */}
        <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-1 gap-1 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => switchView('grid')}
            title="Grid view"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all ${
              viewMode === 'grid'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <LayoutGrid size={14} />
            <span className="hidden sm:inline">Grid</span>
          </button>
          <button
            type="button"
            onClick={() => switchView('list')}
            title="List view"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black transition-all ${
              viewMode === 'list'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <List size={14} />
            <span className="hidden sm:inline">List</span>
          </button>
        </div>
      </div>

      {/* ── Summary ───────────────────────────────────────────── */}
      {projects.length > 0 && (
        <div className="flex items-center justify-between mb-4 px-1">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">
            {displayed.length} project{displayed.length !== 1 ? 's' : ''}{search && ` for "${search}"`}
          </span>
          {totalPages > 1 && (
            <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Page {page} / {totalPages}</span>
          )}
        </div>
      )}

      {/* ── Content ───────────────────────────────────────────── */}
      {projects.length === 0 ? (
        <div className="py-32 text-center bg-white dark:bg-slate-900 rounded-[3.5rem] border-2 border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center animate-in fade-in duration-500">
          <Briefcase className="mx-auto text-slate-200 dark:text-slate-700 mb-6" size={60} />
          <h4 className="text-2xl sm:text-3xl font-black mb-3 text-slate-700 dark:text-slate-300">No Projects Yet</h4>
          <p className="text-slate-400 italic mb-8 text-sm">Create your first project to start tracking tasks.</p>
          <button onClick={openCreate} className="flex items-center gap-2 px-6 py-3.5 bg-indigo-600 text-white rounded-2xl font-black hover:bg-indigo-700 transition-all active:scale-95 text-sm"><Plus size={16} />Create Project</button>
        </div>
      ) : pageSlice.length === 0 ? (
        <div className="py-24 text-center bg-white dark:bg-slate-900 rounded-[3rem] border-2 border-dashed border-slate-200 dark:border-slate-800 flex flex-col items-center animate-in fade-in duration-500">
          <Search className="text-slate-200 dark:text-slate-700 mb-4" size={48} />
          <h4 className="text-xl font-black mb-2 text-slate-600 dark:text-slate-400">No results for "{search}"</h4>
          <button onClick={() => handleSearch('')} className="text-indigo-600 dark:text-indigo-400 text-sm font-black hover:underline mt-1">Clear search</button>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={pageSlice.map(p => p.id)}
            strategy={viewMode === 'grid' ? rectSortingStrategy : verticalListSortingStrategy}
          >
            {viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {pageSlice.map(p => <SortableGridCard key={p.id} {...sharedCardProps(p)} />)}
              </div>
            ) : (
              <div className="space-y-2">
                {pageSlice.map(p => <SortableListRow key={p.id} {...sharedCardProps(p)} />)}
              </div>
            )}
          </SortableContext>

          <DragOverlay>
            {activeProject && viewMode === 'grid' && (
              <ProjectGridCard {...sharedCardProps(activeProject)} isDragOverlay />
            )}
            {activeProject && viewMode === 'list' && (
              <ProjectListRow {...sharedCardProps(activeProject)} isDragOverlay />
            )}
          </DragOverlay>
        </DndContext>
      )}

      {/* ── Pagination ────────────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-10 flex-wrap">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-95 shadow-sm">
            <ChevronLeft size={18} />
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(n => (
            <button key={n} onClick={() => setPage(n)} className={`w-10 h-10 rounded-xl text-sm font-black transition-all shadow-sm ${page === n ? 'bg-indigo-600 text-white shadow-indigo-200 dark:shadow-indigo-900/50' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>{n}</button>
          ))}
          <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all active:scale-95 shadow-sm">
            <ChevronRight size={18} />
          </button>
        </div>
      )}

      {/* ── Modal ────────────────────────────────────────────── */}
      {showModal && (
        <ProjectFormModal initialData={editingProject} users={users} saving={saving} onClose={closeModal} onSave={saveProject} />
      )}
    </div>
  )
}
