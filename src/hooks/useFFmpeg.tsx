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

  async function runCut(segments: Segment[], file: File | null) {
    if (!file) return
    setLoading(true)

    try {
      if (!ffmpegInstance) {
        ffmpegInstance = new FFmpeg()
        await ffmpegInstance.load()
      }

      const ff = ffmpegInstance
      await ff.writeFile('input.mp4', await fetchFile(file))

      const filterComplex = buildConcatFilter(segments)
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

      const outputData = await ff.readFile('output.mp4')
      const blob = new Blob([toArrayBuffer(outputData)], { type: 'video/mp4' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${file.name.replace(/\.[^.]+$/, '')}-cut.mp4`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('❌ Export failed:', error)
      alert('Export failed. Check console for details.')
    } finally {
      setLoading(false)
    }
  }

  return { ready, loading, runCut }
}

export default useFFmpeg
