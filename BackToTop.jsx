import React, { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'

export default function BackToTop() {
  const [show, setShow] = useState(false)

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 380)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!show) return null

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className="no-print fixed bottom-6 right-6 z-40 w-12 h-12 rounded-2xl bg-gradient-to-br from-navy-900 via-ocean-600 to-purple-600 text-white shadow-glass-lg flex items-center justify-center hover:-translate-y-1 hover:shadow-glow transition-all duration-300 border border-white/20"
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  )
}
