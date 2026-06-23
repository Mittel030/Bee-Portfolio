import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

const FIELD_HEIGHT = 560   // px — tall enough for longest stem + head

// ── Skills data: name, proficiency 0-1, color ───────────────────────────────
const SKILLS = [
  { name: 'JavaScript', level: 0.92, color: '#f59e0b', category: 'Language' },
  { name: 'TypeScript', level: 0.85, color: '#3b82f6', category: 'Language' },
  { name: 'Python',     level: 0.80, color: '#10b981', category: 'Language' },
  { name: 'React',      level: 0.88, color: '#06b6d4', category: 'Framework' },
  { name: 'Three.js',   level: 0.75, color: '#8b5cf6', category: 'Library' },
  { name: 'GSAP',       level: 0.78, color: '#f43f5e', category: 'Library' },
  { name: 'CSS/Tailwind',level:0.90, color: '#ec4899', category: 'Styling' },
  { name: 'Node.js',    level: 0.82, color: '#16a34a', category: 'Runtime' },
  { name: 'SQL',        level: 0.70, color: '#92400e', category: 'Database' },
  { name: 'Git',        level: 0.88, color: '#dc2626', category: 'Tool' },
  { name: 'Docker',     level: 0.65, color: '#0ea5e9', category: 'DevOps' },
  { name: 'WebGL',      level: 0.60, color: '#a855f7', category: 'Graphics' },
]

export function initSkills(hScrollTween) {
  buildFlowerField()
  buildLegend()
  animateIn(hScrollTween)
}

// ── Build flower field ───────────────────────────────────────────────────────
function buildFlowerField() {
  const field = document.getElementById('flower-field')
  field.style.height = `${FIELD_HEIGHT}px`
  const total = SKILLS.length

  // Ground strip
  const ground = document.createElement('div')
  ground.style.cssText = `
    position:absolute; bottom:0; left:0; right:0; height:100px;
    background: linear-gradient(to top, #16a34a 0%, #4ade80 65%, transparent 100%);
    border-radius: 60% 60% 0 0 / 25% 25% 0 0;
    z-index:2;
  `
  field.appendChild(ground)

  SKILLS.forEach((skill, i) => {
    const x      = 3 + ((i + 0.5) / total) * 94  // % from left, 3-97% range avoids edge clip
    const stemH  = 90 + skill.level * 200       // 90–290 px stem
    const petalR = 14 + skill.level * 20        // 14–34 px petal radius
    const delay  = i * 0.08

    const wrapper = document.createElement('div')
    wrapper.className = 'flower-wrapper'
    wrapper.style.cssText = `
      position:absolute;
      bottom:95px;
      left:${x}%;
      transform: translateX(-50%);
      display:flex; flex-direction:column; align-items:center;
      z-index:1;
    `
    wrapper.innerHTML = buildFlowerSVG(skill, stemH, petalR, delay)

    // Tooltip on hover
    wrapper.addEventListener('mouseenter', () => showSkillTooltip(skill, wrapper))
    wrapper.addEventListener('mouseleave', hideSkillTooltip)

    // Start hidden — ScrollTrigger reveals
    wrapper.style.opacity = '0'
    wrapper.dataset.delay  = delay
    field.appendChild(wrapper)
  })
}

function buildFlowerSVG(skill, stemH, petalR, delay) {
  const W  = 64
  const cx = W / 2
  // Flower head sits near the top, leaving room for label at bottom
  const headY = petalR + 8
  const totalH = headY + petalR + stemH + 18   // head top → label bottom
  const stemTop = headY + petalR + 2
  const stemBot = totalH - 16

  const petalCount = 6
  const petals = Array.from({ length: petalCount }, (_, i) => {
    const a   = (360 / petalCount) * i - 90    // start at top
    const rad = a * Math.PI / 180
    const px  = cx + (petalR * 0.9) * Math.cos(rad)
    const py  = headY + (petalR * 0.9) * Math.sin(rad)
    // Petal: ellipse whose long axis points away from centre
    return `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}"
               rx="${(petalR * 0.42).toFixed(1)}" ry="${(petalR * 0.72).toFixed(1)}"
               fill="${skill.color}" opacity="0.88"
               transform="rotate(${a + 90} ${px.toFixed(1)} ${py.toFixed(1)})"/>`
  }).join('')

  // Leaf: small ellipse on stem, rotated
  const leafY = stemTop + stemH * 0.4
  const swayDur = 2.5 + Math.random() * 2

  return `
    <svg width="${W}" height="${totalH}" viewBox="0 0 ${W} ${totalH}" fill="none"
         class="flower"
         style="--sway-dur:${swayDur}s; animation-delay:${delay}s; transform-origin:${cx}px ${totalH}px; overflow:visible;">
      <!-- Stem (drawn first so it appears behind petals) -->
      <line x1="${cx}" y1="${stemTop}" x2="${cx}" y2="${stemBot}"
            stroke="#22c55e" stroke-width="2.8" stroke-linecap="round"/>
      <!-- Leaf -->
      <ellipse cx="${cx + 9}" cy="${leafY.toFixed(1)}" rx="9" ry="4"
               fill="#4ade80" opacity="0.85"
               transform="rotate(-35 ${cx + 9} ${leafY.toFixed(1)})"/>
      <!-- Petals -->
      ${petals}
      <!-- Centre -->
      <circle cx="${cx}" cy="${headY}" r="${(petalR * 0.36).toFixed(1)}"
              fill="#fef08a" stroke="${skill.color}" stroke-width="1.5"/>
      <!-- Label -->
      <text x="${cx}" y="${totalH - 2}" text-anchor="middle"
            font-size="9.5" font-family="Inter,sans-serif" fill="#57534e" font-weight="500"
            letter-spacing="0.2">${skill.name}</text>
    </svg>
  `
}

// ── Tooltip ──────────────────────────────────────────────────────────────────
let tooltip = null

function showSkillTooltip(skill, anchor) {
  if (!tooltip) {
    tooltip = document.createElement('div')
    tooltip.style.cssText = `
      position:fixed; z-index:300; pointer-events:none;
      background:white; border-radius:12px; padding:10px 14px;
      box-shadow:0 8px 30px rgba(0,0,0,0.12); border:1px solid #fcd34d;
      font-size:13px; color:#1c1917; opacity:0; transition:opacity 0.2s;
      white-space:nowrap;
    `
    document.body.appendChild(tooltip)
  }
  const rect = anchor.getBoundingClientRect()
  tooltip.innerHTML = `
    <span style="font-weight:600;color:${skill.color}">${skill.name}</span>
    <span style="color:#78716c;margin-left:6px">${skill.category}</span><br/>
    <div style="margin-top:5px;background:#f5f5f4;border-radius:4px;height:5px;width:120px;">
      <div style="width:${skill.level*100}%;height:100%;background:${skill.color};border-radius:4px;"></div>
    </div>
    <span style="font-size:11px;color:#a8a29e">${Math.round(skill.level * 100)}% proficiency</span>
  `
  tooltip.style.left = `${rect.left + rect.width / 2}px`
  tooltip.style.top  = `${rect.top - 90}px`
  tooltip.style.opacity = '1'
}

function hideSkillTooltip() {
  if (tooltip) tooltip.style.opacity = '0'
}

// ── Legend ───────────────────────────────────────────────────────────────────
function buildLegend() {
  const legend   = document.getElementById('skills-legend')
  const cats     = [...new Set(SKILLS.map(s => s.category))]
  cats.forEach(cat => {
    const skill = SKILLS.find(s => s.category === cat)
    const chip  = document.createElement('span')
    chip.style.cssText = `background:${skill.color}22; color:${skill.color}; border:1px solid ${skill.color}55;`
    chip.className = 'px-3 py-1 rounded-full text-sm font-medium'
    chip.textContent = cat
    legend.appendChild(chip)
  })
}

// ── Scroll entrance ──────────────────────────────────────────────────────────
function animateIn(hScrollTween) {
  const flowers = document.querySelectorAll('.flower-wrapper')
  gsap.set(flowers, { opacity: 0, scaleY: 0, transformOrigin: 'bottom center' })

  ScrollTrigger.create({
    trigger: '#skills',
    containerAnimation: hScrollTween,
    start: 'left 80%',
    onEnter() {
      flowers.forEach(f => {
        gsap.to(f, {
          opacity: 1,
          scaleY: 1,
          duration: 0.8,
          delay: parseFloat(f.dataset.delay),
          ease: 'back.out(1.2)',
          transformOrigin: 'bottom center',
        })
      })
    },
    once: true,
  })
}
