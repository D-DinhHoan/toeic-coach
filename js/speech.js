export const RATES = [0.8, 1, 1.2];
const LANG_ORDER = ["en-gb", "en-us", "en-au", "en-ca", "en-in"];
const FEMALE = /female|\b(zira|hazel|susan|samantha|karen|moira|tessa|fiona|victoria|aria|jenny|libby|sonia|natasha|clara|emma|ava|michelle|catherine|serena|kate|heera|linda|heather|olivia|ana|google us english)\b/i;
const MALE = /\bmale\b|\b(david|mark|george|daniel|alex|fred|guy|ryan|thomas|rishi|aaron|arthur|christopher|eric|roger|william|brian|andrew|oliver|james|ravi|sean|liam|steffan)\b/i;

export const voiceGender = (voice) => (FEMALE.test(voice.name) ? "W" : MALE.test(voice.name) ? "M" : null);

const langRank = (voice) => {
  const rank = LANG_ORDER.indexOf(voice.lang.toLowerCase().replace("_", "-"));
  return rank < 0 ? LANG_ORDER.length : rank;
};

export function englishVoices(voices) {
  return voices
    .filter((v) => /^en([-_]|$)/i.test(v.lang))
    .sort((a, b) => Number(b.localService) - Number(a.localService) || langRank(a) - langRank(b) || a.name.localeCompare(b.name));
}

const SHIFT = { W: 1.2, M: 0.75 };

export function castVoices(speakers, voices, picks = {}) {
  const list = englishVoices(voices);
  const used = new Set();
  const cast = {};
  for (const speaker of [...speakers].sort((a, b) => a.length - b.length)) {
    const gender = speaker[0];
    const picked = list.find((v) => v.name === picks[gender]);
    const taken = picks[gender === "M" ? "W" : "M"];
    const voice = (!cast[gender] && picked)
      || list.find((v) => !used.has(v) && voiceGender(v) === gender)
      || [...used].find((v) => voiceGender(v) === gender)
      || list.find((v) => !used.has(v) && !voiceGender(v) && v.name !== taken)
      || picked || list[0] || null;
    const sounds = voice && voiceGender(voice);
    const pitch = used.has(voice) || !voice ? SHIFT[gender]
      : voice === picked || sounds === gender ? 1
      : gender === "M" ? SHIFT.M : 1;
    cast[speaker] = { voice, pitch, shifted: pitch !== 1 };
    used.add(voice);
  }
  return cast;
}

export function scriptFor(item) {
  if (item.part !== "part2") return item.lines.map((line) => ({ speaker: line.speaker, text: line.text, pause: 450 }));
  const [asker, answerer] = item.speakers;
  return [
    { speaker: asker, text: item.question, pause: 900 },
    ...item.choices.map((choice, i) => ({ speaker: answerer, text: `${"ABC"[i]}. ${choice}`, pause: 700 }))
  ];
}

export const clipKey = (line) => `${line.speaker}|${line.text}`;

export function readPack(buffer) {
  const bytes = new Uint8Array(buffer);
  const head = bytes.indexOf(10);
  const index = JSON.parse(new TextDecoder().decode(bytes.subarray(0, head)));
  return Object.entries(index).map(([key, [start, size]]) => [key, new Blob([bytes.subarray(head + 1 + start, head + 1 + start + size)], { type: "audio/mpeg" })]);
}

const CLIP_BYTES_PER_MS = 6;
export const lineMs = (line, clips) => (clips?.get(clipKey(line))?.size / CLIP_BYTES_PER_MS || line.text.length * 70) + line.pause;

export function play(lines, cast, rate, { onLine = () => {}, onRest = () => {}, onEnd = () => {}, onError = () => {} } = {}) {
  const synth = globalThis.speechSynthesis;
  let stopped = false;
  let timer;
  let current;
  let audio;
  let url;
  const step = (index) => {
    if (stopped) return;
    URL.revokeObjectURL(url);
    if (index >= lines.length) return onEnd();
    const line = lines[index];
    const role = cast[line.speaker] || {};
    const clip = role.clips?.get(clipKey(line));
    const rest = () => {
      if (stopped) return;
      timer = setTimeout(() => step(index + 1), line.pause / rate);
      onRest(index);
    };
    if (clip) {
      url = URL.createObjectURL(clip);
      audio ||= new Audio();
      audio.src = url;
      audio.playbackRate = rate;
      audio.onended = rest;
      onLine(index);
      audio.play().catch((error) => {
        if (stopped) return;
        stopped = true;
        onError(error.name === "NotAllowedError" ? "not-allowed" : "audio");
      });
      return;
    }
    current = new SpeechSynthesisUtterance(line.text);
    current.lang = role.voice?.lang || "en-US";
    if (role.voice) current.voice = role.voice;
    current.pitch = role.pitch ?? 1;
    current.rate = rate;
    current.onend = rest;
    current.onerror = (event) => {
      if (stopped || ["interrupted", "canceled"].includes(event.error)) return;
      stopped = true;
      onError(event.error);
    };
    onLine(index);
    synth.speak(current);
  };
  synth?.cancel();
  step(0);
  return () => {
    stopped = true;
    clearTimeout(timer);
    audio?.pause();
    URL.revokeObjectURL(url);
    synth?.cancel();
  };
}
