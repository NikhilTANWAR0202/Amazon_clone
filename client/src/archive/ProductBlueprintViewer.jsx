import { useState } from 'react'

/**
 * ProductBlueprintViewer — Cobalt-on-Paper 2D Technical Orthographic Blueprint Viewer (36/36 Products)
 * Displays all 6 mesh-projected orthographic views (Front, Rear, Left, Right, Top, Bottom)
 * plus the composite 4-View Technical Sheet, zoom controls, SVG download, verified vs standard/estimated
 * engineering specifications, external components, and research source link.
 */
export default function ProductBlueprintViewer({ product, blueprint, onOpenLive3d }) {
  const [subView, setSubView] = useState('complete') // complete | front | rear | left | right | top | bottom
  const [svgZoom, setSvgZoom] = useState(1)

  if (!blueprint) {
    return (
      <div className="nv-blueprint-wrap">
        <div className="nv-bp-toolbar">
          <span className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
            Technical Archival Record · {product?.brand || 'NOVORA'}
          </span>
        </div>
        <div className="nv-bp-stat">
          <div className="nv-bp-stat-top">
            <span className="nv-lbl">Blueprint Status</span>
            <span className="nv-bp-tag is-estimated">NOT ATTACHED</span>
          </div>
          <p style={{ margin: '10px 0 0', fontFamily: 'var(--serif)', fontSize: 15, color: 'var(--ink)' }}>
            No technical blueprint is currently attached to <strong>{product?.title}</strong>. Upload an SVG blueprint
            from the Admin 3D Asset Console.
          </p>
        </div>
      </div>
    )
  }

  const activeView = blueprint.views.find((v) => v.id === subView)
  const activeUrl = subView === 'complete' ? blueprint.referenceSheetUrl : activeView?.url || blueprint.referenceSheetUrl

  return (
    <div className="nv-blueprint-wrap" aria-label={`${product?.title} Technical Blueprint Sheets`}>
      <div className="nv-bp-toolbar">
        <div>
          <div className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
            {blueprint.modelNumber} · {blueprint.accuracyBadge}
          </div>
        </div>
        <div className="nv-tab-group">
          <button
            type="button"
            className={`nv-mini-ctrl${subView === 'complete' ? ' is-active' : ''}`}
            onClick={() => {
              setSubView('complete')
              setSvgZoom(1)
            }}
          >
            4-View Sheet
          </button>
          {blueprint.views.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`nv-mini-ctrl${subView === v.id ? ' is-active' : ''}`}
              onClick={() => {
                setSubView(v.id)
                setSvgZoom(1)
              }}
            >
              {v.label}
            </button>
          ))}
          {onOpenLive3d && (
            <button type="button" className="nv-mini-ctrl" onClick={onOpenLive3d}>
              Live 3D Blueprint ↗
            </button>
          )}
        </div>
      </div>

      {/* Interactive Zoomable Orthographic SVG Drafting Canvas */}
      <div className="nv-bp-canvas-wrap">
        <div className="nv-bp-zoom-bar">
          <span className="nv-lbl" style={{ color: 'var(--muted)' }}>
            {subView === 'complete' ? 'Composite 4-View Sheet' : `${activeView?.label || subView} Orthographic Elevation`} ·{' '}
            {Math.round(svgZoom * 100)}%
          </span>
          <div className="nv-stage-btn-row">
            <button
              type="button"
              className="nv-mini-ctrl"
              onClick={() => setSvgZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))))}
            >
              +
            </button>
            <button
              type="button"
              className="nv-mini-ctrl"
              onClick={() => setSvgZoom((z) => Math.max(0.8, Number((z - 0.25).toFixed(2))))}
            >
              −
            </button>
            <button type="button" className="nv-mini-ctrl" onClick={() => setSvgZoom(1)}>
              Reset
            </button>
            {activeUrl && (
              <a
                href={activeUrl}
                download={`${product?.title || 'novora'}-${subView}-blueprint.svg`}
                className="nv-mini-ctrl"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
              >
                SVG ↓
              </a>
            )}
          </div>
        </div>
        <div className="nv-bp-canvas" style={{ overflow: 'auto' }}>
          <img
            src={activeUrl}
            alt={`${product?.title} ${subView} technical blueprint`}
            style={{
              width: `${svgZoom * 100}%`,
              maxWidth: 'none',
              transition: 'width 0.2s cubic-bezier(.2,.8,.2,1)'
            }}
          />
        </div>
      </div>

      {/* Verified vs Standard vs Estimated Engineering Dimensions Grid */}
      <div className="nv-bp-grid">
        {blueprint.specs.map((row) => (
          <div key={row.label} className="nv-bp-stat">
            <div className="nv-bp-stat-top">
              <span className="nv-lbl" style={{ color: 'var(--muted)' }}>
                {row.label}
              </span>
              <span className={`nv-bp-tag ${row.status === 'ESTIMATED' ? 'is-estimated' : 'is-verified'}`}>
                {row.status}
              </span>
            </div>
            <div className="nv-bp-stat-val">{row.value}</div>
          </div>
        ))}
      </div>

      {/* Documented External Components & Research Source */}
      <div className="nv-bp-stat">
        <div className="nv-bp-stat-top">
          <span className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
            Modeled External Components &amp; Construction
          </span>
          {blueprint.sourceUrl && (
            <a
              href={blueprint.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="nv-lbl"
              style={{ color: 'var(--cobalt)', textDecoration: 'underline' }}
            >
              {blueprint.sourceLabel} ↗
            </a>
          )}
        </div>
        {blueprint.components.length > 0 && (
          <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.65, color: 'var(--ink)' }}>
            {blueprint.components.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
        <p style={{ margin: '10px 0 0', fontSize: 11.5, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
          {blueprint.disclaimer}
        </p>
      </div>
    </div>
  )
}
