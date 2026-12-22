// Dźwięk oddechówki, w całości tworzony w przeglądarce (Web Audio) — bez plików.
// Trzy warstwy: miękki akord, który jaśnieje przy wdechu i ciemnieje przy wydechu,
// cichy szum powietrza oraz delikatny dzwonek na początku każdej fazy.

export type BreathKind = "in" | "out" | "hold"

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } }

const BELL_HZ: Record<BreathKind, number> = { in: 440, hold: 554.37, out: 329.63 }

export class BreathSound {
  private ctx: AudioContext | null = null
  private master!: GainNode
  private pad!: GainNode
  private tone!: BiquadFilterNode
  private air!: GainNode
  private airTone!: BiquadFilterNode
  private on = true
  private active = false
  private restTimer: ReturnType<typeof setTimeout> | undefined

  /** Musi być wywołane z kliknięcia (albo po prime()) — inaczej telefon zablokuje dźwięk. */
  start(on: boolean) {
    this.on = on
    this.active = true
    clearTimeout(this.restTimer)
    this.session(on)
    if (this.ctx) { void this.ctx.resume(); this.setOn(on); return }
    this.build(on)
  }

  /** Odblokowuje dźwięk w trakcie kliknięcia i zasypia, aż trening dojdzie do oddechu. */
  prime() {
    if (!this.ctx) this.build(true)
    const ctx = this.ctx
    ctx?.resume().then(() => { if (!this.active && this.ctx === ctx) return ctx.suspend() }).catch(() => {})
  }

  /** Koniec oddechu w środku treningu: wycisz i oddaj dźwięk lektorowi. */
  rest(completed: boolean) {
    this.active = false
    if (!this.ctx) return
    if (completed) this.finish()
    else {
      this.glide(this.pad.gain, [[0.4, 0]])
      this.glide(this.air.gain, [[0.3, 0]])
    }
    clearTimeout(this.restTimer)
    this.restTimer = setTimeout(() => { if (!this.active) this.pause() }, completed ? 3500 : 600)
  }

  private build(on: boolean) {
    try {
      const Ctx = window.AudioContext
        ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new Ctx()
      this.ctx = ctx
      this.master = ctx.createGain()
      this.master.gain.value = on ? 1 : 0
      this.master.connect(ctx.destination)

      this.tone = ctx.createBiquadFilter()
      this.tone.type = "lowpass"
      this.tone.frequency.value = 300
      this.pad = ctx.createGain()
      this.pad.gain.value = 0
      this.tone.connect(this.pad).connect(this.master)
      // A3 – E4 – A4, każdy ton lekko rozstrojony, żeby akord „falował”.
      for (const [hz, level] of [[220, 0.6], [220.5, 0.18], [329.63, 0.38], [330.1, 0.1], [440, 0.18]]) {
        const osc = ctx.createOscillator()
        osc.type = "triangle"
        osc.frequency.value = hz
        const g = ctx.createGain()
        g.gain.value = level
        osc.connect(g).connect(this.tone)
        osc.start()
      }

      const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const ch = noise.getChannelData(0)
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1
      const src = ctx.createBufferSource()
      src.buffer = noise
      src.loop = true
      this.airTone = ctx.createBiquadFilter()
      this.airTone.type = "bandpass"
      this.airTone.frequency.value = 500
      this.airTone.Q.value = 0.8
      this.air = ctx.createGain()
      this.air.gain.value = 0
      src.connect(this.airTone).connect(this.air).connect(this.master)
      src.start()
      void ctx.resume()
    } catch {
      this.ctx = null // brak dźwięku nigdy nie może zatrzymać ćwiczenia
    }
  }

  private glide(p: AudioParam, points: [at: number, value: number][]) {
    const t = this.ctx!.currentTime
    const from = p.value
    p.cancelScheduledValues(t)
    p.setValueAtTime(from, t)
    for (const [at, value] of points) p.linearRampToValueAtTime(value, t + at)
  }

  /** `sec` — ile zostało do końca fazy. */
  phase(kind: BreathKind, sec: number, bell = true) {
    if (!this.ctx) return
    const d = Math.max(0.3, sec)
    if (kind === "in") {
      this.glide(this.pad.gain, [[d, 0.2]])
      this.glide(this.tone.frequency, [[d, 1500]])
      this.glide(this.air.gain, [[d * 0.5, 0.05], [d, 0.006]])
      this.glide(this.airTone.frequency, [[d, 1500]])
    } else if (kind === "out") {
      this.glide(this.pad.gain, [[d, 0.045]])
      this.glide(this.tone.frequency, [[d, 320]])
      this.glide(this.air.gain, [[d * 0.25, 0.055], [d, 0.003]])
      this.glide(this.airTone.frequency, [[d, 380]])
    } else {
      this.glide(this.air.gain, [[Math.min(0.4, d), 0]])
    }
    if (bell) this.bell(BELL_HZ[kind])
  }

  private bell(hz: number, delay = 0, level = 0.13) {
    if (!this.ctx) return
    const t = this.ctx.currentTime + delay
    for (const [mult, amp, len] of [[1, 1, 1.8], [2.01, 0.28, 1.1], [3.02, 0.1, 0.6]]) {
      const osc = this.ctx.createOscillator()
      const g = this.ctx.createGain()
      osc.type = "sine"
      osc.frequency.value = hz * mult
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(level * amp, t + 0.03)
      g.gain.exponentialRampToValueAtTime(0.0001, t + len)
      osc.connect(g).connect(this.master)
      osc.start(t)
      osc.stop(t + len + 0.05)
    }
  }

  /** Koniec sesji: akord cichnie, trzy dzwonki w górę. */
  finish() {
    if (!this.ctx) return
    this.glide(this.pad.gain, [[2.5, 0]])
    this.glide(this.air.gain, [[0.5, 0]])
    ;[440, 554.37, 659.25].forEach((hz, i) => this.bell(hz, i * 0.28, 0.15))
  }

  setOn(on: boolean) {
    this.on = on
    this.session(on)
    if (this.ctx) this.glide(this.master.gain, [[0.25, on ? 1 : 0]])
  }

  pause() { void this.ctx?.suspend().catch(() => {}) }
  resume() { void this.ctx?.resume().catch(() => {}) }

  close() {
    this.active = false
    clearTimeout(this.restTimer)
    this.session(false)
    void this.ctx?.close().catch(() => {})
    this.ctx = null
  }

  /** iPhone (iOS 17+): graj też przy włączonym przełączniku wyciszenia. */
  private session(active: boolean) {
    try {
      const s = (navigator as AudioSessionNavigator).audioSession
      if (s) s.type = active ? "playback" : "auto"
    } catch { /* starsze przeglądarki */ }
  }
}
