import React, { useEffect, useState } from 'react'
import {
  AlertCircle,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Coins,
  MapPin,
  MessageSquareText,
  PlaneTakeoff,
  Sparkles,
  Users,
  Wand2,
} from 'lucide-react'
import {
  ACCOMMODATION_OPTIONS,
  CURRENCIES,
  POPULAR_DESTINATIONS,
  TRAVEL_PREFERENCES,
  TRAVEL_STYLES,
} from '../data/destinations'

export default function TripPlannerForm({
  initialPrompt = '',
  initialDestination = '',
  serviceHealth = null,
  onSubmit,
  errorMessage = '',
}) {
  const [naturalText, setNaturalText] = useState(initialPrompt)
  const [destination, setDestination] = useState(initialDestination)
  const [departureCity, setDepartureCity] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [tripDuration, setTripDuration] = useState('5')
  const [travelers, setTravelers] = useState(2)
  const [budget, setBudget] = useState('30000')
  const [currency, setCurrency] = useState('INR')
  const [travelStyle, setTravelStyle] = useState('Balanced Explorer')
  const [preferences, setPreferences] = useState([])
  const [accommodation, setAccommodation] = useState('')
  const [additional, setAdditional] = useState('')
  const [localError, setLocalError] = useState('')

  useEffect(() => {
    if (startDate && endDate && endDate >= startDate) {
      const diff = Math.round(
        (new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24),
      ) + 1
      if (diff >= 1 && diff <= 21) setTripDuration(String(diff))
    }
  }, [startDate, endDate])

  useEffect(() => {
    if (initialPrompt) setNaturalText(initialPrompt)
  }, [initialPrompt])

  useEffect(() => {
    if (initialDestination) setDestination(initialDestination)
  }, [initialDestination])

  const togglePreference = (pref) => {
    setPreferences((prev) =>
      prev.includes(pref) ? prev.filter((item) => item !== pref) : [...prev, pref],
    )
  }

  const handleApplyPreset = (dest) => {
    setNaturalText(dest.prompt)
    setDestination(dest.name)
    setLocalError('')
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setLocalError('')

    if (!naturalText.trim() && !destination.trim()) {
      setLocalError(
        'Please describe your trip in the text box OR enter a destination name below.',
      )
      return
    }
    if (startDate && endDate && endDate < startDate) {
      setLocalError('Return date cannot be earlier than departure date.')
      return
    }

    const numericBudget = budget ? Number(budget) : null
    if (budget && (Number.isNaN(numericBudget) || numericBudget <= 0)) {
      setLocalError('Please enter a valid positive budget amount.')
      return
    }

    const extraNotes = [
      travelStyle ? `Travel style: ${travelStyle}.` : '',
      !startDate && !endDate && tripDuration ? `Trip duration: ${tripDuration} days.` : '',
      additional.trim(),
    ]
      .filter(Boolean)
      .join(' ')

    const enrichedPrompt = naturalText.trim()
      ? naturalText.trim()
      : destination.trim()
        ? `Plan a ${tripDuration || 5}-day trip to ${destination.trim()}${departureCity.trim() ? ` from ${departureCity.trim()}` : ''} for ${travelers || 1} traveller(s)${budget ? ` with a budget of ${currency} ${budget}` : ''}. Style: ${travelStyle}.${preferences.length ? ` Interests: ${preferences.join(', ')}.` : ''}`
        : null

    const payload = {
      natural_language_request: enrichedPrompt,
      destination: destination.trim() || null,
      departure_city: departureCity.trim() || null,
      start_date: startDate || null,
      end_date: endDate || null,
      travelers: Number(travelers) || 1,
      budget_inr: currency === 'INR' ? numericBudget : null,
      budget: numericBudget,
      currency,
      accommodation_preference: accommodation || null,
      preferences,
      additional_requirements: extraNotes || null,
    }

    onSubmit(payload)
  }

  const services = serviceHealth?.services

  return (
    <div className="min-h-screen bg-mesh-light py-10 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-8">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-3">
            <Wand2 className="w-3.5 h-3.5" />
            AI Trip Planning Studio
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
            Tell Us About Your Dream Trip
          </h1>
          <p className="text-slate-600 mt-2">
            Use natural language, structured fields, or both — our 6 LangGraph agents handle the rest.
          </p>
        </div>

        {/* Service status strip */}
        {services && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-7">
            <StatusBadge
              label="Groq LLM"
              ok={services.groq_llm?.configured}
              fallback="Template mode"
            />
            <StatusBadge
              label="Tavily Search"
              ok={services.tavily_search?.configured}
              fallback="Key missing"
            />
            <StatusBadge
              label="AviationStack"
              ok={services.aviationstack_flights?.configured}
              fallback="Key missing"
            />
            <StatusBadge
              label={
                serviceHealth?.database_mode === 'postgresql'
                  ? 'PostgreSQL'
                  : 'MemorySaver'
              }
              ok={serviceHealth?.database_mode === 'postgresql'}
              fallback="In-memory fallback"
            />
          </div>
        )}

        {/* Error banner */}
        {(localError || errorMessage) && (
          <div className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-500" />
            <span>{localError || errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Natural Language Box */}
          <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-glass">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-skybrand-500 to-indigo-600 text-white flex items-center justify-center shadow-md">
                <MessageSquareText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-navy-900">
                  Describe Your Trip Naturally
                </h2>
                <p className="text-xs text-slate-500">
                  Mention destination, duration, travellers, budget &amp; vibe in one sentence.
                </p>
              </div>
            </div>

            <textarea
              rows={3}
              value={naturalText}
              onChange={(e) => setNaturalText(e.target.value)}
              placeholder='Example: "Plan a 5-day trip to Goa for 2 people with a budget of ₹30,000. I like beaches, adventure activities, local food, and peaceful places."'
              className="w-full rounded-2xl border border-slate-200 bg-white/90 px-4 py-3.5 text-sm sm:text-base text-navy-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-skybrand-400/60 focus:border-skybrand-400 transition-all resize-none"
            />

            {/* Quick presets */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 mr-1">Quick examples:</span>
              {POPULAR_DESTINATIONS.slice(0, 5).map((dest) => (
                <button
                  type="button"
                  key={dest.name}
                  onClick={() => handleApplyPreset(dest)}
                  className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-navy-800 hover:bg-skybrand-500/15 hover:text-skybrand-700 border border-slate-200/80 transition-colors"
                >
                  {dest.name} • {dest.duration}
                </button>
              ))}
            </div>
          </div>

          {/* Structured Form */}
          <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-glass space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200/70 pb-4">
              <div>
                <h2 className="text-lg font-bold text-navy-900">Trip Details &amp; Preferences</h2>
                <p className="text-xs text-slate-500">
                  Refine details for higher precision (optional if already mentioned above).
                </p>
              </div>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-500">
                Structured Inputs
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Destination */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-navy-800 mb-1.5">
                  <MapPin className="w-4 h-4 text-skybrand-500" />
                  Destination
                </label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Goa, Manali, Kyoto, Bali"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-skybrand-400/50 focus:border-skybrand-400"
                />
              </div>

              {/* Starting location */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-navy-800 mb-1.5">
                  <PlaneTakeoff className="w-4 h-4 text-indigo-500" />
                  Starting Location
                </label>
                <input
                  type="text"
                  value={departureCity}
                  onChange={(e) => setDepartureCity(e.target.value)}
                  placeholder="e.g. Delhi, Mumbai, Bengaluru"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-skybrand-400/50 focus:border-skybrand-400"
                />
              </div>

              {/* Departure Date */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-navy-800 mb-1.5">
                  <CalendarDays className="w-4 h-4 text-skybrand-500" />
                  Departure Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-skybrand-400/50 focus:border-skybrand-400"
                />
              </div>

              {/* Return Date */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-navy-800 mb-1.5">
                  <CalendarDays className="w-4 h-4 text-purple-500" />
                  Return Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  min={startDate || undefined}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-skybrand-400/50 focus:border-skybrand-400"
                />
              </div>

              {/* Travellers */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-navy-800 mb-1.5">
                  <Users className="w-4 h-4 text-indigo-500" />
                  Number of Travellers
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={travelers}
                  onChange={(e) => setTravelers(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-skybrand-400/50 focus:border-skybrand-400"
                />
              </div>

              {/* Trip Duration */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-navy-800 mb-1.5">
                  <CalendarDays className="w-4 h-4 text-ocean-500" />
                  Trip Duration (Days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={21}
                  value={tripDuration}
                  onChange={(e) => setTripDuration(e.target.value)}
                  placeholder="e.g. 5"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-skybrand-400/50 focus:border-skybrand-400"
                />
              </div>

              {/* Travel Style */}
              <div className="sm:col-span-2">
                <label className="flex items-center gap-1.5 text-sm font-semibold text-navy-800 mb-2">
                  <Sparkles className="w-4 h-4 text-lavender-500" />
                  Travel Style
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {TRAVEL_STYLES.map((style) => {
                    const active = travelStyle === style.value
                    return (
                      <button
                        type="button"
                        key={style.value}
                        onClick={() => setTravelStyle(style.value)}
                        className={`p-3 rounded-2xl border text-left transition-all duration-200 ${
                          active
                            ? 'bg-gradient-to-br from-navy-900 via-ocean-700 to-purple-700 text-white border-transparent shadow-md'
                            : 'bg-white border-slate-200 text-navy-900 hover:border-ocean-400 hover:bg-ocean-50/40'
                        }`}
                      >
                        <p className="text-xs sm:text-sm font-bold">{style.label}</p>
                        <p className={`text-[11px] mt-0.5 ${active ? 'text-sky-100' : 'text-slate-500'}`}>
                          {style.desc}
                        </p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Budget + Currency */}
              <div>
                <label className="flex items-center gap-1.5 text-sm font-semibold text-navy-800 mb-1.5">
                  <Coins className="w-4 h-4 text-sunset-500" />
                  Total Budget &amp; Currency
                </label>
                <div className="flex gap-2">
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-navy-900 focus:outline-none focus:ring-2 focus:ring-skybrand-400/50 focus:border-skybrand-400"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="e.g. 30000"
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-skybrand-400/50 focus:border-skybrand-400"
                  />
                </div>
              </div>

              {/* Accommodation Preference */}
              <div className="sm:col-span-2">
                <label className="flex items-center gap-1.5 text-sm font-semibold text-navy-800 mb-1.5">
                  <BedDouble className="w-4 h-4 text-purple-500" />
                  Accommodation Preference
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                  {ACCOMMODATION_OPTIONS.map((opt) => {
                    const active = accommodation === opt.value
                    return (
                      <button
                        type="button"
                        key={opt.label}
                        onClick={() => setAccommodation(opt.value)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border text-center transition-all ${
                          active
                            ? 'bg-gradient-to-r from-navy-900 to-indigo-800 text-white border-navy-900 shadow-md'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-skybrand-400 hover:bg-skybrand-50/40'
                        }`}
                      >
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Preferences */}
            <div>
              <label className="block text-sm font-semibold text-navy-800 mb-2.5">
                Travel Preferences
              </label>
              <div className="flex flex-wrap gap-2">
                {TRAVEL_PREFERENCES.map((pref) => {
                  const selected = preferences.includes(pref)
                  return (
                    <button
                      type="button"
                      key={pref}
                      onClick={() => togglePreference(pref)}
                      className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-all ${
                        selected
                          ? 'bg-gradient-to-r from-skybrand-500 to-indigo-600 text-white border-transparent shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-skybrand-400 hover:text-navy-900'
                      }`}
                    >
                      {selected ? '✓ ' : ''}
                      {pref}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Additional Requirements */}
            <div>
              <label className="block text-sm font-semibold text-navy-800 mb-1.5">
                Additional Requirements (Optional)
              </label>
              <textarea
                rows={2}
                value={additional}
                onChange={(e) => setAdditional(e.target.value)}
                placeholder="e.g. Vegetarian food only, slower pace, kid-friendly stops, wheelchair access..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-skybrand-400/50 focus:border-skybrand-400 resize-none"
              />
            </div>

            {/* Prominent Generate CTA */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-slate-500 text-center sm:text-left">
                Flight prices &amp; hotel availability are never invented — only verified or clearly labeled estimates.
              </p>
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl font-bold text-base text-white bg-gradient-to-r from-skybrand-500 via-indigo-600 to-purple-600 shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/45 hover:-translate-y-0.5 transition-all"
              >
                <Sparkles className="w-5 h-5 text-sunset-300" />
                <span>Generate My Trip</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

function StatusBadge({ label, ok, fallback }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
        ok
          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
          : 'bg-amber-50 border-amber-200 text-amber-700'
      }`}
    >
      {ok ? (
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
      ) : (
        <span className="w-2 h-2 rounded-full bg-amber-400" />
      )}
      <span>{label}</span>
      {!ok && fallback && <span className="opacity-75">• {fallback}</span>}
    </span>
  )
}
