export const playerPortraits = {
  dragon: 'Smok', ninja: 'Ninja', detective: 'Detektyw',
  astronaut: 'Astronauta', artist: 'Artysta', robot: 'Robot'
};

export function createAvatarFace({ portraitOrPhoto, name, language = 'pl' }) {
  const portrait = Object.hasOwn(playerPortraits, portraitOrPhoto);
  const image = portrait || portraitOrPhoto?.startsWith('data:image/');
  const element = document.createElement(image ? 'img' : 'span');
  element.setAttribute('aria-hidden', 'true');
  if (image) {
    element.src = portrait ? new URL('avatars/' + portraitOrPhoto + '.png', import.meta.url).href : portraitOrPhoto;
    if (portrait) element.className = 'player-avatar-portrait';
    element.alt = '';
  } else {
    element.textContent = Array.from(name)[0]?.toLocaleUpperCase(language) ?? '';
  }
  return element;
}

export function withPlayerTurnIndicator(avatar) {
  const frame = avatar.ownerDocument.createElement('span');
  frame.className = 'gc-player-turn-avatar';
  frame.append(avatar);
  return frame;
}
