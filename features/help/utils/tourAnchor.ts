export interface TourPopoverPosition {
  anchored: boolean
  top: number
  left: number
}

export const resolveTourAnchorRect = (
  selector: string | null | undefined,
  root: Pick<Document, 'querySelector'> | null | undefined = typeof document !== 'undefined' ? document : null,
): DOMRect | null => {
  if (!selector || !root) return null
  try {
    const el = root.querySelector(selector)
    if (!el || typeof el.getBoundingClientRect !== 'function') return null
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) return null
    return rect
  } catch {
    return null
  }
}

export const computeTourPopoverPosition = (
  rect: DOMRect | null,
  viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1280,
  viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800,
  cardWidth = 360,
  cardHeight = 240,
): TourPopoverPosition => {
  if (!rect) {
    return {
      anchored: false,
      top: Math.max(16, viewportHeight - cardHeight - 24),
      left: Math.max(16, viewportWidth - cardWidth - 24),
    }
  }

  const margin = 12
  const fitsBelow = rect.bottom + margin + cardHeight <= viewportHeight - 16
  const rawTop = fitsBelow
    ? rect.bottom + margin
    : Math.max(16, rect.top - cardHeight - margin)
  const clampedTop = Math.max(16, Math.min(rawTop, viewportHeight - cardHeight - 16))
  const clampedLeft = Math.max(16, Math.min(rect.left, viewportWidth - cardWidth - 16))

  return {
    anchored: true,
    top: clampedTop,
    left: clampedLeft,
  }
}
