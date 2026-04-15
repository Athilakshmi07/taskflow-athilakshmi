import { useEffect, useRef, useState } from 'react'
import type { Task } from '../types'

export type RealtimeEvent =
  | { type: 'task.created'; task: Task }
  | { type: 'task.updated'; task: Task }
  | { type: 'task.deleted'; taskId: string }

export type ConnectionType = 'websocket' | 'broadcast' | 'disconnected'

interface UseRealtimeOptions {
  projectId: string
  onEvent: (event: RealtimeEvent) => void
  /**
   * Optional WebSocket URL. When omitted the hook uses BroadcastChannel only
   * (no console errors). Pass a real ws:// URL when a backend is available.
   */
  wsUrl?: string
}

export function useRealtime({
  projectId,
  onEvent,
  wsUrl,
}: UseRealtimeOptions) {
  const [connectionType, setConnectionType] = useState<ConnectionType>('disconnected')
  const onEventRef = useRef(onEvent)
  onEventRef.current = onEvent

  useEffect(() => {
    if (!projectId) return

    let ws: WebSocket | null = null
    let bc: BroadcastChannel | null = null
    let wsTimeoutId: ReturnType<typeof setTimeout>
    let cancelled = false

    const setupBroadcastChannel = () => {
      if (cancelled) return
      try {
        bc = new BroadcastChannel(`taskflow:${projectId}`)
        bc.onmessage = (e: MessageEvent<RealtimeEvent>) => {
          if (!cancelled) onEventRef.current(e.data)
        }
        setConnectionType('broadcast')
      } catch {
        setConnectionType('disconnected')
      }
    }

    if (wsUrl) {
      // Only attempt WebSocket when a real server URL is explicitly provided
      try {
        ws = new WebSocket(wsUrl)

        wsTimeoutId = setTimeout(() => {
          if (ws && ws.readyState !== WebSocket.OPEN) {
            ws.close()
            ws = null
            setupBroadcastChannel()
          }
        }, 3000)

        ws.onopen = () => {
          clearTimeout(wsTimeoutId)
          if (!cancelled) setConnectionType('websocket')
        }

        ws.onmessage = (e: MessageEvent<string>) => {
          if (!cancelled) {
            try {
              onEventRef.current(JSON.parse(e.data) as RealtimeEvent)
            } catch {
              /* ignore malformed messages */
            }
          }
        }

        ws.onerror = () => {
          clearTimeout(wsTimeoutId)
          ws = null
          setupBroadcastChannel()
        }

        ws.onclose = () => {
          if (!cancelled) {
            setConnectionType(prev => (prev === 'websocket' ? 'disconnected' : prev))
          }
        }
      } catch {
        setupBroadcastChannel()
      }
    } else {
      // No backend configured — use BroadcastChannel for cross-tab sync
      setupBroadcastChannel()
    }

    return () => {
      cancelled = true
      clearTimeout(wsTimeoutId)
      ws?.close()
      bc?.close()
    }
  }, [projectId, wsUrl])

  return { connectionType }
}
