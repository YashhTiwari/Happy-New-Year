import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createCloudTexture } from '../../utils/proceduralTextures'

function seeded(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

const cloudVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const cloudFragment = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uColorWarm;
  uniform vec3 uColorPink;
  uniform float uProgress;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a < 0.02) discard;
    vec3 tint = mix(uColorWarm, uColorPink, clamp(uProgress, 0.0, 1.0));
    vec3 col = mix(tint, vec3(1.0, 0.99, 0.96), smoothstep(0.35, 0.95, vUv.y));
    gl_FragColor = vec4(col, tex.a * uOpacity);
  }
`

function CloudPuff({ position, scale, rotationZ, texture, opacity, driftSpeed, phase, scrollProgressRef }) {
  const meshRef = useRef()

  const uniforms = useMemo(
    () => ({
      uMap: { value: texture },
      uColorWarm: { value: new THREE.Color('#ffe8bc') },
      uColorPink: { value: new THREE.Color('#ffdfe9') },
      uProgress: { value: 0 },
      uOpacity: { value: opacity },
    }),
    [texture, opacity]
  )

  useFrame((state) => {
    const m = meshRef.current
    if (!m) return
    const t = state.clock.elapsedTime
    uniforms.uProgress.value = scrollProgressRef?.current ?? 0
    m.position.x = position[0] + Math.sin(t * driftSpeed + phase) * 1.6
    m.position.y = position[1] + Math.cos(t * driftSpeed * 0.7 + phase) * 0.35
    m.rotation.z = rotationZ + Math.sin(t * 0.06 + phase) * 0.03
  })

  return (
    <mesh ref={meshRef} position={position} scale={[scale[0], scale[1], 1]} renderOrder={1}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial
        vertexShader={cloudVertex}
        fragmentShader={cloudFragment}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  )
}

export function VolumetricClouds({ isMobile = false, scrollProgressRef }) {
  const cloudTexA = useMemo(() => createCloudTexture(256, 77), [])
  const cloudTexB = useMemo(() => createCloudTexture(256, 193), [])

  useEffect(() => {
    return () => {
      cloudTexA.dispose()
      cloudTexB.dispose()
    }
  }, [cloudTexA, cloudTexB])

  const clouds = useMemo(() => {
    const rand = seeded(2027)
    const count = isMobile ? 10 : 18
    return Array.from({ length: count }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1
      return {
        id: `dream-cloud-${i}`,
        position: [
          side * (4 + rand() * 18) + (rand() - 0.5) * 6,
          -6.5 + rand() * 13.5,
          -14 - rand() * 24,
        ],
        scale: [14 + rand() * 16, 6 + rand() * 7],
        rotationZ: (rand() - 0.5) * 0.25,
        texture: i % 2 === 0 ? cloudTexA : cloudTexB,
        opacity: 0.28 + rand() * 0.22,
        driftSpeed: 0.04 + rand() * 0.05,
        phase: rand() * Math.PI * 2,
      }
    })
  }, [cloudTexA, cloudTexB, isMobile])

  return (
    <group name="dreamy-clouds">
      {clouds.map((c) => (
        <CloudPuff key={c.id} {...c} scrollProgressRef={scrollProgressRef} />
      ))}
    </group>
  )
}
