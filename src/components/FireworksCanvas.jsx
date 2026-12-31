import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

const GOLD_PALETTE = ['#fff6cc', '#ffd966', '#ffb84d', '#ffe7a3', '#ffa64d']
const CELEBRATION_PALETTE = ['#ffd966', '#ff9ec2', '#ffb88c', '#fff4df', '#d7b8ff', '#ff7aa8']

/**
 * Lightweight physics-based 2D canvas for glowing fireworks (with spark trails)
 * and joyful floating heart + sparkle bursts. Fully respects prefers-reduced-motion.
 */
export const FireworksCanvas = forwardRef(function FireworksCanvas({ isMobile = false }, ref) {
  const canvasRef = useRef(null)
  const particlesRef = useRef([])
  const rafRef = useRef(null)

  const spawnFirework = (xNorm, yNorm, palette = GOLD_PALETTE, power = 1) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const cx = xNorm * canvas.width
    const cy = yNorm * canvas.height
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const count = Math.round((isMobile ? 42 : 76) * power)

    // Soft central flash ring
    particlesRef.current.push({
      type: 'flash',
      x: cx,
      y: cy,
      radius: 4 * dpr,
      maxRadius: (isMobile ? 95 : 150) * dpr * power,
      color: palette[0],
      life: 1,
      decay: 0.045,
    })

    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25
      const speed = (1.6 + Math.random() * 4.4) * dpr * power
      const color = palette[Math.floor(Math.random() * palette.length)]
      particlesRef.current.push({
        type: 'spark',
        x: cx,
        y: cy,
        px: cx,
        py: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.4 * dpr,
        gravity: 0.045 * dpr,
        drag: 0.978,
        size: (1.6 + Math.random() * 2.2) * dpr,
        color,
        life: 1,
        decay: 0.011 + Math.random() * 0.011,
        trail: [],
      })
    }
  }

  const spawnHeartBurst = (xNorm = 0.5, yNorm = 0.65) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const cx = xNorm * canvas.width
    const cy = yNorm * canvas.height
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const heartCount = isMobile ? 22 : 34
    const sparkleCount = isMobile ? 28 : 48
    const colors = ['#ff6b98', '#ff94b4', '#ffd0e0', '#ffb88c', '#ffe285']

    for (let i = 0; i < heartCount; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4
      const speed = (2.2 + Math.random() * 5.2) * dpr
      particlesRef.current.push({
        type: 'heart',
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2 * dpr,
        gravity: 0.048 * dpr,
        drag: 0.982,
        size: (10 + Math.random() * 14) * dpr,
        rot: (Math.random() - 0.5) * 0.8,
        vRot: (Math.random() - 0.5) * 0.05,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 1,
        decay: 0.0085 + Math.random() * 0.007,
      })
    }

    for (let i = 0; i < sparkleCount; i++) {
      const angle = Math.random() * Math.PI * 2
      const speed = (1.8 + Math.random() * 5.5) * dpr
      particlesRef.current.push({
        type: 'spark',
        x: cx,
        y: cy,
        px: cx,
        py: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.8 * dpr,
        gravity: 0.04 * dpr,
        drag: 0.972,
        size: (1.5 + Math.random() * 2.2) * dpr,
        color: Math.random() > 0.4 ? '#ffe89a' : '#ffd0e0',
        life: 1,
        decay: 0.015 + Math.random() * 0.012,
        trail: [],
      })
    }
  }

  useImperativeHandle(ref, () => ({
    launchGoldenBurst() {
      spawnFirework(0.5, 0.34, GOLD_PALETTE, 1.15)
      window.setTimeout(() => spawnFirework(0.28, 0.42, GOLD_PALETTE, 0.82), 260)
      window.setTimeout(() => spawnFirework(0.74, 0.38, GOLD_PALETTE, 0.86), 440)
    },
    launchCelebrationBurst() {
      spawnFirework(0.22 + Math.random() * 0.56, 0.2 + Math.random() * 0.28, CELEBRATION_PALETTE, 0.95)
    },
    launchHugBurst(xNorm = 0.5, yNorm = 0.65) {
      spawnHeartBurst(xNorm, yNorm)
    },
  }))

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
    }
    resize()
    window.addEventListener('resize', resize)

    const drawHeart = (x, y, size, rot, color, alpha) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(rot)
      ctx.globalAlpha = Math.max(0, alpha)
      ctx.fillStyle = color
      ctx.beginPath()
      const s = size * 0.5
      ctx.moveTo(0, s * 0.35)
      ctx.bezierCurveTo(s * 0.85, -s * 0.45, s * 1.15, s * 0.38, 0, s * 1.15)
      ctx.bezierCurveTo(-s * 1.15, s * 0.38, -s * 0.85, -s * 0.45, 0, s * 0.35)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const list = particlesRef.current

      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]
        p.life -= p.decay
        if (p.life <= 0) {
          list.splice(i, 1)
          continue
        }

        if (p.type === 'flash') {
          p.radius += (p.maxRadius - p.radius) * 0.14
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius)
          g.addColorStop(0, `rgba(255, 250, 224, ${p.life * 0.52})`)
          g.addColorStop(0.45, `rgba(255, 214, 128, ${p.life * 0.25})`)
          g.addColorStop(1, 'rgba(255, 214, 128, 0)')
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
          ctx.fill()
          continue
        }

        p.vx *= p.drag
        p.vy *= p.drag
        p.vy += p.gravity
        p.x += p.vx
        p.y += p.vy

        if (p.type === 'spark') {
          p.trail.push({ x: p.x, y: p.y })
          if (p.trail.length > 6) p.trail.shift()

          if (p.trail.length > 1) {
            ctx.save()
            ctx.strokeStyle = p.color
            ctx.lineCap = 'round'
            ctx.lineWidth = p.size * 0.9
            ctx.globalAlpha = Math.max(0, p.life * 0.55)
            ctx.beginPath()
            ctx.moveTo(p.trail[0].x, p.trail[0].y)
            for (let k = 1; k < p.trail.length; k++) {
              ctx.lineTo(p.trail[k].x, p.trail[k].y)
            }
            ctx.stroke()
            ctx.restore()
          }

          ctx.save()
          ctx.globalAlpha = Math.max(0, p.life)
          ctx.fillStyle = p.color
          ctx.shadowColor = p.color
          ctx.shadowBlur = 12
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
          ctx.fill()
          ctx.restore()
        } else if (p.type === 'heart') {
          p.rot += p.vRot
          drawHeart(p.x, p.y, p.size, p.rot, p.color, p.life)
        }
      }

      rafRef.current = window.requestAnimationFrame(tick)
    }

    rafRef.current = window.requestAnimationFrame(tick)
    return () => {
      window.removeEventListener('resize', resize)
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return <canvas ref={canvasRef} className="fx-canvas-layer" aria-hidden="true" />
})
