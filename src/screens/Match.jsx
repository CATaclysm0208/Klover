import { useState } from 'react'
import { Bone, ScreenError, usePhase } from '../components/ui.jsx'
import { termsFromNotes } from '../logic.js'
import { completeMatch, useKlover } from '../store.js'

export default function Match() {
  const phase = usePhase('match')
  const { state } = useKlover()
  const pairs = termsFromNotes(state)
  const [left, setLeft] = useState(null)
  const [right, setRight] = useState(null)
  const [done, setDone] = useState([])
  const [miss, setMiss] = useState('')
  const [counted, setCounted] = useState(false)

  if (phase === 'loading') {
    return (
      <div className="stack-gap" data-screen="match">
        <Bone h={44} />
        <Bone h={44} />
        <Bone h={44} />
      </div>
    )
  }
  if (pairs.length < 4) {
    return (
      <div data-screen="match">
        <ScreenError id="match">The match didn't load.</ScreenError>
        <p>This needs a note with at least four terms.</p>
      </div>
    )
  }

  function pick(side, term) {
    const nextLeft = side === 'left' ? term : left
    const nextRight = side === 'right' ? term : right
    setLeft(nextLeft)
    setRight(nextRight)
    if (!nextLeft || !nextRight) return
    if (nextLeft === nextRight) {
      const nextDone = [...done, nextLeft]
      setDone(nextDone)
      setMiss('')
      setLeft(null)
      setRight(null)
      if (nextDone.length === pairs.length && !counted) {
        setCounted(true)
        completeMatch()
      }
    } else {
      setMiss(`Those two don't belong: ${nextLeft} and ${nextRight}.`)
      setLeft(null)
      setRight(null)
    }
  }

  const meanings = [...pairs].reverse()
  return (
    <div className="stack-gap" data-screen="match">
      <ScreenError id="match">The match didn't load.</ScreenError>
      <h1>Mix and match</h1>
      <div className="board">
        <div className="stack-gap">
          {pairs.map(pair => (
            <button key={pair.term} type="button" className="pair" aria-pressed={left === pair.term} disabled={done.includes(pair.term)} onClick={() => pick('left', pair.term)}>
              {pair.term}
            </button>
          ))}
        </div>
        <div className="stack-gap">
          {meanings.map(pair => (
            <button key={pair.meaning} type="button" className="pair" aria-pressed={right === pair.term} disabled={done.includes(pair.term)} onClick={() => pick('right', pair.term)}>
              {pair.meaning}
            </button>
          ))}
        </div>
      </div>
      {miss && <p>{miss}</p>}
      {done.length === pairs.length && <p>That board counts. Every pair matched.</p>}
    </div>
  )
}
