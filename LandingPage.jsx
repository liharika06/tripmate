import React, { useState } from 'react'
import {
  ArrowRight,
  Bot,
  CalendarDays,
  ChevronDown,
  Compass,
  Globe,
  Hotel,
  MapPin,
  Plane,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
  Wand2,
} from 'lucide-react'
import {
  AGENT_PIPELINE,
  FAQ_ITEMS,
  HERO_IMAGE,
  POPULAR_DESTINATIONS,
  TESTIMONIALS,
  TRAVEL_STATS,
} from '../data/destinations'
import RevealOnScroll from './RevealOnScroll'

const AGENT_ICONS = [Compass, Plane, Hotel, CalendarDays, Wallet, Globe]

export default function LandingPage({ onStartPlanning, onQuickPrompt }) {
  const [heroPrompt, setHeroPrompt] = useState('')
  const [destFilter, setDestFilter] = useState('All')
  const [openFaq, setOpenFaq] = useState(0)

  const filteredDestinations =
    destFilter === 'All'
      ? POPULAR_DESTINATIONS
      : POPULAR_DESTINATIONS.filter((d) => d.category === destFilter)

  const handleHeroSubmit = (e) => {
    e.preventDefault()
    if (heroPrompt.trim()) {
      onQuickPrompt(heroPrompt.trim())
    } else {
      onStartPlanning()
    }
  }

  return (
    <div className="w-full">
      {/* FULL-SCREEN LUXURY HERO */}
      <section className="relative min-h-[92vh] flex items-center overflow-hidden bg-navy-950 text-white">
        {/* Background photography */}
        <div
          className="absolute inset-0 bg-cover bg-center scale-105 opacity-60 transition-transform duration-1000"
          style={{ backgroundImage: `url(${HERO_IMAGE})` }}
        />
        {/* Luxury atmospheric overlays */}
        <div className="absolute inset-0 bg-gradient-to-br from-navy-950/92 via-navy-900/72 to-purple-950/80" />
        <div className="absolute inset-0 bg-gradient-to-t from-navy-950 via-transparent to-navy-950/40" />

        {/* Subtle glowing orbs */}
        <div className="absolute -top-28 right-10 w-[520px] h-[520px] rounded-full bg-lavender-500/20 blur-3xl animate-pulse-soft pointer-events-none" />
        <div className="absolute -bottom-32 left-0 w-[500px] h-[500px] rounded-full bg-ocean-500/25 blur-3xl animate-pulse-soft pointer-events-none" />

        {/* Floating travel decorative icons */}
        <div className="hidden md:flex absolute top-28 right-[12%] w-14 h-14 rounded-2xl glass-dark items-center justify-center text-ocean-300 shadow-glow animate-float-slow pointer-events-none">
          <Plane className="w-7 h-7" />
        </div>
        <div className="hidden md:flex absolute bottom-36 right-[16%] w-12 h-12 rounded-2xl glass-dark items-center justify-center text-lavender-300 shadow-glow-lavender animate-float-delayed pointer-events-none">
          <Compass className="w-6 h-6" />
        </div>
        <div className="hidden lg:flex absolute top-48 right-[26%] w-11 h-11 rounded-2xl glass-dark items-center justify-center text-sky-200 animate-float-reverse pointer-events-none">
          <Globe className="w-5 h-5" />
        </div>
        <div className="hidden lg:flex absolute bottom-48 right-[6%] w-10 h-10 rounded-xl glass-dark items-center justify-center text-sunset-300 animate-float-slow pointer-events-none">
          <MapPin className="w-5 h-5" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-28 w-full">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-xs font-semibold tracking-wide text-ocean-300 mb-7 animate-fade-in-up">
              <Sparkles className="w-3.5 h-3.5 text-lavender-300" />
              Next-Gen Multi-Agent AI Travel Platform
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.06] mb-6 animate-fade-in-up">
              Your Journey, <br />
              <span className="text-gradient">Powered by AI.</span>
            </h1>

            <p
              className="text-lg sm:text-xl text-slate-200/95 font-medium mb-9 max-w-2xl leading-relaxed opacity-0 animate-fade-in-up"
              style={{ animationDelay: '140ms', animationFillMode: 'forwards' }}
            >
              Plan smarter. Travel farther. Explore better. Describe your dream escape in one
              sentence and watch six coordinated AI agents craft your itinerary, research stays &amp;
              flights, and balance your budget in real time.
            </p>

            {/* Premium glowing trip search box */}
            <form
              onSubmit={handleHeroSubmit}
              className="opacity-0 animate-fade-in-up glass-dark rounded-2xl sm:rounded-3xl p-2 sm:p-2.5 flex flex-col sm:flex-row gap-2.5 max-w-2xl shadow-glass-lg border border-white/20 focus-within:border-ocean-400/70 focus-within:shadow-glow transition-all duration-300 mb-7"
              style={{ animationDelay: '260ms', animationFillMode: 'forwards' }}
            >
              <div className="flex items-center gap-3 flex-1 px-3.5 py-2.5">
                <Search className="w-5 h-5 text-ocean-300 shrink-0" />
                <input
                  type="text"
                  value={heroPrompt}
                  onChange={(e) => setHeroPrompt(e.target.value)}
                  placeholder='Try: "5-day trip to Goa for 2, budget ₹30,000, beaches & food..."'
                  className="w-full bg-transparent text-white placeholder-slate-400 text-sm sm:text-base focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl sm:rounded-2xl font-bold text-sm sm:text-base text-white bg-gradient-to-r from-ocean-500 via-indigo-500 to-lavender-500 shadow-glow hover:shadow-glow-lavender hover:-translate-y-0.5 transition-all duration-300 shrink-0"
              >
                <Wand2 className="w-4 h-4" />
                <span>Plan My Trip</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Quick trust chips */}
            <div
              className="opacity-0 animate-fade-in-up flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs sm:text-sm text-slate-300"
              style={{ animationDelay: '360ms', animationFillMode: 'forwards' }}
            >
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                No fabricated prices
              </span>
              <span className="inline-flex items-center gap-2">
                <Bot className="w-4 h-4 text-ocean-400" />
                6 LangGraph AI Agents
              </span>
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-lavender-300" />
                Real-time SSE streaming
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* FLOATING TRAVEL STATISTICS */}
      <section className="relative z-20 -mt-14 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
        <div className="glass-card rounded-3xl shadow-glass-lg p-6 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-6 border border-white/80">
          {TRAVEL_STATS.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-3xl sm:text-4xl font-extrabold text-gradient-dark">
                {stat.value}
              </p>
              <p className="text-sm font-bold text-navy-900 mt-1">{stat.label}</p>
              <p className="text-xs text-slate-500 mt-0.5">{stat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* EXPLORE 10 DESTINATIONS */}
      <section id="destinations" className="py-20 sm:py-24 bg-mesh-light">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-ocean-500/10 text-ocean-600 text-xs font-bold uppercase tracking-wider mb-3">
                <Globe className="w-3.5 h-3.5" />
                Handpicked Escapes
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-navy-900 tracking-tight">
                Explore Destinations
              </h2>
              <p className="text-slate-600 mt-2.5 max-w-xl text-base">
                Select any destination below to launch our AI planner pre-configured with local
                insights and realistic budgets.
              </p>
            </div>

            {/* Filter Pills */}
            <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-white border border-slate-200 shadow-sm self-start md:self-auto">
              {['All', 'India', 'International'].map((tab) => {
                const active = destFilter === tab
                return (
                  <button
                    key={tab}
                    onClick={() => setDestFilter(tab)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 ${
                      active
                        ? 'bg-gradient-to-r from-navy-900 to-ocean-700 text-white shadow-md'
                        : 'text-slate-600 hover:text-navy-900 hover:bg-slate-50'
                    }`}
                  >
                    {tab}
                  </button>
                )
              })}
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
            {filteredDestinations.map((dest, idx) => (
              <RevealOnScroll key={dest.name} delay={(idx % 5) * 60}>
                <div
                  onClick={() => onQuickPrompt(dest.prompt, dest.name)}
                  className="group h-full cursor-pointer bg-white rounded-3xl overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-glass-lg hover:-translate-y-2 transition-all duration-500 flex flex-col"
                >
                  <div className="relative h-52 overflow-hidden">
                    <img
                      src={dest.image}
                      alt={dest.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null
                        e.currentTarget.src = dest.fallbackImage
                      }}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-navy-950/15 to-transparent" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold bg-white/90 text-navy-900 backdrop-blur-md shadow-sm">
                      {dest.badge}
                    </span>
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <h3 className="text-xl font-extrabold leading-tight">{dest.name}</h3>
                      <p className="text-[11px] text-slate-200 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-ocean-300" />
                        {dest.region}
                      </p>
                    </div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                      {dest.tagline}
                    </p>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                          {dest.duration}
                        </span>
                        <span className="text-xs font-extrabold text-navy-900">
                          {dest.budget_hint}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-ocean-50 text-ocean-700 text-[11px] font-bold group-hover:bg-gradient-to-r group-hover:from-ocean-500 group-hover:to-lavender-500 group-hover:text-white transition-all duration-300">
                        Explore
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* PREMIUM FEATURE CARDS — 6 COORDINATED AI AGENTS */}
      <section id="features" className="py-20 sm:py-24 bg-white relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-lavender-100 text-purple-700 text-xs font-bold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              Multi-Agent Architecture
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-navy-900 tracking-tight">
              Six Specialized AI Agents
            </h2>
            <p className="text-slate-600 mt-3 text-base">
              Each agent owns a clear responsibility — collaborating seamlessly through LangGraph to
              deliver trustworthy, personalized travel plans.
            </p>
          </RevealOnScroll>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {AGENT_PIPELINE.map((agent, idx) => {
              const Icon = AGENT_ICONS[idx] || Bot
              return (
                <RevealOnScroll key={agent.node} delay={idx * 70}>
                  <div className="group h-full p-7 rounded-3xl bg-slate-50/80 border border-slate-200/80 hover:bg-white hover:shadow-glass-lg hover:-translate-y-1.5 transition-all duration-300 relative overflow-hidden">
                    <div
                      className={`absolute -top-12 -right-12 w-32 h-32 rounded-full bg-gradient-to-br ${agent.color} opacity-0 group-hover:opacity-10 blur-2xl transition-opacity duration-500`}
                    />
                    <div className="flex items-center justify-between mb-5">
                      <div
                        className={`w-13 h-13 w-12 h-12 rounded-2xl bg-gradient-to-br ${agent.color} flex items-center justify-center text-white shadow-lg group-hover:scale-110 group-hover:rotate-3 transition-all duration-300`}
                      >
                        <Icon className="w-6 h-6" />
                      </div>
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-500">
                        Agent 0{idx + 1}
                      </span>
                    </div>
                    <h3 className="text-xl font-extrabold text-navy-900 mb-2">
                      {agent.featureTitle}
                    </h3>
                    <p className="text-xs font-semibold text-ocean-600 mb-2">{agent.name}</p>
                    <p className="text-sm text-slate-600 leading-relaxed">{agent.role}</p>
                  </div>
                </RevealOnScroll>
              )
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section
        id="how-it-works"
        className="py-20 sm:py-24 bg-mesh-dark text-white relative overflow-hidden"
      >
        <div className="absolute top-0 right-1/4 w-96 h-96 rounded-full bg-lavender-500/20 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 rounded-full bg-ocean-500/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="text-center max-w-2xl mx-auto mb-16">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-white/15 text-ocean-300 text-xs font-bold uppercase tracking-wider mb-3">
              Seamless Workflow
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
              From One Prompt to Complete Plan
            </h2>
            <p className="text-slate-300 mt-3 text-base">
              Three effortless steps backed by FastAPI, LangGraph, and PostgreSQL checkpointing.
            </p>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {[
              {
                step: '01',
                title: 'Describe Your Trip',
                desc: 'Type naturally or fine-tune destination, dates, travellers, budget, travel style, and preferences.',
                accent: 'from-ocean-400 to-blue-500',
              },
              {
                step: '02',
                title: 'Watch Agents Collaborate',
                desc: 'Follow live Server-Sent Events as all 6 agents analyze, research, generate your itinerary, and verify budgets.',
                accent: 'from-indigo-400 to-lavender-500',
              },
              {
                step: '03',
                title: 'Customize & Export',
                desc: 'Review your timeline, continue chatting via saved thread ID, export Markdown, or save as PDF.',
                accent: 'from-lavender-400 to-ocean-400',
              },
            ].map((item, idx) => (
              <RevealOnScroll key={item.step} delay={idx * 100}>
                <div className="glass-dark rounded-3xl p-8 h-full hover:bg-white/10 transition-all duration-300">
                  <span
                    className={`inline-block text-4xl font-extrabold bg-gradient-to-r ${item.accent} bg-clip-text text-transparent mb-4`}
                  >
                    {item.step}
                  </span>
                  <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{item.desc}</p>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="py-20 sm:py-24 bg-mesh-light">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="text-center max-w-2xl mx-auto mb-14">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-ocean-500/10 text-ocean-600 text-xs font-bold uppercase tracking-wider mb-3">
              Traveller Stories
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
              Loved by Smart Explorers
            </h2>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t, idx) => (
              <RevealOnScroll key={t.name} delay={idx * 80}>
                <div className="glass-card rounded-3xl p-7 h-full shadow-sm hover:shadow-glass transition-all duration-300 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1 mb-4 text-amber-400">
                      {Array.from({ length: t.rating }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed italic">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-slate-200/70 flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-full bg-gradient-to-br ${t.gradient} text-white font-bold text-xs flex items-center justify-center shadow-md`}
                    >
                      {t.initials}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-navy-900">{t.name}</p>
                      <p className="text-xs text-slate-500">
                        {t.role} • {t.trip}
                      </p>
                    </div>
                  </div>
                </div>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="text-center mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-lavender-100 text-purple-700 text-xs font-bold uppercase tracking-wider mb-3">
              Common Questions
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-navy-900 tracking-tight">
              Frequently Asked Questions
            </h2>
          </RevealOnScroll>

          <div className="space-y-3.5">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <RevealOnScroll key={item.q} delay={idx * 40}>
                  <div
                    className={`rounded-2xl border transition-all duration-300 ${
                      isOpen
                        ? 'bg-slate-50 border-ocean-300 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <button
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                      className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left"
                    >
                      <span className="font-bold text-navy-900 text-sm sm:text-base">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-ocean-600 shrink-0 transition-transform duration-300 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                </RevealOnScroll>
              )
            })}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-16 bg-gradient-to-r from-navy-950 via-ocean-700 to-purple-800 text-white relative overflow-hidden">
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-4">
            Ready to Plan Your Next Unforgettable Trip?
          </h2>
          <p className="text-slate-100/90 text-base sm:text-lg mb-8 max-w-2xl mx-auto">
            Launch our AI Trip Planner and get a realistic, budget-balanced itinerary in seconds.
          </p>
          <button
            onClick={onStartPlanning}
            className="inline-flex items-center gap-2.5 px-8 py-4 rounded-2xl font-bold text-base bg-white text-navy-900 shadow-2xl hover:bg-slate-50 hover:-translate-y-0.5 transition-all duration-300"
          >
            <Sparkles className="w-5 h-5 text-ocean-600" />
            <span>Open AI Trip Planner</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </section>
    </div>
  )
}
