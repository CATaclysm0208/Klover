export const PROPS = [
  'sponge', 'banana', 'kettle', 'clover', 'spoon', 'ticket', 'lemon', 'key',
  'mug', 'pencil', 'sock', 'apple', 'coin', 'ribbon', 'candle', 'button',
  'marble', 'stamp', 'leaf', 'cup', 'brick', 'glove', 'shell', 'bead',
  'chalk', 'fork', 'bell', 'card', 'stone', 'yarn', 'bottle', 'clip',
  'dice', 'feather', 'nut', 'pin', 'rope', 'tape', 'wheel', 'whistle',
] as const

export type Difficulty = 'easy' | 'middle' | 'hard'
export type Mode = 'solo' | 'crew'
export type Evidence = 'visual' | 'text'
export type Choice = 'yes' | 'no'
export type Verdict = 'pending' | 'yes' | 'no'

export type Policy = {
  freezes: number
  sickDays: number
  redeemThrough: number
  debtCap: number
}

export type Member = {
  uid: string
  name: string
  goal: string
  evidence: Evidence | null
  proofStyle: string
  ready: boolean
  freezesLeft: number
  sickLeft: number
  paw: boolean
  passedStreak: number
  missedStreak: number
  passedWindows: number
  openDebts: number[]
  defaults: number[]
  covered: number[]
  status: 'forming' | 'active' | 'inactive'
}

export type Vote = { uid: string; choice: Choice }

export type Submission = {
  id: string
  authorId: string
  window: number
  localDayKey: string
  text: string
  mediaCount: number
  videoSeconds: number
  videoBytes: number
  evidence: Evidence
  attempt: number
  clientStamp: string
  stamp: string
  verdict: Verdict
  votes: Vote[]
  forWindow: number
}

export type Room = {
  id: string
  code: string
  cycleId: string
  ownerId: string
  mode: Mode
  size: number
  lengthDays: number
  cadenceDays: number
  difficulty: Difficulty
  judge: 'klovy' | 'room'
  forming: boolean
  active: boolean
  completed: boolean
  startDayKey: string
  currentWindow: number
  members: Member[]
  submissions: Submission[]
  timer: { label: string; budgetMinutes: number; startedAt: number | null; cleared: boolean }
}

export type Fail = { ok: false; error: string }
export type Ok<T> = { ok: true; value: T }

const FLOOR: Record<number, number> = { 3: 80, 4: 73, 5: 67, 6: 60, 7: 53, 8: 47 }

export function fnv1a(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function stampFor(cycleId: string, localDayKey: string): string {
  const index = fnv1a(`${cycleId}:${localDayKey}`) % PROPS.length
  return PROPS[index]
}

export function needsPro(lengthDays: number): boolean {
  return lengthDays !== 7 && lengthDays !== 14 && lengthDays !== 30
}

export function windowCount(lengthDays: number, cadenceDays: number): number {
  if (lengthDays < 1 || cadenceDays < 1) throw new Error('bad contract')
  return Math.ceil(lengthDays / cadenceDays)
}

export function windowIndex(startDayKey: string, dayKey: string, cadenceDays: number): number {
  const start = Date.parse(`${startDayKey}T00:00:00Z`)
  const day = Date.parse(`${dayKey}T00:00:00Z`)
  const days = Math.floor((day - start) / 86400000)
  if (days < 0) return -1
  return Math.floor(days / cadenceDays)
}

export function localDayKey(ms: number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(ms))
}

export function policy(difficulty: Difficulty): Policy {
  if (difficulty === 'easy') return { freezes: 3, sickDays: 4, redeemThrough: 2, debtCap: 2 }
  if (difficulty === 'hard') return { freezes: 1, sickDays: 1, redeemThrough: 1, debtCap: 1 }
  return { freezes: 2, sickDays: 3, redeemThrough: 1, debtCap: 2 }
}

export function groupFloor(windows: number, size: number): number {
  const pct = FLOOR[size]
  if (pct == null) throw new Error('size')
  return Math.round((windows * pct) / 100)
}

export function activeFloor(room: Room): number {
  const active = room.members.filter((m) => m.status !== 'inactive').length
  const size = active >= 3 ? active : 3
  return groupFloor(windowCount(room.lengthDays, room.cadenceDays), size)
}

export function majority(eligible: number): number {
  return Math.floor(eligible / 2) + 1
}

export function resolveVote(input: {
  yes: number
  no: number
  eligible: number
  everyoneVoted: boolean
  windowEnded: boolean
}): Verdict {
  const need = majority(input.eligible)
  if (input.yes >= need) return 'yes'
  if (input.no >= need) return 'no'
  if (input.everyoneVoted) return input.yes > input.no ? 'yes' : 'no'
  if (input.windowEnded) return 'no'
  return 'pending'
}

export function crewSizeOk(mode: Mode, size: number): boolean {
  if (mode === 'solo') return size === 1
  return size >= 3 && size <= 8
}

function member(uid: string, name: string, difficulty: Difficulty): Member {
  const rules = policy(difficulty)
  return {
    uid,
    name,
    goal: '',
    evidence: null,
    proofStyle: '',
    ready: false,
    freezesLeft: rules.freezes,
    sickLeft: rules.sickDays,
    paw: false,
    passedStreak: 0,
    missedStreak: 0,
    passedWindows: 0,
    openDebts: [],
    defaults: [],
    covered: [],
    status: 'forming',
  }
}

export function createRoom(input: {
  ownerId: string
  ownerName: string
  mode: Mode
  size: number
  lengthDays: number
  cadenceDays: number
  difficulty: Difficulty
  pro: boolean
  code: string
  startDayKey: string
}): Ok<Room> | Fail {
  if (!crewSizeOk(input.mode, input.size)) return { ok: false, error: 'crew size' }
  if (input.lengthDays < 1 || input.cadenceDays < 1) return { ok: false, error: 'bad contract' }
  if (needsPro(input.lengthDays) && !input.pro) return { ok: false, error: 'pro required' }
  const id = `room-${input.code}`
  const room: Room = {
    id,
    code: input.code,
    cycleId: `${id}-c1`,
    ownerId: input.ownerId,
    mode: input.mode,
    size: input.size,
    lengthDays: input.lengthDays,
    cadenceDays: input.cadenceDays,
    difficulty: input.difficulty,
    judge: input.mode === 'solo' ? 'klovy' : 'room',
    forming: true,
    active: false,
    completed: false,
    startDayKey: input.startDayKey,
    currentWindow: 0,
    members: [member(input.ownerId, input.ownerName, input.difficulty)],
    submissions: [],
    timer: { label: 'Instagram', budgetMinutes: 30, startedAt: null, cleared: false },
  }
  return { ok: true, value: room }
}

export function joinRoom(room: Room, uid: string, name: string): Ok<Room> | Fail {
  if (!room.forming) return { ok: false, error: 'room already started' }
  if (room.members.some((m) => m.uid === uid)) return { ok: false, error: 'already joined' }
  if (room.members.length >= room.size) return { ok: false, error: 'room is full' }
  return {
    ok: true,
    value: { ...room, members: [...room.members, member(uid, name, room.difficulty)] },
  }
}

export function leaveFormingRoom(room: Room, uid: string): Ok<Room> | Fail {
  if (!room.forming || room.active) return { ok: false, error: 'cycle already started' }
  if (!room.members.some((m) => m.uid === uid)) return { ok: false, error: 'not a member' }
  return { ok: true, value: { ...room, members: room.members.filter((m) => m.uid !== uid) } }
}

const VAGUE = /\b(healthier|better|more|try|stuff|things)\b/i

export function clarifyGoal(text: string): { ok: boolean; suggestions: string[] } {
  const trimmed = text.trim()
  const words = trimmed.split(/\s+/).filter(Boolean)
  const vague = words.length < 4 || VAGUE.test(trimmed)
  if (!vague) return { ok: true, suggestions: [] }
  return {
    ok: false,
    suggestions: [
      'Cook dinner at home on each proof day.',
      'Name the place and the finished result.',
      'Say what a photo would show.',
    ],
  }
}

export function completeGoalSetup(
  room: Room,
  uid: string,
  goal: string,
  evidence: Evidence,
  proofStyle: string,
): Ok<Room> | Fail {
  const check = clarifyGoal(goal)
  if (!check.ok) return { ok: false, error: 'goal is too vague' }
  if (!proofStyle) return { ok: false, error: 'pick a proof style' }
  const members = room.members.map((m) =>
    m.uid === uid ? { ...m, goal, evidence, proofStyle, ready: true, status: 'active' as const } : m,
  )
  const allReady = members.length === room.size && members.every((m) => m.ready)
  return {
    ok: true,
    value: { ...room, members, forming: !allReady, active: allReady },
  }
}

export function safeToShow(annotation: { adult: string; violence: string }): boolean {
  const blocked = new Set(['LIKELY', 'VERY_LIKELY'])
  return !blocked.has(annotation.adult) && !blocked.has(annotation.violence)
}

export function judgeSolo(text: string, stamp: string, evidence: Evidence, mediaCount: number): Verdict {
  const mentions = text.toLowerCase().includes(stamp.toLowerCase())
  if (!mentions || text.trim().length < 8) return 'no'
  if (evidence === 'visual' && mediaCount < 1) return 'no'
  return 'yes'
}

function replaceMember(room: Room, uid: string, next: Member): Room {
  return { ...room, members: room.members.map((m) => (m.uid === uid ? next : m)) }
}

export function applyDefault(member: Member, window: number): Member {
  if (member.defaults.includes(window)) return member
  return {
    ...member,
    defaults: [...member.defaults, window],
    openDebts: member.openDebts.filter((w) => w !== window),
    paw: true,
    passedStreak: 0,
    freezesLeft: Math.max(0, member.freezesLeft - 1),
  }
}

export function missWindow(member: Member, window: number, difficulty: Difficulty): Member {
  if (member.defaults.includes(window) || member.openDebts.includes(window) || member.covered.includes(window)) {
    return member
  }
  const cap = policy(difficulty).debtCap
  let next: Member = { ...member, missedStreak: member.missedStreak + 1, passedStreak: 0, openDebts: [...member.openDebts] }
  if (next.openDebts.length > 0) {
    for (const open of [...next.openDebts]) next = applyDefault(next, open)
  }
  if (next.defaults.length >= cap) next = applyDefault(next, window)
  else next = { ...next, openDebts: [...next.openDebts, window] }
  if (next.missedStreak >= 3) next = { ...next, status: 'inactive' }
  return next
}

export function recordPass(member: Member): Member {
  const passedStreak = member.passedStreak + 1
  return {
    ...member,
    passedStreak,
    missedStreak: 0,
    passedWindows: member.passedWindows + 1,
    paw: member.paw && passedStreak < 2,
  }
}

export function processSubmission(
  room: Room,
  draft: {
    id: string
    authorId: string
    window: number
    localDayKey: string
    text: string
    mediaCount: number
    videoSeconds: number
    videoBytes: number
    evidence: Evidence
    clientStamp: string
    forWindow?: number
  },
  safe: { adult: string; violence: string },
): Ok<Room> | Fail {
  const author = room.members.find((m) => m.uid === draft.authorId)
  if (!author) return { ok: false, error: 'not a member' }
  if (!room.active) return { ok: false, error: 'cycle has not started' }
  const debt = author.openDebts.includes(draft.window)
  if (draft.window !== room.currentWindow && !debt) return { ok: false, error: 'window closed' }
  if (draft.evidence === 'visual') {
    if (draft.mediaCount < 1 || draft.mediaCount > 5) return { ok: false, error: 'photo count' }
    if (draft.videoSeconds > 15) return { ok: false, error: 'video length' }
    if (draft.videoBytes > 20 * 1024 * 1024) return { ok: false, error: 'video size' }
  }
  if (draft.text.trim().length < 8 || draft.text.length > 500) return { ok: false, error: 'description' }
  if (!safeToShow(safe)) return { ok: false, error: 'blocked by safe search' }
  const prior = room.submissions.filter((s) => s.authorId === draft.authorId && s.window === draft.window)
  if (prior.some((s) => s.attempt >= 2)) return { ok: false, error: 'no attempts left' }
  const stamp = stampFor(room.cycleId, draft.localDayKey)
  const verdict = room.mode === 'solo' ? judgeSolo(draft.text, stamp, draft.evidence, draft.mediaCount) : 'pending'
  const submission: Submission = {
    ...draft,
    forWindow: draft.forWindow ?? draft.window,
    attempt: 1,
    stamp,
    verdict,
    votes: [],
  }
  let next = { ...room, submissions: [...room.submissions, submission] }
  if (verdict === 'yes') next = replaceMember(next, author.uid, recordPass(author))
  return { ok: true, value: next }
}

export function castVote(room: Room, submissionId: string, uid: string, choice: Choice): Ok<Room> | Fail {
  const submission = room.submissions.find((s) => s.id === submissionId)
  if (!submission) return { ok: false, error: 'missing post' }
  if (submission.authorId === uid) return { ok: false, error: 'own post' }
  if (submission.votes.some((v) => v.uid === uid)) return { ok: false, error: 'vote is locked' }
  if (!room.members.some((m) => m.uid === uid && m.status !== 'forming')) return { ok: false, error: 'not eligible' }
  const votes = [...submission.votes, { uid, choice }]
  const eligible = room.members.filter((m) => m.uid !== submission.authorId && m.status !== 'inactive').length
  const verdict = resolveVote({
    yes: votes.filter((v) => v.choice === 'yes').length,
    no: votes.filter((v) => v.choice === 'no').length,
    eligible,
    everyoneVoted: votes.length >= eligible,
    windowEnded: false,
  })
  return applyVerdict(room, submission, votes, verdict)
}

export function closeWindowVotes(room: Room, submissionId: string): Ok<Room> | Fail {
  const submission = room.submissions.find((s) => s.id === submissionId)
  if (!submission || submission.verdict !== 'pending') return { ok: false, error: 'not pending' }
  const eligible = room.members.filter((m) => m.uid !== submission.authorId && m.status !== 'inactive').length
  const verdict = resolveVote({
    yes: submission.votes.filter((v) => v.choice === 'yes').length,
    no: submission.votes.filter((v) => v.choice === 'no').length,
    eligible,
    everyoneVoted: submission.votes.length >= eligible,
    windowEnded: true,
  })
  return applyVerdict(room, submission, submission.votes, verdict)
}

function applyVerdict(room: Room, submission: Submission, votes: Vote[], verdict: Verdict): Ok<Room> {
  const submissions = room.submissions.map((s) => (s.id === submission.id ? { ...s, votes, verdict } : s))
  let next: Room = { ...room, submissions }
  if (verdict === 'pending') return { ok: true, value: next }
  const author = next.members.find((m) => m.uid === submission.authorId)
  if (!author) return { ok: true, value: next }
  if (verdict === 'yes') {
    let memberNext = recordPass(author)
    if (submission.forWindow !== submission.window && author.openDebts.includes(submission.forWindow)) {
      const todayYes = next.submissions.some(
        (s) => s.authorId === author.uid && s.window === next.currentWindow && s.verdict === 'yes',
      )
      if (todayYes || submission.window === next.currentWindow) {
        memberNext = { ...memberNext, openDebts: memberNext.openDebts.filter((w) => w !== submission.forWindow) }
      }
    }
    next = replaceMember(next, author.uid, memberNext)
  }
  return { ok: true, value: next }
}

export function resubmitEvidence(
  room: Room,
  submissionId: string,
  text: string,
  localDayKey: string,
): Ok<Room> | Fail {
  const submission = room.submissions.find((s) => s.id === submissionId)
  if (!submission) return { ok: false, error: 'missing post' }
  if (submission.verdict !== 'no') return { ok: false, error: 'retry needs a no' }
  if (submission.attempt >= 2) return { ok: false, error: 'no attempts left' }
  const stamp = stampFor(room.cycleId, localDayKey)
  const verdict = room.mode === 'solo' ? judgeSolo(text, stamp, submission.evidence, submission.mediaCount) : 'pending'
  const submissions = room.submissions.map((s) =>
    s.id === submissionId ? { ...s, text, attempt: 2, votes: [], stamp, clientStamp: s.clientStamp, verdict, localDayKey } : s,
  )
  return { ok: true, value: { ...room, submissions } }
}

export function submitAppeal(mode: Mode): Fail {
  if (mode === 'crew') throw new Error('The room decides.')
  return { ok: false, error: 'Solo has no appeal beyond the one retry.' }
}

export function useFreeze(room: Room, uid: string, window: number, retro: boolean): Ok<Room> | Fail {
  const member = room.members.find((m) => m.uid === uid)
  if (!member) return { ok: false, error: 'not a member' }
  if (member.freezesLeft < 1) return { ok: false, error: 'no freezes' }
  if (member.covered.includes(window)) return { ok: false, error: 'already covered' }
  if (retro && !member.openDebts.includes(window)) return { ok: false, error: 'no debt for that window' }
  const next: Member = {
    ...member,
    freezesLeft: member.freezesLeft - 1,
    covered: [...member.covered, window],
    openDebts: retro ? member.openDebts.filter((w) => w !== window) : member.openDebts,
  }
  return { ok: true, value: replaceMember(room, uid, next) }
}

export function useSickDay(room: Room, uid: string, window: number, note: string): Ok<Room> | Fail {
  const member = room.members.find((m) => m.uid === uid)
  if (!member) return { ok: false, error: 'not a member' }
  if (member.sickLeft < 1) return { ok: false, error: 'no sick days' }
  if (!note.trim()) return { ok: false, error: 'status note required' }
  if (member.covered.includes(window)) return { ok: false, error: 'already covered' }
  const next: Member = {
    ...member,
    sickLeft: member.sickLeft - 1,
    covered: [...member.covered, window],
  }
  return { ok: true, value: replaceMember(room, uid, next) }
}

export function closeWindow(room: Room, window: number): Room {
  let next = room
  for (const member of room.members) {
    const passed = next.submissions.some((s) => s.authorId === member.uid && s.window === window && s.verdict === 'yes')
    const current = next.members.find((m) => m.uid === member.uid) ?? member
    if (passed || current.covered.includes(window)) continue
    next = replaceMember(next, member.uid, missWindow(current, window, room.difficulty))
  }
  for (const submission of next.submissions) {
    if (submission.verdict !== 'pending') continue
    const closed = closeWindowVotes(next, submission.id)
    if (closed.ok) next = closed.value
  }
  return { ...next, currentWindow: window + 1 }
}

export function fragmentationCheck(room: Room): Room {
  return {
    ...room,
    members: room.members.map((m) => (m.missedStreak >= 3 ? { ...m, status: 'inactive' } : m)),
  }
}

export function completeIfDue(room: Room, nowMs: number, endMs: number): Room {
  if (nowMs < endMs) return room
  return { ...room, completed: true, active: false }
}

export function timerStatus(timer: Room['timer'], now: number): { state: 'idle' | 'running' | 'shut' | 'open'; remainMs: number } {
  const budgetMs = timer.budgetMinutes * 60000
  if (timer.cleared) return { state: 'open', remainMs: budgetMs }
  if (timer.startedAt == null) return { state: 'idle', remainMs: budgetMs }
  const remainMs = budgetMs - (now - timer.startedAt)
  if (remainMs <= 0) return { state: 'shut', remainMs: 0 }
  return { state: 'running', remainMs }
}

export function startTimer(room: Room, now: number, label: string, budgetMinutes: number): Ok<Room> | Fail {
  if (room.difficulty !== 'hard') return { ok: false, error: 'timer is a hard-mode rule' }
  if (room.timer.startedAt != null && !room.timer.cleared) return { ok: false, error: 'timer already started' }
  return {
    ok: true,
    value: { ...room, timer: { label, budgetMinutes, startedAt: now, cleared: false } },
  }
}

export function clearTimer(room: Room): Room {
  const passed = room.submissions.some((s) => s.verdict === 'yes' && s.window === room.currentWindow)
  if (!passed) return room
  return { ...room, timer: { ...room.timer, cleared: true, startedAt: null } }
}

export function deleteAccount(rooms: Room[], uid: string): { rooms: Room[]; paths: string[] } {
  const paths = [`users/${uid}`]
  const next = rooms.flatMap((room) => {
    if (!room.members.some((m) => m.uid === uid)) return [room]
    paths.push(`rooms/${room.id}/members/${uid}`)
    const members = room.members.filter((m) => m.uid !== uid)
    const submissions = room.submissions.filter((s) => s.authorId !== uid)
    if (members.length === 0) {
      paths.push(`rooms/${room.id}`)
      return []
    }
    return [{ ...room, members, submissions }]
  })
  return { rooms: next, paths }
}

export function runItBack(room: Room, startDayKey: string): Ok<Room> | Fail {
  if (!room.completed) return { ok: false, error: 'cycle is still running' }
  const fresh = createRoom({
    ownerId: room.ownerId,
    ownerName: room.members.find((m) => m.uid === room.ownerId)?.name ?? 'You',
    mode: room.mode,
    size: room.size,
    lengthDays: room.lengthDays,
    cadenceDays: room.cadenceDays,
    difficulty: room.difficulty,
    pro: needsPro(room.lengthDays),
    code: `${room.code}B`,
    startDayKey,
  })
  if (!fresh.ok) return fresh
  const names = new Map(room.members.map((m) => [m.uid, m.name]))
  let next = fresh.value
  for (const [uid, name] of names) {
    if (uid === room.ownerId) continue
    const joined = joinRoom(next, uid, name)
    if (joined.ok) next = joined.value
  }
  return { ok: true, value: { ...next, forming: true, active: false } }
}
