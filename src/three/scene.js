import * as THREE from 'three'

// Singleton shared across all section modules
let renderer, scene, camera

export function initScene() {
  const canvas = document.getElementById('bee-canvas')

  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap

  scene = new THREE.Scene()

  camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 500)
  camera.position.set(0, 0, 8)

  // Warm ambient — high enough for MeshPhysicalMaterial to read sheen/clearcoat
  const ambient = new THREE.AmbientLight(0xfff3cd, 1.6)
  scene.add(ambient)

  // Key sunlight (warm afternoon)
  const sun = new THREE.DirectionalLight(0xffe0a0, 3.2)
  sun.position.set(4, 8, 7)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  scene.add(sun)

  // Rim light from the left (cool sky)
  const rim = new THREE.DirectionalLight(0xb0d8ff, 0.9)
  rim.position.set(-6, 3, 2)
  scene.add(rim)

  // Soft fill from below (ground bounce, warm green)
  const fill = new THREE.DirectionalLight(0xd4f7b0, 0.55)
  fill.position.set(0, -6, 3)
  scene.add(fill)

  window.addEventListener('resize', onResize)

  return { renderer, scene, camera }
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
}

export function getScene()    { return scene }
export function getCamera()   { return camera }
export function getRenderer() { return renderer }
