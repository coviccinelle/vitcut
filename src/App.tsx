import { useState } from 'react'
import DropZone from './components/DropZone'
import Timeline from './components/Timeline'
import Controls from './components/Controls'
import ExportButton from './components/ExportButton'
import WordFilter from './components/WordFilter'
import { useAudioAnalysis, type AnalysisOptions } from './hooks/useAudioAnalysis'
import './index.css'

export default function App() {
  const [options, setOptions] = useState<AnalysisOptions>({
    thresholdDb: -40,
    minSilenceMs: 500,
    paddingMs: 100,
  })

  const { state, audioBuffer, segments, analyzeFile } = useAudioAnalysis(options)

  // Calculate stats
  const totalDuration = audioBuffer?.duration ?? 0
  const keptDuration = segments.reduce((sum, s) => (s.keep ? sum + (s.end - s.start) : sum), 0)
  const cutDuration = totalDuration - keptDuration
  const keptCount = segments.filter(s => s.keep).length

  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60)
    const s = (secs % 60).toFixed(2)
    return `${mins}m ${s}s`
  }

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-6">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">VitCut — Offline Auto Video Cutter</h1>
        
        <DropZone onFile={analyzeFile} state={state} />
        
        {state !== 'idle' && audioBuffer && (
          <div className="mt-8 space-y-6">
            <Controls options={options} onOptionsChange={setOptions} />
            
            <Timeline audioBuffer={audioBuffer} segments={segments} />
            
            <div className="bg-gray-800 p-4 rounded text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-gray-400">Total Duration</p>
                  <p className="text-lg font-semibold">{formatTime(totalDuration)}</p>
                </div>
                <div>
                  <p className="text-gray-400">Kept Segments</p>
                  <p className="text-lg font-semibold">{keptCount} ({formatTime(keptDuration)})</p>
                </div>
                <div>
                  <p className="text-gray-400">Cut Duration</p>
                  <p className="text-lg font-semibold text-red-400">{formatTime(cutDuration)}</p>
                </div>
                <div>
                  <p className="text-gray-400">Kept Ratio</p>
                  <p className="text-lg font-semibold text-green-400">{totalDuration > 0 ? ((keptDuration / totalDuration) * 100).toFixed(1) : 0}%</p>
                </div>
              </div>
            </div>
            
            <WordFilter />
            <ExportButton segments={segments} />
          </div>
        )}
      </div>
    </div>
  )
}
