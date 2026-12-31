import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

function seeded(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const sparkleVertex = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float t = uTime * aSpeed + aPhase;
    p.x += sin(t * 0.55 + aPhase * 2.0) * 1.1;
    p.y += mod(uTime * aSpeed * 0.36 + aPhase * 4.0, 20.0) - 10.0;
    p.z += cos(t * 0.42 + aPhase * 1.5) * 0.8;

    vColor = aColor;
    float twinkle = 0.42 + 0.58 * sin(uTime * (1.2 + aSpeed) + aPhase * 10.0);
    vAlpha = twinkle * smoothstep(-10.5, -5.5, p.y) * smoothstep(11.5, 5.5, p.y);

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = aSize * uPixelRatio * (135.0 / -mvPosition.z);
    gl_PointSize = clamp(gl_PointSize, 1.8, 22.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`

const sparkleFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    // Crisp 4-point delicate sparkle star blended with soft warm orb
    float core = exp(-d * d * 24.0);
    float crossSpark = exp(-abs(uv.x) * 18.0) * exp(-abs(uv.y) * 5.0) +
                       exp(-abs(uv.y) * 18.0) * exp(-abs(uv.x) * 5.0);
    float shape = clamp(core + crossSpark * 0.32, 0.0, 1.0);
    gl_FragColor = vec4(vColor, shape * vAlpha * 0.9);
  }
`

export function StarfieldAndParticles({ isMobile = false }) {
  const matRef = useRef()
  const count = isMobile ? 220 : 420

  const geo = useMemo(() => {
    const rand = seeded(20270)
    const positions = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    const phases = new Float32Array(count)
    const speeds = new Float32Array(count)
    const colors = new Float32Array(count * 3)

    const palette = [
      new THREE.Color('#fffef5'), // cream white
      new THREE.Color('#ffe07a'), // golden yellow
      new THREE.Color('#ffc47d'), // warm peach gold
      new THREE.Color('#ffd0e0'), // pastel pink
      new THREE.Color('#ead8ff'), // soft lavender sparkle
    ]

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 34
      positions[i * 3 + 1] = (rand() - 0.5) * 18
      positions[i * 3 + 2] = 2 - rand() * 28

      sizes[i] = 1.1 + Math.pow(rand(), 1.9) * 2.8
      phases[i] = rand() * Math.PI * 2
      speeds[i] = 0.25 + rand() * 0.5

      const c = palette[Math.floor(rand() * palette.length)]
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }

    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1))
    g.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
    return g
  }, [count])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    }),
    []
  )

  useFrame((state) => {
    if (matRef.current) matRef.current.uniforms.uTime.value = state.clock.elapsedTime
  })

  return (
    <points geometry={geo} frustumCulled={false} name="golden-sparkles">
      <shaderMaterial
        ref={matRef}
        vertexShader={sparkleVertex}
        fragmentShader={sparkleFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </points>
  )
}
