import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Experience } from './components/scene/Experience'
import { FireworksCanvas } from './components/FireworksCanvas'
import { EnvelopeLetter } from './components/EnvelopeLetter'
import { ambientAudio } from './utils/ambientAudio'

gsap.registerPlugin(ScrollTrigger)

const GREETING_HEARTS = [
  { top: '-12%', left: '8%', delay: '0s', char: '♡' },
  { top: '-6%', right: '10%', delay: '0.7s', char: '❤️' },
  { bottom: '4%', left: '4%', delay: '1.3s', char: '💕' },
  { bottom: '-8%', right: '6%', delay: '1.9s', char: '✨' },
  { top: '38%', left: '-4%', delay: '0.4s', char: '💗' },
  { top: '32%', right: '-3%', delay: '1.1s', char: '♡' },
]

export default function App() {
  const [isMobile, setIsMobile] = useState(false)
  const [musicOn, setMusicOn] = useState(false)
  const [hugSent, setHugSent] = useState(false)

  const scrollProgressRef = useRef(0)
  const fireworksRef = useRef(null)
  const storyRef = useRef(null)
  const goldenBurstFiredRef = useRef(false)
  const celebrationIntervalRef = useRef(null)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent))
    }
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (celebrationIntervalRef.current) {
        window.clearInterval(celebrationIntervalRef.current)
      }
      ambientAudio.dispose()
    }
  }, [])

  // GSAP + ScrollTrigger continuous storytelling choreography
  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const ctx = gsap.context(() => {
      // Master scroll progress feeding our 3D sky, clouds & butterflies smoothly
      ScrollTrigger.create({
        trigger: storyRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.4,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress

          // Scene 1 -> 2 golden firework surprise once visitor begins scrolling
          if (!goldenBurstFiredRef.current && self.progress > 0.05) {
            goldenBurstFiredRef.current = true
            if (!reducedMotion) {
              fireworksRef.current?.launchGoldenBurst()
            }
          }
        },
      })

      // Scene 2 gentle fade-in
      gsap.from('.magic-reveal', {
        opacity: 0,
        y: reducedMotion ? 0 : 28,
        duration: 1.0,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '#scene-magic',
          start: 'top 76%',
          toggleActions: 'play none none reverse',
        },
      })

      // Scene 3 main greeting — gentle scale-in + fade-in
      gsap.from('.greeting-reveal', {
        opacity: 0,
        scale: reducedMotion ? 1 : 0.9,
        y: reducedMotion ? 0 : 26,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '#scene-greeting',
          start: 'top 72%',
          toggleActions: 'play none none reverse',
        },
      })

      // Scene 4 wish reveal
      gsap.from('.wish-reveal', {
        opacity: 0,
        y: reducedMotion ? 0 : 32,
        scale: reducedMotion ? 1 : 0.96,
        duration: 1.1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '#scene-wish',
          start: 'top 74%',
          toggleActions: 'play none none reverse',
        },
      })

      // Scene 5 secret letter reveal
      gsap.from('.letter-reveal', {
        opacity: 0,
        y: reducedMotion ? 0 : 36,
        duration: 1.0,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '#scene-letter',
          start: 'top 74%',
          toggleActions: 'play none none reverse',
        },
      })

      // Scene 6 celebratory ending + gentle looping pastel fireworks
      gsap.from('.final-reveal', {
        opacity: 0,
        y: reducedMotion ? 0 : 28,
        stagger: 0.24,
        duration: 0.95,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: '#scene-final',
          start: 'top 72%',
          toggleActions: 'play none none reverse',
        },
      })

      ScrollTrigger.create({
        trigger: '#scene-final',
        start: 'top 65%',
        end: 'bottom top',
        onEnter: () => {
          if (reducedMotion) return
          fireworksRef.current?.launchCelebrationBurst()
          if (!celebrationIntervalRef.current) {
            celebrationIntervalRef.current = window.setInterval(() => {
              fireworksRef.current?.launchCelebrationBurst()
            }, 1900)
          }
        },
        onLeaveBack: () => {
          if (celebrationIntervalRef.current) {
            window.clearInterval(celebrationIntervalRef.current)
            celebrationIntervalRef.current = null
          }
        },
      })
    }, storyRef)

    return () => {
      ctx.revert()
      if (celebrationIntervalRef.current) {
        window.clearInterval(celebrationIntervalRef.current)
        celebrationIntervalRef.current = null
      }
    }
  }, [])

  const handleToggleMusic = () => {
    const playing = ambientAudio.toggle()
    setMusicOn(playing)
  }

  const handleVirtualHug = (e) => {
    setHugSent(true)
    const rect = e.currentTarget.getBoundingClientRect()
    const xNorm = (rect.left + rect.width / 2) / window.innerWidth
    const yNorm = (rect.top + rect.height / 2) / window.innerHeight
    fireworksRef.current?.launchHugBurst(xNorm, yNorm)
    window.setTimeout(() => {
      fireworksRef.current?.launchCelebrationBurst()
    }, 280)
  }

  return (
    <>
      {/* Fixed 3D Golden-to-Pastel Sky, Dreamy Clouds, Butterflies & Golden Sparkles */}
      <div className="bg-canvas-layer" aria-hidden="true">
        <Canvas
          dpr={isMobile ? [1, 1.35] : [1, 1.65]}
          camera={{ position: [0, 0, 12], fov: 48, near: 0.1, far: 240 }}
          gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        >
          <Suspense fallback={null}>
            <Experience scrollProgressRef={scrollProgressRef} isMobile={isMobile} />
          </Suspense>
        </Canvas>
      </div>

      {/* Dedicated Fireworks & Heart Burst Layer */}
      <FireworksCanvas ref={fireworksRef} isMobile={isMobile} />

      {/* Optional Background Music Toggle */}
      <button
        type="button"
        className={`music-toggle ${musicOn ? 'playing' : ''}`}
        onClick={handleToggleMusic}
        aria-pressed={musicOn}
      >
        <span className="music-bars" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
        <span>{musicOn ? 'Music is on 🎵' : 'Turn on the music 🎵'}</span>
      </button>

      {/* Continuous Scroll Story */}
      <main ref={storyRef} className="story-container">
        {/* SCENE 1 — THE GOLDEN SKY */}
        <section id="scene-sky" className="scene">
          <div className="scene-inner">
            <div className="hero-sun-badge" aria-hidden="true" />
            <p className="scene-eyebrow">A golden new beginning</p>
            <h1 className="hero-year">2027</h1>
            <p className="hero-subtitle">A little surprise made just for you ✨</p>
          </div>
          <div className="scroll-cue" aria-hidden="true">
            <span>Scroll gently</span>
            <span className="scroll-cue-line" />
          </div>
        </section>

        {/* SCENE 2 — A LITTLE MAGIC */}
        <section id="scene-magic" className="scene scene-magic">
          <div className="scene-inner magic-reveal">
            <p className="scene-eyebrow">A little magic</p>
            <p className="magic-caption">
              Follow the butterflies and golden sparkles into a brand new year…
            </p>
          </div>
        </section>

        {/* SCENE 3 — THE MAIN GREETING */}
        <section id="scene-greeting" className="scene">
          <div className="scene-inner greeting-wrapper greeting-reveal">
            {GREETING_HEARTS.map((h, i) => (
              <span
                key={i}
                className="greeting-heart"
                style={{
                  top: h.top,
                  left: h.left,
                  right: h.right,
                  bottom: h.bottom,
                  animationDelay: h.delay,
                }}
                aria-hidden="true"
              >
                {h.char}
              </span>
            ))}
            <h2 className="greeting-title">Happy New Year to u, my cutiepie ❤️</h2>
          </div>
        </section>

        {/* SCENE 4 — A LITTLE WISH */}
        <section id="scene-wish" className="scene">
          <div className="scene-inner wish-reveal">
            <p className="scene-eyebrow">A little wish</p>
            <div className="wish-card">
              <p className="wish-text">
                I hope 2027 is as beautiful as the smile you bring to people&apos;s faces.
              </p>
            </div>
          </div>
        </section>

        {/* SCENE 5 — THE SECRET LETTER */}
        <section id="scene-letter" className="scene">
          <div className="scene-inner letter-reveal">
            <p className="letter-lead">A little something for you 💌</p>
            <EnvelopeLetter />
          </div>
        </section>

        {/* SCENE 6 — THE FINAL SURPRISE */}
        <section id="scene-final" className="scene">
          <div className="scene-inner">
            <p className="final-lead final-reveal">One last thing...</p>
            <h2 className="final-title final-reveal">Keep smiling, cutiepie! ❤️</h2>

            <button
              type="button"
              className="dream-btn final-reveal"
              onClick={handleVirtualHug}
            >
              Sending you a virtual hug 🤗
            </button>

            <div className="hug-message" aria-live="polite">
              {hugSent ? 'Biggg virtual hug for you! ❤️' : ''}
            </div>

            <p className="final-footer">Here&apos;s to a bright &amp; lovely 2027</p>
          </div>
        </section>
      </main>
    </>
  )
}
