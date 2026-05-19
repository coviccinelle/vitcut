import type { Segment } from '../hooks/useAudioAnalysis'

interface SegmentListProps {
  segments: Segment[]
  selectedIndex: number
  onSelect: (index: number) => void
  onToggle: (index: number) => void
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}:${remainingSeconds.toFixed(2).padStart(5, '0')}`
}

export default function SegmentList({ segments, selectedIndex, onSelect, onToggle }: SegmentListProps) {
  return (
    <div className="bg-gray-800 rounded p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h2 className="text-lg font-semibold">Segment List</h2>
          <p className="text-xs text-gray-400">Click a row to select, use K/X to keep or cut</p>
        </div>
        <div className="text-xs text-gray-400">{segments.length} segments</div>
      </div>

      <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
        {segments.map((segment, index) => {
          const active = index === selectedIndex

          return (
            <button
              key={`${segment.start}-${segment.end}-${index}`}
              type="button"
              onClick={() => onSelect(index)}
              className={`w-full text-left rounded border px-3 py-2 transition-colors ${
                active ? 'border-blue-400 bg-blue-500/10' : 'border-gray-700 bg-gray-900/60 hover:border-gray-500'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium">
                    {index + 1}. {segment.keep ? 'Keep' : 'Cut'}
                  </div>
                  <div className="text-xs text-gray-400">
                    {formatTime(segment.start)} → {formatTime(segment.end)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-1 rounded ${segment.keep ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                    {segment.keep ? 'Kept' : 'Cut'}
                  </span>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(event) => {
                      event.stopPropagation()
                      onToggle(index)
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        onToggle(index)
                      }
                    }}
                    className="text-xs px-2 py-1 rounded bg-gray-700 text-gray-200 hover:bg-gray-600"
                  >
                    Toggle
                  </span>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}