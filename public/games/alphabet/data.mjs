export const alphabet = [
  ['Apple', '🍎'], ['Ball', '⚽'], ['Cat', '🐱'], ['Dog', '🐶'],
  ['Elephant', '🐘'], ['Fish', '🐟'], ['Grapes', '🍇'], ['House', '🏠'],
  ['Ice cream', '🍦'], ['Juice', '🧃'], ['Kite', '🪁'], ['Lion', '🦁'],
  ['Moon', '🌙'], ['Nest', '🪺'], ['Orange', '🍊'], ['Penguin', '🐧'],
  ['Queen', '👸'], ['Rabbit', '🐰'], ['Sun', '☀️'], ['Tree', '🌳'],
  ['Umbrella', '☂️'], ['Violin', '🎻'], ['Whale', '🐳'], ['Xylophone', 'xylophone.svg'],
  ['Yo-yo', '🪀'], ['Zebra', '🦓'],
].map(([word, picture]) => ({ word, picture }));

export function letterIndex(key) {
  return /^[a-z]$/i.test(key) ? key.toUpperCase().charCodeAt(0) - 65 : -1;
}
