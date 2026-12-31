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

/**
 * Generates an organic faceted inverted-cone floating island rock geometry.
 * Fixed: clamps normY >= 0 before Math.pow to prevent NaN vertices.
 */
function createIslandRockGeometry(radius, depth, seed) {
  const rand = seeded(seed)
  const geo = new THREE.CylinderGeometry(radius, radius * 0.08, depth, 16, 7, false)
  const pos = geo.attributes.position
  const v = new THREE.Vector3()

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const normY = Math.max(0, Math.min(1, (v.y + depth / 2) / depth))
    const angle = Math.atan2(v.z, v.x)

    if (normY < 0.96) {
      const ridge =
        Math.sin(angle * 3 + seed) * 0.14 +
        Math.cos(angle * 5 - seed * 0.7) * 0.08 +
        Math.sin(normY * 9.0 + angle * 2.0) * 0.08
      const taper = Math.pow(normY, 0.58)
      const rScale = (0.86 + ridge + (rand() - 0.5) * 0.07) * (0.4 + 0.65 * taper)
      v.x *= rScale
      v.z *= rScale
      v.y += (rand() - 0.5) * 0.1 * (1 - normY * 0.5)
    } else {
      const radial = Math.sqrt(v.x * v.x + v.z * v.z) / Math.max(0.01, radius)
      v.y += (1 - radial * radial) * 0.22 + Math.sin(angle * 4 + seed) * 0.04
      v.x *= 0.96 + Math.sin(angle * 3 + seed) * 0.08
      v.z *= 0.96 + Math.cos(angle * 3 + seed) * 0.08
    }

    pos.setXYZ(i, v.x, v.y, v.z)
  }

  geo.translate(0, -depth / 2, 0)
  geo.computeVertexNormals()
  return geo
}

function createTopCapGeometry(radius, seed) {
  const geo = new THREE.CylinderGeometry(radius * 1.03, radius * 0.92, 0.28, 16, 1)
  const pos = geo.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const angle = Math.atan2(v.z, v.x)
    const wave = 1 + Math.sin(angle * 3 + seed) * 0.08 + Math.cos(angle * 5 - seed) * 0.04
    v.x *= wave
    v.z *= wave
    if (v.y > 0) {
      const radial = Math.sqrt(v.x * v.x + v.z * v.z) / Math.max(0.01, radius)
      v.y += (1 - radial * radial) * 0.24
    }
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  geo.translate(0, 0.02, 0)
  geo.computeVertexNormals()
  return geo
}

/**
 * Luminous twisted spirit tree with delicate layered blossom clusters.
 */
function SpiritTree({ position, scale = 1, seed = 11 }) {
  const { trunkGeo, branches, blossoms } = useMemo(() => {
    const rand = seeded(seed)
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3((rand() - 0.5) * 0.3, 0.85, (rand() - 0.5) * 0.25),
      new THREE.Vector3((rand() - 0.5) * 0.55, 1.75, (rand() - 0.5) * 0.45),
      new THREE.Vector3((rand() - 0.5) * 0.65, 2.55, (rand() - 0.5) * 0.5),
    ])
    const trunk = new THREE.TubeGeometry(curve, 16, 0.1, 7, false)

    const branchList = []
    const blossomList = []
    const tip = curve.getPoint(1)
    const mid = curve.getPoint(0.66)

    for (let i = 0; i < 4; i++) {
      const origin = i < 2 ? mid : tip
      const ang = (i / 4) * Math.PI * 2 + rand() * 0.9
      const reach = 0.65 + rand() * 0.55
      const end = new THREE.Vector3(
        origin.x + Math.cos(ang) * reach,
        origin.y + 0.42 + rand() * 0.52,
        origin.z + Math.sin(ang) * reach
      )
      const ctrl = origin.clone().lerp(end, 0.5)
      ctrl.y += 0.22
      const bCurve = new THREE.CatmullRomCurve3([origin, ctrl, end])
      branchList.push(new THREE.TubeGeometry(bCurve, 8, 0.038, 5, false))

      const count = 6 + Math.floor(rand() * 3)
      for (let b = 0; b < count; b++) {
        blossomList.push({
          pos: [
            end.x + (rand() - 0.5) * 0.62,
            end.y + (rand() - 0.5) * 0.26,
            end.z + (rand() - 0.5) * 0.62,
          ],
          scale: [0.16 + rand() * 0.14, 0.1 + rand() * 0.08, 0.16 + rand() * 0.14],
          tint: b % 2 === 0 ? '#cbbaff' : '#ece7ff',
          emissive: b % 3 === 0 ? '#8c72e8' : '#6f59c4',
        })
      }
    }

    for (let c = 0; c < 8; c++) {
      blossomList.push({
        pos: [
          tip.x + (rand() - 0.5) * 0.88,
          tip.y + 0.35 + rand() * 0.45,
          tip.z + (rand() - 0.5) * 0.88,
        ],
        scale: [0.18 + rand() * 0.16, 0.12 + rand() * 0.09, 0.18 + rand() * 0.16],
        tint: '#ded3ff',
        emissive: '#8168d9',
      })
    }

    return { trunkGeo: trunk, branches: branchList, blossoms: blossomList }
  }, [seed])

  return (
    <group position={position} scale={scale}>
      <mesh geometry={trunkGeo}>
        <meshStandardMaterial color="#342d59" roughness={0.78} metalness={0.12} />
      </mesh>
      {branches.map((g, i) => (
        <mesh key={`b-${i}`} geometry={g}>
          <meshStandardMaterial color="#3b3266" roughness={0.78} metalness={0.1} />
        </mesh>
      ))}
      {blossoms.map((b, i) => (
        <mesh key={`bl-${i}`} position={b.pos} scale={b.scale}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial
            color={b.tint}
            emissive={b.emissive}
            emissiveIntensity={0.72}
            roughness={0.55}
            transparent
            opacity={0.86}
          />
        </mesh>
      ))}
    </group>
  )
}

function CrystalCluster({ position, scale = 1, seed = 31 }) {
  const shards = useMemo(() => {
    const rand = seeded(seed)
    return Array.from({ length: 4 }, (_, i) => ({
      pos: [(rand() - 0.5) * 0.42, 0.25 + rand() * 0.25, (rand() - 0.5) * 0.42],
      rot: [(rand() - 0.5) * 0.55, rand() * Math.PI, (rand() - 0.5) * 0.55],
      r: 0.08 + rand() * 0.09,
      color: i % 2 === 0 ? '#e6e0ff' : '#b299ff',
    }))
  }, [seed])

  return (
    <group position={position} scale={scale}>
      {shards.map((s, i) => (
        <mesh key={i} position={s.pos} rotation={s.rot}>
          <octahedronGeometry args={[s.r, 0]} />
          <meshStandardMaterial
            color={s.color}
            emissive={i % 2 === 0 ? '#bca4ff' : '#856ee8'}
            emissiveIntensity={1.35}
            roughness={0.2}
            metalness={0.35}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  )
}

function FloatingIsland({
  position,
  radius = 2.6,
  depth = 3.8,
  seed = 1,
  hasTree = true,
  treeScale = 1,
  crystalCount = 2,
  bobAmp = 0.28,
  bobSpeed = 0.42,
  phase = 0,
  pebbleCount = 4,
}) {
  const groupRef = useRef()

  const rockGeo = useMemo(() => createIslandRockGeometry(radius, depth, seed), [radius, depth, seed])
  const capGeo = useMemo(() => createTopCapGeometry(radius, seed), [radius, seed])

  const crystals = useMemo(() => {
    const rand = seeded(seed + 101)
    return Array.from({ length: crystalCount }, (_, i) => {
      const ang = (i / Math.max(1, crystalCount)) * Math.PI * 2 + rand() * 1.4
      const dist = radius * (0.35 + rand() * 0.35)
      return {
        pos: [Math.cos(ang) * dist, 0.14, Math.sin(ang) * dist],
        scale: 0.72 + rand() * 0.65,
        seed: seed + i * 19,
      }
    })
  }, [crystalCount, radius, seed])

  const pebbles = useMemo(() => {
    const rand = seeded(seed + 303)
    return Array.from({ length: pebbleCount }, (_, i) => {
      const ang = rand() * Math.PI * 2
      const dist = radius * (1.1 + rand() * 0.55)
      return {
        pos: [Math.cos(ang) * dist, -depth * (0.2 + rand() * 0.62), Math.sin(ang) * dist],
        scale: 0.12 + rand() * 0.22,
        rot: [rand() * Math.PI, rand() * Math.PI, rand() * Math.PI],
      }
    })
  }, [pebbleCount, radius, depth, seed])

  const hangingGlow = useMemo(() => {
    const rand = seeded(seed + 505)
    return Array.from({ length: 3 }, (_, i) => {
      const ang = (i / 3) * Math.PI * 2 + rand()
      const dist = radius * 0.72
      return {
        pos: [Math.cos(ang) * dist, -0.35 - rand() * 0.6, Math.sin(ang) * dist],
        len: 0.7 + rand() * 0.9,
      }
    })
  }, [radius, seed])

  useFrame((state) => {
    const g = groupRef.current
    if (!g) return
    const t = state.clock.elapsedTime
    g.position.y = position[1] + Math.sin(t * bobSpeed + phase) * bobAmp
    g.rotation.z = Math.sin(t * bobSpeed * 0.55 + phase) * 0.018
    g.rotation.y = Math.sin(t * bobSpeed * 0.3 + phase) * 0.04
  })

  return (
    <group ref={groupRef} position={position} name={`floating-island-${seed}`}>
      {/* Richly shaded twilight slate rock (catches moonlight facets instead of flat black) */}
      <mesh geometry={rockGeo} receiveShadow castShadow>
        <meshStandardMaterial
          color="#302b54"
          emissive="#100d24"
          emissiveIntensity={0.35}
          roughness={0.82}
          metalness={0.18}
          flatShading
        />
      </mesh>

      {/* Soft lavender-blue moonlit moss cap */}
      <mesh geometry={capGeo} receiveShadow>
        <meshStandardMaterial
          color="#463d78"
          emissive="#211b47"
          emissiveIntensity={0.45}
          roughness={0.78}
          metalness={0.08}
        />
      </mesh>

      {/* Delicate glowing root tendrils */}
      {hangingGlow.map((h, i) => (
        <mesh key={`v-${i}`} position={h.pos}>
          <cylinderGeometry args={[0.012, 0.004, h.len, 5]} />
          <meshBasicMaterial color="#b9a4ff" transparent opacity={0.5} />
        </mesh>
      ))}

      {/* Luminous moon-crystal clusters */}
      {crystals.map((c, i) => (
        <CrystalCluster key={`c-${i}`} position={c.pos} scale={c.scale} seed={c.seed} />
      ))}

      {hasTree && <SpiritTree position={[-radius * 0.16, 0.16, 0.1]} scale={treeScale} seed={seed + 7} />}

      {/* Subtle orbiting moonlit stone fragments */}
      {pebbles.map((p, i) => (
        <mesh key={`p-${i}`} position={p.pos} scale={p.scale} rotation={p.rot}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#342e5c" roughness={0.82} flatShading />
        </mesh>
      ))}
    </group>
  )
}

export function FloatingIslands({ isMobile = false }) {
  const islands = useMemo(() => {
    const base = [
      {
        position: [-9.2, -1.9, -11.5],
        radius: 3.0,
        depth: 4.8,
        seed: 11,
        hasTree: true,
        treeScale: 1.08,
        crystalCount: 3,
        bobAmp: 0.34,
        bobSpeed: 0.38,
        phase: 0.4,
        pebbleCount: 5,
      },
      {
        position: [9.8, -1.5, -15.8],
        radius: 2.75,
        depth: 4.3,
        seed: 23,
        hasTree: true,
        treeScale: 0.92,
        crystalCount: 3,
        bobAmp: 0.28,
        bobSpeed: 0.44,
        phase: 1.9,
        pebbleCount: 4,
      },
      {
        position: [0.4, -5.0, -18.5],
        radius: 1.85,
        depth: 3.1,
        seed: 37,
        hasTree: false,
        crystalCount: 2,
        bobAmp: 0.22,
        bobSpeed: 0.52,
        phase: 3.1,
        pebbleCount: 3,
      },
      {
        position: [-19.5, 1.4, -32.0],
        radius: 4.0,
        depth: 6.2,
        seed: 49,
        hasTree: true,
        treeScale: 1.25,
        crystalCount: 2,
        bobAmp: 0.4,
        bobSpeed: 0.26,
        phase: 0.9,
        pebbleCount: 3,
      },
      {
        position: [19.8, 2.2, -35.5],
        radius: 3.7,
        depth: 5.8,
        seed: 61,
        hasTree: true,
        treeScale: 1.15,
        crystalCount: 2,
        bobAmp: 0.36,
        bobSpeed: 0.3,
        phase: 2.6,
        pebbleCount: 3,
      },
    ]

    if (!isMobile) {
      base.push(
        {
          position: [-12.2, -4.6, -28.0],
          radius: 1.5,
          depth: 2.9,
          seed: 73,
          hasTree: false,
          crystalCount: 2,
          bobAmp: 0.24,
          bobSpeed: 0.48,
          phase: 4.2,
          pebbleCount: 2,
        },
        {
          position: [12.8, 3.6, -24.5],
          radius: 1.35,
          depth: 2.4,
          seed: 89,
          hasTree: false,
          crystalCount: 1,
          bobAmp: 0.26,
          bobSpeed: 0.56,
          phase: 5.1,
          pebbleCount: 2,
        }
      )
    }

    return base
  }, [isMobile])

  return (
    <group name="floating-islands">
      {islands.map((island) => (
        <FloatingIsland key={island.seed} {...island} />
      ))}
    </group>
  )
}
