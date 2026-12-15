import { BLUE_SCALE, STRINGS, boxStartFret, relative } from '../music/theory.js'

export default function Fretboard({ lessonKey, pc, active }) {
  const start = boxStartFret(lessonKey)
  const frets = [0, 1, 2, 3].map((k) => start + k)
  return (
    <div className="fretboard">
      {STRINGS.map((open) => (
        <div key={open} className="fret-row">
          {frets.map((fret) => {
            const midi = open + fret
            const degree = relative(midi, pc)
            const lit = active && active.midi === midi
            const kind = lit ? 'is-lit' : degree === 0 ? 'is-root' : degree === 6 ? 'is-blue' : BLUE_SCALE.includes(degree) ? 'is-scale' : ''
            return (
              <div key={fret} className="fret-cell">
                {kind && <div className={`fret-dot ${kind}`} style={lit ? { background: active.color, boxShadow: `0 0 20px ${active.color}` } : undefined} />}
              </div>
            )
          })}
        </div>
      ))}
      <div className="fret-row fret-numbers">
        {frets.map((fret) => <span key={fret}>{fret}</span>)}
      </div>
    </div>
  )
}
