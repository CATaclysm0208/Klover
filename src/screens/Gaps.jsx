import { useNavigate } from 'react-router-dom'
import { Bone, ScreenError, StudyRow, usePhase, useStagger } from '../components/ui.jsx'
import { formatClock, formatWeekday, openGaps } from '../logic.js'
import { archiveGap, drillGap, useKlover } from '../store.js'

export default function Gaps() {
  const phase = usePhase('gaps')
  const stagger = useStagger('gaps')
  const { state } = useKlover()
  const navigate = useNavigate()
  const open = openGaps(state)
  const mastered = state.gaps.filter(g => g.status === 'mastered')

  if (phase === 'loading') {
    return (
      <div className="list" data-screen="gaps">
        <Bone h={72} />
        <Bone h={72} />
        <Bone h={72} />
      </div>
    )
  }
  if (open.length === 0 && mastered.length === 0) {
    return (
      <div data-screen="gaps">
        <ScreenError id="gaps">Gaps didn't load.</ScreenError>
        <h1>Gaps</h1>
        <p>No gaps yet. Teach something back and the holes land here.</p>
      </div>
    )
  }
  return (
    <div className="stack-gap" data-screen="gaps">
      <ScreenError id="gaps">Gaps didn't load.</ScreenError>
      <h1>Gaps</h1>
      <div className={stagger ? 'list stagger' : 'list'}>
        {open.map(gap => (
          <StudyRow
            key={gap.id}
            id={gap.id}
            action="Drill"
            fullSwipe={false}
            title={gap.conceptTitle}
            onCommit={() => {
              drillGap(gap.id)
              navigate(`/bot?concept=${gap.conceptId}`)
            }}
          >
            <div className="row-body">
              <strong>
                <span className="gap-mark" aria-hidden="true" /> {gap.conceptTitle}
              </strong>
              <span>
                {gap.missing || 'Still open.'}
                {state.plan.difficulty === 'easy' ? ` Due ${formatWeekday(gap.dueAt)} ${formatClock(gap.dueAt)}. Redeems left: ${gap.redeemsLeft}.` : ''}
              </span>
            </div>
          </StudyRow>
        ))}
        {mastered.map(gap => (
          <StudyRow key={gap.id} id={gap.id} action="Archive" fullSwipe title={gap.conceptTitle} onCommit={() => archiveGap(gap.id)}>
            <div className="row-body">
              <strong>{gap.conceptTitle}</strong>
              <span className="soft">Mastered</span>
            </div>
          </StudyRow>
        ))}
      </div>
    </div>
  )
}
