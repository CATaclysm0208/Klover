import { useMemo } from 'react'
import Stack from '../components/Stack/Stack.jsx'
import { Bone, ScreenError, usePhase } from '../components/ui.jsx'
import { formatWeekday, openGaps } from '../logic.js'
import { setCurrentConcept, useKlover } from '../store.js'

export default function ConceptStack() {
  const phase = usePhase('stack')
  const { state } = useKlover()
  const concepts = state.notes.flatMap(note => note.concepts)
  const cards = useMemo(
    () =>
      concepts.map(concept => {
        const gaps = openGaps(state).filter(g => g.conceptId === concept.id)
        return (
          <article key={concept.id} className="stack-card-copy">
            <h2>{concept.title}</h2>
            <p>{concept.plain}</p>
            <p>{gaps.length} open</p>
            {state.plan.difficulty === 'easy' && gaps[0] && <p>Due {formatWeekday(gaps[0].dueAt)}</p>}
          </article>
        )
      }),
    [concepts, state]
  )

  if (phase === 'loading') {
    return (
      <div data-screen="stack">
        <Bone h={280} />
      </div>
    )
  }
  if (concepts.length === 0) {
    return (
      <div data-screen="stack">
        <ScreenError id="stack">The stack didn't load.</ScreenError>
        <p>Paste a note to make the stack.</p>
      </div>
    )
  }
  return (
    <div className="stack-gap" data-screen="stack">
      <ScreenError id="stack">The stack didn't load.</ScreenError>
      <h1>Concept stack</h1>
      <div className="stack-wrap">
        <Stack
          cards={cards}
          layout="fan"
          visible={4}
          sendToBackOnClick
          autoplay={false}
          onChange={index => {
            const concept = concepts[index]
            if (concept) setCurrentConcept(concept.id)
          }}
        />
      </div>
      <p>Drag or press down to send it back.</p>
    </div>
  )
}
