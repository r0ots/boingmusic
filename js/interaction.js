import * as physics from './physics.js'
import * as audio from './audio.js'
import * as water from './water.js'

let canvas, lastTap = 0

export function init(canvasEl) {
  canvas = canvasEl

  canvas.addEventListener('click', onClick)
  canvas.addEventListener('contextmenu', onRightClick)
  canvas.addEventListener('touchend', onTouchEnd)
  canvas.addEventListener('mousedown', onMouseDown)
}

function onClick(e) {
  audio.resume()

  // Always create a ripple on click for testing
  water.addRipple(e.clientX, e.clientY, 5)

  // don't spawn if dragging
  const mc = physics.getMouseConstraint()
  if (mc.body) return

  physics.spawnAt(e.clientX, e.clientY)
}

function onRightClick(e) {
  e.preventDefault()
  const body = getBodyAt(e.clientX, e.clientY)
  if (body) physics.removeBody(body)
}

function onTouchEnd(e) {
  audio.resume()
  const now = Date.now()
  // double tap to remove
  if (now - lastTap < 300) {
    const touch = e.changedTouches[0]
    const body = getBodyAt(touch.clientX, touch.clientY)
    if (body) physics.removeBody(body)
  }
  lastTap = now
}

function onMouseDown() {
  audio.resume()
}

function getBodyAt(x, y) {
  for (const body of physics.getBodies()) {
    const dx = body.position.x - x
    const dy = body.position.y - y
    if (Math.sqrt(dx*dx + dy*dy) < body.circleRadius) {
      return body
    }
  }
  return null
}
