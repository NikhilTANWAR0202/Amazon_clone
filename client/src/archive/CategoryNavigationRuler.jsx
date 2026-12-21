import { useMemo } from 'react'

/**
 * CategoryNavigationRuler — Horizontal cobalt index ruler synced with the curved archive
 * Replaces the 1955–1990 film timeline with real MongoDB collections (01–09).
 */
export default function CategoryNavigationRuler({
  categories = [],
  activeIndex = 0,
  dotPercent = 0,
  onSelectCategory
}) {
  const n = categories.length

  const minorTicks = useMemo(() => {
    if (n <= 1) return []
    const ticks = []
    const steps = (n - 1) * 4
    for (let i = 0; i <= steps; i++) {
      if (i % 4 === 0) continue
      ticks.push((i / steps) * 100)
    }
    return ticks
  }, [n])

  const handleRulerClick = (e) => {
    if (n <= 1) return
    const rect = e.currentTarget.getBoundingClientRect()
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const idx = Math.round(pct * (n - 1))
    onSelectCategory?.(idx)
  }

  return (
    <div className="nv-ruler" role="navigation" aria-label="Category collection ruler">
      <span className="nv-ruler-line" aria-hidden="true" />

      {minorTicks.map((pct, i) => (
        <span key={`mn-${i}`} className="nv-ruler-tick is-minor" style={{ left: `${pct}%` }} aria-hidden="true" />
      ))}

      {categories.map((cat, idx) => {
        const pct = n > 1 ? (idx / (n - 1)) * 100 : 50
        const isFirst = idx === 0
        const isLast = idx === n - 1
        const isActive = idx === activeIndex
        return (
          <div key={cat.slug}>
            <span className="nv-ruler-tick" style={{ left: `${pct}%` }} aria-hidden="true" />
            <span
              className={`nv-ruler-label${isFirst ? ' is-first' : ''}${isLast ? ' is-last' : ''}${isActive ? ' is-active' : ''}`}
              style={{ left: `${pct}%` }}
            >
              {cat.collectionNo} · {cat.shortLabel}
            </span>
          </div>
        )
      })}

      <span className="nv-ruler-dot" style={{ left: `${dotPercent.toFixed(2)}%` }} aria-hidden="true" />

      <button
        type="button"
        className="nv-ruler-hit"
        aria-label="Jump to category along ruler"
        onClick={handleRulerClick}
      />
    </div>
  )
}
