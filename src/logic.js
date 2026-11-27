const STOP = new Set(
  'the a an of to and or in on for with that this it is are was were be as at by from into your you we they their its not but if so than then just very more most also have has had can will would could should about what when who how which into over after before out up down off than them our my me do did does doing been being their there these those this'.split(
    ' '
  )
)

export function now() {
  if (typeof window !== 'undefined' && typeof window.__kloverNow === 'function') return window.__kloverNow()
  return Date.now()
}

export function uid(prefix) {
  return `${prefix}-${now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export function localDateKey(ts = now()) {
  const d = new Date(ts)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addLocalDays(ts, days) {
  const d = new Date(ts)
  d.setDate(d.getDate() + days)
  return d.getTime()
}

export function startOfNextLocalDay(ts = now()) {
  const d = new Date(ts)
  d.setDate(d.getDate() + 1)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function nextLocalMidnight(ts = now()) {
  const d = new Date(ts)
  d.setHours(24, 0, 0, 0)
  return d.getTime()
}

export function endOfPlanDay(dateKey) {
  const d = parseDateKey(dateKey)
  d.setHours(23, 59, 0, 0)
  return d.getTime()
}

export function lastDayOfMonth(ts = now()) {
  const d = new Date(ts)
  return localDateKey(new Date(d.getFullYear(), d.getMonth() + 1, 0).getTime())
}

export function semesterDate(ts = now()) {
  return localDateKey(addLocalDays(ts, 120))
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function formatClock(ts) {
  const d = new Date(ts)
  let h = d.getHours()
  const min = String(d.getMinutes()).padStart(2, '0')
  const ap = h >= 12 ? 'pm' : 'am'
  h = h % 12 || 12
  return `${h}:${min}${ap}`
}

export function formatDue(ts) {
  const d = new Date(ts)
  return `${DAYS[d.getDay()]} ${formatClock(ts)}`
}

export function formatWeekday(ts) {
  return DAYS_LONG[new Date(ts).getDay()]
}

export function formatDayMonth(ts) {
  const d = new Date(ts)
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`
}

export function formatWhen(ts) {
  const d = new Date(ts)
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}, ${formatClock(ts)}`
}

export function systemLabel(plan) {
  if (!plan?.system) return 'Your course'
  if (plan.system === 'ap') return 'AP'
  if (plan.system === 'ib') return 'IB'
  return plan.otherName?.trim() || 'Other'
}

export function markBand(plan) {
  const g = String(plan?.targetGrade || '').trim()
  if (plan?.system === 'ap') {
    if (g === '5') return 'top'
    if (g === '4') return 'high'
    if (g === '3') return 'mid'
    return 'low'
  }
  if (plan?.system === 'ib') {
    if (g === '7') return 'top'
    if (g === '6' || g === '5') return 'high'
    if (g === '4') return 'mid'
    return 'low'
  }
  if (/^(a\*|a\+|100|9|top)$/i.test(g)) return 'top'
  return 'mid'
}

export function isTopTarget(plan) {
  return markBand(plan) === 'top'
}

export function sessionMinutes(state) {
  const open = state.gaps.filter(g => g.status === 'open' || g.status === 'drilling')
  const early = state.plan.horizon === 'semester'
  if (state.plan.horizon === 'month' && isTopTarget(state.plan)) return 25
  if (open.length === 0 || early) return 15
  return 15
}

export function planHours(state) {
  const concepts = state.notes.reduce((n, note) => n + note.concepts.length, 0)
  const minutes = concepts * sessionMinutes(state)
  return { concepts, minutes, hours: Math.round((minutes / 60) * 10) / 10, perDay: Math.min(4, concepts) }
}

export function splitParagraphs(text) {
  const trimmed = String(text || '').trim()
  if (!trimmed) return []
  const blocks = trimmed.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean)
  return blocks.length ? blocks : [trimmed]
}

function sentences(text) {
  const parts = String(text || '')
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(Boolean)
  return parts.length ? parts : [String(text || '').trim()].filter(Boolean)
}

function stem(word) {
  return word.replace(/(ing|ed|es|s)$/i, '')
}

function keywords(sentence) {
  const raw = sentence
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 3 && !STOP.has(w))
  const seen = new Set()
  const out = []
  for (const w of raw) {
    const s = stem(w)
    if (!s || seen.has(s)) continue
    seen.add(s)
    out.push(w)
  }
  return out
}

function titleFrom(paragraph) {
  const caps = paragraph.match(/\b[A-Z][a-z]{3,}\b/g)
  if (caps?.[0]) return caps[0]
  const words = keywords(sentences(paragraph)[0] || paragraph)
  if (!words[0]) return 'This idea'
  return words[0][0].toUpperCase() + words[0].slice(1)
}

function analogyFor(paragraph) {
  const t = paragraph.toLowerCase()
  if (/energy|glucose|mitochond|cell|battery|fuel/.test(t)) {
    return 'Think of a phone battery: it holds the charge the phone spends.'
  }
  if (/chat|message|signal|talk|word/.test(t)) {
    return 'Think of a group chat: one message starts the thread.'
  }
  if (/route|path|move|travel|bus|flow/.test(t)) {
    return 'Think of a bus route: each stop is one step on the way.'
  }
  const options = [
    'Think of a phone battery: it holds the charge the phone spends.',
    'Think of a group chat: one message starts the thread.',
    'Think of a bus route: each stop is one step on the way.'
  ]
  let n = 0
  for (const ch of paragraph) n = (n + ch.charCodeAt(0)) % options.length
  return options[n]
}

export function plainFrom(paragraph, title) {
  const claim = sentences(paragraph)[0] || paragraph
  const short = claim.replace(/\s+/g, ' ').trim()
  const once = new RegExp(title, 'ig')
  let used = false
  const withTerm = short.replace(once, match => {
    if (used) return ''
    used = true
    return match
  }).replace(/\s+/g, ' ').trim()
  const body = used ? withTerm : `${title} is ${short.charAt(0).toLowerCase()}${short.slice(1)}`
  return `${analogyFor(paragraph)} ${body}`.replace(/\s+/g, ' ').trim()
}

export function conceptsFromText(text, noteId) {
  return splitParagraphs(text).map(paragraph => {
    const title = titleFrom(paragraph)
    const points = sentences(paragraph).map(text => ({ text, keywords: keywords(text) }))
    return {
      id: uid('concept'),
      noteId,
      title,
      plain: plainFrom(paragraph, title),
      paragraph,
      points: points.length ? points : [{ text: paragraph, keywords: keywords(paragraph) }],
      termAsked: false
    }
  })
}

export function easyTooClose(plan, ts = now()) {
  if (!plan?.planDate) return false
  if (plan.planDate <= localDateKey(ts)) return true
  const minDue = addLocalDays(ts, 2)
  return minDue > endOfPlanDay(plan.planDate)
}

export function scheduleDue(ts, days, plan) {
  const raw = addLocalDays(ts, days)
  if (!plan?.planDate) return { dueAt: raw, clamped: false, blocked: false }
  if (easyTooClose(plan, ts)) return { dueAt: ts, clamped: false, blocked: true }
  const cap = endOfPlanDay(plan.planDate)
  if (raw > cap) return { dueAt: cap, clamped: true, blocked: false }
  return { dueAt: raw, clamped: false, blocked: false }
}

export function clampForward(fromTs, days, plan) {
  return scheduleDue(fromTs, days, plan)
}

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokens(text) {
  return normalize(text)
    .split(' ')
    .filter(Boolean)
    .map(stem)
}

function covers(point, studentTokens, titleTokens) {
  const all = point.keywords.map(stem).filter(Boolean)
  const specific = all.filter(k => !titleTokens.includes(k))
  const pool = specific.length ? specific : all
  if (!pool.length) return false
  const need = Math.max(1, Math.ceil(pool.length * 0.6))
  const hit = pool.filter(k => studentTokens.some(t => t === k || (t.length >= 4 && k.startsWith(t)) || (k.length >= 4 && t.startsWith(k)))).length
  return hit >= need
}

function hasCausal(text) {
  return /\b(because|so|therefore|thus|causes|cause|effect|uses|used|using|breaks|broken|lets|means|when|from|into)\b/i.test(text)
}

function hasLimit(text) {
  return /\b(but|however|although|though|limit|except|unless|only if|tradeoff|trade-off)\b/i.test(text)
}

function wrongClaim(text, points) {
  const chunks = sentences(text)
  const keys = new Set(points.flatMap(p => p.keywords.map(stem)))
  for (const chunk of chunks) {
    if (!/\b(not|never|no|isn't|aren't|doesn't|don't|didn't|won't|cannot|can't)\b/i.test(chunk)) continue
    const local = tokens(chunk)
    if (local.some(t => keys.has(t))) return chunk
  }
  return ''
}

function focusWord(point, studentTokens) {
  const missed = point.keywords.filter(k => !studentTokens.some(t => stem(t) === stem(k) || t.startsWith(stem(k))))
  const pool = missed.length ? missed : point.keywords
  return [...pool].sort((a, b) => b.length - a.length)[0] || 'that point'
}

export function judge(text, concept, plan) {
  const student = String(text || '').trim()
  const points = concept?.points || []
  const studentTokens = tokens(student)
  const titleTokens = tokens(concept?.title || '')
  const covered = points.map(p => ({ ...p, hit: covers(p, studentTokens, titleTokens) }))
  const hits = covered.filter(p => p.hit)
  const misses = covered.filter(p => !p.hit)
  const band = markBand(plan)
  const plainNorm = normalize(concept?.plain || '')
  const studentNorm = normalize(student)
  const verbatim = studentNorm.length > 24 && (studentNorm === plainNorm || plainNorm.includes(studentNorm))
  const term = tokens(concept?.title || '').every(t => t && studentTokens.some(s => s === t || s.startsWith(t) || t.startsWith(s)))
  const causal = hasCausal(student)
  const extra = wrongClaim(student, points)
  const command = plan?.system === 'ib' ? commandOf(`${concept?.paragraph || ''} ${concept?.title || ''}`) : 'explain'

  let pass = false
  let termMissing = false
  if (extra) pass = false
  else if (band === 'top') {
    pass = misses.length === 0 && term && causal && !verbatim && hits.length > 0
  } else if (band === 'high') {
    pass = misses.length === 0 && term && causal && hits.length > 0
  } else {
    termMissing = !term
    const termOk = term || !concept?.termAsked
    pass = misses.length === 0 && causal && termOk && hits.length > 0
  }
  if (command === 'outline') pass = pass && hits.length >= 2
  if (command === 'evaluate') pass = pass && hasLimit(student)
  if (command === 'explain') pass = pass && causal

  const right = hits[0]
    ? `You said ${hits[0].text.replace(/\.$/, '').charAt(0).toLowerCase()}${hits[0].text.replace(/\.$/, '').slice(1)}.`
    : "You didn't land a point from this note."
  const missing = extra
    ? `You added a claim the note doesn't make: ${extra}`
    : misses[0]
      ? `You skipped what happens to the ${focusWord(misses[0], studentTokens)}.`
      : verbatim && band === 'top'
        ? 'You repeated the plain version. Say the idea in your own words, with the term.'
        : !causal
          ? 'You skipped the link between the cause and the effect.'
          : termMissing && concept?.termAsked
            ? `You skipped the word ${concept.title}.`
            : 'You had the link.'
  const nextPoint = misses[0]?.text || points[0]?.text || concept?.title
  let next = misses[0]
    ? `Next, say one sentence: ${nextPoint}`
    : termMissing
      ? `Next, say the word ${concept.title}.`
      : 'Next, teach the next open idea back the same way.'
  if (!pass && !misses[0] && !causal) next = 'Next, say one sentence that names the cause and the effect.'

  return {
    pass: Boolean(pass) && !extra,
    right,
    missing,
    next,
    termMissing: Boolean(termMissing && pass),
    missedPoint: misses[0]?.text || '',
    hits: hits.length,
    points: points.length,
    label: 'Checked against the points in this note.'
  }
}

function commandOf(text) {
  const t = text.toLowerCase()
  if (/\bevaluate\b/.test(t)) return 'evaluate'
  if (/\boutline\b/.test(t)) return 'outline'
  if (/\bexplain\b/.test(t)) return 'explain'
  return 'explain'
}

export function findConcept(state, conceptId) {
  for (const note of state.notes) {
    const concept = note.concepts.find(c => c.id === conceptId)
    if (concept) return { note, concept }
  }
  return { note: null, concept: null }
}

export function openGaps(state) {
  return state.gaps
    .filter(g => g.status === 'open' || g.status === 'drilling')
    .slice()
    .sort((a, b) => (a.reviewAt || a.dueAt) - (b.reviewAt || b.dueAt))
}

export function dueGaps(state, ts = now()) {
  return openGaps(state).filter(g => (g.reviewAt || g.dueAt) <= ts)
}

export function masteredCount(state) {
  return state.gaps.filter(g => g.status === 'mastered' || g.status === 'archived').length
}

export function nextConcept(state) {
  const taught = new Set(state.gaps.map(g => g.conceptId))
  for (const note of state.notes) {
    for (const concept of note.concepts) {
      if (!taught.has(concept.id)) return concept
    }
  }
  return state.notes[0]?.concepts[0] || null
}

function difficultyClause(state, ts) {
  const d = state.plan.difficulty
  if (d === 'middle') return ''
  if (d === 'hard') {
    if (state.timer.locked) return ` ${state.timer.label} is at 0 until you show the work.`
    return ''
  }
  const gap = openGaps(state)[0]
  if (!gap) return ''
  const name = gap.conceptTitle || 'This gap'
  return ` ${name} is due ${formatWeekday(gap.dueAt)} ${formatClock(gap.dueAt)}. Redeems left: ${gap.redeemsLeft}.`
}

export function buildDaily(state, ts = now()) {
  if (!state.plan.completed) return 'Pick a mark and a date. Then this line will name the work.'
  const when = state.plan.planDate ? formatDayMonth(parseDateKey(state.plan.planDate).getTime()) : 'your date'
  const head = `${systemLabel(state.plan)}, ${state.plan.targetGrade || 'your mark'} by ${when}.`
  const gap = openGaps(state)[0]
  let body
  if (gap) body = ` Today is the ${gap.conceptTitle} gap you skipped.`
  else {
    const next = nextConcept(state)
    body = next ? ` Today, teach back ${next.title}.` : ' Today, paste the next bit.'
  }
  return `${head}${body}${difficultyClause(state, ts)}`.replace(/\s+/g, ' ').trim()
}

export function dailyKey(state, ts = now()) {
  const p = state.plan
  return [localDateKey(ts), p.difficulty, p.targetGrade, p.planDate, p.want, p.horizon, p.system, p.otherName, p.completed ? '1' : '0'].join('|')
}

export function withDaily(state, ts = now(), force = false) {
  const key = dailyKey(state, ts)
  if (!force && state.daily?.key === key && state.daily.text) return state
  return { ...state, daily: { date: localDateKey(ts), key, text: buildDaily(state, ts) } }
}

function datePlus(key, days) {
  return localDateKey(addLocalDays(parseDateKey(key).getTime(), days))
}

export function hasSevenReteach(dates) {
  const keys = [...new Set(dates)].sort()
  let run = 1
  for (let i = 1; i < keys.length; i++) {
    if (keys[i] === datePlus(keys[i - 1], 1)) run += 1
    else run = 1
    if (run >= 7) return true
  }
  return run >= 7 && keys.length >= 7
}

export function refreshRooms(state) {
  const rooms = { ...state.roomsUnlocked }
  if (state.notes.length >= 1) rooms.desk = true
  const mastered = masteredCount(state)
  if (mastered >= 1) rooms.lamp = true
  if (mastered >= 5) rooms.shelf = true
  if (mastered >= 15) rooms.plant = true
  if (hasSevenReteach(state.reteachDates)) rooms.window = true
  return { ...state, roomsUnlocked: rooms }
}

export function rollStreak(state, ts = now()) {
  if (!state.lastStudyDate || state.streak === 0) return state
  const today = localDateKey(ts)
  const yday = localDateKey(addLocalDays(ts, -1))
  if (state.lastStudyDate === today || state.lastStudyDate === yday) return state
  return { ...state, streak: 0 }
}

export function markStudy(state, { reteach, mastered }, ts = now()) {
  if (!reteach && !mastered) return state
  const today = localDateKey(ts)
  let streak = state.streak
  let lastStudyDate = state.lastStudyDate
  const studyDates = state.studyDates.includes(today) ? state.studyDates : [...state.studyDates, today]
  const reteachDates = reteach && !state.reteachDates.includes(today) ? [...state.reteachDates, today] : state.reteachDates
  if (lastStudyDate !== today) {
    const yday = localDateKey(addLocalDays(ts, -1))
    streak = lastStudyDate === yday ? streak + 1 : 1
    lastStudyDate = today
  }
  return refreshRooms({ ...state, streak, lastStudyDate, studyDates, reteachDates })
}

export function sameLocalDay(ts, other = now()) {
  return localDateKey(ts) === localDateKey(other)
}

export function redeemsSpentToday(state, ts = now()) {
  return state.redeemLog.filter(r => sameLocalDay(r.at, ts)).length
}

export function blocksGrantedToday(state, ts = now()) {
  return state.proofs.filter(p => sameLocalDay(p.createdAt, ts)).length
}

export function freshState() {
  return {
    notes: [],
    gaps: [],
    plan: {
      system: null,
      otherName: '',
      targetGrade: '',
      horizon: null,
      planDate: null,
      want: '',
      learner: null,
      difficulty: 'middle',
      easyDays: 2,
      completed: false,
      draft: {
        step: 1,
        system: null,
        otherName: '',
        targetGrade: '',
        horizon: null,
        want: '',
        learner: null,
        difficulty: null
      }
    },
    streak: 0,
    streakGoal: null,
    seenMilestone: 0,
    welcomeSeen: false,
    lastStudyDate: null,
    studyDates: [],
    reteachDates: [],
    countedMs: 0,
    redeemLog: [],
    streakPaint: { date: null, from: 0 },
    daily: { date: null, key: '', text: 'Pick a mark and a date. Then this line will name the work.' },
    petName: '',
    mood: 'calm',
    revealed: {},
    roomsUnlocked: { desk: false, lamp: false, shelf: false, window: false, plant: false },
    timer: {
      running: false,
      locked: false,
      startedAt: null,
      budgetMinutes: 30,
      runBudget: null,
      label: 'Instagram',
      awayNote: false,
      wasHidden: false,
      lockKeptUntil: null
    },
    proofs: [],
    currentConceptId: null,
    lastFeedback: null
  }
}

export function gapTemplate(concept, note, plan, ts = now()) {
  const easy = plan.difficulty === 'easy'
  let dueAt = ts
  let clamped = false
  let blocked = false
  if (easy) {
    const scheduled = scheduleDue(ts, plan.easyDays || 2, plan)
    dueAt = scheduled.dueAt
    clamped = scheduled.clamped
    blocked = scheduled.blocked
    if (blocked) dueAt = ts
  }
  return {
    id: uid('gap'),
    conceptId: concept.id,
    noteId: note?.id || concept.noteId || '',
    conceptTitle: concept.title,
    missing: '',
    right: '',
    nextRep: '',
    status: 'open',
    dueAt,
    attempts: 0,
    lastDurationMs: 0,
    redeemsLeft: easy && !blocked ? 3 : 0,
    reviewAt: null,
    termMissing: false,
    createdAt: ts,
    clamped,
    blocked
  }
}

export function applyDifficulty(state, difficulty, ts = now()) {
  const prev = state.plan.difficulty
  let gaps = state.gaps.map(g => ({ ...g }))
  let timer = { ...state.timer }
  let note = ''
  if (difficulty === 'easy' && prev !== 'easy') {
    const days = state.plan.easyDays || 2
    gaps = gaps.map(g => {
      if (g.status !== 'open' && g.status !== 'drilling') return g
      const target = addLocalDays(ts, days)
      let dueAt = Math.max(g.dueAt || 0, target)
      let clamped = false
      if (state.plan.planDate) {
        const cap = endOfPlanDay(state.plan.planDate)
        if (dueAt > cap) {
          dueAt = cap
          clamped = true
        }
      }
      const redeemsLeft = g.redeemsLeft > 0 ? g.redeemsLeft : 3
      return { ...g, dueAt, redeemsLeft, clamped }
    })
  }
  if (prev === 'easy' && difficulty !== 'easy') {
    gaps = gaps.map(g => {
      if (g.status !== 'open' && g.status !== 'drilling') return g
      return { ...g, redeemsLeft: 0 }
    })
  }
  if (prev === 'hard' && difficulty !== 'hard') {
    timer = { ...timer, running: false, startedAt: null, runBudget: null, wasHidden: false }
    if (timer.locked) {
      timer.lockKeptUntil = nextLocalMidnight(ts)
      note = 'The lock stays until midnight or until you show the work.'
    }
  }
  if (difficulty === 'hard' && prev !== 'hard') {
    timer = { ...timer, running: false, startedAt: null, runBudget: null }
  }
  const plan = { ...state.plan, difficulty }
  return withDaily(refreshRooms({ ...state, gaps, timer, plan, switchNote: note }), ts, true)
}

export function syncClock(state, ts = now()) {
  let next = rollStreak(state, ts)
  let timer = { ...next.timer }
  let changed = next.streak !== state.streak
  if (timer.running && timer.startedAt) {
    const budget = timer.runBudget || timer.budgetMinutes
    const remain = budget - Math.floor((ts - timer.startedAt) / 60000)
    if (remain <= 0) {
      timer = {
        ...timer,
        running: false,
        locked: true,
        startedAt: null,
        runBudget: null,
        awayNote: Boolean(timer.wasHidden) || timer.awayNote,
        wasHidden: false
      }
      changed = true
    }
  }
  if (timer.locked && timer.lockKeptUntil && next.plan.difficulty !== 'hard' && ts >= timer.lockKeptUntil) {
    timer = { ...timer, locked: false, lockKeptUntil: null, awayNote: false }
    changed = true
  }
  let gaps = next.gaps
  let redeemLog = next.redeemLog
  if (next.plan.difficulty === 'easy') {
    const updated = []
    let moved = false
    for (const gap of gaps) {
      if ((gap.status !== 'open' && gap.status !== 'drilling') || !gap.dueAt || gap.dueAt > ts || gap.redeemsLeft <= 0) {
        updated.push(gap)
        continue
      }
      let current = { ...gap }
      let guard = 0
      while (current.dueAt <= ts && current.redeemsLeft > 0 && guard < 6) {
        guard += 1
        const before = current.dueAt
        const step = clampForward(before, next.plan.easyDays || 2, next.plan)
        if (step.blocked || step.dueAt <= before) break
        current = {
          ...current,
          redeemsLeft: current.redeemsLeft - 1,
          dueAt: step.dueAt,
          clamped: step.clamped
        }
        redeemLog = [...redeemLog, { at: ts, gapId: current.id, kind: 'deadline' }]
        moved = true
        if (current.dueAt > ts || current.redeemsLeft === 0) break
      }
      updated.push(current)
    }
    if (moved) {
      gaps = updated
      changed = true
    }
  }
  next = { ...next, timer, gaps, redeemLog }
  const keyed = withDaily(next, ts, false)
  if (keyed.daily.text !== state.daily.text || keyed.daily.key !== state.daily.key) changed = true
  return changed ? keyed : state
}

export function countReteach({ reason, duration, text }) {
  const okReason = reason === 'release' || reason === 'tap' || reason === 'key'
  return okReason && duration >= 800 && String(text || '').trim().length > 0
}

export function scoreAttempt(state, { conceptId, text, duration, counted }, ts = now()) {
  const { note, concept } = findConcept(state, conceptId)
  if (!concept) return { state, result: null, counted: false }
  if (!counted) {
    return { state, result: { counted: false, line: "Didn't count." }, counted: false }
  }
  const verdict = judge(text, concept, state.plan)
  let gaps = state.gaps.map(g => ({ ...g }))
  let gap = gaps.find(g => g.conceptId === conceptId && (g.status === 'open' || g.status === 'drilling'))
  const easy = state.plan.difficulty === 'easy'
  let redeemLine = ''
  let mood = 'calm'
  const existed = Boolean(gap)
  if (verdict.pass) {
    if (gap) {
      gap.status = 'mastered'
      gap.right = verdict.right
      gap.missing = ''
      gap.nextRep = verdict.next
      gap.attempts += 1
      gap.lastDurationMs = duration
      gap.termMissing = verdict.termMissing
    }
    if (verdict.termMissing) {
      const notes = state.notes.map(n => ({
        ...n,
        concepts: n.concepts.map(c => (c.id === conceptId ? { ...c, termAsked: true } : c))
      }))
      state = { ...state, notes }
    }
    mood = 'settle'
  } else {
    mood = 'miss'
    if (!gap) {
      gap = gapTemplate(concept, note, state.plan, ts)
      gaps = [...gaps, gap]
    }
    gap.missing = verdict.missing
    gap.right = verdict.right
    gap.nextRep = verdict.next
    gap.attempts += 1
    gap.lastDurationMs = duration
    gap.status = 'open'
    gap.reviewAt = null
    if (easy) {
      if (gap.blocked) {
        redeemLine = 'Your plan date is too close for a 2-day gap. Move the plan date, or use middle.'
      } else if (!existed) {
        redeemLine = `Redeems left: ${gap.redeemsLeft}. Due ${formatWeekday(gap.dueAt)} ${formatClock(gap.dueAt)}.`
        if (gap.clamped && state.plan.planDate) {
          redeemLine += ` Clamped to your plan date, ${formatDayMonth(parseDateKey(state.plan.planDate).getTime())}.`
        }
      } else if (gap.redeemsLeft > 0) {
        const step = clampForward(gap.dueAt || ts, state.plan.easyDays || 2, state.plan)
        gap.redeemsLeft -= 1
        if (!step.blocked) gap.dueAt = step.dueAt
        gap.clamped = step.clamped
        state = { ...state, redeemLog: [...state.redeemLog, { at: ts, gapId: gap.id, kind: 'reteach' }] }
        redeemLine = `That missed the point. Redeem used. ${gap.redeemsLeft} left. Due ${formatWeekday(gap.dueAt)} ${formatClock(gap.dueAt)}.`
        if (step.clamped && state.plan.planDate) {
          redeemLine += ` Clamped to your plan date, ${formatDayMonth(parseDateKey(state.plan.planDate).getTime())}.`
        }
      } else {
        redeemLine = 'No redeems left on this gap. It stays due until you can explain it.'
      }
    }
  }
  let next = { ...state, gaps, mood, countedMs: state.countedMs + duration }
  next = markStudy(next, { reteach: true, mastered: verdict.pass }, ts)
  const feedback = {
    conceptId,
    counted: true,
    pass: verdict.pass,
    right: verdict.right,
    missing: verdict.missing,
    next: verdict.next,
    redeemLine,
    label: verdict.label,
    hits: verdict.hits,
    points: verdict.points,
    duration,
    at: ts
  }
  next = { ...next, lastFeedback: feedback, currentConceptId: conceptId }
  if (verdict.pass) next = withDaily(next, ts, false)
  return { state: refreshRooms(next), result: feedback, counted: true }
}

export function cardNotYet(state, conceptId, ts = now()) {
  const { note, concept } = findConcept(state, conceptId)
  if (!concept) return state
  const easy = state.plan.difficulty === 'easy'
  const scheduled = easy ? scheduleDue(ts, state.plan.easyDays || 2, state.plan) : { dueAt: ts, clamped: false, blocked: false }
  const existing = state.gaps.find(g => g.conceptId === conceptId && (g.status === 'open' || g.status === 'drilling'))
  let gaps
  if (existing) {
    gaps = state.gaps.map(g =>
      g.id === existing.id
        ? {
            ...g,
            dueAt: scheduled.blocked ? ts : scheduled.dueAt,
            redeemsLeft: easy && !scheduled.blocked ? 3 : 0,
            reviewAt: null,
            status: 'open',
            missing: g.missing || concept.points[0]?.text || concept.title,
            nextRep: g.nextRep || `Next, say one sentence: ${concept.points[0]?.text || concept.title}`,
            clamped: scheduled.clamped,
            blocked: scheduled.blocked
          }
        : g
    )
  } else {
    const gap = gapTemplate(concept, note, state.plan, ts)
    gap.missing = concept.points[0]?.text || concept.title
    gap.nextRep = `Next, say one sentence: ${gap.missing}`
    gaps = [...state.gaps, gap]
  }
  return refreshRooms({ ...state, gaps, currentConceptId: conceptId, mood: 'miss' })
}

export function cardHadIt(state, conceptId, revealed, ts = now()) {
  if (!revealed) return { state, mastered: false, needReveal: true }
  let gaps = state.gaps.map(g => ({ ...g }))
  const gap = gaps.find(g => g.conceptId === conceptId && (g.status === 'open' || g.status === 'drilling'))
  if (!gap) return { state, mastered: false, needReveal: false }
  gap.status = 'mastered'
  let next = markStudy({ ...state, gaps, mood: 'settle' }, { reteach: false, mastered: true }, ts)
  return { state: refreshRooms(next), mastered: true, needReveal: false }
}

export function quizChoices(state) {
  const points = []
  for (const note of state.notes) {
    for (const concept of note.concepts) {
      for (const point of concept.points) {
        points.push({ conceptId: concept.id, title: concept.title, text: point.text, keywords: point.keywords })
      }
    }
  }
  if (points.length < 4) return []
  return points.slice(0, 8).map((point, index) => {
    const others = points.filter(p => p.text !== point.text).slice(0, 3)
    if (others.length < 3) return null
    const choices = [point.text, ...others.map(o => o.text)]
    return {
      id: `${point.conceptId}-${index}`,
      conceptId: point.conceptId,
      prompt: `Which point belongs with ${point.title}?`,
      choices,
      answer: 0,
      keywords: point.keywords
    }
  }).filter(Boolean)
}

export function termsFromNotes(state) {
  const pairs = []
  const seen = new Set()
  for (const note of state.notes) {
    for (const concept of note.concepts) {
      for (const point of concept.points) {
        const term = [...point.keywords].sort((a, b) => b.length - a.length)[0]
        if (!term || seen.has(term)) continue
        seen.add(term)
        pairs.push({ term, meaning: point.text, conceptId: concept.id })
        if (pairs.length === 6) return pairs
      }
    }
  }
  return pairs
}

export function proofTextOk(text) {
  const raw = String(text || '').trim()
  if (raw.length < 40 || raw.length > 400) return false
  const bare = raw.toLowerCase().replace(/\b(stuff|idk)\b/g, '').replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim()
  return bare.length >= 40
}

export function roomList(state) {
  return [
    { id: 'desk', name: 'Desk', open: state.roomsUnlocked.desk, reason: 'Save a note.', href: '/notes' },
    { id: 'lamp', name: 'Lamp', open: state.roomsUnlocked.lamp, reason: 'Master one gap.', href: '/gaps' },
    { id: 'shelf', name: 'Shelf', open: state.roomsUnlocked.shelf, reason: 'Master 5 gaps.', href: '/gaps' },
    { id: 'window', name: 'Window', open: state.roomsUnlocked.window, reason: 'A 7-day streak of counted reteaches.', href: '/progress' },
    { id: 'plant', name: 'Plant', open: state.roomsUnlocked.plant, reason: 'Master 15 gaps.', href: '/gaps' }
  ]
}

export function nextLockedRoom(state) {
  return roomList(state).find(r => !r.open) || null
}
