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

const wingVertex = /* glsl */ `
  uniform float uTime;
  uniform float uFlapSpeed;
  uniform float uPhase;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float span = clamp(abs(pos.x) / 0.85, 0.0, 1.0);
    pos.y += sin(uTime * uFlapSpeed + uPhase - 0.5) * 0.14 * span * span;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const wingFragment = /* glsl */ `
  uniform float uTime;
  uniform float uHueShift;
  uniform float uVisibility;
  varying vec2 vUv;

  float wingVeins(vec2 uv) {
    vec2 p = uv - vec2(0.0, 0.45);
    float ang = atan(p.y, p.x);
    float dist = length(p);
    float primary = pow(abs(sin(ang * 8.5 + dist * 4.2)), 20.0);
    return clamp(primary, 0.0, 1.0);
  }

  void main() {
    float r = clamp(vUv.x, 0.0, 1.0);

    // Warm, cheerful, dreamy palette: golden yellow -> peach -> pastel pink -> cream
    vec3 gold = vec3(1.0, 0.84, 0.48);
    vec3 pink = vec3(1.0, 0.68, 0.78);
    vec3 peach = vec3(1.0, 0.78, 0.66);
    vec3 cream = vec3(1.0, 0.97, 0.92);

    vec3 baseCol = mix(gold, pink, smoothstep(0.15, 0.85, uHueShift));
    vec3 col = mix(peach, baseCol, smoothstep(0.05, 0.68, r));
    col = mix(col, cream, smoothstep(0.68, 1.0, r) * 0.65);

    float veins = wingVeins(vUv);
    col = mix(col, cream, veins * 0.48);

    float rim = smoothstep(0.84, 0.99, r);
    col = mix(col, vec3(1.0, 0.98, 0.94), rim * 0.72);

    float alpha = mix(0.72, 0.96, rim * 0.4 + veins * 0.35) * uVisibility;
    if (alpha < 0.02) discard;

    gl_FragColor = vec4(col, alpha);
  }
`

function createButterflyWingGeometries() {
  const foreShape = new THREE.Shape()
  foreShape.moveTo(0, 0)
  foreShape.bezierCurveTo(0.18, 0.36, 0.64, 0.56, 0.86, 0.34)
  foreShape.bezierCurveTo(0.96, 0.22, 0.86, -0.02, 0.66, -0.1)
  foreShape.bezierCurveTo(0.45, -0.18, 0.16, -0.14, 0, -0.02)
  const foreGeo = new THREE.ShapeGeometry(foreShape, 16)
  const fPos = foreGeo.attributes.position
  const fUv = foreGeo.attributes.uv
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i)
    const y = fPos.getY(i)
    fPos.setZ(i, Math.sin(Math.max(0, x) * Math.PI * 1.1) * 0.04)
    fUv.setXY(i, x / 0.92, (y + 0.18) / 0.72)
  }
  foreGeo.computeVertexNormals()

  const hindShape = new THREE.Shape()
  hindShape.moveTo(0, -0.02)
  hindShape.bezierCurveTo(0.22, -0.02, 0.52, -0.12, 0.54, -0.34)
  hindShape.bezierCurveTo(0.56, -0.52, 0.36, -0.66, 0.18, -0.58)
  hindShape.bezierCurveTo(0.06, -0.52, 0.0, -0.28, 0, -0.02)
  const hindGeo = new THREE.ShapeGeometry(hindShape, 14)
  const hPos = hindGeo.attributes.position
  const hUv = hindGeo.attributes.uv
  for (let i = 0; i < hPos.count; i++) {
    const x = hPos.getX(i)
    const y = hPos.getY(i)
    hPos.setZ(i, Math.sin(Math.max(0, x) * Math.PI * 1.4) * 0.025)
    hUv.setXY(i, x / 0.58, (y + 0.66) / 0.68)
  }
  hindGeo.computeVertexNormals()

  const antCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, 0),
    new THREE.Vector3(0.05, 0.36, 0.04),
    new THREE.Vector3(0.11, 0.48, 0.08),
  ])
  const antennaGeo = new THREE.TubeGeometry(antCurve, 6, 0.008, 4, false)

  return { foreGeo, hindGeo, antennaGeo }
}

function Butterfly({
  sharedGeo,
  center,
  radiusX,
  radiusY,
  radiusZ,
  speed,
  flapSpeed,
  scale,
  phase,
  hueShift,
  verticalFreq,
  scrollProgressRef,
}) {
  const rootRef = useRef()
  const rightForeRef = useRef()
  const leftForeRef = useRef()
  const rightHindRef = useRef()
  const leftHindRef = useRef()
  const matRef = useRef()

  const tempPos = useMemo(() => new THREE.Vector3(), [])
  const nextPos = useMemo(() => new THREE.Vector3(), [])

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uFlapSpeed: { value: flapSpeed },
      uPhase: { value: phase },
      uHueShift: { value: hueShift },
      uVisibility: { value: 0.4 },
    }),
    [flapSpeed, phase, hueShift]
  )

  const samplePath = (t, target) => {
    // Organic non-mechanical multi-harmonic drift
    const a = t * speed + phase
    target.set(
      center[0] + Math.sin(a) * radiusX + Math.sin(a * 0.63 + 1.1) * radiusX * 0.3,
      center[1] + Math.sin(a * verticalFreq + phase * 1.3) * radiusY + Math.cos(a * 0.47) * 0.4,
      center[2] + Math.cos(a * 0.85) * radiusZ
    )
  }

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const root = rootRef.current
    if (!root) return

    const p = scrollProgressRef?.current ?? 0
    // Butterflies emerge softly from Scene 1 -> flourish in Scene 2+
    const vis = THREE.MathUtils.smoothstep(p, 0.02, 0.22) * 0.82 + 0.18
    uniforms.uVisibility.value = vis
    uniforms.uTime.value = t

    samplePath(t, tempPos)
    samplePath(t + 0.09, nextPos)

    const flap = Math.sin(t * flapSpeed + phase + Math.sin(t * 0.8 + phase) * 0.4)
    const foreRot = flap * 1.05 + 0.14
    const hindRot = Math.sin(t * flapSpeed + phase - 0.3) * 0.9 + 0.1

    tempPos.y += -flap * 0.048 * scale
    root.position.copy(tempPos)
    root.lookAt(nextPos)
    root.rotateX(Math.PI * 0.36)

    if (rightForeRef.current) rightForeRef.current.rotation.y = -foreRot
    if (leftForeRef.current) leftForeRef.current.rotation.y = foreRot
    if (rightHindRef.current) rightHindRef.current.rotation.y = -hindRot
    if (leftHindRef.current) leftHindRef.current.rotation.y = hindRot
  })

  return (
    <group ref={rootRef} scale={scale}>
      <mesh position={[0, -0.08, 0]}>
        <capsuleGeometry args={[0.024, 0.34, 4, 6]} />
        <meshBasicMaterial color="#9e5a6b" transparent opacity={0.8} />
      </mesh>
      <mesh geometry={sharedGeo.antennaGeo}>
        <meshBasicMaterial color="#b47082" transparent opacity={0.7} />
      </mesh>
      <mesh geometry={sharedGeo.antennaGeo} scale={[-1, 1, 1]}>
        <meshBasicMaterial color="#b47082" transparent opacity={0.7} />
      </mesh>

      <group ref={rightForeRef} position={[0.02, 0.02, 0]}>
        <mesh geometry={sharedGeo.foreGeo}>
          <shaderMaterial
            ref={matRef}
            vertexShader={wingVertex}
            fragmentShader={wingFragment}
            uniforms={uniforms}
            transparent
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
      <group ref={leftForeRef} position={[-0.02, 0.02, 0]}>
        <mesh geometry={sharedGeo.foreGeo} scale={[-1, 1, 1]}>
          <shaderMaterial
            vertexShader={wingVertex}
            fragmentShader={wingFragment}
            uniforms={uniforms}
            transparent
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
      <group ref={rightHindRef} position={[0.018, -0.02, -0.01]}>
        <mesh geometry={sharedGeo.hindGeo}>
          <shaderMaterial
            vertexShader={wingVertex}
            fragmentShader={wingFragment}
            uniforms={uniforms}
            transparent
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
      <group ref={leftHindRef} position={[-0.018, -0.02, -0.01]}>
        <mesh geometry={sharedGeo.hindGeo} scale={[-1, 1, 1]}>
          <shaderMaterial
            vertexShader={wingVertex}
            fragmentShader={wingFragment}
            uniforms={uniforms}
            transparent
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  )
}

export function Butterflies({ isMobile = false, scrollProgressRef }) {
  const sharedGeo = useMemo(() => createButterflyWingGeometries(), [])

  const flock = useMemo(() => {
    const rand = seeded(20277)
    const count = isMobile ? 9 : 16
    return Array.from({ length: count }, (_, i) => ({
      id: `bf-${i}`,
      center: [(rand() - 0.5) * 14, (rand() - 0.5) * 6.5, -2 - rand() * 14],
      radiusX: 2.2 + rand() * 4.4,
      radiusY: 1.0 + rand() * 2.0,
      radiusZ: 1.6 + rand() * 3.0,
      speed: 0.16 + rand() * 0.18,
      flapSpeed: 5.2 + rand() * 2.6,
      scale: i < 3 ? 0.62 + rand() * 0.2 : 0.36 + rand() * 0.32,
      phase: rand() * Math.PI * 2,
      hueShift: rand(),
      verticalFreq: 1.1 + rand() * 0.85,
    }))
  }, [isMobile])

  return (
    <group name="butterflies">
      {flock.map((b) => (
        <Butterfly key={b.id} {...b} sharedGeo={sharedGeo} scrollProgressRef={scrollProgressRef} />
      ))}
    </group>
  )
}
