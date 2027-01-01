type State = 'ready' | 'loading' | 'checking' | 'retesting' | 'blocked'
// Measure only intervals between consecutive rendered frames. Never include
// intentional pauses, downloads, shader warmup or time in hidden tabs.
export class FrameGuard {
  notify: (guard: FrameGuard) => void
  state: State = 'ready'
  baseline = 0
  previous: number | null = null
  count = 0
  warmup = 0
  fps = 0
  duration = 0
  samples = 0
  longest = 0
  priorRate: number | null = null
  constructor(onChange: (guard: FrameGuard) => void) {
    this.notify = onChange
  }
  reset() {
    this.previous = null
    this.samples = 0
    this.longest = 0
    this.duration = 0
    this.priorRate = null
  }
  get threshold() {
    return Math.max(30, Math.min(40, this.baseline * 0.7))
  }
  get checking() {
    return this.state === 'checking' || this.state === 'retesting'
  }
  get allowsAdd() {
    return this.state === 'ready' || this.state === 'checking'
  }
  change(state: State) {
    this.reset()
    this.state = state
    this.notify(this)
  }
  beginLoad() {
    // Keep accumulated frame samples across quick additions. Skip the download.
    this.previous = null
    this.state = 'loading'
    this.notify(this)
  }
  check(count: number) {
    const resume = this.state === 'loading' && count > this.count
    const retest = this.state === 'blocked' && count === this.count
    this.count = count
    this.warmup = 3
    if (resume) {
      this.state = 'checking'
      this.notify(this)
    } else this.change(!count ? 'ready' : retest ? 'retesting' : 'checking')
  }
  frame(time: number, drawn: boolean) {
    if (!drawn) {
      this.previous = null
      return
    }
    if (!this.count || this.state === 'blocked' || this.state === 'loading') return
    const prev = this.previous
    this.previous = time
    if (prev === null || time <= prev) return
    if (this.warmup > 0) {
      this.warmup--
      return
    }
    const delta = time - prev
    this.duration += delta
    this.samples++
    this.longest = Math.max(this.longest, delta)
    if (this.duration < 550 || this.samples < 3) return
    // Ignore a single long stall per window.
    const max = this.longest
    const rate = (1000 * (this.samples - 1)) / (this.duration - max)
    this.samples = 0
    this.longest = 0
    this.duration = 0
    const a = this.priorRate,
      b = rate
    this.priorRate = rate
    if (a === null) return
    this.fps = Math.round((a + b) / 2)
    if (Math.max(a, b) < this.threshold) {
      this.change('blocked')
      return
    }
    if (this.checking) {
      if (this.count <= 2 && !this.baseline) this.baseline = Math.min(a, b)
      this.change('ready')
    }
  }
}
