import { useState } from 'react'
import { Bone, ScreenError, StudyRow, usePhase, useStagger } from '../components/ui.jsx'
import { quizChoices } from '../logic.js'
import { answerQuiz, hideQuiz, useKlover } from '../store.js'

export default function Quiz() {
  const phase = usePhase('quiz')
  const stagger = useStagger('quiz')
  const { state, ui } = useKlover()
  const [result, setResult] = useState(null)
  const [answered, setAnswered] = useState([])
  const questions = quizChoices(state).filter(q => !ui.quizHidden.includes(q.id) && !answered.includes(q.id))

  if (phase === 'loading') {
    return (
      <div className="list" data-screen="quiz">
        <Bone h={72} />
        <Bone h={72} />
        <Bone h={72} />
      </div>
    )
  }
  if (questions.length === 0) {
    return (
      <div data-screen="quiz">
        <ScreenError id="quiz">The quiz didn't load.</ScreenError>
        <p>Paste a note and this quiz writes itself.</p>
      </div>
    )
  }
  const current = questions[0]
  return (
    <div className="stack-gap" data-screen="quiz">
      <ScreenError id="quiz">The quiz didn't load.</ScreenError>
      <h1>Quiz</h1>
      <p>{current.prompt}</p>
      <div className="stack-gap">
        {current.choices.map((choice, index) => (
          <button
            key={choice}
            className="choice"
            type="button"
            onClick={() => {
              const correct = index === current.answer
              answerQuiz(current.conceptId, correct, current.keywords)
              setResult(
                correct
                  ? `Those words matched: ${current.keywords.slice(0, 4).join(', ') || current.choices[0]}.`
                  : `You mixed that up. ${choice} is not the point for this one. The note says: ${current.choices[current.answer]}`
              )
              setAnswered(ids => [...ids, current.id])
            }}
          >
            {choice}
          </button>
        ))}
      </div>
      {result && <p>{result}</p>}
      <div className={stagger ? 'list stagger' : 'list'}>
        {questions.map(q => (
          <StudyRow key={q.id} id={q.id} action="Remove" fullSwipe title={q.prompt} onCommit={() => hideQuiz(q.id)}>
            <div className="row-body">
              <strong>{q.prompt}</strong>
              <span className="soft">This quiz only</span>
            </div>
          </StudyRow>
        ))}
      </div>
    </div>
  )
}
