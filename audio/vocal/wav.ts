/**
 * A rendered song as a 16-bit WAV file's bytes. The real release flow will use
 * a small Android encoder for a much smaller .m4a; WAV has no dependency, so
 * the sound test can measure rendering on its own.
 */
export function encodeWav(channels: Float32Array[], sampleRate: number): Uint8Array {
  const channelCount = channels.length;
  const frames = channels[0]?.length ?? 0;
  const dataBytes = frames * channelCount * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const text = (at: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i));
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channelCount, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channelCount * 2, true);
  view.setUint16(32, channelCount * 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, dataBytes, true);

  const pcm = new Int16Array(buffer, 44, frames * channelCount);
  for (let c = 0; c < channelCount; c++) {
    const source = channels[c];
    let at = c;
    for (let i = 0; i < frames; i++) {
      const s = source[i];
      const clamped = s > 1 ? 1 : s < -1 ? -1 : s;
      pcm[at] = clamped < 0 ? clamped * 32768 : clamped * 32767;
      at += channelCount;
    }
  }
  return new Uint8Array(buffer);
}
