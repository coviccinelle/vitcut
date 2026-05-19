import { useFFmpeg } from '../hooks/useFFmpeg'
import type { Segment } from '../hooks/useAudioAnalysis'

interface ExportButtonProps {
  segments: Segment[]
  file: File | null
}

export default function ExportButton({ segments, file }: ExportButtonProps) {
  const { ready, loading, runCut } = useFFmpeg()

  return (
    <div className="mt-4">
      <button
        disabled={!ready || loading || !file || segments.every((segment) => !segment.keep)}
        onClick={() => runCut(segments, file)}
        className="bg-blue-600 px-4 py-2 rounded"
      >
        {loading ? 'Exporting...' : 'Export Cut Video'}
      </button>
    </div>
  )
}
