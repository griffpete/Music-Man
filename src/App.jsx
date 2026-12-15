import { Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import Library from './screens/Library'
import Player from './screens/Player'
import Score from './screens/Score'
import Studio from './screens/Studio'
import Account from './screens/Account'

export default function App() {
  return (
    <div className="app">
      <Header />
      <Routes>
        <Route path="/" element={<Library />} />
        <Route path="/play/:id" element={<Player />} />
        <Route path="/score" element={<Score />} />
        <Route path="/studio" element={<Studio />} />
        <Route path="/studio/:id" element={<Studio />} />
        <Route path="/account" element={<Account />} />
        <Route path="*" element={<Library />} />
      </Routes>
    </div>
  )
}
