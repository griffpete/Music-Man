export default function BarStrip({ bars }) {
  return (
    <div className="bars" style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}>
      {bars.map((bar, i) => (
        <div key={i} className={`bar ${bar.mine ? 'is-student' : 'is-teacher'}${bar.current ? ' is-current' : ''}${bar.chord ? '' : ' is-empty'}`}>
          <div className="bar-fill" style={{ width: `${bar.fill}%` }} />
          <span>{bar.chord}</span>
        </div>
      ))}
    </div>
  )
}
