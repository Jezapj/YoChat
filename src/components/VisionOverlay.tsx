import type { EntityBox, FaceBox } from '../types/vision'

interface VisionOverlayProps {
  faces: FaceBox[]
  entities: EntityBox[]
  enabled: boolean
  hasFace: boolean
  hasAnimal: boolean
  hasObject: boolean
  modelReady: boolean
  isLoading: boolean
}

export function VisionOverlay({
  faces,
  entities,
  enabled,
  hasFace,
  hasAnimal,
  hasObject,
  modelReady,
  isLoading,
}: VisionOverlayProps) {
  if (!enabled) return null

  const statusParts: string[] = []
  if (hasFace) statusParts.push(`face (${faces.length})`)
  if (hasAnimal) statusParts.push('animal')
  if (hasObject) statusParts.push('object')

  return (
    <div className="vision-overlay" aria-hidden>
      {faces.map((face, i) => (
        <div
          key={`face-${i}`}
          className="vision-overlay__box vision-overlay__box--face"
          style={{
            left: `${face.x * 100}%`,
            top: `${face.y * 100}%`,
            width: `${face.width * 100}%`,
            height: `${face.height * 100}%`,
          }}
        />
      ))}
      {entities.map((entity, i) => (
        <div
          key={`entity-${entity.label}-${i}`}
          className={`vision-overlay__box vision-overlay__box--${entity.kind}`}
          style={{
            left: `${entity.x * 100}%`,
            top: `${entity.y * 100}%`,
            width: `${entity.width * 100}%`,
            height: `${entity.height * 100}%`,
          }}
        >
          <span className="vision-overlay__label">{entity.label}</span>
        </div>
      ))}
      <div className="vision-overlay__status">
        {isLoading && 'Loading vision…'}
        {!isLoading && !modelReady && 'Vision offline'}
        {modelReady && statusParts.length > 0 && statusParts.join(' · ')}
        {modelReady && statusParts.length === 0 && 'Scanning…'}
      </div>
    </div>
  )
}
