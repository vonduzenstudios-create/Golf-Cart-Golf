// Music theme definitions. Everything the generator needs to improvise a
// track lives here, so adding a theme is just adding an entry.
//
// Chords are written like "Dm9" or "Bb13". A bar is one chord, or two chords
// separated by a space ("Ebmaj9 C7") which each take half the bar.

export const CHORD_TYPES = {
  maj7: [0, 4, 7, 11],
  maj9: [0, 4, 7, 11, 14],
  'maj7#11': [0, 4, 7, 11, 18],
  '6/9': [0, 4, 7, 9, 14],
  m7: [0, 3, 7, 10],
  m9: [0, 3, 7, 10, 14],
  m11: [0, 3, 7, 10, 14, 17],
  m6: [0, 3, 7, 9],
  7: [0, 4, 7, 10],
  9: [0, 4, 7, 10, 14],
  13: [0, 4, 10, 14, 21],
  '9sus': [0, 5, 7, 10, 14],
  '7b9': [0, 4, 7, 10, 13],
};

const MAJOR_PENTATONIC = [0, 2, 4, 7, 9];

// Melody rhythms: [step, length] pairs across a 2-bar phrase (32 sixteenths).
export const RHYTHMS = {
  lyrical: [
    [[0, 3], [4, 2], [6, 2], [10, 6], [16, 3], [20, 2], [22, 6]],
    [[2, 2], [4, 2], [8, 4], [14, 2], [16, 6], [24, 2], [26, 6]],
    [[0, 6], [8, 2], [10, 2], [12, 4], [18, 2], [20, 4], [24, 8]],
    [[4, 2], [6, 2], [8, 6], [20, 2], [22, 2], [24, 8]],
  ],
  sparse: [
    [[0, 8], [12, 4], [16, 8], [28, 4]],
    [[4, 4], [8, 8], [20, 4], [24, 8]],
    [[0, 6], [6, 6], [12, 4], [16, 12]],
    [[8, 8], [16, 4], [22, 2], [24, 8]],
  ],
  bouncy: [
    [[0, 2], [2, 2], [4, 4], [8, 2], [10, 2], [12, 4], [16, 2], [20, 2], [24, 8]],
    [[0, 4], [4, 2], [6, 2], [8, 4], [16, 2], [18, 2], [20, 4], [24, 6]],
    [[2, 2], [4, 2], [6, 2], [8, 6], [16, 4], [20, 2], [22, 2], [24, 8]],
  ],
};

// Drum grids in sixteenths. Hats and sleigh are [step, velocity].
export const DRUMS = {
  lazy: {
    kick: [0, 10],
    snare: [4, 12],
    hat: [[0, 0.5], [2, 0.8], [4, 0.5], [6, 0.8], [8, 0.5], [10, 0.8], [12, 0.5], [14, 0.8]],
  },
  boom: {
    kick: [0, 7, 10],
    snare: [4, 12],
    hat: [[0, 0.6], [2, 0.9], [4, 0.6], [6, 0.9], [8, 0.6], [10, 0.9], [12, 0.6], [14, 0.9]],
  },
  float: {
    kick: [0, 11],
    snare: [12],
    hat: [[2, 0.6], [6, 0.5], [10, 0.6], [14, 0.5]],
  },
  sleigh: {
    kick: [0, 6, 10],
    snare: [4, 12],
    hat: [[2, 0.7], [6, 0.7], [10, 0.7], [14, 0.7]],
    sleigh: [[0, 1], [2, 0.45], [4, 0.8], [6, 0.45], [8, 1], [10, 0.45], [12, 0.8], [14, 0.45]],
  },
};

// Layers: k = keys, b = bass, d = drums, l = lead melody, p = pad.
// The form plays once from the top, then loops from `loopFrom`.

export const THEMES = {
  menu: {
    name: 'Clubhouse (menu)',
    bpm: 76,
    swing: 0.3,
    tonic: 65, // F
    scale: MAJOR_PENTATONIC,
    sections: {
      A: ['Fmaj9', 'Dm9', 'Bbmaj9', 'C13'],
      B: ['Bbmaj9', 'Am7', 'Gm9', 'C9sus'],
    },
    form: [
      { s: 'A', L: 'k' },
      { s: 'A', L: 'kbd' },
      { s: 'B', L: 'kbdl' },
      { s: 'A', L: 'kbdl' },
      { s: 'B', L: 'kbp' },
      { s: 'A', L: 'kbdp' },
    ],
    loopFrom: 1,
    drums: 'lazy',
    lead: 'soft',
    leadRange: [69, 86],
    rhythm: 'sparse',
    padLevel: 0.5,
    reverb: 0.3,
    lowpass: 3000,
    crackle: 0.5,
    ambience: null,
  },

  green: {
    name: 'Classic Green',
    bpm: 84,
    swing: 0.28,
    tonic: 60, // C
    scale: MAJOR_PENTATONIC,
    sections: {
      A: ['Cmaj9', 'Am9', 'Dm9', 'G13'],
      B: ['Fmaj9', 'Em7', 'Dm9', 'G9sus'],
      C: ['Am9', 'Fmaj9', 'C6/9', 'G13'],
    },
    form: [
      { s: 'A', L: 'kb' },
      { s: 'A', L: 'kbd' },
      { s: 'A', L: 'kbdl' },
      { s: 'B', L: 'kbdl' },
      { s: 'C', L: 'kbdlp' },
      { s: 'B', L: 'kbl' },
    ],
    loopFrom: 1,
    drums: 'boom',
    lead: 'pluck',
    leadRange: [67, 86],
    rhythm: 'lyrical',
    padLevel: 0.35,
    reverb: 0.22,
    lowpass: 3600,
    crackle: 0.35,
    ambience: 'birds',
  },

  sky: {
    name: 'Sky Islands',
    bpm: 70,
    swing: 0.22,
    tonic: 62, // D
    scale: MAJOR_PENTATONIC,
    sections: {
      A: ['Dmaj9', 'Dmaj7#11', 'Bm9', 'Gmaj9'],
      B: ['Gmaj7#11', 'F#m7', 'Em9', 'A9sus'],
    },
    form: [
      { s: 'A', L: 'kp' },
      { s: 'A', L: 'kbpl' },
      { s: 'A', L: 'kbdpl' },
      { s: 'B', L: 'kbdpl' },
      { s: 'A', L: 'kbdp' },
      { s: 'B', L: 'kpl' },
    ],
    loopFrom: 1,
    drums: 'float',
    lead: 'bell',
    leadRange: [74, 93],
    rhythm: 'sparse',
    padLevel: 1,
    reverb: 0.5,
    lowpass: 4200,
    crackle: 0.2,
    ambience: 'wind',
  },

  christmas: {
    name: 'Christmas Land',
    bpm: 80,
    swing: 0.33,
    tonic: 63, // Eb
    scale: MAJOR_PENTATONIC,
    sections: {
      A: ['Ebmaj9', 'Cm9', 'Abmaj9', 'Bb13'],
      B: ['Abmaj9', 'Abm6', 'Ebmaj9 C7b9', 'Fm9 Bb13'],
    },
    form: [
      { s: 'A', L: 'kl' },
      { s: 'A', L: 'kbd' },
      { s: 'A', L: 'kbdl' },
      { s: 'B', L: 'kbdlp' },
      { s: 'A', L: 'kbdl' },
      { s: 'B', L: 'kbpl' },
    ],
    loopFrom: 1,
    drums: 'sleigh',
    lead: 'celesta',
    leadRange: [75, 94],
    rhythm: 'bouncy',
    padLevel: 0.5,
    reverb: 0.35,
    lowpass: 4000,
    crackle: 0.8,
    ambience: 'fire',
  },

  haunted: {
    name: 'Haunted Manor',
    bpm: 72,
    swing: 0.3,
    tonic: 57, // A
    scale: [0, 3, 5, 7, 10], // minor pentatonic
    sections: {
      A: ['Am9', 'Fmaj7', 'Dm9', 'E7b9'],
      B: ['Fmaj7#11', 'Em7', 'Dm6', 'E7b9'],
    },
    form: [
      { s: 'A', L: 'kl' },
      { s: 'A', L: 'kbdl' },
      { s: 'B', L: 'kbdlp' },
      { s: 'A', L: 'kbdl' },
      { s: 'B', L: 'kbpl' },
    ],
    loopFrom: 1,
    drums: 'float',
    lead: 'celesta',
    leadRange: [69, 88],
    rhythm: 'sparse',
    padLevel: 0.9,
    reverb: 0.55,
    lowpass: 3200,
    crackle: 0.5,
    ambience: 'wind',
  },
};

export const THEME_IDS = Object.keys(THEMES);

const NOTE_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "Bbmaj9" -> pitch classes and voicings the generator can play. */
export function parseChord(symbol) {
  const m = /^([A-G])([b#]?)(.*)$/.exec(symbol);
  if (!m) throw new Error(`Bad chord symbol: ${symbol}`);
  const pc = (NOTE_PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
  const intervals = CHORD_TYPES[m[3] || 'maj7'];
  if (!intervals) throw new Error(`Unknown chord type: ${symbol}`);

  // Bass sits between Bb1 and A2.
  let bass = 36 + pc;
  if (bass > 45) bass -= 12;

  // Keys play a close voicing around middle C, dropping the root when the
  // chord is rich enough (the bass already has it).
  const upper = intervals.length >= 4 ? intervals.slice(1) : intervals;
  const voicing = [...new Set(upper.map((iv) => {
    let n = 48 + ((pc + iv) % 12);
    while (n < 55) n += 12;
    return n;
  }))].sort((a, b) => a - b);

  return {
    symbol,
    pc,
    bass,
    voicing,
    tones: new Set(intervals.map((iv) => (pc + iv) % 12)),
    fifth: (pc + 7) % 12,
  };
}

/** Bar string -> [{ chord, start, span }] in sixteenths. */
export function parseBar(bar) {
  const parts = bar.trim().split(/\s+/).map(parseChord);
  const span = 16 / parts.length;
  return parts.map((chord, i) => ({ chord, start: i * span, span }));
}
