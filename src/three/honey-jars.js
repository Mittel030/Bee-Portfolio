import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { getScene } from './scene.js'
import gsap from 'gsap'

const jarMeshes = {}

export async function initJars(jarIds) {
  const scene = getScene()

  let templateJar = null
  let templateLid  = null

  try {
    const loader = new GLTFLoader()
    const gltf   = await loader.loadAsync('/models/honey-jar.glb')
    templateJar  = gltf.scene.getObjectByName('Jar')
    templateLid  = gltf.scene.getObjectByName('Lid')
  } catch {
    // Primitive fallback
    templateJar = buildPrimitiveJar()
    templateLid = buildPrimitiveLid()
  }

  // Place jars off to the left; showJars() animates them into view
  jarIds.forEach((id, i) => {
    const jarGroup = new THREE.Group()
    const jar = templateJar.clone()
    const lid = templateLid.clone()

    lid.position.y = 0.68
    lid.name = `lid-${id}`
    jarGroup.add(jar)
    jarGroup.add(lid)

    const isLarge = id === 'intro'
    jarGroup.scale.setScalar(isLarge ? 0.65 : 0.44)

    // Target: spread across left-centre of viewport at z=-1
    const targetX = (i - (jarIds.length - 1) / 2) * 1.55
    const targetY = isLarge ? 0.3 : -0.2
    jarGroup.position.set(targetX - 20, targetY, -1.5)  // start off-screen left
    jarGroup.visible = false
    jarGroup.userData.targetX = targetX
    jarGroup.userData.targetY = targetY
    jarGroup.name = `jar-group-${id}`

    scene.add(jarGroup)
    jarMeshes[id] = { group: jarGroup, lid }
  })

  return jarMeshes
}

// ── Lift lid on hover ────────────────────────────────────────────────────────
export function liftLid(id) {
  const entry = jarMeshes[id]
  if (!entry) return
  gsap.to(entry.lid.position, { y: 1.1, duration: 0.5, ease: 'back.out(1.4)' })
  gsap.to(entry.lid.rotation, { z: 0.2, duration: 0.5, ease: 'back.out(1.4)' })
}

export function lowerLid(id) {
  const entry = jarMeshes[id]
  if (!entry) return
  gsap.to(entry.lid.position, { y: 0.68, duration: 0.4, ease: 'power2.in' })
  gsap.to(entry.lid.rotation, { z: 0,   duration: 0.4, ease: 'power2.in' })
}

// ── Improved primitive geometry ──────────────────────────────────────────────
function buildPrimitiveJar() {
  const group = new THREE.Group()

  // Glass jar shell — lathe with a proper mason-jar profile
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.38,
    roughness: 0.04,
    metalness: 0.0,
    transmission: 0.85,
    ior: 1.5,
    thickness: 0.5,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    side: THREE.DoubleSide,
    depthWrite: false,
  })

  // Mason-jar lathe profile (r, y): base → shoulder → neck → rim
  const pts = [
    new THREE.Vector2(0.01, 0.00),  // base centre
    new THREE.Vector2(0.36, 0.00),  // base edge
    new THREE.Vector2(0.40, 0.04),  // base bevel
    new THREE.Vector2(0.43, 0.15),  // lower wall
    new THREE.Vector2(0.44, 0.38),  // widest
    new THREE.Vector2(0.44, 0.55),  // upper wall
    new THREE.Vector2(0.42, 0.63),  // shoulder curve start
    new THREE.Vector2(0.35, 0.70),  // shoulder
    new THREE.Vector2(0.28, 0.74),  // neck
    new THREE.Vector2(0.27, 0.80),  // neck top
    new THREE.Vector2(0.30, 0.82),  // rim flare
    new THREE.Vector2(0.30, 0.86),  // rim top
  ]
  const jarGeo = new THREE.LatheGeometry(pts, 40)
  group.add(new THREE.Mesh(jarGeo, glassMat))

  // Honey fill — warm amber liquid inside jar
  const honeyMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.05,
    metalness: 0.0,
    transparent: true,
    opacity: 0.88,
    transmission: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.0,
    ior: 1.47,
  })
  // Fill goes from base up to ~65% height
  const fillPts = [
    new THREE.Vector2(0.01, 0.02),
    new THREE.Vector2(0.34, 0.02),
    new THREE.Vector2(0.42, 0.15),
    new THREE.Vector2(0.43, 0.38),
    new THREE.Vector2(0.43, 0.55),
    new THREE.Vector2(0.40, 0.61),
    new THREE.Vector2(0.01, 0.61),
  ]
  const fillGeo = new THREE.LatheGeometry(fillPts, 36)
  group.add(new THREE.Mesh(fillGeo, honeyMat))

  // Label band — white paper strip around middle
  const labelMat = new THREE.MeshPhysicalMaterial({
    color: 0xfffbf0,
    roughness: 0.85,
    metalness: 0.0,
    transparent: true,
    opacity: 0.92,
  })
  const labelGeo = new THREE.CylinderGeometry(0.448, 0.448, 0.24, 36, 1, true)
  const label = new THREE.Mesh(labelGeo, labelMat)
  label.position.y = 0.30
  group.add(label)

  // Embossed hex texture hint — small hex protrusion on the glass (decorative)
  const embossGeo = new THREE.TorusGeometry(0.12, 0.018, 6, 6)
  embossGeo.rotateX(Math.PI / 2)
  const embossMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97706, roughness: 0.5, transparent: true, opacity: 0.4,
  })
  const emboss = new THREE.Mesh(embossGeo, embossMat)
  emboss.position.set(0, 0.30, 0.445)
  group.add(emboss)

  return group
}

function buildPrimitiveLid() {
  const group = new THREE.Group()

  const lidMat = new THREE.MeshPhysicalMaterial({
    color: 0xb45309,
    roughness: 0.35,
    metalness: 0.25,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  })
  const bandMat = new THREE.MeshPhysicalMaterial({
    color: 0x78350f,
    roughness: 0.5,
    metalness: 0.1,
  })

  // Flat disc top
  const topGeo = new THREE.CylinderGeometry(0.305, 0.305, 0.04, 36)
  group.add(new THREE.Mesh(topGeo, lidMat))

  // Screw band (slightly larger cylinder, darker)
  const bandGeo = new THREE.CylinderGeometry(0.310, 0.305, 0.09, 36, 1, true)
  const band = new THREE.Mesh(bandGeo, bandMat)
  band.position.y = -0.055
  group.add(band)

  // Screw thread lines (thin torus rings on band)
  ;[0, 1, 2].forEach(i => {
    const tGeo = new THREE.TorusGeometry(0.312, 0.007, 4, 36)
    tGeo.rotateX(Math.PI / 2)
    const t = new THREE.Mesh(tGeo, bandMat)
    t.position.y = -0.03 - i * 0.025
    group.add(t)
  })

  // Dome top knob
  const knobGeo = new THREE.SphereGeometry(0.072, 14, 10)
  knobGeo.scale(1, 0.55, 1)
  const knob = new THREE.Mesh(knobGeo, lidMat)
  knob.position.y = 0.048
  group.add(knob)

  return group
}

export function showJars() {
  Object.values(jarMeshes).forEach(({ group }, i) => {
    group.visible = true
    gsap.killTweensOf(group.position)
    gsap.to(group.position, {
      x: group.userData.targetX,
      y: group.userData.targetY,
      duration: 0.55,
      delay: i * 0.05,
      ease: 'back.out(1.4)',
      overwrite: true,
    })
  })
}

export function hideJars() {
  Object.values(jarMeshes).forEach(({ group }, i) => {
    gsap.killTweensOf(group.position)
    gsap.to(group.position, {
      x: group.userData.targetX - 20,
      duration: 0.45,
      delay: i * 0.04,
      ease: 'power2.in',
      onComplete() { group.visible = false },
    })
  })
}

export function getJarMeshes() { return jarMeshes }
