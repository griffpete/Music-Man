import { KEY_PC, SCALES, STRINGS, boxStartFret, relative } from '../music/theory.js'

const MARKERS = [3, 5, 7, 9, 12, 15, 17]

export default function Fretboard({ lessonKey, scale, chord, active, span = 12 }) {
  const pc = KEY_PC[lessonKey]
  const first = Math.max(0, boxStartFret(lessonKey) - 2)
  const frets = Array.from({ length: span }, (_, k) => first + k)
  const steps = SCALES[scale].steps
  return (
    <div className="fretboard">
      {STRINGS.map((open) => (
        <div key={open} className="fret-row">
          {frets.map((fret) => {
            const midi = open + fret
            const degree = relative(midi, pc)
            const lit = active && active.midi === midi
            const inScale = steps.includes(degree)
            const tone = chord && chord.tones.includes(((midi % 12) + 12) % 12)
            let kind = ''
            if (lit) kind = 'is-lit'
            else if (degree === 0) kind = 'is-root'
            else if (tone) kind = 'is-tone'
            else if (inScale) kind = degree === 6 ? 'is-blue' : 'is-scale'
            return (
              <div key={fret} className={`fret-cell${fret === 0 ? ' is-nut' : ''}`}>
                {kind && (
                  <div className={`fret-dot ${kind}`} style={lit ? { background: active.color, boxShadow: `0 0 20px ${active.color}` } : undefined} />
                )}
              </div>
            )
          })}
        </div>
      ))}
      <div className="fret-row fret-numbers">
        {frets.map((fret) => (
          <span key={fret} className={MARKERS.includes(fret) ? 'is-marker' : ''}>{fret}</span>
        ))}
      </div>
    </div>
  )
}
