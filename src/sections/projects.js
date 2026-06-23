import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// ── Your projects data ───────────────────────────────────────────────────────
const PROJECTS = [
  {
    title: 'Bee Portfolio',
    description: 'This portfolio — a 3D bee flies through an interactive horizontal scroll world built with Three.js and GSAP.',
    tags: ['Three.js', 'GSAP', 'Vite'],
    url: 'https://github.com/Mittel030/Bee-Portfolio',
    color: '#f59e0b',
  },
  {
    title: 'Trading Bot',
    description: 'Automated trading algorithm that analyses market data and executes strategies in real time.',
    tags: ['Python', 'API', 'Finance'],
    url: 'https://github.com/Mittel030',
    color: '#10b981',
  },
  {
    title: 'Coming Soon',
    description: 'Next project in the works. Follow on GitHub to see what\'s brewing.',
    tags: [],
    url: 'https://github.com/Mittel030',
    color: '#8b5cf6',
  },
  {
    title: 'Coming Soon',
    description: 'More projects on the way — always building something new.',
    tags: [],
    url: 'https://github.com/Mittel030',
    color: '#f43f5e',
  },
  {
    title: 'Coming Soon',
    description: 'Open-source work and experiments. Check GitHub for the latest.',
    tags: [],
    url: 'https://github.com/Mittel030',
    color: '#06b6d4',
  },
  {
    title: 'More Soon',
    description: 'Always building. Check back or find me on GitHub.',
    tags: [],
    url: 'https://github.com/Mittel030',
    color: '#d97706',
  },
]

export function initProjects(hScrollTween) {
  buildProjectCards()
  animateIn(hScrollTween)
  buildWaxDrips()
}

// ── Build DOM cards ──────────────────────────────────────────────────────────
function buildProjectCards() {
  const grid = document.getElementById('projects-grid')

  PROJECTS.forEach((proj, i) => {
    const card = document.createElement('a')
    card.href   = proj.url
    card.target = '_blank'
    card.rel    = 'noopener noreferrer'
    card.role   = 'listitem'
    card.className = 'project-card group relative cursor-pointer select-none'
    card.dataset.index = i
    card.style.cssText = 'text-decoration:none; opacity:0;'

    card.innerHTML = `
      <div class="hex-clip w-44 h-48 md:w-52 md:h-56 flex flex-col items-center justify-center p-6 transition-all duration-300
                  bg-gradient-to-br from-honey-light/80 to-comb/70 backdrop-blur-sm
                  group-hover:shadow-2xl group-hover:scale-105"
           style="background: linear-gradient(135deg, ${proj.color}22, ${proj.color}55);">
        <div class="w-10 h-10 rounded-full mb-3 flex items-center justify-center text-white text-lg font-bold"
             style="background:${proj.color}">${proj.title[0]}</div>
        <h3 class="font-display font-bold text-stone-800 text-center text-sm leading-tight mb-2">${proj.title}</h3>
        <p class="text-stone-500 text-xs text-center leading-snug line-clamp-2">${proj.description}</p>
        <div class="flex flex-wrap gap-1 mt-3 justify-center">
          ${proj.tags.map(t => `<span class="text-[10px] px-2 py-0.5 rounded-full bg-white/60 text-stone-500 font-medium">${t}</span>`).join('')}
        </div>
      </div>
      <!-- Glow ring on hover -->
      <div class="hex-clip absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
           style="background: radial-gradient(circle at center, ${proj.color}40, transparent 70%);"></div>
    `


    grid.appendChild(card)
  })
}

// ── Scroll-triggered entrance ────────────────────────────────────────────────
function animateIn(hScrollTween) {
  const cards = document.querySelectorAll('.project-card')
  gsap.set(cards, { opacity: 0, y: 40 })

  ScrollTrigger.create({
    trigger: '#projects',
    containerAnimation: hScrollTween,
    start: 'left 80%',
    onEnter() {
      gsap.to(cards, {
        opacity: 1,
        y: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'back.out(1.3)',
      })
    },
    once: true,
  })
}

// ── Decorative wax drips at top of section ───────────────────────────────────
function buildWaxDrips() {
  const container = document.getElementById('wax-drips')
  for (let i = 0; i < 8; i++) {
    const drip = document.createElement('div')
    const h    = 30 + Math.random() * 50
    drip.style.cssText = `
      width:${14 + Math.random() * 10}px;
      height:${h}px;
      background: linear-gradient(to bottom, #d97706, #fbbf24);
      border-radius:0 0 50% 50%;
      opacity:0.7;
      margin-top:-2px;
    `
    container.appendChild(drip)
  }
}
