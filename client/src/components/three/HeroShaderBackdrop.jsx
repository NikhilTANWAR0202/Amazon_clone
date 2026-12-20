import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const VERTEX_SHADER = `
  uniform float uTime;
  varying vec2 vUv;
  varying float vElev;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave1 = sin(pos.x * 0.75 + uTime * 0.45) * 0.18;
    float wave2 = cos(pos.y * 0.85 - uTime * 0.35) * 0.14;
    float wave3 = sin((pos.x + pos.y) * 0.55 + uTime * 0.25) * 0.10;
    pos.z += wave1 + wave2 + wave3;
    vElev = pos.z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const FRAGMENT_SHADER = `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  varying vec2 vUv;
  varying float vElev;

  void main() {
    float mixBase = clamp(vUv.y * 0.75 + vUv.x * 0.25 + vElev * 0.42, 0.0, 1.0);
    vec3 col = mix(uColorA, uColorB, smoothstep(0.05, 0.85, mixBase));
    float warmPool = smoothstep(0.42, 0.95, vUv.x * 0.65 + (1.0 - vUv.y) * 0.35 + vElev * 0.55);
    col = mix(col, uColorC, warmPool * 0.34);
    gl_FragColor = vec4(col, 1.0);
  }
`

/**
 * Lean, self-contained animated gradient ShaderMaterial backdrop inspired by ShaderGradient,
 * engineered without external HDR downloads, global THREE.ShaderChunk mutation, or
 * render-time shader recompilation. Runs inside the same WebGL context as the hero 3D model.
 */
export default function HeroShaderBackdrop({
  animate = true,
  colorA = '#101824',
  colorB = '#1e2c40',
  colorC = '#b85312'
}) {
  const materialRef = useRef()

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uColorC: { value: new THREE.Color(colorC) }
    }),
    []
  )

  useEffect(() => {
    uniforms.uColorA.value.set(colorA)
    uniforms.uColorB.value.set(colorB)
    uniforms.uColorC.value.set(colorC)
  }, [colorA, colorB, colorC, uniforms])

  useEffect(() => {
    return () => {
      materialRef.current?.dispose()
    }
  }, [])

  useFrame((_, delta) => {
    if (!animate || !materialRef.current) return
    materialRef.current.uniforms.uTime.value += Math.min(delta, 0.05)
  })

  return (
    <mesh position={[0, 0, -2.6]} rotation={[0, 0, 0]} scale={[9.5, 6.2, 1]}>
      <planeGeometry args={[1, 1, 28, 28]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        depthWrite={false}
      />
    </mesh>
  )
}
