/**
 * Грає справжній запис розгону, розрізаний на робочі цикли двигуна. Для поточних обертів бере цикли,
 * записані на майже таких самих, тож тембр лишається живим, а висота тону змінюється ледь-ледь.
 * V8, V10 і V12 це два ряди R4, R5 або R6, зсунуті по фазі на offset робочого циклу.
 * З paired обидва ряди грають той самий цикл запису: тоді тон рядного мотора взаємно гаситься
 * і лишається вдвічі вищий, як у V12 з рівним кроком спалахів.
 */
class EngineProcessor extends AudioWorkletProcessor {
  static get parameterDescriptors() {
    return [{ name: "rpm", defaultValue: 900, automationRate: "k-rate" }];
  }

  constructor({ processorOptions: { samples, marks, offset, paired } }) {
    super();
    this.samples = samples;
    this.marks = marks;
    // Оберти кожного циклу, згладжені й неспадні, щоб пошук за обертами був однозначним
    let top = 0;
    this.rpms = Array.from({ length: marks.length - 2 }, (_, i) => {
      const a = Math.max(0, i - 2);
      const b = Math.min(marks.length - 1, i + 3);
      return (top = Math.max(top, (120 * sampleRate * (b - a)) / (marks[b] - marks[a])));
    });
    this.rpm = 0;
    this.rows = offset ? [{ phase: 1 }, { phase: 1 - offset }] : [{ phase: 1 }];
    this.paired = paired;
    this.last = -1;
    this.grains = [];
    this.port.onmessage = () => (this.stopped = true);
  }

  pick() {
    let i = this.rpms.findIndex((r) => r >= this.rpm);
    if (i < 0) i = this.rpms.length - 1;
    // Сусідні цикли навмання, бо повтор одного й того самого чути як гудіння
    const spread = 5;
    const from = Math.max(0, Math.min(this.rpms.length - spread, i - 2));
    let k;
    do k = from + Math.floor(Math.random() * spread);
    while (k === this.last);
    this.last = k;
    return k;
  }

  process(_, [[out]], { rpm: [target] }) {
    if (!this.rpm) this.rpm = target;
    for (let s = 0; s < out.length; s++) {
      this.rpm += (target - this.rpm) * 0.0015;
      const period = (120 * sampleRate) / this.rpm;
      for (const row of this.rows) {
        row.phase += 1 / period;
        if (row.phase < 1) continue;
        row.phase -= 1;
        const k = this.paired && row !== this.rows[0] ? this.last : this.pick();
        const length = this.marks[k + 2] - this.marks[k];
        this.grains.push({ at: this.marks[k], pos: 0, length, step: length / (2 * period) });
      }
      let v = 0;
      for (const g of this.grains) {
        const p = g.at + g.pos;
        const i = Math.floor(p);
        const f = p - i;
        v += (this.samples[i] * (1 - f) + this.samples[i + 1] * f) * (0.5 - 0.5 * Math.cos((2 * Math.PI * g.pos) / g.length));
        g.pos += g.step;
      }
      if (this.grains.some((g) => g.pos >= g.length)) this.grains = this.grains.filter((g) => g.pos < g.length);
      out[s] = v / Math.sqrt(this.rows.length);
    }
    return !this.stopped;
  }
}

registerProcessor("engine", EngineProcessor);
