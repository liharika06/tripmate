const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/api/health`)
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`)
  }
  return res.json()
}

export async function generatePlan(payload) {
  const res = await fetch(`${API_BASE}/api/plan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.message || data.detail || 'Could not generate travel plan.')
  }
  return data
}

/**
 * Streams real-time LangGraph agent updates via SSE (`POST /api/plan/stream`).
 * Automatically falls back to standard `POST /api/plan` if streaming is unavailable.
 */
export async function streamTravelPlan(payload, { onStart, onAgentUpdate, onComplete }) {
  const res = await fetch(`${API_BASE}/api/plan/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  if (!res.ok) {
    let message = 'Could not start travel planning workflow.'
    try {
      const errData = await res.json()
      message = errData.message || errData.detail || message
    } catch {
      // ignore parse errors
    }
    throw new Error(message)
  }

  if (!res.body) {
    const result = await generatePlan(payload)
    onComplete?.(result)
    return result
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let finalResult = null

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const events = buffer.split('\n\n')
    buffer = events.pop() || ''

    for (const rawEvent of events) {
      const lines = rawEvent.split('\n')
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const jsonStr = line.slice(6).trim()
        if (!jsonStr) continue
        try {
          const event = JSON.parse(jsonStr)
          if (event.type === 'start') {
            onStart?.(event)
          } else if (event.type === 'agent_update') {
            onAgentUpdate?.(event)
          } else if (event.type === 'complete') {
            finalResult = event.result
            onComplete?.(event.result)
          }
        } catch {
          // ignore malformed event chunks
        }
      }
    }
  }

  return finalResult
}

export async function sendChatFollowUp(threadId, message) {
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ thread_id: threadId, message }),
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.detail || data.message || 'Could not send follow-up message.')
  }
  return data
}

export async function fetchThread(threadId) {
  const res = await fetch(`${API_BASE}/api/threads/${encodeURIComponent(threadId)}`)
  if (!res.ok) {
    throw new Error('Saved thread could not be loaded.')
  }
  return res.json()
}
