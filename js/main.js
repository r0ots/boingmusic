import * as physics from './physics.js'
import * as audio from './audio.js'
import * as water from './water.js'
import * as interaction from './interaction.js'
import * as controls from './controls.js'

const canvas = document.getElementById('canvas')
const overlay = document.getElementById('overlay')
const ctx = overlay.getContext('2d')
let time = 0

function resize() {
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  overlay.width = window.innerWidth
  overlay.height = window.innerHeight
  water.resize()
}

async function init() {
  resize()
  window.addEventListener('resize', resize)

  water.init(canvas)
  physics.init(canvas)
  await audio.init()
  interaction.init(overlay) // Use overlay for mouse events
  controls.init()

  physics.setCollisionHandler(onCollision)

  requestAnimationFrame(loop)
}

function onCollision(pair) {
  const { bodyA, bodyB } = pair
  const radiusA = bodyA.circleRadius || 20
  const radiusB = bodyB.circleRadius || 20
  const force = pair.collision.depth || 1

  audio.playCollision(radiusA, radiusB, force)

  // Add ripple at collision point
  const cx = (bodyA.position.x + bodyB.position.x) / 2
  const cy = (bodyA.position.y + bodyB.position.y) / 2
  water.addRipple(cx, cy, force)
}

function loop() {
  time += 0.016

  physics.update(time)

  const bodies = physics.getBodies()

  // Update water simulation with body positions
  water.update(bodies)

  // Render water (WebGL)
  water.render(time)

  // Clear overlay and render pebbles (2D canvas)
  ctx.clearRect(0, 0, overlay.width, overlay.height)
  water.renderBodies(ctx, bodies, time)

  requestAnimationFrame(loop)
}

init()
