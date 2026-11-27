import { useState } from 'react'
import { Bone, DaySlider, MinuteSlider, ScreenError, usePhase } from '../components/ui.jsx'
import { easyTooClose, formatClock, formatDayMonth, formatWeekday, parseDateKey, scheduleDue, now } from '../logic.js'
import { getState, setBudget, setEasyDays, setLabel, useDifficulty, useKlover } from '../store.js'

const CHOICES = [
  { id: 'easy', label: 'Easy' },
  { id: 'middle', label: 'Middle' },
  { id: 'hard', label: 'Hard' }
]

export default function Difficulty() {
  const phase = usePhase('difficulty')
  const { state } = useKlover()
  const [pick, setPick] = useState(state.plan.difficulty || 'middle')
  const [days, setDays] = useState(state.plan.easyDays || 2)
  const [minutes, setMinutes] = useState(state.timer.budgetMinutes || 30)
  const [label, setLocalLabel] = useState(state.timer.label || 'Instagram')
  const [message, setMessage] = useState(state.switchNote || '')

  if (phase === 'loading') {
    return (
      <div className="stack-gap" data-screen="difficulty">
        <Bone h={44} />
        <Bone h={44} />
        <Bone h={44} />
      </div>
    )
  }
  const preview = scheduleDue(now(), days, state.plan)
  const blocked = pick === 'easy' && easyTooClose(state.plan, now())
  const lockNote = state.timer.locked && pick !== 'hard' ? 'The lock stays until midnight or until you show the work.' : ''

  return (
    <div className="stack-gap" data-screen="difficulty">
      <ScreenError id="difficulty">Difficulty didn't save. Your pick is still on screen.</ScreenError>
      <h1>Difficulty</h1>
      <div className="stack-gap choice-row">
        {CHOICES.map(choice => (
          <button key={choice.id} type="button" className="choice" aria-pressed={pick === choice.id} onClick={() => setPick(choice.id)}>
            {choice.label}
          </button>
        ))}
      </div>
      {pick === 'easy' && (
        <div className="stack-gap">
          <p className="label">Days until a new gap is due</p>
          <DaySlider
            value={days}
            onChange={value => setDays(value)}
            onCommit={value => {
              setDays(value)
              setEasyDays(value)
            }}
          />
          {blocked ? (
            <p>Your plan date is too close for a 2-day gap. Move the plan date, or use middle.</p>
          ) : (
            <p>
              Due {formatWeekday(preview.dueAt)} {formatClock(preview.dueAt)}.
              {preview.clamped && state.plan.planDate ? ` Clamped to your plan date, ${formatDayMonth(parseDateKey(state.plan.planDate).getTime())}.` : ''}
            </p>
          )}
        </div>
      )}
      {pick === 'middle' && (
        <div className="stack-gap">
          <p>Gaps come back now.</p>
          <p>No redeems.</p>
          <p>No screen-time lock.</p>
        </div>
      )}
      {pick === 'hard' && (
        <div className="stack-gap">
          <p className="label">Minutes in one block</p>
          <MinuteSlider
            value={minutes}
            disabled={state.timer.running || state.timer.locked}
            onChange={value => setMinutes(value)}
            onCommit={value => {
              setMinutes(value)
              setBudget(value)
            }}
          />
          <label className="label" htmlFor="app-label">
            Which app
          </label>
          <input
            id="app-label"
            className="field"
            maxLength={24}
            value={label}
            disabled={state.timer.running || state.timer.locked}
            onChange={e => {
              setLocalLabel(e.target.value.slice(0, 24))
              setLabel(e.target.value.slice(0, 24))
            }}
          />
          <p>You start the clock.</p>
          <p>At 0 it locks.</p>
          <p>A photo of the work opens one more block. Voice does not.</p>
        </div>
      )}
      {lockNote && <p>{lockNote}</p>}
      {message && <p>{message}</p>}
      <button
        className="btn primary"
        type="button"
        onClick={() => {
          if (pick === 'easy') setEasyDays(days)
          if (pick === 'hard') {
            setBudget(minutes)
            setLabel(label)
          }
          const ok = useDifficulty(pick)
          setMessage(ok ? getState().switchNote || '' : "Difficulty didn't save. Your pick is still on screen.")
        }}
      >
        Use this
      </button>
    </div>
  )
}

