import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const vertexShader = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(worldPos.xyz);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;
  varying vec3 vWorldDir;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.02 + vec3(1.5, -1.1, 0.8);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    float p = clamp(uProgress, 0.0, 1.0);

    // Scene 1: Radiant Golden-Yellow & Warm Orange Sky
    vec3 s1Top = vec3(1.0, 0.80, 0.34);
    vec3 s1Mid = vec3(1.0, 0.72, 0.42);
    vec3 s1Bot = vec3(1.0, 0.90, 0.72);

    // Scene 2-3: Soft Peach, Pastel Pink & Cream Magic
    vec3 s2Top = vec3(0.99, 0.76, 0.68);
    vec3 s2Mid = vec3(1.0, 0.82, 0.84);
    vec3 s2Bot = vec3(1.0, 0.95, 0.90);

    // Scene 4: Dreamy Pastel Peach & Soft Lavender
    vec3 s3Top = vec3(0.89, 0.80, 0.98);
    vec3 s3Mid = vec3(0.99, 0.83, 0.88);
    vec3 s3Bot = vec3(1.0, 0.93, 0.84);

    // Scene 5-6: Warm Peach, Pastel Pink & Golden Celebration
    vec3 s4Top = vec3(1.0, 0.74, 0.78);
    vec3 s4Mid = vec3(1.0, 0.84, 0.76);
    vec3 s4Bot = vec3(1.0, 0.94, 0.86);

    vec3 topCol, midCol, botCol;
    if (p < 0.33) {
      float t = smoothstep(0.0, 0.33, p);
      topCol = mix(s1Top, s2Top, t);
      midCol = mix(s1Mid, s2Mid, t);
      botCol = mix(s1Bot, s2Bot, t);
    } else if (p < 0.68) {
      float t = smoothstep(0.33, 0.68, p);
      topCol = mix(s2Top, s3Top, t);
      midCol = mix(s2Mid, s3Mid, t);
      botCol = mix(s2Bot, s3Bot, t);
    } else {
      float t = smoothstep(0.68, 1.0, p);
      topCol = mix(s3Top, s4Top, t);
      midCol = mix(s3Mid, s4Mid, t);
      botCol = mix(s3Bot, s4Bot, t);
    }

    vec3 col = mix(botCol, midCol, smoothstep(0.18, 0.56, y));
    col = mix(col, topCol, smoothstep(0.52, 0.92, y));

    // Soft glowing atmospheric sunlit wisps
    float n = fbm(dir * 2.4 + vec3(uTime * 0.012, uTime * 0.005, 0.0));
    col += vec3(1.0, 0.96, 0.88) * smoothstep(0.45, 0.88, n) * 0.16;

    // Warm radiant sun halo gliding subtly upward with scroll
    vec3 sunDir = normalize(vec3(0.0, 0.24 - p * 0.1, -1.0));
    float sunDot = max(dot(dir, sunDir), 0.0);
    col += vec3(1.0, 0.95, 0.78) * pow(sunDot, 5.0) * (0.42 - p * 0.12);
    col += vec3(1.0, 0.99, 0.92) * pow(sunDot, 28.0) * (0.55 - p * 0.2);

    gl_FragColor = vec4(col, 1.0);
  }
`

export function NightSky({ scrollProgressRef }) {
  const matRef = useRef()

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
    }),
    []
  )

  useFrame((state) => {
    if (!matRef.current) return
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime
    matRef.current.uniforms.uProgress.value = scrollProgressRef?.current ?? 0
  })

  return (
    <mesh name="golden-pastel-sky" scale={180} frustumCulled={false}>
      <sphereGeometry args={[1, 48, 32]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  )
}
