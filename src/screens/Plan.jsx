import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bone, DaySlider, MinuteSlider, ScreenError, usePhase } from '../components/ui.jsx'
import { formatDayMonth, parseDateKey, planHours } from '../logic.js'
import { savePlan, setBudget, setDraft, setEasyDays, setLabel, updateDailyNow, useDifficulty, useKlover } from '../store.js'

export default function Plan() {
  const phase = usePhase('plan')
  const { state } = useKlover()
  const draft = state.plan.draft
  const [step, setStep] = useState(state.plan.completed ? 7 : draft.step || 1)
  const [show, setShow] = useState(true)
  const [days, setDays] = useState(state.plan.easyDays || 2)
  const [minutes, setMinutes] = useState(state.timer.budgetMinutes || 30)
  const [label, setLocalLabel] = useState(state.timer.label || 'Instagram')

  function go(next, partial) {
    setDraft({ ...partial, step: next })
    setShow(false)
    setTimeout(() => {
      setStep(next)
      setShow(true)
    }, 200)
  }

  if (phase === 'loading') {
    return (
      <div className="stack-gap" data-screen="plan">
        <Bone h={18} w="80px" />
        <Bone h={44} />
        <Bone h={44} />
      </div>
    )
  }
  const hours = planHours(state)
  return (
    <div className="stack-gap" data-screen="plan">
      <ScreenError id="plan">The plan didn't save. Your answers are still on screen.</ScreenError>
      <h1>Plan</h1>
      {step < 7 && <p className="step">{step === 1.5 ? 1 : step} of 6</p>}
      {show && step === 1 && (
        <div className="plan-q stack-gap">
          <p>Where does this grade live?</p>
          {['AP', 'IB', 'Other'].map(name => (
            <button key={name} className="choice" type="button" onClick={() => go(name === 'Other' ? 1.5 : 2, { system: name.toLowerCase() })}>
              {name}
            </button>
          ))}
        </div>
      )}
      {show && step === 1.5 && (
        <OtherName
          value={draft.otherName || ''}
          onChange={value => setDraft({ otherName: value })}
          onNext={() => draft.otherName?.trim() && go(2, { otherName: draft.otherName.trim(), system: 'other' })}
        />
      )}
      {show && step === 2 && <Marks system={draft.system || state.plan.system} value={draft.targetGrade} onPick={grade => go(3, { targetGrade: grade })} onType={grade => setDraft({ targetGrade: grade })} onNext={() => draft.targetGrade && go(3, { targetGrade: draft.targetGrade })} />}
      {show && step === 3 && (
        <div className="plan-q stack-gap">
          <p>By when?</p>
          <button className="choice" type="button" onClick={() => go(4, { horizon: 'month' })}>
            End of this month
          </button>
          <button className="choice" type="button" onClick={() => go(4, { horizon: 'semester' })}>
            End of this semester
          </button>
        </div>
      )}
      {show && step === 4 && (
        <Want
          value={draft.want || ''}
          onChange={value => setDraft({ want: value })}
          onNext={() => draft.want?.trim() && go(5, { want: draft.want.trim() })}
        />
      )}
      {show && step === 5 && (
        <div className="plan-q stack-gap">
          <p>How should Klover explain?</p>
          <button className="choice" type="button" onClick={() => go(6, { learner: 'visual' })}>Show me</button>
          <button className="choice" type="button" onClick={() => go(6, { learner: 'auditory' })}>Say it</button>
          <button className="choice" type="button" onClick={() => go(6, { learner: 'both' })}>Both</button>
        </div>
      )}
      {show && step === 6 && (
        <div className="plan-q stack-gap">
          <p>How hard is the clock?</p>
          {['easy', 'middle', 'hard'].map(id => (
            <button key={id} className="choice" type="button" aria-pressed={draft.difficulty === id} onClick={() => setDraft({ difficulty: id })}>
              {id[0].toUpperCase() + id.slice(1)}
            </button>
          ))}
          {draft.difficulty === 'easy' && (
            <DaySlider value={days} onChange={setDays} onCommit={value => { setDays(value); setEasyDays(value); setDraft({ easyDays: value }) }} />
          )}
          {draft.difficulty === 'hard' && (
            <>
              <MinuteSlider value={minutes} onChange={setMinutes} onCommit={value => { setMinutes(value); setBudget(value); setDraft({ budgetMinutes: value }) }} disabled={state.timer.running || state.timer.locked} />
              <label className="label" htmlFor="plan-label">Which app</label>
              <input id="plan-label" className="field" maxLength={24} value={label} onChange={e => { const v = e.target.value.slice(0, 24); setLocalLabel(v); setLabel(v); setDraft({ label: v }) }} />
            </>
          )}
          <button className="btn primary" type="button" disabled={!draft.difficulty} onClick={() => { if (draft.difficulty === 'easy') setEasyDays(days); if (draft.difficulty === 'hard') { setBudget(minutes); setLabel(label) }; go(7, { difficulty: draft.difficulty, easyDays: days, budgetMinutes: minutes, label }); useDifficulty(draft.difficulty) }}>
            See the summary
          </button>
        </div>
      )}
      {show && step === 7 && (
        <Summary
          draft={{ ...draft, easyDays: days, budgetMinutes: minutes, label }}
          plan={state.plan}
          hours={hours}
          onUse={() => savePlan({ ...draft, easyDays: days, budgetMinutes: minutes, label })}
          onLine={() => updateDailyNow()}
        />
      )}
      {step > 1 && step < 7 && (
        <button className="btn text" type="button" onClick={() => go(step === 1.5 ? 1 : Math.max(1, Math.floor(step) - 1), {})}>
          Back
        </button>
      )}
    </div>
  )
}

function OtherName({ value, onChange, onNext }) {
  return (
    <div className="plan-q stack-gap">
      <p>What do you call it?</p>
      <input className="field" value={value} onChange={e => onChange(e.target.value)} aria-label="Other system" />
      <button className="btn primary" type="button" onClick={onNext}>Next</button>
    </div>
  )
}

function Marks({ system, value, onPick, onType, onNext }) {
  const ap = ['5', '4', '3', '2', '1']
  const ib = ['7', '6', '5', '4', '3', '2', '1']
  return (
    <div className="plan-q stack-gap">
      <p>What mark are you going for?</p>
      {system === 'other' ? (
        <>
          <input className="field" value={value || ''} aria-label="Your mark" onChange={e => onType(e.target.value)} />
          <button className="btn primary" type="button" onClick={onNext}>Next</button>
        </>
      ) : (
        (system === 'ib' ? ib : ap).map(mark => (
          <button key={mark} className="choice" type="button" onClick={() => onPick(mark)}>
            {system === 'ib' ? `IB ${mark}` : `AP ${mark}`}
          </button>
        ))
      )}
    </div>
  )
}

function Want({ value, onChange, onNext }) {
  return (
    <div className="plan-q stack-gap">
      <p>What do you want by then?</p>
      <textarea className="area" value={value} aria-label="What you want" onChange={e => onChange(e.target.value)} />
      <button className="btn primary" type="button" onClick={onNext}>Next</button>
    </div>
  )
}

function Summary({ draft, plan, hours, onUse, onLine }) {
  const date = plan.completed ? plan.planDate : null
  const shownDate = date ? formatDayMonth(parseDateKey(date).getTime()) : 'the date you picked'
  return (
    <div className="plan-q stack-gap">
      <p>Learner: {draft.learner || plan.learner}</p>
      <p>The mark: {draft.targetGrade || plan.targetGrade}</p>
      <p>Date: {plan.planDate ? formatDayMonth(parseDateKey(plan.planDate).getTime()) : shownDate}</p>
      <p>{draft.want || plan.want}</p>
      <p>Difficulty: {draft.difficulty || plan.difficulty}</p>
      {(draft.difficulty || plan.difficulty) === 'easy' && <p>{draft.easyDays || plan.easyDays} days</p>}
      {(draft.difficulty || plan.difficulty) === 'hard' && <p>{draft.budgetMinutes || 30} min · {draft.label || 'Instagram'}</p>}
      <p>About {hours.hours} hours. {hours.perDay || 0} concepts a day. No price.</p>
      <button className="btn primary" type="button" onClick={onUse}>Use this plan</button>
      <button className="btn" type="button" onClick={onLine}>Update today's line</button>
      <Link to="/difficulty">Change the difficulty</Link>
    </div>
  )
}

