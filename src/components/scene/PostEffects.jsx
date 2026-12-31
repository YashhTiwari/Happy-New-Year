import { EffectComposer, Bloom, Vignette, DepthOfField, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'

export function PostEffects({ isMobile = false }) {
  return (
    <EffectComposer multisampling={isMobile ? 0 : 2}>
      {/* Selective crisp bloom: moon rim, stars, glowing veins, and crystals shimmer cleanly */}
      <Bloom
        mipmapBlur
        luminanceThreshold={0.88}
        intensity={isMobile ? 0.42 : 0.52}
        radius={0.62}
      />

      {/* Whisper-subtle depth of field on desktop keeping stars & hero butterfly razor sharp */}
      {!isMobile && (
        <DepthOfField
          focusDistance={0.04}
          focalLength={0.08}
          bokehScale={0.6}
          height={360}
        />
      )}

      {/* Soft cinematic midnight vignette */}
      <Vignette eskil={false} offset={0.26} darkness={0.66} />

      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}
