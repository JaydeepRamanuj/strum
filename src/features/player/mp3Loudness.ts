/**
 * How loud an MP3 frame is, read from its header fields without decoding any audio. Every frame says
 * how much its samples are scaled up ("global gain"), which follows the loudness of the music closely
 * enough to draw a waveform.
 */

function readBits(b: Uint8Array, bit: number, count: number): number {
  let value = 0;
  for (let i = bit; i < bit + count; i++) value = (value << 1) | ((b[i >> 3] >> (7 - (i & 7))) & 1);
  return value;
}

/** Relative loudness (not a fixed scale: compare frames of one song) of the layer III frame at `at`. */
export function frameLoudness(b: Uint8Array, at: number): number {
  const mpeg1 = ((b[at + 1] >> 3) & 3) === 3;
  const crc = (b[at + 1] & 1) === 0;
  const channels = b[at + 3] >> 6 === 3 ? 1 : 2;
  const granules = mpeg1 ? 2 : 1;
  // Side information: bits before the first granule, then a fixed-size block per granule and channel.
  const lead = mpeg1 ? 9 + (channels === 1 ? 5 : 3) + 4 * channels : 8 + channels;
  const block = mpeg1 ? 59 : 63;
  const start = (at + 4 + (crc ? 2 : 0)) * 8 + lead;
  if (start + block * granules * channels > b.length * 8) return 0;

  let sum = 0;
  for (let k = 0; k < granules * channels; k++) {
    const from = start + k * block;
    const dataBits = readBits(b, from, 12); // 0: the block is silent
    if (dataBits > 0) sum += 2 ** ((readBits(b, from + 21, 8) - 210) / 4);
  }
  return sum / (granules * channels);
}
