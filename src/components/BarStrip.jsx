export default function BarStrip({ bars }) {
  return (
    <div className="bars">
      {bars.map((bar, i) => (
        <div key={i} className={`bar ${bar.mine ? 'is-student' : 'is-teacher'}${bar.current ? ' is-current' : ''}`}>
          <div className="bar-fill" style={{ width: `${bar.fill}%` }} />
          <span>{bar.chord}</span>
        </div>
      ))}
    </div>
  )
}
