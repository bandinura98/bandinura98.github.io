/* ═══════════════════════════════════════════════════════════
   Cinematic scroll: Lenis smooth scrolling + GSAP ScrollTrigger scenes.
   Pure enhancement: if the libraries fail to load, or the reader asks
   for reduced motion, the page stays exactly as main.js leaves it.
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

  /* ── smooth scroll ─────────────────────────────────────── */
  let lenis = null;
  if (Lenis) {
    lenis = new Lenis({ lerp: 0.075, wheelMultiplier: 0.9, anchors: { offset: 0 } });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
  }

  const mm = gsap.matchMedia();

  /* ── 1. hero: pinned, the title pushes through the screen ── */
  const hero = $('.hero');
  if (hero) {
    mm.add('(min-width: 900px) and (min-height: 600px)', () => {
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: hero, start: 'top top', end: '+=110%', scrub: 0.6, pin: true, anticipatePin: 1 }
      });
      tl.to('.hero__sigil', { rotate: 140, scale: 1.9, opacity: 0.05 }, 0)
        .to('.hero__name span:first-child', { xPercent: -18, scale: 1.25, opacity: 0 }, 0)
        .to('.hero__name .outline', { xPercent: 22, scale: 1.25, opacity: 0 }, 0)
        .to(['.hero .eyebrow', '.hero__role', '.hero__lede', '.hero__acts', '.hero__stats'], { y: -80, opacity: 0, stagger: 0.03 }, 0)
        .to('.hero__portrait', { scale: 1.35, yPercent: -8, opacity: 0, filter: 'blur(6px)' }, 0.05)
        .to('.hero__scroll', { opacity: 0, duration: 0.15 }, 0);
    });
  }

  /* ── 2. ticker: runs faster/backwards with the scroll ───── */
  const tick = $('.ticker__row');
  if (tick) {
    gsap.to(tick, {
      xPercent: -25, ease: 'none',
      scrollTrigger: { trigger: '.ticker', start: 'top bottom', end: 'bottom top', scrub: true }
    });
  }

  /* ── 3. chapter titles grow out of the dark ─────────────── */
  $$('.sec__head, .lab__head').forEach((head) => {
    const h2 = $('h2', head);
    const num = $('.numeral', head);
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: head, start: 'top 95%', end: 'top 35%', scrub: 0.8 }
    });
    if (h2) tl.fromTo(h2, { yPercent: 55, scale: 0.86, opacity: 0, letterSpacing: '0.12em', clipPath: 'inset(0 0 100% 0)' },
      { yPercent: 0, scale: 1, opacity: 1, letterSpacing: '-0.02em', clipPath: 'inset(0 0 -20% 0)' }, 0);
    if (num) tl.fromTo(num, { scale: 3.2, opacity: 0, rotate: -12 }, { scale: 1, opacity: 1, rotate: 0 }, 0);
  });

  /* ── 4. photo bands open like a shutter ─────────────────── */
  $$('.band .frame').forEach((frame) => {
    const img = $('img', frame);
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: frame, start: 'top 95%', end: 'center 50%', scrub: 0.7 }
    })
      .fromTo(frame, { clipPath: 'inset(38% 30% 38% 30%)' }, { clipPath: 'inset(0% 0% 0% 0%)' }, 0)
      .fromTo(img, { scale: 1.5 }, { scale: 1 }, 0);
  });

  /* ── 5. side portraits drift against the scroll ─────────── */
  $$('.sec .frame--tall, #profile .frame').forEach((frame) => {
    const img = $('img', frame);
    if (!img) return;
    gsap.fromTo(img, { yPercent: -10, scale: 1.2 }, {
      yPercent: 10, scale: 1.2, ease: 'none',
      scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  });

  /* ── 6. the Lab: cards fly in from depth ────────────────── */
  $$('.lab__grid').forEach((grid) => {
    gsap.fromTo($$('.drop', grid), { yPercent: 40, rotateX: -24, opacity: 0, transformPerspective: 900 },
      { yPercent: 0, rotateX: 0, opacity: 1, stagger: 0.12, ease: 'none',
        scrollTrigger: { trigger: grid, start: 'top 95%', end: 'top 45%', scrub: 0.8 } });
  });

  /* ── 7. Selected Work: pinned, the page scrolls sideways ── */
  const work = $('#work');
  const track = work && $('.works', work);
  if (work && track) {
    mm.add('(min-width: 900px) and (min-height: 600px)', () => {
      work.classList.add('cine-h');
      track.querySelectorAll('.reveal').forEach((el) => el.classList.add('in'));
      const dist = () => Math.max(0, track.scrollWidth - work.clientWidth + 40);
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: work, start: 'top top', end: () => '+=' + dist(),
          scrub: 0.8, pin: true, anticipatePin: 1, invalidateOnRefresh: true
        }
      });
      // each card leans in as it crosses the screen
      $$('.work', track).forEach((card) => {
        gsap.fromTo(card, { rotateY: -18, opacity: 0.35, transformPerspective: 1100 }, {
          rotateY: 0, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 100%', end: 'left 55%', scrub: true }
        });
      });
      return () => { work.classList.remove('cine-h'); gsap.set(track, { clearProps: 'x' }); };
    });
  }

  /* ── 8. contact: the seal turns, the title lands ────────── */
  const seal = $('.seal');
  if (seal) {
    gsap.fromTo(seal, { rotate: -90, scale: 0.6 }, {
      rotate: 90, scale: 1.15, ease: 'none',
      scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'bottom bottom', scrub: true }
    });
  }

  /* language switch and late fonts change heights: re-measure */
  $$('.lang button').forEach((b) => b.addEventListener('click', () => requestAnimationFrame(() => ScrollTrigger.refresh())));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
})();
