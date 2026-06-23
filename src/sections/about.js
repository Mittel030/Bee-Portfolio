import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const JARS_DATA = {
  background: {
    title: 'Background',
    body: 'Born and raised in the Netherlands. I grew up tinkering with computers and fell in love with building things that live on screens — from games to websites to bots.',
  },
  intro: {
    title: "Hello, I'm Mitchell",
    body: "I'm a developer with a passion for crafting experiences that feel alive — smooth animations, clever code, and just enough creativity to make people smile.",
  },
  interests: {
    title: 'Interests',
    body: 'Creative coding, 3D web experiences, building trading bots, gaming, and finding ways to make code feel like art.',
  },
  studies: {
    title: 'Studies',
    body: 'Studying Software Development at Grafisch Lyceum Utrecht (GLU). Building everything from back-ends to creative front-ends.',
  },
  funfact: {
    title: 'Fun Fact',
    body: 'A honeybee visits 2,000 flowers to make a single teaspoon of honey. I visit about that many Stack Overflow threads per project.',
  },
}

export function initAbout(hScrollTween) {
  buildJarVisuals()
  setupHoverInteractions()
  animateIn(hScrollTween)
}

// ── SVG honey jars drawn directly inside each card's mount div ───────────────
function buildJarVisuals() {
  document.querySelectorAll('.jar-card').forEach(card => {
    const id      = card.dataset.jarId
    const isLarge = id === 'intro'
    const mount   = card.querySelector('.jar-3d-mount')
    if (!mount) return

    const w = isLarge ? 88 : 66
    const h = isLarge ? 112 : 84
    mount.style.cssText = `display:flex; justify-content:center; align-items:flex-end; height:${h}px;`
    mount.innerHTML = jarSVG(w, h)

    // Card sizing
    Object.assign(card.style, {
      width:        isLarge ? '160px' : '120px',
      cursor:       'pointer',
      userSelect:   'none',
      padding:      '12px',
      borderRadius: '16px',
      background:   'rgba(254,249,195,0.45)',
      border:       '1px solid rgba(217,119,6,0.22)',
      transition:   'transform 0.2s',
    })
    card.addEventListener('mouseenter', () => card.style.transform = 'translateY(-6px)')
    card.addEventListener('mouseleave', () => card.style.transform = '')
  })
}

function jarSVG(w, h) {
  return `
    <svg viewBox="0 0 80 100" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg" overflow="visible">
      <!-- Lid (animated group on hover) -->
      <g class="jar-lid">
        <rect x="24" y="1"  width="32" height="9"  rx="4" fill="#b45309"/>
        <rect x="19" y="8"  width="42" height="7"  rx="2" fill="#92400e"/>
      </g>
      <!-- Neck / shoulder taper -->
      <path d="M20 15 L13 27 L67 27 L60 15 Z"
            fill="#fef3c7" stroke="#d97706" stroke-width="1.5" stroke-linejoin="round"/>
      <!-- Glass body -->
      <rect x="10" y="27" width="60" height="65" rx="7"
            fill="rgba(254,249,195,0.5)" stroke="#d97706" stroke-width="1.5"/>
      <!-- Honey fill (lower ~45 %) -->
      <rect x="12" y="56" width="56" height="34" rx="5"
            fill="#f59e0b" opacity="0.78"/>
      <!-- Paper label band -->
      <rect x="14" y="37" width="52" height="22" rx="3"
            fill="rgba(255,255,255,0.88)" stroke="#fde68a" stroke-width="1"/>
      <!-- Glass shine highlight -->
      <ellipse cx="19" cy="42" rx="2.5" ry="11" fill="white" opacity="0.32"/>
      <!-- Honey surface sheen -->
      <ellipse cx="40" cy="57" rx="22" ry="3" fill="#fbbf24" opacity="0.55"/>
    </svg>
  `
}

// ── Hover: lift SVG lid + tooltip ────────────────────────────────────────────
function setupHoverInteractions() {
  const reveal      = document.getElementById('jar-reveal')
  const revealTitle = document.getElementById('jar-reveal-title')
  const revealBody  = document.getElementById('jar-reveal-body')

  document.querySelectorAll('.jar-card').forEach(card => {
    const id   = card.dataset.jarId
    const data = JARS_DATA[id]
    if (!data) return

    card.addEventListener('mouseenter', () => {
      const lid = card.querySelector('.jar-lid')
      if (lid) gsap.to(lid, { y: -10, duration: 0.4, ease: 'back.out(1.4)' })

      revealTitle.textContent = data.title
      revealBody.textContent  = data.body
      const rect = card.getBoundingClientRect()
      gsap.set(reveal, { left: rect.left + rect.width / 2 - 160, top: rect.top - 20 })
      gsap.to(reveal, { opacity: 1, y: -10, duration: 0.35, ease: 'power2.out' })
    })

    card.addEventListener('mouseleave', () => {
      const lid = card.querySelector('.jar-lid')
      if (lid) gsap.to(lid, { y: 0, duration: 0.3, ease: 'power2.in' })
      gsap.to(reveal, { opacity: 0, y: 0, duration: 0.25, ease: 'power2.in' })
    })

    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') card.dispatchEvent(new MouseEvent('mouseenter'))
    })
  })
}

// ── Scroll entrance ──────────────────────────────────────────────────────────
function animateIn(hScrollTween) {
  const cards = document.querySelectorAll('.jar-card')
  gsap.set(cards, { opacity: 0, y: 40 })

  ScrollTrigger.create({
    trigger: '#about',
    containerAnimation: hScrollTween,
    start: 'left 80%',
    onEnter() {
      gsap.to(cards, {
        opacity: 1,
        y: 0,
        duration: 0.8,
        stagger: 0.12,
        ease: 'back.out(1.4)',
      })
    },
    once: true,
  })
}
