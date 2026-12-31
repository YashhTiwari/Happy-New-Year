import { NightSky } from './NightSky'
import { VolumetricClouds } from './VolumetricClouds'
import { StarfieldAndParticles } from './StarfieldAndParticles'
import { Butterflies } from './Butterflies'

export function Experience({ scrollProgressRef, isMobile }) {
  return (
    <>
      <color attach="background" args={['#ffd98a']} />
      <ambientLight intensity={1.2} color="#fff5e6" />

      <NightSky scrollProgressRef={scrollProgressRef} />
      <VolumetricClouds isMobile={isMobile} scrollProgressRef={scrollProgressRef} />
      <StarfieldAndParticles isMobile={isMobile} />
      <Butterflies isMobile={isMobile} scrollProgressRef={scrollProgressRef} />
    </>
  )
}
