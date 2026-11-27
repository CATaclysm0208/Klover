import { Route, Routes } from 'react-router-dom'
import Shell from './screens/Shell.jsx'
import Home from './screens/Home.jsx'
import Notes from './screens/Notes.jsx'
import Bot from './screens/Bot.jsx'
import Gaps from './screens/Gaps.jsx'
import ConceptStack from './screens/ConceptStack.jsx'
import Cards from './screens/Cards.jsx'
import Quiz from './screens/Quiz.jsx'
import Match from './screens/Match.jsx'
import Plan from './screens/Plan.jsx'
import Progress from './screens/Progress.jsx'
import House from './screens/House.jsx'
import Difficulty from './screens/Difficulty.jsx'
import Time from './screens/Time.jsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/" element={<Home />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/bot" element={<Bot />} />
        <Route path="/gaps" element={<Gaps />} />
        <Route path="/stack" element={<ConceptStack />} />
        <Route path="/cards" element={<Cards />} />
        <Route path="/quiz" element={<Quiz />} />
        <Route path="/match" element={<Match />} />
        <Route path="/plan" element={<Plan />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/house" element={<House />} />
        <Route path="/difficulty" element={<Difficulty />} />
        <Route path="/time" element={<Time />} />
      </Route>
    </Routes>
  )
}
