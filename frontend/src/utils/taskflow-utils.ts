export interface TaskLike {
  id: string
  status: 'todo' | 'in_progress' | 'done'
  assignee_id?: string | null
}

export interface ProjectStats {
  total: number
  byStatus: Record<'todo' | 'in_progress' | 'done', number>
  byAssignee: Record<string, number>
  completionPercent: number
}

export function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const safePage = Math.max(1, page)
  const safePageSize = Math.max(1, pageSize)
  const start = (safePage - 1) * safePageSize
  return items.slice(start, start + safePageSize)
}

export function computeProjectStats(tasks: TaskLike[]): ProjectStats {
  const byStatus = { todo: 0, in_progress: 0, done: 0 }
  const byAssignee: Record<string, number> = {}

  tasks.forEach((task) => {
    byStatus[task.status] += 1
    if (task.assignee_id) {
      byAssignee[task.assignee_id] = (byAssignee[task.assignee_id] ?? 0) + 1
    }
  })

  const total = tasks.length
  const completionPercent = total ? Math.round((byStatus.done / total) * 100) : 0

  return { total, byStatus, byAssignee, completionPercent }
}
