import { useEffect, useMemo, useState } from 'react'
import { useFFmpeg } from '../hooks/useFFmpeg'
import type { Segment } from '../hooks/useAudioAnalysis'

interface ExportButtonProps {
  segments: Segment[]
  file: File | null
}

export default function ExportButton({ segments, file }: ExportButtonProps) {
  const { ready, loading, progress, status, runCut } = useFFmpeg()
  const defaultName = useMemo(() => {
    if (!file) return 'video-cut'
    return `${file.name.replace(/\.[^.]+$/, '')}-cut`
  }, [file])
  const [outputName, setOutputName] = useState(defaultName)

  useEffect(() => {
    setOutputName(defaultName)
  }, [defaultName])

  return (
    <div className="mt-4 bg-gray-800 rounded p-4 space-y-3">
      <div>
        <label className="block text-sm font-medium mb-2">Output file name (.mp4)</label>
        <input
          type="text"
          value={outputName}
          onChange={(event) => setOutputName(event.target.value)}
          className="w-full p-2 rounded bg-gray-900 border border-gray-700 text-gray-100"
          placeholder="video-cut"
        />
      </div>

      <div>
        <div className="flex items-center justify-between text-xs text-gray-300 mb-1">
          <span>{status}</span>
          <span>{progress}%</span>
        </div>
        <div className="w-full h-2 rounded bg-gray-700 overflow-hidden">
          <div
            className="h-full bg-blue-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <button
        disabled={!ready || loading || !file || segments.every((segment) => !segment.keep)}
        onClick={() => runCut(segments, file, outputName)}
        className="bg-blue-600 px-4 py-2 rounded"
      >
        {loading ? 'Exporting...' : 'Export Cut Video'}
      </button>
    </div>
  )
}
