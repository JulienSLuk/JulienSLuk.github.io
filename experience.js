(() => {
  // One DOM element travels through both chapters; scrolling never swaps images.
  const story = document.querySelector('.scroll-story');
  const pin = document.querySelector('.story-pin');
  const intro = document.querySelector('.story-intro');
  const destination = document.querySelector('.story-destination');
  const device = document.querySelector('.carried-device');
  const typography = document.querySelector('.depth-type');
  const cue = document.querySelector('.story-scroll-cue');
  const metrics = document.createElement('div');
  metrics.className = 'story-metrics section';
  metrics.append(document.querySelector('.hero-stats'));
  story.after(metrics);
  const clamp = n => Math.max(0, Math.min(1, n));
  let storyFrame = 0;
  function updateStory() {
    storyFrame = 0;
    if (!motionEnabled()) {
      intro.style.opacity = '1';
      intro.style.transform = 'none';
      intro.inert = false;
      destination.style.opacity = '1';
      destination.inert = false;
      typography.style.transform = 'none';
      device.style.transform = '';
      cue.style.opacity = '0';
      return;
    }
    const top = parseFloat(getComputedStyle(pin).top) || 0;
    const p = clamp((top - story.getBoundingClientRect().top) / Math.max(1, story.offsetHeight - pin.offsetHeight));
    const mobile = innerWidth <= 760;
    const cross = clamp((p - .16) / .7);
    const eased = cross * cross * (3 - 2 * cross);
    intro.style.opacity = String(1 - clamp(p / .38));
    intro.style.transform = `translateY(${-p * 80}px)`;
    intro.inert = p > .38;
    destination.style.opacity = String(clamp((p - .28) / .25));
    destination.inert = p < .3;
    typography.style.transform = `perspective(900px) translateZ(${(-350 + eased * 580).toFixed(1)}px) scale(${(.7 + eased * .35).toFixed(3)})`;
    // Cross the section boundary, tilt through the center, and settle left of the final copy.
    const x = mobile ? -innerWidth * .08 * eased : -innerWidth * .46 * eased;
    const y = mobile ? -pin.offsetHeight * .17 * eased : pin.offsetHeight * .11 * eased;
    const scale = 1 + Math.sin(eased * Math.PI) * .2 - eased * .12;
    device.style.transform = `perspective(1200px) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotateY(${(-20 + eased * 32).toFixed(1)}deg) rotateZ(${(7 - eased * 13).toFixed(1)}deg) scale(${scale.toFixed(3)})`;
    cue.style.opacity = String(1 - clamp(p * 5));
  }
  function queueStory() { if (!storyFrame) storyFrame = requestAnimationFrame(updateStory); }
  window.addEventListener('scroll', queueStory, { passive: true });
  window.addEventListener('resize', queueStory);
  document.addEventListener('portfolio-motion-change', queueStory);
  updateStory();

  // A spatial field of panels: multiple heights, independent depth, one selected foreground.
  const projects = document.getElementById('projects');
  const grid = projects.querySelector('.project-grid');
  const projectCards = [...grid.querySelectorAll('.project-card')];
  const consolePanel = document.createElement('div');
  consolePanel.className = 'hud-console';
  consolePanel.innerHTML = `
    <div class="hud-topbar"><span class="hud-status">PROJECT EXPLORER / READY</span><button class="hud-autoplay" type="button" aria-pressed="false">Pause idle showcase</button></div>
    <div class="hud-stage" role="region" aria-label="Floating project panels. Drag horizontally or use Previous and Next.">
      <div class="hud-reticle" aria-hidden="true"></div>
      <div class="hud-ring"></div><p class="hud-orbit-caption">DRAG THE FIELD / SELECT A PANEL</p>
      <div class="hud-idle-meter" aria-hidden="true"><span></span></div>
    </div>
    <div class="hud-navigation"><button type="button" class="hud-prev">Previous</button><span class="hud-selection"></span><button type="button" class="hud-next">Next</button></div>
    <div class="hud-focus"></div>
    <div class="hud-rail" role="group" aria-label="Browse projects horizontally" tabindex="0"></div>`;
  grid.before(consolePanel);
  const stage = consolePanel.querySelector('.hud-stage');
  const ring = consolePanel.querySelector('.hud-ring');
  const focus = consolePanel.querySelector('.hud-focus');
  const rail = consolePanel.querySelector('.hud-rail');
  const status = consolePanel.querySelector('.hud-status');
  const selection = consolePanel.querySelector('.hud-selection');
  const autoplay = consolePanel.querySelector('.hud-autoplay');
  focus.append(grid);
  focus.id = 'project-focus-panel';
  const footnote = document.createElement('p');
  footnote.className = 'hud-footnote';
  footnote.textContent = 'Drag or swipe to explore. Select any floating panel, or browse the strip below. The idle showcase resumes after 0.5 seconds without input.';
  consolePanel.after(footnote);
  const names = projectCards.map(card => card.querySelector('h3').textContent);
  let available = projectCards.map((_, i) => i);
  let active = 0;
  let angle = 0;
  let visible = false;
  let autoplayPaused = false;
  let idleTimer = 0;
  let motionFrame = 0;
  let scanning = false;
  let dragging = null;
  let suppressClickUntil = 0;
  let wheelAt = 0;
  let pointerAt = 0;
  let pointerPosition = null;
  const orbitButtons = [];
  const thumbButtons = [];
  projectCards.forEach((card, index) => {
    function makeButton(className) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = className;
      button.setAttribute('aria-label', `Select ${names[index]}`);
      button.setAttribute('aria-controls', focus.id);
      const image = document.createElement('img');
      image.src = card.querySelector('img').getAttribute('src');
      image.alt = '';
      image.loading = 'lazy';
      image.draggable = false;
      const title = document.createElement('span');
      title.textContent = names[index];
      const category = document.createElement('small');
      category.textContent = card.querySelector('.project-type').textContent.trim();
      button.append(image, title);
      if (className === 'orbit-project') button.append(category);
      button.addEventListener('click', () => {
        if (className === 'orbit-project' && performance.now() < suppressClickUntil) return;
        interact();
        choose(index);
      });
      return button;
    }
    const orbital = makeButton('orbit-project');
    orbital.tabIndex = -1;
    const thumbnail = makeButton('hud-thumb');
    orbitButtons.push(orbital);
    thumbButtons.push(thumbnail);
    ring.append(orbital);
    rail.append(thumbnail);
    card.classList.add('visible');
    card.classList.remove('filter-enter');
  });
  function renderFocus(animate = true) {
    projectCards.forEach((card, index) => { card.hidden = index !== active; });
    orbitButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === active)));
    thumbButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === active)));
    selection.textContent = `${available.indexOf(active) + 1} / ${available.length}`;
    focus.classList.remove('expanding');
    if (animate && motionEnabled()) { void focus.offsetWidth; focus.classList.add('expanding'); }
    status.textContent = `IN FOCUS / ${names[active].toUpperCase()}`;
    updateProgress();
  }
  function layoutOrbit() {
    const mobile = stage.clientWidth < 650;
    const radiusX = stage.clientWidth * (mobile ? .34 : .35);
    const depth = mobile ? 45 : 85;
    const row = mobile ? 112 : 125;
    orbitButtons.forEach((button, index) => {
      const position = available.indexOf(index);
      button.hidden = position < 0;
      thumbButtons[index].hidden = position < 0;
      if (position < 0) return;
      const theta = (angle + position * 360 / available.length) * Math.PI / 180;
      const closeness = Math.max(0, Math.cos(theta));
      const selected = index === active && !scanning;
      const spotlight = selected ? closeness ** 8 : 0;
      const x = Math.sin(theta) * radiusX * (1 - spotlight);
      const tier = position % 2 ? 1 : -1;
      const y = tier * row * (1 - spotlight) + Math.sin(theta * 2) * 12;
      const z = Math.cos(theta) * depth - 70 + spotlight * (mobile ? 125 : 190);
      const tilt = -Math.sin(theta) * 16;
      button.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateY(${tilt.toFixed(2)}deg) rotateX(${(-tier * 3 * (1 - spotlight)).toFixed(2)}deg) scale(${(1 + spotlight * .15).toFixed(3)})`;
      button.style.opacity = String(.66 + closeness * .34);
      button.style.zIndex = String(Math.round(z + 300));
      button.classList.toggle('in-spotlight', spotlight > .8);
    });
  }
  function cancelMotion() {
    cancelAnimationFrame(motionFrame);
    motionFrame = 0;
    scanning = false;
    consolePanel.classList.remove('scanning');
  }
  function canAutoplay() {
    // A resting pointer or a focused navigation button is not ongoing interaction.
    return visible && !autoplayPaused && motionEnabled() && !document.hidden && !dragging && available.length > 1 && !focus.contains(document.activeElement);
  }
  function scheduleIdle(delay = 500) {
    clearTimeout(idleTimer);
    consolePanel.classList.remove('idle-countdown');
    if (!canAutoplay()) return;
    consolePanel.style.setProperty('--idle-duration', `${delay}ms`);
    void consolePanel.offsetWidth;
    consolePanel.classList.add('idle-countdown');
    idleTimer = setTimeout(idleSpin, delay);
  }
  function animateTo(target, duration, complete) {
    cancelAnimationFrame(motionFrame);
    if (!motionEnabled() || !duration) { angle = target; layoutOrbit(); complete(); return; }
    const from = angle;
    const start = performance.now();
    function tick(now) {
      const t = Math.min(1, (now - start) / duration);
      const eased = scanning ? (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) : 1 - (1 - t) ** 3;
      angle = from + (target - from) * eased;
      layoutOrbit();
      if (t < 1) motionFrame = requestAnimationFrame(tick);
      else { motionFrame = 0; complete(); }
    }
    motionFrame = requestAnimationFrame(tick);
  }
  function choose(index, { spin = false } = {}) {
    if (!available.includes(index)) return;
    clearTimeout(idleTimer);
    consolePanel.classList.remove('idle-countdown');
    cancelMotion();
    const desired = -available.indexOf(index) * 360 / available.length;
    const delta = ((desired - angle) % 360 + 540) % 360 - 180;
    scanning = spin;
    consolePanel.classList.toggle('scanning', spin);
    if (spin) status.textContent = 'SCANNING / SELECTING A PROJECT';
    else { active = index; renderFocus(); }
    animateTo(angle + delta - (spin ? 720 : 0), spin ? 1150 : 500, () => {
      scanning = false;
      consolePanel.classList.remove('scanning');
      active = index;
      renderFocus(spin);
      layoutOrbit();
      scheduleIdle();
    });
  }
  function idleSpin() {
    if (!canAutoplay()) return;
    const others = available.filter(i => i !== active);
    choose(others[Math.floor(Math.random() * others.length)], { spin: true });
  }
  function interact() {
    clearTimeout(idleTimer);
    if (scanning) {
      cancelMotion();
      angle = -available.indexOf(active) * 360 / available.length;
      layoutOrbit();
    }
    status.textContent = 'MANUAL CONTROL / EXPLORING';
    scheduleIdle();
  }
  function step(direction) {
    interact();
    choose(available[(available.indexOf(active) + direction + available.length) % available.length]);
  }
  consolePanel.querySelector('.hud-prev').addEventListener('click', () => step(-1));
  consolePanel.querySelector('.hud-next').addEventListener('click', () => step(1));
  consolePanel.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  });
  autoplay.addEventListener('click', () => {
    autoplayPaused = !autoplayPaused;
    autoplay.textContent = autoplayPaused ? 'Resume idle showcase' : 'Pause idle showcase';
    autoplay.setAttribute('aria-pressed', String(autoplayPaused));
    interact();
  });
  consolePanel.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    // Animated panes can change hit targets under a stationary pointer.
    // Only physical pointer travel resets inactivity, never that hit-test change.
    if (pointerPosition && Math.hypot(event.clientX - pointerPosition.x, event.clientY - pointerPosition.y) < 3) return;
    pointerPosition = { x: event.clientX, y: event.clientY };
    if (performance.now() - pointerAt < 200) return;
    pointerAt = performance.now();
    interact();
  });
  consolePanel.addEventListener('focusin', interact);
  consolePanel.addEventListener('focusout', () => scheduleIdle());
  stage.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    interact();
    cancelMotion();
    dragging = { id: event.pointerId, x: event.clientX, y: event.clientY, startAngle: angle, moved: false };
  });
  stage.addEventListener('pointermove', event => {
    if (!dragging || event.pointerId !== dragging.id) return;
    const dx = event.clientX - dragging.x;
    const dy = event.clientY - dragging.y;
    if (!dragging.moved && Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 10) { dragging = null; scheduleIdle(); return; }
    if (Math.abs(dx) > 6) {
      dragging.moved = true;
      stage.classList.add('dragging');
      stage.setPointerCapture(event.pointerId);
      angle = dragging.startAngle + dx * .42;
      layoutOrbit();
    }
  });
  function finishDrag(event) {
    if (!dragging || event.pointerId !== dragging.id) return;
    const moved = dragging.moved;
    dragging = null;
    stage.classList.remove('dragging');
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (moved) {
      suppressClickUntil = performance.now() + 300;
      const local = ((Math.round(-angle / (360 / available.length)) % available.length) + available.length) % available.length;
      choose(available[local]);
    } else scheduleIdle();
  }
  stage.addEventListener('pointerup', finishDrag);
  stage.addEventListener('pointercancel', finishDrag);
  stage.addEventListener('wheel', event => {
    if (Math.abs(event.deltaX) < Math.abs(event.deltaY) && !event.shiftKey) return;
    event.preventDefault();
    if (performance.now() - wheelAt < 300) return;
    wheelAt = performance.now();
    step((event.deltaX || event.deltaY) > 0 ? 1 : -1);
  }, { passive: false });
  rail.addEventListener('wheel', event => {
    interact();
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    const max = rail.scrollWidth - rail.clientWidth;
    const canScroll = event.deltaY > 0 ? rail.scrollLeft < max - 1 : rail.scrollLeft > 1;
    if (max > 0 && canScroll) { event.preventDefault(); rail.scrollLeft += event.deltaY; }
  }, { passive: false });
  rail.addEventListener('pointerdown', interact);
  projects.querySelectorAll('[data-filter]').forEach(filter => filter.addEventListener('click', () => {
    interact();
    available = projectCards.map((card, index) => filter.dataset.filter === 'all' || card.dataset.categories.split(' ').includes(filter.dataset.filter) ? index : -1).filter(i => i >= 0);
    if (!available.includes(active)) active = available[0];
    angle = -available.indexOf(active) * 360 / available.length;
    choose(active);
  }));
  const visibility = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (!visible) {
      clearTimeout(idleTimer);
      cancelMotion();
      consolePanel.classList.remove('idle-countdown');
      angle = -available.indexOf(active) * 360 / available.length;
      layoutOrbit();
    } else scheduleIdle(500);
  }, { threshold: .08 });
  visibility.observe(consolePanel);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { clearTimeout(idleTimer); cancelMotion(); }
    else scheduleIdle();
  });
  document.addEventListener('portfolio-motion-change', () => {
    clearTimeout(idleTimer);
    cancelMotion();
    autoplay.disabled = !motionEnabled();
    autoplay.textContent = !motionEnabled() ? 'Idle showcase paused' : autoplayPaused ? 'Resume idle showcase' : 'Pause idle showcase';
    choose(active);
  });
  window.addEventListener('resize', layoutOrbit);
  layoutOrbit();
  renderFocus(false);
  autoplay.disabled = !motionEnabled();
  if (!motionEnabled()) autoplay.textContent = 'Idle showcase paused';
})();
