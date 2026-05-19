import React from 'react'
import DropZone from './components/DropZone'
import Timeline from './components/Timeline'
import Controls from './components/Controls'
import ExportButton from './components/ExportButton'
import WordFilter from './components/WordFilter'
import { useAudioAnalysis } from './hooks/useAudioAnalysis'
import './index.css'

export default function App() {
  const { state, audioBuffer, segments, analyzeFile } = useAudioAnalysis()

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-semibold mb-4">VitCut — Offline Auto Video Cutter</h1>
        <DropZone onFile={analyzeFile} state={state} />
        {state !== 'idle' && (
          <div className="mt-6">
            <Controls />
            <Timeline audioBuffer={audioBuffer} segments={segments} />
            <WordFilter />
            <ExportButton segments={segments} />
          </div>
        )}
      </div>
    </div>
  )
}
