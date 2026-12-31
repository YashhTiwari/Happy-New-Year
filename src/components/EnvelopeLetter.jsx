import { useRef, useState } from 'react'
import gsap from 'gsap'

/**
 * Interactive pastel pink & cream envelope with a heart-shaped wax seal.
 * Clicking/tapping flips the flap open (3D), slides out the cream handwritten card,
 * and gradually reveals the exact personal New Year note.
 */
export function EnvelopeLetter() {
  const [opened, setOpened] = useState(false)
  const flapRef = useRef(null)
  const cardRef = useRef(null)
  const p1Ref = useRef(null)
  const p2Ref = useRef(null)
  const p3Ref = useRef(null)
  const tlRef = useRef(null)

  const handleOpen = () => {
    if (opened) {
      // Gently tuck it back if they want to replay the surprise!
      tlRef.current?.kill()
      const tl = gsap.timeline({
        onComplete: () => setOpened(false),
      })
      tl.to([p3Ref.current, p2Ref.current, p1Ref.current], {
        opacity: 0,
        y: 6,
        duration: 0.25,
        stagger: 0.05,
      })
        .to(cardRef.current, {
          y: 0,
          scale: 0.96,
          opacity: 0,
          duration: 0.5,
          ease: 'power2.inOut',
        })
        .to(flapRef.current, {
          rotateX: 0,
          duration: 0.55,
          ease: 'power2.inOut',
        }, '-=0.15')
      tlRef.current = tl
      return
    }

    setOpened(true)
    tlRef.current?.kill()

    const tl = gsap.timeline()
    tl.to(flapRef.current, {
      rotateX: 180,
      duration: 0.48,
      ease: 'power3.inOut',
    })
      .fromTo(
        cardRef.current,
        { y: 0, scale: 0.96, opacity: 0 },
        {
          y: -84,
          scale: 1,
          opacity: 1,
          duration: 0.62,
          ease: 'power3.out',
        },
        '-=0.14'
      )
      .fromTo(
        [p1Ref.current, p2Ref.current, p3Ref.current],
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.24,
          ease: 'power2.out',
        },
        '-=0.22'
      )

    tlRef.current = tl
  }

  return (
    <div className="envelope-stage">
      <div className={`envelope-float ${opened ? 'is-open' : ''}`}>
        <div className="envelope-back" />

        {/* Cream handwritten note card */}
        <article
          ref={cardRef}
          className={`letter-card ${opened ? 'revealed' : ''}`}
          aria-live="polite"
        >
          <div className="letter-note">
            <p ref={p1Ref} style={{ opacity: 0 }}>
              I hope this year brings you endless smiles, beautiful surprises and countless reasons to be happy.
            </p>
            <p ref={p2Ref} style={{ opacity: 0 }}>
              Keep shining, keep smiling and never lose that adorable little spark of yours.
            </p>
            <p ref={p3Ref} style={{ opacity: 0 }}>
              Wishing you the loveliest year ahead! ❤️
            </p>
          </div>
        </article>

        {/* Front pastel pocket */}
        <div className="envelope-pocket" />

        {/* Animated top flap */}
        <div ref={flapRef} className="envelope-flap">
          <div className="envelope-flap-inner" />
        </div>

        {/* Glossy heart-shaped wax seal */}
        <div className={`wax-seal ${opened ? 'broken' : ''}`} aria-hidden="true">
          ♥
        </div>
      </div>

      {/* Dynamic spacer so opened letter never collides with the button */}
      <div className={`envelope-spacer ${opened ? 'expanded' : ''}`} />

      <button
        type="button"
        className={`dream-btn ${opened ? 'subtle' : ''}`}
        onClick={handleOpen}
      >
        {opened ? 'Fold letter softly' : 'Open your letter'}
      </button>
    </div>
  )
}
