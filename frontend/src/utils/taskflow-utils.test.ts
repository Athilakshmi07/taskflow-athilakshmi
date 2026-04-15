import { describe, expect, it } from 'vitest'
import { computeProjectStats, paginate } from './taskflow-utils'

// ── paginate ──────────────────────────────────────────────────────

describe('paginate', () => {
  it('returns the requested page slice', () => {
    expect(paginate([1, 2, 3, 4, 5, 6, 7], 2, 3)).toEqual([4, 5, 6])
  })

  it('guards invalid page and pageSize values', () => {
    expect(paginate([1, 2, 3], 0, 0)).toEqual([1])
  })

  it('returns empty array for a page beyond the data', () => {
    expect(paginate([1, 2, 3], 5, 3)).toEqual([])
  })

  it('handles single-item array on page 1', () => {
    expect(paginate(['only'], 1, 10)).toEqual(['only'])
  })

  it('returns an empty array for an empty input', () => {
    expect(paginate([], 1, 5)).toEqual([])
  })
})

// ── computeProjectStats ───────────────────────────────────────────

describe('computeProjectStats', () => {
  it('returns status and assignee aggregations', () => {
    const stats = computeProjectStats([
      { id: '1', status: 'todo', assignee_id: 'u1' },
      { id: '2', status: 'in_progress', assignee_id: 'u1' },
      { id: '3', status: 'done', assignee_id: 'u2' },
      { id: '4', status: 'done', assignee_id: null },
    ])

    expect(stats.total).toBe(4)
    expect(stats.byStatus).toEqual({ todo: 1, in_progress: 1, done: 2 })
    expect(stats.byAssignee).toEqual({ u1: 2, u2: 1 })
    expect(stats.completionPercent).toBe(50)
  })

  it('returns 0% completion and zero counts for an empty task list', () => {
    const stats = computeProjectStats([])
    expect(stats.total).toBe(0)
    expect(stats.completionPercent).toBe(0)
    expect(stats.byStatus).toEqual({ todo: 0, in_progress: 0, done: 0 })
    expect(stats.byAssignee).toEqual({})
  })

  it('excludes null and undefined assignee_id from byAssignee', () => {
    const stats = computeProjectStats([
      { id: '1', status: 'todo', assignee_id: null },
      { id: '2', status: 'done', assignee_id: undefined },
    ])
    expect(stats.byAssignee).toEqual({})
  })

  it('returns 100% when all tasks are done', () => {
    const stats = computeProjectStats([
      { id: '1', status: 'done', assignee_id: 'u1' },
      { id: '2', status: 'done', assignee_id: 'u1' },
    ])
    expect(stats.completionPercent).toBe(100)
  })

  it('rounds completion percent correctly', () => {
    // 1 of 3 done = 33.33% → rounded to 33
    const stats = computeProjectStats([
      { id: '1', status: 'done', assignee_id: null },
      { id: '2', status: 'todo', assignee_id: null },
      { id: '3', status: 'todo', assignee_id: null },
    ])
    expect(stats.completionPercent).toBe(33)
  })
})
