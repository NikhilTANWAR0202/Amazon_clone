import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  createLimestoneFloorSet,
  createVenetianPlasterTexture
} from './ChampagneTextures'

/**
 * Double-Height Dark Luxury Architectural Shell — NOVORA 3D Obsidian Gold Edition
 * Retains every curved architectural structure, archways, colonnade & skylit nave,
 * rebuilt in matte obsidian (#141518), honed dark basalt (#0E1013), smoked glass,
 * brushed champagne-gold trim (#C5A572), and recessed warm golden architectural coves.
 */
export default function FlagshipArchitecture({ onWaypointClick, quality = 'high', isInspecting = false }) {
  const cofferMatsRef = useRef([])
  const archGlowRef = useRef()

  const { floorSet, plasterMap, entranceArchGeo } = useMemo(() => {
    const fSet = createLimestoneFloorSet()
    const pMap = createVenetianPlasterTexture()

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

  // Smoothly dim surrounding recessed skylight coffers during Product Inspection focus (§5)
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const targetEmissive = isInspecting ? 0.32 : 1.05
    for (const mat of cofferMatsRef.current) {
      if (mat) mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetEmissive, 1 - Math.exp(-dt * 5))
    }
    if (archGlowRef.current) {
      const targetGlow = isInspecting ? 0.25 : 0.85
      archGlowRef.current.emissiveIntensity = THREE.MathUtils.lerp(archGlowRef.current.emissiveIntensity, targetGlow, 1 - Math.exp(-dt * 5))
    }
  })

  const castArchitecturalShadows = quality !== 'low'

  const waypoints = [
    { id: 'overview', pos: [0, 0.016, 6.2], label: 'Atrium Center' },
    { id: 'alcove', pos: [-3.4, 0.016, 0.8], label: 'Audio & Electronics Alcoves' },
    { id: 'table', pos: [2.8, 0.016, 0.8], label: 'Computing & Mobile Table' },
    { id: 'vitrines', pos: [0, 0.016, -4.8], label: 'Curated Gallery Vitrines' }
  ]

  return (
    <group>
      {/* === 1. HONED DARK BASALT ASHLAR FLOOR === */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2]} receiveShadow>
        <planeGeometry args={[36, 46]} />
        <meshStandardMaterial
          map={floorSet.map}
          roughnessMap={floorSet.roughnessMap}
          color="#16171B"
          roughness={0.62}
          metalness={0.08}
        />
      </mesh>

      {/* Honed dark stone central promenade inlay (#1D1C1A) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 2.2]} receiveShadow>
        <planeGeometry args={[4.8, 28]} />
        <meshStandardMaterial color="#1C1B19" roughness={0.54} metalness={0.10} />
      </mesh>

      {/* Double hairline brushed champagne-gold floor inlay strips */}
      {[-2.44, -2.32, 2.32, 2.44].map((x) => (
        <mesh key={x} position={[x, 0.008, 2.2]}>
          <boxGeometry args={[0.025, 0.008, 27.6]} />
          <meshStandardMaterial color="#C5A572" metalness={0.90} roughness={0.22} />
        </mesh>
      ))}

      {/* Sculpted circular dark stone exhibition medallion beneath central island */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.007, 1.4]} receiveShadow>
        <circleGeometry args={[3.9, 64]} />
        <meshStandardMaterial color="#191816" roughness={0.50} metalness={0.12} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.010, 1.4]}>
        <ringGeometry args={[3.84, 3.92, 64]} />
        <meshStandardMaterial color="#C5A572" metalness={0.92} roughness={0.20} />
      </mesh>

      {/* Clickable architectural bronze floor waypoints */}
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
            <ringGeometry args={[0.26, 0.32, 36]} />
            <meshStandardMaterial color="#C5A572" metalness={0.86} roughness={0.22} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
            <circleGeometry args={[0.09, 24]} />
            <meshStandardMaterial color="#806747" emissive="#C5A572" emissiveIntensity={0.35} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* === 2. SWEEPING CURVED MATTE OBSIDIAN REAR APSE & SIDE WALLS === */}
      <mesh position={[0, 4.6, -2.8]} rotation={[0, Math.PI, 0]} receiveShadow>
        <cylinderGeometry args={[11.2, 11.2, 9.2, 56, 1, true, -Math.PI * 0.44, Math.PI * 0.88]} />
        <meshStandardMaterial
          map={plasterMap}
          color="#17181C"
          roughness={0.68}
          metalness={0.08}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Dark stone baseboard & recessed golden architectural cornice along apse */}
      <mesh position={[0, 0.24, -2.8]} rotation={[0, Math.PI, 0]}>
        <cylinderGeometry args={[11.12, 11.12, 0.48, 56, 1, true, -Math.PI * 0.44, Math.PI * 0.88]} />
        <meshStandardMaterial color="#292724" roughness={0.48} side={THREE.BackSide} />
      </mesh>
      <mesh position={[0, 8.88, -2.8]} rotation={[0, Math.PI, 0]}>
        <cylinderGeometry args={[11.08, 11.08, 0.08, 56, 1, true, -Math.PI * 0.44, Math.PI * 0.88]} />
        <meshStandardMaterial
          color="#C5A572"
          emissive="#B88E52"
          emissiveIntensity={0.65}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Matte obsidian perimeter gallery walls */}
      {[-11.1, 11.1].map((x) => (
        <group key={x} position={[x, 4.6, 5.2]}>
          <mesh receiveShadow>
            <boxGeometry args={[0.45, 9.2, 17.5]} />
            <meshStandardMaterial map={plasterMap} color="#16171B" roughness={0.68} />
          </mesh>
          <mesh position={[x < 0 ? 0.24 : -0.24, -4.38, 0]}>
            <boxGeometry args={[0.08, 0.44, 17.5]} />
            <meshStandardMaterial color="#292724" roughness={0.48} />
          </mesh>
          {/* Concealed warm golden perimeter cove light along upper wall */}
          <mesh position={[x < 0 ? 0.24 : -0.24, 4.18, 0]}>
            <boxGeometry args={[0.04, 0.06, 17.2]} />
            <meshStandardMaterial color="#DFC496" emissive="#C5A572" emissiveIntensity={0.85} />
          </mesh>
        </group>
      ))}

      {/* === 3. DOUBLE-HEIGHT GRAPHITE COLONNADE WITH CHAMPAGNE COLLARS === */}
      {[-5.2, 0.2, 5.6].map((z) =>
        [-9.9, 9.9].map((x) => (
          <group key={`${x}-${z}`} position={[x, 0, z]}>
            <mesh position={[0, 0.24, 0]} castShadow={castArchitecturalShadows} receiveShadow>
              <cylinderGeometry args={[0.48, 0.56, 0.48, 28]} />
              <meshStandardMaterial color="#292724" roughness={0.44} metalness={0.14} />
            </mesh>
            <mesh position={[0, 4.6, 0]} castShadow={castArchitecturalShadows} receiveShadow>
              <cylinderGeometry args={[0.36, 0.44, 8.3, 32]} />
              <meshStandardMaterial map={plasterMap} color="#1E1F23" roughness={0.52} metalness={0.12} />
            </mesh>
            <mesh position={[0, 0.50, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.45, 0.024, 12, 32]} />
              <meshStandardMaterial color="#C5A572" metalness={0.90} roughness={0.20} />
            </mesh>
            <mesh position={[0, 8.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.38, 0.024, 12, 32]} />
              <meshStandardMaterial color="#C5A572" metalness={0.90} roughness={0.20} />
            </mesh>
            <mesh position={[0, 8.84, 0]}>
              <cylinderGeometry args={[0.52, 0.37, 0.46, 28]} />
              <meshStandardMaterial color="#292724" roughness={0.46} />
            </mesh>
          </group>
        ))
      )}

      {/* === 4. DOUBLE-HEIGHT OBSIDIAN COFFERED CEILING WITH RECESSED GOLDEN COVES === */}
      <mesh position={[0, 9.3, 1.5]}>
        <boxGeometry args={[24, 0.4, 30]} />
        <meshStandardMaterial color="#0D0E11" roughness={0.78} />
      </mesh>
      {[-5.6, 0.4, 6.2].map((z, idx) => (
        <group key={z} position={[0, 8.95, z]}>
          <mesh position={[0, 0, -2.1]}>
            <boxGeometry args={[20.5, 0.58, 0.72]} />
            <meshStandardMaterial color="#18191D" roughness={0.58} />
          </mesh>
          <mesh position={[0, 0, 2.1]}>
            <boxGeometry args={[20.5, 0.58, 0.72]} />
            <meshStandardMaterial color="#18191D" roughness={0.58} />
          </mesh>
          {/* Warm architectural champagne cove diffuser bay */}
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[12.8, 3.4]} />
            <meshStandardMaterial
              ref={(el) => {
                cofferMatsRef.current[idx] = el
              }}
              color="#3A3125"
              emissive="#D9B886"
              emissiveIntensity={1.05}
              roughness={0.3}
            />
          </mesh>
          {[-4.2, 0, 4.2].map((rx) => (
            <mesh key={rx} position={[rx, 0.12, 0]}>
              <boxGeometry args={[0.07, 0.12, 3.45]} />
              <meshStandardMaterial color="#C5A572" metalness={0.90} roughness={0.22} />
            </mesh>
          ))}
        </group>
      ))}

      {/* === 5. MONUMENTAL ILLUMINATED OBSIDIAN ENTRANCE ARCHWAY (Z = +10.4) === */}
      <group position={[0, 0, 10.4]}>
        <mesh geometry={entranceArchGeo} castShadow={castArchitecturalShadows} receiveShadow>
          <meshStandardMaterial map={plasterMap} color="#16171B" roughness={0.56} metalness={0.10} />
        </mesh>

        {/* Brushed champagne-gold arch intrados inlay + recessed warm golden glow halo */}
        <mesh position={[0, 3.6, 0.525]}>
          <torusGeometry args={[3.22, 0.055, 16, 56, Math.PI]} />
          <meshStandardMaterial color="#C5A572" metalness={0.92} roughness={0.20} />
        </mesh>
        <mesh position={[0, 3.6, 0.45]}>
          <torusGeometry args={[3.16, 0.022, 12, 56, Math.PI]} />
          <meshStandardMaterial
            ref={archGlowRef}
            color="#F5DFB8"
            emissive="#D9B378"
            emissiveIntensity={0.85}
          />
        </mesh>
        {[-3.22, 3.22].map((px) => (
          <mesh key={px} position={[px, 1.8, 0.525]}>
            <boxGeometry args={[0.08, 3.6, 0.08]} />
            <meshStandardMaterial color="#C5A572" metalness={0.92} roughness={0.20} />
          </mesh>
        ))}

        {/* Flanking sculpted graphite portal columns */}
        {[-5.3, 5.3].map((x) => (
          <group key={x} position={[x, 0, 0.25]}>
            <mesh position={[0, 4.6, 0]} castShadow={castArchitecturalShadows} receiveShadow>
              <cylinderGeometry args={[0.46, 0.52, 9.2, 32]} />
              <meshStandardMaterial color="#202024" roughness={0.48} metalness={0.14} />
            </mesh>
            <mesh position={[0, 0.35, 0]}>
              <cylinderGeometry args={[0.58, 0.62, 0.7, 32]} />
              <meshStandardMaterial color="#292724" roughness={0.44} />
            </mesh>
            <mesh position={[0, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.53, 0.024, 12, 32]} />
              <meshStandardMaterial color="#C5A572" metalness={0.90} roughness={0.20} />
            </mesh>
          </group>
        ))}

        {/* Smoked architectural glass entrance sidelights with brushed bronze mullions */}
        {[-8.1, 8.1].map((x) => (
          <group key={x} position={[x, 3.8, 0]}>
            <mesh>
              <boxGeometry args={[5.2, 7.6, 0.06]} />
              <meshPhysicalMaterial
                color="#121419"
                transparent
                opacity={0.46}
                roughness={0.08}
                metalness={0.18}
              />
            </mesh>
            {[-2.55, 0, 2.55].map((mx) => (
              <mesh key={mx} position={[mx, 0, 0]}>
                <boxGeometry args={[0.065, 7.6, 0.14]} />
                <meshStandardMaterial color="#806747" metalness={0.86} roughness={0.24} />
              </mesh>
            ))}
            <mesh position={[0, 1.8, 0]}>
              <boxGeometry args={[5.2, 0.07, 0.14]} />
              <meshStandardMaterial color="#806747" metalness={0.86} roughness={0.24} />
            </mesh>
          </group>
        ))}

        {/* Dark obsidian portal header */}
        {[-8.1, 8.1].map((x) => (
          <mesh key={`top-${x}`} position={[x, 8.4, 0]}>
            <boxGeometry args={[5.6, 1.6, 0.95]} />
            <meshStandardMaterial map={plasterMap} color="#16171B" roughness={0.56} />
          </mesh>
        ))}

        {/* Brushed champagne threshold bar */}
        <mesh position={[0, 0.012, 0]}>
          <boxGeometry args={[6.4, 0.014, 0.24]} />
          <meshStandardMaterial color="#C5A572" metalness={0.90} roughness={0.22} />
        </mesh>
      </group>
    </group>
  )
}
