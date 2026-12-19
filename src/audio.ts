// Only the current analyser window is inspected. No MediaRecorder, speech recognition or uploads.
export type Reading = { time: number; pitch: number; level: number }
export type Result = {
  seconds: number
  rate: number
  pitchRange: number | null
  pauses: number
  manual: boolean
}

export function pitchHz(samples: Float32Array, sampleRate: number) {
  // Normalized autocorrelation. Prefer the earliest strong peak to reduce octave errors.
  const start = Math.floor(sampleRate / 450),
    end = Math.ceil(sampleRate / 70)
  const width = Math.min(end, samples.length - end)
  let prev = 0,
    prev2 = 0,
    best = 0,
    lag = 0
  if (width < start) return 0
  for (let offset = start - 1; offset <= end + 1; offset++) {
    let xy = 0,
      xx = 0,
      yy = 0
    for (let i = 0; i < width - 1; i += 2) {
      const x = samples[i],
        y = samples[i + offset]
      xy += x * y
      xx += x * x
      yy += y * y
    }
    const corr = xy / (Math.sqrt(xx * yy) || 1)
    if (prev >= 0.58 && prev > prev2 && prev > corr && prev > best + 0.07) {
      best = prev
      lag = offset - 1
    }
    prev2 = prev
    prev = corr
  }
  return lag ? sampleRate / lag : 0
}

export const silenceLimit = 2.5
// Reject isolated clicks, requiring three voiced windows within 300 ms.
// Use the same boundaries for the live clock, automatic stop and feedback.
export function speechClock(frames: Reading[], now: number) {
  const audible = frames.filter((f) => f.level > 0.009 && f.pitch > 0)
  const spoken = audible.filter((_, i) => {
    const from = Math.max(0, i - 2)
    for (let j = from; j <= i && j + 2 < audible.length; j++)
      if (audible[j + 2].time - audible[j].time < 0.3) return true
    return false
  })
  const start = spoken[0]?.time
  const end = spoken.at(-1)?.time
  const seconds = end === undefined ? 0 : end - start + 0.06
  const silence = end === undefined ? 0 : Math.max(0, now - end)
  return { spoken, seconds, silence, finished: silence >= silenceLimit }
}

export function estimate(count: number, elapsed: number, readings: Reading[] | null): Result | null {
  const clock = speechClock(readings ?? [], elapsed)
  const { spoken } = clock
  const seconds = readings ? clock.seconds : elapsed
  if (seconds < 1 || (readings && spoken.length < 10)) return null
  let pauses = 0
  for (let i = 1; i < spoken.length; i++) if (spoken[i].time - spoken[i - 1].time > 0.55) pauses++
  const tones = spoken.map((r) => r.pitch).sort((a, b) => a - b)
  const pitchRange =
    tones.length < 18
      ? null
      : 12 * Math.log2(tones[Math.floor(tones.length * 0.9)] / tones[Math.floor(tones.length * 0.1)])
  return { seconds, rate: Math.round((60 * count) / seconds), pitchRange, pauses, manual: !readings }
}

export function paceTip(rate: number) {
  if (rate > 270 || rate < 45)
    return 'Tiden verkar ovanlig för texten. Prova igen. Läs hela stycket en gång i samtalstempo.'
  if (rate > 165)
    return 'Tempot är högt för den här övningen. Vila en kort stund efter huvudpoängen så får den tid att landa.'
  if (rate < 105)
    return 'Du läser i lugnt tempo. Prova att binda ihop småorden och spara pausen till nästa tanke.'
  return 'Du ligger inom övningens riktmärke. Prova nu att sakta in precis före nyckelordet.'
}
export function pitchTip(range: number | null, stress: string) {
  if (range === null || range > 14)
    return (
      'Tonhöjden gick inte att mäta säkert. Försök igen i en tystare miljö eller pröva att betona ”' +
      stress +
      '” själv.'
    )
  return (
    (range < 3
      ? 'Tonhöjden varierade lite. Lyft rösten lätt på ”'
      : range > 9
        ? 'Tonhöjden varierade mycket. Prova ett lugnare omtag med betoning på ”'
        : 'Du varierade tonhöjden. Pröva nu att ge lite extra tyngd åt ”') +
    stress +
    '” och låt resten vila.'
  )
}

// A cancelled permission prompt can still resolve later. Stop its stream immediately.
export function microphone(
  onReady: () => void,
  onFrame: (level: number, pitch: number) => void,
  onError: () => void,
) {
  let context: AudioContext | undefined, stream: MediaStream | undefined, timer: number | undefined
  let stopped = false
  function stop() {
    stopped = true
    clearInterval(timer)
    stream?.getTracks().forEach((track) => track.stop())
    if (context && context.state !== 'closed') void context.close().catch(() => {})
  }
  async function begin() {
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Error()
      context = new AudioContext()
      await context.resume()
      if (stopped) return
      stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 }, video: false })
      if (stopped) {
        stop()
        return
      }
      const analyser = context.createAnalyser()
      analyser.fftSize = 4096
      const rate = context.sampleRate
      const samples = new Float32Array(analyser.fftSize)
      context.createMediaStreamSource(stream).connect(analyser)
      stream.getAudioTracks()[0].addEventListener('ended', () => {
        if (!stopped) {
          stop()
          onError()
        }
      })
      onReady()
      timer = window.setInterval(() => {
        analyser.getFloatTimeDomainData(samples)
        let sum = 0
        for (const v of samples) sum += v * v
        const level = Math.sqrt(sum / samples.length)
        onFrame(level, level > 0.009 ? pitchHz(samples, rate) : 0)
      }, 60)
    } catch {
      if (!stopped) {
        stop()
        onError()
      }
    }
  }
  void begin()
  return stop
}
