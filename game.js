const $ = (selector) => document.querySelector(selector);
const icons = {
  pitch: "M8 3v8a4 4 0 0 0 8 0V3M12 15v6M10 21h4",
  chart: "M4 20V11M12 20V4M20 20V8",
  settings:
    "M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
  layers: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  notes:
    "M9 17V5l12-3v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 14a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0",
  route: "M2 5h6v6H2zM16 13h6v6h-6zM8 8h4v8h4",
  fire: "M12 2Q14 8 8 12L6 8Q0 19 12 22Q26 19 12 2Z",
  play: "M7 4L20 12 7 20Z",
  stop: "M6 6h12v12H6Z",
};
function icon(name) {
  const fill = ["play", "stop"].includes(name) ? "currentColor" : "none";
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${fill}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
}
document
  .querySelectorAll("[data-icon]")
  .forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
$("i").innerHTML = [13, 25, 34, 21, 11]
  .map((h) => `<em style="height:${h}px"></em>`)
  .join("");

const canvas = $("canvas");
const ctx = canvas.getContext("2d");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const samples = new Float32Array(1024);
let analyser,
  waveFrame,
  lastFrame = 0,
  phase = 0,
  energy = 0;
let waveVisible = false;

function audioLevel() {
  if (!analyser || !bus) return 0;
  analyser.getFloatTimeDomainData(samples);
  let power = 0;
  for (const value of samples) power += value * value;
  return Math.tanh(10 * Math.sqrt(power / samples.length));
}

function drawWaves() {
  const width = canvas.width,
    height = canvas.height;
  ctx.clearRect(0, 0, width, height);
  const half = width / 2;
  ctx.lineWidth = height / 155;
  for (const side of [-1, 1]) {
    const ink = ctx.createLinearGradient(half, 0, half + side * half, 0);
    ink.addColorStop(0, "#9372ee38");
    ink.addColorStop(0.38, "#7150db85");
    ink.addColorStop(0.72, "#7652de70");
    ink.addColorStop(1, "#9572ee58");
    ctx.strokeStyle = ink;
    // Each strand travels at a slightly different phase through the same swell.
    for (let strand = 0; strand < 26; strand++) {
      const offset = strand / 25 - 0.5;
      const spread = 2.6 + 0.65 * Math.sin(phase * 0.63 + side);
      const amplitude =
        0.245 + 0.125 * energy + 0.055 * Math.cos(offset * 5 + phase * 0.7);
      ctx.beginPath();
      for (let step = 0; step <= 128; step++) {
        const t = step / 128;
        const swell = Math.sin(Math.PI * t);
        const drift = Math.sin(t * 6 + phase * 0.54 + side);
        const wave = Math.sin(
          t * 11 - phase + offset * spread + side * 0.8 + drift * 0.65,
        );
        const ripple = Math.sin(t * 17 - phase * 1.37 + side + offset * 1.6);
        const y = swell * (wave * amplitude + drift * 0.04) + ripple * 0.045;
        ctx.lineTo(half + side * half * t, height * (0.5 + y));
      }
      ctx.stroke();
    }
  }
}

function animateWaves(now) {
  waveFrame = requestAnimationFrame(animateWaves);
  if (now - lastFrame < 1000 / 30 - 1) return;
  const dt = Math.min(0.08, (now - lastFrame) / 1000);
  lastFrame = now;
  const level = audioLevel();
  // A quick attack and a slower release keep the ribbon smooth between notes.
  const response = level > energy ? 0.055 : 0.38;
  energy += (level - energy) * (1 - Math.exp(-dt / response));
  phase += dt * (0.62 + energy * 2.4);
  drawWaves();
}

function updateWaves() {
  cancelAnimationFrame(waveFrame);
  if (!waveVisible || document.hidden) return;
  if (reducedMotion.matches) {
    energy = phase = 0;
    drawWaves();
    return;
  }
  lastFrame = performance.now();
  waveFrame = requestAnimationFrame(animateWaves);
}

new ResizeObserver(() => {
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(canvas.clientWidth * scale);
  canvas.height = Math.round(canvas.clientHeight * scale);
  drawWaves();
}).observe(canvas);
new IntersectionObserver(([entry]) => {
  waveVisible = entry.isIntersecting;
  updateWaves();
}).observe(canvas);
document.addEventListener("visibilitychange", updateWaves);
reducedMotion.addEventListener("change", updateWaves);

const pitches = "C C♯ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
const pitch = (n) => pitches[n % 12];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const types = [
  "Major",
  "Minor",
  "Diminished",
  "Augmented",
  "Major 7",
  "Minor 7",
  "Dominant 7",
  "Half-diminished 7",
];
const intervals = [
  [0, 4, 7],
  [0, 3, 7],
  [0, 3, 6],
  [0, 4, 8],
  [0, 4, 7, 11],
  [0, 3, 7, 10],
  [0, 4, 7, 10],
  [0, 3, 6, 10],
];
const positions = [
  "Root position",
  "1st inversion",
  "2nd inversion",
  "3rd inversion",
];
const modes = ["Inversions", "Chords", "Progressions", "Absolute Pitch"];
const absolutePitch = 3;
const pitchSets = [[0, 4, 7], [0, 2, 4, 5, 7, 9, 11], pitches.map((_, i) => i)];
const pitchLabels = [
  "C",
  "C♯ / D♭",
  "D",
  "D♯ / E♭",
  "E",
  "F",
  "F♯ / G♭",
  "G",
  "G♯ / A♭",
  "A",
  "A♯ / B♭",
  "B",
];
let pitchLevel = 0;

function pitchQuestion() {
  const set = pitchSets[pitchLevel];
  const octave = pick([48, 60, 72]);
  // Sample independently so previous answers can't rule out a note.
  const answer = Math.floor(Math.random() * set.length);
  return {
    title: "Which note do you hear?",
    detail: "Name the note in any octave · " + set.length + " choices",
    choices: set.map((n) => pitchLabels[n]),
    answer,
    sequence: (i) => [[octave + set[i]]],
  };
}
const tabs = document.querySelectorAll("nav button");
let mode = 0,
  question,
  answered,
  results = [],
  stats = {},
  level = 0,
  style = 0;
try {
  pitchLevel = Number(localStorage.getItem("chordata-pitch-level")) || 0;
  if (!pitchSets[pitchLevel]) pitchLevel = 0;
  stats = JSON.parse(localStorage.getItem("chordata-v1")) || {};
} catch {}
function voicing(root, type, inversion) {
  const notes = intervals[type].map((n) => n + root);
  for (let i = 0; i < inversion; i++) notes.push(notes.shift() + 12);
  return notes.map((n) => n - (notes[0] >= 60 ? 12 : 0));
}
const seen = new Set();
function target(options) {
  const fresh = options.filter((name) => !seen.has(name));
  if (fresh.length) return options.indexOf(pick(fresh));
  const pool = [...options];
  options.forEach((option) => {
    const record = stats[modes[mode]]?.[option];
    if (record && record.hits / record.total < 0.7) pool.push(option);
  });
  return options.indexOf(pick(pool));
}
function chordQuestion() {
  const root = 48 + Math.floor(Math.random() * 12);
  const seventh = level === 1 || (level === 2 && Math.random() < 0.5);
  if (mode === 0) {
    const type = seventh ? pick([4, 5, 6, 7]) : pick([0, 1]);
    const choices = positions.slice(0, intervals[type].length);
    return {
      title: "Which inversion do you hear?",
      detail: pitch(root) + " " + types[type].toLowerCase(),
      choices,
      answer: target(choices),
      root,
      sequence: (i) => [voicing(root, type, i)],
    };
  }
  const start = seventh ? 4 : 0;
  const choices = types.slice(start, start + 4);
  const inversion = level === 2 ? pick([0, 1, 2]) : 0;
  return {
    title: "Which chord do you hear?",
    detail: seventh ? "Seventh chords" : "Triads",
    choices,
    answer: target(choices),
    root,
    sequence: (i) => [voicing(root, start + i, inversion)],
  };
}

function progression() {
  const jazz = style === 2 || (style === 0 && Math.random() < 0.5);
  const key = pick([48, 50, 53, 55]);
  const lead = jazz
    ? pick(["ii7 → V7", "Imaj7 → vi7 → ii7 → V7"])
    : pick(["IV → V", "I → ii → V", "I → IV → V"]);
  const shapes = {
    I: [0, 4, 7],
    IV: [5, 9, 12],
    ii: [2, 5, 9],
    V: [7, 11, 14],
    vi: [9, 12, 16],
    Imaj7: [0, 4, 7, 11],
    vi7: [9, 12, 16, 19],
    ii7: [2, 5, 9, 12],
    V7: [7, 11, 14, 17],
    IVmaj7: [5, 9, 12, 16],
  };
  const choices = jazz ? ["Imaj7", "vi7", "IVmaj7"] : ["I", "vi", "IV"];
  const sequence = (i) =>
    [...lead.split(" → "), choices[i]].map((symbol) =>
      shapes[symbol].map((n) => key + n),
    );
  return {
    title: "Which ending did you hear?",
    detail:
      (jazz ? "Jazz" : "Classical") +
      " in " +
      pitch(key) +
      " major · " +
      lead +
      " → ?",
    choices,
    answer: target(choices),
    root: key,
    sequence,
  };
}

let audio,
  bus,
  timer,
  generation = 0;
const instrument = $("#instrument");
const voices = {
  // Frequency multiplier, peak gain and decay time in seconds.
  electric: [
    [1, 0.115, 1.45],
    [2, 0.035, 0.48],
    [3, 0.022, 0.24],
    [7, 0.014, 0.065],
  ],
  organ: [
    [1, 0.078],
    [2, 0.037],
    [3, 0.019],
    [4, 0.012],
    [6, 0.006],
  ],
  marimba: [
    [1, 0.16, 0.34],
    [4, 0.062, 0.09],
    [10.1, 0.028, 0.038],
  ],
};
try {
  const saved = localStorage.getItem("chordata-instrument");
  if (Object.hasOwn(voices, saved)) instrument.value = saved;
} catch {}
instrument.onchange = () => {
  try {
    localStorage.setItem("chordata-instrument", instrument.value);
  } catch {}
  replay();
};

function synthNote(voice, note, when, length) {
  const frequency = 440 * 2 ** ((note - 69) / 12);
  const attack = voice === "organ" ? 0.028 : 0.005;
  for (const [ratio, peak, decay] of voices[voice]) {
    if (frequency * ratio >= audio.sampleRate / 2) continue;
    const oscillator = audio.createOscillator();
    oscillator.frequency.value = frequency * ratio;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(peak, when + attack);
    if (decay) gain.gain.setTargetAtTime(0, when + attack, decay);
    gain.gain.setTargetAtTime(0, when + length, 0.05);
    oscillator.connect(gain).connect(bus);
    oscillator.start(when);
    oscillator.stop(when + length + 0.35);
  }
}

const buffers = new Map();
function sampleBase(note) {
  return Math.min(78, Math.round(note / 3) * 3);
}
function sample(note) {
  const base = sampleBase(note);
  if (!buffers.has(base)) {
    const name =
      ["C", "Ds", "Fs", "A"][(base % 12) / 3] + (Math.floor(base / 12) - 1);
    buffers.set(
      base,
      fetch("piano/" + name + ".mp3")
        .then((r) => r.arrayBuffer())
        .then((data) => audio.decodeAudioData(data))
        .catch((error) => {
          buffers.delete(base);
          throw error;
        }),
    );
  }
  return buffers.get(base);
}
const chordSpacing = 0.94;
let keyboardFrame;
function followProgression(sequence, start) {
  let current = -1;
  function sync() {
    const elapsed = audio.currentTime - start;
    const index = Math.min(
      sequence.length - 1,
      Math.floor(elapsed / chordSpacing),
    );
    if (index >= 0 && index !== current) {
      current = index;
      if (index === sequence.length - 1 && !answered) {
        highlight();
        $("#keys").classList.add("mystery");
        $("#label").textContent = "Guess this chord";
        $("#caption").textContent = "Which ending is this?";
        return;
      }
      highlight(sequence[index]);
      $("#clear").hidden = true;
      if (!reducedMotion.matches) {
        for (const note of sequence[index]) {
          keys[note].animate(
            [
              { transform: "translateY(3px)", filter: "brightness(1.22)" },
              { transform: "translateY(0)", filter: "brightness(1)" },
            ],
            { duration: 260, easing: "ease-out" },
          );
        }
      }
    }
    keyboardFrame = requestAnimationFrame(sync);
  }
  highlight();
  sync();
}
function stop() {
  generation++;
  clearTimeout(timer);
  if (keyboardFrame !== undefined) {
    cancelAnimationFrame(keyboardFrame);
    keyboardFrame = undefined;
    if (!answered) $("#caption").textContent = "Replay progression";
    highlight();
  }
  if (bus) {
    bus.gain.setTargetAtTime(0, audio.currentTime, 0.015);
    bus = null;
  }
  $("#play").innerHTML = icon("play");
  $("#play").classList.remove("playing");
}
async function sound(sequence, prompt = false) {
  stop();
  const token = generation;
  try {
    audio ??= new AudioContext();
    await audio.resume();
    const notes = [...new Set(sequence.flat())];
    const voice = instrument.value;
    const decoded =
      voice === "piano" ? await Promise.all(notes.map(sample)) : null;
    if (token !== generation) return;
    if (prompt) question.heard = true;
    bus = audio.createGain();
    if (!analyser) {
      analyser = audio.createAnalyser();
      analyser.fftSize = samples.length;
      analyser.connect(audio.destination);
    }
    bus.connect(analyser);
    const start = audio.currentTime + 0.03;
    sequence.forEach((chord, index) => {
      const when = start + index * chordSpacing;
      const length = index === sequence.length - 1 ? 1.65 : 0.84;
      for (const note of chord) {
        if (!decoded) {
          synthNote(voice, note, when, length);
          continue;
        }
        const source = audio.createBufferSource();
        source.buffer = decoded[notes.indexOf(note)];
        source.playbackRate.value = 2 ** ((note - sampleBase(note)) / 12);
        const gain = audio.createGain();
        gain.gain.setValueAtTime(0.55, when);
        gain.gain.setTargetAtTime(0, when + length, 0.085);
        source.connect(gain).connect(bus);
        source.start(when);
        source.stop(when + length + 0.5);
      }
    });
    $("#play").innerHTML = icon("stop");
    $("#play").classList.add("playing");
    const progressionPlaying = mode === 2 && sequence.length > 1;
    if (progressionPlaying) followProgression(sequence, start);
    timer = setTimeout(
      () => {
        stop();
        if (progressionPlaying && answered) highlight(sequence.at(-1));
      },
      1900 + (sequence.length - 1) * chordSpacing * 1000,
    );
  } catch {
    if (token === generation)
      $("#caption").textContent = "Audio unavailable. Tap play to retry.";
  }
}
const keys = [];
let whites = 0;
for (let n = 48; n < 84; n++) {
  const key = document.createElement("button");
  const black = pitch(n).length > 1;
  key.className = black ? "black" : "white";
  if (black) key.style.left = (100 * whites) / 21 + "%";
  else whites++;
  const name = pitch(n) + (Math.floor(n / 12) - 1);
  key.ariaLabel = name;
  if (n % 12 === 0) key.textContent = name;
  key.onclick = () => sound([[n]]);
  $("#keys").append(key);
  keys[n] = key;
}
function spelledNotes(notes) {
  if (!notes.length) return [];
  // All choices are stacks of thirds. Sort from the harmonic root before spelling inversions.
  const root = mode === 2 ? notes[0] : question.root;
  const letters = "CDEFGAB";
  const ordered = [...notes].sort(
    (a, b) => ((a - root + 12) % 12) - ((b - root + 12) % 12),
  );
  return notes.map((note) => {
    const index =
      (letters.indexOf(pitch(root)[0]) + 2 * ordered.indexOf(note)) % 7;
    const natural = [0, 2, 4, 5, 7, 9, 11][index];
    const accidental = ((note - natural + 6) % 12) - 6;
    return (
      letters[index] + (accidental < 0 ? "♭" : "♯").repeat(Math.abs(accidental))
    );
  });
}
function highlight(notes = []) {
  $("#keys").classList.remove("mystery");
  keys.forEach((key, n) => {
    key.classList.toggle("lit", notes.includes(n));
    key.classList.toggle("bass", notes[0] === n);
  });
  $("#clear").hidden = !notes.length;
  if (mode === absolutePitch) {
    $("#label").textContent = notes.length
      ? keys[notes[0]].ariaLabel
      : "Keyboard";
    return;
  }
  const names = spelledNotes(notes);
  $("#label").textContent = notes.length
    ? "Bass " + names[0] + "  ·  " + names.slice(1).join("  ")
    : "Keyboard";
}
$("#clear").onclick = () => highlight();
function status() {
  $("#round").textContent =
    "Round " + Math.min(10, results.length + Number(!answered)) + " / 10";
  $("#meter").innerHTML = Array.from({ length: 10 }, (_, i) => {
    const state =
      i < results.length
        ? results[i]
          ? "win"
          : "miss"
        : i === results.length && !answered
          ? "current"
          : "";
    return `<span class="${state}"></span>`;
  }).join("");
  $("#streak").innerHTML =
    icon("fire") +
    (results.length - 1 - results.lastIndexOf(false)) +
    " streak";
}
function begin(reset = false) {
  stop();
  if (reset) {
    results = [];
    seen.clear();
  }
  delete $("main").dataset.result;
  $(".sparkles")?.remove();
  answered = false;
  question = [chordQuestion, chordQuestion, progression, pitchQuestion][mode]();
  $("main").classList.toggle("progressions", mode === 2);
  const single = mode === absolutePitch;
  $(".instrument").hidden = single;
  $("#hint").hidden = single;
  tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", i === mode));
  status();
  highlight();
  $("#title").textContent = question.title;
  $("#detail").textContent = question.detail;
  $("#caption").textContent = single
    ? "Play note"
    : mode === 2
      ? "Play progression"
      : "Play chord";
  $("#play").ariaLabel = $("#caption").textContent;
  $("#hint").innerHTML =
    icon("notes") + (mode === 2 ? "Hear tonic" : "Hear root");
  $("#actions").replaceChildren();
  const answers = $("#answers");
  answers.replaceChildren();
  answers.className = question.choices.length === 4 ? "four" : "";
  answers.classList.toggle("pitch-grid", single);
  answers.classList.toggle("naturals", single && question.choices.length === 7);
  answers.style.setProperty("--count", question.choices.length);
  question.choices.forEach((name, i) => {
    const button = document.createElement("button");
    if (single) button.textContent = name;
    else button.innerHTML = `<kbd>${i + 1}</kbd>${name}`;
    button.onclick = () => choose(i);
    answers.append(button);
  });
}
function compare(i) {
  const sequence = question.sequence(i);
  if (mode !== 2) highlight(sequence.at(-1));
  sound(sequence);
  Array.from($("#answers").children).forEach((el, j) =>
    el.classList.toggle("selected", j === i),
  );
  const name = question.choices[i];
  $("#caption").textContent =
    mode === 2 ? endingHint(name) : "Compare · " + name;
}
function endingHint(name) {
  if (name.startsWith("I") && !name.startsWith("IV"))
    return name + " · Resolves to the tonic";
  if (name.startsWith("vi"))
    return name + " · Deceptive resolution to the relative minor";
  return name + " · Moves back to the subdominant";
}
function showFeedback(correct) {
  $("main").dataset.result = correct ? "success" : "miss";
  if (!correct || matchMedia("(prefers-reduced-motion: reduce)").matches)
    return;

  const sparkles = document.createElement("div");
  sparkles.className = "sparkles";
  sparkles.setAttribute("aria-hidden", "true");
  for (const side of [-1, 1]) {
    ["✦", "♪", "✧", "✦", "♫", "✦"].forEach((symbol, index) => {
      const spark = document.createElement("span");
      spark.textContent = symbol;
      spark.style.setProperty("--x", side * (19 + index * 5) + "%");
      spark.style.setProperty("--y", [39, 72, 48, 21, 58, 80][index] + "%");
      spark.style.setProperty("--drift", side * (12 + index * 2) + "px");
      spark.style.animationDelay = index * 45 + "ms";
      sparkles.append(spark);
    });
  }
  $(".sound").append(sparkles);
}
function choose(i) {
  if (answered) return compare(i);
  if (!question.heard) {
    replay();
    return;
  }
  const { answer, choices, sequence } = question;
  const correct = i === answer;
  answered = true;
  results.push(correct);
  seen.add(choices[answer]);
  const group = (stats[modes[mode]] ??= {});
  const record = (group[choices[answer]] ??= { hits: 0, total: 0 });
  record.total++;
  record.hits += Number(correct);
  try {
    localStorage.setItem("chordata-v1", JSON.stringify(stats));
  } catch {}
  status();
  const buttons = $("#answers").children;
  showFeedback(correct);
  buttons[answer].classList.add("right");
  if (!correct) buttons[i].classList.add("wrong");
  $(".instrument").hidden = false;
  if (keyboardFrame === undefined || $("#keys").classList.contains("mystery")) {
    highlight(sequence(answer).at(-1));
  }
  $("#title").textContent =
    (correct ? "Correct! " : "Answer · ") + choices[answer];
  $("#detail").textContent =
    mode === 0
      ? question.detail +
        " · " +
        ["Root", "Third", "Fifth", "Seventh"][answer] +
        " in the bass"
      : mode === 1
        ? pitch(question.root) + " " + choices[answer].toLowerCase()
        : question.detail.replace("?", choices[answer]);
  $("#caption").textContent =
    mode === 2 ? "Tap any ending to explore" : "Tap any answer to compare";
  if (mode === absolutePitch) {
    const note = sequence(answer)[0][0];
    const offset = ((sequence(i)[0][0] - note + 18) % 12) - 6;
    const distance = Math.abs(offset);

    $("#detail").textContent =
      "You heard " +
      keys[note].ariaLabel +
      (correct
        ? ""
        : " · " +
          distance +
          (distance === 1 ? " semitone" : " semitones") +
          " away");
  }
  const done = results.length === 10;
  $("#actions").innerHTML =
    (done ? `<b>Score ${results.filter(Boolean).length} / 10</b>` : "") +
    `<button class="primary">${done ? "Play again" : "Next round"} →</button>`;
  $("#actions button").onclick = () => {
    begin(done);
    replay();
  };
}
function replay() {
  if (answered) compare(question.answer);
  else {
    $("#caption").textContent =
      mode === absolutePitch
        ? "Replay note"
        : mode === 2
          ? "Replay progression"
          : "Replay chord";
    sound(question.sequence(question.answer), true);
  }
}
$("#play").onclick = () => (bus ? stop() : replay());
$("#hint").onclick = () => sound([[question.root]]);
tabs.forEach(
  (tab, i) =>
    (tab.onclick = () => {
      if (mode !== i) {
        mode = i;
        begin(true);
      }
    }),
);
document.addEventListener("keydown", (event) => {
  if (
    event.target === instrument ||
    $("dialog").open ||
    event.repeat ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey
  )
    return;
  if (event.code === "Space") {
    event.preventDefault();
    $("#play").click();
  } else if (mode !== absolutePitch && /^[1-4]$/.test(event.key))
    $("#answers").children[Number(event.key) - 1]?.click();
  else if (
    event.key === "Enter" &&
    answered &&
    document.activeElement === document.body
  )
    $("#actions button").click();
});
$("#progress").onclick = () => {
  let html = "<h2>Progress</h2>";
  for (const name of modes) {
    html += "<h3>" + name + "</h3>";
    const entries = Object.entries(stats[name] || {});
    if (!entries.length) html += "No answers yet";
    for (const [label, { hits, total }] of entries)
      html += `<p>${label} · ${hits}/${total} (${Math.round((hits / total) * 100)}%)</p>`;
  }
  $("#panel").innerHTML =
    html +
    "<small>All sessions on this browser. Only your first answer counts.</small>";
  $("dialog").showModal();
};
$("#settings").onclick = () => {
  $("#panel").innerHTML = `<h2>Practice settings</h2>
  <label>Inversions and chords<select><option>Triads</option><option>Sevenths</option><option>Mixed</option></select></label>
  <label>Progressions<select><option>Classical and jazz</option><option>Classical</option><option>Jazz</option></select></label>
  <label>Absolute Pitch<select><option>C, E and G</option><option>Seven natural notes</option><option>All 12 notes</option></select></label>
  <button class="primary">Start new session</button>
  <small>Space plays or stops audio. Use 1–4 for chords and progressions. The orange key marks the bass after you answer.</small>
  <small><a href="https://github.com/Tonejs/audio/tree/master/salamander">Salamander Grand Piano</a> by Alexander Holm · <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a> · Samples pitch-shifted during playback.</small>`;
  const [quality, genre, noteSet] = $("#panel").querySelectorAll("select");
  noteSet.selectedIndex = pitchLevel;
  quality.selectedIndex = level;
  genre.selectedIndex = style;
  $("#panel button").onclick = () => {
    pitchLevel = noteSet.selectedIndex;
    try {
      localStorage.setItem("chordata-pitch-level", pitchLevel);
    } catch {}
    level = quality.selectedIndex;
    style = genre.selectedIndex;
    $("dialog").close();
    begin(true);
  };
  $("dialog").showModal();
};
begin();
