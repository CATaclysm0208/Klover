import { useMemo, useState } from 'react'
import Stack from '../components/Stack/Stack.jsx'
import { Bone, ScreenError, StudyRow, usePhase } from '../components/ui.jsx'
import { hideCard, markCard, useKlover } from '../store.js'

export default function Cards() {
  const phase = usePhase('cards')
  const { state, ui } = useKlover()
  const [revealed, setRevealed] = useState({})
  const [note, setNote] = useState('')
  const [topIndex, setTopIndex] = useState(0)
  const concepts = state.notes.flatMap(n => n.concepts).filter(c => !ui.quizHidden.includes(`card:${c.id}`))
  const top = concepts[topIndex] || concepts[0]
  const cards = useMemo(
    () =>
      concepts.map(concept => (
        <article key={concept.id} className="stack-card-copy">
          <h2>{concept.title}</h2>
          {revealed[concept.id] ? <p>{concept.points.map(p => p.text).join(' ')}</p> : <p className="soft">Answer is hidden.</p>}
        </article>
      )),
    [concepts, revealed]
  )

  if (phase === 'loading') {
    return (
      <div data-screen="cards">
        <Bone h={280} />
      </div>
    )
  }
  if (concepts.length === 0) {
    return (
      <div data-screen="cards">
        <ScreenError id="cards">The cards didn't load.</ScreenError>
        <p>Paste a note to make the stack.</p>
      </div>
    )
  }

  function advance() {
    document.querySelector('.stack')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
  }

  return (
    <div className="stack-gap" data-screen="cards">
      <ScreenError id="cards">The cards didn't load.</ScreenError>
      <h1>Flashcards</h1>
      <div className="stack-wrap">
        <Stack cards={cards} layout="deck" visible={4} sendToBackOnClick={false} autoplay={false} onChange={index => setTopIndex(index)} />
      </div>
      <div className="row-actions">
        <button className="btn" type="button" onClick={() => top && setRevealed(r => ({ ...r, [top.id]: !r[top.id] }))}>
          Show answer
        </button>
        <button
          className="btn"
          type="button"
          onClick={() => {
            if (!top) return
            const result = markCard(top.id, true, Boolean(revealed[top.id]))
            if (result.needReveal) {
              setNote('Show the answer first.')
              return
            }
            setNote(result.mastered ? 'That gap is mastered.' : 'Nothing open on this card.')
            advance()
          }}
        >
          I had it
        </button>
        <button
          className="btn"
          type="button"
          onClick={() => {
            if (!top) return
            markCard(top.id, false, false)
            setNote('Not yet. It is back in the gaps.')
            advance()
          }}
        >
          Not yet
        </button>
      </div>
      {note && <p>{note}</p>}
      <div className="list">
        {concepts.map(concept => (
          <StudyRow key={concept.id} id={`card-${concept.id}`} action="Not yet" fullSwipe={false} title={concept.title} onCommit={() => { markCard(concept.id, false, false); hideCard(concept.id) }}>
            <div className="row-body">
              <strong>{concept.title}</strong>
              <span className="soft">In this deck</span>
            </div>
          </StudyRow>
        ))}
      </div>
    </div>
  )
}
