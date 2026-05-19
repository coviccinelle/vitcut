import { FFmpeg } from '@ffmpeg/ffmpeg'
import { useEffect, useState } from 'react'

export function useFFmpeg() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const initFFmpeg = async () => {
      try {
        const ff = new FFmpeg()
        // Load FFmpeg WASM
        await ff.load()
        setReady(true)
      } catch (error) {
        console.error('Failed to load FFmpeg:', error)
      }
    }
    initFFmpeg()
  }, [])

  async function runCut(segments: any, file: File | null) {
    if (!file) return
    // Placeholder: will be implemented in Part B
    console.log('Export triggered', { segments, file: file.name })
    alert('Export will be implemented in the next phase!')
  }

  return { ready, runCut }
}

export default useFFmpeg
