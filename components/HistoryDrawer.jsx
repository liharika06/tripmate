import React from 'react'
import { CalendarDays, MapPin, Trash2, X } from 'lucide-react'
import { formatMoneyFromInr } from '../utils/formatters'

export default function HistoryDrawer({ open, onClose, savedPlans, onSelectPlan, onDeletePlan }) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-navy-950/50 backdrop-blur-sm">
      <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-navy-900">Saved Trips</h2>
            <p className="text-xs text-slate-500">
              Revisit plans generated in this browser
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-100 text-slate-500"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {savedPlans.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-12">No saved trips yet.</p>
          ) : (
            savedPlans.map((plan) => {
              const s = plan.request_summary || {}
              return (
                <div
                  key={plan.thread_id}
                  className="p-4 rounded-2xl border border-slate-200 hover:border-skybrand-400 bg-slate-50/70 hover:bg-white transition-all cursor-pointer group"
                  onClick={() => {
                    onSelectPlan(plan)
                    onClose()
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-navy-900 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-skybrand-500" />
                        {s.destination || 'Trip Plan'}
                      </h3>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
                        <CalendarDays className="w-3.5 h-3.5" />
                        {s.num_days || 0} day(s) • {s.travelers || 1} traveller(s)
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onDeletePlan(plan.thread_id)
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      aria-label="Delete saved trip"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="mt-3 pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-400 truncate max-w-[180px]">
                      {plan.thread_id}
                    </span>
                    <span className="font-bold text-navy-900">
                      {formatMoneyFromInr(plan.budget?.total_estimated_inr, s.currency || 'INR')}
                    </span>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
