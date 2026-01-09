import * as webgl from './webgl.js'

let canvas, ctx
let useWebGL = false

export function init(canvasEl) {
  canvas = canvasEl

  // Try WebGL first
  useWebGL = webgl.init(canvasEl)

  if (!useWebGL) {
    // Fallback to 2D canvas
    ctx = canvasEl.getContext('2d')
    console.log('Using Canvas 2D fallback')
  } else {
    console.log('Using WebGL water simulation')
  }
}

export function resize() {
  if (useWebGL) {
    webgl.resize()
  }
}

export function addRipple(x, y, force) {
  if (useWebGL) {
    webgl.addImpulse(x, y, Math.max(force, 3) * 2)
  }
}

export function update(bodies) {
  if (useWebGL) {
    webgl.simulateWaves(bodies, 0.99) // less damping = longer waves
  }
}

export function render(time) {
  if (useWebGL) {
    webgl.render(time)
  } else {
    renderFallback(time)
  }
}

// 2D canvas fallback (simplified version)
function renderFallback(time) {
  const w = canvas.width
  const h = canvas.height

  // Simple gradient background
  const grad = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, Math.max(w, h) * 0.7)
  grad.addColorStop(0, 'rgba(65, 85, 90, 1)')
  grad.addColorStop(1, 'rgba(30, 48, 55, 1)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, w, h)
}

export function renderBodies(ctx2d, bodies, time) {
  // If using WebGL, we need a 2D context for pebbles
  // This is called from main.js with a separate overlay canvas or the same canvas

  for (const body of bodies) {
    const { x, y } = body.position
    const r = body.circleRadius
    const angle = body.angle || 0

    const seed = body.id || 0
    const stretch = 0.7 + (seed % 30) / 100
    const rotation = (seed % 628) / 100

    ctx2d.save()
    ctx2d.translate(x, y)
    ctx2d.rotate(rotation + angle * 0.3)

    // Soft shadow
    ctx2d.beginPath()
    ctx2d.ellipse(2, 3, r * 0.92, r * stretch * 0.92, 0, 0, Math.PI * 2)
    ctx2d.fillStyle = 'rgba(0, 0, 0, 0.15)'
    ctx2d.fill()

    // Pebble body
    ctx2d.beginPath()
    ctx2d.ellipse(0, 0, r, r * stretch, 0, 0, Math.PI * 2)
    ctx2d.fillStyle = body.color
    ctx2d.fill()

    // Edge
    ctx2d.strokeStyle = darken(body.color, 12)
    ctx2d.lineWidth = 1.5
    ctx2d.stroke()

    // Subtle highlight
    ctx2d.globalAlpha = 0.08
    ctx2d.beginPath()
    ctx2d.ellipse(-r * 0.2, -r * stretch * 0.15, r * 0.5, r * stretch * 0.3, 0.3, 0, Math.PI * 2)
    ctx2d.fillStyle = '#fff'
    ctx2d.fill()

    ctx2d.restore()
  }
}

function darken(hsl, amt) {
  const match = hsl.match(/hsl\(([^,]+),\s*([^%]+)%,\s*([^%]+)%\)/)
  if (!match) return hsl
  const h = match[1], s = match[2], l = Math.max(0, parseFloat(match[3]) - amt)
  return `hsl(${h}, ${s}%, ${l}%)`
}
