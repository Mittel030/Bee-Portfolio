import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { getScene, getCamera } from './scene.js'
import gsap from 'gsap'
// Path: primarily horizontal (X axis), gentle up-down weave (Y ≤ ±0.7)
// Bee flies left → right as the user scrolls through sections.
const PATH_POINTS = [
  new THREE.Vector3(-2.5,  0.2,  0.0),  // Hero — far left
  new THREE.Vector3(-1.8,  0.7,  0.3),  // drift up
  new THREE.Vector3(-1.0, -0.3,  0.2),  // weave down
  new THREE.Vector3(-0.3,  0.5,  0.4),  // weave up
  new THREE.Vector3( 0.2, -0.1,  0.0),  // centre
  new THREE.Vector3( 0.9,  1.4,  0.3),  // rise above About title
  new THREE.Vector3( 1.6,  1.8,  0.2),  // fly high over About section content
  new THREE.Vector3( 2.2,  0.2,  0.1),  // approach landing
  new THREE.Vector3( 2.5,  0.0,  0.0),  // Contact — far right
]

const curve = new THREE.CatmullRomCurve3(PATH_POINTS, false, 'catmullrom', 0.5)

let beeMesh  = null
let mixer    = null
let bobClock = new THREE.Clock()
// Primitive fallback wing refs
let wingsFL = null, wingsFR = null, wingsBL = null, wingsBR = null
// GLB wing refs (Circle nodes, no built-in animation)
let glbWingL = null, glbWingR = null
let usingGLB = false

// Flip / salto state
const flipOffset  = { y: 0, z: 0 }    // y = facing (0 = right, π = left), z = loop-the-loop
let   isFlipping  = false
let   lastProg    = -1
let   scrollDir   = 1                  // +1 forward, -1 backward

export function tickBee(delta) {
  if (!beeMesh) return
  if (liftOffT < 1) liftOffT = Math.min(1, liftOffT + delta / 0.35)
  if (mixer) {
    mixer.update(delta ?? 0.016)
  } else {
    const t = bobClock.getElapsedTime()
    // Slow gentle beat when resting; fast beat when flying
    const speed = hasLanded ? 8  : 26
    const amp   = hasLanded ? 0.12 : 0.38
    const flap  = Math.sin(t * speed) * amp
    const lag   = Math.sin(t * speed - 0.5) * amp * 0.74
    if (glbWingL) glbWingL.rotation.z =  flap
    if (glbWingR) glbWingR.rotation.z = -flap
    if (wingsFL) wingsFL.rotation.z =  flap
    if (wingsFR) wingsFR.rotation.z = -flap
    if (wingsBL) wingsBL.rotation.z =  lag
    if (wingsBR) wingsBR.rotation.z = -lag
  }
  // Only bob when flying — don't fight the landing GSAP tween
  if (!hasLanded) {
    beeMesh.position.y += Math.sin(bobClock.getElapsedTime() * 5) * 0.0002
  }
}

export async function initBee() {
  const scene = getScene()
  try {
    const loader = new GLTFLoader()
    const gltf   = await loader.loadAsync('/models/bee.glb')

    const pivot    = new THREE.Group()
    const beeModel = gltf.scene

    beeModel.scale.setScalar(18)
    beeModel.rotation.y = Math.PI   // flip to face +Z (toward camera)
    pivot.add(beeModel)

    // This model has no built-in animations — find Circle wing nodes manually
    gltf.scene.traverse(child => {
      const n = child.name
      if (n === 'Circle_2'     || n === 'Object_12') glbWingL = child
      if (n === 'Circle.001_3' || n === 'Object_14') glbWingR = child
    })

    scene.add(pivot)
    beeMesh   = pivot
    usingGLB  = true
  } catch {
    beeMesh = buildPrimitiveBee()
    scene.add(beeMesh)
  }
  placeBeeOnPath(0)

  // Apply correct scale for current viewport
  const s = getMeshScale()
  beeMesh.scale.setScalar(s)

  window.addEventListener('resize', () => {
    if (beeMesh && !hasLanded) {
      const rs = getMeshScale()
      beeMesh.scale.setScalar(rs)
    }
  })
}

// ─────────────────────────────────────────────────────────────────────────────
//  HIGH-DETAIL PRIMITIVE BEE
// ─────────────────────────────────────────────────────────────────────────────
function buildPrimitiveBee() {
  const root = new THREE.Group()

  // ── Materials ──────────────────────────────────────────────────────────────
  const amberMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    roughness: 0.60,
    metalness: 0.0,
    sheen: 0.5,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color(0xfcd34d),
  })
  const darkMat = new THREE.MeshPhysicalMaterial({
    color: 0x1a0f00,
    roughness: 0.75,
    metalness: 0.0,
    sheen: 0.25,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(0x3b1f00),
  })
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x060e1a,
    roughness: 0.05,
    metalness: 0.4,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  })
  const wingMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4eeff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.02,
    metalness: 0.0,
    transmission: 0.6,
    iridescence: 1.0,
    iridescenceIOR: 1.45,
    iridescenceThicknessRange: [80, 380],
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const legMat = new THREE.MeshPhysicalMaterial({
    color: 0x2a1400,
    roughness: 0.85,
    metalness: 0.0,
  })

  // ── Abdomen (lathe — teardrop profile rotated 90°) ─────────────────────────
  const abPts = []
  // Profile: 0=stinger tip → 1=widest → tapers to thorax junction
  const abProfile = [
    [0.01, 0.00], [0.08, 0.04], [0.18, 0.10], [0.30, 0.20],
    [0.38, 0.32], [0.40, 0.46], [0.37, 0.58], [0.30, 0.68],
    [0.20, 0.74], [0.10, 0.78], [0.02, 0.80],
  ]
  abProfile.forEach(([r, y]) => abPts.push(new THREE.Vector2(r, y)))
  const abdomenGeo = new THREE.LatheGeometry(abPts, 36)
  const abdomen = new THREE.Mesh(abdomenGeo, amberMat)
  abdomen.rotation.z = -Math.PI / 2
  abdomen.position.x = -0.08
  root.add(abdomen)

  // Abdomen stripes (3 black bands, torus aligned to abdomen axis)
  const stripeXPositions = [-0.22, -0.05, 0.12]
  const stripeRadii      = [0.26,   0.35,  0.38]
  stripeXPositions.forEach((x, i) => {
    const tgeo = new THREE.TorusGeometry(stripeRadii[i], 0.034, 10, 36)
    tgeo.rotateY(Math.PI / 2)
    const stripe = new THREE.Mesh(tgeo, darkMat)
    stripe.position.x = x
    root.add(stripe)
  })

  // ── Stinger ────────────────────────────────────────────────────────────────
  const stingGeo = new THREE.ConeGeometry(0.036, 0.22, 10)
  stingGeo.rotateZ(Math.PI / 2)
  const sting = new THREE.Mesh(stingGeo, darkMat)
  sting.position.set(-0.52, 0, 0)
  root.add(sting)

  // ── Thorax ─────────────────────────────────────────────────────────────────
  const thoraxGeo = new THREE.SphereGeometry(0.26, 24, 18)
  thoraxGeo.scale(1.15, 0.92, 0.98)
  const thorax = new THREE.Mesh(thoraxGeo, darkMat)
  thorax.position.x = 0.42
  root.add(thorax)
  // Amber dorsal patch on thorax
  const patchGeo = new THREE.SphereGeometry(0.16, 16, 12)
  patchGeo.scale(1.0, 0.6, 0.9)
  const patch = new THREE.Mesh(patchGeo, amberMat)
  patch.position.set(0.42, 0.12, 0)
  root.add(patch)

  // ── Head ───────────────────────────────────────────────────────────────────
  const headGeo = new THREE.SphereGeometry(0.21, 22, 18)
  headGeo.scale(1.0, 0.97, 0.95)
  const head = new THREE.Mesh(headGeo, darkMat)
  head.position.x = 0.72
  root.add(head)

  // ── Compound eyes (large, faceted look) ────────────────────────────────────
  ;[0.07, -0.07].forEach(z => {
    const eyeGroup = new THREE.Group()
    eyeGroup.position.set(0.80, 0.08, z)

    // Main eye dome
    const domeGeo = new THREE.SphereGeometry(0.095, 14, 12)
    domeGeo.scale(0.9, 1.0, 0.85)
    const dome = new THREE.Mesh(domeGeo, eyeMat)
    eyeGroup.add(dome)

    // Outer highlight ring
    const ringGeo = new THREE.TorusGeometry(0.072, 0.012, 6, 18)
    const ringMat = new THREE.MeshPhysicalMaterial({ color: 0x1a3a5c, roughness: 0.1, metalness: 0.3 })
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.01
    eyeGroup.add(ring)

    root.add(eyeGroup)
  })

  // ── Mandibles / mouth ──────────────────────────────────────────────────────
  ;[-1, 1].forEach(s => {
    const mGeo = new THREE.SphereGeometry(0.04, 8, 6)
    mGeo.scale(1.4, 0.7, 0.6)
    const mand = new THREE.Mesh(mGeo, darkMat)
    mand.position.set(0.90, -0.08, s * 0.055)
    root.add(mand)
  })

  // ── Antennae (TubeGeometry on cubic bezier) ────────────────────────────────
  ;[-1, 1].forEach(side => {
    const antCurve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(0.83,  0.17, side * 0.05),
      new THREE.Vector3(0.96,  0.44, side * 0.12),
      new THREE.Vector3(1.08,  0.54, side * 0.20),
      new THREE.Vector3(1.15,  0.50, side * 0.24),
    )
    const tubeGeo = new THREE.TubeGeometry(antCurve, 14, 0.016, 6, false)
    root.add(new THREE.Mesh(tubeGeo, darkMat))

    // Knob at tip
    const knobGeo = new THREE.SphereGeometry(0.038, 10, 8)
    const knob = new THREE.Mesh(knobGeo, darkMat)
    knob.position.set(1.15, 0.50, side * 0.24)
    root.add(knob)
  })

  // ── Wings (ShapeGeometry with bezier outline) ──────────────────────────────
  const makeFrontWingShape = () => {
    const s = new THREE.Shape()
    s.moveTo(0, 0)
    s.bezierCurveTo( 0.05, 0.55,  0.55, 0.72,  0.82, 0.42)
    s.bezierCurveTo( 0.94, 0.22,  0.82,-0.04,  0.50,-0.10)
    s.bezierCurveTo( 0.25,-0.14,  0.05,-0.06,  0, 0)
    return new THREE.ShapeGeometry(s, 16)
  }
  const makeBackWingShape = () => {
    const s = new THREE.Shape()
    s.moveTo(0, 0)
    s.bezierCurveTo( 0.04, 0.38,  0.38, 0.50,  0.60, 0.28)
    s.bezierCurveTo( 0.70, 0.12,  0.60,-0.04,  0.34,-0.08)
    s.bezierCurveTo( 0.16,-0.10,  0.04,-0.04,  0, 0)
    return new THREE.ShapeGeometry(s, 14)
  }

  // Front wings — pivot at wing root (thorax top)
  wingsFL = new THREE.Mesh(makeFrontWingShape(), wingMat)
  wingsFL.position.set(0.32, 0.24,  0.10)
  wingsFL.rotation.set(-0.18, 0.06,  0.10)
  wingsFL.name = 'Wing_FL'
  root.add(wingsFL)

  wingsFR = new THREE.Mesh(makeFrontWingShape(), wingMat)
  wingsFR.position.set(0.32, 0.24, -0.10)
  wingsFR.rotation.set( 0.18, 0.06, -0.10)
  wingsFR.scale.z = -1
  wingsFR.name = 'Wing_FR'
  root.add(wingsFR)

  // Back wings
  wingsBL = new THREE.Mesh(makeBackWingShape(), wingMat)
  wingsBL.position.set(0.16, 0.20,  0.09)
  wingsBL.rotation.set(-0.15, 0.04,  0.15)
  wingsBL.name = 'Wing_BL'
  root.add(wingsBL)

  wingsBR = new THREE.Mesh(makeBackWingShape(), wingMat)
  wingsBR.position.set(0.16, 0.20, -0.09)
  wingsBR.rotation.set( 0.15, 0.04, -0.15)
  wingsBR.scale.z = -1
  wingsBR.name = 'Wing_BR'
  root.add(wingsBR)

  // ── 6 Legs (QuadraticBezierCurve3 tubes) ──────────────────────────────────
  const legDefs = [
    // [rootX, side, bendDir, tipX, tipZ]
    { rx: 0.52, s:  1, tipX: 0.62, tipZ:  0.48 },
    { rx: 0.52, s: -1, tipX: 0.62, tipZ: -0.48 },
    { rx: 0.38, s:  1, tipX: 0.44, tipZ:  0.52 },
    { rx: 0.38, s: -1, tipX: 0.44, tipZ: -0.52 },
    { rx: 0.25, s:  1, tipX: 0.28, tipZ:  0.46 },
    { rx: 0.25, s: -1, tipX: 0.28, tipZ: -0.46 },
  ]
  legDefs.forEach(({ rx, s, tipX, tipZ }) => {
    const lc = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(rx,       -0.12, s * 0.24),
      new THREE.Vector3(tipX - 0.05, -0.32, s * 0.38),
      new THREE.Vector3(tipX,    -0.22, tipZ * s / Math.abs(s)),
    )
    root.add(new THREE.Mesh(new THREE.TubeGeometry(lc, 8, 0.013, 5, false), legMat))
  })

  // ── Pollen basket (small fuzzy blob on hind legs) ──────────────────────────
  const pollenMat = new THREE.MeshPhysicalMaterial({ color: 0xfde68a, roughness: 0.9 })
  ;[1, -1].forEach(s => {
    const pg = new THREE.SphereGeometry(0.055, 8, 6)
    const pb = new THREE.Mesh(pg, pollenMat)
    pb.position.set(0.26, -0.20, s * 0.44)
    root.add(pb)
  })

  root.scale.setScalar(0.52)
  return root
}

// ── DOM element → 3D world position ──────────────────────────────────────────
function screenToWorld(el, zPlane = 0) {
  const camera = getCamera()
  const rect   = el.getBoundingClientRect()
  const sx     = rect.left + rect.width  / 2
  const sy     = rect.top                      // top edge = where bee sits

  const ndc = new THREE.Vector3(
    (sx / window.innerWidth)  *  2 - 1,
    (sy / window.innerHeight) * -2 + 1,
    0.5,
  )
  ndc.unproject(camera)
  const ray  = ndc.clone().sub(camera.position).normalize()
  const dist = (zPlane - camera.position.z) / ray.z
  return camera.position.clone().addScaledVector(ray, dist)
}

// ── Scroll path ───────────────────────────────────────────────────────────────
function getMeshScale() {
  return window.innerWidth < 768 ? 0.45 : 1
}

function placeBeeOnPath(progress) {
  if (!beeMesh || hasLanded) return
  const pt  = curve.getPoint(progress)
  const tan = curve.getTangent(progress)

  // Clamp X to keep bee on-screen at any aspect ratio (mobile safe)
  const xFactor = Math.min(1, (window.innerWidth / window.innerHeight * 3.73) / 3.5)
  pt.x *= xFactor

  if (liftOffT < 1 && liftOffStartPos) {
    const ease = 1 - (1 - liftOffT) ** 2
    beeMesh.position.lerpVectors(liftOffStartPos, pt, ease)
  } else {
    beeMesh.position.copy(pt)
  }

  beeMesh.rotation.set(
    tan.y *  0.40,
    -Math.PI / 2 + flipOffset.y,
    tan.y * -0.30 + flipOffset.z,
  )
}

function triggerSalto() {
  if (!beeMesh || isFlipping) return
  isFlipping = true
  gsap.to(flipOffset, {
    y: flipOffset.y + Math.PI,       // 180° yaw: switches facing direction
    z: flipOffset.z + Math.PI * 2,  // full loop-the-loop (salto)
    duration: 0.7,
    ease: 'power2.inOut',
    onComplete() {
      flipOffset.y %= Math.PI * 2   // normalise: stays at 0 or π
      flipOffset.z %= Math.PI * 2
      isFlipping = false
    },
  })
}

// Called by main.js via the horizontal scroll ST's onUpdate
export function setBeeScrollProgress(progress) {
  const p   = Math.max(0, Math.min(1, progress))
  const dir = p > lastProg + 0.0005 ? 1 : p < lastProg - 0.0005 ? -1 : scrollDir

  // Lift off the moment the user scrolls backward from a landed/landing state —
  // don't wait for p < 0.93, that makes the bee sit motionless for too long.
  if ((hasLanded || landingRetry) && (dir === -1 || p < 0.93)) {
    hasLanded = false
    if (landingRetry) { landingRetry.kill(); landingRetry = null }
    if (beeMesh) {
      gsap.killTweensOf(beeMesh.position)
      gsap.killTweensOf(beeMesh.rotation)
      gsap.killTweensOf(beeMesh.scale)
      liftOffStartPos = beeMesh.position.clone()
      liftOffT = 0
      const s = getMeshScale()
      gsap.to(beeMesh.scale, { x: s, y: s, z: s, duration: 0.4, ease: 'power2.out' })
    }
  }

  // Salto on any direction change — guard with !hasLanded and !landingRetry
  // (not p < 0.95, that blocked the flip when leaving the contact section)
  if (dir !== scrollDir && Math.abs(dir) === 1 && lastProg >= 0 && !isFlipping
      && p > 0.04 && !hasLanded && !landingRetry) triggerSalto()

  scrollDir = dir
  lastProg  = p

  placeBeeOnPath(p)
  if (p > 0.96) landBee()
}

let hasLanded      = false
let landingRetry   = null
let liftOffT       = 1          // 0 = just lifted, 1 = fully on path
let liftOffStartPos = null      // world position when liftoff began

function landBee() {
  if (hasLanded || !beeMesh) return

  // Land on the dedicated bee landing pad; fall back to the contact section
  const target = document.querySelector('#bee-landing')
               ?? document.querySelector('#contact')
  if (!target) return

  const wp = screenToWorld(target, 0)

  if (Math.abs(wp.x) > 3.5 || Math.abs(wp.y) > 3.0) {
    if (!landingRetry) landingRetry = gsap.delayedCall(0.05, () => {
      landingRetry = null
      landBee()
    })
    return
  }

  hasLanded    = true
  landingRetry = null

  gsap.killTweensOf(beeMesh.position)
  gsap.killTweensOf(beeMesh.rotation)
  gsap.killTweensOf(beeMesh.scale)

  // 1. Swoop in above the landing pad
  gsap.to(beeMesh.position, {
    x: wp.x, y: wp.y + 0.35, z: wp.z,
    duration: 1.0, ease: 'power2.inOut',
  })

  // 2. Settle down with a bounce
  gsap.to(beeMesh.position, {
    y: wp.y - 0.1,
    duration: 0.55, delay: 0.95, ease: 'bounce.out',
  })

  // 3. Face the camera, slight resting tilt
  gsap.to(beeMesh.rotation, {
    x: 0.22, y: 0, z: 0.10,
    duration: 0.7, delay: 0.5, ease: 'power2.out',
  })

  // 4. Scale down to a cute small size
  gsap.to(beeMesh.scale, {
    x: 0.5, y: 0.5, z: 0.5,
    duration: 0.8, ease: 'power2.out',
  })
}

export function resetBee() { hasLanded = false }
