import { Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import Library from './screens/Library'
import Lesson from './screens/Lesson'
import Player from './screens/Player'
import Score from './screens/Score'
import Progress from './screens/Progress'
import Studio from './screens/Studio'

export default function App() {
  return (
    <div className="app">
      <Header />
      <Routes>
        <Route path="/" element={<Library />} />
        <Route path="/lesson/:id" element={<Lesson />} />
        <Route path="/play/:id" element={<Player />} />
        <Route path="/score" element={<Score />} />
        <Route path="/progress" element={<Progress />} />
        <Route path="/studio" element={<Studio />} />
        <Route path="/studio/:id" element={<Studio />} />
        <Route path="*" element={<Library />} />
      </Routes>
    </div>
  )
}
