import { useJams } from '../state/useJams.js'
import JamList from '../components/JamList'

export default function Jams() {
  const { jams, remove } = useJams()
  return (
    <section className="jams">
      <h1>Jams</h1>
      <p className="muted">Every recorded jam lands here. Turn on Record before you play.</p>
      <JamList jams={jams} onDelete={remove} showLesson empty="No jams yet." />
    </section>
  )
}
