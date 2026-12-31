import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'

// Three carefully framed cinematic chapters through the 3D world
export const CHAPTER_KEYFRAMES = [
  {
    // Chapter 0: Moonlit Threshold — Wide heroic establishing shot framing the moon, clouds, islands & foreground butterfly
    pos: [0.0, 1.35, 16.5],
    look: [0.0, 2.8, -32.0],
    fov: 46,
  },
  {
    // Chapter 1: Whispering Isles — Sweeping gracefully between the floating crystal islands and glowing spirit trees
    pos: [-2.6, 0.2, 1.8],
    look: [1.8, 1.9, -28.0],
    fov: 48,
  },
  {
    // Chapter 2: Toward 2027 — Moon framed gracefully above the centered 2027 title
    pos: [0.6, 2.2, -9.2],
    look: [0.0, 5.2, -46.0],
    fov: 46,
  },
]

export function CameraRig({ chapter = 0, onArrivalComplete }) {
  const { camera } = useThree()
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 })
  const rigRef = useRef({
    px: 0.0,
    py: -1.4, // Smoothly framed opening reveal showing the moon & stars immediately
    pz: 22.0,
    lx: 0.0,
    ly: 2.2,
    lz: -34.0,
    fov: 48,
  })
  const lookTarget = useRef(new THREE.Vector3(0, 1.5, -34))
  const arrivalDoneRef = useRef(false)
  const tweenRef = useRef(null)

  // Track subtle mouse/touch parallax
  useEffect(() => {
    const onMove = (e) => {
      const x = e.touches ? e.touches[0].clientX : e.clientX
      const y = e.touches ? e.touches[0].clientY : e.clientY
      pointerRef.current.tx = (x / window.innerWidth) * 2 - 1
      pointerRef.current.ty = -(y / window.innerHeight) * 2 + 1
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('touchmove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('touchmove', onMove)
    }
  }, [])

  // Cinematic opening arrival sweep
  useEffect(() => {
    const first = CHAPTER_KEYFRAMES[0]
    camera.position.set(rigRef.current.px, rigRef.current.py, rigRef.current.pz)
    camera.fov = rigRef.current.fov
    camera.updateProjectionMatrix()

    tweenRef.current = gsap.to(rigRef.current, {
      px: first.pos[0],
      py: first.pos[1],
      pz: first.pos[2],
      lx: first.look[0],
      ly: first.look[1],
      lz: first.look[2],
      fov: first.fov,
      duration: 4.2,
      ease: 'power3.out',
      onComplete: () => {
        arrivalDoneRef.current = true
        onArrivalComplete?.()
      },
    })

    return () => {
      tweenRef.current?.kill()
    }
  }, [camera, onArrivalComplete])

  // Smooth GSAP chapter glides
  useEffect(() => {
    if (!arrivalDoneRef.current && chapter === 0) return
    const target = CHAPTER_KEYFRAMES[chapter] || CHAPTER_KEYFRAMES[0]
    tweenRef.current?.kill()
    tweenRef.current = gsap.to(rigRef.current, {
      px: target.pos[0],
      py: target.pos[1],
      pz: target.pos[2],
      lx: target.look[0],
      ly: target.look[1],
      lz: target.look[2],
      fov: target.fov,
      duration: 2.8,
      ease: 'power3.inOut',
    })
  }, [chapter])

  useFrame((state, delta) => {
    const p = pointerRef.current
    const dt = Math.min(delta, 0.05)

    // Smooth damped pointer interpolation
    p.x += (p.tx - p.x) * dt * 2.2
    p.y += (p.ty - p.y) * dt * 2.2

    // Gentle organic handheld / floating breathing motion
    const t = state.clock.elapsedTime
    const breatheX = Math.sin(t * 0.22) * 0.35
    const breatheY = Math.cos(t * 0.18) * 0.22

    const rig = rigRef.current
    camera.position.set(
      rig.px + p.x * 1.15 + breatheX,
      rig.py + p.y * 0.58 + breatheY,
      rig.pz
    )

    lookTarget.current.set(
      rig.lx + p.x * 0.9,
      rig.ly + p.y * 0.45,
      rig.lz
    )
    camera.lookAt(lookTarget.current)

    if (Math.abs(camera.fov - rig.fov) > 0.01) {
      camera.fov = rig.fov
      camera.updateProjectionMatrix()
    }
  })

  return null
}
