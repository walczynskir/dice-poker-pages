import { getInitialDiceLayout, placeDie, throwDie } from './dice-motion.mjs'
import { mountDiceRenderer } from './die-renderer.mjs'

const pips = [[], [5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]]

function make(tag, className) {
  const element = document.createElement(tag)
  element.className = className
  return element
}

function populateFace(face, value) {
  face.dataset.value = String(value)
  face.replaceChildren(...pips[value].map(position => {
    const pip = make('span', 'die-pip')
    pip.style.gridArea = `${Math.ceil(position / 3)} / ${(position - 1) % 3 + 1}`
    return pip
  }))
}

export function dieFace(value = 0) {
  const face = make('span', 'die-face')
  face.setAttribute('aria-hidden', 'true')
  populateFace(face, value)
  return face
}

function dieButton(index, onSelect) {
  const button = make('button', 'die-button')
  button.type = 'button'
  button.hidden = true
  const cube = make('span', 'die-cube')
  cube.append(...Array.from({ length: 6 }, () => dieFace()))
  const camera = make('span', 'die-camera')
  camera.setAttribute('aria-hidden', 'true')
  camera.append(make('span', 'die-shadow'), cube)
  const indicator = make('span', 'hold-indicator')
  indicator.setAttribute('aria-hidden', 'true')
  button.append(camera, indicator)
  button.addEventListener('click', () => onSelect(index))
  return { button, cube }
}

export function mountDiceView(rack, { count, onSelect, label, heldRack }) {
  const initialLayout = getInitialDiceLayout(count)
  const dice = initialLayout.map((_, index) => dieButton(index, onSelect))
  const buttons = dice.map(({ button }) => button)
  rack.classList.add('dice-rack')
  rack.replaceChildren(...buttons)
  if (heldRack) {
    rack.classList.add('dice-rack--with-held')
    heldRack.classList.add('dice-held-rack')
  }
  const draw = mountDiceRenderer(rack, buttons, pips)
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

  function cancelSlide(button) {
    button.getAnimations?.().find(animation => animation.id === 'dice-hold-slide')?.cancel()
  }

  function setPose(index, pose, selected, slide) {
    const button = buttons[index]
    const destination = selected && heldRack ? heldRack : rack
    const moving = button.parentElement !== destination
    const origin = moving && slide ? button.getBoundingClientRect() : null
    if (moving) {
      const focused = button === rack.ownerDocument.activeElement
      cancelSlide(button)
      const next = buttons.slice(index + 1).find(die => die.parentElement === destination)
      destination.insertBefore(button, next ?? null)
      if (focused) button.focus({ preventScroll: true })
    }
    placeDie(button, destination === heldRack ? { ...pose, x: 0, y: 0 } : pose)
    if (origin) {
      const end = button.getBoundingClientRect()
      const animation = button.animate([
        { transform: `translate(${origin.left - end.left}px, ${origin.top - end.top}px)` },
        { transform: 'none' },
      ], { duration: 200, easing: 'ease-out' })
      animation.id = 'dice-hold-slide'
    }
  }

  function render(slots, { layout = initialLayout, busy = false } = {}) {
    rack.setAttribute('aria-busy', String(busy))
    for (const [index, { button, cube }] of dice.entries()) {
      const slot = slots[index]
      const slide = !!heldRack && !button.hidden && !busy && canAnimate()
      button.hidden = slot == null
      if (!slot) continue
      const { value, selected = false, disabled = false } = slot
      if (Number(cube.dataset.value) !== value) {
        const [side, front] = [1, 2, 3].filter(face => face !== Math.min(value, 7 - value))
        const faces = [value, side, 7 - value, 7 - side, 7 - front, front]
        faces.forEach((face, faceIndex) => populateFace(cube.children[faceIndex], face))
        cube.dataset.value = String(value)
      }
      setPose(index, layout[index], selected, slide)
      button.disabled = busy || disabled
      button.setAttribute('aria-pressed', String(selected))
      button.setAttribute('aria-label', label(index, slot))
    }
    draw()
  }

  function canAnimate() {
    return typeof buttons[0].animate === 'function' && !reducedMotion.matches
  }

  function animate(rollingIndices, layout, speed = 1) {
    if (!canAnimate()) return Promise.resolve()
    const direction = Math.random() < .5 ? 1 : -1
    const launch = { direction, x: .5 - direction * (.09 + Math.random() * .11) }
    const animations = rollingIndices.filter(index => buttons[index].parentElement === rack).map(index => {
      const button = buttons[index]
      cancelSlide(button)
      return throwDie(button, layout[index], launch, index, buttons.length, speed)
    })
    draw()
    return Promise.all(animations)
  }

  function cancel() {
    for (const animation of rack.getAnimations?.({ subtree: true }) ?? []) animation.cancel()
    for (const animation of heldRack?.getAnimations?.({ subtree: true }) ?? []) animation.cancel()
  }

  return { render, canAnimate, animate, cancel }
}
