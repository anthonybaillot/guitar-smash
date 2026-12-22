// Takes the clean electric guitar from the FluidR3 GM sound library (MIT licence, by Frank Wen)
// and writes its recorded notes as small WAV files, with what the app needs to play them.
// Run with the path to FluidR3_GM.sf2, for example from Debian's fluid-soundfont-gm package:
//   node scripts/make-samples.mjs /usr/share/sounds/sf2/FluidR3_GM.sf2
import { readFileSync, writeFileSync } from 'node:fs';

const PRESET = 27; // General MIDI 28: electric guitar (clean)
const OUT_DIR = 'public/sounds';
const DATA = 'src/lib/audio/samples.json';

const buf = readFileSync(process.argv[2]);
const chunks = {};
(function walk(off, end) {
  while (off < end) {
    const id = buf.toString('ascii', off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === 'RIFF' || id === 'LIST') walk(off + 12, off + 8 + size);
    else chunks[id] = { off: off + 8, size };
    off += 8 + size + (size & 1);
  }
})(0, buf.length);

const records = (id, length, read) => {
  const { off, size } = chunks[id];
  return Array.from({ length: size / length }, (_, i) => read(off + i * length));
};
const name = (o) => buf.toString('latin1', o, o + 20).replace(/\0.*$/s, '');
const bags = (id) => records(id, 4, (o) => buf.readUInt16LE(o));
const gens = (id) =>
  records(id, 4, (o) => ({ op: buf.readUInt16LE(o), lo: buf[o + 2], hi: buf[o + 3], value: buf.readInt16LE(o + 2) }));
const presets = records('phdr', 38, (o) => ({ preset: buf.readUInt16LE(o + 20), bank: buf.readUInt16LE(o + 22), bag: buf.readUInt16LE(o + 24) }));
const instruments = records('inst', 22, (o) => ({ name: name(o), bag: buf.readUInt16LE(o + 20) }));
const samples = records('shdr', 46, (o) => ({
  start: buf.readUInt32LE(o + 20),
  end: buf.readUInt32LE(o + 24),
  loopStart: buf.readUInt32LE(o + 28),
  loopEnd: buf.readUInt32LE(o + 32),
  rate: buf.readUInt32LE(o + 36),
  key: buf[o + 40],
  correction: buf.readInt8(o + 41),
}));
const [pbag, pgen, ibag, igen] = [bags('pbag'), gens('pgen'), bags('ibag'), gens('igen')];

/** Each zone as a map from generator number to its value. */
function zones(bag, gen, from, to) {
  const list = [];
  for (let b = from; b < to; b++) {
    const zone = new Map();
    for (let i = bag[b]; i < bag[b + 1]; i++) zone.set(gen[i].op, gen[i]);
    list.push(zone);
  }
  return list;
}

const p = presets.findIndex((h) => h.bank === 0 && h.preset === PRESET);
const instrument = zones(pbag, pgen, presets[p].bag, presets[p + 1].bag).find((z) => z.has(41)).get(41).value;
const { bag } = instruments[instrument];
const seen = new Set();
const notes = [];
for (const zone of zones(ibag, igen, bag, instruments[instrument + 1].bag)) {
  // The preset plays each note twice, once through a filter: take the plain copy.
  if (!zone.has(53) || zone.has(8)) continue;
  const s = samples[zone.get(53).value];
  const root = zone.get(58)?.value ?? s.key;
  if (seen.has(root)) continue;
  seen.add(root);
  const pcm = buf.subarray(chunks.smpl.off + s.start * 2, chunks.smpl.off + s.end * 2);
  const file = `guitar-${root}.wav`;
  writeFileSync(`${OUT_DIR}/${file}`, wav(pcm, s.rate));
  notes.push({
    file,
    root,
    low: zone.get(43).lo,
    high: zone.get(43).hi,
    // Hundredths of a semitone to add when playing, to bring the recording in tune. Measured
    // once the note has settled, because the library's own tuning leaves some a little sharp.
    tune: Math.round(-1200 * Math.log2(pitchOf(pcm, s.rate) / (440 * 2 ** ((root - 69) / 12)))),
    loopStart: +((s.loopStart - s.start) / s.rate).toFixed(5),
    loopEnd: +((s.loopEnd - s.start) / s.rate).toFixed(5),
  });
}
writeFileSync(DATA, JSON.stringify(notes, null, 2) + '\n');
console.log(notes.map((n) => `${n.file} ${n.low}-${n.high}`).join('\n'));

/** The note's frequency from 0.5 to 0.8 seconds in, by comparing it with delayed copies of itself. */
function pitchOf(pcm, rate) {
  const from = Math.round(0.5 * rate);
  const x = Array.from({ length: Math.round(0.3 * rate) }, (_, i) => pcm.readInt16LE((from + i) * 2));
  const size = x.length >> 1;
  const similarity = (lag) => {
    let sum = 0;
    let power = 0;
    for (let i = 0; i < size; i++) {
      sum += x[i] * x[i + lag];
      power += x[i] * x[i] + x[i + lag] * x[i + lag];
    }
    return (2 * sum) / power;
  };
  const scores = [];
  for (let lag = Math.floor(rate / 1400); lag <= Math.ceil(rate / 70); lag++) scores[lag] = similarity(lag);
  const best = Math.max(...scores.filter(Number.isFinite));
  // The first peak nearly as strong as the best: later ones are octaves below.
  let lag = scores.findIndex((v, i) => v >= 0.9 * best && v >= scores[i - 1] && v >= scores[i + 1]);
  const [a, b, c] = [scores[lag - 1], scores[lag], scores[lag + 1]];
  lag += (a - c) / (2 * (a - 2 * b + c));
  return rate / lag;
}

/** A mono 16-bit WAV file. */
function wav(pcm, rate) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}
