import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Pet, useReduced } from './ui.jsx'

const CARD = { type: 'spring', stiffness: 380, damping: 26 }
const BUTTON = { type: 'spring', stiffness: 300, damping: 24, delay: 0.7 }

function Sparkle({ x, y, delay, color }) {
  const reduced = useReduced()
  if (reduced) return null
  return (
    <motion.span
      className="done-spark"
      style={{ top: y, left: x }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: [0, 1.2, 0], opacity: [0, 1, 0], rotate: [0, 45, 90] }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay, repeat: 1, repeatDelay: 1.5 }}
      aria-hidden="true"
    >
      <svg width="18" height="18" viewBox="0 0 24 24">
        <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" fill={color} />
      </svg>
    </motion.span>
  )
}

function RollingCounter({ targetValue, duration = 0.4, delay = 0 }) {
  const reduced = useReduced()
  const [display, setDisplay] = useState(reduced ? targetValue : 0)

  useEffect(() => {
    if (reduced) {
      setDisplay(targetValue)
      return undefined
    }
    let frame = 0
    let start = 0
    const timeout = window.setTimeout(() => {
      const step = ts => {
        if (!start) start = ts
        const progress = Math.min((ts - start) / (duration * 1000), 1)
        const eased = 1 - (1 - progress) * (1 - progress)
        setDisplay(Math.floor(eased * targetValue))
        if (progress < 1) frame = requestAnimationFrame(step)
        else setDisplay(targetValue)
      }
      frame = requestAnimationFrame(step)
    }, delay * 1000)
    return () => {
      window.clearTimeout(timeout)
      cancelAnimationFrame(frame)
    }
  }, [targetValue, duration, delay, reduced])

  return <span className="done-num">{display}</span>
}

export function formatTake(ms) {
  const total = Math.max(0, Math.round(Number(ms) / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export default function LessonSuccess({
  title = 'That one counted.',
  subtitle = 'Back to the note.',
  stats = [],
  ctaLabel = 'Continue',
  onContinue,
  mood = 'settle'
}) {
  const reduced = useReduced()
  const [ready, setReady] = useState(reduced)

  useEffect(() => {
    if (reduced) {
      setReady(true)
      return undefined
    }
    const timer = window.setTimeout(() => setReady(true), 700)
    return () => window.clearTimeout(timer)
  }, [reduced])

  return (
    <section className="done" role="region" aria-label="Lesson completion summary" data-lesson-done="">
      <Sparkle x="12%" y="8%" delay={0.1} color="#D6FF4A" />
      <Sparkle x="78%" y="4%" delay={0.3} color="#1C1915" />
      <Sparkle x="86%" y="22%" delay={0.45} color="#C4A15A" />
      <div className="done-hero">
        <motion.div
          initial={reduced ? false : { scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={CARD}
        >
          <Pet mood={mood} className="done-pet" />
        </motion.div>
        <motion.div
          initial={reduced ? false : { y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: reduced ? 0 : 0.15 }}
        >
          <h2>{title}</h2>
          <p className="soft">{subtitle}</p>
        </motion.div>
      </div>
      <div className="done-grid">
        {stats.map((stat, index) => {
          const delay = reduced ? 0 : 0.2 + index * 0.15
          return (
            <motion.div
              key={stat.id}
              className={`done-card ${stat.theme || 'accent'}`}
              initial={reduced ? false : { scale: 0.75, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              transition={{ ...CARD, delay }}
            >
              <span className="done-label">{stat.label}</span>
              <span className="done-value">
                {stat.isNumeric && typeof stat.value === 'number' ? (
                  <RollingCounter targetValue={stat.value} delay={delay + 0.1} />
                ) : (
                  <span className="done-num">{stat.value}</span>
                )}
              </span>
            </motion.div>
          )
        })}
      </div>
      <motion.div
        initial={reduced ? false : { y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={reduced ? { duration: 0 } : BUTTON}
      >
        <motion.button
          type="button"
          className="done-cta"
          disabled={!ready}
          whileTap={reduced || !ready ? undefined : { scale: 0.97, y: 2 }}
          onClick={() => ready && onContinue?.()}
        >
          {ctaLabel}
        </motion.button>
      </motion.div>
    </section>
  )
}
