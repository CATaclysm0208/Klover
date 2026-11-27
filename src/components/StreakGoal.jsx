import { useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { useReduced } from './ui.jsx'

const BUBBLE = { duration: 0.18, ease: [0.16, 1, 0.3, 1] }
const ROW = { type: 'spring', stiffness: 450, damping: 35 }
const BUTTON = { duration: 0.2, ease: 'easeOut' }

const OPTIONS = [
  {
    id: '7-days',
    days: 7,
    label: '7 days',
    rewardLabel: 'One week',
    feedbackMessage: "You'll come back often enough for the idea to stick."
  },
  {
    id: '14-days',
    days: 14,
    label: '14 days',
    rewardLabel: 'Two weeks',
    feedbackMessage: 'Long enough for a gap to come back and get closed.'
  },
  {
    id: '30-days',
    days: 30,
    label: '30 days',
    rewardLabel: 'One month',
    feedbackMessage: 'A month turns the reteach into the way you study.'
  },
  {
    id: '50-days',
    days: 50,
    label: '50 days',
    rewardLabel: 'Fifty days',
    feedbackMessage: 'The long goal. One counted reteach each day.'
  }
]

function CheckIcon() {
  return (
    <svg className="goal-check" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8.5 L6.5 12 L13 4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function StreakGoal({
  defaultMessage = 'Pick how many days you want to keep the streak.',
  options = OPTIONS,
  defaultSelectedId = null,
  onCommit,
  commitLabel = 'Commit to this goal',
  illustration
}) {
  const [selectedId, setSelectedId] = useState(defaultSelectedId)
  const reduced = useReduced()
  const labelId = useId()
  const buttons = useRef(new Map())
  const selected = options.find(option => option.id === selectedId) || null
  const message = selected ? selected.feedbackMessage : defaultMessage

  function choose(option) {
    setSelectedId(option.id)
  }

  function onKeyDown(event) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    if (!options.length) return
    const index = Math.max(0, options.findIndex(option => option.id === selectedId))
    const next = options[(index + (event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length]
    choose(next)
    buttons.current.get(next.id)?.focus()
  }

  return (
    <div className="goal" data-streak-goal="">
      <div className="goal-bubble-wrap">
        <div className="goal-bubble" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={selectedId || 'default'}
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 1 } : { opacity: 0, y: -3 }}
              transition={BUBBLE}
            >
              {message}
            </motion.p>
          </AnimatePresence>
          <span className="goal-tail" aria-hidden="true" />
        </div>
      </div>
      <div className="goal-art">{illustration}</div>
      <div role="radiogroup" aria-labelledby={labelId} className="goal-list" onKeyDown={onKeyDown}>
        <span id={labelId} className="sr-only">Select your streak goal</span>
        {options.map(option => {
          const on = option.id === selectedId
          return (
            <motion.button
              key={option.id}
              ref={node => {
                if (node) buttons.current.set(option.id, node)
                else buttons.current.delete(option.id)
              }}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => choose(option)}
              whileTap={reduced ? undefined : { scale: 0.985 }}
              transition={ROW}
              className={on ? 'goal-row on' : 'goal-row'}
            >
              <span>{option.label}</span>
              <span className="goal-reward">
                {option.rewardLabel}
                {on && <CheckIcon />}
              </span>
            </motion.button>
          )
        })}
      </div>
      <motion.button
        type="button"
        className="goal-commit"
        disabled={!selected}
        onClick={() => selected && onCommit?.(selected)}
        whileTap={selected && !reduced ? { scale: 0.98, y: 2 } : undefined}
        animate={{
          backgroundColor: selected ? '#D6FF4A' : '#E3DACB',
          color: selected ? '#1C1915' : '#5E584E',
          boxShadow: selected ? '0 4px 0 #1C1915' : '0 4px 0 #C9BBA6'
        }}
        transition={BUTTON}
      >
        {commitLabel}
      </motion.button>
    </div>
  )
}
