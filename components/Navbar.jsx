import React, { useEffect, useState } from 'react'
import { Compass, Menu, X, History, Sparkles } from 'lucide-react'

export default function Navbar({
  currentView,
  onNavigate,
  savedCount = 0,
  onOpenHistory,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const isHome = currentView === 'landing'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const handleNav = (view, hash) => {
    setMobileOpen(false)
    if (hash && currentView === 'landing') {
      const el = document.querySelector(hash)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }
    onNavigate(view)
    if (hash) {
      setTimeout(() => {
        const el = document.querySelector(hash)
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      }, 120)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const navLinkClass = (active = false) =>
    `relative px-3.5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
      active
        ? isHome
          ? 'text-white bg-white/15'
          : 'text-ocean-600 bg-ocean-500/10'
        : isHome
          ? 'text-slate-200/90 hover:text-white hover:bg-white/10'
          : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100/90'
    }`

  return (
    <header
      className={`no-print sticky top-0 z-50 transition-all duration-300 ${
        isHome
          ? scrolled
            ? 'bg-navy-950/90 backdrop-blur-2xl border-b border-white/10 text-white shadow-glass-lg'
            : 'bg-navy-950/45 backdrop-blur-md border-b border-white/5 text-white'
          : 'bg-white/85 backdrop-blur-2xl border-b border-slate-200/80 text-navy-900 shadow-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[72px] flex items-center justify-between">
        {/* Premium Logo */}
        <button
          onClick={() => handleNav('landing')}
          className="flex items-center gap-2.5 group focus:outline-none"
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-ocean-400 via-indigo-500 to-lavender-500 flex items-center justify-center shadow-lg shadow-ocean-500/30 group-hover:scale-105 group-hover:rotate-3 transition-all duration-300">
            <Compass className="w-5 h-5 text-white" strokeWidth={2.3} />
          </div>
          <div className="flex flex-col text-left">
            <span className="text-lg sm:text-xl font-extrabold tracking-tight leading-none">
              TripMate{' '}
              <span className={isHome ? 'text-ocean-300' : 'text-ocean-600'}>AI</span>
            </span>
            <span
              className={`text-[10px] font-semibold tracking-[0.16em] uppercase mt-0.5 ${
                isHome ? 'text-lavender-200/80' : 'text-slate-500'
              }`}
            >
              Luxury AI Travel
            </span>
          </div>
        </button>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-1">
          <button onClick={() => handleNav('landing')} className={navLinkClass(isHome)}>
            Home
          </button>
          <button onClick={() => handleNav('landing', '#destinations')} className={navLinkClass()}>
            Destinations
          </button>
          <button onClick={() => handleNav('landing', '#features')} className={navLinkClass()}>
            Features
          </button>
          <button onClick={() => handleNav('landing', '#how-it-works')} className={navLinkClass()}>
            How It Works
          </button>
          <button onClick={() => handleNav('planner')} className={navLinkClass(currentView === 'planner')}>
            AI Planner
          </button>
          <button onClick={() => handleNav('landing', '#contact')} className={navLinkClass()}>
            Contact
          </button>
        </nav>

        {/* Actions */}
        <div className="hidden lg:flex items-center gap-2.5">
          {savedCount > 0 && (
            <button
              onClick={onOpenHistory}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold border transition-all duration-200 ${
                isHome
                  ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                  : 'border-slate-200 bg-white text-navy-800 hover:border-ocean-400 hover:bg-slate-50'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Saved ({savedCount})</span>
            </button>
          )}
          <button
            onClick={() => handleNav('planner')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-ocean-500 via-indigo-500 to-lavender-500 shadow-glow hover:shadow-glow-lavender hover:-translate-y-0.5 transition-all duration-300"
          >
            <Sparkles className="w-4 h-4" />
            <span>Plan My Trip</span>
          </button>
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className={`lg:hidden p-2 rounded-xl transition-colors ${
            isHome ? 'hover:bg-white/10 text-white' : 'hover:bg-slate-100 text-navy-900'
          }`}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div
          className={`lg:hidden border-t px-4 py-4 space-y-1.5 animate-fade-in-up ${
            isHome
              ? 'bg-navy-950/95 backdrop-blur-2xl border-white/10 text-white'
              : 'bg-white/95 backdrop-blur-2xl border-slate-200 text-navy-900'
          }`}
        >
          {[
            { label: 'Home', action: () => handleNav('landing') },
            { label: 'Destinations', action: () => handleNav('landing', '#destinations') },
            { label: 'Features', action: () => handleNav('landing', '#features') },
            { label: 'How It Works', action: () => handleNav('landing', '#how-it-works') },
            { label: 'AI Planner', action: () => handleNav('planner') },
            { label: 'Contact', action: () => handleNav('landing', '#contact') },
          ].map((item) => (
            <button
              key={item.label}
              onClick={item.action}
              className={`block w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                isHome ? 'hover:bg-white/10' : 'hover:bg-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
          {savedCount > 0 && (
            <button
              onClick={() => {
                setMobileOpen(false)
                onOpenHistory()
              }}
              className={`flex items-center gap-2 w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold ${
                isHome ? 'hover:bg-white/10' : 'hover:bg-slate-100'
              }`}
            >
              <History className="w-4 h-4" /> Saved Trips ({savedCount})
            </button>
          )}
          <button
            onClick={() => handleNav('planner')}
            className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-ocean-500 via-indigo-500 to-lavender-500 shadow-glow"
          >
            <Sparkles className="w-4 h-4" /> Plan My Trip
          </button>
        </div>
      )}
    </header>
  )
}
