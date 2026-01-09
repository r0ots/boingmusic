import { randomObjectColor } from './themes.js'

const { Engine, World, Bodies, Body, Events, Mouse, MouseConstraint } = Matter

let engine, world, mouseConstraint
let bodies = []
let onCollision = null

const config = {
  stream: 0.1,
  bounce: 1,
  minRadius: 15,
  maxRadius: 100,
  count: 50
}

export function init(canvas) {
  engine = Engine.create()
  engine.gravity.y = 0 // top-down view, no gravity
  engine.gravity.x = 0
  world = engine.world

  // top and bottom walls only (pebbles wrap left/right)
  const w = canvas.width, h = canvas.height, t = 50
  const walls = [
    Bodies.rectangle(w/2, -t/2, w * 3, t, { isStatic: true }),
    Bodies.rectangle(w/2, h + t/2, w * 3, t, { isStatic: true })
  ]
  World.add(world, walls)

  // mouse
  const mouse = Mouse.create(canvas)
  mouseConstraint = MouseConstraint.create(engine, {
    mouse,
    constraint: { stiffness: 0.2, render: { visible: false } }
  })
  World.add(world, mouseConstraint)

  // collision events (ignore wall collisions and off-screen)
  Events.on(engine, 'collisionStart', e => {
    for (const pair of e.pairs) {
      if (pair.bodyA.isStatic || pair.bodyB.isStatic) continue
      // ignore off-screen collisions
      if (pair.bodyA.position.x < 0 || pair.bodyB.position.x < 0) continue
      if (onCollision) onCollision(pair)
    }
  })

  spawnInitial()
}

export function setCollisionHandler(fn) {
  onCollision = fn
}

export function update(time) {
  const canvas = document.getElementById('canvas')

  for (const body of bodies) {
    // stream force - flows right with slight vertical wobble
    const streamForce = config.stream * 0.0003
    const wobble = Math.sin(time * 2 + body.position.y * 0.02) * streamForce * 0.2
    Body.applyForce(body, body.position, { x: streamForce, y: wobble })

    // wrap around: if pebble exits right, respawn far left off-screen
    if (body.position.x > canvas.width + body.circleRadius * 2) {
      const newY = body.circleRadius + Math.random() * (canvas.height - body.circleRadius * 2)
      // spawn very far left with staggered X to avoid clustering
      const offsetX = -300 - Math.random() * 500
      Body.setPosition(body, { x: offsetX, y: newY })
      Body.setVelocity(body, { x: config.stream * 3, y: 0 })
    }
  }
  Engine.update(engine, 1000 / 60)
}

export function getBodies() {
  return bodies
}

export function getMouseConstraint() {
  return mouseConstraint
}

function randomRadius() {
  return config.minRadius + Math.random() * (config.maxRadius - config.minRadius)
}

function createBall(x, y, r) {
  const ball = Bodies.circle(x, y, r, {
    restitution: config.bounce,
    friction: 0.01,
    frictionAir: 0.001
  })
  ball.circleRadius = r
  ball.color = randomObjectColor()
  return ball
}

export function spawnAt(x, y) {
  const r = randomRadius()
  const ball = createBall(x, y, r)
  bodies.push(ball)
  World.add(world, ball)
  return ball
}

export function spawnInitial() {
  clearBodies()
  const canvas = document.getElementById('canvas')
  for (let i = 0; i < config.count; i++) {
    const r = randomRadius()
    const x = r + Math.random() * (canvas.width - r * 2)
    const y = r + Math.random() * (canvas.height - r * 2)
    const ball = spawnAt(x, y)
    // give initial random velocity
    Body.setVelocity(ball, {
      x: (Math.random() - 0.5) * 2,
      y: (Math.random() - 0.5) * 2
    })
  }
}

export function removeBody(body) {
  const idx = bodies.indexOf(body)
  if (idx > -1) {
    bodies.splice(idx, 1)
    World.remove(world, body)
  }
}

export function clearBodies() {
  for (const b of bodies) World.remove(world, b)
  bodies = []
}

export function setStream(s) {
  config.stream = s
}

export function setBounce(b) {
  config.bounce = b
  for (const body of bodies) body.restitution = b
}

export function setRadiusRange(min, max) {
  config.minRadius = min
  config.maxRadius = max
}

export function setCount(c) {
  const diff = c - bodies.length
  if (diff > 0) {
    const canvas = document.getElementById('canvas')
    for (let i = 0; i < diff; i++) {
      const r = randomRadius()
      const x = r + Math.random() * (canvas.width - r * 2)
      const y = r + Math.random() * (canvas.height - r * 2)
      spawnAt(x, y)
    }
  } else if (diff < 0) {
    for (let i = 0; i < -diff; i++) {
      if (bodies.length > 0) {
        const b = bodies[bodies.length - 1]
        removeBody(b)
      }
    }
  }
  config.count = c
}

export function getConfig() {
  return config
}
