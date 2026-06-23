import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function initHero(hScrollTween) {
  buildClouds()
  buildGround()
  buildPollenDom()
  animateEntrance()
  parallaxLayers(hScrollTween)
  document.getElementById('year').textContent = new Date().getFullYear()
}

// ── Entrance animation ───────────────────────────────────────────────────────
function animateEntrance() {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
  tl.to('#hero-eyebrow', { opacity: 1, y: 0, duration: 0.8 }, 0.3)
    .to('#hero-name',     { opacity: 1, y: 0, duration: 1.0 }, 0.55)
    .to('#hero-tagline',  { opacity: 1, y: 0, duration: 0.9 }, 0.85)
    .to('#scroll-hint',   { opacity: 1, duration: 0.6 }, 1.2)

  // Set initial transforms
  gsap.set(['#hero-eyebrow','#hero-name','#hero-tagline'], { opacity: 0, y: 30 })
  gsap.set('#scroll-hint', { opacity: 0 })

  // Re-play once first render happens
  requestAnimationFrame(() => tl.play(0))
}

// ── Parallax sky / clouds ────────────────────────────────────────────────────
function parallaxLayers(hScrollTween) {
  if (!hScrollTween) return
  ScrollTrigger.create({
    trigger: '#hero',
    containerAnimation: hScrollTween,
    start: 'left left',
    end: 'right right',
    scrub: true,
    onUpdate(self) {
      const p = self.progress
      gsap.set('#hero-clouds', { x: -p * 80 })
      gsap.set('#hero-text',   { x: -p * 120, opacity: 1 - p * 2 })
    },
  })
}

// ── DOM cloud shapes ─────────────────────────────────────────────────────────
function buildClouds() {
  const container = document.getElementById('hero-clouds')
  const clouds = [
    { top: '12%', left: '8%',  scale: 1.2, opacity: 0.7, delay: 0 },
    { top: '20%', right: '6%', scale: 0.9, opacity: 0.5, delay: 1.5 },
    { top: '6%',  left: '45%', scale: 0.7, opacity: 0.4, delay: 3 },
  ]

  clouds.forEach(({ top, left, right, scale, opacity, delay }) => {
    const el = document.createElement('div')
    el.style.cssText = `
      position:absolute; top:${top};
      ${left  ? `left:${left};`  : ''}
      ${right ? `right:${right};` : ''}
      opacity:${opacity};
      transform: scale(${scale});
      transition: transform 0.3s;
    `
    el.innerHTML = cloudSVG()
    container.appendChild(el)

    // Slow drift
    gsap.to(el, { x: 18, duration: 7 + delay, ease: 'sine.inOut', yoyo: true, repeat: -1 })
  })
}

function cloudSVG() {
  return `<svg width="160" height="70" viewBox="0 0 160 70" fill="white" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="80"  cy="50" rx="70" ry="22"/>
    <ellipse cx="55"  cy="40" rx="35" ry="28"/>
    <ellipse cx="110" cy="38" rx="30" ry="25"/>
    <ellipse cx="80"  cy="32" rx="28" ry="22"/>
  </svg>`
}

// ── DOM ground / grass flowers ───────────────────────────────────────────────
function buildGround() {
  const el = document.getElementById('hero-ground')
  el.style.cssText += 'display:flex; align-items:flex-end; justify-content:center; gap:12px; padding-bottom:0;'

  // Grass
  const grass = document.createElement('div')
  grass.style.cssText = 'position:absolute;bottom:0;left:0;right:0;height:80px;background:linear-gradient(to top,#16a34a,#4ade80,transparent);border-radius:50% 50% 0 0 / 30% 30% 0 0;opacity:0.55;'
  el.appendChild(grass)

  // Small decorative flowers
  const colors = ['#f59e0b','#f87171','#c084fc','#fb923c','#fde68a']
  for (let i = 0; i < 14; i++) {
    const flower = document.createElement('div')
    flower.style.cssText = `
      position:absolute;
      bottom:${Math.random() * 30 + 10}px;
      left:${(i / 14) * 100 + Math.random() * 4}%;
      --sway-dur:${2.5 + Math.random() * 2}s;
      animation: sway var(--sway-dur) ease-in-out infinite;
      animation-delay:${Math.random() * 2}s;
    `
    flower.innerHTML = flowerSVGSmall(colors[i % colors.length])
    el.appendChild(flower)
  }
}

function flowerSVGSmall(color) {
  return `<svg width="24" height="36" viewBox="0 0 24 36" fill="none">
    <rect x="11" y="14" width="2" height="22" rx="1" fill="#16a34a"/>
    <circle cx="12" cy="10" r="5" fill="${color}" opacity="0.9"/>
    ${[0,60,120,180,240,300].map(a => {
      const x = 12 + 7 * Math.cos(a * Math.PI/180)
      const y = 10 + 7 * Math.sin(a * Math.PI/180)
      return `<circle cx="${x}" cy="${y}" r="3.5" fill="${color}" opacity="0.6"/>`
    }).join('')}
  </svg>`
}

// ── DOM pollen dots ──────────────────────────────────────────────────────────
function buildPollenDom() {
  const field = document.getElementById('pollen-field')
  for (let i = 0; i < 28; i++) {
    const dot = document.createElement('div')
    const size = Math.random() * 5 + 3
    dot.style.cssText = `
      position:absolute;
      width:${size}px; height:${size}px;
      border-radius:50%;
      background: #fef08a;
      left:${Math.random() * 100}%;
      top:${Math.random() * 100}%;
      opacity:0;
    `
    field.appendChild(dot)

    gsap.to(dot, {
      y: -(60 + Math.random() * 80),
      x: (Math.random() - 0.5) * 40,
      opacity: 0.7,
      duration: 3 + Math.random() * 3,
      delay: Math.random() * 6,
      ease: 'none',
      repeat: -1,
      repeatDelay: Math.random() * 4,
      onRepeat() { gsap.set(dot, { y: 0, opacity: 0, left: `${Math.random()*100}%` }) },
    })
  }
}
