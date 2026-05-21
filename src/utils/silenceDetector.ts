export type Segment = { start: number; end: number; keep: boolean }

function mergeAdjacent(segments: Segment[]) {
  if (!segments.length) return segments
  const merged: Segment[] = [segments[0]]

  for (let i = 1; i < segments.length; i++) {
    const current = segments[i]
    const last = merged[merged.length - 1]

    if (last.keep === current.keep && Math.abs(last.end - current.start) < 1e-6) {
      last.end = current.end
      continue
    }

    merged.push({ ...current })
  }

  return merged
}

function expandKeepSegments(segments: Segment[], paddingSeconds: number, totalDuration: number) {
  const expanded = segments.map((segment) => {
    if (!segment.keep) return { ...segment }
    return {
      ...segment,
      start: Math.max(0, segment.start - paddingSeconds),
      end: Math.min(totalDuration, segment.end + paddingSeconds),
    }
  })

  return mergeAdjacent(expanded)
}

function absorbShortFlipSegments(segments: Segment[], minKeepMs: number, minCutMs: number) {
  const result = segments.map((segment) => ({ ...segment }))

  for (let i = 1; i < result.length - 1; i++) {
    const prev = result[i - 1]
    const current = result[i]
    const next = result[i + 1]
    const durationMs = (current.end - current.start) * 1000
    const minMs = current.keep ? minKeepMs : minCutMs

    if (durationMs < minMs && prev.keep === next.keep) {
      current.keep = prev.keep
    }
  }

  return mergeAdjacent(result)
}

export function detectSilence(
  channelData: Float32Array,
  sampleRate: number,
  opts?: { frameMs?: number; thresholdDb?: number; minSilenceMs?: number; paddingMs?: number },
) {
  const frameMs = opts?.frameMs ?? 20
  const thresholdDb = opts?.thresholdDb ?? -40
  const minSilenceMs = opts?.minSilenceMs ?? 300
  const paddingMs = opts?.paddingMs ?? 100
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

  const totalDuration = channelData.length / sampleRate
  let normalized = mergeAdjacent(filtered)
  normalized = absorbShortFlipSegments(normalized, 250, minSilenceMs)
  normalized = expandKeepSegments(normalized, paddingMs / 1000, totalDuration)
  normalized = absorbShortFlipSegments(normalized, 250, minSilenceMs)
  normalized = mergeAdjacent(normalized)

  return normalized
}

export default detectSilence
