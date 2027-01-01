import reaction from './reaction.wav?inline'
import lift from './lift.wav?inline'
import thud from './thud.wav?inline'

const clips = { reaction, lift, thud }
type Effect = keyof typeof clips
const buffers = new Map<Effect, Promise<AudioBuffer>>()
let context: AudioContext | undefined

// Unlock audio during the pointer gesture, before the first physics update.
export function enableSounds() {
  if (!window.AudioContext) return
  if (!context) {
    const audio = new AudioContext()
    context = audio
    for (const name of Object.keys(clips) as Effect[]) {
      const buffer = fetch(clips[name])
        .then((response) => response.arrayBuffer())
        .then((bytes) => audio.decodeAudioData(bytes))
      buffers.set(name, buffer)
      buffer.catch(() => buffers.delete(name))
    }
  }
  if (context.state !== 'running') void context.resume().catch(() => {})
}

export async function playSound(name: Effect, volume = 0.65, pitch = 1) {
  const audio = context
  const buffer = await buffers.get(name)?.catch(() => undefined)
  if (!audio || !buffer || audio.state !== 'running') return
  const source = audio.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = pitch * (0.97 + Math.random() * 0.09)
  const gain = audio.createGain()
  gain.gain.value = volume
  source.connect(gain).connect(audio.destination)
  source.start()
}
