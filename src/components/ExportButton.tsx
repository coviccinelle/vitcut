import React from 'react'
import { useFFmpeg } from '../hooks/useFFmpeg'
import type { Segment } from '../hooks/useAudioAnalysis'

export default function ExportButton({ segments }: { segments: Segment[] }) {
  const { ready, runCut } = useFFmpeg()

  return (
    <div className="mt-4">
      <button disabled={!ready} onClick={() => runCut(segments as any, null as any)} className="bg-blue-600 px-4 py-2 rounded">
        Export Cut Video
      </button>
    </div>
  )
}
