import './style.css'
import * as THREE from 'three'
import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'

import { initScene }                         from './three/scene.js'
import { initBee, tickBee, setBeeScrollProgress } from './three/bee.js'
import { initParticles, tickParticles }      from './three/particles.js'

import { initHero }     from './sections/hero.js'
import { initProjects } from './sections/projects.js'
import { initSkills }   from './sections/skills.js'
import { initAbout }    from './sections/about.js'
import { initContact }  from './sections/contact.js'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.defaults({ markers: false })

// ── Horizontal scroll: page scrolls down → track pans right ──────────────────
function initHorizontalScroll() {
  const track = document.getElementById('horizontal-track')
  return gsap.to(track, {
    x: () => -(track.scrollWidth - window.innerWidth),
    ease: 'none',
    scrollTrigger: {
      trigger: track,
      start: 'top top',
      end: () => `+=${track.scrollWidth - window.innerWidth}`,
      scrub: 1,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate(self) {
        setBeeScrollProgress(self.progress)
      },
    },
  })
}

// Minimum time keeps the loading animation visible (last hex fills at ~1.85 s)
const MIN_LOAD_MS = 2000

function hideLoadingScreen() {
  const screen = document.getElementById('loading-screen')
  if (screen) screen.classList.add('ldr-done')
  document.body.style.overflow = ''
}

async function main() {
  // Block scroll while loading
  document.body.style.overflow = 'hidden'

  // 1. Three.js shared scene
  const { renderer, scene, camera } = initScene()

  // 2. Particles (always on)
  initParticles()

  // 3. Bee GLB + minimum display timer run in parallel
  await Promise.all([
    initBee(),
    new Promise(r => setTimeout(r, MIN_LOAD_MS)),
  ])

  // 4. RAF loop
  const clock = new THREE.Clock()
  renderer.setAnimationLoop(() => {
    const delta = clock.getDelta()
    tickBee(delta)
    tickParticles(delta)
    renderer.render(scene, camera)
  })

  // 5. Horizontal scroll driver — must exist before section inits use containerAnimation
  const hScrollTween = initHorizontalScroll()

  // 6. Sections — all receive hScrollTween for containerAnimation triggers
  initHero(hScrollTween)
  initProjects(hScrollTween)
  initSkills(hScrollTween)
  initAbout(hScrollTween)
  initContact(hScrollTween)

  // 7. Refresh after all DOM is settled
  ScrollTrigger.refresh()

  // 8. Reveal the site
  hideLoadingScreen()
}

main().catch(console.error)
