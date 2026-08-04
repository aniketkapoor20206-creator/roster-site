/* ═══════════════════════════════════════════════════════════
   ROSTER — landing page behaviour
   No dependencies. Everything degrades gracefully.
   ═══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── sticky nav ─────────────────────────────────────────── */
  var nav = document.getElementById('nav');
  function onScroll() {
    nav.classList.toggle('stuck', window.scrollY > 12);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ── mobile menu ────────────────────────────────────────── */
  var burger = document.getElementById('burger');
  var menu = document.getElementById('mobilemenu');

  function setMenu(open) {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
  }
  burger.addEventListener('click', function () {
    setMenu(burger.getAttribute('aria-expanded') !== 'true');
  });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') setMenu(false);
  });
  window.addEventListener('resize', function () {
    if (window.innerWidth > 820) setMenu(false);
  });

  /* ── scroll reveal ──────────────────────────────────────────
     Content must never be stranded at opacity:0. Three layers:
       1. anything already in the viewport is shown immediately,
          without waiting on an observer callback;
       2. the observer handles everything below the fold;
       3. a failsafe reveals the lot if the observer never fires
          (hidden/occluded tab, throttled background render, etc).  */
  var revealables = document.querySelectorAll('[data-reveal]');

  function revealAll() {
    revealables.forEach(function (el) { el.classList.add('in'); });
  }

  if (reduced || !('IntersectionObserver' in window)) {
    revealAll();
  } else {
    var observerFired = false;

    var revealIO = new IntersectionObserver(function (entries) {
      observerFired = true;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        revealIO.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

    revealables.forEach(function (el) {
      // 1. already on screen → show now, don't wait for a callback
      var box = el.getBoundingClientRect();
      if (box.top < window.innerHeight && box.bottom > 0) {
        el.classList.add('in');
        return;
      }
      // 2. below the fold → let the observer handle it
      revealIO.observe(el);
    });

    // 3. failsafe
    setTimeout(function () {
      if (!observerFired) revealAll();
    }, 2500);
  }

  /* ── animated stat counters ─────────────────────────────────
     The markup already contains the correct final number. The animation
     resets to 0 and counts up only when it is actually going to run, so
     a counter that never animates still reads correctly rather than "0". */
  var counters = document.querySelectorAll('.count');

  function runCount(el) {
    var target = parseInt(el.dataset.to, 10) || 0;
    if (reduced) { el.textContent = String(target); return; }

    var dur = 1400;
    var start = performance.now();

    function frame(now) {
      var p = Math.min((now - start) / dur, 1);
      // easeOutExpo
      var eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if ('IntersectionObserver' in window && !reduced) {
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countIO.unobserve(entry.target);
        runCount(entry.target);
      });
    }, { threshold: 0.5 });

    counters.forEach(function (el) { countIO.observe(el); });
  }
  // No observer, or reduced motion: the markup value already stands.

  /* ── hero terminal typewriter ───────────────────────────── */
  var term = document.querySelector('#term code');

  // Each line: [text, className, delayAfterMs]. `null` text = blank line.
  var SCRIPT = [
    ['<span class="c-dim">$</span> npx github:you/roster init', 55, 420],
    [null, 0, 120],
    ['<span class="c-acc">◇</span>  Select your benches', 20, 260],
    ['   <span class="c-grn">●</span> build    <span class="c-dim">9 agents · 5 skills · 5 cmds</span>', 8, 180],
    ['   <span class="c-grn">●</span> launch   <span class="c-dim">3 agents · 3 skills · 5 cmds</span>', 8, 380],
    [null, 0, 120],
    ['<span class="c-grn">✔</span> 12 agents      <span class="c-dim">→ .claude/agents/</span>', 12, 190],
    ['<span class="c-grn">✔</span> 8 skills       <span class="c-dim">→ .claude/skills/</span>', 12, 190],
    ['<span class="c-grn">✔</span> 10 commands    <span class="c-dim">→ .claude/commands/</span>', 12, 190],
    ['<span class="c-grn">✔</span> CLAUDE.md      <span class="c-dim">→ yours left untouched</span>', 12, 460],
    [null, 0, 120],
    ['<span class="c-dim">Bench is live. Try:</span> use tech-lead to plan auth', 30, 2600]
  ];

  // Strip tags to get the plain characters, then re-wrap progressively.
  // Simpler + safe: type on the plain text, then swap in the marked-up
  // line once it is fully typed.
  function plain(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return d.textContent;
  }

  function typeLoop() {
    if (!term) return;

    var line = 0;
    var char = 0;
    var done = []; // completed lines, as HTML

    function render(partial) {
      var html = done.join('\n');
      if (partial !== null) html += (done.length ? '\n' : '') + partial;
      term.innerHTML = html + '<span class="caret"></span>';
    }

    function step() {
      if (line >= SCRIPT.length) {
        // hold, then restart
        setTimeout(function () {
          line = 0; char = 0; done = [];
          step();
        }, 3200);
        return;
      }

      var entry = SCRIPT[line];
      var html = entry[0];
      var speed = entry[1];
      var pause = entry[2];

      if (html === null) {
        done.push('');
        line++;
        render(null);
        setTimeout(step, pause);
        return;
      }

      var text = plain(html);

      if (char < text.length) {
        char++;
        render(text.slice(0, char));
        setTimeout(step, speed);
      } else {
        done.push(html);      // swap plain text for the coloured version
        line++;
        char = 0;
        render(null);
        setTimeout(step, pause);
      }
    }

    step();
  }

  if (term) {
    if (reduced) {
      // Show the finished output, no animation.
      term.innerHTML = SCRIPT.map(function (l) { return l[0] === null ? '' : l[0]; }).join('\n');
    } else {
      // Only start once the terminal is actually on screen.
      if ('IntersectionObserver' in window) {
        var termIO = new IntersectionObserver(function (entries) {
          if (!entries[0].isIntersecting) return;
          termIO.disconnect();
          typeLoop();
        }, { threshold: 0.25 });
        termIO.observe(term.closest('.term'));
      } else {
        typeLoop();
      }
    }
  }

  /* ── marquee: duplicate track so the loop is seamless ───── */
  document.querySelectorAll('.marquee__track').forEach(function (track) {
    track.innerHTML += track.innerHTML;
  });

  /* ── FAQ: one open at a time ────────────────────────────── */
  var faqs = document.querySelectorAll('.faq .qa');
  faqs.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      faqs.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ── active nav link on scroll ──────────────────────────── */
  var sections = ['inside', 'benches', 'how', 'pricing', 'faq']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    var links = {};
    document.querySelectorAll('.nav__links a').forEach(function (a) {
      links[a.getAttribute('href').slice(1)] = a;
    });

    var navIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var a = links[entry.target.id];
        if (a) a.style.color = entry.isIntersecting ? 'var(--text)' : '';
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(function (s) { navIO.observe(s); });
  }
})();
