import { useEffect, useRef } from 'react'
import type { Segment } from '../hooks/useAudioAnalysis'

interface TimelineProps {
  audioBuffer: AudioBuffer | null
  segments: Segment[]
}

export default function Timeline({ audioBuffer, segments }: TimelineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current || !audioBuffer) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Set canvas dimensions to match container
    const rect = containerRef.current.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    canvas.width = rect.width * dpr
    canvas.height = 80 * dpr
    ctx.scale(dpr, dpr)

    const width = rect.width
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

    // Add border
    ctx.strokeStyle = '#374151'
    ctx.lineWidth = 1
    ctx.strokeRect(0, 0, width, height)
  }, [audioBuffer, segments])

  // Handle resize with ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return

    const resizeObserver = new ResizeObserver(() => {
      // Trigger redraw by updating the effect dependencies implicitly
      if (canvasRef.current) {
        canvasRef.current.width = containerRef.current?.offsetWidth ?? 0
      }
    })

    resizeObserver.observe(containerRef.current)
    return () => resizeObserver.disconnect()
  }, [])

  return (
    <div ref={containerRef} className="timeline-container">
      <canvas
        ref={canvasRef}
        className="w-full border border-gray-700 rounded bg-gray-800"
        style={{ display: 'block' }}
      />
      <p className="text-xs text-gray-400 mt-2">
        <span className="inline-block w-3 h-3 bg-green-500 mr-2 align-middle"></span>Kept segments
        <span className="inline-block w-3 h-3 bg-red-500 mr-2 align-middle ml-4"></span>Cut segments
      </p>
    </div>
  )
}
