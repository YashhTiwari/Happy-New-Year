import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createGlowTexture, createMoonTextures } from '../../utils/proceduralTextures'

const rimVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`

const rimFragment = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);
    float rim = pow(1.0 - ndotv, 3.4);
    vec3 col = mix(vec3(0.62, 0.54, 0.92), vec3(0.95, 0.96, 1.0), rim);
    gl_FragColor = vec4(col, rim * 0.58);
  }
`

export function CelestialMoon({ position = [0, 9.5, -48], radius = 7.2 }) {
  const moonRef = useRef()
  const coronaRef = useRef()

  const { albedoMap, bumpMap } = useMemo(() => createMoonTextures(1024), [])
  const glowTex = useMemo(() => createGlowTexture(512), [])

  useEffect(() => {
    return () => {
      albedoMap.dispose()
      bumpMap.dispose()
      glowTex.dispose()
    }
  }, [albedoMap, bumpMap, glowTex])

  useFrame((state, delta) => {
    if (moonRef.current) {
      moonRef.current.rotation.y += delta * 0.01
    }
    if (coronaRef.current) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 0.4) * 0.02
      coronaRef.current.scale.set(radius * 4.6 * pulse, radius * 4.6 * pulse, 1)
    }
  })

  return (
    <group position={position} name="celestial-moon">
      {/* Core 3D Lunar Sphere with crisp craters & maria */}
      <mesh ref={moonRef} rotation={[0.14, -0.72, 0.06]}>
        <sphereGeometry args={[radius, 72, 72]} />
        <meshStandardMaterial
          map={albedoMap}
          bumpMap={bumpMap}
          bumpScale={0.28}
          roughness={0.88}
          metalness={0.02}
          emissive={new THREE.Color('#dfe2ff')}
          emissiveMap={albedoMap}
          emissiveIntensity={0.82}
          toneMapped={false}
        />
      </mesh>

      {/* Delicate FrontSide Fresnel rim hugging the moon limb (zero hard ring artifact) */}
      <mesh scale={1.015}>
        <sphereGeometry args={[radius, 48, 48]} />
        <shaderMaterial
          vertexShader={rimVertex}
          fragmentShader={rimFragment}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Seamless soft Gaussian inner corona sprite */}
      <sprite ref={coronaRef} scale={[radius * 4.6, radius * 4.6, 1]} renderOrder={0}>
        <spriteMaterial
          map={glowTex}
          color="#b9a8f5"
          transparent
          opacity={0.42}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </sprite>
    </group>
  )
}
