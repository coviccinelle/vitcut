import { useState, useCallback, useEffect } from 'react'
import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile } from '@ffmpeg/util'
import { detectSilence } from '../utils/silenceDetector'

export type Segment = { start: number; end: number; keep: boolean }

export type AnalysisOptions = {
  thresholdDb: number
  minSilenceMs: number
  paddingMs: number
}

const DEFAULT_OPTIONS: AnalysisOptions = {
  thresholdDb: -40,
  minSilenceMs: 500,
  paddingMs: 100,
}

let ffmpegInstance: FFmpeg | null = null

async function initFFmpeg() {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance
  }
  const ff = new FFmpeg()
  await ff.load()
  ffmpegInstance = ff
  return ff
}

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

async function extractAudioBuffer(file: File): Promise<AudioBuffer> {
  console.log('🎬 Initializing FFmpeg to extract audio...')
  const ff = await initFFmpeg()
  
  const inputName = 'input_video'
  const outputName = 'output_audio.wav'
  
  try {
    // Write input file to FFmpeg virtual filesystem
    console.log('📝 Writing video file to FFmpeg FS...')
    await ff.writeFile(inputName, await fetchFile(file))
    
    // Extract audio as WAV using FFmpeg
    console.log('🎵 Extracting audio with FFmpeg...')
    // Force a PCM WAV output which is reliably decodable by the Web Audio API
    await ff.exec([
      '-i',
      inputName,
      '-vn',
      '-acodec',
      'pcm_s16le',
      '-ar',
      '44100',
      '-ac',
      '2',
      outputName,
    ])
    
    // Read the WAV file
    console.log('📖 Reading extracted audio WAV...')
    const data = await ff.readFile(outputName)
    
    // Clean up
    ff.deleteFile(inputName)
    ff.deleteFile(outputName)
    
    // Decode the WAV file
    console.log('🔄 Decoding WAV to AudioBuffer...')
    const ac = new (window.AudioContext || (window as any).webkitAudioContext)()
    const arrayBuffer = toArrayBuffer(data)
    if (!arrayBuffer || (arrayBuffer as ArrayBuffer).byteLength < 44) {
      throw new Error('Extracted audio is empty or too small to be valid')
    }
    const audioBuffer = await ac.decodeAudioData(arrayBuffer as ArrayBuffer)
    
    console.log('✅ Audio extracted and decoded! Duration:', audioBuffer.duration)
    return audioBuffer
  } catch (error) {
    console.error('❌ Error extracting audio:', error)
    throw error
  }
}

export function useAudioAnalysis(options?: AnalysisOptions) {
  const [state, setState] = useState<'idle' | 'analyzing' | 'ready'>('idle')
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [segments, setSegments] = useState<Segment[]>([])
  const opts = { ...DEFAULT_OPTIONS, ...options }

  const analyzeFile = useCallback(async (file: File) => {
    try {
      setState('analyzing')
      console.log('📥 Starting to analyze file:', file.name, 'Size:', (file.size / 1024 / 1024).toFixed(2), 'MB')
      
      // Extract audio using FFmpeg
      const buffer = await extractAudioBuffer(file)
      setAudioBuffer(buffer)
      setAudioFile(file)
      // Don't set 'ready' here - let useEffect do it after silence detection
    } catch (error) {
      console.error('❌ Error in analyzeFile:', error)
      setState('idle')
    }
  }, [])

  // Run silence detection when audioBuffer is loaded
  useEffect(() => {
    if (!audioBuffer) return
    console.log('🔍 Running silence detection with options:', opts)
    
    try {
      const channelData = audioBuffer.getChannelData(0)
      const sampleRate = audioBuffer.sampleRate
      const filtered = detectSilence(channelData, sampleRate, opts)
      console.log('✅ Silence detection complete! Found', filtered.length, 'segments')
      setSegments(filtered)
      setState('ready')
    } catch (error) {
      console.error('❌ Error in silence detection:', error)
      setState('idle')
    }
  }, [opts.thresholdDb, opts.minSilenceMs, audioBuffer])

  return { state, audioBuffer, segments, analyzeFile, audioFile }
}

export default useAudioAnalysis
