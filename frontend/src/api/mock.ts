import type { Project, ProjectDetail, Task, TaskPriority, TaskStatus, User } from '../types'

type BroadcastEvent =
  | { type: 'task.created'; task: Task }
  | { type: 'task.updated'; task: Task }
  | { type: 'task.deleted'; taskId: string }

const broadcast = (projectId: string, event: BroadcastEvent) => {
  try {
    const ch = new BroadcastChannel(`taskflow:${projectId}`)
    ch.postMessage(event)
    ch.close()
  } catch {
    /* BroadcastChannel unavailable */
  }
}

interface StoredUser extends User {
  passwordHash: string
}

const mockHash = (str: string): string => {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i)
    hash = hash & hash
  }
  return hash.toString(16)
}

const delay = (ms = 600) => new Promise<void>(res => setTimeout(res, ms))
const getStorage = <T>(key: string): T[] => JSON.parse(localStorage.getItem(key) ?? '[]')
const saveStorage = (key: string, data: unknown) => localStorage.setItem(key, JSON.stringify(data))

export const initDb = () => {
  if (localStorage.getItem('tf_db_v3')) return
  // Clear any previous version data
  ;['tf_db_initialized', 'tf_db_v2', 'tf_users', 'tf_projects', 'tf_tasks', 'tf_token', 'tf_user'].forEach(k =>
    localStorage.removeItem(k),
  )
  const now = new Date().toISOString()
  const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString()
  const seedUser: StoredUser = {
    id: 'u-1',
    name: 'Jane Doe',
    email: 'jane@example.com',
    passwordHash: mockHash('password123'),
  }
  saveStorage('tf_users', [seedUser])
  saveStorage('tf_projects', [
    { id: 'p-1', name: 'TaskFlow Core Redesign', description: 'Architecture migration and component library rebuild.',    owner_id: 'u-1', created_at: ago(10), priority: 'high',   assignee_id: 'u-1', due_date: '2026-05-01', order: 0 },
    { id: 'p-2', name: 'Marketing Website',       description: 'Brand overhaul with modern UX/UI improvements.',          owner_id: 'u-1', created_at: ago(8),  priority: 'medium', assignee_id: 'u-1', due_date: '2026-06-15', order: 1 },
    { id: 'p-3', name: 'Mobile App',              description: 'Cross-platform iOS and Android app with React Native.',   owner_id: 'u-1', created_at: ago(6),  priority: 'high',   assignee_id: 'u-1', due_date: '2026-07-30', order: 2 },
    { id: 'p-4', name: 'Analytics Dashboard',     description: 'Real-time data visualisation and reporting platform.',    owner_id: 'u-1', created_at: ago(4),  priority: 'medium', assignee_id: 'u-1', due_date: '2026-08-20', order: 3 },
    { id: 'p-5', name: 'API Gateway',             description: 'Centralised gateway for authentication and rate limiting.', owner_id: 'u-1', created_at: ago(2), priority: 'low',    assignee_id: 'u-1', due_date: '2026-09-10', order: 4 },
    { id: 'p-6', name: 'DevOps Automation',       description: 'CI/CD pipelines, infra-as-code and monitoring setup.',    owner_id: 'u-1', created_at: now,     priority: 'low',    assignee_id: 'u-1', due_date: '2026-10-01', order: 5 },
  ])
  saveStorage('tf_tasks', [
    // p-1 — 7 tasks
    { id: 't-1',  title: 'Database Schema Design',       status: 'done',        priority: 'high',   project_id: 'p-1', assignee_id: 'u-1', due_date: '2026-01-10', created_at: ago(9), updated_at: ago(9), order: 0 },
    { id: 't-2',  title: 'API Integration Layer',        status: 'in_progress', priority: 'high',   project_id: 'p-1', assignee_id: 'u-1', due_date: '2026-01-20', created_at: ago(8), updated_at: ago(8), order: 1 },
    { id: 't-3',  title: 'Component Library Setup',      status: 'todo',        priority: 'medium', project_id: 'p-1', assignee_id: 'u-1', due_date: '2026-02-01', created_at: ago(7), updated_at: ago(7), order: 2 },
    { id: 't-4',  title: 'Auth Module',                  status: 'in_progress', priority: 'high',   project_id: 'p-1', assignee_id: 'u-1', due_date: '2026-01-15', created_at: ago(6), updated_at: ago(6), order: 3 },
    { id: 't-5',  title: 'Testing Suite',                status: 'todo',        priority: 'low',    project_id: 'p-1', assignee_id: 'u-1', due_date: '2026-02-10', created_at: ago(5), updated_at: ago(5), order: 4 },
    { id: 't-6',  title: 'CI/CD Pipeline',               status: 'todo',        priority: 'medium', project_id: 'p-1', assignee_id: 'u-1', due_date: '2026-02-15', created_at: ago(4), updated_at: ago(4), order: 5 },
    { id: 't-7',  title: 'Performance Optimisation',     status: 'todo',        priority: 'medium', project_id: 'p-1', assignee_id: 'u-1', due_date: '2026-03-01', created_at: ago(3), updated_at: ago(3), order: 6 },
    // p-2 — 5 tasks
    { id: 't-8',  title: 'Brand Identity Guidelines',    status: 'done',        priority: 'high',   project_id: 'p-2', assignee_id: 'u-1', due_date: '2026-01-12', created_at: ago(7), updated_at: ago(7), order: 0 },
    { id: 't-9',  title: 'Landing Page Redesign',        status: 'in_progress', priority: 'high',   project_id: 'p-2', assignee_id: 'u-1', due_date: '2026-01-25', created_at: ago(6), updated_at: ago(6), order: 1 },
    { id: 't-10', title: 'SEO Audit and Fixes',          status: 'todo',        priority: 'medium', project_id: 'p-2', assignee_id: 'u-1', due_date: '2026-02-05', created_at: ago(5), updated_at: ago(5), order: 2 },
    { id: 't-11', title: 'Blog Section Development',     status: 'todo',        priority: 'low',    project_id: 'p-2', assignee_id: 'u-1', due_date: '2026-02-20', created_at: ago(4), updated_at: ago(4), order: 3 },
    { id: 't-12', title: 'Analytics Integration',        status: 'todo',        priority: 'medium', project_id: 'p-2', assignee_id: 'u-1', due_date: '2026-03-01', created_at: ago(3), updated_at: ago(3), order: 4 },
    // p-3 — 4 tasks
    { id: 't-13', title: 'UI Wireframes',                status: 'done',        priority: 'high',   project_id: 'p-3', assignee_id: 'u-1', due_date: '2026-01-18', created_at: ago(5), updated_at: ago(5), order: 0 },
    { id: 't-14', title: 'Push Notification Service',    status: 'in_progress', priority: 'high',   project_id: 'p-3', assignee_id: 'u-1', due_date: '2026-02-01', created_at: ago(4), updated_at: ago(4), order: 1 },
    { id: 't-15', title: 'Offline Mode Support',         status: 'todo',        priority: 'medium', project_id: 'p-3', assignee_id: 'u-1', due_date: '2026-02-15', created_at: ago(3), updated_at: ago(3), order: 2 },
    { id: 't-16', title: 'App Store Submission',         status: 'todo',        priority: 'low',    project_id: 'p-3', assignee_id: 'u-1', due_date: '2026-03-10', created_at: ago(2), updated_at: ago(2), order: 3 },
  ])
  localStorage.setItem('tf_db_v3', 'true')
}

export const mockApi = {
  login: async (email: string, password: string): Promise<{ token: string; user: User }> => {
    await delay(800)
    const users = getStorage<StoredUser>('tf_users')
    const user = users.find(u => u.email === email && u.passwordHash === mockHash(password))
    if (!user) throw new Error('Invalid email or password')
    const token = btoa(JSON.stringify({ sub: user.id, exp: Date.now() + 86400000 }))
    return { token, user: { id: user.id, name: user.name, email: user.email } }
  },

  register: async (name: string, email: string, password: string): Promise<{ token: string; user: User }> => {
    await delay(800)
    const users = getStorage<StoredUser>('tf_users')
    if (users.find(u => u.email === email)) throw new Error('Email already in use')
    const newUser: StoredUser = { id: crypto.randomUUID(), name, email, passwordHash: mockHash(password) }
    saveStorage('tf_users', [...users, newUser])
    const token = btoa(JSON.stringify({ sub: newUser.id, exp: Date.now() + 86400000 }))
    return { token, user: { id: newUser.id, name: newUser.name, email: newUser.email } }
  },

  getProjects: async (): Promise<Project[]> => {
    await delay(500)
    return [...getStorage<Project>('tf_projects')].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  },

  createProject: async (
    data: { name: string; description?: string; priority?: Project['priority']; assignee_id?: string | null; due_date?: string | null },
    ownerId: string,
  ): Promise<Project> => {
    await delay(500)
    const all = getStorage<Project>('tf_projects')
    const project: Project = {
      id: crypto.randomUUID(),
      name: data.name,
      description: data.description,
      owner_id: ownerId,
      created_at: new Date().toISOString(),
      priority: data.priority ?? 'medium',
      assignee_id: data.assignee_id ?? null,
      due_date: data.due_date ?? null,
      order: 0,
    }
    const reordered = [project, ...all].map((p, i) => ({ ...p, order: i }))
    saveStorage('tf_projects', reordered)
    return project
  },

  updateProject: async (
    id: string,
    data: Partial<Pick<Project, 'name' | 'description' | 'priority' | 'assignee_id' | 'due_date'>>,
  ): Promise<Project> => {
    await delay(400)
    const all = getStorage<Project>('tf_projects')
    const idx = all.findIndex(p => p.id === id)
    if (idx === -1) throw new Error('Project not found')
    all[idx] = { ...all[idx], ...data }
    saveStorage('tf_projects', all)
    return all[idx]
  },

  deleteProject: async (id: string): Promise<void> => {
    await delay(400)
    saveStorage('tf_projects', getStorage<Project>('tf_projects').filter(p => p.id !== id))
    saveStorage('tf_tasks', getStorage<Task>('tf_tasks').filter(t => t.project_id !== id))
  },

  reorderProjects: async (orderedIds: string[]): Promise<void> => {
    await delay(200)
    const all = getStorage<Project>('tf_projects')
    const map = new Map(all.map(p => [p.id, p]))
    const reordered = orderedIds.map((id, i) => ({ ...map.get(id)!, order: i }))
    saveStorage('tf_projects', reordered)
  },

  getProjectDetail: async (id: string): Promise<ProjectDetail> => {
    await delay(500)
    const projects = getStorage<Project>('tf_projects')
    const project = projects.find(p => p.id === id)
    if (!project) throw new Error('Project not found')
    const tasks = getStorage<Task & { order: number }>('tf_tasks')
      .filter(t => t.project_id === id)
      .sort((a, b) => a.order - b.order)
    return { ...project, tasks }
  },

  createTask: async (projectId: string, data: Partial<Task>): Promise<Task> => {
    await delay(400)
    const allTasks = getStorage<Task>('tf_tasks')
    const task: Task & { order: number } = {
      id: crypto.randomUUID(),
      title: data.title ?? '',
      description: data.description,
      status: (data.status as TaskStatus) ?? 'todo',
      priority: (data.priority as TaskPriority) ?? 'medium',
      project_id: projectId,
      assignee_id: data.assignee_id,
      due_date: data.due_date,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      order: allTasks.length,
    }
    saveStorage('tf_tasks', [task, ...allTasks])
    broadcast(projectId, { type: 'task.created', task })
    return task
  },

  updateTask: async (taskId: string, data: Partial<Task>): Promise<Task> => {
    await delay(400)
    const tasks = getStorage<Task>('tf_tasks')
    const idx = tasks.findIndex(t => t.id === taskId)
    if (idx === -1) throw new Error('Task not found')
    const updated = { ...tasks[idx], ...data, updated_at: new Date().toISOString() }
    tasks[idx] = updated
    saveStorage('tf_tasks', tasks)
    broadcast(updated.project_id, { type: 'task.updated', task: updated })
    return updated
  },

  deleteTask: async (taskId: string): Promise<void> => {
    await delay(300)
    const all = getStorage<Task>('tf_tasks')
    const target = all.find(t => t.id === taskId)
    saveStorage('tf_tasks', all.filter(t => t.id !== taskId))
    if (target) broadcast(target.project_id, { type: 'task.deleted', taskId })
  },

  getUsers: async (): Promise<User[]> => {
    await delay(200)
    return getStorage<StoredUser>('tf_users').map(({ id, name, email }) => ({ id, name, email }))
  },
}
