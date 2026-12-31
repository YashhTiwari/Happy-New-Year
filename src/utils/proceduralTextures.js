import * as THREE from 'three'

// Simple deterministic PRNG for repeatable artistry
function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Fast 2D value noise for procedural textures
function createNoise2D(seed = 42) {
  const rand = mulberry32(seed)
  const size = 256
  const perm = new Uint8Array(size * 2)
  const values = new Float32Array(size)
  for (let i = 0; i < size; i++) {
    values[i] = rand()
    perm[i] = i
  }
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    const tmp = perm[i]
    perm[i] = perm[j]
    perm[j] = tmp
  }
  for (let i = 0; i < size; i++) perm[i + size] = perm[i]

  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10)
  const lerp = (a, b, t) => a + (b - a) * t

  return function noise(x, y) {
    const xi = Math.floor(x) & 255
    const yi = Math.floor(y) & 255
    const xf = x - Math.floor(x)
    const yf = y - Math.floor(y)
    const u = fade(xf)
    const v = fade(yf)
    const aa = perm[perm[xi] + yi]
    const ab = perm[perm[xi] + yi + 1]
    const ba = perm[perm[xi + 1] + yi]
    const bb = perm[perm[xi + 1] + yi + 1]
    return lerp(lerp(values[aa], values[ba], u), lerp(values[ab], values[bb], u), v)
  }
}

function fbm(noise, x, y, octaves = 5) {
  let value = 0
  let amp = 0.5
  let freq = 1
  for (let i = 0; i < octaves; i++) {
    value += amp * noise(x * freq, y * freq)
    freq *= 2.02
    amp *= 0.5
  }
  return value
}

/**
 * Generates paired procedural PBR maps (albedo + bump) for the 3D Moon.
 * Subtle silver-lavender lunar seas (maria), fine highland craters, and bright ejecta rays.
 */
export function createMoonTextures(size = 1024) {
  const heightCanvas = document.createElement('canvas')
  heightCanvas.width = size
  heightCanvas.height = size / 2
  const hCtx = heightCanvas.getContext('2d')

  const albedoCanvas = document.createElement('canvas')
  albedoCanvas.width = size
  albedoCanvas.height = size / 2
  const aCtx = albedoCanvas.getContext('2d')

  const w = heightCanvas.width
  const h = heightCanvas.height

  const hImg = hCtx.createImageData(w, h)
  const aImg = aCtx.createImageData(w, h)

  const noise = createNoise2D(1337)
  const noiseFine = createNoise2D(9001)

  for (let y = 0; y < h; y++) {
    const v = y / h
    const lat = (v - 0.5) * Math.PI
    const cosLat = Math.max(0.18, Math.cos(lat))
    for (let x = 0; x < w; x++) {
      const u = x / w
      // Tile seamlessly horizontally using sin/cos mapping
      const lon = u * Math.PI * 2
      const nx = Math.cos(lon) * cosLat * 2.2 + 4.0
      const ny = Math.sin(lon) * cosLat * 2.2 + Math.sin(lat) * 2.2 + 4.0

      const base = fbm(noise, nx, ny, 5)
      const detail = fbm(noiseFine, nx * 4.5, ny * 4.5, 4)

      // Maria (dark smooth basins)
      const mariaMask = Math.max(0, Math.min(1, (0.52 - base) * 3.1))
      const highland = base * 0.65 + detail * 0.35

      // Height value
      const elev = Math.max(0, Math.min(1, highland * (1 - mariaMask * 0.45) + detail * 0.14))

      // Subtle cool silver-lavender lunar palette
      const lum = 0.56 + elev * 0.42 - mariaMask * 0.28
      const r = Math.min(255, Math.max(0, Math.floor((lum * 238) + 8)))
      const g = Math.min(255, Math.max(0, Math.floor((lum * 236) + 10)))
      const b = Math.min(255, Math.max(0, Math.floor((lum * 255) + 14)))

      const idx = (y * w + x) * 4
      aImg.data[idx] = r
      aImg.data[idx + 1] = g
      aImg.data[idx + 2] = b
      aImg.data[idx + 3] = 255

      const bv = Math.floor(elev * 255)
      hImg.data[idx] = bv
      hImg.data[idx + 1] = bv
      hImg.data[idx + 2] = bv
      hImg.data[idx + 3] = 255
    }
  }

  aCtx.putImageData(aImg, 0, 0)
  hCtx.putImageData(hImg, 0, 0)

  // Stamp artistic craters with raised bright rims & soft recessed floors
  const rand = mulberry32(2027)
  const craterCount = 110
  for (let i = 0; i < craterCount; i++) {
    const cx = rand() * w
    const cy = (0.1 + rand() * 0.8) * h
    const radius = Math.pow(rand(), 2.6) * (w * 0.055) + 2.5

    // Subtle ejecta rays on larger craters
    if (radius > w * 0.025) {
      const rayCount = 8 + Math.floor(rand() * 8)
      aCtx.save()
      aCtx.translate(cx, cy)
      for (let r = 0; r < rayCount; r++) {
        const ang = (r / rayCount) * Math.PI * 2 + (rand() - 0.5) * 0.35
        const len = radius * (2.6 + rand() * 3.0)
        const grad = aCtx.createLinearGradient(0, 0, Math.cos(ang) * len, Math.sin(ang) * len)
        grad.addColorStop(0, 'rgba(240, 238, 255, 0.14)')
        grad.addColorStop(1, 'rgba(240, 238, 255, 0)')
        aCtx.strokeStyle = grad
        aCtx.lineWidth = radius * 0.14
        aCtx.beginPath()
        aCtx.moveTo(0, 0)
        aCtx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len)
        aCtx.stroke()
      }
      aCtx.restore()
    }

    // Crater floor + rim on albedo
    const aGrad = aCtx.createRadialGradient(cx, cy, radius * 0.05, cx, cy, radius * 1.15)
    aGrad.addColorStop(0, 'rgba(130, 134, 168, 0.24)')
    aGrad.addColorStop(0.72, 'rgba(145, 148, 180, 0.12)')
    aGrad.addColorStop(0.88, 'rgba(244, 242, 255, 0.22)')
    aGrad.addColorStop(1, 'rgba(244, 242, 255, 0)')
    aCtx.fillStyle = aGrad
    aCtx.beginPath()
    aCtx.arc(cx, cy, radius * 1.15, 0, Math.PI * 2)
    aCtx.fill()

    // Crater depression + rim on height map
    const hGrad = hCtx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.2)
    hGrad.addColorStop(0, 'rgba(40, 40, 40, 0.35)')
    hGrad.addColorStop(0.7, 'rgba(70, 70, 70, 0.2)')
    hGrad.addColorStop(0.87, 'rgba(235, 235, 235, 0.35)')
    hGrad.addColorStop(1, 'rgba(128, 128, 128, 0)')
    hCtx.fillStyle = hGrad
    hCtx.beginPath()
    hCtx.arc(cx, cy, radius * 1.2, 0, Math.PI * 2)
    hCtx.fill()
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas)
  albedoMap.colorSpace = THREE.SRGBColorSpace
  albedoMap.anisotropy = 4
  albedoMap.needsUpdate = true

  const bumpMap = new THREE.CanvasTexture(heightCanvas)
  bumpMap.anisotropy = 4
  bumpMap.needsUpdate = true

  return { albedoMap, bumpMap }
}

/**
 * Generates a soft layered volumetric cloud puff texture using multi-octave fBM.
 */
export function createCloudTexture(size = 256, seed = 77) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(size, size)
  const noise = createNoise2D(seed)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x / size
      const ny = y / size
      const dx = (nx - 0.5) * 2
      const dy = (ny - 0.5) * 2
      const dist = Math.sqrt(dx * dx + dy * dy)

      // Soft circular falloff
      const radial = Math.max(0, 1 - dist)
      const falloff = radial * radial * (3 - 2 * radial)

      const n = fbm(noise, nx * 4.2 + 1.5, ny * 3.8 + 0.7, 5)
      const density = Math.max(0, Math.min(1, (n - 0.24) * 1.65)) * falloff

      // Encode subtle height shading in RGB for lighting richness
      const shade = 0.65 + (1 - ny) * 0.25 + n * 0.15
      const val = Math.min(255, Math.floor(shade * 255))

      const idx = (y * size + x) * 4
      img.data[idx] = val
      img.data[idx + 1] = val
      img.data[idx + 2] = 255
      img.data[idx + 3] = Math.floor(density * 255)
    }
  }

  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Generates a radial soft glowing orb texture for moon halo & magical dust.
 */
export function createGlowTexture(size = 256) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const half = size / 2
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half)
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)')
  grad.addColorStop(0.18, 'rgba(232, 224, 255, 0.72)')
  grad.addColorStop(0.42, 'rgba(176, 152, 255, 0.24)')
  grad.addColorStop(0.72, 'rgba(108, 86, 188, 0.06)')
  grad.addColorStop(1.0, 'rgba(40, 28, 90, 0.0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}
