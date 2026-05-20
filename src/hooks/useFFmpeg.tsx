import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile } from '@ffmpeg/util'
import { useEffect, useState } from 'react'
import { buildConcatFilter } from '../utils/ffmpegCommands'
import type { Segment } from './useAudioAnalysis'

let ffmpegInstance: FFmpeg | null = null

function toArrayBuffer(data: Uint8Array | string) {
  if (typeof data === 'string') {
    const encoded = new TextEncoder().encode(data)
    const copy = new Uint8Array(encoded.length)
    copy.set(encoded)
    return copy.buffer
  }

  const copy = new Uint8Array(data.length)
  copy.set(data)
  return copy.buffer
}

export function useFFmpeg() {
  const [ready, setReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('Idle')

  useEffect(() => {
    const initFFmpeg = async () => {
      try {
        if (!ffmpegInstance) {
          ffmpegInstance = new FFmpeg()
          await ffmpegInstance.load()
        }
        setReady(true)
      } catch (error) {
        console.error('Failed to load FFmpeg:', error)
      }
    }
    initFFmpeg()
  }, [])

  async function runCut(segments: Segment[], file: File | null, outputName?: string) {
    if (!file) return
    setLoading(true)
    setProgress(0)
    setStatus('Preparing export...')

    try {
      if (!ffmpegInstance) {
        ffmpegInstance = new FFmpeg()
        await ffmpegInstance.load()
      }

      const ff = ffmpegInstance
      ff.on('progress', ({ progress: value }) => {
        const percent = Math.max(0, Math.min(100, Math.round(value * 100)))
        setProgress(percent)
      })

      ff.on('log', ({ message }) => {
        if (message.includes('frame=')) {
          setStatus('Encoding video...')
        }
      })

      setStatus('Writing input file...')
      await ff.writeFile('input.mp4', await fetchFile(file))

      setStatus('Building cut filter...')
      const filterComplex = buildConcatFilter(segments)

      setStatus('Running FFmpeg...')
      await ff.exec([
        '-i',
        'input.mp4',
        '-filter_complex',
        filterComplex,
        '-map',
        '[outv]',
        '-map',
        '[outa]',
        'output.mp4',
      ])

      setStatus('Preparing download...')
      const outputData = await ff.readFile('output.mp4')
      const blob = new Blob([toArrayBuffer(outputData)], { type: 'video/mp4' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const safeBase = (outputName?.trim() || `${file.name.replace(/\.[^.]+$/, '')}-cut`).replace(/[^a-zA-Z0-9-_ ]/g, '_')
      link.download = `${safeBase}.mp4`
      link.click()
      URL.revokeObjectURL(url)
      setProgress(100)
      setStatus('Done')
    } catch (error) {
      console.error('❌ Export failed:', error)
      setStatus('Export failed')
      alert('Export failed. Check console for details.')
    } finally {
      setLoading(false)
    }
  }

  return { ready, loading, progress, status, runCut }
}

export default useFFmpeg
