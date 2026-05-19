import type { AnalysisOptions } from '../hooks/useAudioAnalysis'

interface ControlsProps {
  options: AnalysisOptions
  onOptionsChange: (opts: AnalysisOptions) => void
}

export default function Controls({ options, onOptionsChange }: ControlsProps) {
  return (
    <div className="bg-gray-800 p-4 rounded space-y-4">
      <div>
        <label className="block text-sm font-medium mb-2">
          Silence Threshold: <span className="text-blue-400">{options.thresholdDb} dB</span>
        </label>
        <input
          type="range"
          min={-60}
          max={-20}
          step={1}
          value={options.thresholdDb}
          onChange={(e) =>
            onOptionsChange({
              ...options,
              thresholdDb: parseInt(e.target.value),
            })
          }
          className="w-full"
        />
        <p className="text-xs text-gray-400 mt-1">Range: -60 to -20 dB</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Min Silence Duration: <span className="text-blue-400">{options.minSilenceMs} ms</span>
        </label>
        <input
          type="range"
          min={100}
          max={2000}
          step={50}
          value={options.minSilenceMs}
          onChange={(e) =>
            onOptionsChange({
              ...options,
              minSilenceMs: parseInt(e.target.value),
            })
          }
          className="w-full"
        />
        <p className="text-xs text-gray-400 mt-1">Range: 100 to 2000 ms</p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Padding: <span className="text-blue-400">{options.paddingMs} ms</span>
        </label>
        <input
          type="range"
          min={0}
          max={500}
          step={10}
          value={options.paddingMs}
          onChange={(e) =>
            onOptionsChange({
              ...options,
              paddingMs: parseInt(e.target.value),
            })
          }
          className="w-full"
        />
        <p className="text-xs text-gray-400 mt-1">Range: 0 to 500 ms</p>
      </div>
    </div>
  )
}
