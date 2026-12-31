import { useState } from 'react'
import { ambientAudio } from '../utils/ambientAudio'

const CHAPTERS = [
  {
    id: 0,
    label: 'Moonlit Threshold',
    eyebrow: 'Chapter I',
    title: 'Beneath the quiet moon',
    whisper: 'Every light in the night sky holds a wish.',
  },
  {
    id: 1,
    label: 'Whispering Isles',
    eyebrow: 'Chapter II',
    title: 'Where twilight lingers',
    whisper: 'Follow the silver wings across the floating drift.',
  },
  {
    id: 2,
    label: '2027',
    eyebrow: 'A New Beginning',
    title: '2027',
    whisper: 'May this year glow softly around you.',
    centered: true,
  },
]

export function CinematicOverlay({ loaded, revealed, chapter, hasInteracted, onSelectChapter }) {
  const [soundOn, setSoundOn] = useState(false)
  const current = CHAPTERS[chapter] || CHAPTERS[0]

  const handleToggleSound = (e) => {
    e.stopPropagation()
    const isPlaying = ambientAudio.toggle()
    setSoundOn(isPlaying)
  }

  return (
    <>
      {/* Initial dreamy dissolve veil */}
      <div className={`veil ${loaded ? 'hidden' : ''}`} aria-hidden={loaded}>
        <div className="veil-orb" />
        <div className="veil-caption">Entering 2027</div>
      </div>

      {/* Centered luminous 2027 reveal reserved for final chapter */}
      <div className={`hud-center ${revealed && current.centered ? 'visible' : 'hidden'}`}>
        <div className="scene-eyebrow">{current.eyebrow}</div>
        <h1 className="scene-title year-display">{current.title}</h1>
        <p className="scene-whisper">{current.whisper}</p>
      </div>

      {/* Ultra-minimal peripheral HUD so the 3D scene breathes completely unobstructed */}
      <div className="hud">
        <div style={{ display: 'flex', justifyContent: 'flex-end', width: '100%' }}>
          <button
            type="button"
            className={`sound-toggle ${soundOn ? 'playing' : ''}`}
            onClick={handleToggleSound}
            aria-label={soundOn ? 'Mute ambient sound' : 'Play ambient sound'}
          >
            <span className="sound-bars" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span>{soundOn ? 'Sound On' : 'Ambient'}</span>
          </button>
        </div>

        <div className="hud-bottom">
          <div className={`scene-caption ${revealed && !current.centered ? 'visible' : 'entering'}`}>
            <div className="scene-eyebrow">{current.eyebrow}</div>
            <h1 className="scene-title">{current.title}</h1>
            <p className="scene-whisper">{current.whisper}</p>
          </div>
        </div>
      </div>

      {/* Three minimal luminous chapter dots */}
      <nav className="chapter-dots" aria-label="Scene chapters">
        {CHAPTERS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`chapter-dot ${chapter === c.id ? 'active' : ''}`}
            onClick={(e) => {
              e.stopPropagation()
              onSelectChapter(c.id)
            }}
            aria-label={c.label}
            title={c.label}
          />
        ))}
      </nav>

      {/* Whisper scroll / tap hint that disappears once the user begins exploring */}
      <div className={`scroll-hint ${revealed && !hasInteracted ? '' : 'faded'}`}>
        <span className="scroll-hint-text">Scroll to drift</span>
        <span className="scroll-line" />
      </div>
    </>
  )
}
