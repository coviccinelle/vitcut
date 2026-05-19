export type Segment = { start: number; end: number; keep: boolean }

export function detectSilence(channelData: Float32Array, sampleRate: number, opts?: { frameMs?: number; thresholdDb?: number; minSilenceMs?: number }) {
  const frameMs = opts?.frameMs ?? 20
  const thresholdDb = opts?.thresholdDb ?? -40
  const minSilenceMs = opts?.minSilenceMs ?? 300
  const frameSize = Math.floor((frameMs / 1000) * sampleRate)
  const frames: boolean[] = []
  for (let i = 0; i < channelData.length; i += frameSize) {
    let sum = 0
    for (let j = i; j < i + frameSize && j < channelData.length; j++) sum += channelData[j] * channelData[j]
    const rms = Math.sqrt(sum / frameSize)
    const db = 20 * Math.log10(rms + 1e-9)
    frames.push(db < thresholdDb)
  }
  const segs: Segment[] = []
  let curSil = frames[0]
  let curStartFrame = 0
  for (let i = 1; i < frames.length; i++) {
    if (frames[i] !== curSil) {
      const startTime = (curStartFrame * frameSize) / sampleRate
      const endTime = (i * frameSize) / sampleRate
      segs.push({ start: startTime, end: endTime, keep: !curSil })
      curSil = frames[i]
      curStartFrame = i
    }
  }
  // last
  const lastStart = (curStartFrame * frameSize) / sampleRate
  const lastEnd = channelData.length / sampleRate
  segs.push({ start: lastStart, end: lastEnd, keep: !curSil })

  // filter short silent segments
  const minSilenceFrames = Math.ceil((minSilenceMs / frameMs))
  const filtered: Segment[] = []
  for (const s of segs) {
    if (!s.keep) {
      const lengthFrames = Math.round(((s.end - s.start) * 1000) / frameMs)
      if (lengthFrames < minSilenceFrames) {
        filtered.push({ start: s.start, end: s.end, keep: true })
        continue
      }
    }
    filtered.push(s)
  }
  return filtered
}

export default detectSilence
