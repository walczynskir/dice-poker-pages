const radius = .195
const flatEdge = .5 - radius
const bevel = Array.from({ length: 5 }, (_, step) => flatEdge + radius * step / 4)
const divisions = [...bevel.map(value => -value).reverse(), ...bevel]
const pipRadius = .08
const pipSpacing = .221

// Each 2D face uses the same orientation as the CSS die.
const planes = [
  (u, v) => [u, v, .5],
  (u, v) => [.5, v, -u],
  (u, v) => [-u, v, -.5],
  (u, v) => [-.5, v, u],
  (u, v) => [u, -.5, v],
  (u, v) => [u, .5, -v],
]

function roundedPoint(point) {
  const core = point.map(value => Math.max(-flatEdge, Math.min(flatEdge, value)))
  const offset = point.map((value, axis) => value - core[axis])
  const length = Math.hypot(...offset)
  const normal = offset.map(value => value / length)
  return { position: core.map((value, axis) => value + radius * normal[axis]), normal }
}

function makeSurface(plane) {
  const points = divisions.map(v => divisions.map(u => roundedPoint(plane(u, v)).position))
  const patches = []
  for (let row = 1; row < divisions.length; row++) {
    for (let column = 1; column < divisions.length; column++) {
      const u = (divisions[column - 1] + divisions[column]) / 2
      const v = (divisions[row - 1] + divisions[row]) / 2
      patches.push({
        corners: [[row - 1, column - 1], [row - 1, column], [row, column], [row, column - 1]],
        normal: roundedPoint(plane(u, v)).normal,
      })
    }
  }
  return { points, patches }
}

const surfaces = planes.map(makeSurface)

function rgba(channels) {
  const [red, green, blue] = channels.map(value => Math.round(Math.min(255, Math.max(0, value))))
  return `rgb(${red} ${green} ${blue})`
}

function colorReader() {
  const sample = document.createElement('canvas')
  sample.width = sample.height = 1
  const context = sample.getContext('2d', { willReadFrequently: true })
  return color => {
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
    return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3))
  }
}

function materialFor(face, readColor) {
  const style = getComputedStyle(face)
  const ink = readColor(style.color)
  const darkInk = ink[0] + ink[1] + ink[2] < 384
  const body = readColor(style.backgroundColor)
    .map(value => darkInk ? .48 * value + .52 * 249 : value)
  return {
    shades: Array.from({ length: 64 }, (_, step) => {
      const light = step / 63
      const tone = darkInk ? .85 + .15 * light : .66 + .34 * light
      return rgba(body.map(value => value * tone + (darkInk ? 8 : 18) * light ** 6))
    }),
    pipCenter: rgba(ink.map(value => darkInk ? value * .13 + 4 : value * .94)),
    pipWall: rgba(ink.map(value => darkInk ? value * .35 + 9 : value * .75)),
  }
}

function project(matrix, [x, y, z], size) {
  return [
    size * (matrix.m11 * x + matrix.m21 * y + matrix.m31 * z) + matrix.m41,
    size * (matrix.m12 * x + matrix.m22 * y + matrix.m32 * z) + matrix.m42,
  ]
}

function drawBody(context, view, size, material) {
  for (const { points, patches } of surfaces) {
    const projected = points.map(row => row.map(point => project(view, point, size)))
    for (const { corners, normal: [x, y, z] } of patches) {
      const depth = view.m13 * x + view.m23 * y + view.m33 * z
      if (depth <= 0) continue
      const screenX = view.m11 * x + view.m21 * y + view.m31 * z
      const screenY = view.m12 * x + view.m22 * y + view.m32 * z
      const diffuse = Math.max(0, -.38 * screenX - .55 * screenY + .744 * depth)
      const reflection = Math.max(0, -.205 * screenX - .295 * screenY + .933 * depth)
      const light = .83 * diffuse + .29 * reflection ** 20
      const color = material.shades[Math.round(Math.min(light, 1) * 63)]
      const polygon = corners.map(([row, column]) => projected[row][column])
      context.beginPath()
      context.moveTo(...polygon[0])
      polygon.slice(1).forEach(point => context.lineTo(...point))
      context.closePath()
      context.fillStyle = context.strokeStyle = color
      context.fill()
      context.stroke()
    }
  }
}

function drawPips(context, view, size, values, pattern, material) {
  for (const [face, plane] of planes.entries()) {
    const [x, y, z] = plane(0, 0)
    if (view.m13 * x + view.m23 * y + view.m33 * z < .015) continue
    const [originX, originY] = project(view, plane(0, 0), size)
    const [uX, uY] = project(view, plane(1, 0), size)
    const [vX, vY] = project(view, plane(0, 1), size)

    context.save()
    context.transform(uX - originX, uY - originY, vX - originX, vY - originY, originX, originY)
    for (const position of pattern[values[face]]) {
      const pipX = ((position - 1) % 3 - 1) * pipSpacing
      const pipY = (Math.floor((position - 1) / 3) - 1) * pipSpacing
      const hollow = context.createRadialGradient(pipX - .014, pipY - .02, .014, pipX, pipY, pipRadius)
      hollow.addColorStop(0, material.pipCenter)
      hollow.addColorStop(.78, material.pipCenter)
      hollow.addColorStop(1, material.pipWall)
      context.beginPath()
      context.arc(pipX, pipY, pipRadius, 0, 2 * Math.PI)
      context.fillStyle = hollow
      context.fill()
      context.strokeStyle = 'rgb(255 255 255 / .18)'
      context.lineWidth = .013
      context.stroke()
    }
    context.restore()
  }
}

export function mountDiceRenderer(rack, buttons, pattern) {
  const dice = buttons.map(button => {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) return null
    canvas.className = 'die-render'
    canvas.setAttribute('aria-hidden', 'true')
    button.append(canvas)
    button.classList.add('die-has-renderer')
    return { button, canvas, context, cube: button.querySelector('.die-cube') }
  }).filter(Boolean)

  if (!dice.length || typeof DOMMatrixReadOnly === 'undefined') {
    dice.forEach(({ button }) => button.classList.remove('die-has-renderer'))
    return () => {}
  }

  const readColor = colorReader()
  let material
  let palette
  let frame

  function draw() {
    const activePalette = rack.closest('[data-gc-palette]')?.dataset.gcPalette
    if (!material || palette !== activePalette) {
      palette = activePalette
      material = materialFor(dice[0].cube.firstElementChild, readColor)
    }
    for (const die of dice) {
      const { button, canvas, context, cube } = die
      if (button.hidden || !cube.dataset.value) continue
      const size = cube.offsetWidth
      const area = canvas.clientWidth
      const pixels = Math.round(area * devicePixelRatio)
      const cubeStyle = getComputedStyle(cube).transform
      const key = `${palette}|${cube.dataset.value}|${size}|${pixels}|${cubeStyle}`
      if (die.key === key) continue
      die.key = key
      if (canvas.width !== pixels || canvas.height !== pixels) canvas.width = canvas.height = pixels
      context.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, pixels / 2, pixels / 2)
      context.clearRect(-area / 2, -area / 2, area, area)
      context.lineWidth = .5
      context.lineJoin = 'round'
      const camera = new DOMMatrixReadOnly(getComputedStyle(cube.parentElement).transform)
      const view = camera.multiply(new DOMMatrixReadOnly(cubeStyle))
      const values = Array.from(cube.children, face => Number(face.dataset.value))
      drawBody(context, view, size, material)
      drawPips(context, view, size, values, pattern, material)
    }
    if (!frame && rack.querySelector('[data-rolling]')) {
      frame = requestAnimationFrame(() => { frame = undefined; draw() })
    }
  }

  new ResizeObserver(draw).observe(rack)
  return draw
}
