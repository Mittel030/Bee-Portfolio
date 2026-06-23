import * as THREE from 'three'
import { getScene } from './scene.js'

let particleMesh = null

export function initParticles() {
  const scene  = getScene()
  const count  = 200
  const geo    = new THREE.BufferGeometry()
  const pos    = new Float32Array(count * 3)
  const sizes  = new Float32Array(count)
  const speeds = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    pos[i * 3]     = (Math.random() - 0.5) * 14   // x spread
    pos[i * 3 + 1] = (Math.random() - 0.5) * 22   // y spread (tall scene)
    pos[i * 3 + 2] = (Math.random() - 0.5) * 4    // z depth
    sizes[i]  = Math.random() * 0.06 + 0.02
    speeds[i] = Math.random() * 0.4 + 0.1
  }

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))

  const mat = new THREE.PointsMaterial({
    color: 0xfef08a,
    size: 0.06,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  })

  particleMesh = new THREE.Points(geo, mat)
  scene.add(particleMesh)

  return particleMesh
}

export function tickParticles(delta) {
  if (!particleMesh) return
  const pos = particleMesh.geometry.attributes.position.array
  const count = pos.length / 3

  for (let i = 0; i < count; i++) {
    pos[i * 3 + 1] += 0.008 * (i % 3 === 0 ? 1 : 0.5) // drift up at diff speeds
    pos[i * 3]     += Math.sin(Date.now() * 0.001 + i) * 0.002 // gentle lateral drift

    // Wrap when drifted above scene top
    if (pos[i * 3 + 1] > 12) {
      pos[i * 3 + 1] = -12
      pos[i * 3]     = (Math.random() - 0.5) * 14
    }
  }
  particleMesh.geometry.attributes.position.needsUpdate = true
}
