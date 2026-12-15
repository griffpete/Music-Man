import { UploadIcon } from './Icons'

const placeholder = Array.from({ length: 80 }, (_, i) => 12 + Math.round(Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 55))

export default function AudioLane({ label, color, source, generatedName, recordName, recording, disabled, onGenerated, onUpload, onRecord }) {
  const generated = source.kind === 'gen'
  const peaks = source.peaks || placeholder
  return (
    <div className="audio-lane">
      <div className="audio-lane-top">
        <div className="audio-lane-name">
          <span className="swatch" style={{ background: color }} />
          <strong>{label}</strong>
          <span className="muted">{recording ? 'Recording…' : source.name || (generated ? generatedName : '')}</span>
        </div>
        <div className="chips">
          <button type="button" className={`chip${generated ? ' is-on' : ''}`} onClick={onGenerated} disabled={disabled}>{generatedName}</button>
          <label className={`chip${source.kind === 'file' ? ' is-on' : ''}${disabled ? ' is-disabled' : ''}`}>
            <input type="file" accept="audio/*" className="visually-hidden" disabled={disabled} onChange={onUpload} />
            <UploadIcon />
            Upload
          </label>
          <button type="button" className={`chip chip-record${recording || source.kind === 'rec' ? ' is-rec' : ''}`} onClick={onRecord} disabled={disabled && !recording}>
            <span className="rec-dot" />
            {recording ? 'Stop' : recordName}
          </button>
        </div>
      </div>
      <div className="wave">
        {peaks.map((h, i) => (
          <span key={i} style={{ height: `${h}%`, background: source.peaks ? color : 'var(--line-strong)' }} />
        ))}
      </div>
    </div>
  )
}
