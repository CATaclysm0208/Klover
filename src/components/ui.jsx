import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SwipeRow from './SwipeRow/SwipeRow.jsx'
import ElasticSlider from './ElasticSlider/ElasticSlider.jsx'
import { retry, useKlover } from '../store.js'

export function useReduced() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduced
}

export function usePhase(id) {
  const { ui } = useKlover()
  const [local, setLocal] = useState('loading')
  useEffect(() => {
    const delay = ui.loadDelay ?? 240
    if (sessionStorage.getItem(`klover.seen.${id}`)) {
      setLocal('ready')
      return undefined
    }
    const t = setTimeout(() => {
      sessionStorage.setItem(`klover.seen.${id}`, '1')
      setLocal('ready')
    }, delay)
    return () => clearTimeout(t)
  }, [id, ui.loadDelay])
  if (ui.phase[id] === 'loading') return 'loading'
  return local
}

export function ScreenError({ id, children }) {
  const { ui } = useKlover()
  if (ui.phase[id] !== 'error') return null
  return <ErrorState onRetry={() => retry(id)}>{children}</ErrorState>
}

export function useStagger(id) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const key = `klover.stagger.${id}`
    if (sessionStorage.getItem(key)) {
      setOn(false)
      return
    }
    setOn(true)
    sessionStorage.setItem(key, '1')
  }, [id])
  return on
}

export function AppLink({ href = '/', children, ...rest }) {
  return (
    <Link to={href} {...rest}>
      {children}
    </Link>
  )
}

export function Bone({ h = 16, w = '100%' }) {
  return <span className="bone" style={{ height: h, width: w }} />
}

export function ErrorState({ children, onRetry }) {
  return (
    <div className="stack-gap">
      <p>{children}</p>
      <button className="btn" type="button" onClick={onRetry}>
        Retry
      </button>
    </div>
  )
}

export function Pet({ mood, className = '' }) {
  const smile = mood !== 'miss'
  return (
    <svg className={`pet ${mood === 'settle' ? 'settle' : ''} ${className}`.trim()} viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="38" rx="18" ry="14" fill="#D6FF4A" stroke="#1C1915" strokeWidth="2" />
      <circle cx="22" cy="24" r="7" fill="#FFFBF5" stroke="#1C1915" strokeWidth="2" />
      <circle cx="42" cy="24" r="7" fill="#FFFBF5" stroke="#1C1915" strokeWidth="2" />
      <circle cx="24" cy="34" r="2.4" fill="#1C1915" />
      <circle cx="40" cy="34" r="2.4" fill="#1C1915" />
      {smile ? (
        <path d="M26 44 Q32 50 38 44" fill="none" stroke="#1C1915" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M26 46 H38" fill="none" stroke="#1C1915" strokeWidth="2" strokeLinecap="round" />
      )}
    </svg>
  )
}

function DrillIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 10 H14 M10 6 L14 10 L10 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export function StudyRow({ id, action, fullSwipe, title, onCommit, children }) {
  const { ui } = useKlover()
  const { setOpenRow } = useRow()
  const open = ui.openRow === id
  return (
    <SwipeRow
      actions={[{ id: action.toLowerCase(), label: action, icon: action === 'Drill' ? <DrillIcon /> : undefined }]}
      rowColor="#FFFBF5"
      textColor="#1C1915"
      drawerColor="#E3DACB"
      actionColor="#E24B2A"
      height={72}
      radius={16}
      actionWidth={88}
      direction="left"
      collapseMs={200}
      snapBounce={0}
      fullSwipe={fullSwipe}
      open={open}
      onOpenChange={next => setOpenRow(next ? id : null)}
      onCommit={onCommit}
      label={title}
    >
      {children}
    </SwipeRow>
  )
}

import { setOpenRow } from '../store.js'

function useRow() {
  return { setOpenRow }
}

export function DaySlider({ value, onChange, onCommit }) {
  return (
    <div className="klover-slider">
      <ElasticSlider
        startingValue={2}
        maxValue={7}
        stepSize={1}
        isStepped
        value={value}
        defaultValue={2}
        bounce={0}
        maxStretch={0}
        wheel={false}
        growOnHover={false}
        orientation="horizontal"
        rangeColor="#D6FF4A"
        thickness={12}
        activeThickness={44}
        ariaLabel="Easy deadline in days"
        formatValue={v => `${v} days`}
        leftIcon={<span className="slider-num">2</span>}
        rightIcon={<span className="slider-num">7</span>}
        onChange={onChange}
        onChangeEnd={onCommit}
      />
    </div>
  )
}

export function MinuteSlider({ value, onChange, onCommit, disabled }) {
  return (
    <div className="klover-slider">
      <ElasticSlider
        startingValue={15}
        maxValue={120}
        stepSize={5}
        isStepped
        value={value}
        defaultValue={30}
        bounce={0}
        maxStretch={0}
        wheel={false}
        growOnHover={false}
        orientation="horizontal"
        rangeColor="#D6FF4A"
        thickness={12}
        activeThickness={44}
        disabled={disabled}
        ariaLabel="Screen-time budget in minutes"
        formatValue={v => `${v} min`}
        leftIcon={<span className="slider-num">15</span>}
        rightIcon={<span className="slider-num">120</span>}
        onChange={onChange}
        onChangeEnd={onCommit}
      />
    </div>
  )
}

export function Sketch({ title }) {
  return (
    <svg className="sketch" viewBox="0 0 280 88" role="img" aria-label={`Sketch of ${title}`}>
      <rect x="8" y="20" width="72" height="48" rx="10" fill="none" stroke="#1C1915" strokeWidth="2" />
      <path d="M88 44 H128" stroke="#1C1915" strokeWidth="2" />
      <path d="M120 38 L132 44 L120 50" fill="none" stroke="#1C1915" strokeWidth="2" />
      <rect x="140" y="16" width="128" height="56" rx="12" fill="#D6FF4A" stroke="#1C1915" strokeWidth="2" />
      <text x="204" y="48" textAnchor="middle" fontSize="14" fill="#1C1915" fontFamily="Atkinson Hyperlegible, Literata, serif">
        {title.slice(0, 16)}
      </text>
    </svg>
  )
}
