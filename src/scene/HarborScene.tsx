import { Html } from '@react-three/drei'
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber'
import { createContext, useContext, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useNavigate } from 'react-router'
import * as THREE from 'three'
import { siteNav } from '@/nav'
import { eggs } from '@/content'
import { useTheme } from '@/theme'

type Mode = 'full' | 'ambient'

interface Berth {
  code: string
  label: string
  to: string
  position: [number, number, number]
}

const berths: Berth[] = siteNav.map((item, i) => ({
  code: item.code,
  label: item.label,
  to: item.to,
  position: [i % 2 === 0 ? 0.3 : 6.7, 0, 7 - i * 3.4],
}))

interface Palette {
  bg: string
  beacon: string
  beaconLight: string
  rust: string
  water: string
  ice: string
  icePatch: string
  woodDark: string
  woodMid: string
  woodLight: string
  silhouetteFar: string
  silhouetteNear: string
  sail: string
  hemiSky: string
  hemiGround: string
  hemiIntensity: number
  dirColor: string
  dirIntensity: number
  lampBase: number
  lightBase: number
  beamOpacity: number
  driftOpacity: number
  glintOpacity: number
  mistOpacity: number
  windowOpacity: number
}

const NIGHT: Palette = {
  bg: '#161310',
  beacon: '#df913b',
  beaconLight: '#f4c17d',
  rust: '#ad5438',
  water: '#191b1a',
  ice: '#39454b',
  icePatch: '#8fa6ad',
  woodDark: '#322b23',
  woodMid: '#443a30',
  woodLight: '#5c4f41',
  silhouetteFar: '#26211b',
  silhouetteNear: '#1d1915',
  sail: '#e7dfd0',
  hemiSky: '#7d9aa0',
  hemiGround: '#100e0c',
  hemiIntensity: 0.85,
  dirColor: '#e7dfd0',
  dirIntensity: 0.85,
  lampBase: 1.15,
  lightBase: 13,
  beamOpacity: 0.06,
  driftOpacity: 0.75,
  glintOpacity: 0.12,
  mistOpacity: 0.16,
  windowOpacity: 0.55,
}

const DAY: Palette = {
  bg: '#e8e1d3',
  beacon: '#c26a16',
  beaconLight: '#df913b',
  rust: '#a8472a',
  water: '#6d8e96',
  ice: '#b4c9ce',
  icePatch: '#d9e4e6',
  woodDark: '#a58c6e',
  woodMid: '#c2a987',
  woodLight: '#d6c1a2',
  silhouetteFar: '#9fb0b3',
  silhouetteNear: '#7f9498',
  sail: '#faf7f1',
  hemiSky: '#dce8ec',
  hemiGround: '#c9bda8',
  hemiIntensity: 1.6,
  dirColor: '#fff6e6',
  dirIntensity: 1.45,
  lampBase: 0.35,
  lightBase: 2.5,
  beamOpacity: 0.025,
  driftOpacity: 0.35,
  glintOpacity: 0.08,
  mistOpacity: 0.1,
  windowOpacity: 0.35,
}

const PaletteContext = createContext<Palette>(NIGHT)
const usePalette = () => useContext(PaletteContext)

function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

function hasWebGL() {
  if (typeof document === 'undefined') return false
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia(query).matches,
  )
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

// 冰情：北京时间 12-01 起上冻，01-31 封港（进度 1），02 月整月逐渐解冻，03-01 完全复流。
// 只在挂载时计算一次，一次访问内冰情不变——缓慢的结冰是跨天的叙事。
function iceProgress(): number {
  let month = 0
  let day = 0
  try {
    const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric' })
    const parts = fmt.formatToParts(new Date())
    month = Number(parts.find((p) => p.type === 'month')?.value ?? 0)
    day = Number(parts.find((p) => p.type === 'day')?.value ?? 0)
  } catch {
    const now = new Date()
    month = now.getMonth() + 1
    day = now.getDate()
  }
  if (month === 12) {
    const daysIn = day - 1
    const total = 31 + 31 // 12 月上冻 61 天到 1-31 封港
    return Math.min(1, daysIn / total)
  }
  if (month === 1) return Math.min(1, (day - 1 + 30) / 61)
  if (month === 2) {
    const days = new Date(new Date().getFullYear(), 3, 0).getDate()
    return Math.max(0, 1 - (day - 1) / days)
  }
  return 0
}

function IcePatches({ progress }: { progress: number }) {
  const p = usePalette()
  const patches = useMemo(() => {
    const rand = (() => {
      // 固定种子：同一批访客看到的浮冰分布一致
      let s = 20261224
      return () => {
        s = (s * 16807) % 2147483647
        return s / 2147483647
      }
    })()
    return Array.from({ length: 7 }, (_, i) => ({
      x: (rand() - 0.5) * 64,
      z: (rand() - 0.5) * 64,
      r: 2.5 + rand() * 4,
      rot: rand() * Math.PI,
      key: i,
    }))
  }, [])
  if (progress < 0.04) return null
  return (
    <group>
      {patches.map((patch) => (
        <mesh key={patch.key} position={[patch.x, 0.03, patch.z]} rotation={[-Math.PI / 2, 0, patch.rot]}>
          <circleGeometry args={[patch.r, 24]} />
          <meshBasicMaterial color={p.icePatch} transparent opacity={0.1 + progress * 0.16} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function Water({ reduced }: { reduced: boolean }) {
  const p = usePalette()
  const ice = useMemo(() => iceProgress(), [])
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(120, 120, 32, 32)
    geo.rotateX(-Math.PI / 2)
    return geo
  }, [])
  const base = useMemo(() => Float32Array.from(geometry.attributes.position.array), [geometry])
  const material = useMemo(() => new THREE.MeshStandardMaterial(), [])

  useFrame(({ clock }) => {
    if (reduced || ice >= 0.95) return
    const pos = geometry.attributes.position as THREE.BufferAttribute
    const amp = (1 - ice) * 1
    const t = clock.elapsedTime * 0.45
    for (let i = 0; i < pos.count; i += 1) {
      const x = base[i * 3]
      const z = base[i * 3 + 2]
      pos.setY(i, (Math.sin(x * 0.28 + t) * 0.055 + Math.cos(z * 0.24 + t * 0.7) * 0.045) * amp)
    }
    pos.needsUpdate = true
  })

  useMemo(() => {
    material.color.set(p.water).lerp(new THREE.Color(p.ice), ice)
    material.roughness = 0.42 + (0.16 - 0.42) * ice
    material.metalness = 0.28 + (0.5 - 0.28) * ice
    material.needsUpdate = true
  }, [material, ice, p])

  return (
    <>
      <mesh geometry={geometry} position={[0, -0.05, 0]} receiveShadow material={material} />
      <IcePatches progress={ice} />
    </>
  )
}

function Ripple({ position, reduced, onDone }: { position: [number, number, number]; reduced: boolean; onDone: () => void }) {
  const p = usePalette()
  const ref = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  const age = useRef(0)
  useFrame((_, delta) => {
    if (!ref.current || !mat.current || reduced) return
    age.current += delta
    const t = Math.min(1, age.current / 1.1)
    const scale = 0.5 + t * 3.4
    ref.current.scale.set(scale, scale, 1)
    mat.current.opacity = (1 - t) * 0.5
    if (t >= 1) onDone()
  })
  if (reduced) return null
  return (
    <mesh ref={ref} position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.42, 0.48, 40]} />
      <meshBasicMaterial ref={mat} color={p.beaconLight} transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  )
}

function DriftingLights({ reduced }: { reduced: boolean }) {
  const p = usePalette()
  const group = useRef<THREE.Group>(null)
  const lights = useMemo(
    () => [
      { x: -9, z: 4, phase: 0, speed: 0.22 },
      { x: -13, z: -8, phase: 2.1, speed: 0.16 },
      { x: 11, z: -12, phase: 4.3, speed: 0.19 },
    ],
    [],
  )

  useFrame(({ clock }) => {
    if (reduced || !group.current) return
    const t = clock.elapsedTime
    group.current.children.forEach((child, i) => {
      const l = lights[i]
      child.position.x = l.x + Math.sin(t * l.speed + l.phase) * 1.6
      child.position.z = l.z + Math.cos(t * l.speed * 0.7 + l.phase) * 1.2
    })
  })

  return (
    <group ref={group}>
      {lights.map((_, i) => (
        <mesh key={i} position={[0, 0.85, 0]}>
          <sphereGeometry args={[0.11, 8, 8]} />
          <meshBasicMaterial color={p.beaconLight} transparent opacity={p.driftOpacity} />
        </mesh>
      ))}
    </group>
  )
}

function HarborMist({ reduced }: { reduced: boolean }) {
  const p = usePalette()
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (reduced || !ref.current) return
    ref.current.position.x = Math.sin(clock.elapsedTime * 0.08) * 2.2
  })
  return (
    <group ref={ref}>
      {[-14, -6, 2].map((z, i) => (
        <mesh key={z} position={[2, 1.5 + i * 0.3, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[28, 3.2]} />
          <meshBasicMaterial color={p.bg} transparent opacity={p.mistOpacity} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function MooredBoat({ reduced }: { reduced: boolean }) {
  const p = usePalette()
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (reduced || !ref.current) return
    ref.current.position.y = Math.sin(clock.elapsedTime * 0.75 + 1.2) * 0.07
    ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.6) * 0.045
    ref.current.rotation.x = Math.cos(clock.elapsedTime * 0.5) * 0.02
  })
  return (
    <group ref={ref} position={[6.4, 0.1, 2.2]} rotation={[0, -0.35, 0]}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[1.1, 0.42, 3.2]} />
        <meshStandardMaterial color={p.woodMid} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.9, 0.14, 2.9]} />
        <meshStandardMaterial color={p.woodLight} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.35, -0.2]} castShadow>
        <cylinderGeometry args={[0.05, 0.06, 1.9, 6]} />
        <meshStandardMaterial color={p.woodLight} roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.05, -0.2]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshBasicMaterial color={p.beaconLight} />
      </mesh>
      <mesh position={[0, 0.75, 1.15]}>
        <boxGeometry args={[0.7, 0.5, 0.6]} />
        <meshStandardMaterial color={p.woodDark} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.85, 1.46]}>
        <planeGeometry args={[0.4, 0.28]} />
        <meshBasicMaterial color={p.beacon} transparent opacity={0.75} />
      </mesh>
    </group>
  )
}

function WarehouseSilhouettes() {
  const p = usePalette()
  const blocks = useMemo(
    () => [
      { x: -12, z: -22, w: 7, h: 3.4, d: 4 },
      { x: -4, z: -26, w: 5, h: 2.6, d: 3.5 },
      { x: 12, z: -24, w: 8, h: 4.1, d: 4.5 },
    ],
    [],
  )
  return (
    <group>
      {blocks.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial color={p.silhouetteFar} roughness={1} />
          </mesh>
          <mesh position={[0, b.h + 0.25, 0]}>
            <coneGeometry args={[b.w * 0.62, 0.5, 4]} />
            <meshStandardMaterial color={p.silhouetteNear} roughness={1} />
          </mesh>
          {[-0.3, 0.3].map((offset, j) => (
            <mesh key={j} position={[b.w * offset, b.h * 0.55, b.d / 2 + 0.02]}>
              <planeGeometry args={[0.35, 0.28]} />
              <meshBasicMaterial color={p.beacon} transparent opacity={p.windowOpacity} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

function WaterGlint({ reduced }: { reduced: boolean }) {
  const p = usePalette()
  const ref = useRef<THREE.Mesh>(null)
  const mat = useRef<THREE.MeshBasicMaterial>(null)
  useFrame(({ clock }) => {
    if (reduced || !ref.current || !mat.current) return
    const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 1.1)
    mat.current.opacity = p.glintOpacity * (0.66 + pulse)
    ref.current.scale.set(1 + pulse * 0.15, 1, 1)
  })
  return (
    <mesh ref={ref} position={[3.5, 0.02, -8.5]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2.6, 13]} />
      <meshBasicMaterial ref={mat} color={p.beaconLight} transparent opacity={p.glintOpacity} depthWrite={false} />
    </mesh>
  )
}

function Pier() {
  const p = usePalette()
  const planks = useMemo(() => Array.from({ length: 26 }, (_, i) => 12.4 - i * 0.92), [])
  return (
    <group>
      {planks.map((z) => (
        <mesh key={z} position={[3.5, 0.42, z]} castShadow receiveShadow>
          <boxGeometry args={[2.1, 0.14, 0.76]} />
          <meshStandardMaterial color={p.woodLight} roughness={0.9} />
        </mesh>
      ))}
      {[-0.85, 0.85].map((offset) => (
        <group key={offset}>
          {[10.5, 4.5, -1.5, -7.5, -12].map((z) => (
            <mesh key={z} position={[3.5 + offset, 0.1, z]} castShadow>
              <cylinderGeometry args={[0.11, 0.13, 1.1, 8]} />
              <meshStandardMaterial color={p.woodMid} roughness={0.95} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

function Lighthouse({ reduced }: { reduced: boolean }) {
  const p = usePalette()
  const beam = useRef<THREE.Group>(null)
  const lamp = useRef<THREE.MeshStandardMaterial>(null)
  const light = useRef<THREE.PointLight>(null)
  const sweep = useRef(0)
  // 彩蛋：点击灯塔 → 光柱加速转三圈
  const extra = useRef(0)
  const extraTarget = useRef(0)
  const flashLeft = useRef(0)

  useFrame(({ clock }, delta) => {
    if (reduced) return
    sweep.current += delta * (0.22 + Math.sin(clock.elapsedTime * 0.35) * 0.09)
    extra.current += (extraTarget.current - extra.current) * Math.min(1, delta * 2.2)
    if (beam.current) beam.current.rotation.y = sweep.current + extra.current
    const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 1.1)
    flashLeft.current = Math.max(0, flashLeft.current - delta)
    const flash = flashLeft.current > 0 ? 2.2 : 0
    if (lamp.current) lamp.current.emissiveIntensity = p.lampBase + pulse * 0.85 + flash
    if (light.current) light.current.intensity = p.lightBase + pulse * 6 + flash * 5
  })

  const onLighthouseClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    if (!eggs.lighthouse) return
    extraTarget.current += Math.PI * 6
    flashLeft.current = 3
    window.dispatchEvent(new CustomEvent('fz-egg', { detail: eggs.lighthouse }))
  }

  return (
    <group
      position={[3.5, 0, -16.5]}
      onClick={onLighthouseClick}
      onPointerOver={() => {
        if (eggs.lighthouse) document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = ''
      }}
    >
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <cylinderGeometry args={[2.4, 3, 0.5, 10]} />
        <meshStandardMaterial color={p.woodDark} roughness={0.95} />
      </mesh>
      <mesh position={[0, 3.2, 0]} castShadow>
        <cylinderGeometry args={[0.78, 1.28, 6, 12]} />
        <meshStandardMaterial color={p.sail} roughness={0.85} />
      </mesh>
      <mesh position={[0, 6.35, 0]} castShadow>
        <cylinderGeometry args={[1.05, 1.05, 0.22, 12]} />
        <meshStandardMaterial color={p.woodMid} roughness={0.7} metalness={0.2} />
      </mesh>
      <mesh position={[0, 6.9, 0]}>
        <cylinderGeometry args={[0.62, 0.62, 0.9, 12]} />
        <meshStandardMaterial ref={lamp} color={p.beaconLight} emissive={p.beacon} emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0, 7.62, 0]} castShadow>
        <coneGeometry args={[0.95, 0.7, 12]} />
        <meshStandardMaterial color={p.woodMid} roughness={0.7} metalness={0.2} />
      </mesh>
      <pointLight ref={light} position={[0, 6.9, 0]} color={p.beacon} intensity={p.lightBase + 3} distance={26} decay={1.8} />

      <group ref={beam} position={[0, 6.9, 0]}>
        {[0, Math.PI].map((angle) => (
          <mesh
            key={angle}
            rotation={[Math.PI / 2, 0, angle]}
            position={[Math.sin(angle) * 4.2, 0, Math.cos(angle) * 4.2]}
          >
            <coneGeometry args={[1.25, 8.4, 12, 1, true]} />
            <meshBasicMaterial
              color={p.beaconLight}
              transparent
              opacity={p.beamOpacity}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  )
}

function Buoy({
  berth,
  hovered,
  reduced,
  onHover,
  onClick,
}: {
  berth: Berth
  hovered: boolean
  reduced: boolean
  onHover: (code: string | null) => void
  onClick: (to: string) => void
}) {
  const p = usePalette()
  const ref = useRef<THREE.Group>(null)
  const lamp = useRef<THREE.MeshStandardMaterial>(null)
  const [rippleIds, setRippleIds] = useState<number[]>([])
  const rippleSeq = useRef(0)
  const [x, , z] = berth.position

  useFrame(({ clock }) => {
    if (reduced) return
    if (ref.current) {
      ref.current.position.y = Math.sin(clock.elapsedTime * 0.9 + x * 0.7 + z * 0.3) * 0.045
      ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.7 + z * 0.4) * 0.035
    }
    if (lamp.current) {
      const breathe = 1.15 + 0.35 * Math.sin(clock.elapsedTime * 1.6 + x)
      lamp.current.emissiveIntensity = hovered ? 2.5 : breathe
    }
  })

  const spawnRipple = () => {
    if (reduced) return
    rippleSeq.current += 1
    const id = rippleSeq.current
    setRippleIds((prev) => [...prev.slice(-2), id])
  }

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation()
    onHover(berth.code)
    spawnRipple()
    document.body.style.cursor = 'pointer'
  }
  const handleOut = () => {
    onHover(null)
    document.body.style.cursor = ''
  }

  return (
    <group>
      {rippleIds.map((id) => (
        <Ripple
          key={id}
          position={berth.position}
          reduced={reduced}
          onDone={() => setRippleIds((prev) => prev.filter((item) => item !== id))}
        />
      ))}
      <group ref={ref} position={berth.position}>
        <mesh position={[0, 0.28, 0]} castShadow>
          <cylinderGeometry args={[0.42, 0.52, 0.56, 10]} />
          <meshStandardMaterial color={hovered ? p.woodLight : p.woodMid} roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.86, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 0.8, 8]} />
          <meshStandardMaterial color={p.rust} roughness={0.9} />
        </mesh>
        <mesh
          position={[0, 1.34, 0]}
          onPointerOver={handleOver}
          onPointerOut={handleOut}
          onClick={(e) => {
            e.stopPropagation()
            spawnRipple()
            onClick(berth.to)
          }}
        >
          <sphereGeometry args={[hovered ? 0.24 : 0.19, 12, 12]} />
          <meshStandardMaterial ref={lamp} color={p.beaconLight} emissive={p.beacon} emissiveIntensity={p.lampBase + 0.15} />
        </mesh>
        {hovered && (
          <Html center position={[0, 2.15, 0]} distanceFactor={14} style={{ pointerEvents: 'none' }}>
            <div className="whitespace-nowrap rounded border border-amber-500/60 bg-wharf-950/95 px-2.5 py-1 font-mono text-[11px] text-salt-50">
              <span className="text-amber-400">{berth.code}</span> / {berth.label}
            </div>
          </Html>
        )}
      </group>
    </group>
  )
}

function CameraRig({
  mode,
  reduced,
  pointer,
  progress,
}: {
  mode: Mode
  reduced: boolean
  pointer: RefObject<{ x: number; y: number }>
  progress: RefObject<number>
}) {
  const vel = useRef({ x: 0, y: 0 })
  const intro = useRef(reduced ? 1 : 0)
  useFrame(({ camera }, delta) => {
    if (mode === 'ambient') {
      camera.position.set(1.5, 4.2, 17)
      camera.lookAt(2.5, 2.2, -6)
      return
    }
    if (reduced) {
      camera.position.set(0, 5.4, 16)
      camera.lookAt(1.8, 1.6, -4)
      return
    }
    intro.current = Math.min(1, intro.current + delta * 0.45)
    const ease = 1 - Math.pow(1 - intro.current, 3)
    const introZ = 23 - ease * 7
    const introY = 1.9 + ease * 3.5
    const targetZ = introZ - progress.current * 5.2
    const targetY = introY - progress.current * 1.1
    const desiredX = reduced ? 0 : pointer.current.x * 0.65
    const desiredY = reduced ? 0 : pointer.current.y * 0.25
    const k = Math.min(1, delta * 2.2)
    vel.current.x += (desiredX - vel.current.x) * k
    vel.current.y += (desiredY - vel.current.y) * k
    camera.position.x += (vel.current.x - camera.position.x) * k
    camera.position.y += (targetY - camera.position.y) * k
    camera.position.z += (targetZ - camera.position.z) * k
    camera.lookAt(1.8 + vel.current.x * 0.2, 1.6 + vel.current.y, -4)
  })
  return null
}

function HarborFallback({ mode }: { mode: Mode }) {
  const palette = useTheme() === 'light' ? DAY : NIGHT
  return (
    <div className={`absolute inset-0 overflow-hidden bg-wharf-900 ${mode === 'ambient' ? 'opacity-40' : ''}`} aria-hidden="true">
      <svg className="absolute bottom-0 right-0 h-[72%] w-auto max-w-none opacity-80" viewBox="0 0 640 480" fill="none">
        <path d="M0 384 H640" stroke={palette.woodMid} strokeWidth="1" />
        <path d="M0 416 H640" stroke={palette.woodDark} strokeWidth="1" />
        <path d="M0 448 H640" stroke={palette.woodDark} strokeWidth="1" />
        <path d="M384 384 L400 200 L432 200 L448 384 Z" fill={palette.sail} />
        <path d="M396 200 L436 200 L428 180 L404 180 Z" fill={palette.woodMid} />
        <circle cx="416" cy="192" r="6" fill={palette.beaconLight} />
        <path d="M360 384 H472" stroke={palette.woodMid} strokeWidth="3" />
        <path d="M320 384 H384" stroke={palette.rust} strokeWidth="2" />
      </svg>
    </div>
  )
}

export function HarborScene({ mode = 'full', externalHovered = null }: { mode?: Mode; externalHovered?: string | null }) {
  const navigate = useNavigate()
  const palette = useTheme() === 'light' ? DAY : NIGHT
  const reduced = useReducedMotion()
  const narrow = useMediaQuery('(max-width: 767px)')
  const [hovered, setHovered] = useState<string | null>(null)
  const [webgl] = useState(hasWebGL)
  const [inView, setInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(() => (typeof document === 'undefined' ? true : !document.hidden))
  const rootRef = useRef<HTMLDivElement>(null)
  const pointer = useRef({ x: 0, y: 0 })
  const progress = useRef(0)

  useEffect(() => {
    if (mode !== 'full') return
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      progress.current = Math.min(1, window.scrollY / max)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [mode])

  useEffect(() => {
    const onVisibility = () => setPageVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    const el = rootRef.current
    const observer =
      el && 'IntersectionObserver' in window
        ? new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: '80px' })
        : null
    if (el && observer) observer.observe(el)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      observer?.disconnect()
    }
  }, [])

  if (!webgl || (mode === 'ambient' && narrow)) return <HarborFallback mode={mode} />

  const active = inView && pageVisible
  const frameloop = !active ? 'never' : reduced ? 'demand' : 'always'

  return (
    <div
      ref={rootRef}
      className={`absolute inset-0 ${mode === 'ambient' ? 'pointer-events-none opacity-45' : ''}`}
      onPointerMove={(e) => {
        if (mode !== 'full') return
        const rect = e.currentTarget.getBoundingClientRect()
        pointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
        pointer.current.y = ((e.clientY - rect.top) / rect.height) * 2 - 1
      }}
      onPointerLeave={() => {
        pointer.current.x = 0
        pointer.current.y = 0
      }}
    >
      <Canvas
        frameloop={frameloop}
        dpr={mode === 'ambient' ? 1 : narrow ? [1, 1.5] : [1, 1.75]}
        camera={{ position: [0, 1.9, 23], fov: 42, near: 0.1, far: 140 }}
        gl={{ antialias: true, alpha: true, powerPreference: mode === 'ambient' ? 'low-power' : 'high-performance' }}
        onCreated={({ gl }) => gl.setClearColor(palette.bg, 0)}
      >
        <PaletteContext.Provider value={palette}>
          <fog attach="fog" args={[palette.bg, 18, 54]} />
          <hemisphereLight args={[palette.hemiSky, palette.hemiGround, palette.hemiIntensity]} />
          <directionalLight position={[-6, 12, 8]} intensity={palette.dirIntensity} color={palette.dirColor} />
          <Water reduced={reduced} />
          <WaterGlint reduced={reduced} />
          <HarborMist reduced={reduced} />
          <DriftingLights reduced={reduced} />
          <WarehouseSilhouettes />
          <Pier />
          <MooredBoat reduced={reduced} />
          <Lighthouse reduced={reduced} />
          {mode === 'full' &&
            berths.map((berth) => (
              <Buoy
                key={berth.code}
                berth={berth}
                hovered={hovered === berth.code || externalHovered === berth.code}
                reduced={reduced}
                onHover={setHovered}
                onClick={navigate}
              />
            ))}
          <CameraRig mode={mode} reduced={reduced} pointer={pointer} progress={progress} />
        </PaletteContext.Provider>
      </Canvas>
    </div>
  )
}
