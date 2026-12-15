import { gradeFor } from '../music/theory.js'

export function LevelDots({ level }) {
  return (
    <span className="level" aria-label={`Level ${level}`}>
      {[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= level ? 'is-on' : ''} />)}
    </span>
  )
}

export function GradeBadge({ score }) {
  if (score === undefined || score === null) return null
  const grade = gradeFor(score)
  return <span className={`grade-badge grade-${grade}`}>{grade}</span>
}

export function Stat({ value, label, accent }) {
  return (
    <div className="stat">
      <strong style={accent ? { color: accent } : undefined}>{value}</strong>
      <span className="muted">{label}</span>
    </div>
  )
}

export function SkillBars({ skills }) {
  return (
    <div className="skills">
      {skills.map((skill) => (
        <div key={skill.id} className="skill">
          <span className="muted">{skill.name}</span>
          <div className="skill-track"><div style={{ width: `${skill.value ?? 0}%` }} /></div>
          <strong>{skill.value === null || skill.value === undefined ? '–' : skill.value}</strong>
        </div>
      ))}
    </div>
  )
}

export function LineChart({ values, height = 160 }) {
  if (values.length < 2) return <div className="chart-empty muted">Play a few sessions to see your trend.</div>
  const width = 600
  const pad = 12
  const points = values.map((v, i) => [pad + (i / (values.length - 1)) * (width - pad * 2), pad + (1 - v / 100) * (height - pad * 2)])
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${line} L${points[points.length - 1][0].toFixed(1)},${height - pad} L${pad},${height - pad} Z`
  return (
    <svg className="chart" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label="Score history">
      {[25, 50, 75].map((g) => (
        <line key={g} x1={pad} x2={width - pad} y1={pad + (1 - g / 100) * (height - pad * 2)} y2={pad + (1 - g / 100) * (height - pad * 2)} className="chart-grid" />
      ))}
      <path d={area} className="chart-area" />
      <path d={line} className="chart-line" vectorEffect="non-scaling-stroke" />
      {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3.5" className="chart-dot" />)}
    </svg>
  )
}

export function FlameIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z" />
    </svg>
  )
}
