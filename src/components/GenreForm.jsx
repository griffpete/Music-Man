import { useState } from 'react'
import { COLORS, genreId } from '../music/genres.js'
import { GenreAvatar } from './Game'
import { CheckIcon, ImageIcon } from './Icons'
import { GENRE_ICONS, GenreGlyph, iconOf } from './GenreIcons'

const SIZE = 360

const shrink = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const side = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = SIZE
      canvas.height = SIZE
      canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, SIZE, SIZE)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = reject
    img.src = url
  })

export default function GenreForm({ genre, genres, onSave, onCancel }) {
  const [form, setForm] = useState(genre)
  const [note, setNote] = useState('')
  const isNew = !genre.id
  const update = (patch) => setForm((f) => ({ ...f, ...patch }))

  const upload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      update({ image: await shrink(file), credit: '', creditUrl: '' })
      setNote('')
    } catch {
      setNote('That image could not be read.')
    }
  }

  const submit = (e) => {
    e.preventDefault()
    const name = form.name.trim()
    if (!name) {
      setNote('Give the genre a name.')
      return
    }
    onSave({ ...form, name, tagline: form.tagline.trim(), id: isNew ? genreId(name, genres) : form.id })
  }

  const shown = { ...form, name: form.name || '?' }

  return (
    <form className="panel genre-form" style={{ '--c': form.color, '--s': form.shade }} onSubmit={submit}>
      <div className="genre-form-preview">
        <GenreAvatar key={form.image} genre={shown} size={140} ring={5} />
        <label className="btn btn-ghost">
          <ImageIcon />
          Upload photo
          <input type="file" accept="image/*" className="visually-hidden" onChange={upload} />
        </label>
        {form.image && <button type="button" className="link-button" onClick={() => update({ image: '', credit: '', creditUrl: '' })}>Remove photo</button>}
      </div>

      <div className="genre-form-fields">
        <h2>{isNew ? 'New genre' : `Edit ${genre.name}`}</h2>
        <label className="field">
          <span className="field-label">Name</span>
          <input className="text-input" value={form.name} placeholder="Country, Metal, Neo soul…" onChange={(e) => update({ name: e.target.value })} autoFocus />
        </label>
        <label className="field">
          <span className="field-label">Tagline</span>
          <input className="text-input" value={form.tagline} placeholder="One line that sells it" onChange={(e) => update({ tagline: e.target.value })} />
        </label>
        <div className="field">
          <span className="field-label">Color</span>
          <div className="swatches">
            {COLORS.map((c) => (
              <button key={c.color} type="button" className={`swatch${form.color === c.color ? ' is-on' : ''}`} style={{ background: c.color }} aria-label={`Color ${c.color}`} onClick={() => update(c)}>
                {form.color === c.color && <CheckIcon size={18} />}
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          <span className="field-label">Icon</span>
          <div className="icon-picks">
            {GENRE_ICONS.map((name) => (
              <button key={name} type="button" className={`icon-pick${iconOf(form) === name ? ' is-on' : ''}`} aria-label={`Icon ${name}`} onClick={() => update({ icon: name })}>
                <GenreGlyph name={name} size={22} />
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          <span className="field-label">Photo link</span>
          <input className="text-input" value={form.image.startsWith('data:') ? '' : form.image} placeholder={form.image.startsWith('data:') ? 'Uploaded photo' : 'https://…'} onChange={(e) => update({ image: e.target.value.trim() })} />
        </label>
        <label className="field">
          <span className="field-label">Photo credit</span>
          <input className="text-input" value={form.credit} placeholder="Photographer's name, if needed" onChange={(e) => update({ credit: e.target.value })} />
        </label>
        {note && <p className="note is-bad">{note}</p>}
        <div className="editor-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-color">{isNew ? 'Create genre' : 'Save'}</button>
        </div>
      </div>
    </form>
  )
}
