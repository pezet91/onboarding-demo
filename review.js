(function () {
  'use strict';

  const steps = window.Review.steps;
  const $ = (sel) => document.querySelector(sel);
  const stage = $('#step');
  const prev = $('#prev');
  const next = $('#next');
  const zoom = $('#zoom');
  const zoomImg = $('#zoom-img');
  const TAGS = { improve: 'To improve', works: 'Works well', test: 'To test' };
  let index = -1;

  const esc = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const src = (id) => `review/${id}.jpg`;
  const paras = (items) => items.map((t) => `<p>${esc(t)}</p>`).join('');
  const tag = (kind) => `<span class="tag ${kind}">${TAGS[kind]}</span>`;
  // Numbered steps are everything between the intro and the summary.
  const label = (i) => (i === 0 ? 'Intro' : i === steps.length - 1 ? 'Summary' : `Step ${i} of ${steps.length - 2}`);

  $('#progress').innerHTML = steps.map((s, n) => `
    <button type="button" data-go="${n}" aria-label="${label(n)}: ${esc(s.title)}" title="${label(n)}: ${esc(s.title)}"></button>`).join('');
  $('#progress').addEventListener('click', (e) => {
    const target = e.target.closest('[data-go]');
    if (target) go(Number(target.dataset.go));
  });

  function shots(step) {
    const list = step.shots || [];
    return `<div class="shots${list.length > 1 ? ' two' : ''}${step.frame === 'light' ? ' light' : ''}">${list.map((id, n) => `
      <button class="shot" type="button" data-zoom="${id}"
        aria-label="Enlarge screenshot${list.length > 1 ? ` ${n + 1} of ${list.length}` : ''}">
        <img src="${src(id)}" alt="App screenshot${list.length > 1 ? ` ${n + 1} of ${list.length}` : ''}: ${esc(step.title)}"
          width="780" height="1695" decoding="async"></button>`).join('')}</div>`;
  }

  function introView(step) {
    const items = steps.slice(1, -1).map((s, n) => `
      <button type="button" data-go="${n + 1}" aria-label="Step ${n + 1}: ${esc(s.title)}">
        <span class="thumb"><img src="${src(s.shots[0])}" alt="" loading="lazy" decoding="async"></span>
        <small><span class="dot ${s.tag}"></span>${n + 1}</small>
      </button>`).join('');
    const legend = Object.entries(TAGS).map(([kind, name]) => `<span><i class="dot ${kind}"></i>${name}</span>`).join('');
    return `
      <div class="text intro">
        <p class="kicker">${esc(step.kicker)}</p>
        <h1 tabindex="-1">${esc(step.title)}</h1>
        <div class="block">${step.intro.map((t, n) => `<p${n ? '' : ' class="lead"'}>${esc(t)}</p>`).join('')}</div>
        <button class="btn primary" type="button" data-go="1">Start with step 1
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
      <div class="overview">
        <div class="map" aria-label="All steps">${items}</div>
        <p class="legend" aria-hidden="true">${legend}</p>
      </div>`;
  }

  function summaryView(step) {
    return `
      <div class="text" style="grid-column: 1 / -1; max-width: 760px;">
        <p class="kicker">${esc(step.kicker)}</p>
        <h1 tabindex="-1">${esc(step.title)}</h1>
        <ul class="summary-list">${step.list.map(([kind, text]) => `<li>${tag(kind)}<span>${esc(text)}</span></li>`).join('')}</ul>
        <div class="end-actions">
          <button class="btn" type="button" data-go="0">Back to the start</button>
          <a class="btn primary" href="index.html">Open the clickable demo</a>
        </div>
      </div>`;
  }

  function stepView(step) {
    return `
      ${shots(step)}
      <div class="text">
        <div class="meta"><span class="kicker">${esc(step.kicker)}</span>${step.tag ? tag(step.tag) : ''}</div>
        <h1 tabindex="-1">${esc(step.title)}</h1>
        <div class="block saw"><h2>What I saw</h2>${paras(step.saw)}</div>
        ${step.suggest ? `<div class="block suggest"><h2>${step.tag === 'test' ? 'What I would test' : 'My suggestion'}</h2>${paras(step.suggest)}</div>` : ''}
        ${step.example ? `<div class="block example"><h2>From my experience</h2><p>${esc(step.example)}</p></div>` : ''}
      </div>`;
  }

  function render(i, { focus = true } = {}) {
    const back = i < index;
    index = i;
    const step = steps[i];
    stage.className = 'stage';
    stage.innerHTML = i === 0 ? introView(step) : i === steps.length - 1 ? summaryView(step) : stepView(step);
    if (focus) {
      void stage.offsetWidth; // restart the entry animation
      stage.classList.add('enter');
      if (back) stage.classList.add('back');
    }
    document.querySelectorAll('#progress button').forEach((bar, n) => {
      bar.className = n < i ? 'done' : n === i ? 'now' : '';
      if (n === i) bar.setAttribute('aria-current', 'step');
      else bar.removeAttribute('aria-current');
    });
    $('#count').textContent = label(i);
    prev.disabled = i === 0;
    next.disabled = i === steps.length - 1;
    document.title = `${i === 0 ? '' : `${label(i)}: `}First transfer and ID check`;
    if (focus) {
      window.scrollTo(0, 0);
      stage.querySelector('h1').focus({ preventScroll: true });
    }
    // Load the next step's screenshots ahead of time.
    (steps[i + 1] && steps[i + 1].shots || []).forEach((id) => { new Image().src = src(id); });
  }

  function go(i) {
    if (i < 0 || i >= steps.length || i === index) return;
    history.pushState(null, '', `#${steps[i].id}`);
    render(i);
  }

  function fromHash() {
    const found = steps.findIndex((s) => `#${s.id}` === location.hash);
    return found === -1 ? 0 : found;
  }

  prev.addEventListener('click', () => go(index - 1));
  next.addEventListener('click', () => go(index + 1));
  stage.addEventListener('click', (e) => {
    const target = e.target.closest('[data-go]');
    if (target) return go(Number(target.dataset.go));
    const shot = e.target.closest('[data-zoom]');
    if (shot) {
      zoomImg.src = src(shot.dataset.zoom);
      zoomImg.alt = shot.querySelector('img').alt;
      zoom.showModal();
    }
  });

  $('#zoom-close').addEventListener('click', () => zoom.close());
  zoom.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });

  document.addEventListener('keydown', (e) => {
    if (zoom.open || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight') go(index + 1);
    if (e.key === 'ArrowLeft') go(index - 1);
  });

  // Swipe left or right on the step to move between steps.
  let touch = null;
  stage.addEventListener('touchstart', (e) => {
    const t = e.touches[0];
    touch = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  }, { passive: true });
  stage.addEventListener('touchend', (e) => {
    if (!touch) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.x;
    const dy = t.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(index + (dx < 0 ? 1 : -1));
  }, { passive: true });

  window.addEventListener('popstate', () => render(fromHash()));
  render(fromHash(), { focus: false });
})();
