// Coordinates are fractions of the playing area, so the layout survives a resize.
const fiveDice = [
  { x: .16, y: .29, angle: -14 },
  { x: .33, y: .76, angle: 12 },
  { x: .50, y: .26, angle: -5 },
  { x: .69, y: .75, angle: 19 },
  { x: .84, y: .28, angle: -11 },
]
const sixDice = [
  { x: .18, y: .25, angle: -14 },
  { x: .20, y: .75, angle: 12 },
  { x: .50, y: .25, angle: -5 },
  { x: .50, y: .75, angle: 19 },
  { x: .82, y: .25, angle: -11 },
  { x: .80, y: .75, angle: 9 },
]

export function getInitialDiceLayout(count) {
  if (count === 5) return fiveDice.map(pose => ({ ...pose }))
  if (count === 6) return sixDice.map(pose => ({ ...pose }))
  throw new RangeError('The dice table supports five or six dice')
}

function between(random, min, max) {
  return min + random() * (max - min)
}

function randomAngle(random) {
  return between(random, -24, 24)
}

export function scatterDice(previous, stationary, random = Math.random) {
  for (let attempt = 0; attempt < 18; attempt++) {
    const layout = previous.map((pose, index) => stationary[index] ? pose : null)
    for (const [index, before] of previous.entries()) {
      if (stationary[index]) continue
      for (let sample = 0; sample < 30; sample++) {
        const x = between(random, .13, .87)
        const y = between(random, .24, .76)
        if (Math.hypot(x - before.x, (y - before.y) * .55) < .09) continue
        // Leave room for the corners of a turned die and for its touch target.
        if (layout.some(pose => pose && Math.abs(x - pose.x) < .21 && Math.abs(y - pose.y) < .46)) continue
        layout[index] = { x, y, angle: randomAngle(random) }
        break
      }
      if (layout[index] === null) break
    }
    if (layout.every(Boolean)) return layout
  }

  // Use the free spaces if held dice and the edges leave little room to scatter.
  const free = previous.filter((_, index) => !stationary[index])
  let slot = 0
  return previous.map((pose, index) => stationary[index]
    ? pose
    : { ...free[++slot % free.length], angle: randomAngle(random) })
}

function position(x, y) {
  return { left: `${100 * x}%`, top: `${100 * y}%` }
}

function cubeTransform(height, pitch, roll, heading) {
  const x = pitch * Math.PI / 180
  const y = roll * Math.PI / 180
  // Lift a tumbling cube by the distance its lowest corner projects below its resting base.
  const extension = Math.abs(Math.sin(x)) + Math.abs(Math.cos(x) * Math.sin(y))
    + Math.abs(Math.cos(x) * Math.cos(y)) - 1
  const lift = extension > 0 ? `calc(${height}px + var(--die-depth) * ${extension})` : `${height}px`
  return `translateZ(${lift}) rotateZ(${heading}deg) rotateX(${pitch}deg) rotateY(${roll}deg)`
}

export function placeDie(button, { x, y, angle }) {
  Object.assign(button.style, position(x, y))
  const heading = angle + 18
  button.style.setProperty('--die-heading', `${heading}deg`)
  button.querySelector('.die-cube').style.transform = cubeTransform(0, 0, 0, heading)
}

export function throwDie(button, pose, launch, index, count, speed) {
  const { x, y } = pose
  const angle = pose.angle + 18
  const spin = launch.direction * (index % 2 === 0 ? 1 : -1)
  const startX = launch.x + (index - (count - 1) / 2) * .034
  const startY = .93 + (index % 3) * .023
  const firstContact = {
    x: startX + (x - startX) * .68,
    y: y + (startY - y) * .33,
  }
  const pastX = Math.max(.11, Math.min(.89, x + (x - startX) * .08))
  const pastY = Math.max(.22, y - .045)
  const height = between(Math.random, 43, 73)
  const duration = Math.round(between(Math.random, 660, 805))
  const timing = { duration: duration / speed, delay: index * 21 / speed, fill: 'backwards' }
  const cube = button.querySelector('.die-cube')
  const shadow = button.querySelector('.die-shadow')
  button.dataset.rolling = ''

  const path = button.animate([
    { ...position(startX, startY), opacity: 0, easing: 'ease-out' },
    {
      ...position(startX + (firstContact.x - startX) * .28, startY + (firstContact.y - startY) * .28),
      opacity: 1, offset: .09, easing: 'cubic-bezier(.12,.49,.5,1)',
    },
    { ...position(firstContact.x, firstContact.y), opacity: 1, offset: .47, easing: 'ease-out' },
    { ...position(pastX, pastY), offset: .81, easing: 'ease-out' },
    { ...position(x, y) },
  ], timing)
  const tumble = cube.animate([
    { transform: cubeTransform(12, -145 * spin, -255, angle - 167 * spin) },
    { transform: cubeTransform(height, -68 * spin, -187, angle - 127 * spin), offset: .19, easing: 'ease-in' },
    { transform: cubeTransform(0, 51 * spin, -90, angle - 68 * spin), offset: .47, easing: 'ease-out' },
    { transform: cubeTransform(height * .32, 99 * spin, -63, angle - 45 * spin), offset: .58, easing: 'ease-in' },
    { transform: cubeTransform(0, 23 * spin, -28, angle + 15 * spin), offset: .72, easing: 'ease-out' },
    { transform: cubeTransform(height * .12, -9 * spin, -7, angle + 9 * spin), offset: .82, easing: 'ease-in-out' },
    { transform: cubeTransform(0, 0, 0, angle - 4 * spin), offset: .93, easing: 'ease-out' },
    { transform: cubeTransform(0, 0, 0, angle) },
  ], timing)
  shadow.animate([
    { opacity: 0, scale: '.68' },
    { opacity: .24, scale: '.84', offset: .26 },
    { opacity: .76, scale: '1', offset: .47 },
    { opacity: .42, scale: '.92', offset: .58 },
    { opacity: .84, scale: '1', offset: .72 },
    { opacity: .62, scale: '.97', offset: .82 },
    { opacity: .9, scale: '1' },
  ], timing)
  return Promise.allSettled([path.finished, tumble.finished]).finally(() => delete button.dataset.rolling)
}
