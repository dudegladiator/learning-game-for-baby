export function stopSpeech() {
  globalThis.speechSynthesis?.cancel();
}

export function speak(text) {
  if (!globalThis.speechSynthesis || !globalThis.SpeechSynthesisUtterance) return false;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en';
  utterance.rate = 0.85;
  stopSpeech();
  speechSynthesis.speak(utterance);
  return true;
}
