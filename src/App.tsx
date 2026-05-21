import { useEffect, useMemo, useRef, useState } from 'react'
import DropZone from './components/DropZone'
import Timeline from './components/Timeline'
import Controls from './components/Controls'
import ExportButton from './components/ExportButton'
import SegmentList from './components/SegmentList'
import WordFilter from './components/WordFilter'
import type { Segment } from './hooks/useAudioAnalysis'
import { useAudioAnalysis, type AnalysisOptions } from './hooks/useAudioAnalysis'
import './index.css'

export default function App() {
  const [options, setOptions] = useState<AnalysisOptions>({
    thresholdDb: -40,
    minSilenceMs: 500,
    paddingMs: 100,
  })

  const [editableSegments, setEditableSegments] = useState<Segment[]>([])
  const [selectedSegmentIndex, setSelectedSegmentIndex] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null)
  const [videoCurrentTime, setVideoCurrentTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const originalPreviewUrlRef = useRef<string | null>(null)
  const playbackCheckIntervalRef = useRef<number | null>(null)

  const { state, audioBuffer, segments, analyzeFile, audioFile } = useAudioAnalysis(options)

  const selectedSegment = useMemo(
    () => editableSegments[selectedSegmentIndex],
    [editableSegments, selectedSegmentIndex],
  )

  const keptDuration = useMemo(
    () => editableSegments.reduce((sum, segment) => (segment.keep ? sum + (segment.end - segment.start) : sum), 0),
    [editableSegments],
  )


  useEffect(() => {
    setEditableSegments(segments)
    setSelectedSegmentIndex((current) => Math.min(current, Math.max(segments.length - 1, 0)))
  }, [segments])

  // Set up original video URL when audioFile changes
  useEffect(() => {
    if (!audioFile) {
      if (originalPreviewUrlRef.current) {
        URL.revokeObjectURL(originalPreviewUrlRef.current)
        originalPreviewUrlRef.current = null
      }
      setVideoPreviewUrl(null)
      setVideoCurrentTime(0)
      return
    }

    const url = URL.createObjectURL(audioFile)
    originalPreviewUrlRef.current = url
    setVideoPreviewUrl(url)
    setVideoCurrentTime(0)

    return () => {
      URL.revokeObjectURL(url)
      if (originalPreviewUrlRef.current === url) {
        originalPreviewUrlRef.current = null
      }
    }
  }, [audioFile])

  // Cut-aware playback: skip over cut sections automatically
  useEffect(() => {
    if (!videoRef.current || !editableSegments.length) return

    if (playbackCheckIntervalRef.current) {
      clearInterval(playbackCheckIntervalRef.current)
    }

    if (!isPlaying) return

    // Check every 100ms if we're in a cut section and skip if needed
    playbackCheckIntervalRef.current = window.setInterval(() => {
      if (!videoRef.current) return
      const currentTime = videoRef.current.currentTime
      const duration = videoRef.current.duration

      if (!Number.isFinite(currentTime) || !Number.isFinite(duration)) return

      // Find if current time is in a cut segment
      const cutSegment = editableSegments.find(
        (seg) => !seg.keep && currentTime >= seg.start && currentTime < seg.end,
      )

      if (cutSegment) {
        // Skip to the end of the cut segment (or start of next kept segment)
        videoRef.current.currentTime = cutSegment.end
      }
    }, 100)

    return () => {
      if (playbackCheckIntervalRef.current) {
        clearInterval(playbackCheckIntervalRef.current)
        playbackCheckIntervalRef.current = null
      }
    }
  }, [isPlaying, editableSegments])

  const toggleSegment = (index: number) => {
    setEditableSegments((currentSegments) =>
      currentSegments.map((segment, segmentIndex) =>
        segmentIndex === index ? { ...segment, keep: !segment.keep } : segment,
      ),
    )
  }

  const invertSegments = () => {
    setEditableSegments((currentSegments) => currentSegments.map((segment) => ({ ...segment, keep: !segment.keep })))
  }

  const selectSegment = (index: number) => {
    setSelectedSegmentIndex(index)
    if (!videoRef.current) return

    // Seek to the start of the selected segment
    videoRef.current.currentTime = editableSegments[index].start
    setVideoCurrentTime(editableSegments[index].start)
  }

  const onTimelineSeek = (time: number) => {
    if (!videoRef.current) return
    videoRef.current.currentTime = time
    setVideoCurrentTime(time)
  }

  const setCurrentKeep = (keep: boolean) => {
    setEditableSegments((currentSegments) =>
      currentSegments.map((segment, index) =>
        index === selectedSegmentIndex ? { ...segment, keep } : segment,
      ),
    )
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!editableSegments.length) return
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return

      if (event.key === 'ArrowLeft' || event.key === 'j') {
        event.preventDefault()
        setSelectedSegmentIndex((current) => Math.max(0, current - 1))
        return
      }

      if (event.key === 'ArrowRight' || event.key === 'l') {
        event.preventDefault()
        setSelectedSegmentIndex((current) => Math.min(editableSegments.length - 1, current + 1))
        return
      }

      if (event.key === 'k') {
        event.preventDefault()
        setCurrentKeep(true)
        return
      }

      if (event.key === 'x') {
        event.preventDefault()
        setCurrentKeep(false)
        return
      }

      if (event.key === '+') {
        event.preventDefault()
        setZoom((current) => Math.min(8, Number((current + 0.5).toFixed(1))))
        return
      }

      if (event.key === '-') {
        event.preventDefault()
        setZoom((current) => Math.max(1, Number((current - 0.5).toFixed(1))))
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [editableSegments.length, selectedSegmentIndex])

  const totalDuration = audioBuffer?.duration ?? 0
  const cutDuration = totalDuration - keptDuration
  const keptCount = editableSegments.filter((segment) => segment.keep).length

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

            <div className="bg-gray-800 rounded p-4 space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="text-lg font-semibold">Timeline Zoom</h2>
                  <p className="text-xs text-gray-400">Use the slider or +/- keys to zoom in and out</p>
                </div>
                <div className="text-sm text-gray-300">{zoom.toFixed(1)}x</div>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                step={0.5}
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
                className="w-full"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={invertSegments}>Invert</button>
            </div>

            {videoPreviewUrl && (
              <div className="bg-black rounded overflow-hidden border border-gray-700">
                <video
                  ref={videoRef}
                  className="w-full max-h-80 bg-black"
                  controls
                  src={videoPreviewUrl}
                  onTimeUpdate={(event) => setVideoCurrentTime(event.currentTarget.currentTime)}
                  onSeeked={(event) => setVideoCurrentTime(event.currentTarget.currentTime)}
                  onLoadedMetadata={(event) => setVideoCurrentTime(event.currentTarget.currentTime)}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  onEnded={() => setIsPlaying(false)}
                />
                <div className="px-3 py-2 text-xs text-gray-400 border-t border-gray-700">
                  Playing original video. Playback automatically skips cut sections.{' '}
                  <span className="font-semibold">Kept: {formatTime(keptDuration)}</span>{' '}
                </div>
              </div>
            )}

            <Timeline
              audioBuffer={audioBuffer}
              segments={editableSegments}
              onSelectSegment={selectSegment}
              onSeekTime={onTimelineSeek}
              selectedIndex={selectedSegmentIndex}
              zoom={zoom}
              playheadTime={videoCurrentTime}
            />

            <SegmentList
              segments={editableSegments}
              selectedIndex={selectedSegmentIndex}
              onSelect={selectSegment}
              onToggle={toggleSegment}
            />

            {selectedSegment && (
              <div className="bg-gray-800 rounded p-4 text-sm text-gray-200">
                <div className="font-semibold mb-2">Selected Segment</div>
                <div>Index: {selectedSegmentIndex + 1}</div>
                <div>Range: {formatTime(selectedSegment.start)} → {formatTime(selectedSegment.end)}</div>
                <div>Status: {selectedSegment.keep ? 'Kept' : 'Cut'}</div>
                <div className="mt-2 text-gray-400">Shortcuts: Left/Right or J/L to move, K keep, X cut, +/- zoom.</div>
              </div>
            )}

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
                  <p className="text-lg font-semibold text-green-400">
                    {totalDuration > 0 ? ((keptDuration / totalDuration) * 100).toFixed(1) : 0}%
                  </p>
                </div>
              </div>
            </div>

            <WordFilter />
            <ExportButton segments={editableSegments} file={audioFile} />
          </div>
        )}
      </div>
    </div>
  )
}
