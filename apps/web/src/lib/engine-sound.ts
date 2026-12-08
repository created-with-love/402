import { party } from "./audio-credits";
import type { EngineSpec, RunState, Stage } from "@402/core";

type BankName = "r4" | "r5" | "r6";
type Marks = Record<string, { cylinders: number; marks: number[] }>;

interface Bank {
  samples: Float32Array;
  marks: number[];
}

const BANKS: Record<number, BankName> = { 2: "r4", 3: "r4", 4: "r4", 5: "r5", 6: "r6", 8: "r4", 10: "r5", 12: "r6" };
/** Зсув другого ряду циліндрів у частках циклу. Нерівний крок дає V8 характерне булькання. */
const ROW_OFFSET: Record<number, number> = { 8: 0.155, 10: 0.09, 12: 0.079 };

/** Вигуки натовпу: на старті, на вечірці й на фальстарті */
const CHEERS = {
  go: ["velodrome", "stadium", "fans", "clap"],
  win: ["velodrome", "f1", "chant", "concert", "bravo", "applause"],
  foul: ["laugh", "clap", "giggle"],
} as const;
type Cheer = keyof typeof CHEERS;
/** Скільки разів запис уже грав: спершу беремо ті, яких ще не чули */
const played = new Map<string, number>();

/** Може не спрацювати без https (AudioWorklet), тоді гра йде без звуку. */
export class Mixer {
  private banks = new Map<BankName, Bank>();
  readonly crowd = new Map<string, AudioBuffer>();

  private constructor(
    readonly ctx: AudioContext,
    readonly master: GainNode,
    private readonly marks: Marks,
    readonly clips: { lift: AudioBuffer; shift: AudioBuffer },
    /** Увесь звук цього мікшера: звідси його бере відео фінішу */
    readonly out: AudioNode,
  ) {
    void this.loadCrowd();
  }

  /** Старт не чекає на натовп: записи довантажуються у фоні, а без них гра обійдеться. */
  private async loadCrowd() {
    const cheers = (Object.keys(CHEERS) as Cheer[]).flatMap((kind) => CHEERS[kind].map((name) => `${kind}-${name}`));
    // Гомін перший, решта щоразу в іншому порядку, щоб і перший заїзд звучав по-різному
    for (const name of ["murmur", ...cheers.map((c) => [Math.random(), c] as const).sort((a, b) => a[0] - b[0]).map(([, c]) => c)]) {
      if (this.ctx.state === "closed") return;
      await decode(this.ctx, name, "/crowd", "m4a").then((buffer) => this.crowd.set(name, buffer), () => {});
    }
  }

  static async create(gain: number) {
    const ctx = new AudioContext();
    try {
      void ctx.resume();
      const [, marks, lift, shift] = await Promise.all([
        ctx.audioWorklet.addModule("/engine-worklet.js"),
        fetch("/engines/banks.json").then((r) => r.json() as Promise<Marks>),
        decode(ctx, "lift"),
        decode(ctx, "shift"),
      ]);
      const master = new GainNode(ctx, { gain });
      const bass = new BiquadFilterNode(ctx, { type: "lowshelf", frequency: 160, gain: 7 });
      const limiter = new DynamicsCompressorNode(ctx, { threshold: -8, knee: 6, ratio: 10, attack: 0.003, release: 0.1 });
      master.connect(bass).connect(limiter).connect(ctx.destination);
      return new Mixer(ctx, master, marks, { lift, shift }, limiter);
    } catch (error) {
      void ctx.close();
      throw error;
    }
  }

  async load(engine: EngineSpec) {
    const name = BANKS[engine.cylinders];
    if (!name || this.banks.has(name)) return;
    const buffer = await decode(this.ctx, name);
    // Позначки циклів зроблені для 32 кГц, а браузер перераховує запис у свою частоту
    const scale = this.ctx.sampleRate / 32000;
    this.banks.set(name, { samples: buffer.getChannelData(0), marks: this.marks[name].marks.map((m) => m * scale) });
  }

  bank(engine: EngineSpec) {
    return this.banks.get(BANKS[engine.cylinders]);
  }
}

async function decode(ctx: AudioContext, name: string, folder = "/engines", type = "wav") {
  const res = await fetch(`${folder}/${name}.${type}`);
  if (!res.ok) throw new Error(`Немає запису ${name}`);
  return ctx.decodeAudioData(await res.arrayBuffer());
}

export class EngineSound {
  private readonly out: GainNode;
  private readonly body: GainNode;
  private readonly tone: BiquadFilterNode;
  private readonly node: AudioWorkletNode | null = null;
  private readonly motor: OscillatorNode | null = null;
  private throttle = false;

  constructor(
    private readonly mixer: Mixer,
    private readonly engine: EngineSpec,
    pan: number,
    volume: number,
    /** Гучніший вихлоп і більше відстрілів */
    private readonly stage: Stage = 0,
  ) {
    const { ctx, master } = mixer;
    this.out = new GainNode(ctx, { gain: volume * (1 + (engine.fuel === "electric" ? 0 : stage * 0.15)) });
    this.out.connect(new StereoPannerNode(ctx, { pan })).connect(master);
    this.body = new GainNode(ctx, { gain: 0 });
    this.tone = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 600, Q: 0.5 });
    this.tone.connect(this.body).connect(this.out);

    const bank = mixer.bank(engine);
    if (bank) {
      this.node = new AudioWorkletNode(ctx, "engine", { numberOfInputs: 0, outputChannelCount: [1], processorOptions: { ...bank, offset: ROW_OFFSET[engine.cylinders], paired: engine.cylinders === 12 } });
      this.node.connect(this.tone);
    } else {
      this.motor = new OscillatorNode(ctx, { type: "triangle" });
      this.motor.connect(this.tone);
      this.motor.start();
    }
  }

  update(state: Pick<RunState, "rpm" | "shiftLeft">, throttle: boolean) {
    const now = this.out.context.currentTime;
    const set = (param: AudioParam, value: number, smooth = 0.025) => param.setTargetAtTime(value, now, smooth);
    const rev = Math.min(1, state.rpm / this.engine.redline);
    const pulling = throttle && state.shiftLeft <= 0;

    if (this.motor) {
      set(this.motor.frequency, 50 + state.rpm / 14);
      set(this.tone.frequency, 1400);
      set(this.body.gain, throttle ? 0.1 + 0.08 * rev : 0);
      return;
    }
    (this.node!.parameters as unknown as Map<string, AudioParam>).get("rpm")!.setValueAtTime(state.rpm, now);
    // Дизель глухіший: сажовий фільтр з'їдає верх
    const open = (this.engine.fuel === "diesel" ? 1100 : 7000) * (1 + this.stage * 0.25);
    set(this.tone.frequency, pulling ? open * (0.45 + 0.55 * rev) : 900);
    // Погашений тон шістки забирає у V12 гучність, що вище оберти, то більше
    const even = this.engine.cylinders === 12 ? 1 + 1.8 * Math.max(0, rev - 0.36) : 1;
    set(this.body.gain, even * (pulling ? 0.9 + 0.5 * rev : throttle ? 0.5 : 0.4));
    if (this.throttle && !throttle) for (let k = 0; k <= this.stage; k++) this.play("lift", 0.7 - k * 0.15, k * 0.28);
    this.throttle = throttle;
  }

  shift() {
    this.play("shift", 0.35 + this.stage * 0.15);
  }

  /** Відстріли теж із запису. У слабких заводських моторів і дизелів їх немає. */
  private play(clip: "lift" | "shift", gain: number, delay = 0) {
    if (this.engine.fuel !== "petrol" || (!this.stage && this.engine.powerKw < 180)) return;
    const { ctx, clips } = this.mixer;
    const source = new AudioBufferSourceNode(ctx, { buffer: clips[clip], playbackRate: 0.85 + Math.random() * 0.15 });
    source.connect(new GainNode(ctx, { gain })).connect(this.out);
    source.start(ctx.currentTime + delay);
  }

  stop(fade = 0.12) {
    const now = this.out.context.currentTime;
    this.out.gain.setTargetAtTime(0, now + fade, fade);
    this.motor?.stop(now + fade * 8);
    setTimeout(() => {
      this.node?.port.postMessage("stop");
      this.out.disconnect();
    }, fade * 8000);
  }
}

/** Глядачі, справжні записи: гомін, поки авто поруч, і вигуки в ключові моменти. */
export class CrowdSound {
  private readonly out: GainNode;
  private readonly hum: GainNode;
  private loop: AudioBufferSourceNode | null = null;

  constructor(private readonly mixer: Mixer) {
    const { ctx, master } = mixer;
    this.out = new GainNode(ctx);
    // Басова полиця мікшера розрахована на мотори, натовпу вона лише додає гулу
    this.out.connect(new BiquadFilterNode(ctx, { type: "highpass", frequency: 260 })).connect(master);
    this.hum = new GainNode(ctx, { gain: 0 });
    this.hum.connect(this.out);
  }

  /** near від 0 до 1: наскільки авто близько до людей */
  update(near: number) {
    const { ctx, crowd } = this.mixer;
    const buffer = crowd.get("murmur");
    if (!this.loop && buffer) {
      this.loop = new AudioBufferSourceNode(ctx, { buffer, loop: true, loopStart: 0.1, loopEnd: buffer.duration - 0.1 });
      this.loop.connect(this.hum);
      this.loop.start(0, 0.1 + Math.random() * (buffer.duration - 0.2));
    }
    this.hum.gain.setTargetAtTime(near * 0.5, ctx.currentTime, 0.2);
  }

  /** Випадковий запис із набору; повтор лише тоді, коли пролунали всі. */
  shout(kind: Cheer, gain: number) {
    const { ctx, crowd } = this.mixer;
    const ready = CHEERS[kind].map((name) => `${kind}-${name}`).filter((name) => crowd.has(name));
    if (!ready.length) return;
    const count = (name: string) => played.get(name) ?? 0;
    const least = Math.min(...ready.map(count));
    const fresh = ready.filter((name) => count(name) === least);
    const name = fresh[Math.floor(Math.random() * fresh.length)];
    played.set(name, least + 1);
    // Трохи інша висота й бік, щоб навіть повтор не був копією
    const source = new AudioBufferSourceNode(ctx, { buffer: crowd.get(name), playbackRate: 0.95 + Math.random() * 0.1 });
    source.connect(new GainNode(ctx, { gain })).connect(new StereoPannerNode(ctx, { pan: Math.random() * 0.8 - 0.4 })).connect(this.out);
    source.start();
  }

  stop(fade: number) {
    const now = this.out.context.currentTime;
    this.out.gain.setTargetAtTime(0, now, fade / 4);
    this.loop?.stop(now + fade * 2);
    setTimeout(() => this.out.disconnect(), fade * 2000);
  }
}

let lastTrack = "";

/** Діджей на вечірці: випадковий house, здалеку глухий і тихий, біля сцени на повну. */
export class PartyMusic {
  private readonly out: GainNode;
  private readonly tone: BiquadFilterNode;
  private source: AudioBufferSourceNode | null = null;
  private stopped = false;

  constructor(private readonly mixer: Mixer) {
    const { ctx, master } = mixer;
    this.out = new GainNode(ctx, { gain: 0 });
    this.tone = new BiquadFilterNode(ctx, { type: "lowpass", frequency: 300, Q: 0.5 });
    // Знімаємо басову полицю мікшера: вона для моторів, а трек уже зведений
    this.tone.connect(new BiquadFilterNode(ctx, { type: "lowshelf", frequency: 160, gain: -7 })).connect(this.out).connect(master);
    const fresh = party.filter((t) => t.file !== lastTrack);
    lastTrack = fresh[Math.floor(Math.random() * fresh.length)].file;
    // Вантажиться під час заїзду, до фінішу встигає
    decode(ctx, lastTrack, "/party", "m4a").then((buffer) => {
      if (this.stopped) return;
      this.source = new AudioBufferSourceNode(ctx, { buffer, loop: true });
      this.source.connect(this.tone);
      this.source.start();
    }, () => {});
  }

  /** near від 0 до 1: наскільки близько сцена */
  update(near: number, smooth = 0.12) {
    if (this.stopped) return;
    const now = this.mixer.ctx.currentTime;
    this.out.gain.setTargetAtTime(near ** 1.6, now, smooth);
    this.tone.frequency.setTargetAtTime(300 * 60 ** near, now, smooth);
  }

  stop(fade = 0.25) {
    if (this.stopped) return;
    this.stopped = true;
    const now = this.mixer.ctx.currentTime;
    this.out.gain.cancelScheduledValues(now);
    this.out.gain.setTargetAtTime(0, now, fade / 3);
    this.source?.stop(now + fade * 2);
    setTimeout(() => this.out.disconnect(), fade * 2000);
  }
}

export function beep({ ctx, master }: Mixer, high: boolean) {
  const now = ctx.currentTime;
  const osc = new OscillatorNode(ctx, { frequency: high ? 880 : 440 });
  const gain = new GainNode(ctx, { gain: 0.12 });
  gain.gain.exponentialRampToValueAtTime(0.001, now + (high ? 0.5 : 0.18));
  osc.connect(gain).connect(master);
  osc.start(now);
  osc.stop(now + 0.5);
}
