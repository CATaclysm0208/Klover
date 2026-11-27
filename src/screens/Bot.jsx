import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DecryptedText from '../components/DecryptedText/DecryptedText.jsx'
import LessonSuccess, { formatTake } from '../components/LessonSuccess.jsx'
import VoicePill from '../components/VoicePill/VoicePill.jsx'
import { Bone, Pet, ScreenError, Sketch, usePhase, useReduced } from '../components/ui.jsx'
import { findConcept, formatClock, formatWeekday, now, openGaps } from '../logic.js'
import { markPlainSeen, setCurrentConcept, submitAttempt, useKlover } from '../store.js'

export default function Bot() {
  const phase = usePhase('bot')
  const reduced = useReduced()
  const { state } = useKlover()
  const [params] = useSearchParams()
  const concepts = state.notes.flatMap(note => note.concepts)
  const requested = params.get('concept')
  const concept = concepts.find(c => c.id === (requested || state.currentConceptId)) || concepts[0]
  const gap = openGaps(state).find(g => g.conceptId === concept?.id) || state.gaps.find(g => g.conceptId === concept?.id && (g.status === 'open' || g.status === 'drilling'))
  const [text, setText] = useState('')
  const [reactive, setReactive] = useState('simulated')
  const [needType, setNeedType] = useState(true)
  const [local, setLocal] = useState(null)
  const [checking, setChecking] = useState(false)
  const [hideSummary, setHideSummary] = useState(false)
  const started = useRef(0)

  useEffect(() => {
    if (concept) setCurrentConcept(concept.id)
  }, [concept])

  useEffect(() => {
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Rec) {
      setNeedType(true)
      setReactive('simulated')
      return undefined
    }
    let stop = false
    navigator.permissions?.query?.({ name: 'microphone' }).then(status => {
      if (stop) return
      if (status.state === 'granted') {
        setReactive('mic')
        setNeedType(false)
      } else {
        setReactive('simulated')
        setNeedType(true)
      }
    }).catch(() => {
      setReactive('simulated')
      setNeedType(true)
    })
    return () => {
      stop = true
    }
  }, [])

  const seen = concept ? state.revealed[concept.id] : false
  useEffect(() => {
    if (!concept || seen || reduced) return undefined
    const t = setTimeout(() => markPlainSeen(concept.id), 320)
    return () => clearTimeout(t)
  }, [concept, seen, reduced])

  const dueLine = useMemo(() => {
    if (!gap) return ''
    if (state.plan.difficulty === 'easy' && gap.dueAt) {
      return `Due ${formatWeekday(gap.dueAt)} ${formatClock(gap.dueAt)}. Redeems left: ${gap.redeemsLeft}.`
    }
    if (gap.reviewAt && gap.reviewAt > now()) return `Back ${formatWeekday(gap.reviewAt)}.`
    return 'Due now.'
  }, [gap, state.plan.difficulty])

  function showResult(result) {
    setHideSummary(false)
    if (!result?.counted) {
      setChecking(false)
      setLocal({ counted: false })
      return
    }
    setChecking(true)
    setLocal(null)
    window.setTimeout(() => {
      setChecking(false)
      setLocal(result)
    }, 120)
  }

  if (phase === 'loading') {
    return (
      <div className="bot" data-screen="bot">
        <div className="bot-scroll">
          <Bone h={28} w="50%" />
          <Bone h={18} />
          <Bone h={18} />
          <Bone h={18} />
        </div>
        <div className="bot-bar">
          <VoicePill shape="pill" size={28} waveform slideToCancel mode="auto" showTime accentColor="#f5f5f5" iconColor="#a1a1aa" background="#27272a" pressScale={0.97} ariaLabel="Reteach this" reactive="simulated" />
        </div>
      </div>
    )
  }
  if (!concept) {
    return (
      <div data-screen="bot">
        <ScreenError id="bot">That reteach didn't save. Say it once more.</ScreenError>
        <p>Paste a note first.</p>
      </div>
    )
  }

  const learner = state.plan.learner
  const feedback = local?.counted ? local : null
  const passed = Boolean(feedback?.pass && !hideSummary)

  return (
    <div className="bot" data-screen="bot" style={{ position: 'relative' }}>
      <ScreenError id="bot">That reteach didn't save. Say it once more.</ScreenError>
      {passed ? (
        <div className="bot-scroll">
          <LessonSuccess
            subtitle={concept.title}
            mood={state.mood}
            stats={[
              { id: 'covered', label: 'Covered', value: Number(feedback.hits) || 0, isNumeric: true, theme: 'accent' },
              { id: 'time', label: 'Time', value: formatTake(feedback.duration), isNumeric: false, theme: 'ink' },
              { id: 'points', label: 'Points', value: Number(feedback.points) || concept.points.length, isNumeric: true, theme: 'warm' }
            ]}
            onContinue={() => setHideSummary(true)}
          />
        </div>
      ) : (
      <>
      <div className="pet-corner">
        <Pet mood={state.mood} />
      </div>
      <div className="bot-scroll">
        <h1>{concept.title}</h1>
        {dueLine && <p>{dueLine}</p>}
        <p className="label">In plain words</p>
        {reduced || seen ? (
          <p data-plain="settled">{concept.plain}</p>
        ) : (
          <p data-plain="live">
            <DecryptedText
              text={concept.plain}
              animateOn="view"
              loop={false}
              sequential={false}
              useOriginalCharsOnly
              maxIterations={8}
              speed={16}
            />
          </p>
        )}
        {(learner === 'visual' || learner === 'both') && <Sketch title={concept.title} />}
        {learner === 'auditory' && <p>Say this out loud, then put it in your own words. {concept.points.map(p => p.text).join(' ')}</p>}
        {learner !== 'auditory' && <p>{concept.points.map(p => p.text).join(' ')}</p>}
        <div className="feedback" aria-live="polite">
          {checking && (
            <>
              <Bone h={18} />
              <Bone h={18} />
              <Bone h={18} />
            </>
          )}
          {local && !local.counted && <p>Didn't count.</p>}
          {feedback && !passed && (
            <>
              <p className="label">{feedback.label}</p>
              <p>{feedback.right}</p>
              <p className={feedback.pass ? '' : 'missing'}>{feedback.missing}</p>
              <p>{feedback.next}</p>
              {feedback.redeemLine && <p className={feedback.redeemLine.includes('Redeem used') || feedback.redeemLine.includes('No redeems') ? 'missing' : ''}>{feedback.redeemLine}</p>}
            </>
          )}
        </div>
        <p>Your turn. Explain it back.</p>
        {needType && (
          <>
            <label className="label" htmlFor="reteach">
              Typed reteach
            </label>
            <textarea id="reteach" className="area" value={text} onChange={e => setText(e.target.value)} onFocus={() => { started.current = now() }} />
            <button
              className="btn"
              type="button"
              onClick={() => {
                const duration = text.trim() ? Math.max(800, now() - (started.current || now())) : 0
                const sent = submitAttempt({ conceptId: concept.id, text, reason: 'tap', duration })
                showResult(sent.result)
              }}
            >
              Teach it back
            </button>
          </>
        )}
      </div>
      <div className="bot-bar">
        <VoicePill
          shape="pill"
          size={28}
          waveform
          slideToCancel
          mode="auto"
          showTime
          accentColor="#f5f5f5"
          iconColor="#a1a1aa"
          background="#27272a"
          pressScale={0.97}
          ariaLabel="Reteach this"
          reactive={reactive}
          onStart={() => {
            started.current = performance.now()
          }}
          onStop={({ reason, duration }) => {
            if (reason === 'mic-denied') {
              setReactive('simulated')
              setNeedType(true)
            }
            const sent = submitAttempt({ conceptId: concept.id, text, reason, duration })
            showResult(sent.result)
          }}
        />
      </div>
      </>
      )}
    </div>
  )
}
