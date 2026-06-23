import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function initContact(hScrollTween) {
  animateSectionIn(hScrollTween)
  handleForm()
  headerVisibility(hScrollTween)
}

// ── Reveal contact section elements ─────────────────────────────────────────
function animateSectionIn(hScrollTween) {
  ScrollTrigger.create({
    trigger: '#contact',
    containerAnimation: hScrollTween,
    start: 'left 80%',
    onEnter() {
      gsap.from('#contact h2', { opacity: 0, y: 30, duration: 0.8, ease: 'power3.out' })
      gsap.from('#contact p',  { opacity: 0, y: 20, duration: 0.7, delay: 0.15, ease: 'power3.out' })
      gsap.from('#contact-form > *', {
        opacity: 0, y: 20, duration: 0.6,
        stagger: 0.08, delay: 0.3, ease: 'power2.out',
      })
      gsap.from('#bee-landing', {
        opacity: 0, scale: 0.5, duration: 1, delay: 0.2, ease: 'elastic.out(1, 0.5)',
      })
    },
    once: true,
  })
}

// ── Sticky header appears once the user scrolls past the hero ────────────────
function headerVisibility(hScrollTween) {
  const header = document.getElementById('site-header')

  ScrollTrigger.create({
    trigger: '#projects',
    containerAnimation: hScrollTween,
    start: 'left 90%',
    onEnter()     { header.classList.add('visible') },
    onLeaveBack() { header.classList.remove('visible') },
  })
}

// ── Form handling ────────────────────────────────────────────────────────────
function handleForm() {
  const form   = document.getElementById('contact-form')
  const status = document.getElementById('form-status')

  form.addEventListener('submit', async e => {
    e.preventDefault()
    const btn = form.querySelector('button[type="submit"]')

    if (!form.checkValidity()) {
      status.textContent = 'Please fill in all fields.'
      status.style.color = '#ef4444'
      return
    }

    btn.disabled     = true
    btn.textContent  = 'Sending…'
    status.textContent = ''

    // Simulate async send (wire to your own endpoint / EmailJS / Formspree)
    await new Promise(r => setTimeout(r, 1200))

    btn.textContent  = 'Sent ✓'
    btn.style.background = '#16a34a'
    status.textContent = 'Message delivered! I\'ll reply soon.'
    status.style.color = '#16a34a'

    // Tiny bee celebration
    gsap.to('#bee-landing circle:last-child', {
      scale: 1.5, yoyo: true, repeat: 3, duration: 0.25, ease: 'power2.inOut',
      transformOrigin: 'center center',
    })

    setTimeout(() => form.reset(), 4000)
  })
}
