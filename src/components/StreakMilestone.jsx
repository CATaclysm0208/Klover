import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { addLocalDays, localDateKey, parseDateKey } from '../logic.js'
import { useReduced } from './ui.jsx'

const POP = { type: 'spring', stiffness: 380, damping: 22 }
const SLIDE = { type: 'spring', stiffness: 320, damping: 28 }
const CALENDAR = { type: 'spring', stiffness: 340, damping: 24 }
const CTA = { type: 'spring', stiffness: 300, damping: 28 }

const PARTICLES = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * 360
  const distance = 110 + (i % 3) * 35
  const rad = (angle * Math.PI) / 180
  return {
    id: i,
    x: Math.cos(rad) * distance,
    y: Math.sin(rad) * distance,
    scale: 0.6 + (i % 3) * 0.4,
    rotation: angle + 45,
    color: i % 2 === 0 ? '#D6FF4A' : '#C4A15A'
  }
})

const LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

export function weekFromStudy(studyDates = [], todayKey = localDateKey()) {
  const today = parseDateKey(todayKey)
  const start = addLocalDays(today.getTime(), -today.getDay())
  return LABELS.map((dayLabel, index) => {
    const key = localDateKey(addLocalDays(start, index))
    return {
      dayLabel,
      completed: studyDates.includes(key),
      isToday: key === todayKey
    }
  })
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8.5 L6.5 12 L13 4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function StreakMilestone({
  streakCount = 1,
  streakUnitLabel = 'day streak',
  speechBubbleText = 'A streak starts when a reteach counts. Come back tomorrow and it grows.',
  studyDates = [],
  today,
  ctaLabel = 'Keep going',
  onComplete
}) {
  const reduced = useReduced()
  const [phase, setPhase] = useState(reduced ? 5 : 0)
  const days = weekFromStudy(studyDates, today || localDateKey())

  useEffect(() => {
    if (reduced) {
      setPhase(5)
      return undefined
    }
    const timers = [
      window.setTimeout(() => setPhase(1), 600),
      window.setTimeout(() => setPhase(2), 1100),
      window.setTimeout(() => setPhase(3), 2000),
      window.setTimeout(() => setPhase(4), 2800),
      window.setTimeout(() => setPhase(5), 3600)
    ]
    return () => timers.forEach(timer => window.clearTimeout(timer))
  }, [reduced])

  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [])

  return createPortal(
    <div className="mile-overlay">
      <div className="mile" role="dialog" aria-modal="true" aria-label="Streak celebration" data-milestone="">
        <AnimatePresence>
          {phase < 2 && (
            <motion.div
              className="mile-dark"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            >
              <motion.span
                className="mile-ember"
                animate={reduced ? undefined : { scale: [1, 1.25, 1], opacity: [0.8, 1, 0.8] }}
                transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
              />
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {phase === 1 && (
            <div className="mile-burst" aria-hidden="true">
              {PARTICLES.map(particle => (
                <motion.span
                  key={particle.id}
                  className="mile-bit"
                  style={{ background: particle.color }}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                  animate={{
                    x: particle.x,
                    y: particle.y,
                    scale: [0, particle.scale, 0],
                    opacity: [1, 1, 0],
                    rotate: particle.rotation
                  }}
                  transition={{ duration: 0.65, ease: 'easeOut' }}
                />
              ))}
            </div>
          )}
        </AnimatePresence>
        <div className="mile-speech">
          {phase >= 3 && (
            <motion.p
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: -16, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={reduced ? { duration: 0 } : SLIDE}
            >
              {speechBubbleText}
            </motion.p>
          )}
        </div>
        <div className="mile-hero">
          {phase >= 2 && (
            <motion.div
              className="mile-mark"
              initial={reduced ? { opacity: 1 } : { scale: 0.2, y: 20, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={reduced ? { duration: 0 } : POP}
            />
          )}
          {phase >= 2 && (
            <motion.div
              initial={reduced ? { opacity: 1 } : { scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={reduced ? { duration: 0 } : { ...POP, delay: 0.15 }}
            >
              <p className="mile-count">{streakCount}</p>
              <p className="mile-unit">{streakUnitLabel}</p>
            </motion.div>
          )}
        </div>
        <div className="mile-week-slot">
          {phase >= 4 && (
            <motion.div
              className="mile-week"
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? { duration: 0 } : CALENDAR}
            >
              {days.map(day => {
                const active = day.isToday && day.completed
                return (
                  <div key={day.dayLabel} className="mile-day">
                    <span className={active || day.isToday ? 'on' : ''}>{day.dayLabel}</span>
                    {active ? (
                      <motion.span
                        className="mile-dot on"
                        initial={reduced ? { scale: 1 } : { scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={reduced ? { duration: 0 } : { ...POP, delay: 0.1 }}
                      >
                        <CheckIcon />
                      </motion.span>
                    ) : (
                      <span className={day.completed ? 'mile-dot on' : 'mile-dot'}>{day.completed ? <CheckIcon /> : null}</span>
                    )}
                  </div>
                )
              })}
            </motion.div>
          )}
        </div>
        <div className="mile-cta-slot">
          {phase >= 5 && (
            <motion.button
              type="button"
              className="mile-cta"
              onClick={onComplete}
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? { duration: 0 } : CTA}
              whileTap={reduced ? undefined : { scale: 0.98 }}
            >
              {ctaLabel}
            </motion.button>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
