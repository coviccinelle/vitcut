import type { Segment } from '../hooks/useAudioAnalysis'

export function buildConcatFilter(segments: Segment[]) {
  const keptSegments = segments.filter((segment) => segment.keep)

  if (keptSegments.length === 0) {
    throw new Error('No kept segments available for export')
  }

  const parts: string[] = []
  keptSegments.forEach((segment, index) => {
    parts.push(
      `[0:v]trim=start=${segment.start}:end=${segment.end},setpts=PTS-STARTPTS[v${index}]`,
      `[0:a]atrim=start=${segment.start}:end=${segment.end},asetpts=PTS-STARTPTS[a${index}]`,
    )
  })

  const concatInputs = keptSegments
    .map((_, index) => `[v${index}][a${index}]`)
    .join('')

  parts.push(`${concatInputs}concat=n=${keptSegments.length}:v=1:a=1[outv][outa]`)

  return parts.join('; ')
}

export default buildConcatFilter
