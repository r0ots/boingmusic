import * as physics from './physics.js'
import * as audio from './audio.js'

const defaults = {
  count: 50,
  minRadius: 15,
  maxRadius: 100,
  stream: 10,
  bounce: 100,
  scale: 'pentatonic'
}

export function init() {
  const toggle = document.getElementById('toggle-panel')
  const panel = document.getElementById('controls')

  toggle.addEventListener('click', () => {
    panel.classList.toggle('hidden')
  })

  // sliders
  bind('count', v => {
    physics.setCount(v)
    return v
  })

  bind('min-radius', v => {
    physics.setRadiusRange(v, getVal('max-radius'))
    return v
  })

  bind('max-radius', v => {
    physics.setRadiusRange(getVal('min-radius'), v)
    return v
  })

  bind('stream', v => {
    physics.setStream(v / 100)
    return (v / 100).toFixed(2)
  })

  bind('bounce', v => {
    physics.setBounce(v / 100)
    return (v / 100).toFixed(2)
  })

  // scale dropdown
  const scaleEl = document.getElementById('scale')
  scaleEl.addEventListener('change', () => {
    audio.setScale(scaleEl.value)
  })

  // buttons
  document.getElementById('reset').addEventListener('click', () => {
    setVal('count', defaults.count)
    setVal('min-radius', defaults.minRadius)
    setVal('max-radius', defaults.maxRadius)
    setVal('stream', defaults.stream)
    setVal('bounce', defaults.bounce)
    scaleEl.value = defaults.scale
    audio.setScale(defaults.scale)
    physics.spawnInitial()
  })

  document.getElementById('clear').addEventListener('click', () => {
    physics.clearBodies()
  })
}

function bind(id, transform) {
  const input = document.getElementById(id)
  const display = document.getElementById(id + '-val')

  const update = () => {
    const v = parseInt(input.value)
    display.textContent = transform(v)
  }

  input.addEventListener('input', update)
  update()
}

function getVal(id) {
  return parseInt(document.getElementById(id).value)
}

function setVal(id, val) {
  const input = document.getElementById(id)
  input.value = val
  input.dispatchEvent(new Event('input'))
}
