import type { FaceBox } from '../types/vision'

interface VisionOverlayProps {
  faces: FaceBox[]
  enabled: boolean
  hasFace: boolean
  modelReady: boolean
  isLoading: boolean
}

export function VisionOverlay({
  faces,
  enabled,
  hasFace,
  modelReady,
  isLoading,
}: VisionOverlayProps) {
  if (!enabled) return null

  return (
    <div className="vision-overlay" aria-hidden>
      {faces.map((face, i) => (
        <div
          key={i}
          className="vision-overlay__box"
          style={{
            left: `${face.x * 100}%`,
            top: `${face.y * 100}%`,
            width: `${face.width * 100}%`,
            height: `${face.height * 100}%`,
          }}
        />
      ))}
      <div className="vision-overlay__status">
        {isLoading && 'Loading vision…'}
        {!isLoading && !modelReady && 'Vision offline'}
        {modelReady && hasFace && `Face detected (${faces.length})`}
        {modelReady && !hasFace && 'Scanning…'}
      </div>
    </div>
  )
}
