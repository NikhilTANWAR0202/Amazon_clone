import { Suspense, useEffect, useMemo, useState } from 'react'
import { formatCurrency } from '../utils/currency'
import { createExhibitionPlaqueTexture } from './ChampagneTextures'
import { FramedStudioStand, getDisplayScale, ProductGlbItem } from './DisplayFixtures'

/**
 * Reusable Exhibition Nameplate mounted cleanly on the front face of each dark stone pedestal
 * Displays honest data-driven 'Bestseller' (from paid/delivered orders) or 'Featured' (admin-marked).
 */
function PedestalPlaque({ product, position = [0, 0.52, 0.66], scale = 1 }) {
  const tex = useMemo(
    () =>
      createExhibitionPlaqueTexture({
        badge: product.showcaseBadge || 'Featured',
        title: product.title || product.name,
        priceText: formatCurrency(product.price)
      }),
    [product.showcaseBadge, product.title, product.name, product.price]
  )
  useEffect(() => () => tex.dispose(), [tex])

  return (
    <group position={position} rotation={[-0.24, 0, 0]} scale={scale}>
      <mesh castShadow>
        <boxGeometry args={[0.88, 0.28, 0.028]} />
        <meshStandardMaterial color="#292724" roughness={0.38} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0, 0.016]}>
        <planeGeometry args={[0.84, 0.25]} />
        <meshStandardMaterial map={tex} roughness={0.32} metalness={0.08} />
      </mesh>
    </group>
  )
}

/**
 * FeaturedProductAnimator — Central Product Archive Animated Exhibition Island (X = 0, Z = +1.4)
 * - Displays up to 4 featured/bestseller exhibits (1 center grand plinth + 3 sculptural satellite pedestals)
 * - Type-aware independent phase animations:
 *   * Headphones: float + 360° showcase rotation + gentle tilt
 *   * Laptop: physical barrel-hinge screen opening/closing + live OLED display
 *   * Smartphone: float + front-to-back 360° showcase (OLED screen + triple camera)
 *   * Smartwatch / Speaker: poised rotation & floating timepiece / luminous halo
 * - Immediately suspends idle motion on inspection so manual drag has 100% authority
 * - Resumes smoothly when exiting inspection!
 */
export default function FeaturedProductAnimator({
  showcaseItems = [],
  inspectProduct = null,
  inspectVariant = null,
  isInspecting = false,
  inspectDragRef,
  reducedMotion = false,
  onSelect,
  onHover
}) {
  const [hoveredId, setHoveredId] = useState(null)

  const primaryItem = showcaseItems[0] || null
  const activeCenterProduct = isInspecting ? inspectProduct || primaryItem : primaryItem
  const satellites = showcaseItems.slice(1, 4)

  // Sculptural asymmetric obsidian pedestal arc flanking the centerpiece island
  const satelliteSlots = [
    { pos: [-2.75, 0, -0.45], height: 0.88, radius: 0.62, rotY: 0.42, phase: 1.4 },
    { pos: [2.75, 0, -0.45], height: 0.82, radius: 0.62, rotY: -0.42, phase: 2.9 },
    { pos: [0, 0, -2.55], height: 0.94, radius: 0.68, rotY: 0.0, phase: 4.5 }
  ]

  const centerHas3d = Boolean(activeCenterProduct?.model3d?.modelUrl)

  return (
    <group position={[0, 0, 1.4]}>
      {/* === GRAND CENTERPIECE SCULPTURAL OBSIDIAN PLINTH & STUDIO INSPECTION STAGE === */}
      {/* Tier 1: Wide chamfered dark basalt architectural step */}
      <mesh position={[0, 0.10, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.60, 1.72, 0.20, 64]} />
        <meshStandardMaterial color="#181716" roughness={0.38} metalness={0.16} />
      </mesh>
      {/* Tier 2: Monolithic honed obsidian-charcoal column drum */}
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.14, 1.26, 0.88, 64]} />
        <meshStandardMaterial color="#201E1C" roughness={0.30} metalness={0.18} />
      </mesh>
      {/* Recessed glowing champagne-gold shadow reveal collar */}
      <mesh position={[0, 1.08, 0]}>
        <cylinderGeometry args={[1.08, 1.08, 0.05, 64]} />
        <meshStandardMaterial
          color="#C5A572"
          emissive="#A4804B"
          emissiveIntensity={isInspecting ? 0.65 : 0.45}
          metalness={0.92}
          roughness={0.20}
        />
      </mesh>
      {/* Tier 3: Honed dark basalt studio tabletop slab with gleaming champagne rim */}
      <mesh position={[0, 1.15, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.20, 1.16, 0.09, 64]} />
        <meshStandardMaterial color="#262421" roughness={0.24} metalness={0.20} />
      </mesh>
      <mesh position={[0, 1.198, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.18, 0.015, 14, 64]} />
        <meshStandardMaterial color="#C5A572" metalness={0.94} roughness={0.18} />
      </mesh>

      {/* Dedicated 3-point Cinematic Studio Lighting for Hero / Inspected Product (§5) */}
      <pointLight
        position={[1.35, 3.25, 1.85]}
        intensity={isInspecting ? 4.4 : 2.8}
        distance={8.0}
        color="#FFF5E6"
      />
      <pointLight
        position={[-1.75, 2.55, 1.25]}
        intensity={isInspecting ? 2.2 : 1.1}
        distance={7.0}
        color="#E8DFD2"
      />
      {/* Golden silhouette rim spotlight behind subject so dark hardware gleams cleanly */}
      <pointLight
        position={[0, 2.75, -1.65]}
        intensity={isInspecting ? 4.8 : 2.4}
        distance={7.5}
        color="#EBC992"
      />

      {/* Centerpiece Exhibition Nameplate (hidden cleanly while in Product Inspection overlay) */}
      {!isInspecting && activeCenterProduct && (
        <PedestalPlaque product={activeCenterProduct} position={[0, 0.56, 1.22]} scale={1.06} />
      )}

      {/* Primary Hero OR Inspected Selected Product */}
      {activeCenterProduct && (
        <group
          position={[0, isInspecting ? 1.26 : 1.22, 0]}
          onClick={(e) => {
            e.stopPropagation()
            if (!isInspecting) onSelect?.(activeCenterProduct)
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            if (!isInspecting) {
              setHoveredId(activeCenterProduct._id || activeCenterProduct.id)
              onHover?.(activeCenterProduct)
              document.body.style.cursor = 'pointer'
            }
          }}
          onPointerOut={() => {
            setHoveredId(null)
            onHover?.(null)
            document.body.style.cursor = 'default'
          }}
        >
          {centerHas3d ? (
            <Suspense fallback={null}>
              <ProductGlbItem
                modelUrl={activeCenterProduct.model3d.modelUrl}
                scale={getDisplayScale(activeCenterProduct.model3d.modelUrl, isInspecting ? 1.32 : 1.22)}
                variant={isInspecting ? inspectVariant : activeCenterProduct.model3d.variants?.[0] || null}
                featuredMotion={!isInspecting}
                phase={0}
                selected={isInspecting}
                hovered={hoveredId === (activeCenterProduct._id || activeCenterProduct.id)}
                dragRef={isInspecting ? inspectDragRef : null}
                reducedMotion={reducedMotion}
              />
            </Suspense>
          ) : (
            <FramedStudioStand
              product={activeCenterProduct}
              scale={isInspecting ? 1.28 : 1.06}
              onSelect={onSelect}
              onHover={onHover}
            />
          )}
        </group>
      )}

      {/* === FLANKING ANIMATED EXHIBITION PEDESTALS (fade out cleanly during Inspection focus) === */}
      {!isInspecting &&
        satellites.map((prod, idx) => {
          const slot = satelliteSlots[idx]
          if (!slot || !prod) return null
          const pid = prod._id || prod.id
          const isHov = hoveredId === pid
          const has3d = Boolean(prod.model3d?.modelUrl)

          return (
            <group
              key={pid}
              position={slot.pos}
              onClick={(e) => {
                e.stopPropagation()
                onSelect?.(prod)
              }}
              onPointerOver={(e) => {
                e.stopPropagation()
                setHoveredId(pid)
                onHover?.(prod)
                document.body.style.cursor = 'pointer'
              }}
              onPointerOut={() => {
                setHoveredId(null)
                onHover?.(null)
                document.body.style.cursor = 'default'
              }}
            >
              {/* Individual overhead pin-spotlight illuminating this featured exhibit */}
              <pointLight
                position={[0, slot.height + 1.55, 0.55]}
                intensity={isHov ? 3.2 : 1.9}
                distance={4.2}
                color="#F6DFB8"
              />

              {/* Sculpted dark basalt satellite pedestal */}
              <mesh position={[0, slot.height / 2, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[slot.radius * 0.92, slot.radius * 1.04, slot.height, 44]} />
                <meshStandardMaterial color="#1E1D1B" roughness={0.34} metalness={0.16} />
              </mesh>
              <mesh position={[0, slot.height + 0.02, 0]}>
                <cylinderGeometry args={[slot.radius, slot.radius, 0.036, 44]} />
                <meshStandardMaterial color="#292724" roughness={0.24} metalness={0.20} />
              </mesh>
              <mesh position={[0, slot.height + 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[slot.radius - 0.01, 0.013, 12, 44]} />
                <meshStandardMaterial
                  color="#C5A572"
                  emissive={isHov ? '#C5A572' : '#705836'}
                  emissiveIntensity={isHov ? 0.85 : 0.35}
                  metalness={0.92}
                  roughness={0.20}
                />
              </mesh>

              {/* Subtle pedestal nameplate (honest Featured / Bestseller badge + price) */}
              <PedestalPlaque product={prod} position={[0, slot.height * 0.48, slot.radius * 1.02]} scale={0.78} />

              <group position={[0, slot.height + 0.048, 0]}>
                {has3d ? (
                  <Suspense fallback={null}>
                    <ProductGlbItem
                      modelUrl={prod.model3d.modelUrl}
                      scale={getDisplayScale(prod.model3d.modelUrl, 1.0)}
                      rotation={[0, slot.rotY, 0]}
                      variant={prod.model3d.variants?.[0] || null}
                      featuredMotion
                      phase={slot.phase}
                      hovered={isHov}
                      reducedMotion={reducedMotion}
                    />
                  </Suspense>
                ) : (
                  <FramedStudioStand product={prod} scale={0.86} onSelect={onSelect} onHover={onHover} />
                )}
              </group>
            </group>
          )
        })}
    </group>
  )
}
