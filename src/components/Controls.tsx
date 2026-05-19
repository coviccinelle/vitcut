import React from 'react'

export default function Controls() {
  return (
    <div className="space-y-3">
      <div>
        <label>Silence Threshold (dB)</label>
        <input type="range" min={-80} max={-10} defaultValue={-40} />
      </div>
      <div>
        <label>Min Silence Duration (ms)</label>
        <input type="range" min={100} max={2000} defaultValue={300} />
      </div>
      <div>
        <label>Padding (ms)</label>
        <input type="range" min={0} max={1000} defaultValue={200} />
      </div>
    </div>
  )
}
