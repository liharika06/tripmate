import React from 'react'
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Compass,
  Hotel,
  Loader2,
  Plane,
  Sparkles,
  Wallet,
  XCircle,
} from 'lucide-react'
import { AGENT_PIPELINE } from '../data/destinations'

const ICONS = [Compass, Plane, Hotel, CalendarDays, Wallet, Sparkles]

export default function AgentProcessingScreen({
  destinationLabel = 'your trip',
  threadId = '',
  agentStates = {},
  activeNode = '',
}) {
  const completedCount = AGENT_PIPELINE.filter((a) => {
    const st = agentStates[a.node]?.status
    return st === 'completed' || st === 'warning' || st === 'error' || st === 'skipped'
  }).length
  const progress = Math.min(100, Math.round((completedCount / AGENT_PIPELINE.length) * 100))

  return (
    <div className="min-h-[85vh] bg-gradient-to-br from-navy-950 via-navy-900 to-indigo-950 text-white py-16 px-4 sm:px-6 relative overflow-hidden">
      {/* Glowing orbs */}
      <div className="absolute -top-24 left-1/4 w-96 h-96 bg-skybrand-500/20 rounded-full blur-3xl animate-pulse-soft pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-600/25 rounded-full blur-3xl animate-pulse-soft pointer-events-none" />

      <div className="relative z-10 max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-skybrand-300 text-xs font-bold uppercase tracking-wider mb-4">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-sunset-400" />
            LangGraph Multi-Agent Workflow Active
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Crafting Your Plan for{' '}
            <span className="text-gradient">{destinationLabel}</span>
          </h1>
          <p className="text-slate-300 mt-2 max-w-xl mx-auto text-sm sm:text-base">
            Six specialized AI agents are collaborating in real time to verify routes, research
            stays, design your itinerary, and balance your budget.
          </p>
          {threadId && (
            <p className="text-[11px] font-mono text-slate-400 mt-3">
              Thread ID: {threadId}
            </p>
          )}
        </div>

        {/* Progress Bar */}
        <div className="glass-dark rounded-2xl p-5 mb-8">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span className="text-slate-300">
              {completedCount} of {AGENT_PIPELINE.length} agents finished
            </span>
            <span className="text-skybrand-300">{progress}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-skybrand-400 via-indigo-400 to-sunset-400 transition-all duration-500"
              style={{ width: `${Math.max(progress, 8)}%` }}
            />
          </div>
        </div>

        {/* Agent Step Cards */}
        <div className="space-y-3.5">
          {AGENT_PIPELINE.map((agent, idx) => {
            const Icon = ICONS[idx] || Compass
            const info = agentStates[agent.node]
            const status = info?.status || (activeNode === agent.node ? 'running' : 'pending')

            const isDone = status === 'completed'
            const isWarn = status === 'warning' || status === 'skipped'
            const isError = status === 'error'
            const isRunning = status === 'running'

            return (
              <div
                key={agent.node}
                className={`rounded-2xl p-4 sm:p-5 border transition-all duration-300 flex items-start gap-4 ${
                  isRunning
                    ? 'bg-white/15 border-skybrand-400/70 shadow-glow'
                    : isDone
                      ? 'bg-white/10 border-emerald-400/35'
                      : isWarn
                        ? 'bg-white/10 border-amber-400/35'
                        : isError
                          ? 'bg-rose-500/10 border-rose-400/40'
                          : 'bg-white/5 border-white/10 opacity-70'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl bg-gradient-to-br ${agent.color} flex items-center justify-center shrink-0 shadow-lg ${
                    isRunning ? 'animate-pulse' : ''
                  }`}
                >
                  <Icon className="w-5 h-5 text-white" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="font-bold text-white text-sm sm:text-base">
                      {idx + 1}. {agent.name}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                        isDone
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : isWarn
                            ? 'bg-amber-500/20 text-amber-300'
                            : isError
                              ? 'bg-rose-500/20 text-rose-300'
                              : isRunning
                                ? 'bg-skybrand-500/25 text-skybrand-200'
                                : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {isRunning && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {isDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {isWarn && <AlertTriangle className="w-3.5 h-3.5" />}
                      {isError && <XCircle className="w-3.5 h-3.5" />}
                      <span className="capitalize">{status}</span>
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300 mt-1">
                    {info?.summary || agent.role}
                  </p>
                  {isRunning && (
                    <div className="mt-2.5 h-1.5 w-full rounded-full shimmer-bar" />
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
