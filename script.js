const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let motionPaused = false;
try { motionPaused = localStorage.getItem('portfolio-motion') === 'off'; } catch {}
const motionEnabled = () => !reducedMotion.matches && !motionPaused;
document.body.classList.add('js-motion');
document.body.classList.toggle('motion-off', motionPaused);

// Keep navigation accessible on both touch and keyboard.
const menuToggle = document.getElementById('menu-toggle');
const navLinks = document.getElementById('nav-links');
function closeMenu() {
  navLinks.classList.remove('show');
  menuToggle.setAttribute('aria-expanded', 'false');
}
menuToggle.addEventListener('click', () => {
  const open = navLinks.classList.toggle('show');
  menuToggle.setAttribute('aria-expanded', String(open));
});
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navLinks.classList.contains('show')) {
    closeMenu();
    menuToggle.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.navbar')) closeMenu();
});
window.matchMedia('(min-width: 761px)').addEventListener('change', closeMenu);

// Reveal once, without running layout calculations on every scroll event.
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('visible');
    revealObserver.unobserve(entry.target);
  });
}, { threshold: 0.08 });
document.querySelectorAll('.reveal, .project-card, .skill-box, .timeline-item').forEach(element => revealObserver.observe(element));
const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navLinks.querySelectorAll('a').forEach(link => {
      if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  });
}, { rootMargin: '-15% 0px -60% 0px', threshold: 0 });
document.querySelectorAll('main section[id]').forEach(section => sectionObserver.observe(section));
const progress = document.querySelector('.scroll-progress');
let scrollQueued = false;
function updateProgress() {
  const distance = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${distance > 0 ? window.scrollY / distance : 0})`;
  scrollQueued = false;
}
window.addEventListener('scroll', () => {
  if (!scrollQueued) {
    scrollQueued = true;
    requestAnimationFrame(updateProgress);
  }
}, { passive: true });
window.addEventListener('resize', updateProgress);
updateProgress();

// Visitors can pause ambient movement independently of system preferences.
const motionToggle = document.createElement('button');
motionToggle.className = 'motion-toggle';
motionToggle.type = 'button';
function syncMotionToggle() {
  motionToggle.textContent = reducedMotion.matches ? 'Reduced motion' : motionPaused ? 'Motion: off' : 'Motion: on';
  motionToggle.setAttribute('aria-pressed', String(!motionEnabled()));
  motionToggle.setAttribute('aria-label', 'Pause animations');
  motionToggle.disabled = reducedMotion.matches;
  updateProgress();
  document.dispatchEvent(new Event("portfolio-motion-change"));
}
motionToggle.addEventListener('click', () => {
  motionPaused = !motionPaused;
  document.body.classList.toggle('motion-off', motionPaused);
  try { localStorage.setItem('portfolio-motion', motionPaused ? 'off' : 'on'); } catch {}
  syncMotionToggle();
});
reducedMotion.addEventListener('change', syncMotionToggle);
syncMotionToggle();
document.querySelector('.footer').append(motionToggle);

const categories = [['backend'], ['backend', 'ml'], ['automation'], ['automation'], ['ml'], ['automation']];
const cards = [...document.querySelectorAll('.project-card')];
cards.forEach((card, index) => {
  card.dataset.categories = categories[index].join(' ');
  const image = card.querySelector('img');
  image.loading = 'lazy';
  image.decoding = 'async';
});
document.querySelectorAll('[data-filter]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-filter]').forEach(other => {
      const active = other === button;
      other.classList.toggle('active', active);
      other.setAttribute('aria-pressed', String(active));
    });
    let count = 0;
    cards.forEach(card => {
      const show = button.dataset.filter === 'all' || card.dataset.categories.split(' ').includes(button.dataset.filter);
      card.hidden = !show;
      card.classList.remove('filter-enter');
      if (show) {
        count++;
        card.classList.add('visible');
        if (motionEnabled()) requestAnimationFrame(() => card.classList.add('filter-enter'));
      }
    });
    document.getElementById('filter-status').textContent = `Showing ${count} projects`;
    updateProgress();
  });
});

// A single count-up per metric, with the source text preserved for screen readers.
const statObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    statObserver.unobserve(entry.target);
    if (!motionEnabled()) return;
    const heading = entry.target;
    const original = heading.textContent;
    const match = original.match(/^(\d+)(.*)$/);
    if (!match || Number(match[1]) > 100) return;
    heading.setAttribute('aria-label', original);
    const visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    heading.replaceChildren(visual);
    const start = performance.now();
    function tick(now) {
      const fraction = motionEnabled() ? Math.min((now - start) / 1100, 1) : 1;
      visual.textContent = `${Math.round(Number(match[1]) * (1 - (1 - fraction) ** 3))}${match[2]}`;
      if (fraction < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}, { threshold: 0.5 });
document.querySelectorAll('.stat-card h3').forEach(stat => statObserver.observe(stat));

const languageList = document.querySelector('.skill-box p');
const languageTags = document.createElement('div');
languageTags.className = 'language-tags';
languageList.textContent.split(',').forEach(language => {
  const tag = document.createElement('span');
  tag.textContent = language.trim();
  languageTags.append(tag);
});
languageList.replaceWith(languageTags);
document.querySelectorAll('.flow-box').forEach((box, index) => box.style.setProperty('--delay', `${index * .65}s`));
document.querySelector('#contact .section-heading h2').textContent = 'Let’s build something useful.';
// Remove the old placeholder repository link instead of sending visitors to a 404.
document.querySelectorAll('a[href*="YOUR_REPO"]').forEach(link => link.remove());
document.querySelectorAll('a[target="_blank"]').forEach(link => {
  link.rel = 'noopener noreferrer';
  link.textContent = link.textContent.replace('↗', '').trim();
});
const copyButton = document.createElement('button');
copyButton.type = 'button';
copyButton.className = 'copy-email';
copyButton.textContent = 'Copy email';
const copyStatus = document.createElement('span');
copyStatus.className = 'sr-only';
copyStatus.setAttribute('role', 'status');
copyButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText('aluneth.co@gmail.com');
    copyButton.textContent = 'Copied!';
    copyStatus.textContent = 'Email address copied';
    setTimeout(() => { copyButton.textContent = 'Copy email'; }, 2000);
  } catch {
    copyStatus.textContent = 'Copy unavailable. Use the email link to contact Julien.';
    copyButton.textContent = 'Use email link';
  }
});
document.querySelector('.contact-links').append(copyButton, copyStatus);

const lightbox = document.getElementById('lightbox');
const lightboxImage = document.getElementById('lightboxImage');
let currentZoom = 1;
function updateZoom() {
  lightboxImage.style.transform = `scale(${currentZoom})`;
}
function openLightbox(src, alt) {
  currentZoom = 1;
  lightboxImage.src = src;
  lightboxImage.alt = alt;
  updateZoom();
  lightbox.showModal();
  document.body.style.overflow = 'hidden';
}
function closeLightbox() { lightbox.close(); }
lightbox.addEventListener('close', () => { document.body.style.overflow = ''; });
document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
document.getElementById('zoomIn').addEventListener('click', () => {
  currentZoom = Math.min(3, currentZoom + .25); updateZoom();
});
document.getElementById('zoomOut').addEventListener('click', () => {
  currentZoom = Math.max(.5, currentZoom - .25); updateZoom();
});
document.getElementById('zoomReset').addEventListener('click', () => { currentZoom = 1; updateZoom(); });
lightbox.addEventListener('click', event => { if (event.target === lightbox) closeLightbox(); });
lightbox.addEventListener('keydown', event => {
  if (event.key === '+' || event.key === '=') currentZoom = Math.min(3, currentZoom + .25);
  else if (event.key === '-') currentZoom = Math.max(.5, currentZoom - .25);
  else return;
  event.preventDefault(); updateZoom();
});
async function loadAchievements() {
  const groups = [ ['certificatesGrid', 'certificates'], ['awardsGrid', 'awards'], ['testimonialsGrid', 'testimonials'] ];
  try {
    const response = await fetch('assets/achievements/manifest.json');
    if (!response.ok) throw new Error(`Manifest returned ${response.status}`);
    const manifest = await response.json();
    groups.forEach(([id, folder]) => {
      const container = document.getElementById(id);
      (manifest[folder] || []).forEach(file => {
        const src = `assets/achievements/${folder}/${encodeURIComponent(file)}`;
        const title = file.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' ');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'achievement-button';
        button.setAttribute('aria-label', `View ${title}`);
        const image = document.createElement('img');
        image.src = src;
        image.alt = title;
        image.loading = 'lazy';
        image.decoding = 'async';
        const label = document.createElement('span');
        label.textContent = title;
        button.append(image, label);
        button.addEventListener('click', () => openLightbox(src, title));
        container.append(button);
      });
    });
    updateProgress();
  } catch (error) {
    groups.forEach(([id]) => {
      const message = document.createElement('p');
      message.className = 'achievement-error';
      message.textContent = 'Images could not load. Please refresh to try again.';
      document.getElementById(id).append(message);
    });
    console.error('Failed to load achievements:', error);
  }
}
loadAchievements();
