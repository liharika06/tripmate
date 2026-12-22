import React, { useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Compass,
  Database,
  Download,
  ExternalLink,
  Hotel,
  MapPin,
  MessageSquare,
  Plane,
  Printer,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunset,
  Moon,
  Users,
  Utensils,
  Wallet,
} from 'lucide-react'
import { buildMarkdownExport, downloadTextFile, formatMoneyFromInr } from '../utils/formatters'
import FollowUpChat from './FollowUpChat'

const TABS = [
  { id: 'overview', label: 'Overview', icon: Sparkles },
  { id: 'itinerary', label: 'Itinerary', icon: CalendarDays },
  { id: 'flights', label: 'Flights', icon: Plane },
  { id: 'hotels', label: 'Hotels', icon: Hotel },
  { id: 'budget', label: 'Budget', icon: Wallet },
  { id: 'chat', label: 'AI Chat', icon: MessageSquare },
]

export default function TravelPlanResults({ plan, onPlanAnother, onNotify }) {
  const [activeTab, setActiveTab] = useState('overview')

  if (!plan) return null

  const summary = plan.request_summary || {}
  const currency = summary.currency || 'INR'
  const budget = plan.budget || {}
  const flights = plan.flights || {}
  const hotels = plan.hotels || {}
  const itinerary = plan.itinerary || []
  const attractions = plan.attractions || []
  const foods = plan.food_recommendations || []
  const tips = plan.travel_tips || []
  const trace = plan.agent_trace || []
  const transportCategory = (budget.categories || []).find((c) =>
    (c.category || '').toLowerCase().includes('transport'),
  )

  const handleExportMarkdown = () => {
    const md = buildMarkdownExport(plan)
    const slug = (summary.destination || 'trip').toLowerCase().replace(/[^a-z0-9]+/g, '-')
    downloadTextFile(`tripmate-${slug}.md`, md)
    onNotify?.({
      type: 'success',
      title: 'Itinerary Exported',
      message: `Saved tripmate-${slug}.md to your downloads.`,
    })
  }

  return (
    <div className="min-h-screen bg-mesh-light py-8 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Action Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={onPlanAnother}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-white border border-slate-200 text-navy-800 hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Plan Another Trip
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-white border border-slate-200 text-navy-800 hover:border-skybrand-400 hover:text-skybrand-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Export Markdown
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-navy-900 text-white hover:bg-navy-800 transition-colors"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
          </div>
        </div>

        {/* Hero Summary Banner */}
        <div className="rounded-3xl bg-gradient-to-br from-navy-950 via-navy-900 to-indigo-950 text-white p-6 sm:p-8 shadow-glass relative overflow-hidden">
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-purple-500/25 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 left-10 w-72 h-72 bg-skybrand-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-skybrand-300">
                  <Sparkles className="w-3.5 h-3.5 text-sunset-400" />
                  AI Travel Plan Ready
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-slate-200">
                  <Database className="w-3.5 h-3.5" />
                  {plan.storage_mode === 'postgresql' ? 'PostgreSQL Saved' : 'Session Memory'}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono text-slate-300">
                  {plan.thread_id}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
                {summary.destination || 'Your Personalized Trip'}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="w-4 h-4 text-skybrand-400" />
                  {summary.num_days || 0} Day(s)
                  {summary.start_date ? ` (${summary.start_date})` : ''}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-indigo-300" />
                  {summary.travelers || 1} Traveller(s)
                </span>
                {summary.departure_city && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-sunset-400" />
                    From {summary.departure_city}
                  </span>
                )}
              </div>

              {(summary.preferences || []).length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {summary.preferences.map((pref) => (
                    <span
                      key={pref}
                      className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-white/10 text-slate-100 border border-white/15"
                    >
                      {pref}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Key Metric Card */}
            <div className="glass-dark rounded-2xl p-5 min-w-[230px] shrink-0">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Estimated Total
              </span>
              <p className="text-3xl font-extrabold text-white mt-1">
                {formatMoneyFromInr(budget.total_estimated_inr, currency)}
              </p>
              <p className="text-xs text-slate-300 mt-1">
                {formatMoneyFromInr(budget.per_person_inr, currency)} / person
              </p>
              <div className="mt-3 pt-3 border-t border-white/15 flex items-center gap-1.5 text-xs font-semibold">
                {budget.within_budget ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-300">Within your target budget</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    <span className="text-amber-300">Exceeds target budget</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Validation Warning Notice */}
        {(summary.warnings || []).length > 0 && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="space-y-1">
              {summary.warnings.map((w, i) => (
                <p key={i}>{w}</p>
              ))}
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="no-print flex items-center gap-2 overflow-x-auto pb-1">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-navy-900 text-white shadow-md'
                    : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-navy-900'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-skybrand-400' : ''}`} />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>

        {/* TAB: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Executive Recommendation */}
              <div className="glass-card rounded-3xl p-6 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-xl font-bold text-navy-900">
                    Executive Summary &amp; Recommendation
                  </h2>
                </div>
                <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                  {plan.final_recommendation || 'Your multi-agent travel plan is ready below.'}
                </p>
              </div>

              {/* Travel Tips */}
              {tips.length > 0 && (
                <div className="glass-card rounded-3xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-4">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <h2 className="text-xl font-bold text-navy-900">
                      Travel Tips &amp; Safety Guidance
                    </h2>
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {tips.map((tip, idx) => (
                      <li
                        key={idx}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-sm text-slate-700 flex items-start gap-2.5"
                      >
                        <CheckCircle2 className="w-4 h-4 text-skybrand-500 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Transportation Details Card */}
              {transportCategory && (
                <div className="glass-card rounded-3xl p-6 shadow-sm border border-ocean-200/60">
                  <div className="flex items-center justify-between gap-4 mb-2">
                    <div className="flex items-center gap-2">
                      <Plane className="w-5 h-5 text-ocean-600" />
                      <h2 className="text-lg font-bold text-navy-900">
                        Transportation Estimate
                      </h2>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-ocean-50 text-ocean-700 text-xs font-extrabold">
                      {formatMoneyFromInr(transportCategory.estimated_inr, currency)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {transportCategory.notes}
                    {summary.departure_city ? ` Route: ${summary.departure_city} → ${summary.destination}.` : ''}
                  </p>
                </div>
              )}

              {/* Attractions & Food Preview */}
              {(attractions.length > 0 || foods.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {attractions.length > 0 && (
                    <div className="glass-card rounded-3xl p-6 shadow-sm">
                      <h3 className="font-bold text-navy-900 flex items-center gap-2 mb-4">
                        <Compass className="w-5 h-5 text-skybrand-600" /> Top Attractions
                      </h3>
                      <div className="space-y-3">
                        {attractions.slice(0, 5).map((a, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-white border border-slate-100 shadow-sm"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-navy-900">{a.name}</span>
                              {a.category && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-skybrand-50 text-skybrand-700">
                                  {a.category}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 mt-1">{a.description}</p>
                            {a.best_time && (
                              <p className="text-[11px] text-slate-400 mt-1">
                                Best time: {a.best_time}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {foods.length > 0 && (
                    <div className="glass-card rounded-3xl p-6 shadow-sm">
                      <h3 className="font-bold text-navy-900 flex items-center gap-2 mb-4">
                        <Utensils className="w-5 h-5 text-sunset-500" /> Local Food Picks
                      </h3>
                      <div className="space-y-3">
                        {foods.slice(0, 5).map((f, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-white border border-slate-100 shadow-sm"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-sm text-navy-900">{f.name}</span>
                              {f.type && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-sunset-600">
                                  {f.type}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 mt-1">{f.specialty}</p>
                            {f.budget_note && (
                              <p className="text-[11px] text-slate-400 mt-1">{f.budget_note}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right Sidebar: Agent Trace */}
            <div className="space-y-6">
              <div className="glass-card rounded-3xl p-6 shadow-sm">
                <h3 className="font-bold text-navy-900 mb-4">Agent Execution Trace</h3>
                <div className="space-y-3">
                  {trace.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-bold text-navy-900">{item.agent}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-semibold capitalize ${
                            item.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-700'
                              : item.status === 'warning' || item.status === 'skipped'
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {item.status}
                        </span>
                      </div>
                      <p className="text-slate-600 leading-relaxed">{item.summary}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl bg-gradient-to-br from-indigo-600 to-purple-700 text-white p-6 shadow-lg">
                <h3 className="font-bold text-lg mb-1">Want to adjust this plan?</h3>
                <p className="text-sm text-indigo-100 mb-4">
                  Ask our AI assistant to swap activities, reduce costs, or add kid-friendly stops.
                </p>
                <button
                  onClick={() => setActiveTab('chat')}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white text-indigo-700 font-bold text-sm hover:bg-indigo-50 transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  Continue Conversation
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: ITINERARY — GLOWING DAY-WISE TIMELINE */}
        {activeTab === 'itinerary' && (
          <div className="relative pl-0 md:pl-8 space-y-6">
            {/* Vertical glowing timeline spine (desktop) */}
            <div className="hidden md:block absolute left-3 top-6 bottom-6 w-0.5 bg-gradient-to-b from-ocean-400 via-lavender-400 to-indigo-400 opacity-60" />

            {itinerary.map((day) => (
              <div key={day.day} className="relative">
                {/* Timeline node */}
                <div className="hidden md:flex absolute -left-[29px] top-7 w-4 h-4 rounded-full bg-gradient-to-br from-ocean-400 to-lavender-500 ring-4 ring-white shadow-glow" />

                <div className="glass-card rounded-3xl p-6 shadow-sm hover:shadow-glass transition-all duration-300 border border-slate-200/80">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/70">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-ocean-500 via-indigo-500 to-lavender-500 text-white font-extrabold flex items-center justify-center shadow-lg">
                        D{day.day}
                      </div>
                      <div>
                        <h3 className="text-lg font-extrabold text-navy-900">{day.title}</h3>
                        {day.food_highlight && (
                          <p className="text-xs font-medium text-sunset-600 flex items-center gap-1 mt-0.5">
                            <Utensils className="w-3.5 h-3.5" /> {day.food_highlight}
                          </p>
                        )}
                      </div>
                    </div>
                    {day.estimated_day_cost_inr && (
                      <span className="px-3.5 py-1.5 rounded-full bg-ocean-50 text-ocean-700 text-xs font-extrabold border border-ocean-200/60">
                        Est. {formatMoneyFromInr(day.estimated_day_cost_inr, currency)} / day
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
                    <SlotCard icon={Sun} color="text-amber-500" label="Morning" text={day.morning} />
                    <SlotCard
                      icon={Sunset}
                      color="text-orange-500"
                      label="Afternoon"
                      text={day.afternoon}
                    />
                    <SlotCard icon={Moon} color="text-indigo-500" label="Evening" text={day.evening} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB: FLIGHTS */}
        {activeTab === 'flights' && (
          <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-navy-900 flex items-center gap-2">
                  <Plane className="w-5 h-5 text-skybrand-600" />
                  Flight Research ({flights.source || 'AviationStack API'})
                </h2>
                <p className="text-sm text-slate-600 mt-1">{flights.message}</p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                  flights.status === 'available'
                    ? 'bg-emerald-100 text-emerald-700'
                    : flights.status === 'partial'
                      ? 'bg-skybrand-100 text-skybrand-700'
                      : 'bg-amber-100 text-amber-700'
                }`}
              >
                {flights.status}
              </span>
            </div>

            {flights.pricing_note && (
              <div className="p-3.5 rounded-2xl bg-skybrand-50 border border-skybrand-200/80 text-xs text-skybrand-900">
                <strong>Transparency Note:</strong> {flights.pricing_note}
              </div>
            )}

            {(flights.flights || []).length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {flights.flights.map((f, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-navy-900">{f.airline}</span>
                      {f.flight_number && (
                        <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {f.flight_number}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-slate-700 flex items-center justify-between gap-2 pt-1">
                      <div>
                        <p className="font-semibold">{f.departure_iata || 'DEP'}</p>
                        <p className="text-xs text-slate-500">{f.departure_time || '—'}</p>
                      </div>
                      <Plane className="w-4 h-4 text-skybrand-500" />
                      <div className="text-right">
                        <p className="font-semibold">{f.arrival_iata || 'ARR'}</p>
                        <p className="text-xs text-slate-500">{f.arrival_time || '—'}</p>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500">Status: {f.status || 'Scheduled'}</span>
                      <span className="font-semibold text-amber-700">
                        {f.price_inr ? f.price_inr : 'Fare unavailable via API'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300">
                <Plane className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-navy-800">
                  No verified live flight records returned.
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  TripMate AI never fabricates flight availability or prices. Configure{' '}
                  <code className="font-mono">AVIATIONSTACK_API_KEY</code> in <code className="font-mono">.env</code> to enable schedule lookup.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB: HOTELS */}
        {activeTab === 'hotels' && (
          <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-navy-900 flex items-center gap-2">
                  <Hotel className="w-5 h-5 text-indigo-600" />
                  Hotel Research ({hotels.source || 'Tavily Web Search'})
                </h2>
                <p className="text-sm text-slate-600 mt-1">{hotels.message}</p>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize ${
                  hotels.status === 'researched'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {hotels.status}
              </span>
            </div>

            {hotels.disclaimer && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>Verification Notice:</strong> {hotels.disclaimer}
              </div>
            )}

            {(hotels.hotels || []).length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {hotels.hotels.map((h, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-navy-900">{h.name}</h3>
                        {h.category && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 shrink-0">
                            {h.category}
                          </span>
                        )}
                      </div>
                      {h.location && (
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-sunset-400" />
                          {h.location}
                        </p>
                      )}
                      <p className="text-sm text-slate-600 mt-2 leading-relaxed">{h.description}</p>
                    </div>
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700">
                        {h.estimated_price_note || 'Price not listed in snippet'}
                      </span>
                      {h.source_url && (
                        <a
                          href={h.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-skybrand-600 hover:underline shrink-0"
                        >
                          Source <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-300">
                <Hotel className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-navy-800">
                  Web hotel research is currently unavailable.
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Configure <code className="font-mono">TAVILY_API_KEY</code> in{' '}
                  <code className="font-mono">.env</code> to search live accommodation options.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB: BUDGET */}
        {activeTab === 'budget' && (
          <div className="space-y-6">
            {budget.warning_message && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-3 text-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Budget Alert</p>
                  <p className="mt-0.5">{budget.warning_message}</p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard
                label="Estimated Total"
                value={formatMoneyFromInr(budget.total_estimated_inr, currency)}
                accent="from-skybrand-500 to-blue-600"
              />
              <MetricCard
                label="Your Budget"
                value={
                  budget.user_budget_inr
                    ? formatMoneyFromInr(budget.user_budget_inr, currency)
                    : 'Not specified'
                }
                accent="from-indigo-500 to-purple-600"
              />
              <MetricCard
                label="Per Person"
                value={formatMoneyFromInr(budget.per_person_inr, currency)}
                accent="from-purple-500 to-violet-600"
              />
              <MetricCard
                label="Per Day"
                value={formatMoneyFromInr(budget.per_day_inr, currency)}
                accent="from-amber-500 to-orange-500"
              />
            </div>

            <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-sm">
              <h2 className="text-xl font-bold text-navy-900 mb-1">Category Breakdown</h2>
              <p className="text-xs text-slate-500 mb-6">{budget.note}</p>

              <div className="space-y-5">
                {(budget.categories || []).map((cat, idx) => (
                  <div key={idx}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-bold text-navy-900">{cat.category}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-semibold text-slate-500">
                          {cat.share_percent}%
                        </span>
                        <span className="font-extrabold text-navy-900">
                          {formatMoneyFromInr(cat.estimated_inr, currency)}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-skybrand-500 via-indigo-500 to-purple-500 transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(2, cat.share_percent))}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{cat.notes}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB: CHAT */}
        {activeTab === 'chat' && (
          <FollowUpChat
            threadId={plan.thread_id}
            destination={summary.destination || 'your trip'}
          />
        )}
      </div>
    </div>
  )
}

function SlotCard({ icon: Icon, color, label, text }) {
  return (
    <div className="p-4 rounded-2xl bg-white border border-slate-100 shadow-sm">
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
        <Icon className={`w-4 h-4 ${color}`} />
        {label}
      </div>
      <p className="text-sm text-slate-700 leading-relaxed">{text}</p>
    </div>
  )
}

function MetricCard({ label, value, accent }) {
  return (
    <div className="glass-card rounded-2xl p-5 shadow-sm relative overflow-hidden">
      <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${accent}`} />
      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="text-2xl font-extrabold text-navy-900 mt-1">{value}</p>
    </div>
  )
}
