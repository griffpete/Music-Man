export default function NoteLane({ notes, guides, head, bars }) {
  return (
    <div className="lane">
      {guides.map((g, i) => (
        <div key={`g${i}`} className="lane-guide" style={{ top: `${g.y}%` }}>
          <span>{g.label}</span>
        </div>
      ))}
      {Array.from({ length: bars - 1 }, (_, i) => (
        <div key={`v${i}`} className={`lane-bar${(i + 1) % 4 === 0 ? ' is-strong' : ''}`} style={{ left: `${((i + 1) / bars) * 100}%` }} />
      ))}
      {notes.map((n, i) => (
        <div
          key={i}
          className="lane-note"
          style={{ left: `${n.x}%`, top: `${n.y}%`, width: `${n.w}%`, background: n.color, boxShadow: n.fresh ? `0 0 18px ${n.color}` : 'none' }}
        />
      ))}
      {head !== null && <div className="lane-head" style={{ left: `${head}%` }} />}
    </div>
  )
}
