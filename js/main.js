(() => {
  'use strict';

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => Array.from(el.querySelectorAll(sel));
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const G = window.gsap;
  const ST = window.ScrollTrigger;
  const Split = window.SplitText;
  const motion = !!(G && ST) && !reduce;
  const lateStart = performance.now() > 3200; // CSS fallbacks have already revealed the hero
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  root.classList.add('fx');
  if (motion) {
    G.registerPlugin(ST);
    if (Split) G.registerPlugin(Split);
    root.classList.add('fx-timeline');
  }

  /* ---------- Smooth scroll ---------- */

  let lenis = null;
  if (motion && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ST.update);
    G.ticker.add((t) => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  }

  const header = $('.site-header');
  const headerOffset = () => (header ? header.offsetHeight : 0) + 12;

  const scrollToEl = (el, center = false) => {
    if (lenis) {
      const offset = center ? -(window.innerHeight - el.offsetHeight) / 2 : -headerOffset();
      lenis.scrollTo(el, { offset, duration: 1.4 });
    } else {
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: center ? 'center' : 'start' });
    }
  };

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const hash = a.getAttribute('href');
    if (hash.length < 2) return;
    const target = document.getElementById(hash.slice(1));
    if (!target) return;
    e.preventDefault();
    if (hash === '#top') {
      if (lenis) lenis.scrollTo(0, { duration: 1.4 });
      else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    } else {
      scrollToEl(target);
    }
    if (hash === '#main') {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }
  });

  /* ---------- Header, progress, nav ---------- */

  const hero = $('.hero');
  const progress = document.createElement('div');
  progress.className = 'progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);

  let lastY = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    if (header && hero) {
      header.classList.toggle('on-dark', y < hero.offsetHeight - header.offsetHeight - 10);
      const down = y > lastY + 2;
      const up = y < lastY - 2;
      if (down && y > 600 && !document.body.classList.contains('nav-open')) header.classList.add('is-hidden');
      if (up || y < 600) header.classList.remove('is-hidden');
    }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
    lastY = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('load', onScroll);
  if (lenis) lenis.on('scroll', onScroll);
  onScroll();

  const toggle = $('.nav-toggle');
  const setNav = (open) => {
    if (!toggle) return;
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('nav-open', open);
  };
  if (toggle) {
    toggle.addEventListener('click', () => setNav(toggle.getAttribute('aria-expanded') !== 'true'));
    $$('#nav-list a').forEach((a) => a.addEventListener('click', () => setNav(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        setNav(false);
        toggle.focus();
      }
    });
    document.addEventListener('click', (e) => {
      if (document.body.classList.contains('nav-open') && !e.target.closest('.nav')) setNav(false);
    });
  }

  const navLinks = $$('#nav-list a');
  if ('IntersectionObserver' in window) {
    const navIO = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === `#${entry.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['closings', 'areas', 'process', 'faq', 'estimator', 'contact'].forEach((id) => {
      const s = document.getElementById(id);
      if (s) navIO.observe(s);
    });
  }

  /* ---------- Hero: stars, waves, intro ---------- */

  const stars = $('.hero-stars');
  if (stars) {
    for (let i = 0; i < 60; i++) {
      const s = document.createElement('span');
      s.className = 'star';
      const size = Math.random() < 0.15 ? 3 : Math.random() < 0.5 ? 2 : 1.4;
      s.style.cssText = `left:${(Math.random() * 100).toFixed(2)}%;top:${(Math.pow(Math.random(), 1.4) * 100).toFixed(2)}%;width:${size}px;height:${size}px;animation-delay:${(-Math.random() * 3).toFixed(2)}s;animation-duration:${(2 + Math.random() * 3).toFixed(2)}s`;
      stars.appendChild(s);
    }
  }

  const canvas = $('#hero-waves');
  if (canvas && window.RLWaves && hero) {
    const sunX = () => (parseFloat(getComputedStyle(hero).getPropertyValue('--sun-x')) || 57) / 100;
    const waves = new window.RLWaves(canvas, { sunX: sunX() });
    window.addEventListener('resize', () => { waves.sunX = sunX(); });
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        entries.forEach((e) => (e.isIntersecting ? waves.start() : waves.stop()));
      }).observe(hero);
    } else {
      waves.draw();
    }
  }

  // Split the hero headline into characters (skipping the squiggle svg)
  const heroChars = [];
  const splitChars = (el) => {
    Array.from(el.childNodes).forEach((node) => {
      if (node.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const ch of node.textContent) {
          if (ch === ' ') { frag.appendChild(document.createTextNode(' ')); continue; }
          const span = document.createElement('span');
          span.className = 'char';
          span.textContent = ch;
          heroChars.push(span);
          frag.appendChild(span);
        }
        node.replaceWith(frag);
      } else if (node.nodeType === 1 && node.tagName.toLowerCase() !== 'svg') {
        splitChars(node);
      }
    });
  };

  // Tonight's sunset over Lake Michigan (NOAA sunrise equation, Muskegon lakeshore)
  const sunsetAt = (y, m, d, lat, lon) => {
    const rad = Math.PI / 180;
    const jd = Date.UTC(y, m, d, 12) / 86400000 + 2440587.5;
    const n = Math.round(jd - 2451545.0 + 0.0008);
    const js = n - lon / 360;
    const M = (357.5291 + 0.98560028 * js) % 360;
    const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
    const L = (M + C + 180 + 102.9372) % 360;
    const jt = 2451545.0 + js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
    const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.4397 * rad));
    const cosW = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    return new Date((jt + Math.acos(cosW) / rad / 360 - 2440587.5) * 86400000);
  };
  const sunsetEl = $('#hero-sunset');
  if (sunsetEl) {
    try {
      const tz = 'America/Detroit';
      const now = new Date();
      const parts = (date) => {
        const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(date);
        const get = (t) => +p.find((x) => x.type === t).value;
        return [get('year'), get('month') - 1, get('day')];
      };
      let [y, m, d] = parts(now);
      let set = sunsetAt(y, m, d, 43.23, -86.34);
      let label = "Tonight's sunset over Lake Michigan";
      if (now > set) {
        [y, m, d] = parts(new Date(now.getTime() + 86400000));
        set = sunsetAt(y, m, d, 43.23, -86.34);
        label = "Tomorrow's sunset over Lake Michigan";
      }
      const time = set.toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' });
      if (!/Invalid/.test(time)) {
        $('span', sunsetEl).innerHTML = `${label} in Muskegon: <strong>${time}</strong>`;
        sunsetEl.hidden = false;
      }
    } catch (e) { /* leave hidden */ }
  }

  const heroEls = $$('[data-hero]');

  const heroIntro = () => {
    if (!motion || lateStart) {
      heroEls.forEach((el) => { el.style.opacity = '1'; });
      return;
    }
    $$('.hero-title .line-inner').forEach(splitChars);
    G.set(heroEls, { opacity: 1 });
    const tl = G.timeline({ defaults: { ease: 'expo.out' } });
    tl.from('.hero-sun', { yPercent: 45, scale: 0.8, duration: 2.6, ease: 'power3.out' }, 0)
      .from('.hero-glow', { opacity: 0, duration: 2.2, ease: 'power2.out' }, 0)
      .from('.hero-kicker', { y: 24, opacity: 0, duration: 1 }, 0.1)
      .from(heroChars, { yPercent: 120, rotate: 8, duration: 1.3, stagger: 0.03 }, 0.15)
      .fromTo('.hero-squiggle', { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power2.inOut' }, 0.95)
      .from('.hero-period', { scale: 0, duration: 0.8, ease: 'back.out(3)' }, 1.0)
      .from('.hero-lede', { y: 34, opacity: 0, duration: 1.2 }, 0.55)
      .from('.hero-actions > *', { y: 34, opacity: 0, duration: 1.1, stagger: 0.1 }, 0.7)
      .from('.hero-sunset', { y: 24, opacity: 0, duration: 1 }, 0.95)
      .fromTo('.hero-portrait', { clipPath: 'inset(100% 0% 0% 0% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 28px)', duration: 1.5, ease: 'expo.inOut', clearProps: 'clipPath' }, 0.25)
      .from('.hero-portrait img', { scale: 1.45, duration: 2, ease: 'expo.out' }, 0.5)
      .from('.scroll-cue', { opacity: 0, y: -12, duration: 0.9 }, 1.5);
  };

  const loader = $('.loader');
  const loaderShowing = loader && getComputedStyle(loader).display !== 'none';
  if (loaderShowing && motion && !lateStart) {
    if (lenis) lenis.stop();
    try { sessionStorage.setItem('rl-intro', '1'); } catch (e) { /* private mode */ }
    const tl = G.timeline({
      onComplete: () => {
        loader.remove();
        if (lenis) lenis.start();
      },
    });
    tl.from('.loader-sun', { scale: 0, duration: 1, ease: 'back.out(1.7)' })
      .from('.loader-word', { yPercent: 115, duration: 0.9, stagger: 0.09, ease: 'expo.out' }, 0.15)
      .from('.loader-sub', { opacity: 0, y: 12, duration: 0.6 }, 0.45)
      .to('.loader-sun', { scale: 14, opacity: 0, duration: 1.1, ease: 'power3.in' }, 1.2)
      .to('.loader-inner > p', { y: -40, opacity: 0, duration: 0.5, stagger: 0.05, ease: 'power2.in' }, 1.2)
      .to(loader, { yPercent: -100, duration: 1, ease: 'expo.inOut' }, 1.45)
      .add(heroIntro, 1.7);
  } else {
    if (loader) loader.remove();
    heroIntro();
  }

  if (motion && hero) {
    const scrub = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
    G.to('.hero-sun', { yPercent: 35, ease: 'none', scrollTrigger: scrub });
    G.to('.hero-glow', { opacity: 0.4, ease: 'none', scrollTrigger: scrub });
    G.to('.hero-copy', { y: -110, ease: 'none', scrollTrigger: scrub });
    G.to('.hero-visual', { y: -170, ease: 'none', scrollTrigger: scrub });
    G.to('.hero-stars', { y: 90, ease: 'none', scrollTrigger: scrub });

    if (finePointer) {
      const tilt = $('.hero-tilt');
      const rx = G.quickTo(tilt, 'rotationX', { duration: 0.9, ease: 'power3' });
      const ry = G.quickTo(tilt, 'rotationY', { duration: 0.9, ease: 'power3' });
      const sx = G.quickTo('.hero-sun', 'x', { duration: 1.8, ease: 'power3' });
      hero.addEventListener('pointermove', (e) => {
        const r = hero.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        ry(px * 16);
        rx(-py * 12);
        sx(px * -40);
      });
      hero.addEventListener('pointerleave', () => { rx(0); ry(0); sx(0); });
    }
  }

  /* ---------- Marquees react to scroll speed ---------- */

  const marquees = $('.marquees');
  if (marquees && !reduce && 'IntersectionObserver' in window) {
    const anims = $$('.marquee-track', marquees)
      .map((t) => (t.getAnimations ? t.getAnimations()[0] : null))
      .filter(Boolean);
    anims.forEach((a) => { a.currentTime = 60000 * 400; }); // room to run backwards
    let visible = false;
    let prevY = window.scrollY;
    let prevT = performance.now();
    let rate = 1;
    let dir = 1;
    let skew = 0;
    const loop = (now) => {
      if (!visible) return;
      const y = window.scrollY;
      const v = ((y - prevY) / Math.max(now - prevT, 1)) * 1000;
      prevY = y;
      prevT = now;
      if (Math.abs(v) > 20) dir = v > 0 ? 1 : -1;
      const target = dir * (1 + Math.min(Math.abs(v) / 500, 6));
      rate += (target - rate) * 0.08;
      skew += (clamp(-v / 160, -12, 12) - skew) * 0.12;
      anims.forEach((a) => { a.playbackRate = rate; });
      marquees.style.setProperty('--skew', `${skew.toFixed(2)}deg`);
      requestAnimationFrame(loop);
    };
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) {
        prevY = window.scrollY;
        prevT = performance.now();
        requestAnimationFrame(loop);
      }
    }).observe(marquees);
  }

  /* ---------- Section reveals ---------- */

  if (motion) {
    const groups = new Map();
    $$('[data-reveal]').forEach((el) => {
      const parent = el.parentElement;
      const i = groups.get(parent) || 0;
      groups.set(parent, i + 1);
      G.from(el, {
        y: 50,
        opacity: 0,
        duration: 1.2,
        delay: i * 0.08,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
    });

    if (Split) {
      const splitHeadings = () => {
        $$('[data-split]').forEach((h) => {
          Split.create(h, {
            type: 'lines',
            mask: 'lines',
            linesClass: 'split-line',
            autoSplit: true,
            onSplit: (self) => G.from(self.lines, {
              yPercent: 110,
              duration: 1.2,
              stagger: 0.1,
              ease: 'expo.out',
              scrollTrigger: { trigger: h, start: 'top 88%', once: true },
            }),
          });
        });
      };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(splitHeadings);
      else splitHeadings();
    }

    // Stats count up
    $$('.count').forEach((el) => {
      const end = +el.dataset.count;
      const state = { v: 0 };
      el.textContent = '0';
      G.to(state, {
        v: end,
        duration: 2.2,
        ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        onUpdate: () => { el.textContent = String(Math.round(state.v)); },
      });
    });

    // Testimonial: words light up as you read down
    if (Split) {
      const quoteText = $('.quote-text');
      if (quoteText) {
        const qs = Split.create(quoteText, { type: 'words' });
        G.fromTo(qs.words, { opacity: 0.13 }, {
          opacity: 1,
          stagger: 0.1,
          ease: 'none',
          scrollTrigger: { trigger: quoteText, start: 'top 78%', end: 'bottom 50%', scrub: 0.5 },
        });
      }
    }
    G.from('.quote-mark', { scale: 0.2, rotate: -40, opacity: 0, duration: 1.4, ease: 'back.out(2)', scrollTrigger: { trigger: '.quote', start: 'top 70%', once: true } });
    G.from('.spin-badge', { scale: 0, rotate: -200, duration: 1.6, ease: 'back.out(1.3)', scrollTrigger: { trigger: '.quote', start: 'top 65%', once: true } });

    // Closing cards slide in from the lake
    $$('.closing').forEach((c) => {
      G.from(c, {
        x: -70,
        opacity: 0,
        duration: 1.2,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: c, start: 'top 90%', once: true },
      });
    });

    // Footer wordmark fills with sunset as it rises into view
    const mark = $('.footer-mark span');
    if (mark) {
      ST.create({
        trigger: '.footer-mark',
        start: 'top bottom',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => mark.style.setProperty('--fill', `${(self.progress * 100).toFixed(1)}%`),
      });
      G.from('.footer-mark span', { yPercent: 60, ease: 'none', scrollTrigger: { trigger: '.footer-mark', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    }
  }

  /* ---------- Map: pins, routes, hover cards ---------- */

  let focusHome = null;

  const svg = $('#closings-map svg');
  const pinLayer = $('#map-pins');
  const arcLayer = $('#map-arcs');
  const mapWrap = $('#closings-map');
  const mapCard = $('#map-card');
  const closings = $$('.closing');

  /* ---------- Listing photo lightbox ---------- */

  const lb = $('#lightbox');
  if (lb && typeof lb.showModal === 'function' && closings.length) {
    const lbImg = $('.lightbox-img', lb);
    const lbFig = $('.lightbox-figure', lb);
    const lbText = $('.lightbox-text', lb);
    const lbCount = $('.lightbox-count', lb);
    let idx = 0;
    let closing = false;

    const thumbOf = (i) => $('.closing-media img', closings[i]);
    const bigSrc = (img) => (img.currentSrc || img.src).replace(/\/\d+x\d+\/true\//, '/1600x1200/true/');
    const sizeFor = (img) => {
      const ar = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : 4 / 3;
      const maxW = Math.min(1200, window.innerWidth * 0.9);
      const maxH = window.innerHeight * (window.innerWidth < 760 ? 0.62 : 0.76);
      const w = Math.min(maxW, maxH * ar);
      return [w, w / ar];
    };
    const fillLb = (i) => {
      const item = closings[i];
      const img = thumbOf(i);
      const [w, h] = sizeFor(img);
      lbImg.style.width = `${w}px`;
      lbImg.style.height = `${h}px`;
      lbFig.style.width = `${w}px`;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      const big = bigSrc(img);
      const pre = new Image();
      pre.onload = () => { if (idx === i) lbImg.src = big; };
      pre.src = big;
      const street = ($('.closing-address', item).firstChild.textContent || '').trim();
      const town = ($('.closing-address span', item).textContent || '').trim();
      lbText.textContent = `${$('.closing-price', item).textContent}, ${street}, ${town}`;
      lbCount.textContent = `${i + 1} of ${closings.length}`;
    };
    const openLb = (i) => {
      idx = i;
      fillLb(i);
      lb.showModal();
      if (lenis) lenis.stop();
      if (motion) {
        const from = thumbOf(i).getBoundingClientRect();
        const to = lbImg.getBoundingClientRect();
        G.fromTo(lbImg,
          { x: from.left - to.left, y: from.top - to.top, scaleX: from.width / to.width, scaleY: from.height / to.height, transformOrigin: '0 0', borderRadius: 11 },
          { x: 0, y: 0, scaleX: 1, scaleY: 1, borderRadius: 18, duration: 0.8, ease: 'expo.out' });
        G.fromTo('.lightbox-caption, .lightbox-btn', { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.04, delay: 0.25 });
      }
    };
    const closeLb = () => {
      if (closing) return;
      if (!motion) { lb.close(); return; }
      closing = true;
      const to = thumbOf(idx).getBoundingClientRect();
      const from = lbImg.getBoundingClientRect();
      G.to('.lightbox-caption, .lightbox-btn', { opacity: 0, duration: 0.2 });
      G.to(lbImg, {
        x: to.left - from.left,
        y: to.top - from.top,
        scaleX: to.width / from.width,
        scaleY: to.height / from.height,
        transformOrigin: '0 0',
        duration: 0.55,
        ease: 'expo.inOut',
        onComplete: () => {
          lb.close();
          G.set(lbImg, { clearProps: 'transform,borderRadius' });
          closing = false;
        },
      });
    };
    const step = (dir) => {
      idx = (idx + dir + closings.length) % closings.length;
      fillLb(idx);
      if (motion) G.fromTo(lbImg, { x: dir * 80, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, ease: 'expo.out' });
    };

    closings.forEach((item, i) => {
      const img = $('.closing-media img', item);
      if (!img) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'closing-zoom';
      btn.dataset.cursor = 'View';
      btn.setAttribute('aria-label', `View a larger photo: ${img.alt}`);
      img.replaceWith(btn);
      btn.appendChild(img);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        openLb(i);
      });
    });

    $('.lightbox-close', lb).addEventListener('click', closeLb);
    $('.lightbox-prev', lb).addEventListener('click', () => step(-1));
    $('.lightbox-next', lb).addEventListener('click', () => step(1));
    lb.addEventListener('cancel', (e) => { e.preventDefault(); closeLb(); });
    lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
    lb.addEventListener('close', () => { if (lenis) lenis.start(); });
    window.addEventListener('resize', () => {
      if (!lb.open) return;
      const [w, h] = sizeFor(thumbOf(idx));
      lbImg.style.width = `${w}px`;
      lbImg.style.height = `${h}px`;
      lbFig.style.width = `${w}px`;
    });
  }

  if (svg && pinLayer && closings.length) {
    const NS = 'http://www.w3.org/2000/svg';
    const lonMin = +svg.dataset.lonMin;
    const latMax = +svg.dataset.latMax;
    const k = +svg.dataset.k;
    const s = +svg.dataset.s;
    const ox = +svg.dataset.officeX;
    const oy = +svg.dataset.officeY;
    const project = (lat, lon) => [(lon - lonMin) * k * s, (latMax - lat) * s];
    const make = (name, attrs = {}) => {
      const node = document.createElementNS(NS, name);
      Object.entries(attrs).forEach(([key, val]) => node.setAttribute(key, val));
      return node;
    };

    const pins = new Map();
    const arcs = new Map();
    let locked = null;

    const showCard = (id) => {
      if (!mapCard || !mapWrap) return;
      if (!id) { mapCard.classList.remove('is-visible'); return; }
      const item = document.getElementById(id);
      const pin = pins.get(id);
      if (!item || !pin) return;
      const img = $('img', item);
      const cardImg = $('img', mapCard);
      const src = img.currentSrc || img.src;
      if (cardImg.getAttribute('src') !== src) cardImg.src = src;
      const street = ($('.closing-address', item).firstChild.textContent || '').trim();
      const town = ($('.closing-address span', item).textContent || '').trim();
      const specs = $$('.closing-specs li', item).map((li) => li.textContent).join(', ');
      const status = item.dataset.status === 'pending' ? 'Pending' : 'Sold';
      $('.map-card-price', mapCard).textContent = `${$('.closing-price', item).textContent} ${status.toLowerCase()}`;
      $('.map-card-addr', mapCard).textContent = `${street}, ${town}`;
      $('.map-card-meta', mapCard).textContent = specs;

      const wr = mapWrap.getBoundingClientRect();
      const pr = $('.pin-dot', pin).getBoundingClientRect();
      const half = (mapCard.offsetWidth || 240) / 2;
      const left = clamp(pr.left + pr.width / 2 - wr.left, half + 8, wr.width - half - 8);
      let top = pr.top - wr.top;
      const below = top < 270;
      if (below) top = pr.bottom - wr.top;
      mapCard.classList.toggle('is-below', below);
      mapCard.style.left = `${left}px`;
      mapCard.style.top = `${top}px`;
      mapCard.classList.add('is-visible');
    };

    const setActive = (id) => {
      closings.forEach((c) => c.classList.toggle('is-active', c.id === id));
      pins.forEach((pin, pid) => pin.classList.toggle('is-active', pid === id));
      arcs.forEach((arc, aid) => arc.classList.toggle('is-active', aid === id));
      if (arcLayer) arcLayer.classList.toggle('has-active', !!id);
      if (id && pins.has(id)) pinLayer.appendChild(pins.get(id));
      showCard(id);
    };

    closings.forEach((item, i) => {
      const [x, y] = project(+item.dataset.lat, +item.dataset.lon);
      const status = item.dataset.status;

      const link = make('a', {
        href: `#${item.id}`,
        class: `pin pin-${status}`,
        'aria-label': item.dataset.label || item.id,
      });
      const pos = make('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` });
      const body = make('g', { class: 'pin-body' });
      body.appendChild(make('circle', { class: 'pin-halo', r: 17 }));
      if (status === 'pending') body.appendChild(make('circle', { class: 'pin-ring', r: 9 }));
      body.appendChild(make('circle', { class: 'pin-dot', r: 8 }));
      pos.appendChild(body);
      link.appendChild(pos);
      pinLayer.appendChild(link);
      pins.set(item.id, link);

      if (arcLayer && Number.isFinite(ox)) {
        const dx = x - ox;
        const dy = y - oy;
        const dist = Math.hypot(dx, dy) || 1;
        const nx = -dy / dist;
        const ny = dx / dist;
        const sign = ny > 0 ? -1 : 1;
        const cx = (ox + x) / 2 + nx * dist * 0.3 * sign;
        const cy = (oy + y) / 2 + ny * dist * 0.3 * sign;
        const arc = make('path', { class: 'map-arc', d: `M${ox} ${oy} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}` });
        arcLayer.appendChild(arc);
        arcs.set(item.id, arc);
      }

      link.addEventListener('mouseenter', () => setActive(item.id));
      link.addEventListener('mouseleave', () => setActive(locked));
      link.addEventListener('focus', () => setActive(item.id));
      link.addEventListener('blur', () => setActive(locked));
      link.addEventListener('click', (e) => {
        e.preventDefault();
        locked = item.id;
        setActive(item.id);
        scrollToEl(item, true);
      });
      item.addEventListener('mouseenter', () => setActive(item.id));
      item.addEventListener('mouseleave', () => setActive(locked));
    });

    window.addEventListener('resize', () => { if (mapCard && mapCard.classList.contains('is-visible')) setActive(locked); });
    focusHome = (id) => { locked = id; setActive(id); };

    const arcList = Array.from(arcs.values());
    if (motion) {
      const prep = (paths) => paths.forEach((p) => {
        const len = p.getTotalLength();
        p.style.strokeDasharray = `${len}`;
        p.style.strokeDashoffset = `${len}`;
      });
      const shore = $('.map-shore', svg);
      const roads = $$('.map-roads path', svg);
      const rivers = $$('.map-rivers path', svg);
      prep([shore, ...roads, ...rivers, ...arcList].filter(Boolean));

      const tl = G.timeline({ scrollTrigger: { trigger: mapWrap, start: 'top 75%', once: true } });
      tl.from('.map-land', { opacity: 0, x: 80, duration: 1.6, ease: 'expo.out' }, 0)
        .to(shore, { strokeDashoffset: 0, duration: 2.4, ease: 'power2.inOut' }, 0)
        .from('.map-contours', { opacity: 0, x: 60, duration: 1.8, ease: 'expo.out' }, 0.2)
        .to(rivers, { strokeDashoffset: 0, duration: 1.6, stagger: 0.12, ease: 'power2.out' }, 0.5)
        .to(roads, { strokeDashoffset: 0, duration: 1.4, stagger: 0.12, ease: 'power2.out' }, 0.7)
        .from('.map-lakes path, .map-grid, .map-lake-label, .map-grid-label, .map-place, .map-office', { opacity: 0, duration: 0.8, stagger: 0.025 }, 1)
        .from(Array.from(pins.values()), { y: -46, opacity: 0, duration: 1, stagger: 0.12, ease: 'bounce.out' }, 1.35)
        .to(arcList, {
          strokeDashoffset: 0,
          duration: 1.1,
          stagger: 0.12,
          ease: 'power2.inOut',
          onComplete: () => arcList.forEach((a) => {
            a.style.strokeDasharray = '';
            a.style.strokeDashoffset = '';
            a.classList.add('is-flowing');
          }),
        }, 1.8)
        .from('.map-legend', { y: 24, opacity: 0, duration: 0.8, ease: 'expo.out' }, 2.2);
    } else {
      arcList.forEach((a) => a.classList.add('is-flowing'));
    }
  }

  // 3D tilt and glare on closing cards
  if (finePointer && !reduce) {
    closings.forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        c.style.setProperty('--ry', `${((px - 0.5) * 7).toFixed(2)}deg`);
        c.style.setProperty('--rx', `${((0.5 - py) * 7).toFixed(2)}deg`);
        c.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
        c.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      });
      c.addEventListener('pointerleave', () => {
        c.style.setProperty('--rx', '0deg');
        c.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- Process tabs + scroll timeline ---------- */

  const tabs = $$('[role="tab"]');
  const tabList = $('.tabs');
  const indicator = $('.tab-indicator');
  const moveIndicator = (tab) => {
    if (!indicator || !tab) return;
    indicator.style.width = `${tab.offsetWidth}px`;
    indicator.style.transform = `translateX(${tab.offsetLeft - 5}px)`;
  };
  if (indicator && tabList) tabList.classList.add('has-indicator');

  const timelineTriggers = [];
  const buildTimeline = (panel) => {
    if (!motion || !panel) return;
    timelineTriggers.splice(0).forEach((t) => t.kill());
    const wrap = $('.timeline-wrap', panel);
    if (!wrap) return;
    const fill = $('.timeline-fill', wrap);
    const steps = $$('.t-step', wrap);
    steps.forEach((st) => st.classList.remove('is-on'));
    timelineTriggers.push(ST.create({
      trigger: wrap,
      start: 'top 68%',
      end: 'bottom 68%',
      scrub: 0.6,
      animation: G.fromTo(fill, { scaleY: 0 }, { scaleY: 1, ease: 'none' }),
    }));
    steps.forEach((st) => {
      timelineTriggers.push(ST.create({
        trigger: st,
        start: 'top 70%',
        onEnter: () => st.classList.add('is-on'),
        onLeaveBack: () => st.classList.remove('is-on'),
      }));
      if (st.getBoundingClientRect().top < window.innerHeight * 0.7) st.classList.add('is-on');
    });
  };

  const selectTab = (tab, focus = true) => {
    let panelShown = null;
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) {
        panel.hidden = !on;
        if (on) panelShown = panel;
      }
    });
    moveIndicator(tab);
    if (focus) tab.focus();
    buildTimeline(panelShown);
    if (motion) ST.refresh();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab, false));
    tab.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) {
        e.preventDefault();
        selectTab(next);
      }
    });
  });
  const firstTab = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
  if (firstTab) {
    moveIndicator(firstTab);
    buildTimeline(document.getElementById(firstTab.getAttribute('aria-controls')));
    window.addEventListener('resize', () => moveIndicator(tabs.find((t) => t.getAttribute('aria-selected') === 'true')));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveIndicator(tabs.find((t) => t.getAttribute('aria-selected') === 'true')));
  }

  /* ---------- Payment estimator ---------- */

  const est = $('#est-form');
  if (est) {
    const price = $('#est-price');
    const down = $('#est-down');
    const rate = $('#est-rate');
    const tax = $('#est-tax');
    const ins = $('#est-ins');
    const C = 2 * Math.PI * 80;
    const num = (input) => {
      const v = parseFloat(input.value);
      return Number.isFinite(v) && v >= 0 ? v : 0;
    };
    const fill = (range) => {
      const pct = ((range.value - range.min) / (range.max - range.min)) * 100;
      range.style.setProperty('--fill', `${pct}%`);
    };
    const tweenText = (el, to, render) => {
      if (!el) return;
      if (!motion) { el.innerHTML = render(to); el._v = to; return; }
      const state = { v: el._v === undefined ? to : el._v };
      el._v = to;
      if (el._tw) el._tw.kill();
      el._tw = G.to(state, { v: to, duration: 0.6, ease: 'power3.out', onUpdate: () => { el.innerHTML = render(state.v); } });
    };
    const fmt = (v) => money.format(v);
    const seg = (id, start, frac) => {
      const el = document.getElementById(id);
      if (!el) return;
      const len = frac > 0 ? Math.max(frac * C - 3, 0.5) : 0;
      el.style.strokeDasharray = `${len.toFixed(2)} ${C.toFixed(2)}`;
      el.style.strokeDashoffset = `${(-start * C).toFixed(2)}`;
    };

    const update = () => {
      const p = num(price);
      const dPct = num(down);
      const years = +(est.querySelector('input[name="term"]:checked')?.value || 30);
      const downAmt = (p * dPct) / 100;
      const loan = Math.max(p - downAmt, 0);
      const r = num(rate) / 100 / 12;
      const n = years * 12;
      const pi = loan === 0 ? 0 : r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));
      const taxes = (p * num(tax)) / 100 / 12;
      const insurance = num(ins) / 12;
      const pmi = dPct < 20 ? (loan * 0.006) / 12 : 0;
      const total = pi + taxes + insurance + pmi;

      $('#est-price-out').textContent = money.format(p);
      $('#est-down-out').textContent = `${dPct}% (${money.format(downAmt)})`;
      tweenText($('#est-total'), total, (v) => `${fmt(v)}<small>per month</small>`);
      tweenText($('#est-pi'), pi, fmt);
      tweenText($('#est-tax-out'), taxes, fmt);
      tweenText($('#est-ins-out'), insurance, fmt);
      tweenText($('#est-pmi'), pmi, fmt);
      tweenText($('#est-loan'), loan, fmt);
      $('#est-pmi-row').hidden = pmi === 0;

      const t = total || 1;
      let start = 0;
      [['donut-pi', pi], ['donut-tax', taxes], ['donut-ins', insurance], ['donut-pmi', pmi]].forEach(([id, v]) => {
        seg(id, start, v / t);
        start += v / t;
      });
      fill(price);
      fill(down);
    };

    est.addEventListener('input', update);
    est.addEventListener('change', update);
    est.addEventListener('submit', (e) => e.preventDefault());

    $$('.donut-seg').forEach((el) => { el.style.strokeDasharray = `0 ${C}`; });
    fill(price);
    fill(down);
    if (motion) {
      ST.create({ trigger: '.donut', start: 'top 85%', once: true, onEnter: update });
    } else {
      update();
    }
  }

  /* ---------- Contact form (opens the visitor's email app) ---------- */

  const cf = $('#contact-form');
  if (cf) {
    const nameInput = $('#cf-name');
    const nameError = $('#cf-name-error');
    const status = $('#cf-status');

    nameInput.addEventListener('input', () => {
      if (nameInput.value.trim()) {
        nameInput.removeAttribute('aria-invalid');
        nameInput.removeAttribute('aria-describedby');
        nameError.hidden = true;
      }
    });

    cf.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(cf);
      const name = String(data.get('name') || '').trim();
      if (!name) {
        nameInput.setAttribute('aria-invalid', 'true');
        nameInput.setAttribute('aria-describedby', 'cf-name-error');
        nameError.hidden = false;
        nameInput.focus();
        return;
      }
      const phone = String(data.get('phone') || '').trim();
      const goal = String(data.get('goal') || '').trim();
      const area = String(data.get('area') || '').trim();
      const message = String(data.get('message') || '').trim();

      const lines = ['Hi Rico,', ''];
      if (message) lines.push(message, '');
      lines.push(`I'm looking to: ${goal}`);
      if (area) lines.push(`Area: ${area}`);
      lines.push('', name);
      if (phone) lines.push(phone);

      const subject = `${goal}: note from ${name}`;
      window.location.href = `mailto:rliceaga@greenridge.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
      status.textContent = 'Your email app should open with your note. If nothing happens, email rliceaga@greenridge.com or call 616-502-0385.';
      status.classList.add('is-done');
    });
  }

  /* ---------- Cursor + magnetic buttons ---------- */

  if (finePointer && !reduce) {
    const cur = document.createElement('div');
    cur.className = 'cursor is-hidden';
    cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<span class="cursor-ring"><span class="cursor-label"></span></span><span class="cursor-dot"></span>';
    document.body.appendChild(cur);
    const ring = cur.firstChild;
    const dot = cur.lastChild;
    let mx = -100;
    let my = -100;
    let rx = mx;
    let ry = my;
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      cur.classList.remove('is-hidden');
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => cur.classList.add('is-hidden'));
    const curLabel = $('.cursor-label', cur);
    document.addEventListener('pointerover', (e) => {
      const labelled = e.target.closest('[data-cursor]');
      cur.classList.toggle('has-label', !!labelled);
      curLabel.textContent = labelled ? labelled.dataset.cursor : '';
      cur.classList.toggle('is-hover', !labelled && !!e.target.closest('a, button, .closing, .area, summary, label, select, input[type="range"]'));
    });
    window.addEventListener('pointerdown', () => cur.classList.add('is-down'));
    window.addEventListener('pointerup', () => cur.classList.remove('is-down'));
    const tick = () => {
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;
      ring.style.transform = `translate3d(${rx.toFixed(1)}px, ${ry.toFixed(1)}px, 0)`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  if (motion && finePointer) {
    $$('.btn-magnet').forEach((b) => {
      const xTo = G.quickTo(b, 'x', { duration: 0.6, ease: 'power3' });
      const yTo = G.quickTo(b, 'y', { duration: 0.6, ease: 'power3' });
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.28);
        yTo((e.clientY - r.top - r.height / 2) * 0.4);
      });
      b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- Areas: expanding panels ---------- */

  const areas = $$('.area');
  if (areas.length) {
    const openArea = (a) => areas.forEach((x) => x.classList.toggle('is-open', x === a));
    areas.forEach((a) => {
      a.addEventListener('mouseenter', () => { if (finePointer) openArea(a); });
      a.addEventListener('focusin', () => openArea(a));
      a.addEventListener('click', () => openArea(a));
    });
    $$('.area-link[data-home]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = link.dataset.home;
        const target = document.getElementById('closings');
        if (target) scrollToEl(target);
        window.setTimeout(() => { if (focusHome) focusHome(id); }, lenis ? 1500 : 700);
      });
    });
    if (motion) {
      $$('.area-art').forEach((art, i) => {
        G.fromTo(art, { yPercent: -4 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.area-panels', start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    }
  }

  /* ---------- FAQ accordion with smooth height ---------- */

  $$('.faq-item').forEach((d) => {
    const summary = $('summary', d);
    const answer = $('.faq-answer', d);
    if (!summary || !answer) return;
    let anim = null;
    summary.addEventListener('click', (e) => {
      if (reduce || !answer.animate) return;
      e.preventDefault();
      if (anim) anim.cancel();
      if (d.open) {
        const h = answer.offsetHeight;
        anim = answer.animate([{ height: `${h}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
        anim.onfinish = () => { d.open = false; anim = null; if (motion) ST.refresh(); };
      } else {
        d.open = true;
        const h = answer.offsetHeight;
        anim = answer.animate([{ height: '0px', opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
        anim.onfinish = () => { anim = null; if (motion) ST.refresh(); };
      }
    });
  });

  /* ---------- Mobile action bar + back to top ---------- */

  const actionBar = $('.action-bar');
  const toTop = $('.to-top');
  const toTopRing = $('.to-top-progress');
  const contactSection = $('#contact');
  let contactInView = false;
  if (contactSection && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      contactInView = entries[0].isIntersecting;
      onFloaters();
    }, { threshold: 0.15 }).observe(contactSection);
  }
  function onFloaters() {
    const y = window.scrollY;
    const past = hero ? y > hero.offsetHeight * 0.7 : y > 500;
    if (actionBar) actionBar.classList.toggle('is-visible', past && !contactInView);
    if (toTop) toTop.classList.toggle('is-visible', y > 900);
    if (toTopRing) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      toTopRing.style.strokeDashoffset = String(1 - (max > 0 ? clamp(y / max, 0, 1) : 0));
    }
  }
  window.addEventListener('scroll', onFloaters, { passive: true });
  onFloaters();
  if (toTop) {
    toTop.addEventListener('click', () => {
      if (lenis) lenis.scrollTo(0, { duration: 1.6 });
      else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---------- Housekeeping ---------- */

  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  if (motion) {
    window.addEventListener('load', () => ST.refresh());
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ST.refresh());
  }
})();
