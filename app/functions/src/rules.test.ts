import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing'
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore'
import { test } from 'node:test'

const projectId = 'klover-rules'

test('clients can propose a draft and a vote, and cannot write verdicts', async () => {
  const testEnv = await initializeTestEnvironment({
    projectId,
    firestore: { rules: readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8') },
  })
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'rooms/room-1'), { memberIds: ['you', 'maya'] })
    await setDoc(doc(context.firestore(), 'rooms/room-1/submissions/post-1'), {
      authorId: 'you', attempt: 1, text: 'A banana on the bench.', stamp: 'banana', verdict: 'pending', mediaCount: 1,
    })
  })

  const you = testEnv.authenticatedContext('you').firestore()
  const maya = testEnv.authenticatedContext('maya').firestore()
  const stranger = testEnv.unauthenticatedContext().firestore()

  await assertFails(getDoc(doc(stranger, 'rooms/room-1')))
  await assertSucceeds(getDoc(doc(you, 'rooms/room-1')))
  await assertFails(updateDoc(doc(you, 'rooms/room-1'), { memberIds: ['you'] }))
  await assertSucceeds(setDoc(doc(you, 'rooms/room-1/submissions/post-2'), {
    authorId: 'you', attempt: 1, text: 'A banana on the bench.', stamp: 'client', verdict: 'pending', mediaCount: 1,
  }))
  await assertFails(setDoc(doc(you, 'rooms/room-1/submissions/post-3'), {
    authorId: 'you', attempt: 1, text: 'A banana on the bench.', stamp: 'client', verdict: 'yes', mediaCount: 1,
  }))
  await assertFails(updateDoc(doc(you, 'rooms/room-1/submissions/post-1'), { verdict: 'yes' }))
  await assertFails(setDoc(doc(you, 'rooms/room-1/submissions/post-1/votes/you'), { choice: 'yes' }))
  await assertSucceeds(setDoc(doc(maya, 'rooms/room-1/submissions/post-1/votes/maya'), { choice: 'no' }))
  await assertFails(updateDoc(doc(maya, 'rooms/room-1/submissions/post-1/votes/maya'), { choice: 'yes' }))
  await testEnv.cleanup()
})
