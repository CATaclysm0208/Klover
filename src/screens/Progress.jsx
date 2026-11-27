import { Link } from 'react-router-dom'
import { Bone, ScreenError, usePhase } from '../components/ui.jsx'
import { blocksGrantedToday, masteredCount, now, openGaps, redeemsSpentToday, roomList } from '../logic.js'
import { useKlover } from '../store.js'

export default function Progress() {
  const phase = usePhase('progress')
  const { state } = useKlover()
  if (phase === 'loading') {
    return (
      <div className="stack-gap" data-screen="progress">
        <Bone h={18} />
        <Bone h={18} />
        <Bone h={18} />
        <Bone h={18} />
      </div>
    )
  }
  const open = openGaps(state).length
  const mastered = masteredCount(state)
  const minutes = Math.round(state.countedMs / 60000)
  const empty = state.streak === 0 && mastered === 0 && state.countedMs === 0 && state.proofs.length === 0
  const rows = [
    ['Streak', state.streak],
    ['Difficulty', state.plan.difficulty],
    ['Open gaps', open],
    ['Mastered gaps', mastered],
    ['Minutes from reteach', minutes],
    ['Redeems spent today', redeemsSpentToday(state, now())],
    ['Hard blocks granted today', blocksGrantedToday(state, now())],
    ['Want', state.plan.want || '—']
  ]
  return (
    <div className="stack-gap" data-screen="progress">
      <ScreenError id="progress">Progress didn't load.</ScreenError>
      <h1>Progress</h1>
      {empty && <p>Nothing counted yet.</p>}
      {rows.map(([name, value]) => (
        <p key={name}>{name}: {value}</p>
      ))}
      {roomList(state).map(room => (
        <p key={room.id} className={room.open ? '' : 'locked-room'}>
          {room.name}: {room.open ? 'Open' : `Locked. ${room.reason}`}
        </p>
      ))}
      {state.plan.difficulty === 'hard' && <Link to="/time">Open the clock</Link>}
    </div>
  )
}
