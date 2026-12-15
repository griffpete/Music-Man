import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLessons } from '../state/LessonsContext'
import { MODES, SCALES } from '../music/theory.js'
import { genrePath, unitFocus } from '../music/game.js'
import { changed, moveLesson, swapUnits, tidy } from '../music/pathEdit.js'
import { blankLesson } from '../music/seedLessons.js'
import { blankGenre } from '../music/genres.js'
import { GenreAvatar } from '../components/Game'
import PathTrack from '../components/PathTrack'
import GenreForm from '../components/GenreForm'
import { ArrowIcon, EditIcon, EyeIcon, GripIcon, PlusIcon, SlidersIcon, TrashIcon } from '../components/Icons'

const byOrder = (a, b) => (a.position ?? 1e6) - (b.position ?? 1e6) || String(a.createdAt).localeCompare(String(b.createdAt))

export default function PathBuilder() {
  const { lessons, genres, genreOf, saveGenre, orderGenres, deleteGenre, placeLessons, setDraft } = useLessons()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(null)
  const [preview, setPreview] = useState(false)
  const [extraUnits, setExtraUnits] = useState(0)
  const [dragId, setDragId] = useState(null)
  const [drop, setDrop] = useState(null)
  const [armed, setArmed] = useState(false)
  const [error, setError] = useState('')

  const genre = genreOf(params.get('genre') || genres[0]?.id)
  const own = lessons.filter((l) => l.path === genre.id)
  const levels = [...new Set(own.map((l) => l.level))].sort((a, b) => a - b)
  const lastLevel = levels.length ? levels[levels.length - 1] : 0
  const emptyUnits = own.length ? extraUnits : Math.max(1, extraUnits)
  const allLevels = [...levels, ...Array.from({ length: emptyUnits }, (_, i) => lastLevel + i + 1)]
  const genreIndex = genres.findIndex((g) => g.id === genre.id)

  const pickGenre = (id) => {
    setParams({ genre: id })
    setEditing(null)
    setExtraUnits(0)
    setArmed(false)
  }

  const guard = async (work) => {
    setError('')
    try {
      await work()
    } catch {
      setError('Could not save. Check the storage connection, or run supabase/setup.sql again.')
    }
  }

  const commit = (next, units = genre.units) =>
    guard(async () => {
      const result = tidy(next, units)
      const updates = changed(own, result.lessons)
      if (updates.length) await placeLessons(updates)
      if (JSON.stringify(result.units) !== JSON.stringify(genre.units)) await saveGenre({ ...genre, units: result.units })
    })

  const dropAt = (level, index) => {
    if (!dragId) return
    const fromOther = !own.some((l) => l.id === dragId)
    if (fromOther) return
    if (level > lastLevel) setExtraUnits(0)
    commit(moveLesson(own, dragId, level, index))
    setDragId(null)
    setDrop(null)
  }

  const overCard = (level, index) => (e) => {
    e.preventDefault()
    e.stopPropagation()
    const box = e.currentTarget.getBoundingClientRect()
    const at = e.clientX > box.left + box.width / 2 ? index + 1 : index
    if (drop?.level !== level || drop?.index !== at) setDrop({ level, index: at })
  }

  const overUnit = (level, count) => (e) => {
    e.preventDefault()
    if (drop?.level !== level || drop?.index !== count) setDrop({ level, index: count })
  }

  const moveUnit = (level, step) => {
    const other = allLevels[allLevels.indexOf(level) + step]
    if (other === undefined) return
    const swapped = swapUnits(own, genre.units, level, other)
    commit(swapped.lessons, swapped.units)
  }

  const renameUnit = (level, name) => {
    const units = { ...genre.units }
    if (name.trim()) units[level] = name.trim()
    else delete units[level]
    if (JSON.stringify(units) !== JSON.stringify(genre.units)) guard(() => saveGenre({ ...genre, units }))
  }

  const addLesson = (level) => {
    const inUnit = own.filter((l) => l.level === level).sort(byOrder)
    const model = inUnit[inUnit.length - 1] || own.filter((l) => l.level < level).sort((a, b) => b.level - a.level || byOrder(b, a))[0]
    const pick = model ? { key: model.key, scale: model.scale, style: model.style, form: model.form, bpm: model.bpm, trade: model.trade, choruses: model.choruses } : {}
    const lesson = blankLesson({ ...pick, path: genre.id, level, position: inUnit.length, createdAt: new Date().toISOString() })
    setDraft(lesson)
    navigate(`/studio/${lesson.id}`)
  }

  const moveGenre = (step) => {
    const list = [...genres]
    const [item] = list.splice(genreIndex, 1)
    list.splice(genreIndex + step, 0, item)
    guard(() => orderGenres(list))
  }

  const removeGenre = () => {
    if (!armed) {
      setArmed(true)
      return
    }
    const next = genres.find((g) => g.id !== genre.id)
    guard(async () => {
      await deleteGenre(genre.id)
      setArmed(false)
      setParams(next ? { genre: next.id } : {})
    })
  }

  const saveForm = (saved) =>
    guard(async () => {
      const done = await saveGenre(saved)
      setEditing(null)
      setParams({ genre: done.id })
    })

  const published = own.filter((l) => l.published).length
  const drafts = own.length - published

  return (
    <section className="builder">
      <div className="builder-head">
        <div>
          <span className="eyebrow">Studio</span>
          <h1 className="page-title">Paths</h1>
        </div>
        <div className="view-switch" role="tablist" aria-label="View">
          <button type="button" role="tab" aria-selected={!preview} className={!preview ? 'is-on' : ''} onClick={() => setPreview(false)}>
            <SlidersIcon />
            Build
          </button>
          <button type="button" role="tab" aria-selected={preview} className={preview ? 'is-on' : ''} onClick={() => setPreview(true)}>
            <EyeIcon />
            Preview
          </button>
        </div>
      </div>

      <div className="genre-tabs" role="tablist" aria-label="Genres">
        {genres.map((g) => (
          <button key={g.id} type="button" role="tab" aria-selected={g.id === genre.id} className={`genre-tab${g.id === genre.id ? ' is-active' : ''}`} onClick={() => pickGenre(g.id)}>
            <GenreAvatar genre={g} size={56} ring={g.id === genre.id ? 3 : 0} />
            <span>{g.name}</span>
            <small>{lessons.filter((l) => l.path === g.id).length} lessons</small>
          </button>
        ))}
        <button type="button" className="genre-tab is-new" onClick={() => setEditing(blankGenre(genres))}>
          <span className="new-genre-circle"><PlusIcon /></span>
          <span>New genre</span>
          <small>&nbsp;</small>
        </button>
      </div>

      {error && <p className="note is-bad">{error}</p>}

      {editing ? (
        <GenreForm genre={editing} genres={genres} onSave={saveForm} onCancel={() => setEditing(null)} />
      ) : !genres.length ? (
        <p className="muted center">No genres yet. Make the first one.</p>
      ) : (
        <>
          <div className="genre-banner" style={{ '--c': genre.color, '--s': genre.shade }}>
            <div>
              <span className="eyebrow light">{genre.name} path</span>
              <h1>{genre.tagline || genre.name}</h1>
              <div className="banner-meta">
                <span>{levels.length} units</span>
                <span>·</span>
                <span>{published} live</span>
                {drafts > 0 && (
                  <>
                    <span>·</span>
                    <span>{drafts} draft{drafts === 1 ? '' : 's'}</span>
                  </>
                )}
              </div>
            </div>
            <div className="banner-actions">
              <button type="button" className="btn btn-clear icon-only" aria-label="Move genre left" disabled={genreIndex <= 0} onClick={() => moveGenre(-1)}><ArrowIcon dir="left" /></button>
              <button type="button" className="btn btn-clear icon-only" aria-label="Move genre right" disabled={genreIndex === genres.length - 1} onClick={() => moveGenre(1)}><ArrowIcon dir="right" /></button>
              <button type="button" className="btn btn-clear" onClick={() => setEditing(genre)}>
                <EditIcon />
                Edit
              </button>
              <button type="button" className={`btn btn-clear${armed ? ' is-armed' : ''}`} onClick={removeGenre} onBlur={() => setArmed(false)}>
                <TrashIcon />
                {armed ? `Delete genre${own.length ? ` and ${own.length} lessons` : ''}?` : 'Delete'}
              </button>
            </div>
          </div>

          {preview ? (
            <div className="preview-frame">
              <p className="preview-note">This is the path a new student sees. Drafts stay hidden until you publish them.</p>
              <PathTrack genre={genre} path={genrePath(lessons, genre.id, {})} empty="Nothing published here yet." />
            </div>
          ) : (
            <div className="build-units">
              {allLevels.map((level, unitIndex) => {
                const inUnit = own.filter((l) => l.level === level).sort(byOrder)
                const isExtra = level > lastLevel
                const nodes = inUnit.map((lesson) => ({ lesson }))
                return (
                  <div
                    key={level}
                    className={`build-unit${drop?.level === level ? ' is-over' : ''}`}
                    style={{ '--c': genre.color }}
                    onDragOver={overUnit(level, inUnit.length)}
                    onDrop={(e) => {
                      e.preventDefault()
                      dropAt(level, drop?.level === level ? drop.index : inUnit.length)
                    }}
                  >
                    <div className="build-unit-head">
                      <span className="unit-number">{unitIndex + 1}</span>
                      <input
                        key={`${genre.id}-${level}-${genre.units[level] || ''}`}
                        className="unit-name"
                        defaultValue={genre.units[level] || ''}
                        placeholder={inUnit.length ? unitFocus(nodes) : 'Name this unit'}
                        aria-label={`Unit ${unitIndex + 1} name`}
                        disabled={isExtra}
                        onBlur={(e) => renameUnit(level, e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && e.target.blur()}
                      />
                      <div className="unit-tools">
                        <button type="button" className="icon-button" aria-label="Move unit up" disabled={unitIndex === 0 || isExtra} onClick={() => moveUnit(level, -1)}><ArrowIcon /></button>
                        <button type="button" className="icon-button" aria-label="Move unit down" disabled={unitIndex >= levels.length - 1 || isExtra} onClick={() => moveUnit(level, 1)}><ArrowIcon dir="down" /></button>
                        {isExtra && <button type="button" className="icon-button" aria-label="Remove empty unit" onClick={() => setExtraUnits((n) => n - 1)}><TrashIcon /></button>}
                      </div>
                    </div>
                    <div className="build-row">
                      {inUnit.map((lesson, index) => (
                        <div key={lesson.id} className="build-slot">
                          {drop?.level === level && drop.index === index && dragId && <span className="drop-line" />}
                          <button
                            type="button"
                            draggable
                            className={`build-card${dragId === lesson.id ? ' is-dragging' : ''}${lesson.published ? '' : ' is-draft'}`}
                            onDragStart={(e) => {
                              e.dataTransfer.effectAllowed = 'move'
                              e.dataTransfer.setData('text/plain', lesson.id)
                              setDragId(lesson.id)
                            }}
                            onDragEnd={() => {
                              setDragId(null)
                              setDrop(null)
                            }}
                            onDragOver={overCard(level, index)}
                            onClick={() => navigate(`/studio/${lesson.id}`)}
                          >
                            <span className="build-grip"><GripIcon /></span>
                            <span className="build-key">{lesson.key}</span>
                            <span className="build-text">
                              <strong>{lesson.title || 'Untitled lesson'}</strong>
                              <small>{SCALES[lesson.scale].name} · {MODES[lesson.mode].name} · {lesson.bpm} bpm</small>
                            </span>
                            {!lesson.published && <span className="draft-tag">Draft</span>}
                          </button>
                        </div>
                      ))}
                      {drop?.level === level && drop.index === inUnit.length && dragId && <span className="drop-line" />}
                      <button type="button" className="build-add" onClick={() => addLesson(level)}>
                        <PlusIcon />
                        Lesson
                      </button>
                    </div>
                  </div>
                )
              })}
              <button type="button" className="add-unit" onClick={() => setExtraUnits((n) => n + 1)}>
                <PlusIcon />
                Add unit
              </button>
              <p className="muted center build-hint">Drag lessons to reorder them or move them to another unit. Click a lesson to edit it.</p>
            </div>
          )}
        </>
      )}
    </section>
  )
}
