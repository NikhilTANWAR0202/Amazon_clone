import { useState } from 'react'
import ProductInspectionScene from './ProductInspectionScene'

/**
 * ProductBlueprintViewer — Cobalt-on-Paper Technical Blueprint Mode (§21)
 * Displays orthographic Front / Side / Top SVG line drawings, composite 6-view sheet,
 * optional live 360° 3D Cobalt Wireframe representation, and verified vs estimated specs.
 * Never fabricates internal components.
 */
export default function ProductBlueprintViewer({ product, blueprint, variant }) {
  const [subView, setSubView] = useState('front') // front | side | top | sheet | wireframe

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
            <span className="nv-bp-tag is-estimated">PHASE B SCHEDULED</span>
          </div>
          <p style={{ margin: '10px 0 0', fontFamily: 'var(--serif)', fontSize: 15, color: 'var(--ink)' }}>
            Individual orthographic CAD drawings for <strong>{product?.title}</strong> are scheduled for Phase B after
            prototype art-direction approval. No fabricated dimensions or internal structures are shown.
          </p>
        </div>
      </div>
    )
  }

  const activeSvg = blueprint.views.find((v) => v.id === subView)

  return (
    <div className="nv-blueprint-wrap" aria-label={`${product?.title} Technical Blueprint View`}>
      <div className="nv-bp-toolbar">
        <div>
          <div className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
            {blueprint.modelNumber} · {blueprint.accuracyBadge}
          </div>
        </div>
        <div className="nv-tab-group">
          {blueprint.views.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`nv-mini-ctrl${subView === v.id ? ' is-active' : ''}`}
              onClick={() => setSubView(v.id)}
            >
              {v.label}
            </button>
          ))}
          <button
            type="button"
            className={`nv-mini-ctrl${subView === 'sheet' ? ' is-active' : ''}`}
            onClick={() => setSubView('sheet')}
          >
            6-View Sheet
          </button>
          {product?.model3d?.modelUrl && (
            <button
              type="button"
              className={`nv-mini-ctrl${subView === 'wireframe' ? ' is-active' : ''}`}
              onClick={() => setSubView('wireframe')}
            >
              3D Wireframe
            </button>
          )}
        </div>
      </div>

      {subView === 'wireframe' ? (
        <div className="nv-bp-canvas" style={{ height: 390, padding: 0 }}>
          <ProductInspectionScene product={product} variant={variant} wireframe autoRotate />
        </div>
      ) : (
        <div className="nv-bp-canvas">
          <img
            src={subView === 'sheet' ? blueprint.referenceSheetUrl : activeSvg?.url || blueprint.views[0].url}
            alt={`${product?.title} ${subView} technical blueprint`}
          />
        </div>
      )}

      {/* Verified vs Estimated Engineering Dimensions Grid */}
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

      {/* Documented External Components */}
      <div className="nv-bp-stat">
        <div className="nv-bp-stat-top">
          <span className="nv-lbl" style={{ color: 'var(--cobalt)' }}>
            Verified External Component Callouts
          </span>
          <a
            href={blueprint.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="nv-lbl"
            style={{ color: 'var(--cobalt)', textDecoration: 'underline' }}
          >
            {blueprint.sourceLabel} ↗
          </a>
        </div>
        <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.65, color: 'var(--ink)' }}>
          {blueprint.components.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p style={{ margin: '10px 0 0', fontSize: 11.5, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
          {blueprint.disclaimer}
        </p>
      </div>
    </div>
  )
}
