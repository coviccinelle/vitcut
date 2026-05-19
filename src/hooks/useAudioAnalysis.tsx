import { useState, useCallback } from 'react'
import { detectSilence } from '../utils/silenceDetector'

export type Segment = { start: number; end: number; keep: boolean }

export function useAudioAnalysis() {
  const [state, setState] = useState<'idle' | 'analyzing' | 'ready'>('idle')
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [segments, setSegments] = useState<Segment[]>([])

  const analyzeFile = useCallback(async (file: File) => {
    setState('analyzing')
    const array = await file.arrayBuffer()
    const ac = new AudioContext()
    const decoded = await ac.decodeAudioData(array)
    setAudioBuffer(decoded)
    const channelData = decoded.getChannelData(0)
    const sampleRate = decoded.sampleRate
    const filtered = detectSilence(channelData, sampleRate)
    setSegments(filtered)
    setState('ready')
  }, [])

  return { state, audioBuffer, segments, analyzeFile }
}

export default useAudioAnalysis
