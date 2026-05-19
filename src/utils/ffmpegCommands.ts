import type { Segment } from '../hooks/useAudioAnalysis'

export function buildConcatFilter(segments: Segment[]) {
  // build filter_complex that trims and concatenates kept segments
  // This is a simplified placeholder — real implementation must map timestamps precisely
  const parts: string[] = []
  segments.forEach((s, i) => {
    if (!s.keep) return
    parts.push(`[0:v]trim=start=${s.start}:end=${s.end},setpts=PTS-STARTPTS[v${i}]; [0:a]atrim=start=${s.start}:end=${s.end},asetpts=PTS-STARTPTS[a${i}]`)
  })
  const labelsV = segments.map((s, i) => (s.keep ? `[v${i}]` : '')).filter(Boolean).join('')
  const labelsA = segments.map((s, i) => (s.keep ? `[a${i}]` : '')).filter(Boolean).join('')
  const concat = `${labelsV}${labelsA}concat=n=${segments.filter(s=>s.keep).length}:v=1:a=1[outv][outa]`
  return parts.join('; ') + '; ' + concat
}

export default buildConcatFilter
