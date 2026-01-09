let ctx = null
let masterGain = null
let reverb = null
let samples = []
let samplesLoaded = false

const scales = {
  pentatonic: [0, 2, 4, 7, 9],
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10]
}

let currentScale = 'pentatonic'
const baseFreq = 220

// Sample files to load (add your files here)
const sampleFiles = [
  'sounds/bowl1.mp3',
  'sounds/bowl2.mp3',
  'sounds/bowl3.mp3'
]

export async function init() {
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  masterGain = ctx.createGain()
  masterGain.gain.value = 0.5
  masterGain.connect(ctx.destination)
  createReverb()
  await loadSamples()
}

async function loadSamples() {
  for (const file of sampleFiles) {
    try {
      const response = await fetch(file)
      const arrayBuffer = await response.arrayBuffer()
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer)
      samples.push(audioBuffer)
    } catch (e) {
      console.log(`Could not load ${file}, using synth fallback`)
    }
  }
  samplesLoaded = samples.length > 0
}

function createReverb() {
  reverb = ctx.createConvolver()
  const len = ctx.sampleRate * 2
  const buf = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch)
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
    }
  }
  reverb.buffer = buf

  const reverbGain = ctx.createGain()
  reverbGain.gain.value = 0.4
  reverb.connect(reverbGain)
  reverbGain.connect(masterGain)
}

export function setScale(s) {
  if (scales[s]) currentScale = s
}

export function resume() {
  if (ctx && ctx.state === 'suspended') ctx.resume()
}

export function playCollision(radiusA, radiusB, force) {
  if (!ctx) return

  const vol = Math.min(0.5, Math.max(0.1, force / 12))

  if (samplesLoaded) {
    playSample(radiusA, vol, 0)
    playSample(radiusB, vol, 0.03)
  } else {
    // fallback to synth
    const freqA = radiusToFreq(radiusA)
    const freqB = radiusToFreq(radiusB)
    playSynth(freqA, vol, 0)
    playSynth(freqB, vol, 0.03)
  }
}

function playSample(radius, vol, delay) {
  const sample = samples[Math.floor(Math.random() * samples.length)]
  const source = ctx.createBufferSource()
  const gain = ctx.createGain()

  source.buffer = sample

  // pitch based on size: smaller = higher (faster playback)
  const minR = 10, maxR = 150
  const normalized = 1 - Math.min(1, Math.max(0, (radius - minR) / (maxR - minR)))
  source.playbackRate.value = 0.6 + normalized * 1.2 // 0.6 to 1.8

  const start = ctx.currentTime + delay
  gain.gain.setValueAtTime(vol, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + 2)

  source.connect(gain)
  gain.connect(masterGain)
  gain.connect(reverb)

  source.start(start)
}

function radiusToFreq(radius) {
  const scale = scales[currentScale]
  const minR = 10, maxR = 150
  const normalized = 1 - Math.min(1, Math.max(0, (radius - minR) / (maxR - minR)))
  const noteRange = scale.length * 3
  const noteIdx = Math.floor(normalized * noteRange)
  const octave = Math.floor(noteIdx / scale.length)
  const scaleIdx = noteIdx % scale.length
  const semitone = scale[scaleIdx] + octave * 12
  return baseFreq * Math.pow(2, semitone / 12)
}

function playSynth(freq, vol, delay) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  const start = ctx.currentTime + delay
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(vol * 0.3, start + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.001, start + 0.8)
  osc.connect(gain)
  gain.connect(masterGain)
  gain.connect(reverb)
  osc.start(start)
  osc.stop(start + 0.8)
}
