/* ═══════════════════════════════════════════════════════════
   Cinematic scroll: Lenis smooth scrolling + GSAP ScrollTrigger scenes.
   Every chapter does something different:
     hero ─ pinned, the name splits with chromatic aberration
     ticker ─ runs with the scroll
     lab ─ cards fly in from depth
     tear ─ the old page rips in two, the new machine shows through
     profile ─ the lede fills with neon like karaoke
     industrial ─ a stacked deck fans out into the grid
     photos ─ open like a shutter
     markets ─ the pipeline slides in step by step
     stack ─ exploded tags assemble
     work ─ pinned, scrolls sideways
     experience ─ a beam draws down the timeline, dots ignite
     contact ─ opens through a portal
   Pure enhancement: if the libraries fail to load, or the reader asks
   for reduced motion, the page stays as main.js leaves it.
   ═══════════════════════════════════════════════════════════ */
(() => {
  'use strict';
  const { gsap, ScrollTrigger, Lenis } = window;
  if (!gsap || !ScrollTrigger) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  gsap.registerPlugin(ScrollTrigger);
  const root = document.documentElement;
  root.classList.add('cine');
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ── smooth scroll ─────────────────────────────────────── */
  let lenis = null;
  if (Lenis) {
    lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.9, anchors: { offset: 0 } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
  }

  /* ── global: scroll progress drives the aurora hue + the HUD ── */
  const hud = $('#hud');
  const chapters = $$('main > section, main > .ticker').filter((s) => s.id || s.classList.contains('hero'));
  let hq = false;
  const paint = () => {
    hq = false;
    const max = root.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    root.style.setProperty('--scroll', p.toFixed(4));
    if (!hud) return;
    let ch = '00';
    for (const s of chapters) {
      if (s.getBoundingClientRect().top <= innerHeight * 0.5) {
        const n = $('.numeral', s);
        ch = n ? n.textContent.trim() : (s.id === 'tear' ? 'Ø' : s.id === 'lab' ? 'LAB' : '00');
      }
    }
    const hue = Math.round((90 + p * 360) % 360);
    hud.innerHTML = `SCROLL ${String(Math.round(p * 100)).padStart(3, '0')}%<br><b>CH ${ch}</b> · <i>HUE ${String(hue).padStart(3, '0')}°</i>`;
  };
  addEventListener('scroll', () => { if (!hq) { hq = true; requestAnimationFrame(paint); } }, { passive: true });
  paint();

  const mm = gsap.matchMedia();
  const DESK = '(min-width: 900px) and (min-height: 600px)';

  /* ── 1. hero: pinned; the name tears apart in RGB ───────── */
  if ($('.hero')) {
    mm.add(DESK, () => {
      gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=120%', scrub: 0.6, pin: true, anticipatePin: 1 }
      })
        .to('.hero__name', { '--rgb': 18 }, 0)
        .to('.hero__sigil', { rotate: 220, scale: 2.2, opacity: 0.08 }, 0)
        .to('.hero__name span:first-child', { xPercent: -24, skewX: -12, scale: 1.3, opacity: 0 }, 0.05)
        .to('.hero__name .outline', { xPercent: 26, skewX: 12, scale: 1.3, opacity: 0 }, 0.05)
        .to(['.hero .eyebrow', '.hero__role', '.hero__lede', '.hero__acts', '.hero__stats'], { y: -90, opacity: 0, stagger: 0.03 }, 0)
        .to('.hero__portrait', { scale: 1.45, rotate: 4, yPercent: -10, opacity: 0, filter: 'blur(8px) hue-rotate(120deg)' }, 0.05)
        .to('.hero__scroll', { opacity: 0, duration: 0.15 }, 0);
    });
    mm.add('(max-width: 899px)', () => {
      gsap.to('.hero__name', { '--rgb': 10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    });
  }

  /* ── 2. ticker ─────────────────────────────────────────── */
  if ($('.ticker__row')) {
    gsap.to('.ticker__row', { xPercent: -30, ease: 'none',
      scrollTrigger: { trigger: '.ticker', start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  /* ── 3. chapter titles: grow out of the dark, then glitch ── */
  $$('.sec__head, .lab__head').forEach((head) => {
    const h2 = $('h2', head);
    const num = $('.numeral', head);
    const tl = gsap.timeline({ defaults: { ease: 'none' },
      scrollTrigger: { trigger: head, start: 'top 95%', end: 'top 35%', scrub: 0.8 } });
    if (h2) tl.fromTo(h2, { yPercent: 55, scale: 0.86, opacity: 0, letterSpacing: '0.12em', clipPath: 'inset(0 0 100% 0)' },
      { yPercent: 0, scale: 1, opacity: 1, letterSpacing: '-0.02em', clipPath: 'inset(0 0 -20% 0)' }, 0);
    if (num) tl.fromTo(num, { scale: 3.2, opacity: 0, rotate: -12 }, { scale: 1, opacity: 1, rotate: 0 }, 0);
    if (h2) ScrollTrigger.create({ trigger: head, start: 'top 45%', once: true, onEnter: () => {
      gsap.timeline()
        .to(h2, { x: 8, skewX: 18, filter: 'hue-rotate(90deg)', duration: 0.05 })
        .to(h2, { x: -6, skewX: -10, filter: 'hue-rotate(240deg)', duration: 0.05 })
        .to(h2, { x: 3, skewX: 4, duration: 0.04 })
        .to(h2, { x: 0, skewX: 0, filter: 'hue-rotate(0deg)', duration: 0.08 });
    } });
  });

  /* ── 4. the Lab: cards fly in from depth ────────────────── */
  $$('.lab__grid').forEach((grid) => {
    gsap.fromTo($$('.drop', grid), { yPercent: 40, rotateX: -28, opacity: 0, transformPerspective: 900 },
      { yPercent: 0, rotateX: 0, opacity: 1, stagger: 0.12, ease: 'none',
        scrollTrigger: { trigger: grid, start: 'top 95%', end: 'top 45%', scrub: 0.8 } });
  });

  /* ── 5. THE TEAR ───────────────────────────────────────── */
  const tear = $('#tear');
  if (tear) {
    const halves = $$('.tear__half', tear);
    // a jagged line across the page, a little downhill, like real paper
    const pts = [];
    const y0 = rand(40, 46), y1 = rand(54, 60);
    for (let x = -2; x <= 102; x += rand(1.6, 3.4)) {
      const base = y0 + (y1 - y0) * (x / 100);
      pts.push([Math.min(102, x), base + rand(-2.6, 2.6) + (Math.random() < 0.12 ? rand(-5, 5) : 0)]);
    }
    pts.push([102, y1]);
    const line = pts.map(([x, y]) => `${x}% ${y}%`).join(',');
    const back = pts.slice().reverse().map(([x, y]) => `${x}% ${y}%`).join(',');
    halves[0].style.setProperty('--clip', `polygon(-2% -2%, 102% -2%, ${back})`);
    halves[1].style.setProperty('--clip', `polygon(${line}, 102% 102%, -2% 102%)`);
    const d = 'M' + pts.map(([x, y]) => `${x} ${y}`).join(' L');
    $$('.tear__edge', tear).forEach((svg) => {
      svg.setAttribute('viewBox', '0 0 100 100');
      const p = $('path', svg);
      p.setAttribute('d', d);
      p.setAttribute('vector-effect', 'non-scaling-stroke');
      p.setAttribute('pathLength', '1');
      p.style.strokeDasharray = '1';
      p.style.strokeDashoffset = '1';
    });

    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: tear, start: 'top top', end: '+=190%', scrub: 0.7, pin: true, anticipatePin: 1 }
    })
      // strain: the crack runs across the page
      .to($$('.tear__edge path', tear), { strokeDashoffset: 0, duration: 0.16 }, 0)
      .to(halves[0], { rotate: -0.8, y: -6, duration: 0.16, transformOrigin: '0% 0%' }, 0)
      .to(halves[1], { rotate: 0.8, y: 6, duration: 0.16, transformOrigin: '100% 100%' }, 0)
      // rip
      .to(halves[0], { yPercent: -82, xPercent: -8, rotate: -11, duration: 0.5, ease: 'power2.in' }, 0.17)
      .to(halves[1], { yPercent: 82, xPercent: 7, rotate: 9, duration: 0.5, ease: 'power2.in' }, 0.17)
      // the machine underneath powers up
      .fromTo('.tear__back', { scale: 1.25, filter: 'brightness(.25) saturate(.4)' }, { scale: 1, filter: 'brightness(1) saturate(1)', duration: 0.55 }, 0.12)
      .fromTo('.tear__ring', { scale: 0.2, rotate: -90, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.5 }, 0.3)
      .fromTo('.tear__back h2', { letterSpacing: '0.4em', opacity: 0, filter: 'blur(14px)' }, { letterSpacing: '-0.03em', opacity: 1, filter: 'blur(0px)', duration: 0.35 }, 0.42)
      .fromTo('.tear__back p', { y: 30, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.06, duration: 0.2 }, 0.55)
      .to({}, { duration: 0.15 });
  }

  /* ── 6. profile lede: neon karaoke fill ─────────────────── */
  const lede = $('.codex__text p.drop');
  if (lede) {
    const wrap = () => {
      if ($('span.fill', lede)) return;
      lede.innerHTML = `<span class="fill">${lede.innerHTML}</span>`;
    };
    wrap();
    gsap.fromTo(lede, { '--fill': '0%' }, { '--fill': '100%', ease: 'none',
      scrollTrigger: { trigger: lede, start: 'top 85%', end: 'bottom 40%', scrub: 0.5 } });
    $$('.lang button').forEach((b) => b.addEventListener('click', () => requestAnimationFrame(wrap)));
  }

  /* ── 7. industrial: a stacked deck fans out ─────────────── */
  const deck = $('#industrial .cards');
  if (deck) {
    const cards = $$('.card', deck);
    const off = (el, axis) => {
      const d = deck.getBoundingClientRect(), r = el.getBoundingClientRect();
      return axis === 'x' ? (d.left + d.width / 2) - (r.left + r.width / 2) : (d.top + 180) - (r.top + r.height / 2);
    };
    cards.forEach((c) => c.classList.add('in'));
    gsap.fromTo(cards,
      { x: (i, el) => off(el, 'x'), y: (i, el) => off(el, 'y'), rotate: (i) => (i - cards.length / 2) * 7, scale: 0.78, opacity: 0.2 },
      { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, ease: 'power1.out', stagger: 0.04, immediateRender: false,
        scrollTrigger: { trigger: deck, start: 'top 88%', end: 'top 25%', scrub: 0.9, invalidateOnRefresh: true } });
  }

  /* ── 8. photo bands open like a shutter ─────────────────── */
  $$('.band .frame').forEach((frame) => {
    gsap.timeline({ defaults: { ease: 'none' },
      scrollTrigger: { trigger: frame, start: 'top 95%', end: 'center 50%', scrub: 0.7 } })
      .fromTo(frame, { clipPath: 'inset(42% 34% 42% 34%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }, 0)
      .fromTo($('img', frame), { scale: 1.6, filter: 'hue-rotate(160deg) saturate(2)' }, { scale: 1, filter: 'hue-rotate(0deg) saturate(1.3)' }, 0);
  });
  $$('.sec .frame--tall, #profile .frame').forEach((frame) => {
    const img = $('img', frame);
    if (img) gsap.fromTo(img, { yPercent: -10, scale: 1.22 }, { yPercent: 10, scale: 1.22, ease: 'none',
      scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ── 9. markets: the pipeline slides in step by step ────── */
  const flow = $('.flow');
  if (flow) {
    flow.classList.add('in');
    gsap.fromTo($$('li', flow), { x: -120, opacity: 0, filter: 'blur(10px)' },
      { x: 0, opacity: 1, filter: 'blur(0px)', stagger: 0.25, ease: 'none',
        scrollTrigger: { trigger: flow, start: 'top 85%', end: 'bottom 55%', scrub: 0.7 } });
  }

  /* ── 10. stack: exploded tags assemble ─────────────────── */
  const ars = $('.arsenal');
  if (ars) {
    $$('.arsenal__col', ars).forEach((c) => c.classList.add('in'));
    gsap.fromTo($$('li', ars),
      { x: () => rand(-320, 320), y: () => rand(-220, 220), rotate: () => rand(-120, 120), scale: () => rand(0.4, 1.6), opacity: 0 },
      { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, ease: 'none', stagger: { each: 0.01, from: 'random' },
        scrollTrigger: { trigger: ars, start: 'top 92%', end: 'top 30%', scrub: 1 } });
  }

  /* ── 11. Selected Work: pinned, the page scrolls sideways ── */
  const work = $('#work');
  const track = work && $('.works', work);
  if (work && track) {
    mm.add(DESK, () => {
      work.classList.add('cine-h');
      track.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
      const dist = () => Math.max(0, track.scrollWidth - work.clientWidth + 40);
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: work, start: 'top top', end: () => '+=' + dist(), scrub: 0.8, pin: true, anticipatePin: 1, invalidateOnRefresh: true }
      });
      $$('.work', track).forEach((card) => {
        gsap.fromTo(card, { rotateY: -24, opacity: 0.3, filter: 'hue-rotate(120deg)', transformPerspective: 1100 }, {
          rotateY: 0, opacity: 1, filter: 'hue-rotate(0deg)', ease: 'none',
          scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 100%', end: 'left 55%', scrub: true }
        });
      });
      return () => { work.classList.remove('cine-h'); gsap.set(track, { clearProps: 'x' }); };
    });
  }

  /* ── 12. experience: a beam draws down, dots ignite ─────── */
  const chron = $('.chron');
  if (chron) {
    const beam = document.createElement('span');
    beam.className = 'chron__beam';
    chron.prepend(beam);
    gsap.fromTo(beam, { scaleY: 0 }, { scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: chron, start: 'top 70%', end: 'bottom 60%', scrub: 0.6 } });
    $$('li', chron).forEach((li) => {
      const dot = $('.chron__dot', li);
      if (dot) ScrollTrigger.create({ trigger: li, start: 'top 62%', onToggle: (st) => dot.classList.toggle('lit', st.isActive || st.progress > 0), end: 'bottom -9999' });
    });
  }

  /* ── 13. contact: opens through a portal ────────────────── */
  const contact = $('#contact');
  if (contact) {
    gsap.fromTo(contact, { '--portal': '6%' }, { '--portal': '150%', ease: 'power1.in',
      scrollTrigger: { trigger: contact, start: 'top 100%', end: 'top 15%', scrub: 0.6 } });
    const seal = $('.seal');
    if (seal) gsap.fromTo(seal, { rotate: -120, scale: 0.4 }, { rotate: 120, scale: 1.2, ease: 'none',
      scrollTrigger: { trigger: contact, start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }

  /* language switch and late fonts change heights: re-measure */
  $$('.lang button').forEach((b) => b.addEventListener('click', () => requestAnimationFrame(() => ScrollTrigger.refresh())));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
