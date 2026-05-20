import { useEffect, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import type { Segment } from '../hooks/useAudioAnalysis'

interface TimelineProps {
  audioBuffer: AudioBuffer | null
  segments: Segment[]
  onToggleSegment?: (index: number) => void
  onSelectSegment?: (index: number) => void
  selectedIndex?: number
  zoom?: number
  playheadTime?: number
}

export default function Timeline({
  audioBuffer,
  segments,
  onToggleSegment,
  onSelectSegment,
  selectedIndex,
  zoom = 1,
  playheadTime = 0,
}: TimelineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [canvasWidth, setCanvasWidth] = useState(0)

  useEffect(() => {
    if (!containerRef.current) return

    const resizeObserver = new ResizeObserver(() => {
      setCanvasWidth(containerRef.current?.offsetWidth ?? 0)
    })

    resizeObserver.observe(containerRef.current)
    setCanvasWidth(containerRef.current.offsetWidth)
    return () => resizeObserver.disconnect()
  }, [])

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current || !audioBuffer || canvasWidth <= 0) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const rect = containerRef.current.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    const displayWidth = rect.width * zoom
    canvas.width = displayWidth * dpr
    canvas.height = 80 * dpr
    canvas.style.width = `${displayWidth}px`
    canvas.style.height = '80px'
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const width = displayWidth
    const height = 80

    // Draw background
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(0, 0, width, height)

    // Draw waveform
    const channelData = audioBuffer.getChannelData(0)
    const samplesPerPixel = Math.ceil(channelData.length / width)
    const centerY = height / 2

    ctx.strokeStyle = '#555555'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, centerY)

    for (let x = 0; x < width; x++) {
      let maxVal = 0
      for (let i = 0; i < samplesPerPixel && x * samplesPerPixel + i < channelData.length; i++) {
        const idx = x * samplesPerPixel + i
        maxVal = Math.max(maxVal, Math.abs(channelData[idx]))
      }
      const amp = Math.min(maxVal * (height / 2), height / 2)
      ctx.lineTo(x, centerY - amp)
    }
    ctx.stroke()

    // Draw mirror (bottom half of waveform)
    ctx.beginPath()
    ctx.moveTo(0, centerY)
    for (let x = 0; x < width; x++) {
      let maxVal = 0
      for (let i = 0; i < samplesPerPixel && x * samplesPerPixel + i < channelData.length; i++) {
        const idx = x * samplesPerPixel + i
        maxVal = Math.max(maxVal, Math.abs(channelData[idx]))
      }
      const amp = Math.min(maxVal * (height / 2), height / 2)
      ctx.lineTo(x, centerY + amp)
    }
    ctx.stroke()

    // Overlay segments
    const duration = audioBuffer.duration
    segments.forEach((seg) => {
      const startX = (seg.start / duration) * width
      const endX = (seg.end / duration) * width
      const segWidth = endX - startX

      if (seg.keep) {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.3)' // semi-transparent green
      } else {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.3)' // semi-transparent red
      }
      ctx.fillRect(startX, 0, segWidth, height)
    })

    if (selectedIndex !== undefined && segments[selectedIndex]) {
      const seg = segments[selectedIndex]
      const startX = (seg.start / duration) * width
      const endX = (seg.end / duration) * width
      ctx.strokeStyle = '#f59e0b'
      ctx.lineWidth = 2
      ctx.strokeRect(startX, 2, endX - startX, height - 4)
    }

    const clampedPlayhead = Math.max(0, Math.min(playheadTime, duration))
    const playheadX = (clampedPlayhead / duration) * width
    ctx.strokeStyle = '#60a5fa'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(playheadX, 0)
    ctx.lineTo(playheadX, height)
    ctx.stroke()

    // Add border
    ctx.strokeStyle = '#374151'
    ctx.lineWidth = 1
    ctx.strokeRect(0, 0, width, height)
  }, [audioBuffer, segments, canvasWidth, zoom, selectedIndex, playheadTime])

  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (!audioBuffer || !canvasRef.current) return

    const rect = canvasRef.current.getBoundingClientRect()
    const x = event.clientX - rect.left
    const duration = audioBuffer.duration
    const clickedTime = (x / rect.width) * duration
    const index = segments.findIndex((segment) => clickedTime >= segment.start && clickedTime <= segment.end)

    if (index >= 0) {
      onSelectSegment?.(index)
      onToggleSegment?.(index)
    }
  }

  return (
    <div ref={containerRef} className="timeline-container">
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className="border border-gray-700 rounded bg-gray-800"
        style={{ display: 'block', cursor: onToggleSegment ? 'pointer' : 'default' }}
      />
      <p className="text-xs text-gray-400 mt-2">
        <span className="inline-block w-3 h-3 bg-green-500 mr-2 align-middle"></span>Kept segments
        <span className="inline-block w-3 h-3 bg-red-500 mr-2 align-middle ml-4"></span>Cut segments
        <span className="inline-block w-3 h-3 bg-blue-400 mr-2 align-middle ml-4"></span>Playhead
        {onToggleSegment && <span className="ml-4">Click a segment to toggle keep/cut</span>}
      </p>
    </div>
  )
}
