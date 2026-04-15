import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Clock, Edit3, GripVertical, Trash2, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Task, TaskStatus, User as UserType } from '../types'
import Badge from './Badge'

const COLUMNS: { id: TaskStatus; label: string; dot: string }[] = [
  { id: 'todo', label: 'To Do', dot: 'bg-slate-400' },
  { id: 'in_progress', label: 'In Progress', dot: 'bg-amber-400' },
  { id: 'done', label: 'Done', dot: 'bg-emerald-400' },
]

type ColumnItems = Record<TaskStatus, string[]>

function findContainer(items: ColumnItems, id: string): TaskStatus | null {
  for (const col of COLUMNS) {
    if (items[col.id].includes(id)) return col.id
  }
  return null
}

function toItems(tasks: Task[]): ColumnItems {
  return {
    todo: tasks.filter(t => t.status === 'todo').map(t => t.id),
    in_progress: tasks.filter(t => t.status === 'in_progress').map(t => t.id),
    done: tasks.filter(t => t.status === 'done').map(t => t.id),
  }
}

// ── TaskCard (pure display, no drag logic) ────────────────────────

interface CardProps {
  task: Task
  teamUsers: UserType[]
  isDragging?: boolean
  onEdit: (task: Task) => void
  onDelete: (taskId: string) => void
}

function TaskCard({ task, teamUsers, isDragging = false, onEdit, onDelete }: CardProps) {
  const assigneeName = teamUsers.find(u => u.id === task.assignee_id)?.name
  return (
    <div
      className={`bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-100 dark:border-slate-700 shadow-sm transition-all group/card select-none ${
        isDragging ? 'shadow-2xl rotate-1 ring-2 ring-indigo-400 scale-105' : 'hover:shadow-md'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <h4
          className={`text-sm font-black leading-snug tracking-tight flex-1 min-w-0 ${
            task.status === 'done'
              ? 'line-through text-slate-400 decoration-2'
              : 'text-slate-900 dark:text-white'
          }`}
        >
          {task.title}
        </h4>
        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover/card:opacity-100 transition-opacity">
          {task.status !== 'done' && (
            <button
              onClick={() => onEdit(task)}
              className="p-1.5 rounded-lg text-slate-300 hover:text-indigo-500 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
            >
              <Edit3 size={12} />
            </button>
          )}
          <button
            onClick={() => onDelete(task.id)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-red-500 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
      {task.description && (
        <p className="text-[11px] text-slate-400 dark:text-slate-500 mb-3 line-clamp-2 leading-relaxed">
          {task.description}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={task.priority}>{task.priority}</Badge>
        {task.due_date && (
          <span className="flex items-center gap-1 text-[9px] font-black text-slate-400 uppercase tracking-wider">
            <Clock size={9} />
            {task.due_date}
          </span>
        )}
        {assigneeName && (
          <span className="flex items-center gap-1 text-[9px] font-black text-indigo-500 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded-md uppercase tracking-wider">
            <User size={9} />
            {assigneeName.split(' ')[0]}
          </span>
        )}
      </div>
    </div>
  )
}

// ── SortableTaskCard ──────────────────────────────────────────────

function SortableTaskCard({ task, teamUsers, onEdit, onDelete }: Omit<CardProps, 'isDragging'>) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  })
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.25 : 1,
      }}
      {...attributes}
      className="relative group/grip"
    >
      {/* Grip handle */}
      <div
        {...listeners}
        className="absolute -left-1 top-1/2 -translate-y-1/2 z-10 p-1 rounded cursor-grab active:cursor-grabbing text-slate-200 dark:text-slate-600 hover:text-slate-400 transition-colors opacity-0 group-hover/grip:opacity-100"
      >
        <GripVertical size={14} />
      </div>
      <TaskCard task={task} teamUsers={teamUsers} onEdit={onEdit} onDelete={onDelete} />
    </div>
  )
}

// ── KanbanColumn ──────────────────────────────────────────────────

interface ColumnProps {
  column: (typeof COLUMNS)[number]
  taskIds: string[]
  tasks: Task[]
  teamUsers: UserType[]
  onEdit: (task: Task) => void
  onDelete: (taskId: string) => void
}

function KanbanColumn({ column, taskIds, tasks, teamUsers, onEdit, onDelete }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })
  const columnTasks = taskIds.map(id => tasks.find(t => t.id === id)).filter(Boolean) as Task[]

  return (
    <div className="flex flex-col">
      {/* Column header */}
      <div className="flex items-center gap-2 mb-4 px-1">
        <div className={`w-2 h-2 rounded-full shrink-0 ${column.dot}`} />
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
          {column.label}
        </h3>
        <span className="ml-auto text-[9px] font-black px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-md">
          {taskIds.length}
        </span>
      </div>

      {/* Drop zone */}
      <div
        ref={setNodeRef}
        className={`flex-1 min-h-64 rounded-[2rem] p-4 transition-colors duration-200 ${
          isOver
            ? 'bg-indigo-50/80 dark:bg-indigo-950/30 ring-2 ring-indigo-300 dark:ring-indigo-800'
            : 'bg-slate-50 dark:bg-slate-900/40'
        }`}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {columnTasks.length === 0 ? (
            <div className="h-full min-h-48 flex items-center justify-center">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 dark:text-slate-700">
                Drop here
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {columnTasks.map(task => (
                <SortableTaskCard
                  key={task.id}
                  task={task}
                  teamUsers={teamUsers}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          )}
        </SortableContext>
      </div>
    </div>
  )
}

// ── KanbanBoard (main export) ─────────────────────────────────────

interface KanbanBoardProps {
  tasks: Task[]
  teamUsers: UserType[]
  onStatusChange: (taskId: string, newStatus: TaskStatus) => void
  onEdit: (task: Task) => void
  onDelete: (taskId: string) => void
}

export default function KanbanBoard({
  tasks,
  teamUsers,
  onStatusChange,
  onEdit,
  onDelete,
}: KanbanBoardProps) {
  const [items, setItems] = useState<ColumnItems>(() => toItems(tasks))
  const [activeId, setActiveId] = useState<string | null>(null)
  const [activeOriginalContainer, setActiveOriginalContainer] = useState<TaskStatus | null>(null)

  // Sync items when tasks prop changes (CRUD + realtime updates)
  useEffect(() => {
    setItems(toItems(tasks))
  }, [tasks])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  )

  const activeTask = activeId ? (tasks.find(t => t.id === activeId) ?? null) : null

  const onDragStart = ({ active }: DragStartEvent) => {
    const id = active.id as string
    setActiveId(id)
    setActiveOriginalContainer(findContainer(items, id))
  }

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    const draggedId = active.id as string
    const overId = over.id as string

    const activeContainer = findContainer(items, draggedId)
    const overContainer =
      findContainer(items, overId) ?? (COLUMNS.find(c => c.id === overId)?.id ?? null)

    if (!activeContainer || !overContainer || activeContainer === overContainer) return

    setItems(prev => {
      const src = [...prev[activeContainer]]
      const dst = [...prev[overContainer]]
      const srcIdx = src.indexOf(draggedId)
      const dstIdx = dst.includes(overId) ? dst.indexOf(overId) : dst.length
      src.splice(srcIdx, 1)
      dst.splice(dstIdx, 0, draggedId)
      return { ...prev, [activeContainer]: src, [overContainer]: dst }
    })
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const draggedId = active.id as string
    const currentContainer = findContainer(items, draggedId)
    const origContainer = activeOriginalContainer

    setActiveId(null)
    setActiveOriginalContainer(null)

    if (!over || !currentContainer) return

    if (origContainer && currentContainer !== origContainer) {
      // Cross-column move: notify parent to update status + persist
      onStatusChange(draggedId, currentContainer)
    } else {
      // Same-column reorder
      const overId = over.id as string
      const activeIdx = items[currentContainer].indexOf(draggedId)
      const overIdx = items[currentContainer].indexOf(overId)
      if (overIdx !== -1 && activeIdx !== overIdx) {
        setItems(prev => ({
          ...prev,
          [currentContainer]: arrayMove(prev[currentContainer], activeIdx, overIdx),
        }))
      }
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {COLUMNS.map(col => (
          <KanbanColumn
            key={col.id}
            column={col}
            taskIds={items[col.id]}
            tasks={tasks}
            teamUsers={teamUsers}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask ? (
          <TaskCard
            task={activeTask}
            teamUsers={teamUsers}
            isDragging
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}
