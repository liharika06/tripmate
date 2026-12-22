import React from 'react'
import { Compass, Globe, Mail, MapPin, ShieldCheck, Sparkles } from 'lucide-react'

export default function Footer({ onNavigate }) {
  const scrollTo = (hash) => {
    onNavigate('landing')
    setTimeout(() => {
      const el = document.querySelector(hash)
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  return (
    <footer
      id="contact"
      className="no-print bg-navy-950 text-slate-300 border-t border-white/10 relative overflow-hidden"
    >
      <div className="absolute -top-24 left-1/3 w-96 h-96 bg-ocean-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 right-1/4 w-96 h-96 bg-lavender-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/10">
          {/* Brand */}
          <div className="lg:col-span-1 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-ocean-400 via-indigo-500 to-lavender-500 flex items-center justify-center shadow-lg">
                <Compass className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-extrabold text-white tracking-tight">
                TripMate <span className="text-ocean-400">AI</span>
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Your intelligent multi-agent travel companion powered by FastAPI, LangGraph, Groq,
              Tavily, AviationStack &amp; PostgreSQL.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-emerald-300 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Zero Fabricated Prices Guarantee
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-4">Explore</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button onClick={() => onNavigate('landing')} className="hover:text-ocean-300 transition-colors">
                  Home
                </button>
              </li>
              <li>
                <button onClick={() => scrollTo('#destinations')} className="hover:text-ocean-300 transition-colors">
                  Popular Destinations
                </button>
              </li>
              <li>
                <button onClick={() => scrollTo('#features')} className="hover:text-ocean-300 transition-colors">
                  6 AI Agents
                </button>
              </li>
              <li>
                <button onClick={() => scrollTo('#how-it-works')} className="hover:text-ocean-300 transition-colors">
                  How It Works
                </button>
              </li>
              <li>
                <button onClick={() => scrollTo('#faq')} className="hover:text-ocean-300 transition-colors">
                  FAQ
                </button>
              </li>
            </ul>
          </div>

          {/* Platform */}
          <div>
            <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-4">Platform</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button onClick={() => onNavigate('planner')} className="hover:text-ocean-300 transition-colors">
                  AI Trip Planner
                </button>
              </li>
              <li>
                <a
                  href="/docs"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-ocean-300 transition-colors"
                >
                  FastAPI Swagger Docs
                </a>
              </li>
              <li>
                <a
                  href="/api/health"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-ocean-300 transition-colors"
                >
                  System Health Status
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-bold text-sm uppercase tracking-wider mb-4">Contact</h4>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-ocean-400 shrink-0" />
                <span>hello@tripmate.ai</span>
              </li>
              <li className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-lavender-400 shrink-0" />
                <span>Hyderabad, India • Global Support</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-skybrand-400 shrink-0" />
                <span>24/7 AI Trip Assistance</span>
              </li>
            </ul>
            <button
              onClick={() => onNavigate('planner')}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-ocean-500 to-lavender-500 hover:opacity-95 transition-opacity"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Launch AI Planner
            </button>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} TripMate AI. Crafted for modern intelligent travel.</p>
          <p>Always confirm live flight fares &amp; hotel availability on official booking platforms.</p>
        </div>
      </div>
    </footer>
  )
}
