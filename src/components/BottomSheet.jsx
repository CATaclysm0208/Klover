import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useReduced } from './ui.jsx'

const BACKDROP = { duration: 0.25, ease: [0.16, 1, 0.3, 1] }
const SHEET = { type: 'spring', damping: 28, stiffness: 320, mass: 0.8 }

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8.5 L6.5 12 L13 4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function BottomSheet({
  isOpen,
  onClose,
  title = 'Difficulty',
  options = [],
  selectedValue,
  onSelect
}) {
  const reduced = useReduced()
  const panel = useRef(null)

  useEffect(() => {
    if (!isOpen) return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return undefined
    function onKey(event) {
      if (event.key === 'Escape') {
        onClose?.()
        return
      }
      if (event.key !== 'Tab' || !panel.current) return
      const nodes = [...panel.current.querySelectorAll('button')]
      if (!nodes.length) return
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    const timer = window.setTimeout(() => panel.current?.querySelector('button')?.focus(), 30)
    return () => {
      document.removeEventListener('keydown', onKey)
      window.clearTimeout(timer)
    }
  }, [isOpen, onClose])

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="pick-root">
          <motion.button
            type="button"
            className="pick-backdrop"
            aria-label="Close"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.45 }}
            exit={{ opacity: 0 }}
            transition={reduced ? { duration: 0 } : BACKDROP}
            onClick={onClose}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="pick-sheet"
            data-sheet=""
            initial={reduced ? { opacity: 0 } : { y: '100%' }}
            animate={reduced ? { opacity: 1 } : { y: 0 }}
            exit={reduced ? { opacity: 0 } : { y: '100%' }}
            transition={reduced ? { duration: 0 } : SHEET}
          >
            <span className="pick-handle" aria-hidden="true" />
            <h2>{title}</h2>
            <div className="pick-list">
              {options.map(option => {
                const on = option.id === selectedValue
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={on ? 'pick-row on' : 'pick-row'}
                    onClick={() => {
                      onSelect?.(option.id)
                      onClose?.()
                    }}
                  >
                    <span>{option.label}</span>
                    {on && <CheckIcon />}
                  </button>
                )
              })}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
