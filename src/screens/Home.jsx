import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BottomSheet from '../components/BottomSheet.jsx'
import CountUp from '../components/CountUp/CountUp.jsx'
import StreakGoal from '../components/StreakGoal.jsx'
import StreakMilestone from '../components/StreakMilestone.jsx'
import Welcome from '../components/Welcome.jsx'
import { Bone, Pet, ScreenError, usePhase, useReduced } from '../components/ui.jsx'
import { dueGaps, localDateKey, nextLockedRoom, now } from '../logic.js'
import { commitStreakGoal, dismissMilestone, dismissWelcome, finishWelcome, markStreakPainted, setPetName, useDifficulty, useKlover } from '../store.js'

const DIFFICULTIES = [
  { id: 'easy', label: 'Easy' },
  { id: 'middle', label: 'Middle' },
  { id: 'hard', label: 'Hard' }
]

export default function Home() {
  const phase = usePhase('home')
  const reduced = useReduced()
  const navigate = useNavigate()
  const { state } = useKlover()
  const [name, setName] = useState('')
  const [sheet, setSheet] = useState(false)
  const today = localDateKey(now())
  const from = state.streakPaint?.to ?? 0
  const countThisVisit = useRef(sessionStorage.getItem('klover.streakDay') !== today)
  const due = dueGaps(state, now())
  const primary = due[0]
  const lockedRoom = nextLockedRoom(state)

  useEffect(() => {
    if (!countThisVisit.current) return undefined
    const t = setTimeout(() => {
      sessionStorage.setItem('klover.streakDay', today)
      markStreakPainted()
    }, 400)
    return () => clearTimeout(t)
  }, [today])

  if (phase === 'loading') {
    return (
      <div className="stack-gap" data-screen="home">
        <Bone h={44} w="140px" />
        <Bone h={18} />
        <Bone h={120} />
      </div>
    )
  }
  const hard = state.plan.difficulty === 'hard' || state.timer.locked
  const celebrate = state.welcomeSeen && (state.streak === 1 || state.streak === 7) && Number(state.seenMilestone || 0) < state.streak
  return (
    <div className="stack-gap" data-screen="home">
      <div className="home-rest" aria-hidden={(!state.welcomeSeen || celebrate || sheet) ? true : undefined}>
      <ScreenError id="home">Your home didn't load. Your notes are still here.</ScreenError>
      <div className="chips">
        <span className="chip">
          Streak{' '}
          {reduced || !countThisVisit.current ? (
            <span className="reserve">{state.streak}</span>
          ) : (
            <CountUp to={state.streak} from={from} duration={0.28} easing="easeOut" mode="count" trigger="load" replayOnHover={false} />
          )}
        </span>
        <button className="chip plain" type="button" onClick={() => setSheet(true)}>
          {label(state.plan.difficulty)}
        </button>
      </div>
      {state.streak === 0 && <p>Paste something and teach it back.</p>}
      <p>{state.daily.text}</p>
      {state.welcomeSeen && !state.streakGoal && !celebrate && (
        <StreakGoal illustration={<Pet mood={state.mood} />} onCommit={commitStreakGoal} />
      )}
      {hard && state.timer.locked && (
        <Link to="/time">
          {state.timer.label || 'Instagram'} is locked.
        </Link>
      )}
      {hard && state.timer.running && !state.timer.locked && <p className="soft">{state.timer.label} is running.</p>}
      <section className="card">
        <div className="chips" style={{ justifyContent: 'space-between' }}>
          <div>
            {state.petName ? <p className="pet-name">{state.petName}</p> : <p className="soft">Name your pet once.</p>}
            <p>{lockedRoom ? `Next room: ${lockedRoom.name}. ${lockedRoom.reason}` : 'Every room you earned is open.'}</p>
          </div>
          <Pet mood={state.mood} />
        </div>
        {!state.petName && (
          <form
            className="stack-gap"
            style={{ marginTop: 12 }}
            onSubmit={e => {
              e.preventDefault()
              setPetName(name)
            }}
          >
            <label className="label" htmlFor="pet-name">
              Pet name
            </label>
            <input id="pet-name" className="field" maxLength={24} value={name} onChange={e => setName(e.target.value)} />
            <button className="btn" type="submit">
              Save name
            </button>
          </form>
        )}
      </section>
      <div className="row-actions">
        {primary ? (
          <Link className="btn primary" to={`/bot?concept=${primary.conceptId}`}>
            Continue the {primary.conceptTitle} gap
          </Link>
        ) : (
          <Link className="btn primary" to="/notes">
            Paste a note
          </Link>
        )}
        {primary && (
          <Link className="btn" to="/notes">
            Paste a note
          </Link>
        )}
        {!primary && state.gaps.some(g => g.status === 'open' || g.status === 'drilling') && (
          <Link className="btn" to="/bot">
            Continue the open gap
          </Link>
        )}
        <Link className="btn" to="/plan">
          {state.plan.completed ? 'Open the plan' : 'Pick a mark and a date'}
        </Link>
        <Link className="btn" to="/stack">
          Concept stack
        </Link>
        <Link className="btn" to="/cards">
          Flashcards
        </Link>
        <Link className="btn" to="/quiz">
          Quiz
        </Link>
        <Link className="btn" to="/match">
          Mix and match
        </Link>
        <Link className="btn" to="/progress">
          Progress
        </Link>
        {state.plan.difficulty === 'hard' && (
          <Link className="btn" to="/time">
            Open the clock
          </Link>
        )}
      </div>
      </div>
      {phase === 'ready' && !state.welcomeSeen && (
        <Welcome
          onExit={dismissWelcome}
          onComplete={answers => {
            const result = finishWelcome(answers)
            if (result.goPlan) navigate('/plan')
          }}
        />
      )}
      {phase === 'ready' && celebrate && (
        <StreakMilestone
          streakCount={state.streak}
          streakUnitLabel={state.streak === 1 ? 'day streak' : 'day streak'}
          speechBubbleText={state.streak >= 7 ? 'Seven counted days. Come back tomorrow and it keeps going.' : 'A streak starts when a reteach counts. Come back tomorrow and it grows.'}
          studyDates={state.studyDates}
          today={today}
          onComplete={dismissMilestone}
        />
      )}
      <BottomSheet
        isOpen={sheet}
        onClose={() => setSheet(false)}
        title="Difficulty"
        options={DIFFICULTIES}
        selectedValue={state.plan.difficulty}
        onSelect={useDifficulty}
      />
    </div>
  )
}

function label(value) {
  if (value === 'easy') return 'Easy'
  if (value === 'hard') return 'Hard'
  return 'Middle'
}
