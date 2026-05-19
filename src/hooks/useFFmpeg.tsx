import { createFFmpeg, fetchFile } from '@ffmpeg/ffmpeg'
import { useEffect, useState } from 'react'
import { buildConcatFilter } from '../utils/ffmpegCommands'

export function useFFmpeg() {
  const [ffmpeg, setFfmpeg] = useState<any>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const f = createFFmpeg({ log: true })
    setFfmpeg(f)
    f.load().then(() => setReady(true))
  }, [])

  async function runCut(segments: any, file: File | null) {
    if (!ffmpeg || !file) return
    // placeholder: write file and run simple copy
    ffmpeg.FS('writeFile', 'input.mp4', await fetchFile(file))
    // if segments contains multiple kept segments, build filter
    const kept = segments.filter((s: any) => s.keep)
    if (kept.length <= 1) {
      await ffmpeg.run('-i', 'input.mp4', '-c', 'copy', 'output.mp4')
    } else {
      const filter = buildConcatFilter(segments)
      await ffmpeg.run('-i', 'input.mp4', '-filter_complex', filter, '-map', '[outv]', '-map', '[outa]', 'output.mp4')
    }
    const data = ffmpeg.FS('readFile', 'output.mp4')
    const blob = new Blob([data.buffer], { type: 'video/mp4' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'cut.mp4'
    a.click()
    URL.revokeObjectURL(url)
  }

  return { ready, runCut }
}

export default useFFmpeg
