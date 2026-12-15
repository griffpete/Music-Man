const LABELS = ['e', 'B', 'G', 'D', 'A', 'E']
const rowTop = (string) => `${12 + string * 15.2}%`

export default function TabLane({ notes, lines, yours, head }) {
  return (
    <div className="tab">
      <div className="tab-labels">
        {LABELS.map((label, i) => <span key={i} style={{ top: rowTop(i) }}>{label}</span>)}
      </div>
      <div className="tab-body">
        {LABELS.map((label, i) => <div key={i} className="tab-string" style={{ top: rowTop(i) }} />)}
        {yours.map((y) => (
          <div key={y.bar} className="tab-yours" style={{ left: `${y.left}%`, width: `${y.width}%` }}>
            {y.width > 14 && <span>Your turn</span>}
          </div>
        ))}
        {lines.map((x, i) => <div key={i} className="tab-bar" style={{ left: `${x}%` }} />)}
        {notes.map((n) => (
          <span key={n.id} className={`tab-note is-${n.state}`} style={{ left: `${n.x}%`, top: rowTop(n.string), '--n': n.color }}>
            {n.fret}
          </span>
        ))}
        <div className="tab-head" style={{ left: `${head}%` }} />
      </div>
    </div>
  )
}
