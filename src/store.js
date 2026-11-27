/**
 * New app, no prior router or store (Cataclysm was Flutter and was not reused).
 * Router: none existed. This app adds one react-router-dom router in src/main.jsx.
 * Store: none existed. This module is the only store. localStorage key klover.v1.
 */
import { useSyncExternalStore } from 'react'
import {
  addLocalDays,
  applyDifficulty,
  cardHadIt,
  cardNotYet,
  conceptsFromText,
  countReteach,
  endOfPlanDay,
  findConcept,
  freshState,
  judge,
  localDateKey,
  markStudy,
  now,
  proofTextOk,
  refreshRooms,
  scoreAttempt,
  startOfNextLocalDay,
  syncClock,
  uid,
  withDaily
} from './logic.js'

export const STORAGE_KEY = 'klover.v1'

const emptyUi = () => ({
  undo: null,
  phase: {},
  bootError: false,
  photoDraft: null,
  quizHidden: [],
  openRow: null,
  expandedProof: null,
  loadDelay: typeof window !== 'undefined' && Number.isFinite(window.__kloverLoadDelay) ? window.__kloverLoadDelay : 240
})

let state = freshState()
let ui = emptyUi()
let snapshot = { state, ui }
const listeners = new Set()
let undoTimer = 0

function emit() {
  snapshot = { state, ui }
  listeners.forEach(fn => fn())
}

function persisted(value) {
  const copy = { ...value }
  delete copy.switchNote
  return copy
}

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted(state)))
}

function commit(next, screen) {
  const previous = state
  state = next
  try {
    persist()
    if (screen) ui = { ...ui, phase: { ...ui.phase, [screen]: 'ready' } }
    emit()
    return true
  } catch {
    state = previous
    if (screen) ui = { ...ui, phase: { ...ui.phase, [screen]: 'error' } }
    emit()
    return false
  }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      state = withDaily(freshState(), now(), true)
      return
    }
    const parsed = JSON.parse(raw)
    state = withDaily({ ...freshState(), ...parsed, plan: { ...freshState().plan, ...(parsed.plan || {}) }, timer: { ...freshState().timer, ...(parsed.timer || {}) }, roomsUnlocked: { ...freshState().roomsUnlocked, ...(parsed.roomsUnlocked || {}) } }, now(), false)
    state = syncClock(state, now())
  } catch {
    state = withDaily(freshState(), now(), true)
    ui = { ...ui, bootError: true, phase: { ...ui.phase, home: 'error' } }
  }
}

if (typeof window !== 'undefined') {
  load()
  snapshot = { state, ui }
}

function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

function getSnapshot() {
  return snapshot
}

export function useKlover() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

export function getState() {
  return state
}

export function getUi() {
  return ui
}

export function forcePhase(screen, phase) {
  ui = { ...ui, phase: { ...ui.phase, [screen]: phase } }
  emit()
}

export function retry(screen) {
  try {
    persist()
    ui = { ...ui, phase: { ...ui.phase, [screen]: 'ready' }, bootError: false }
  } catch {
    ui = { ...ui, phase: { ...ui.phase, [screen]: 'error' } }
  }
  emit()
}

export function setLoadDelay(ms) {
  ui = { ...ui, loadDelay: ms }
  emit()
}

function queueUndo(entry) {
  window.clearTimeout(undoTimer)
  ui = { ...ui, undo: entry }
  undoTimer = window.setTimeout(() => {
    if (ui.undo?.id === entry.id) {
      ui = { ...ui, undo: null }
      emit()
    }
  }, 4000)
  emit()
}

export function undo() {
  const entry = ui.undo
  if (!entry) return
  window.clearTimeout(undoTimer)
  ui = { ...ui, undo: null }
  if (entry.kind === 'quiz') {
    ui = { ...ui, quizHidden: ui.quizHidden.filter(id => id !== entry.item) }
    emit()
    return
  }
  if (entry.kind === 'note') {
    const notes = state.notes.slice()
    notes.splice(entry.index, 0, entry.note)
    const gaps = state.gaps.slice()
    entry.gaps.forEach(gap => gaps.splice(Math.min(gap.index, gaps.length), 0, gap.item))
    commit(refreshRooms({ ...state, notes, gaps }), 'notes')
    return
  }
  if (entry.kind === 'gap') {
    const gaps = state.gaps.map(g => (g.id === entry.item.id ? entry.item : g))
    commit({ ...state, gaps }, 'gaps')
    return
  }
  if (entry.kind === 'proof') {
    const proofs = state.proofs.slice()
    proofs.splice(entry.index, 0, entry.item)
    commit({ ...state, proofs }, 'time')
    return
  }
  if (entry.kind === 'card') {
    ui = { ...ui, quizHidden: ui.quizHidden.filter(id => id !== `card:${entry.item}`) }
    emit()
  }
}

export function saveNote(text) {
  const body = String(text || '').trim()
  if (!body) return false
  const id = uid('note')
  const note = { id, text: body, createdAt: now(), concepts: conceptsFromText(body, id) }
  const next = refreshRooms(withDaily({ ...state, notes: [note, ...state.notes] }))
  return commit(next, 'notes')
}

export function deleteNote(id) {
  const index = state.notes.findIndex(n => n.id === id)
  if (index < 0) return
  const note = state.notes[index]
  const removed = []
  const gaps = []
  state.gaps.forEach((gap, gapIndex) => {
    if (gap.noteId === id && (gap.status === 'open' || gap.status === 'drilling')) removed.push({ index: gapIndex, item: gap })
    else gaps.push(gap)
  })
  const notes = state.notes.filter(n => n.id !== id)
  const ok = commit(refreshRooms({ ...state, notes, gaps }), 'notes')
  if (!ok) return
  queueUndo({ id: uid('undo'), kind: 'note', label: 'Note deleted', index, note, gaps: removed })
}

export function setDraft(partial) {
  state = { ...state, plan: { ...state.plan, draft: { ...state.plan.draft, ...partial } } }
  try {
    persist()
  } catch {
    ui = { ...ui, phase: { ...ui.phase, plan: 'error' } }
  }
  emit()
}

export function setEasyDays(days) {
  const easyDays = Math.min(7, Math.max(2, Math.round(days)))
  return commit({ ...state, plan: { ...state.plan, easyDays } }, 'difficulty')
}

export function setBudget(minutes) {
  if (state.timer.running || state.timer.locked) return false
  const budgetMinutes = Math.min(120, Math.max(15, Math.round(minutes / 5) * 5))
  return commit({ ...state, timer: { ...state.timer, budgetMinutes } }, 'time')
}

export function setLabel(label) {
  if (state.timer.running || state.timer.locked) return false
  const next = String(label || '').slice(0, 24)
  return commit({ ...state, timer: { ...state.timer, label: next } }, 'time')
}

export function useDifficulty(difficulty) {
  const next = applyDifficulty(state, difficulty, now())
  return commit(next, 'difficulty')
}

export function savePlan(draft) {
  const date = draft.horizon === 'month' ? monthKey() : draft.horizon === 'semester' ? localDateKey(addLocalDays(now(), 120)) : state.plan.planDate
  const plan = {
    ...state.plan,
    system: draft.system,
    otherName: draft.otherName || '',
    targetGrade: draft.targetGrade,
    horizon: draft.horizon,
    planDate: date,
    want: draft.want,
    learner: draft.learner,
    completed: true,
    draft: { ...state.plan.draft, ...draft, step: 6 }
  }
  let next = { ...state, plan }
  if (draft.difficulty) next = applyDifficulty(next, draft.difficulty, now())
  if (draft.difficulty === 'easy' && draft.easyDays) next = { ...next, plan: { ...next.plan, easyDays: draft.easyDays } }
  if (draft.difficulty === 'hard') {
    next = {
      ...next,
      timer: {
        ...next.timer,
        budgetMinutes: draft.budgetMinutes || next.timer.budgetMinutes,
        label: (draft.label || next.timer.label || 'Instagram').slice(0, 24)
      }
    }
  }
  next = withDaily(next, now(), true)
  return commit(refreshRooms(next), 'plan')
}

function monthKey() {
  const d = new Date(now())
  return localDateKey(new Date(d.getFullYear(), d.getMonth() + 1, 0).getTime())
}

export function updateDailyNow() {
  return commit(withDaily(state, now(), true), 'plan')
}

export function commitStreakGoal(goal) {
  if (!goal?.id || !Number(goal.days)) return false
  return commit({ ...state, streakGoal: { id: String(goal.id), days: Number(goal.days) } }, 'home')
}

export function dismissMilestone() {
  return commit({ ...state, seenMilestone: state.streak }, 'home')
}

export function dismissWelcome() {
  return commit({ ...state, welcomeSeen: true }, 'home')
}

export function finishWelcome(answers) {
  const system = answers?.system || state.plan.system || state.plan.draft.system
  const learner = answers?.learner || state.plan.learner || state.plan.draft.learner
  const named = Boolean((state.plan.otherName || state.plan.draft.otherName || '').trim())
  let step = 2
  if (system === 'other' && !named) step = 1.5
  else if (state.plan.targetGrade) step = state.plan.horizon ? (state.plan.want ? 5 : 4) : 3
  const draft = { ...state.plan.draft, system, learner, step }
  const plan = { ...state.plan, draft }
  const ready = Boolean(plan.completed && plan.system && plan.targetGrade && plan.horizon && plan.want && (plan.learner || learner))
  if (ready) {
    savePlan({
      system: system || plan.system,
      otherName: plan.otherName || draft.otherName || '',
      targetGrade: plan.targetGrade,
      horizon: plan.horizon,
      want: plan.want,
      learner: learner || plan.learner,
      difficulty: plan.difficulty || draft.difficulty || 'middle',
      easyDays: plan.easyDays,
      budgetMinutes: state.timer.budgetMinutes,
      label: state.timer.label
    })
    commit({ ...state, welcomeSeen: true }, 'home')
    return { goPlan: false }
  }
  commit({ ...state, welcomeSeen: true, plan }, 'home')
  return { goPlan: true }
}

export function setPetName(name) {
  if (state.petName) return false
  const petName = String(name || '').trim().slice(0, 24)
  if (!petName) return false
  return commit({ ...state, petName }, 'home')
}

export function setCurrentConcept(id) {
  if (state.currentConceptId === id) return
  state = { ...state, currentConceptId: id }
  emit()
  try { persist() } catch { /* current concept is also in memory */ }
}

export function markPlainSeen(id) {
  if (state.revealed[id]) return
  state = { ...state, revealed: { ...state.revealed, [id]: true } }
  try { persist() } catch { /* the sentence can play again if this write fails */ }
  emit()
}

export function markStreakPainted() {
  const date = localDateKey(now())
  if (state.streakPaint.date === date) return
  state = { ...state, streakPaint: { date, from: state.streak } }
  try { persist() } catch { /* a second paint the same day is the only loss */ }
  emit()
}

export function submitAttempt({ conceptId, text, reason, duration }) {
  const counted = countReteach({ reason, duration, text })
  if (!counted) return { ok: true, result: { counted: false, line: "Didn't count." } }
  const scored = scoreAttempt(state, { conceptId, text, duration, counted }, now())
  const ok = commit(scored.state, 'bot')
  if (!ok) return { ok: false, result: null }
  if (scored.state.mood === 'settle') {
    window.setTimeout(() => {
      if (state.mood === 'settle') {
        state = { ...state, mood: 'calm' }
        try { persist() } catch { /* the settle already landed */ }
        emit()
      }
    }, 280)
  }
  return { ok: true, result: scored.result }
}

export function drillGap(id) {
  const gaps = state.gaps.map(g => (g.id === id && g.status === 'open' ? { ...g, status: 'drilling' } : g))
  const gap = gaps.find(g => g.id === id)
  commit({ ...state, gaps, currentConceptId: gap?.conceptId || state.currentConceptId }, 'gaps')
}

export function archiveGap(id) {
  const item = state.gaps.find(g => g.id === id)
  if (!item) return
  const gaps = state.gaps.map(g => (g.id === id ? { ...g, status: 'archived' } : g))
  const ok = commit({ ...state, gaps }, 'gaps')
  if (!ok) return
  queueUndo({ id: uid('undo'), kind: 'gap', label: 'Gap archived', item })
}

export function markCard(conceptId, hadIt, revealed) {
  if (!hadIt) {
    const next = cardNotYet(state, conceptId, now())
    commit(next, 'cards')
    return { mastered: false, needReveal: false }
  }
  const result = cardHadIt(state, conceptId, revealed, now())
  commit(result.state, 'cards')
  return result
}

export function hideCard(conceptId) {
  ui = { ...ui, quizHidden: [...ui.quizHidden, `card:${conceptId}`] }
  queueUndo({ id: uid('undo'), kind: 'card', label: 'Card skipped', item: conceptId })
}

export function answerQuiz(conceptId, correct, matchedWords) {
  let gaps = state.gaps.map(g => ({ ...g }))
  const gap = gaps.find(g => g.conceptId === conceptId && g.status !== 'archived')
  const easy = state.plan.difficulty === 'easy'
  if (correct) {
    if (gap && (gap.status === 'open' || gap.status === 'drilling')) {
      if (easy) {
        const cap = state.plan.planDate ? endOfPlanDay(state.plan.planDate) : null
        let dueAt = addLocalDays(gap.dueAt || now(), 1)
        if (cap && dueAt > cap) dueAt = cap
        gap.dueAt = dueAt
      } else {
        gap.reviewAt = startOfNextLocalDay(now())
      }
    }
  } else if (gap && (gap.status === 'open' || gap.status === 'drilling' || gap.status === 'mastered')) {
    if (gap.status === 'mastered') {
      /* a wrong quiz hit does not reopen a mastered gap */
    } else {
      gap.dueAt = now()
      gap.reviewAt = null
    }
  } else if (!gap) {
    const found = findConcept(state, conceptId)
    if (found.concept) {
      const created = {
        id: uid('gap'),
        conceptId,
        noteId: found.note?.id || '',
        conceptTitle: found.concept.title,
        missing: 'That mix-up needs another look.',
        right: '',
        nextRep: 'Next, say the point in your own words.',
        status: 'open',
        dueAt: now(),
        attempts: 0,
        lastDurationMs: 0,
        redeemsLeft: 0,
        reviewAt: null,
        termMissing: false,
        createdAt: now(),
        clamped: false,
        blocked: false
      }
      if (easy) {
        created.redeemsLeft = 3
        created.dueAt = addLocalDays(now(), state.plan.easyDays || 2)
      }
      gaps = [...gaps, created]
    }
  }
  commit({ ...state, gaps, lastQuiz: { conceptId, correct, matchedWords, at: now() } }, 'quiz')
}

export function hideQuiz(id) {
  ui = { ...ui, quizHidden: [...ui.quizHidden, id] }
  queueUndo({ id: uid('undo'), kind: 'quiz', label: 'Quiz item removed', item: id })
}

export function completeMatch() {
  const next = markStudy(state, { reteach: false, mastered: false }, now())
  commit({ ...next, lastMatchAt: now() }, 'match')
}

export function startTimer() {
  if (state.plan.difficulty !== 'hard' || state.timer.locked || state.timer.running) return false
  const label = state.timer.label.trim() || 'Instagram'
  return commit({
    ...state,
    timer: {
      ...state.timer,
      label,
      running: true,
      locked: false,
      startedAt: now(),
      runBudget: state.timer.budgetMinutes,
      awayNote: false,
      wasHidden: false
    }
  }, 'time')
}

export function endEarly() {
  if (!state.timer.running) return false
  return commit({
    ...state,
    timer: {
      ...state.timer,
      running: false,
      locked: true,
      startedAt: null,
      runBudget: null,
      awayNote: false,
      wasHidden: false
    }
  }, 'time')
}

export function markHidden(hidden) {
  if (hidden && state.timer.running) {
    state = { ...state, timer: { ...state.timer, wasHidden: true } }
    emit()
    return
  }
  if (!hidden) {
    const next = syncClock(state, now())
    if (next !== state) commit(next, 'time')
  }
}

export function setPhotoDraft(partial) {
  ui = { ...ui, photoDraft: { ...(ui.photoDraft || {}), ...partial } }
  emit()
}

export function clearPhotoDraft() {
  ui = { ...ui, photoDraft: null }
  emit()
}

export function submitProof() {
  const draft = ui.photoDraft || {}
  const explanation = String(draft.explanation || '').trim()
  if (!draft.kind) return { ok: false, error: 'Pick what the work is.' }
  if (draft.kind === 'project' && String(draft.projectName || '').trim().length < 2) {
    return { ok: false, error: 'Name the project. Two characters at least.' }
  }
  if (!proofTextOk(explanation)) return { ok: false, error: "Say what you're doing. One or two sentences." }
  if (!draft.photo) return { ok: false, error: 'Add the photo. Text alone does not open time on hard.' }
  if (draft.voiceOnly) return { ok: false, error: 'Add the photo. Voice does not open time on hard.' }
  const age = draft.lastModified ? now() - draft.lastModified : 0
  if (draft.lastModified && age > 10 * 60 * 1000) {
    return { ok: false, error: 'That photo is from earlier. Take one now.' }
  }
  if (!draft.lastModified) {
    if (!draft.captureOpened) return { ok: false, error: 'That photo is from earlier. Take one now.' }
    if (draft.blobKey && state.proofs.some(p => p.blobKey === draft.blobKey)) {
      return { ok: false, error: 'That photo is from earlier. Take one now.' }
    }
  }
  const budget = state.timer.runBudget || state.timer.budgetMinutes
  const proof = {
    id: uid('proof'),
    createdAt: now(),
    kind: draft.kind,
    projectName: draft.kind === 'project' ? draft.projectName.trim() : '',
    conceptId: draft.kind === 'concept' ? draft.conceptId || '' : '',
    explanation,
    photo: draft.photo,
    grantedMinutes: budget,
    blobKey: draft.blobKey || ''
  }
  let next = {
    ...state,
    proofs: [proof, ...state.proofs],
    timer: {
      ...state.timer,
      locked: false,
      running: false,
      startedAt: null,
      runBudget: null,
      awayNote: false,
      wasHidden: false,
      lockKeptUntil: null
    }
  }
  if (draft.kind === 'concept' && draft.conceptId) {
    const found = findConcept(next, draft.conceptId)
    if (found.concept) {
      const verdict = judge(explanation, found.concept, next.plan)
      if (verdict.pass) {
        const gaps = next.gaps.map(g => ({ ...g }))
        const gap = gaps.find(g => g.conceptId === draft.conceptId && (g.status === 'open' || g.status === 'drilling'))
        if (gap) {
          gap.status = 'mastered'
          next = markStudy({ ...next, gaps, mood: 'settle' }, { reteach: false, mastered: true }, now())
        }
      }
    }
  }
  const ok = commit(refreshRooms(next), 'time')
  if (!ok) return { ok: false, error: "That proof didn't save. The photo is still here. Time was not added." }
  ui = { ...ui, photoDraft: { ...draft, saved: true, granted: true } }
  emit()
  return { ok: true, proof }
}

export function deleteProof(id) {
  const index = state.proofs.findIndex(p => p.id === id)
  if (index < 0) return
  const item = state.proofs[index]
  const proofs = state.proofs.filter(p => p.id !== id)
  const ok = commit({ ...state, proofs }, 'time')
  if (!ok) return
  queueUndo({ id: uid('undo'), kind: 'proof', label: 'Proof deleted', index, item })
}

export function toggleProof(id) {
  ui = { ...ui, expandedProof: ui.expandedProof === id ? null : id }
  emit()
}

export function sync() {
  const next = syncClock(state, now())
  if (next !== state) commit(next)
}

export function setOpenRow(id) {
  ui = { ...ui, openRow: id }
  emit()
}

if (typeof window !== 'undefined') {
  window.__klover = {
    getState: () => state,
    getUi: () => ui,
    forcePhase,
    retry,
    sync,
    setLoadDelay,
    markHidden,
    undo
  }
  window.addEventListener('pagehide', () => markHidden(true))
  document.addEventListener('visibilitychange', () => markHidden(document.hidden))
}

export { now }
