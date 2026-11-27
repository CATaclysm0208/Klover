import { useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { Pet, useReduced } from './ui.jsx'

const POP = { type: 'spring', stiffness: 450, damping: 28 }
const LAYOUT = { type: 'spring', stiffness: 320, damping: 32 }

const STEPS = [
  {
    id: 'hello',
    type: 'dialog',
    message: 'Hi. Paste a note, then teach it back in your own words.',
    buttonText: 'Continue'
  },
  {
    id: 'next',
    type: 'dialog',
    message: 'Two questions. Then you pick the mark and the date.',
    buttonText: 'Continue'
  },
  {
    id: 'grade-home',
    type: 'question',
    prompt: 'Where does this grade live?',
    buttonText: 'Continue',
    options: [
      { id: 'ap', label: 'AP' },
      { id: 'ib', label: 'IB' },
      { id: 'other', label: 'Other' }
    ]
  },
  {
    id: 'explain',
    type: 'question',
    prompt: 'How should Klover explain?',
    buttonText: 'Continue',
    options: [
      { id: 'visual', label: 'Show me' },
      { id: 'auditory', label: 'Say it' },
      { id: 'both', label: 'Both' }
    ]
  }
]

function BackIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 6 L8 12 L14 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8.5 L6.5 12 L13 4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function Welcome({ onComplete, onExit }) {
  const reduced = useReduced()
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const [selected, setSelected] = useState(null)
  const step = STEPS[index] || STEPS[0]
  const isQuestion = step.type === 'question'
  const progress = ((index + 1) / STEPS.length) * 100
  const blocked = isQuestion && !selected
  const pop = reduced ? { duration: 0.15 } : POP
  const layout = reduced ? { duration: 0 } : LAYOUT

  function finish(nextAnswers) {
    onComplete?.({
      system: nextAnswers['grade-home'],
      learner: nextAnswers.explain
    })
  }

  function next() {
    if (blocked) return
    if (isQuestion) {
      const updated = { ...answers, [step.id]: selected }
      setAnswers(updated)
      setSelected(null)
      if (index < STEPS.length - 1) setIndex(index + 1)
      else finish(updated)
      return
    }
    if (index < STEPS.length - 1) setIndex(index + 1)
    else finish(answers)
  }

  function back() {
    if (index === 0) {
      onExit?.()
      return
    }
    const previous = STEPS[index - 1]
    setIndex(index - 1)
    setSelected(previous.type === 'question' ? answers[previous.id] || null : null)
  }

  const pet = (
    <motion.div layoutId="mascot-avatar" transition={layout} className={isQuestion ? 'welcome-pet sm' : 'welcome-pet'}>
      <Pet mood="calm" className="welcome-pet-svg" />
    </motion.div>
  )

  return createPortal(
    <div className="welcome-overlay">
      <div className="welcome" role="region" aria-label="Onboarding" data-welcome="">
        <header className="welcome-bar">
          <button type="button" className="welcome-back" onClick={back} aria-label="Go to previous step">
            <BackIcon />
          </button>
          {isQuestion ? (
            <div className="welcome-track" aria-hidden="true">
              <motion.span
                className="welcome-fill"
                initial={false}
                animate={{ width: `${progress}%` }}
                transition={{ duration: reduced ? 0 : 0.35, ease: 'easeOut' }}
              />
            </div>
          ) : (
            <span className="welcome-track spacer" />
          )}
        </header>
        <LayoutGroup>
        <div className="welcome-body">
          {!isQuestion ? (
            <div className="welcome-hero">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step.id}
                  className="welcome-bubble"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: -10 }}
                  transition={pop}
                >
                  <p>{step.message}</p>
                </motion.div>
              </AnimatePresence>
              {pet}
            </div>
          ) : (
            <div className="welcome-ask">
              <div className="welcome-row">
                {pet}
                <motion.div
                  className="welcome-bubble side"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, x: -10 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  transition={pop}
                >
                  <p>{step.prompt}</p>
                </motion.div>
              </div>
              <div role="radiogroup" aria-label={step.prompt} className="welcome-options">
                {step.options.map((option, optionIndex) => {
                  const on = selected === option.id
                  return (
                    <motion.button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      className={on ? 'welcome-option on' : 'welcome-option'}
                      onClick={() => setSelected(option.id)}
                      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: reduced ? 0.12 : 0.25, delay: reduced ? 0 : 0.1 + optionIndex * 0.05 }}
                    >
                      <span>{option.label}</span>
                      <span className={on ? 'welcome-tick on' : 'welcome-tick'}>{on && <CheckIcon />}</span>
                    </motion.button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
        </LayoutGroup>
        <footer className="welcome-foot">
          <button type="button" className="welcome-go" onClick={next} disabled={blocked}>
            {step.buttonText || 'Continue'}
          </button>
        </footer>
      </div>
    </div>,
    document.body
  )
}
