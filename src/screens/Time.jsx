import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CountUp from '../components/CountUp/CountUp.jsx'
import { Bone, MinuteSlider, ScreenError, StudyRow, usePhase, useReduced, useStagger } from '../components/ui.jsx'
import { formatWhen, now, proofTextOk } from '../logic.js'
import {
  clearPhotoDraft,
  deleteProof,
  endEarly,
  getUi,
  setBudget,
  setLabel,
  setPhotoDraft,
  startTimer,
  submitProof,
  toggleProof,
  useKlover
} from '../store.js'

export default function Time() {
  const phase = usePhase('time')
  const reduced = useReduced()
  const stagger = useStagger('time')
  const { state, ui } = useKlover()
  const [minutes, setMinutes] = useState(state.timer.budgetMinutes || 30)
  const [label, setLocalLabel] = useState(state.timer.label || 'Instagram')
  const [tick, setTick] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [minutePair, setMinutePair] = useState({ from: state.timer.budgetMinutes || 30, to: state.timer.budgetMinutes || 30 })
  const draft = ui.photoDraft || {}

  useEffect(() => {
    const t = setInterval(() => setTick(n => n + 1), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => () => {
    const current = getUi().photoDraft
    if (current && !current.saved) clearPhotoDraft()
  }, [])

  const budget = state.timer.runBudget || state.timer.budgetMinutes
  const remainMs = state.timer.running && state.timer.startedAt ? Math.max(0, budget * 60000 - (now() - state.timer.startedAt)) : budget * 60000
  const minute = state.timer.running ? Math.floor(remainMs / 60000) : state.timer.budgetMinutes
  useEffect(() => {
    setMinutePair(pair => (pair.to === minute ? pair : { from: pair.to, to: minute }))
  }, [minute])

  if (phase === 'loading') {
    return (
      <div className="stack-gap" data-screen="time">
        <Bone h={36} w="120px" />
        <Bone h={44} />
      </div>
    )
  }
  const hard = state.plan.difficulty === 'hard'
  const locked = state.timer.locked
  if (!hard && !locked) {
    return (
      <div className="stack-gap" data-screen="time">
        <ScreenError id="time">That proof didn't save. The photo is still here. Time was not added.</ScreenError>
        {draft.saved && (
          <div className="stack-gap">
            <img className="proof-photo" alt="The work you saved" src={draft.photo} />
            <p>{draft.explanation}</p>
            <p>Saved. This is the proof.</p>
          </div>
        )}
        <p>Screen time is a hard-mode rule.</p>
        <Link className="btn" to="/difficulty">Open difficulty</Link>
      </div>
    )
  }

  const mm = String(Math.floor(remainMs / 60000)).padStart(2, '0')
  const ss = String(Math.floor((remainMs % 60000) / 1000)).padStart(2, '0')
  void tick

  return (
    <div className="stack-gap" data-screen="time">
      <ScreenError id="time">That proof didn't save. The photo is still here. Time was not added.</ScreenError>
      {draft.photo && ui.phase.time === 'error' && <img className="proof-photo" alt="The work you attached" src={draft.photo} />}
      <h1>Clock</h1>
      {locked && (
        <section className="sheet" role="dialog" aria-labelledby="lock-title">
          <h2 id="lock-title" className="lock-title">{state.timer.label || 'Instagram'} is at 0.</h2>
          <p>You set {state.timer.budgetMinutes} minutes. More time opens when you show the work.</p>
          {!hard && <p>The lock stays until midnight or until you show the work.</p>}
          {state.timer.awayNote && <p>The clock kept going while this page was closed.</p>}
          <button className="btn primary" type="button" onClick={() => setShowForm(true)}>Show the work</button>
          {showForm && !draft.saved && <ProofForm concepts={state.notes.flatMap(n => n.concepts)} draft={draft} />}
        </section>
      )}
      {draft.saved && (
        <div className="stack-gap">
          <img className="proof-photo" alt="The work you saved" src={draft.photo} />
          <p>{draft.explanation}</p>
          <p>Saved. This is the proof.</p>
        </div>
      )}
      {!locked && hard && (
        <>
          {state.timer.awayNote && <p>The clock kept going while this page was closed.</p>}
          {state.timer.running ? (
            <>
              {reduced ? (
                <p className="num">{minute}</p>
              ) : (
                <CountUp
                  key={`${minutePair.from}-${minutePair.to}`}
                  className="num"
                  to={minutePair.to}
                  from={minutePair.from}
                  duration={0.28}
                  easing="easeOut"
                  mode="count"
                  trigger="load"
                  replayOnHover={false}
                />
              )}
              <p className="clock">{mm}:{ss}</p>
              <p>Set at {budget} min. You can change it when this block ends.</p>
              <button className="btn text" type="button" onClick={endEarly}>End early</button>
            </>
          ) : (
            <>
              <MinuteSlider
                value={minutes}
                onChange={setMinutes}
                onCommit={value => {
                  setMinutes(value)
                  setBudget(value)
                }}
              />
              <label className="label" htmlFor="time-label">Which app</label>
              <input
                id="time-label"
                className="field"
                maxLength={24}
                value={label}
                onChange={e => {
                  const value = e.target.value.slice(0, 24)
                  setLocalLabel(value)
                  setLabel(value)
                }}
              />
              {reduced ? <p className="num">{state.timer.budgetMinutes}</p> : (
                <CountUp className="num" to={state.timer.budgetMinutes} from={state.timer.budgetMinutes} duration={0.28} easing="easeOut" mode="count" trigger="load" replayOnHover={false} />
              )}
              <p className="clock">{String(state.timer.budgetMinutes).padStart(2, '0')}:00</p>
              <button className="btn primary" type="button" onClick={startTimer}>Start {state.timer.label || 'Instagram'}</button>
            </>
          )}
        </>
      )}
      {hard && (
        <section className="stack-gap">
          <h2>Proofs</h2>
          <p>Deleting the proof does not take the minutes back.</p>
          {state.proofs.length === 0 && <p>No proofs yet.</p>}
          <div className={stagger ? 'list stagger' : 'list'}>
            {state.proofs.map(proof => (
              <div key={proof.id} className="stack-gap">
                <StudyRow id={proof.id} action="Delete" fullSwipe title={proof.explanation} onCommit={() => deleteProof(proof.id)}>
                  <button className="row-body" type="button" onClick={() => toggleProof(proof.id)} style={{ width: '100%', background: 'transparent', border: 0, textAlign: 'left' }}>
                    <strong>{formatWhen(proof.createdAt)} · {proof.kind}</strong>
                    <span>{proof.explanation.split('\n')[0]}</span>
                  </button>
                </StudyRow>
                {ui.expandedProof === proof.id && (
                  <div className="card">
                    <img className="proof-photo" alt="" src={proof.photo} />
                    <p>{proof.explanation}</p>
                    <p className="soft">{proof.kind}{proof.projectName ? ` · ${proof.projectName}` : ''}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function ProofForm({ concepts, draft }) {
  const [error, setError] = useState('')
  const ready = proofTextOk(draft.explanation || '') && draft.photo && draft.kind && (draft.kind !== 'project' || String(draft.projectName || '').trim().length >= 2) && (draft.kind !== 'concept' || draft.conceptId)
  return (
    <form
      className="stack-gap"
      onSubmit={e => {
        e.preventDefault()
        const sent = submitProof()
        if (!sent.ok) setError(sent.error)
      }}
    >
      <div className="row-actions">
        {[
          ['concept', 'This Klover concept'],
          ['math', 'Math'],
          ['project', 'Another project']
        ].map(([id, name]) => (
          <button key={id} className="btn" type="button" aria-pressed={draft.kind === id} onClick={() => setPhotoDraft({ kind: id, saved: false })}>
            {name}
          </button>
        ))}
      </div>
      {draft.kind === 'concept' && (
        <select className="field" aria-label="Concept" value={draft.conceptId || ''} onChange={e => setPhotoDraft({ conceptId: e.target.value })}>
          <option value="">Pick a concept</option>
          {concepts.map(c => (
            <option key={c.id} value={c.id}>{c.title}</option>
          ))}
        </select>
      )}
      {draft.kind === 'project' && (
        <input className="field" aria-label="Project name" value={draft.projectName || ''} onChange={e => setPhotoDraft({ projectName: e.target.value })} />
      )}
      <label className="label" htmlFor="explain">What you're doing</label>
      <textarea
        id="explain"
        className="area"
        maxLength={400}
        value={draft.explanation || ''}
        onChange={e => setPhotoDraft({ explanation: e.target.value.slice(0, 400), saved: false })}
      />
      {(draft.explanation || '').trim().length < 40 && <p>Say what you're doing. One or two sentences.</p>}
      <label className="btn" style={{ display: 'inline-flex', alignItems: 'center' }}>
        Take a photo
        <input
          type="file"
          accept="image/*"
          capture="environment"
          style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}
          onClick={() => setPhotoDraft({ captureOpened: true })}
          onChange={e => {
            const file = e.target.files?.[0]
            if (!file) return
            const reader = new FileReader()
            reader.onload = () => {
              setPhotoDraft({
                photo: reader.result,
                lastModified: file.lastModified || 0,
                blobKey: `${file.name}:${file.size}:${file.lastModified}`,
                captureOpened: true,
                saved: false
              })
            }
            reader.readAsDataURL(file)
          }}
        />
      </label>
      {draft.photo && <img className="proof-photo" alt="Photo you just took" src={draft.photo} />}
      {error && <p>{error}</p>}
      <button className="btn primary" type="submit" disabled={!ready}>Submit the proof</button>
    </form>
  )
}
