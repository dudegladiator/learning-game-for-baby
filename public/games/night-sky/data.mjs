const object = ([word, picture, motion]) => ({ word, picture, motion });

export const letters = Object.fromEntries(Object.entries({
  A: [['Apple', '🍎', 'fall'], ['Aeroplane', '✈️', 'fly'], ['Astronaut', '🧑‍🚀', 'rise']],
  B: [['Balloon', '🎈', 'rise'], ['Butterfly', '🦋', 'flutter'], ['Ball', '⚽', 'bounce']],
  C: [['Cat', '🐱', 'bounce'], ['Car', '🚗', 'sway'], ['Crab', '🦀', 'sway']],
  D: [['Dog', '🐶', 'bounce'], ['Dolphin', '🐬', 'swim'], ['Duck', '🦆', 'sway']],
  E: [['Elephant', '🐘', 'sway'], ['Egg', '🥚', 'bounce']],
  F: [['Fish', '🐟', 'swim'], ['Flower', '🌸', 'sway'], ['Frog', '🐸', 'bounce']],
  G: [['Giraffe', '🦒', 'sway'], ['Grapes', '🍇', 'fall'], ['Gift', '🎁', 'bounce']],
  H: [['Helicopter', '🚁', 'fly'], ['Hedgehog', '🦔', 'sway'], ['Heart', '💖', 'twinkle']],
  I: [['Ice cream', '🍦', 'bounce'], ['Ice', '🧊', 'spin']],
  J: [['Jellyfish', '🪼', 'swim'], ['Juice', '🧃', 'bounce']],
  K: [['Kite', '🪁', 'fly'], ['Koala', '🐨', 'sway']],
  L: [['Lion', '🦁', 'bounce'], ['Leaf', '🍃', 'flutter'], ['Ladybird', '🐞', 'fly']],
  M: [['Moon', '🌙', 'sway'], ['Monkey', '🐵', 'bounce'], ['Mango', '🥭', 'fall']],
  N: [['Nest', '🪺', 'sway'], ['Nut', '🌰', 'fall']],
  O: [['Orange', '🍊', 'fall'], ['Owl', '🦉', 'flutter'], ['Octopus', '🐙', 'swim']],
  P: [['Penguin', '🐧', 'sway'], ['Panda', '🐼', 'bounce'], ['Peach', '🍑', 'fall']],
  Q: [['Queen', '👸', 'sway'], ['Question mark', '❓', 'spin']],
  R: [['Rocket', '🚀', 'fly'], ['Rabbit', '🐰', 'bounce'], ['Rainbow', '🌈', 'twinkle']],
  S: [['Star', '⭐', 'twinkle'], ['Snail', '🐌', 'sway'], ['Strawberry', '🍓', 'fall']],
  T: [['Turtle', '🐢', 'sway'], ['Tiger', '🐯', 'bounce'], ['Tree', '🌳', 'sway']],
  U: [['Umbrella', '☂️', 'flutter'], ['Unicorn', '🦄', 'bounce']],
  V: [['Violin', '🎻', 'sway'], ['Volcano', '🌋', 'bounce']],
  W: [['Whale', '🐳', 'swim'], ['Watermelon', '🍉', 'fall']],
  X: [['Xylophone', '../alphabet/xylophone.svg', 'sway'], ['X-ray', '🩻', 'twinkle']],
  Y: [['Yo-yo', '🪀', 'bounce'], ['Yarn', '🧶', 'spin']],
  Z: [['Zebra', '🦓', 'sway'], ['Zigzag', '〽️', 'flutter']],
}).map(([key, entries]) => [key, entries.map(object)]));

const surprises = [
  ['Star', '⭐', 'twinkle'], ['Bubbles', '🫧', 'rise'], ['Balloon', '🎈', 'rise'],
  ['Butterfly', '🦋', 'flutter'], ['Rocket', '🚀', 'fly'], ['Fish', '🐠', 'swim'],
].map(object);

const symbols = {
  '*': ['Star', '⭐', 'twinkle'],
  '@': ['Snail', '🐌', 'sway'],
  '+': ['Sparkles', '✨', 'twinkle'],
  '?': ['Question mark', '❓', 'spin'],
  '!': ['Sparkles', '✨', 'twinkle'],
};
const numberNames = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const keyLabels = {
  ' ': 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Backspace: '⌫', Delete: 'Del', Control: 'Ctrl', CapsLock: 'Caps',
  PageUp: 'PgUp', PageDown: 'PgDn', Escape: 'Esc',
};

export function surpriseForKey(key, previousWord, random = Math.random) {
  const normalized = /^[a-z]$/i.test(key) ? key.toUpperCase() : key;
  const entries = letters[normalized] || (symbols[key] ? [object(symbols[key])] : surprises);
  const different = entries.filter(entry => entry.word !== previousWord);
  const choices = different.length ? different : entries;
  const entry = choices[Math.floor(random() * choices.length)];
  return {
    ...entry,
    keyLabel: keyLabels[normalized] || normalized,
    word: /^\d$/.test(key) ? numberNames[Number(key)] : entry.word,
  };
}

export function keyForEvent(event) {
  const { key } = event;
  if (!key || event.isComposing || ['Dead', 'Process', 'Unidentified'].includes(key)) return null;
  const modifier = ['Control', 'Alt', 'AltGraph', 'Meta', 'Shift'].includes(key);
  const altGraphCharacter = Array.from(key).length === 1 && event.getModifierState?.('AltGraph');
  if (!modifier && (event.metaKey || ((event.ctrlKey || event.altKey) && !altGraphCharacter))) return null;
  return key;
}
