import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import {
  createLimestoneFloorSet,
  createVenetianPlasterTexture
} from './ChampagneTextures'

/**
 * Double-Height Architectural Flagship Shell — NOVORA 3D Champagne Edition
 * - Double-height vaulted coffered ceiling (9.2m) with 3 sunlit architectural skylights
 * - Sweeping curved rear limestone apse wall (eliminates boxy corners)
 * - Monumental deep-mass arched entrance portal (Z = +10.2) with sculpted piers & bronze-mullioned clear glass
 * - Tactile honed limestone ashlar floor with central champagne-inlaid promenade & interactive stepping stones
 * - Sculpted double-height colonnade columns with champagne capital rings
 */
export default function FlagshipArchitecture({ onWaypointClick, quality = 'high' }) {
  const { floorSet, plasterMap, entranceArchGeo } = useMemo(() => {
    const fSet = createLimestoneFloorSet()
    const pMap = createVenetianPlasterTexture()

    // True architectural pierced wall with monumental semicircular arch opening
    // Outer width: 10.6m (-5.3..+5.3), height: 9.2m; Arch opening: 6.4m wide, springline y=3.6, apex y=6.8
    const wallShape = new THREE.Shape()
    wallShape.moveTo(-5.3, 0)
    wallShape.lineTo(5.3, 0)
    wallShape.lineTo(5.3, 9.2)
    wallShape.lineTo(-5.3, 9.2)
    wallShape.closePath()

    const archHole = new THREE.Path()
    archHole.moveTo(-3.2, 0)
    archHole.lineTo(-3.2, 3.6)
    archHole.absarc(0, 3.6, 3.2, Math.PI, 0, true)
    archHole.lineTo(3.2, 0)
    archHole.closePath()
    wallShape.holes.push(archHole)

    const extrude = new THREE.ExtrudeGeometry(wallShape, {
      depth: 0.95,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 3,
      curveSegments: 40
    })
    extrude.translate(0, 0, -0.475)

    return { floorSet: fSet, plasterMap: pMap, entranceArchGeo: extrude }
  }, [])

  useEffect(() => {
    return () => {
      floorSet.map.dispose()
      floorSet.roughnessMap.dispose()
      plasterMap.dispose()
      entranceArchGeo.dispose()
    }
  }, [floorSet, plasterMap, entranceArchGeo])

  const castArchitecturalShadows = quality !== 'low'

  // Floor waypoint stepping rings for intuitive click-to-move navigation
  const waypoints = [
    { id: 'overview', pos: [0, 0.016, 6.2], label: 'Atrium Center' },
    { id: 'alcove', pos: [-3.4, 0.016, 0.8], label: 'Audio & Electronics Alcoves' },
    { id: 'table', pos: [2.8, 0.016, 0.8], label: 'Computing & Mobile Island' },
    { id: 'vitrines', pos: [0, 0.016, -4.8], label: 'Curated Gallery Vitrines' }
  ]

  return (
    <group>
      {/* === 1. HONED LIMESTONE ASHLAR FLOOR === */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2]} receiveShadow>
        <planeGeometry args={[34, 44]} />
        <meshStandardMaterial
          map={floorSet.map}
          roughnessMap={floorSet.roughnessMap}
          color="#EFE9DE"
          roughness={0.44}
          metalness={0.04}
        />
      </mesh>

      {/* Subtle architectural floor material variation: honed warm-sand promenade inlay */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 2.2]} receiveShadow>
        <planeGeometry args={[4.8, 28]} />
        <meshStandardMaterial color="#E6DDD0" roughness={0.34} metalness={0.06} />
      </mesh>

      {/* Double hairline brushed-champagne floor inlay strips */}
      {[-2.44, -2.32, 2.32, 2.44].map((x) => (
        <mesh key={x} position={[x, 0.008, 2.2]}>
          <boxGeometry args={[0.025, 0.008, 27.6]} />
          <meshStandardMaterial color="#B79B76" metalness={0.82} roughness={0.26} />
        </mesh>
      ))}

      {/* Sculpted circular travertine inlay medallion beneath centerpiece island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.007, 1.4]} receiveShadow>
        <circleGeometry args={[3.4, 64]} />
        <meshStandardMaterial color="#EAE1D3" roughness={0.32} metalness={0.06} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.010, 1.4]}>
        <ringGeometry args={[3.35, 3.42, 64]} />
        <meshStandardMaterial color="#B79B76" metalness={0.84} roughness={0.24} />
      </mesh>

      {/* Clickable architectural floor navigation stepping rings */}
      {waypoints.map((wp) => (
        <group
          key={wp.id}
          position={wp.pos}
          onClick={(e) => {
            e.stopPropagation()
            onWaypointClick?.(wp.id)
          }}
          onPointerOver={() => {
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'default'
          }}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.28, 0.34, 36]} />
            <meshStandardMaterial color="#B79B76" metalness={0.78} roughness={0.25} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
            <circleGeometry args={[0.10, 24]} />
            <meshStandardMaterial color="#806448" roughness={0.4} />
          </mesh>
        </group>
      ))}

      {/* === 2. SWEEPING CURVED REAR APSE & SMOOTH LIMESTONE PERIMETER WALLS === */}
      {/* Curved double-height rear limestone gallery apse (radius 11.4m, centered at z=-2.2) */}
      <mesh position={[0, 4.6, -2.8]} rotation={[0, Math.PI, 0]} receiveShadow>
        <cylinderGeometry args={[11.2, 11.2, 9.2, 56, 1, true, -Math.PI * 0.44, Math.PI * 0.88]} />
        <meshStandardMaterial
          map={plasterMap}
          color="#F3EEE6"
          roughness={0.76}
          metalness={0.02}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Curved architectural limestone baseboard & cornice crown molding along apse */}
      <mesh position={[0, 0.24, -2.8]} rotation={[0, Math.PI, 0]}>
        <cylinderGeometry args={[11.12, 11.12, 0.48, 56, 1, true, -Math.PI * 0.44, Math.PI * 0.88]} />
        <meshStandardMaterial color="#DED5C5" roughness={0.55} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 8.95, -2.8]} rotation={[0, Math.PI, 0]}>
        <cylinderGeometry args={[11.1, 11.1, 0.45, 56, 1, true, -Math.PI * 0.44, Math.PI * 0.88]} />
        <meshStandardMaterial color="#E8DFD1" roughness={0.58} side={THREE.BackSide} />
      </mesh>

      {/* Smooth side limestone gallery walls connecting entrance to curved apse */}
      {[-11.1, 11.1].map((x) => (
        <group key={x} position={[x, 4.6, 5.2]}>
          <mesh receiveShadow>
            <boxGeometry args={[0.45, 9.2, 17.5]} />
            <meshStandardMaterial map={plasterMap} color="#F3EEE6" roughness={0.76} />
          </mesh>
          {/* Baseboard plinth */}
          <mesh position={[x < 0 ? 0.24 : -0.24, -4.38, 0]}>
            <boxGeometry args={[0.08, 0.44, 17.5]} />
            <meshStandardMaterial color="#DED5C5" roughness={0.52} />
          </mesh>
        </group>
      ))}

      {/* === 3. DOUBLE-HEIGHT SCULPTED COLONNADE === */}
      {[-5.2, 0.2, 5.6].map((z) =>
        [-9.9, 9.9].map((x) => (
          <group key={`${x}-${z}`} position={[x, 0, z]}>
            {/* Stepped limestone column base */}
            <mesh position={[0, 0.24, 0]} castShadow={castArchitecturalShadows} receiveShadow>
              <cylinderGeometry args={[0.48, 0.56, 0.48, 28]} />
              <meshStandardMaterial color="#DED5C5" roughness={0.48} />
            </mesh>
            {/* Tapered smooth double-height limestone shaft */}
            <mesh position={[0, 4.6, 0]} castShadow={castArchitecturalShadows} receiveShadow>
              <cylinderGeometry args={[0.36, 0.44, 8.3, 32]} />
              <meshStandardMaterial map={plasterMap} color="#EFE8DC" roughness={0.62} />
            </mesh>
            {/* Brushed champagne architectural collar rings */}
            <mesh position={[0, 0.50, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.45, 0.024, 12, 32]} />
              <meshStandardMaterial color="#B79B76" metalness={0.84} roughness={0.24} />
            </mesh>
            <mesh position={[0, 8.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.38, 0.024, 12, 32]} />
              <meshStandardMaterial color="#B79B76" metalness={0.84} roughness={0.24} />
            </mesh>
            {/* Column capital */}
            <mesh position={[0, 8.84, 0]}>
              <cylinderGeometry args={[0.52, 0.37, 0.46, 28]} />
              <meshStandardMaterial color="#DED5C5" roughness={0.5} />
            </mesh>
          </group>
        ))
      )}

      {/* === 4. DOUBLE-HEIGHT COFFERED SKYLIGHT CEILING (Y = 9.2m) === */}
      <mesh position={[0, 9.3, 1.5]}>
        <boxGeometry args={[24, 0.4, 30]} />
        <meshStandardMaterial color="#F6F2EA" roughness={0.8} />
      </mesh>
      {/* 3 recessed illuminated skylight coffers casting natural architectural daylight */}
      {[-5.6, 0.4, 6.2].map((z) => (
        <group key={z} position={[0, 8.95, z]}>
          {/* Structural plaster coffer beam frame */}
          <mesh position={[0, 0, -2.1]}>
            <boxGeometry args={[20.5, 0.58, 0.72]} />
            <meshStandardMaterial color="#ECE4D7" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0, 2.1]}>
            <boxGeometry args={[20.5, 0.58, 0.72]} />
            <meshStandardMaterial color="#ECE4D7" roughness={0.65} />
          </mesh>
          {/* Warm sunlit translucent skylight diffuser bay */}
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[12.8, 3.4]} />
            <meshStandardMaterial
              color="#FFFBF4"
              emissive="#FFF6E8"
              emissiveIntensity={1.15}
              roughness={0.2}
            />
          </mesh>
          {/* Champagne ceiling mullion ribs across skylight */}
          {[-4.2, 0, 4.2].map((rx) => (
            <mesh key={rx} position={[rx, 0.12, 0]}>
              <boxGeometry args={[0.07, 0.12, 3.45]} />
              <meshStandardMaterial color="#B79B76" metalness={0.82} roughness={0.26} />
            </mesh>
          ))}
        </group>
      ))}

      {/* === 5. MONUMENTAL ARCHED LIMESTONE ENTRANCE PORTAL (Z = +10.4) === */}
      <group position={[0, 0, 10.4]}>
        {/* Sculpted solid pierced limestone arch wall (real architectural thickness 0.95m) */}
        <mesh geometry={entranceArchGeo} castShadow={castArchitecturalShadows} receiveShadow>
          <meshStandardMaterial map={plasterMap} color="#EAE1D3" roughness={0.62} />
        </mesh>

        {/* Brushed champagne metallic arch intrados inlay framing the portal curve */}
        <mesh position={[0, 3.6, 0.525]}>
          <torusGeometry args={[3.22, 0.055, 16, 56, Math.PI]} />
          <meshStandardMaterial color="#B79B76" metalness={0.84} roughness={0.24} />
        </mesh>
        {[-3.22, 3.22].map((px) => (
          <mesh key={px} position={[px, 1.8, 0.525]}>
            <boxGeometry args={[0.08, 3.6, 0.08]} />
            <meshStandardMaterial color="#B79B76" metalness={0.84} roughness={0.24} />
          </mesh>
        ))}

        {/* Flanking sculpted entry limestone columns + clear low-iron glass sidelight wings */}
        {[-5.3, 5.3].map((x) => (
          <group key={x} position={[x, 0, 0.25]}>
            <mesh position={[0, 4.6, 0]} castShadow={castArchitecturalShadows} receiveShadow>
              <cylinderGeometry args={[0.46, 0.52, 9.2, 32]} />
              <meshStandardMaterial color="#DED5C5" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.58, 0.62, 0.7, 32]} />
              <meshStandardMaterial color="#D4C7B4" roughness={0.48} />
            </mesh>
          </group>
        ))}

        {/* Architectural clear glass entrance sidelights framed in slim brushed bronze */}
        {[-8.1, 8.1].map((x) => (
          <group key={x} position={[x, 3.8, 0]}>
            <mesh>
              <boxGeometry args={[5.2, 7.6, 0.06]} />
              <meshPhysicalMaterial
                color="#FAF6EF"
                transparent
                opacity={0.22}
                roughness={0.06}
                metalness={0.05}
              />
            </mesh>
            {/* Slim brushed bronze vertical mullions */}
            {[-2.55, 0, 2.55].map((mx) => (
              <mesh key={mx} position={[mx, 0, 0]}>
                <boxGeometry args={[0.065, 7.6, 0.14]} />
                <meshStandardMaterial color="#806448" metalness={0.82} roughness={0.28} />
              </mesh>
            ))}
            {/* Horizontal bronze transom bar */}
            <mesh position={[0, 1.8, 0]}>
              <boxGeometry args={[5.2, 0.07, 0.14]} />
              <meshStandardMaterial color="#806448" metalness={0.82} roughness={0.28} />
            </mesh>
          </group>
        ))}

        {/* Limestone portal header above sidelights */}
        {[-8.1, 8.1].map((x) => (
          <mesh key={`top-${x}`} position={[x, 8.4, 0]}>
            <boxGeometry args={[5.6, 1.6, 0.95]} />
            <meshStandardMaterial map={plasterMap} color="#EAE1D3" roughness={0.62} />
          </mesh>
        ))}

        {/* Subtle exterior vestibule floor threshold strip */}
        <mesh position={[0, 0.012, 0]}>
          <boxGeometry args={[6.4, 0.014, 0.24]} />
          <meshStandardMaterial color="#B79B76" metalness={0.82} roughness={0.26} />
        </mesh>
      </group>
    </group>
  )
}
