import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import PillNav from '../components/PillNav/PillNav.jsx'
import { AppLink } from '../components/ui.jsx'
import { sync, undo, useKlover } from '../store.js'

const ITEMS = [
  { label: 'Home', href: '/' },
  { label: 'Notes', href: '/notes' },
  { label: 'Study', href: '/bot' },
  { label: 'Gaps', href: '/gaps' },
  { label: 'House', href: '/house' }
]

export default function Shell() {
  const { pathname } = useLocation()
  const { ui } = useKlover()
  useEffect(() => {
    const t = setInterval(() => sync(), 1000)
    return () => clearInterval(t)
  }, [])
  return (
    <div className="app">
      <div className="stage" key={pathname}>
        <Outlet />
      </div>
      <div className="dock">
        {ui.undo && (
          <div className="undo" role="status">
            <span>{ui.undo.label}</span>
            <button className="btn" type="button" onClick={undo}>
              Undo
            </button>
          </div>
        )}
        <PillNav
          items={ITEMS}
          activeHref={pathname}
          linkComponent={AppLink}
          bounce={0}
          stretch={0}
          intro={false}
          collapse="never"
          theme="light"
          surface="solid"
          layout="joined"
          size="md"
          highlightColor="#D6FF4A"
          barColor="#FFFBF5"
          textColor="#1C1915"
          ariaLabel="Main"
        />
      </div>
    </div>
  )
}
