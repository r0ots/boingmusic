import { vertexShader, waveShader, renderShader } from './shaders.js'

let gl, canvas
let waveProgram, renderProgram
let quadBuffer
let heightTextures = [] // ping-pong textures
let framebuffers = []
let currentTexture = 0
let impulses = []
const MAX_IMPULSES = 10

export function init(canvasEl) {
  canvas = canvasEl
  gl = canvas.getContext('webgl', { preserveDrawingBuffer: true })

  if (!gl) {
    console.error('WebGL not supported')
    return false
  }

  // Enable float textures if available
  gl.getExtension('OES_texture_float')

  // Create shader programs
  waveProgram = createProgram(vertexShader, waveShader)
  renderProgram = createProgram(vertexShader, renderShader)

  // Create fullscreen quad
  quadBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1, 1, -1, -1, 1,
    -1, 1, 1, -1, 1, 1
  ]), gl.STATIC_DRAW)

  // Create ping-pong textures and framebuffers
  createHeightMapTextures()

  return true
}

function createProgram(vertSrc, fragSrc) {
  const vert = compileShader(gl.VERTEX_SHADER, vertSrc)
  const frag = compileShader(gl.FRAGMENT_SHADER, fragSrc)

  const program = gl.createProgram()
  gl.attachShader(program, vert)
  gl.attachShader(program, frag)
  gl.linkProgram(program)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program link error:', gl.getProgramInfoLog(program))
  }

  return program
}

function compileShader(type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('Shader compile error:', gl.getShaderInfoLog(shader))
  }

  return shader
}

function createHeightMapTextures() {
  const width = Math.floor(canvas.width / 4)
  const height = Math.floor(canvas.height / 4)

  // UNSIGNED_BYTE textures, encode values as 0.5 = zero
  for (let i = 0; i < 2; i++) {
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)

    // R = height (128 = 0), G = velocity (128 = 0)
    const data = new Uint8Array(width * height * 4)
    for (let j = 0; j < data.length; j += 4) {
      data[j] = 128     // height = 0
      data[j + 1] = 128 // velocity = 0
      data[j + 2] = 0
      data[j + 3] = 255
    }

    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    heightTextures.push(texture)

    const fb = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    framebuffers.push(fb)
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
}

export function resize() {
  if (!gl) return
  // Recreate textures on resize
  heightTextures.forEach(t => gl.deleteTexture(t))
  framebuffers.forEach(f => gl.deleteFramebuffer(f))
  heightTextures = []
  framebuffers = []
  createHeightMapTextures()
}

export function addImpulse(x, y, strength) {
  const texX = (x / canvas.width) * Math.floor(canvas.width / 4)
  const texY = ((canvas.height - y) / canvas.height) * Math.floor(canvas.height / 4)

  impulses.push({ x: texX, y: texY, strength })

  if (impulses.length > MAX_IMPULSES) {
    impulses.shift()
  }
}

export function simulateWaves(bodies, damping = 0.99) {
  const width = Math.floor(canvas.width / 4)
  const height = Math.floor(canvas.height / 4)

  gl.useProgram(waveProgram)

  // Ping-pong: read from current, write to next
  const nextTexture = (currentTexture + 1) % 2
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffers[nextTexture])
  gl.viewport(0, 0, width, height)

  // Uniforms
  gl.uniform2f(gl.getUniformLocation(waveProgram, 'u_resolution'), width, height)
  gl.uniform1f(gl.getUniformLocation(waveProgram, 'u_damping'), damping)

  // Bind current state texture
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, heightTextures[currentTexture])
  gl.uniform1i(gl.getUniformLocation(waveProgram, 'u_state'), 0)

  // Object data
  const objectData = []
  bodies.forEach(body => {
    const x = (body.position.x / canvas.width) * width
    const y = ((canvas.height - body.position.y) / canvas.height) * height
    const radius = (body.circleRadius / canvas.width) * width * 2.5
    const velocity = Math.sqrt(body.velocity.x ** 2 + body.velocity.y ** 2)
    objectData.push(x, y, radius, velocity)
  })
  while (objectData.length < 200) objectData.push(0)

  gl.uniform4fv(gl.getUniformLocation(waveProgram, 'u_objects'), objectData)
  gl.uniform1i(gl.getUniformLocation(waveProgram, 'u_objectCount'), Math.min(bodies.length, 50))

  // Impulses
  const impulseData = []
  impulses.forEach(imp => {
    impulseData.push(imp.x, imp.y, imp.strength, 0)
  })
  while (impulseData.length < 40) impulseData.push(0)

  gl.uniform4fv(gl.getUniformLocation(waveProgram, 'u_impulses'), impulseData)
  gl.uniform1i(gl.getUniformLocation(waveProgram, 'u_impulseCount'), impulses.length)

  impulses = []
  drawQuad(waveProgram)
  currentTexture = nextTexture
}

export function render(time) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.viewport(0, 0, canvas.width, canvas.height)

  gl.useProgram(renderProgram)

  // Bind height map
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, heightTextures[currentTexture])
  gl.uniform1i(gl.getUniformLocation(renderProgram, 'u_heightMap'), 0)

  gl.uniform2f(gl.getUniformLocation(renderProgram, 'u_resolution'),
    Math.floor(canvas.width / 4), Math.floor(canvas.height / 4))
  gl.uniform1f(gl.getUniformLocation(renderProgram, 'u_time'), time)

  drawQuad(renderProgram)
}

function drawQuad(program) {
  const posLoc = gl.getAttribLocation(program, 'a_position')
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer)
  gl.enableVertexAttribArray(posLoc)
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)
  gl.drawArrays(gl.TRIANGLES, 0, 6)
}

export function getContext() {
  return gl
}
