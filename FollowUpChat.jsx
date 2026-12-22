import React, { useState } from 'react'
import { Bot, Loader2, Send, User } from 'lucide-react'
import { sendChatFollowUp } from '../services/api'

export default function FollowUpChat({ threadId, destination }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: `Hi! I have your ${destination} plan saved under thread \`${threadId}\`. Ask me anything — e.g., "Make Day 2 more relaxed", "Suggest vegetarian restaurants", or "How can I save ₹5,000?"`,
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const suggestions = [
    'How can I cut costs on this trip?',
    'Suggest peaceful sunset spots nearby',
    'Recommend vegetarian local food options',
    'What should I pack for this destination?',
  ]

  const handleSend = async (textToSend) => {
    const text = (textToSend ?? input).trim()
    if (!text || loading) return

    setMessages((prev) => [...prev, { role: 'user', content: text }])
    setInput('')
    setLoading(true)

    try {
      const res = await sendChatFollowUp(threadId, text)
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Sorry, I couldn't process that right now: ${err.message}`,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="glass-card rounded-3xl p-6 shadow-sm flex flex-col min-h-[500px]">
      <div className="border-b border-slate-200/70 pb-4 mb-4">
        <h2 className="text-xl font-bold text-navy-900 flex items-center gap-2">
          <Bot className="w-5 h-5 text-indigo-600" />
          Continue Planning Conversation
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Uses your saved LangGraph checkpoint (<span className="font-mono">{threadId}</span>).
        </p>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto max-h-[380px] pr-1 mb-4">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-2.5 ${
              msg.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-skybrand-500 to-indigo-600 text-white flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
            )}
            <div
              className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-navy-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-800 shadow-sm'
              }`}
            >
              {msg.content}
            </div>
            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-xl bg-slate-200 text-navy-800 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-500 pl-10">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500" />
            Thinking with your saved trip context...
          </div>
        )}
      </div>

      {/* Quick chips */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => handleSend(s)}
            className="text-xs px-3 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
          >
            {s}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleSend()
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask a follow-up question about your trip..."
          className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-skybrand-400/50 focus:border-skybrand-400"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-skybrand-500 to-indigo-600 disabled:opacity-50 hover:opacity-95 transition-opacity"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  )
}
