/** Synthetic MP3 bytes for tests. */

/** MPEG-1 layer III, 128 kbps, 44.1 kHz, stereo: 417 bytes (418 with padding), 1152 samples. */
export function frame(padding = false, fill = 0x55): Uint8Array {
  const length = padding ? 418 : 417;
  const b = new Uint8Array(length).fill(fill);
  b.set([0xff, 0xfb, padding ? 0x92 : 0x90, 0x00]);
  return b;
}

/** First frame carrying a Xing/Info header instead of audio. */
export function infoFrame(): Uint8Array {
  const b = frame(false, 0);
  b.set(
    [...'Info'].map((c) => c.charCodeAt(0)),
    4 + 32,
  );
  return b;
}

export function id3(bodySize: number): Uint8Array {
  const b = new Uint8Array(10 + bodySize);
  b.set([0x49, 0x44, 0x33, 4, 0, 0]);
  b.set(
    [(bodySize >> 21) & 0x7f, (bodySize >> 14) & 0x7f, (bodySize >> 7) & 0x7f, bodySize & 0x7f],
    6,
  );
  return b;
}

export function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/** An MP3 file: ID3 tag, Info frame, then `count` audio frames. */
export function mp3File(count: number): Uint8Array {
  const frames = Array.from({ length: count }, (_, i) => frame(i % 3 === 0));
  return concat(id3(300), infoFrame(), ...frames);
}

/** Seconds in one of the frames above. */
export const FRAME_SEC = 1152 / 44100;
