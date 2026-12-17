import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  PROPS,
  activeFloor,
  applyDefault,
  castVote,
  clarifyGoal,
  closeWindow,
  closeWindowVotes,
  completeGoalSetup,
  completeIfDue,
  createRoom,
  deleteAccount,
  fragmentationCheck,
  groupFloor,
  joinRoom,
  judgeSolo,
  leaveFormingRoom,
  localDayKey,
  missWindow,
  needsPro,
  policy,
  processSubmission,
  recordPass,
  resubmitEvidence,
  resolveVote,
  runItBack,
  safeToShow,
  stampFor,
  startTimer,
  submitAppeal,
  timerStatus,
  useFreeze,
  useSickDay,
  windowCount,
  windowIndex,
  type Member,
  type Room,
} from './engine.ts'

const safe = { adult: 'UNLIKELY', violence: 'UNLIKELY' }

function room(over: Partial<Parameters<typeof createRoom>[0]> = {}): Room {
  const made = createRoom({
    ownerId: 'you',
    ownerName: 'You',
    mode: 'crew',
    size: 3,
    lengthDays: 14,
    cadenceDays: 2,
    difficulty: 'middle',
    pro: false,
    code: 'JOIN1',
    startDayKey: '2026-12-15',
    ...over,
  })
  assert.equal(made.ok, true)
  if (!made.ok) throw new Error('room')
  return made.value
}

test('stamp vectors stay byte-identical with the shared file', () => {
  const file = JSON.parse(readFileSync(new URL('../../vectors/stamp.json', import.meta.url), 'utf8')) as {
    props: string[]
    cases: { cycleId: string; localDayKey: string; stamp: string }[]
  }
  assert.deepEqual(file.props, [...PROPS])
  assert.equal(file.props.length, 40)
  for (const item of file.cases) {
    assert.equal(stampFor(item.cycleId, item.localDayKey), item.stamp)
  }
})

test('windows and the group floor match the 30-day ratios', () => {
  assert.equal(windowCount(14, 2), 7)
  assert.equal(windowCount(7, 3), 3)
  assert.equal(windowIndex('2026-12-15', '2026-12-15', 2), 0)
  assert.equal(windowIndex('2026-12-15', '2026-12-17', 2), 1)
  assert.equal(groupFloor(30, 3), 24)
  assert.equal(groupFloor(30, 4), 22)
  assert.equal(groupFloor(30, 5), 20)
  assert.equal(groupFloor(30, 6), 18)
  assert.equal(groupFloor(30, 7), 16)
  assert.equal(groupFloor(30, 8), 14)
})

test('local day keys follow the member timezone', () => {
  const utcEvening = Date.parse('2026-12-15T16:30:00Z')
  assert.equal(localDayKey(utcEvening, 'Asia/Shanghai'), '2026-12-16')
  assert.equal(localDayKey(utcEvening, 'UTC'), '2026-12-15')
})

test('createRoom gates Pro and crew size', () => {
  assert.equal(needsPro(30), false)
  assert.equal(needsPro(60), true)
  assert.equal(needsPro(45), true)
  const blocked = createRoom({
    ownerId: 'you', ownerName: 'You', mode: 'crew', size: 3, lengthDays: 60,
    cadenceDays: 1, difficulty: 'middle', pro: false, code: 'PRO', startDayKey: '2026-12-15',
  })
  assert.equal(blocked.ok, false)
  const custom = createRoom({
    ownerId: 'you', ownerName: 'You', mode: 'crew', size: 8, lengthDays: 45,
    cadenceDays: 3, difficulty: 'hard', pro: true, code: 'PRO', startDayKey: '2026-12-15',
  })
  assert.equal(custom.ok, true)
  assert.equal(createRoom({
    ownerId: 'you', ownerName: 'You', mode: 'crew', size: 2, lengthDays: 14,
    cadenceDays: 1, difficulty: 'middle', pro: false, code: 'X', startDayKey: '2026-12-15',
  }).ok, false)
  assert.equal(createRoom({
    ownerId: 'you', ownerName: 'You', mode: 'crew', size: 9, lengthDays: 14,
    cadenceDays: 1, difficulty: 'middle', pro: false, code: 'X', startDayKey: '2026-12-15',
  }).ok, false)
  const solo = createRoom({
    ownerId: 'you', ownerName: 'You', mode: 'solo', size: 1, lengthDays: 7,
    cadenceDays: 1, difficulty: 'easy', pro: false, code: 'SOLO', startDayKey: '2026-12-15',
  })
  assert.equal(solo.ok, true)
  if (solo.ok) assert.equal(solo.value.judge, 'klovy')
  assert.deepEqual(policy('easy'), { freezes: 3, sickDays: 4, redeemThrough: 2, debtCap: 2 })
  assert.deepEqual(policy('hard'), { freezes: 1, sickDays: 1, redeemThrough: 1, debtCap: 1 })
})

test('forming, goal setup, and leaving', () => {
  let next = room()
  assert.equal(leaveFormingRoom({ ...next, active: true, forming: false }, 'you').ok, false)
  const left = leaveFormingRoom(next, 'you')
  assert.equal(left.ok, true)
  const joined = joinRoom(next, 'maya', 'Maya')
  assert.equal(joined.ok, true)
  if (!joined.ok) return
  next = joined.value
  const vague = completeGoalSetup(next, 'you', 'eat healthier', 'visual', 'sticky note')
  assert.equal(vague.ok, false)
  assert.equal(clarifyGoal('Cook dinner at home tonight').ok, true)
  const readyYou = completeGoalSetup(next, 'you', 'Cook dinner at home tonight', 'visual', 'sticky note')
  assert.equal(readyYou.ok, true)
  if (!readyYou.ok) return
  assert.equal(readyYou.value.active, false)
  const readyMaya = completeGoalSetup(readyYou.value, 'maya', 'Cook dinner at home tonight', 'text', 'weave the word')
  assert.equal(readyMaya.ok, true)
  if (!readyMaya.ok) return
  const full = joinRoom(readyMaya.value, 'jo', 'Jo')
  assert.equal(full.ok, true)
  if (!full.ok) return
  const readyJo = completeGoalSetup(full.value, 'jo', 'Cook dinner at home tonight', 'visual', 'hold the item')
  assert.equal(readyJo.ok, true)
  if (readyJo.ok) assert.equal(readyJo.value.active, true)
})

test('the server overwrites the client stamp and Safe Search can block', () => {
  let next = activate(room({ mode: 'solo', size: 1, code: 'SOLO' }))
  const blocked = processSubmission(next, draft(next, { text: 'banana on the bench today' }), { adult: 'VERY_LIKELY', violence: 'UNLIKELY' })
  assert.equal(blocked.ok, false)
  const posted = processSubmission(next, draft(next, { clientStamp: 'fake', text: 'A banana on the bench.' }), safe)
  assert.equal(posted.ok, true)
  if (!posted.ok) return
  assert.notEqual(posted.value.submissions[0].stamp, 'fake')
  assert.equal(posted.value.submissions[0].stamp, stampFor(next.cycleId, '2026-12-15'))
  assert.equal(posted.value.submissions[0].verdict, judgeSolo('A banana on the bench.', posted.value.submissions[0].stamp, 'visual', 1))
  const video = processSubmission(next, draft(next, { videoSeconds: 16, text: 'A banana on the bench.' }), safe)
  assert.equal(video.ok, false)
  const huge = processSubmission(next, draft(next, { videoBytes: 21 * 1024 * 1024, text: 'A banana on the bench.' }), safe)
  assert.equal(huge.ok, false)
  const many = processSubmission(next, draft(next, { mediaCount: 6, text: 'A banana on the bench.' }), safe)
  assert.equal(many.ok, false)
})

test('majority, a locked vote, and a short ballot at window end', () => {
  let next = activate(withCrew(room()))
  const posted = processSubmission(next, draft(next, { authorId: 'you', text: 'Cooked dinner, banana on the bench.' }), safe)
  assert.equal(posted.ok, true)
  if (!posted.ok) return
  next = posted.value
  const own = castVote(next, 'post-1', 'you', 'yes')
  assert.equal(own.ok, false)
  const first = castVote(next, 'post-1', 'maya', 'yes')
  assert.equal(first.ok, true)
  if (!first.ok) return
  assert.equal(first.value.submissions[0].verdict, 'pending')
  const again = castVote(first.value, 'post-1', 'maya', 'no')
  assert.equal(again.ok, false)
  const closed = closeWindowVotes(first.value, 'post-1')
  assert.equal(closed.ok, true)
  if (closed.ok) assert.equal(closed.value.submissions[0].verdict, 'no')
  assert.equal(resolveVote({ yes: 2, no: 0, eligible: 2, everyoneVoted: true, windowEnded: false }), 'yes')
  assert.equal(resolveVote({ yes: 1, no: 1, eligible: 2, everyoneVoted: true, windowEnded: false }), 'no')
})

test('solo judge, one retry, and crew appeals', () => {
  const solo = activate(room({ mode: 'solo', size: 1, code: 'SOLO' }))
  const stamp = stampFor(solo.cycleId, '2026-12-15')
  const no = processSubmission(solo, draft(solo, { text: 'Did the dinner thing.' }), safe)
  assert.equal(no.ok, true)
  if (!no.ok) return
  assert.equal(no.value.submissions[0].verdict, 'no')
  const retry = resubmitEvidence(no.value, 'post-1', `Did dinner with a ${stamp}.`, '2026-12-15')
  assert.equal(retry.ok, true)
  if (!retry.ok) return
  assert.equal(retry.value.submissions[0].attempt, 2)
  assert.equal(retry.value.submissions[0].votes.length, 0)
  assert.equal(retry.value.submissions[0].verdict, 'yes')
  assert.throws(() => submitAppeal('crew'), /The room decides/)
  assert.equal(submitAppeal('solo').ok, false)
})

test('debt, freeze, sick day, paw, and idempotent default', () => {
  const rules = policy('middle')
  let person = blank('you', rules.freezes, rules.sickDays)
  person = missWindow(person, 0, 'middle')
  assert.deepEqual(person.openDebts, [0])
  assert.equal(person.paw, false)
  person = missWindow(person, 1, 'middle')
  assert.equal(person.defaults.includes(0), true)
  assert.deepEqual(person.openDebts, [1])
  assert.equal(person.paw, true)
  const before = person.freezesLeft
  const again = applyDefault(person, 0)
  assert.equal(again.freezesLeft, before)
  person = missWindow(person, 2, 'middle')
  assert.equal(person.defaults.includes(2), true)
  assert.equal(person.status, 'inactive')
  let hard = blank('you', 1, 1)
  hard = missWindow(hard, 0, 'hard')
  hard = missWindow(hard, 1, 'hard')
  assert.equal(hard.defaults.includes(1), true)
  let healed = recordPass(recordPass({ ...person, paw: true, passedStreak: 0 }))
  assert.equal(healed.paw, false)
  let crew = activate(withCrew(room()))
  crew = { ...crew, members: crew.members.map((m) => (m.uid === 'you' ? { ...m, openDebts: [0] } : m)) }
  const frozen = useFreeze(crew, 'you', 0, true)
  assert.equal(frozen.ok, true)
  if (frozen.ok) assert.deepEqual(frozen.value.members[0].openDebts, [])
  const sick = useSickDay(crew, 'maya', 0, 'Down with a fever.')
  assert.equal(sick.ok, true)
})

test('timer uses server time and only hard mode', () => {
  let next = activate(room())
  assert.equal(startTimer(next, 1_000, 'Instagram', 30).ok, false)
  next = activate(room({ difficulty: 'hard', code: 'HARD' }))
  const started = startTimer(next, 1_000, 'Instagram', 30)
  assert.equal(started.ok, true)
  if (!started.ok) return
  assert.equal(timerStatus(started.value.timer, 1_000 + 10 * 60000).state, 'running')
  assert.equal(timerStatus(started.value.timer, 1_000 + 31 * 60000).state, 'shut')
})

test('fragmentation, completion, teardown, and run it back', () => {
  let next = activate(withCrew(room({ lengthDays: 30, cadenceDays: 1 })))
  next = {
    ...next,
    members: next.members.map((m) => (m.uid === 'jo' ? { ...m, missedStreak: 3 } : m)),
  }
  next = fragmentationCheck(next)
  assert.equal(next.members.find((m) => m.uid === 'jo')?.status, 'inactive')
  assert.equal(activeFloor(next), groupFloor(30, 3))
  const done = completeIfDue(next, 10, 5)
  assert.equal(done.completed, true)
  const removed = deleteAccount([done], 'maya')
  assert.equal(removed.rooms[0].members.some((m) => m.uid === 'maya'), false)
  assert.equal(removed.paths.includes('users/maya'), true)
  const again = deleteAccount(removed.rooms, 'maya')
  assert.equal(again.rooms.length, removed.rooms.length)
  const back = runItBack(done, '2027-01-15')
  assert.equal(back.ok, true)
  if (back.ok) {
    assert.equal(back.value.forming, true)
    assert.equal(back.value.active, false)
  }
  const swept = closeWindow(activate(withCrew(room())), 0)
  assert.equal(swept.currentWindow, 1)
  assert.equal(swept.members.find((m) => m.uid === 'you')?.openDebts.includes(0), true)
})

function blank(uid: string, freezes: number, sick: number): Member {
  return {
    uid, name: uid, goal: '', evidence: null, proofStyle: '', ready: true,
    freezesLeft: freezes, sickLeft: sick, paw: false, passedStreak: 0, missedStreak: 0,
    passedWindows: 0, openDebts: [], defaults: [], covered: [], status: 'active',
  }
}

function withCrew(base: Room): Room {
  let next = base
  for (const [uid, name] of [['maya', 'Maya'], ['jo', 'Jo']] as const) {
    const joined = joinRoom(next, uid, name)
    if (joined.ok) next = joined.value
  }
  return next
}

function activate(base: Room): Room {
  let next = base
  for (const member of [...next.members]) {
    const ready = completeGoalSetup(next, member.uid, 'Cook dinner at home tonight', 'visual', 'sticky note')
    if (ready.ok) next = ready.value
  }
  return { ...next, active: true, forming: false, members: next.members.map((m) => ({ ...m, status: 'active' as const, ready: true })) }
}

function draft(base: Room, over: Record<string, unknown>) {
  return {
    id: 'post-1',
    authorId: 'you',
    window: 0,
    localDayKey: '2026-12-15',
    text: 'A banana on the bench.',
    mediaCount: 1,
    videoSeconds: 0,
    videoBytes: 0,
    evidence: 'visual' as const,
    clientStamp: 'client',
    ...over,
  }
}
