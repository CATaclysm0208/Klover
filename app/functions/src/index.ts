import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { onDocumentCreated } from 'firebase-functions/v2/firestore'
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { setGlobalOptions } from 'firebase-functions/v2'
import {
  castVote,
  clarifyGoal,
  closeWindow,
  completeGoalSetup,
  completeIfDue,
  createRoom,
  deleteAccount,
  fragmentationCheck,
  leaveFormingRoom,
  processSubmission,
  resubmitEvidence,
  startTimer,
  clearTimer,
  submitAppeal,
  useFreeze,
  useSickDay,
  type Room,
} from './engine.js'

setGlobalOptions({ region: 'asia-east2' })
initializeApp()
const db = getFirestore()

function fail(error: string): never {
  throw new HttpsError('failed-precondition', error)
}

async function loadRoom(id: string): Promise<Room> {
  const snap = await db.collection('rooms').doc(id).get()
  if (!snap.exists) fail('missing room')
  return snap.data() as Room
}

async function saveRoom(room: Room) {
  await db.collection('rooms').doc(room.id).set(room)
}

export const createRoomFn = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const made = createRoom({ ...request.data, ownerId: request.auth.uid })
  if (!made.ok) fail(made.error)
  await saveRoom(made.value)
  return made.value
})

export const clarifyGoalFn = onCall((request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  return clarifyGoal(String(request.data.text ?? ''))
})

export const completeGoalSetupFn = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const room = await loadRoom(request.data.roomId)
  const next = completeGoalSetup(room, request.auth.uid, request.data.goal, request.data.evidence, request.data.proofStyle)
  if (!next.ok) fail(next.error)
  await saveRoom(next.value)
  return next.value
})

export const processSubmissionFn = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const room = await loadRoom(request.data.roomId)
  const next = processSubmission(room, { ...request.data.draft, authorId: request.auth.uid }, request.data.safe)
  if (!next.ok) fail(next.error)
  await saveRoom(next.value)
  return next.value
})

export const processSubmissionOnCreate = onDocumentCreated('rooms/{roomId}/submissions/{id}', async (event) => {
  const room = await loadRoom(event.params.roomId)
  const draft = event.data?.data() as Record<string, unknown> | undefined
  if (!draft) return
  const next = processSubmission(
    room,
    {
      id: event.params.id,
      authorId: String(draft.authorId ?? ''),
      window: Number(draft.window ?? 0),
      localDayKey: String(draft.localDayKey ?? ''),
      text: String(draft.text ?? ''),
      mediaCount: Number(draft.mediaCount ?? 0),
      videoSeconds: Number(draft.videoSeconds ?? 0),
      videoBytes: Number(draft.videoBytes ?? 0),
      evidence: draft.evidence === 'text' ? 'text' : 'visual',
      clientStamp: String(draft.clientStamp ?? ''),
    },
    {
      adult: String((draft.safe as { adult?: string } | undefined)?.adult ?? 'UNKNOWN'),
      violence: String((draft.safe as { violence?: string } | undefined)?.violence ?? 'UNKNOWN'),
    },
  )
  if (next.ok) await saveRoom(next.value)
})

export const onRoomVote = onDocumentCreated('rooms/{roomId}/submissions/{id}/votes/{uid}', async (event) => {
  const room = await loadRoom(event.params.roomId)
  const choice = event.data?.data()?.choice
  const next = castVote(room, event.params.id, event.params.uid, choice)
  if (next.ok) await saveRoom(next.value)
})

export const resubmitEvidenceFn = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const room = await loadRoom(request.data.roomId)
  const next = resubmitEvidence(room, request.data.submissionId, request.data.text, request.data.localDayKey)
  if (!next.ok) fail(next.error)
  await saveRoom(next.value)
  return next.value
})

export const submitAppealFn = onCall((request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  try {
    return submitAppeal(request.data.mode)
  } catch (error) {
    fail(error instanceof Error ? error.message : 'The room decides.')
  }
})

export const useFreezeFn = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const room = await loadRoom(request.data.roomId)
  const next = useFreeze(room, request.auth.uid, request.data.window, Boolean(request.data.retro))
  if (!next.ok) fail(next.error)
  await saveRoom(next.value)
  return next.value
})

export const useSickDayFn = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const room = await loadRoom(request.data.roomId)
  const next = useSickDay(room, request.auth.uid, request.data.window, request.data.note)
  if (!next.ok) fail(next.error)
  await saveRoom(next.value)
  return next.value
})

export const leaveFormingRoomFn = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const room = await loadRoom(request.data.roomId)
  const next = leaveFormingRoom(room, request.auth.uid)
  if (!next.ok) fail(next.error)
  await saveRoom(next.value)
  return next.value
})

export const startTimerFn = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const room = await loadRoom(request.data.roomId)
  const next = startTimer(room, Date.now(), request.data.label, request.data.budgetMinutes)
  if (!next.ok) fail(next.error)
  await saveRoom(next.value)
  return next.value
})

export const clearTimerFn = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const room = await loadRoom(request.data.roomId)
  const next = clearTimer(room)
  await saveRoom(next)
  return next
})

export const scheduledFragmentationCheck = onSchedule('every day 00:05', async () => {
  const snap = await db.collection('rooms').where('active', '==', true).get()
  for (const doc of snap.docs) {
    const room = fragmentationCheck(closeWindow(doc.data() as Room, (doc.data() as Room).currentWindow))
    await saveRoom(room)
  }
})

export const scheduledRoomCompletion = onSchedule('every day 00:10', async () => {
  const snap = await db.collection('rooms').where('active', '==', true).get()
  for (const doc of snap.docs) {
    const room = doc.data() as Room
    const end = Date.parse(room.startDayKey) + room.lengthDays * 86400000
    await saveRoom(completeIfDue(room, Date.now(), end))
  }
})

export const deleteAccountFn = onCall(async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.')
  const snap = await db.collection('rooms').get()
  const rooms = snap.docs.map((doc) => doc.data() as Room)
  const result = deleteAccount(rooms, request.auth.uid)
  for (const path of result.paths) {
    const [kind, id] = path.split('/')
    if (kind === 'users') await db.collection('users').doc(id).delete()
    if (kind === 'rooms' && path.split('/').length === 2) await db.collection('rooms').doc(id).delete()
  }
  for (const room of result.rooms) await saveRoom(room)
  return { paths: result.paths }
})
