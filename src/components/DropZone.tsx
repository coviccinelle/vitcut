import type { DragEvent, ChangeEvent } from 'react'

export default function DropZone({ onFile, state }: { onFile: (f: File) => void; state: string }) {
  const handle = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    if (e.dataTransfer.files && e.dataTransfer.files[0]) onFile(e.dataTransfer.files[0])
  }

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) onFile(e.target.files[0])
  }

  return (
    <div onDragOver={(e) => e.preventDefault()} onDrop={handle} className="border-2 border-dashed border-gray-700 p-6 rounded">
      <p className="text-center">{state === 'idle' ? 'Drop a video file here or click to select' : 'File loaded. Ready.'}</p>
      <input type="file" accept="video/*" onChange={handleInput} className="mt-2" />
    </div>
  )
}
