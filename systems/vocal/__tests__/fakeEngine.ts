import assert from 'node:assert/strict';

/**
 * A stand-in for the native audio engine that records what it's asked to do.
 * The real one only exists on a phone. This one catches the mistakes that would
 * never crash there, just sound wrong or hang: wrong start points, the voice not
 * reaching the speakers, too many changes for the engine's queue.
 */

export class FakeParam {
  value = 0;
  events: { kind: string; value?: number; at: number; length?: number }[] = [];
  setValueAtTime(value: number, at: number) {
    this.events.push({ kind: 'set', value, at });
  }
  linearRampToValueAtTime(value: number, at: number) {
    this.events.push({ kind: 'linear', value, at });
  }
  exponentialRampToValueAtTime(value: number, at: number) {
    this.events.push({ kind: 'exp', value, at });
  }
  cancelScheduledValues(at: number) {
    this.events.push({ kind: 'cancel', at });
  }
  setTargetAtTime(value: number, at: number) {
    this.events.push({ kind: 'target', value, at });
  }
  setValueCurveAtTime(values: Float32Array, at: number, duration: number) {
    // The real engine reads the array's whole underlying buffer, so a partial view plays the wrong data.
    assert.equal(values.byteOffset, 0, 'a curve must own its buffer');
    assert.equal(values.buffer.byteLength, values.byteLength, 'a curve must own its buffer');
    this.events.push({ kind: 'curve', at, length: values.length, value: duration });
  }
}

export class FakeNode {
  outputs: (FakeNode | FakeParam)[] = [];
  started: { when: number; offset: number } | null = null;
  stopped = false;
  gain = new FakeParam();
  frequency = new FakeParam();
  Q = new FakeParam();
  delayTime = new FakeParam();
  pan = new FakeParam();
  playbackRate = new FakeParam();
  detune = new FakeParam();
  loop = false;
  buffer: unknown = null;
  curve: unknown = null;
  type = '';
  normalize = false;
  constructor(
    public ctx: FakeContext,
    public kind: string,
    public options?: unknown
  ) {
    ctx.changes++;
    ctx.nodes.push(this);
  }
  connect(target: FakeNode) {
    this.ctx.changes++;
    this.outputs.push(target);
    return target;
  }
  disconnect() {
    this.outputs = [];
  }
  start(when: number, offset = 0) {
    this.started = { when, offset };
  }
  stop() {
    this.stopped = true;
  }
}

export class FakeBuffer {
  readonly channels: Float32Array[];
  readonly numberOfChannels: number;
  constructor(
    channels: number,
    public readonly length: number,
    public readonly sampleRate: number,
    data?: Float32Array
  ) {
    this.numberOfChannels = channels;
    this.channels = Array.from({ length: channels }, () => (data ? data : new Float32Array(length)));
  }
  get duration() {
    return this.length / this.sampleRate;
  }
  getChannelData(channel: number) {
    return this.channels[channel];
  }
  copyToChannel(source: Float32Array, channel: number) {
    // The engine trap, enforced: it copies the source's whole underlying buffer.
    assert.equal(source.byteOffset, 0, 'copyToChannel must get an array that owns its buffer');
    assert.equal(source.buffer.byteLength, source.byteLength, 'copyToChannel must get an array that owns its buffer');
    assert.ok(source.length <= this.channels[channel].length, 'copyToChannel would overrun the buffer');
    this.channels[channel].set(source);
  }
}

export class FakeContext {
  changes = 0;
  nodes: FakeNode[] = [];
  currentTime = 10;
  sampleRate = 48000;
  destination = new FakeNode(this, 'destination');
  createGain = () => new FakeNode(this, 'gain');
  createWaveShaper = () => new FakeNode(this, 'shaper');
  createBufferSource = (options?: unknown) => new FakeNode(this, 'source', options);
  createBiquadFilter = () => new FakeNode(this, 'filter');
  createConvolver = () => new FakeNode(this, 'convolver');
  createDelay = () => new FakeNode(this, 'delay');
  createStereoPanner = () => new FakeNode(this, 'panner');
  createBuffer = (channels: number, length: number, rate: number) => new FakeBuffer(channels, length, rate);
  sourceOf(buffer: unknown): FakeNode {
    const found = this.nodes.find((n) => n.kind === 'source' && n.buffer === buffer);
    assert.ok(found, 'that buffer has a source');
    return found;
  }
  reaches(from: FakeNode, target: FakeNode, seen = new Set<FakeNode>()): boolean {
    if (from === target) return true;
    if (seen.has(from)) return false;
    seen.add(from);
    return from.outputs.some((n) => n instanceof FakeNode && this.reaches(n, target, seen));
  }
}
