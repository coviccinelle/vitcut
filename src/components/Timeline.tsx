import React from 'react'
import type { Segment } from '../hooks/useAudioAnalysis'

export default function Timeline({ audioBuffer, segments }: { audioBuffer: AudioBuffer | null; segments: Segment[] }) {
  return (
    <div className="mt-4 bg-gray-800 h-32 rounded relative">
      {/* Placeholder timeline: render segments as colored bars */}
      {segments.map((s, i) => {
        const left = (s.start / (audioBuffer?.duration ?? 1)) * 100
        const width = ((s.end - s.start) / (audioBuffer?.duration ?? 1)) * 100
        return (
          <div key={i} style={{ left: `${left}%`, width: `${width}%` }} className={`absolute top-0 bottom-0 ${s.keep ? 'bg-green-500' : 'bg-gray-600'}`} />
        )
      })}
    </div>
  )
}
