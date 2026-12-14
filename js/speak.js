let audioCtx;

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function pickVoice() {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((voice) => /en[-_]US/i.test(voice.lang) && /samantha|google|natural|aria|jenny/i.test(voice.name)) ||
    voices.find((voice) => /^en/i.test(voice.lang)) ||
    null
  );
}

export function speak(text) {
  if (!canSpeak() || !text) return Promise.resolve();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = 0.92;
  utter.lang = "en-US";
  const voice = pickVoice();
  if (voice) utter.voice = voice;
  window.speechSynthesis.cancel();
  const done = new Promise((resolve) => {
    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    window.setTimeout(resolve, 7000);
  });
  window.speechSynthesis.speak(utter);
  return done;
}

export function quiet() {
  if (canSpeak()) window.speechSynthesis.cancel();
}

export function chime(ok) {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  try {
  if (!audioCtx) audioCtx = new AudioCtx();
  if (audioCtx.state === "suspended") audioCtx.resume();
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(ok ? 523 : 196, now);
  if (ok) osc.frequency.exponentialRampToValueAtTime(784, now + 0.12);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.05, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + (ok ? 0.28 : 0.18));
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.3);
  } catch {
    /* sound is optional */
  }
}

if (typeof window !== "undefined" && canSpeak()) {
  window.speechSynthesis.onvoiceschanged = () => {};
}
