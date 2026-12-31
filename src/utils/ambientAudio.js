/**
 * Soft, dreamy, cheerful instrumental music-box + sunlit pad synthesized via Web Audio API.
 * Starts ONLY after explicit user click. Zero external audio files — never breaks if offline.
 */
class DreamyMusicEngine {
  constructor() {
    this.ctx = null
    this.master = null
    this.playing = false
    this.stepTimer = null
    this.step = 0
  }

  init() {
    if (this.ctx) return
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return

    this.ctx = new AudioCtx()
    this.master = this.ctx.createGain()
    this.master.gain.value = 0.0001
    this.master.connect(this.ctx.destination)

    // Warm sunlit lowpass filter
    this.padFilter = this.ctx.createBiquadFilter()
    this.padFilter.type = 'lowpass'
    this.padFilter.frequency.value = 880
    this.padFilter.Q.value = 0.8
    this.padFilter.connect(this.master)

    // Gentle warm Fmaj9 chord pad underneath the celesta melody
    const padFreqs = [174.61, 220.0, 261.63, 329.63]
    padFreqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = f
      osc.detune.value = idx % 2 === 0 ? 2.5 : -2.5
      const g = this.ctx.createGain()
      g.gain.value = idx === 0 ? 0.045 : 0.022
      osc.connect(g)
      g.connect(this.padFilter)
      osc.start()
    })
  }

  playCelestaNote(freq, duration = 1.6, volume = 0.055) {
    if (!this.ctx || !this.playing) return
    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const overtone = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = 'sine'
    osc.frequency.value = freq

    overtone.type = 'triangle'
    overtone.frequency.value = freq * 2
    const ovGain = this.ctx.createGain()
    ovGain.gain.value = 0.16

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(volume, now + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    osc.connect(gain)
    overtone.connect(ovGain)
    ovGain.connect(gain)
    gain.connect(this.master)

    osc.start(now)
    overtone.start(now)
    osc.stop(now + duration + 0.05)
    overtone.stop(now + duration + 0.05)
  }

  startMelody() {
    if (this.stepTimer) return
    // Cheerful dreamy lullaby / music-box sequence in F major
    const notes = [
      523.25, 659.25, 783.99, 659.25,
      698.46, 587.33, 523.25, 659.25,
      523.25, 659.25, 880.00, 783.99,
      698.46, 659.25, 587.33, 523.25,
    ]
    const playNext = () => {
      if (!this.playing) return
      const freq = notes[this.step % notes.length]
      this.playCelestaNote(freq, 1.9, 0.048)
      if (this.step % 4 === 0) {
        this.playCelestaNote(freq * 0.5, 2.8, 0.032)
      }
      this.step += 1
    }
    playNext()
    this.stepTimer = window.setInterval(playNext, 620)
  }

  stopMelody() {
    if (this.stepTimer) {
      window.clearInterval(this.stepTimer)
      this.stepTimer = null
    }
  }

  toggle() {
    try {
      if (!this.ctx) this.init()
      if (!this.ctx) return false
      if (this.ctx.state === 'suspended') {
        this.ctx.resume()
      }
      const now = this.ctx.currentTime
      if (this.playing) {
        this.master.gain.cancelScheduledValues(now)
        this.master.gain.setTargetAtTime(0.0001, now, 0.35)
        this.playing = false
        this.stopMelody()
      } else {
        this.playing = true
        this.master.gain.cancelScheduledValues(now)
        this.master.gain.setTargetAtTime(0.75, now, 0.65)
        this.startMelody()
      }
      return this.playing
    } catch {
      return false
    }
  }

  dispose() {
    this.stopMelody()
    if (this.ctx) {
      this.ctx.close().catch(() => {})
      this.ctx = null
    }
  }
}

export const ambientAudio = new DreamyMusicEngine()
