import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { getScene } from './scene.js'
import gsap from 'gsap'

const cellMeshes = []

// Hex offset grid layout (q, r axial → world x,y)
function hexToWorld(q, r, size = 0.7) {
  return {
    x: size * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r),
    y: size * (3 / 2 * r),
  }
}

const HEX_LAYOUT = [
  { q:  0, r:  0 }, { q:  1, r:  0 }, { q: -1, r:  0 },
  { q:  0, r:  1 }, { q:  1, r: -1 }, { q: -1, r:  1 },
  { q:  0, r: -1 },
]

export async function initHoneycomb(projectsData) {
  const scene = getScene()

  let templateMesh = null
  try {
    const loader = new GLTFLoader()
    const gltf   = await loader.loadAsync('/models/honeycomb-cell.glb')
    templateMesh = gltf.scene
  } catch {
    templateMesh = buildPrimitiveCell()
  }

  HEX_LAYOUT.forEach(({ q, r }, i) => {
    const cell = templateMesh.clone()
    const { x, y } = hexToWorld(q, r)

    // Target: right-side of viewport (x≈4.5 offset), z=-2 depth
    const tx = x + 4.5
    const ty = y + 0.5
    cell.position.set(tx + 20, ty, -2)  // start far off-screen right
    cell.scale.setScalar(0.48)
    cell.visible = false
    cell.userData.targetX = tx
    cell.userData.targetY = ty
    cell.userData.index   = i
    cell.name = `honeycomb-${i}`

    scene.add(cell)
    cellMeshes.push(cell)
  })

  return cellMeshes
}

// Build a hexagonal Shape and return it
function hexShape(R) {
  const shape = new THREE.Shape()
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6
    i === 0 ? shape.moveTo(R * Math.cos(a), R * Math.sin(a))
             : shape.lineTo(R * Math.cos(a), R * Math.sin(a))
  }
  shape.closePath()
  return shape
}

function buildPrimitiveCell() {
  const group = new THREE.Group()

  // ── Wax body (extruded hex prism with bevelled edges) ─────────────────────
  const waxMat = new THREE.MeshPhysicalMaterial({
    color: 0xc97c10,
    roughness: 0.30,
    metalness: 0.05,
    emissive: new THREE.Color(0x7c3d00),
    emissiveIntensity: 0.08,
    clearcoat: 0.4,
    clearcoatRoughness: 0.3,
  })
  const bodyGeo = new THREE.ExtrudeGeometry(hexShape(0.54), {
    depth: 0.30,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.045,
    bevelSegments: 3,
  })
  const body = new THREE.Mesh(bodyGeo, waxMat)
  body.castShadow = true
  group.add(body)

  // ── Honey fill (translucent, slightly below rim) ───────────────────────────
  const honeyMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    roughness: 0.05,
    metalness: 0.0,
    transparent: true,
    opacity: 0.82,
    transmission: 0.3,
    clearcoat: 1.0,
    clearcoatRoughness: 0.0,
    ior: 1.4,
  })
  const honeyGeo = new THREE.ExtrudeGeometry(hexShape(0.44), {
    depth: 0.08,
    bevelEnabled: false,
  })
  const honey = new THREE.Mesh(honeyGeo, honeyMat)
  honey.position.z = 0.22
  group.add(honey)

  // ── Rim ring (slightly raised wax lip around cell opening) ────────────────
  const rimShape = hexShape(0.54)
  rimShape.holes.push(hexShape(0.46))   // hole = inner cutout → tube shape
  const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
    depth: 0.04,
    bevelEnabled: false,
  })
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: 0xb45309,
    roughness: 0.45,
    metalness: 0.0,
  })
  const rim = new THREE.Mesh(rimGeo, rimMat)
  rim.position.z = 0.28
  group.add(rim)

  // ── Hex back wall (slightly darker) ──────────────────────────────────────
  const backMat = new THREE.MeshPhysicalMaterial({ color: 0x92400e, roughness: 0.6 })
  const backGeo = new THREE.ShapeGeometry(hexShape(0.48))
  const back = new THREE.Mesh(backGeo, backMat)
  back.position.z = -0.01
  group.add(back)

  return group
}

export function getCellMeshes() { return cellMeshes }

export function showCells() {
  cellMeshes.forEach((cell, i) => {
    cell.visible = true
    gsap.killTweensOf(cell.position)
    gsap.from(cell.position, { x: cell.userData.targetX + 20, duration: 0, overwrite: true })
    gsap.to(cell.position, {
      x: cell.userData.targetX,
      y: cell.userData.targetY,
      duration: 0.7,
      delay: i * 0.04,
      ease: 'back.out(1.3)',
    })
  })
}

export function hideCells() {
  cellMeshes.forEach((cell, i) => {
    gsap.killTweensOf(cell.position)
    gsap.to(cell.position, {
      x: cell.userData.targetX + 20,
      duration: 0.45,
      delay: i * 0.03,
      ease: 'power2.in',
      onComplete() { cell.visible = false },
    })
  })
}

// Called from projects.js GSAP hover handlers to glow/lift a cell
export function glowCell(index, on) {
  const cell = cellMeshes[index]
  if (!cell) return
  const target = on
    ? { y: cell.userData.targetY + 0.18, emissiveIntensity: 0.45 }
    : { y: cell.userData.targetY,        emissiveIntensity: 0.05 }

  cell.traverse(child => {
    if (child.isMesh && child.material.emissive) {
      child.material.emissiveIntensity = target.emissiveIntensity
    }
  })
}
