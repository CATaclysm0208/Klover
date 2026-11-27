import { Link } from 'react-router-dom'
import TiltedCard from '../components/TiltedCard/TiltedCard.jsx'
import { Bone, ScreenError, usePhase, useReduced } from '../components/ui.jsx'
import { openGaps, roomList } from '../logic.js'
import { useKlover } from '../store.js'

export default function House() {
  const phase = usePhase('house')
  const reduced = useReduced()
  const { state } = useKlover()
  const rooms = roomList(state)
  const oldest = openGaps(state)[0]

  if (phase === 'loading') {
    return (
      <div data-screen="house">
        <Bone h={300} />
      </div>
    )
  }
  return (
    <div className="stack-gap" data-screen="house">
      <ScreenError id="house">The house didn't load. Your streak is safe.</ScreenError>
      <h1 className="house-title">House</h1>
      <TiltedCard
        rotateAmplitude={reduced ? 0 : 8}
        scaleOnHover={1.02}
        flipOnClick={false}
        showTooltip={false}
        intro={false}
        gyroscope={false}
        glare={0.15}
        smoothness={0.85}
        containerHeight="280px"
        containerWidth="100%"
      >
        <HouseArt rooms={state.roomsUnlocked} />
      </TiltedCard>
      <div className="stack-gap">
        {rooms.map(room => (
          <p key={room.id}>
            <span className="room-label">{room.name}</span>
            {room.open ? (
              room.id === 'desk' ? <Link to="/notes"> Open. Paste is here.</Link> : room.id === 'lamp' ? <Link to={oldest ? `/bot?concept=${oldest.conceptId}` : '/gaps'}> Open. Oldest gap.</Link> : ' Open.'
            ) : (
              <span className="locked-room"> Locked. {room.reason}</span>
            )}
          </p>
        ))}
      </div>
    </div>
  )
}

function HouseArt({ rooms }) {
  const on = id => (rooms[id] ? '#1C1915' : '#5E584E')
  return (
    <svg className="house-art" viewBox="0 0 320 220" role="img" aria-label="Rooms in the house">
      <rect x="16" y="16" width="288" height="188" rx="18" fill="#FFFBF5" stroke="#1C1915" strokeWidth="2" />
      <rect x="36" y="120" width="70" height="36" rx="6" fill={rooms.desk ? '#D6FF4A' : 'none'} stroke={on('desk')} strokeWidth="2" />
      <path d="M150 150 V96" stroke={on('lamp')} strokeWidth="2" />
      <path d="M138 96 H162 L156 84 H144 Z" fill={rooms.lamp ? '#D6FF4A' : 'none'} stroke={on('lamp')} strokeWidth="2" />
      <rect x="184" y="48" width="90" height="64" rx="4" fill="none" stroke={on('window')} strokeWidth="2" />
      <path d="M229 48 V112 M184 80 H274" stroke={on('window')} strokeWidth="2" />
      <rect x="36" y="40" width="80" height="14" fill="none" stroke={on('shelf')} strokeWidth="2" />
      <rect x="36" y="62" width="80" height="14" fill="none" stroke={on('shelf')} strokeWidth="2" />
      <path d="M250 150 C250 132 276 132 276 150" fill={rooms.plant ? '#D6FF4A' : 'none'} stroke={on('plant')} strokeWidth="2" />
      <rect x="258" y="150" width="10" height="16" fill="none" stroke={on('plant')} strokeWidth="2" />
    </svg>
  )
}
