import React, { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import LandingPage from './components/LandingPage'
import TripPlannerForm from './components/TripPlannerForm'
import AgentProcessingScreen from './components/AgentProcessingScreen'
import TravelPlanResults from './components/TravelPlanResults'
import HistoryDrawer from './components/HistoryDrawer'
import Footer from './components/Footer'
import BackToTop from './components/BackToTop'
import Toast from './components/Toast'
import { AGENT_PIPELINE } from './data/destinations'
import { fetchHealth, generatePlan, streamTravelPlan } from './services/api'

const STORAGE_KEY = 'tripmate_saved_plans_v1'

export default function App() {
  const [view, setView] = useState('landing') // 'landing' | 'planner' | 'processing' | 'results'
  const [prefillPrompt, setPrefillPrompt] = useState('')
  const [prefillDest, setPrefillDest] = useState('')
  const [serviceHealth, setServiceHealth] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  // Processing state
  const [processingDest, setProcessingDest] = useState('your trip')
  const [activeThreadId, setActiveThreadId] = useState('')
  const [agentStates, setAgentStates] = useState({})
  const [activeNode, setActiveNode] = useState('')

  // Active & saved plans
  const [currentPlan, setCurrentPlan] = useState(null)
  const [savedPlans, setSavedPlans] = useState([])
  const [historyOpen, setHistoryOpen] = useState(false)
  const [toast, setToast] = useState(null)

  useEffect(() => {
    fetchHealth()
      .then((data) => setServiceHealth(data))
      .catch(() => {
        // Backend may not be running yet; UI stays fully usable.
      })

    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setSavedPlans(parsed)
      }
    } catch {
      // ignore invalid storage
    }
  }, [])

  const savePlanLocally = (plan) => {
    if (!plan || !plan.thread_id) return
    setSavedPlans((prev) => {
      const filtered = prev.filter((p) => p.thread_id !== plan.thread_id)
      const next = [plan, ...filtered].slice(0, 12)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore quota errors
      }
      return next
    })
  }

  const handleDeletePlan = (threadId) => {
    setSavedPlans((prev) => {
      const next = prev.filter((p) => p.thread_id !== threadId)
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
      return next
    })
  }

  const handleQuickPrompt = (prompt, destination = '') => {
    setPrefillPrompt(prompt || '')
    setPrefillDest(destination || '')
    setErrorMessage('')
    setView('planner')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleGenerateTrip = async (payload) => {
    setErrorMessage('')
    setProcessingDest(payload.destination || 'your destination')
    setActiveThreadId('')
    setAgentStates({})
    setActiveNode(AGENT_PIPELINE[0].node)
    setView('processing')
    window.scrollTo({ top: 0, behavior: 'smooth' })

    const markNextRunning = (completedNode) => {
      const idx = AGENT_PIPELINE.findIndex((a) => a.node === completedNode)
      if (idx >= 0 && idx + 1 < AGENT_PIPELINE.length) {
        setActiveNode(AGENT_PIPELINE[idx + 1].node)
      } else {
        setActiveNode('')
      }
    }

    try {
      const result = await streamTravelPlan(payload, {
        onStart: (ev) => {
          setActiveThreadId(ev.thread_id || '')
          setActiveNode(AGENT_PIPELINE[0].node)
        },
        onAgentUpdate: (ev) => {
          setAgentStates((prev) => ({
            ...prev,
            [ev.node]: {
              status: ev.trace?.status || 'completed',
              summary: ev.trace?.summary || 'Finished step.',
            },
          }))
          markNextRunning(ev.node)
        },
        onComplete: (planResult) => {
          handlePlanComplete(planResult)
        },
      })

      if (!result) {
        const fallback = await generatePlan(payload)
        handlePlanComplete(fallback)
      }
    } catch (err) {
      setErrorMessage(
        err.message ||
          'Could not connect to the TripMate AI backend. Please ensure FastAPI is running on port 8000.',
      )
      setToast({
        type: 'error',
        title: 'Planning Error',
        message: err.message || 'Unable to generate your travel plan right now.',
      })
      setView('planner')
    }
  }

  const handlePlanComplete = (plan) => {
    if (!plan) return
    if (plan.status === 'validation_error') {
      const msg =
        (plan.errors || []).join(' ') ||
        'Please check your trip details and try again.'
      setErrorMessage(msg)
      setView('planner')
      return
    }
    setCurrentPlan(plan)
    savePlanLocally(plan)
    setToast({
      type: 'success',
      title: 'Your Trip Is Ready!',
      message: `Generated ${plan.request_summary?.num_days || ''}-day plan for ${plan.request_summary?.destination || 'your trip'}.`,
    })
    setTimeout(() => {
      setView('results')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }, 350)
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        currentView={view}
        onNavigate={(nextView) => {
          setErrorMessage('')
          setView(nextView)
        }}
        savedCount={savedPlans.length}
        onOpenHistory={() => setHistoryOpen(true)}
      />

      <main className="flex-1">
        {view === 'landing' && (
          <LandingPage
            onStartPlanning={() => {
              setErrorMessage('')
              setView('planner')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            onQuickPrompt={handleQuickPrompt}
          />
        )}

        {view === 'planner' && (
          <TripPlannerForm
            initialPrompt={prefillPrompt}
            initialDestination={prefillDest}
            serviceHealth={serviceHealth}
            onSubmit={handleGenerateTrip}
            errorMessage={errorMessage}
          />
        )}

        {view === 'processing' && (
          <AgentProcessingScreen
            destinationLabel={processingDest}
            threadId={activeThreadId}
            agentStates={agentStates}
            activeNode={activeNode}
          />
        )}

        {view === 'results' && (
          <TravelPlanResults
            plan={currentPlan}
            onNotify={(t) => setToast(t)}
            onPlanAnother={() => {
              setErrorMessage('')
              setView('planner')
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        )}
      </main>

      <Footer onNavigate={(v) => setView(v)} />
      <BackToTop />
      <Toast toast={toast} onDismiss={() => setToast(null)} />

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        savedPlans={savedPlans}
        onSelectPlan={(plan) => {
          setCurrentPlan(plan)
          setView('results')
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onDeletePlan={handleDeletePlan}
      />
    </div>
  )
}
