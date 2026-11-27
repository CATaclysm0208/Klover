import { useState } from 'react'
import { Bone, ScreenError, StudyRow, usePhase, useStagger } from '../components/ui.jsx'
import { deleteNote, saveNote, useKlover } from '../store.js'

export default function Notes() {
  const phase = usePhase('notes')
  const stagger = useStagger('notes')
  const { state } = useKlover()
  const [text, setText] = useState('')

  if (phase === 'loading') {
    return (
      <div className="list" data-screen="notes">
        <Bone h={72} />
        <Bone h={72} />
        <Bone h={72} />
      </div>
    )
  }
  return (
    <div className="stack-gap" data-screen="notes">
      <ScreenError id="notes">That note didn't save. It's still in the box.</ScreenError>
      <h1>Notes</h1>
      <textarea
        className="area"
        value={text}
        aria-label="Paste notes"
        placeholder="Paste the bit you don't want to reread twice."
        onChange={e => setText(e.target.value)}
      />
      <button
        className="btn primary"
        type="button"
        onClick={() => {
          const ok = saveNote(text)
          if (ok) setText('')
        }}
      >
        Save
      </button>
      {state.notes.length === 0 && <p>Paste the bit you don't want to reread twice.</p>}
      <div className={stagger ? 'list stagger' : 'list'}>
        {state.notes.map(note => (
          <StudyRow key={note.id} id={note.id} action="Delete" fullSwipe title={note.concepts[0]?.title || 'Note'} onCommit={() => deleteNote(note.id)}>
            <div className="row-body">
              <strong>{note.concepts[0]?.title || 'Note'}</strong>
              <span className="soft">{note.concepts.length} concept{note.concepts.length === 1 ? '' : 's'}</span>
            </div>
          </StudyRow>
        ))}
      </div>
    </div>
  )
}
