// Saves microphone sound as a WAV file, for testing note detection with real guitars.

/** A mono 16-bit WAV file, with `comment` stored inside it as text. */
export function toWav(samples: Float32Array, sampleRate: number, comment: string): Uint8Array<ArrayBuffer> {
  const text = new TextEncoder().encode(comment + '\0');
  const textSize = text.length + (text.length % 2);
  const info = 4 + 8 + textSize; // "INFO", then an ICMT (comment) chunk
  const data = samples.length * 2;
  const bytes = new Uint8Array(12 + 24 + 8 + info + 8 + data);
  const view = new DataView(bytes.buffer);
  let at = 0;
  const tag = (s: string) => {
    for (const c of s) bytes[at++] = c.charCodeAt(0);
  };
  const u32 = (n: number) => {
    view.setUint32(at, n, true);
    at += 4;
  };
  const u16 = (n: number) => {
    view.setUint16(at, n, true);
    at += 2;
  };
  tag('RIFF');
  u32(bytes.length - 8);
  tag('WAVE');
  tag('fmt ');
  u32(16);
  u16(1); // plain samples
  u16(1); // one channel
  u32(sampleRate);
  u32(sampleRate * 2);
  u16(2);
  u16(16);
  tag('LIST');
  u32(info);
  tag('INFO');
  tag('ICMT');
  u32(text.length);
  bytes.set(text, at);
  at += textSize;
  tag('data');
  u32(data);
  for (const s of samples) {
    view.setInt16(at, Math.round(Math.max(-1, Math.min(1, s)) * 32767), true);
    at += 2;
  }
  return bytes;
}

/** Reads a file made by `toWav`, or any mono 16-bit WAV file. */
export function fromWav(bytes: Uint8Array): { samples: Float32Array; sampleRate: number; comment: string } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4));
  let sampleRate = 0;
  let comment = '';
  let samples = new Float32Array();
  for (let at = 12; at + 8 <= bytes.length; ) {
    const id = tag(at);
    const size = view.getUint32(at + 4, true);
    const body = at + 8;
    if (id === 'fmt ') sampleRate = view.getUint32(body + 4, true);
    if (id === 'LIST' && tag(body) === 'INFO' && tag(body + 4) === 'ICMT') {
      const length = view.getUint32(body + 8, true);
      comment = new TextDecoder().decode(bytes.subarray(body + 12, body + 12 + length)).replace(/\0+$/, '');
    }
    if (id === 'data') {
      samples = Float32Array.from({ length: size / 2 }, (_, i) => view.getInt16(body + i * 2, true) / 32768);
    }
    at = body + size + (size % 2);
  }
  return { samples, sampleRate, comment };
}
