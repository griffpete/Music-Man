import { useEffect, useRef, useState } from 'react'
import { PauseIcon, PlayIcon } from './Icons'

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export default function Recording({ url, seconds, title, color, label = 'Your recording', children }) {
  const audio = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const length = seconds || 0

  useEffect(() => {
    const player = new Audio(url)
    player.ontimeupdate = () => setTime(player.currentTime)
    player.onended = () => {
      setPlaying(false)
      setTime(0)
    }
    audio.current = player
    return () => player.pause()
  }, [url])

  const toggle = () => {
    if (playing) audio.current.pause()
    else audio.current.play()
    setPlaying(!playing)
  }

  const seek = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    audio.current.currentTime = ((e.clientX - box.left) / box.width) * length
    setTime(audio.current.currentTime)
  }

  return (
    <div className="recording" style={{ '--c': color }}>
      <button type="button" className="recording-play" aria-label={playing ? 'Pause' : 'Play recording'} onClick={toggle}>
        {playing ? <PauseIcon size={22} /> : <PlayIcon size={22} />}
      </button>
      <div className="recording-body">
        <div className="recording-head">
          <strong>{label}</strong>
          <span className="muted">{clock(time)} / {clock(length)}</span>
        </div>
        <div className="recording-bar" onClick={seek}>
          <span style={{ width: `${Math.min(100, (time / (length || 1)) * 100)}%` }} />
        </div>
      </div>
      <a className="btn btn-ghost" href={url} download={`${title || 'jam'}.webm`}>Download</a>
      {children}
    </div>
  )
}

