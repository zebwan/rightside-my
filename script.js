/* =========================
   RIGHTSIDE Landing Page JS
   - Scroll reveal (IO + stagger)
   - Smooth scroll + offset
   - Active nav highlight
   - Hero subtle parallax (lightweight)
   - Filter tabs (optional)
   - Poster lightbox modal
   - Video play overlay
   ========================= */

(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Helpers
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  // =========================
// HERO SLIDESHOW (auto + swipe)
// =========================
const heroSlider = document.querySelector("[data-hero-slider]");
const heroSlides = heroSlider ? Array.from(heroSlider.querySelectorAll("[data-hero-slide]")) : [];
let heroIndex = 0;
let heroTimer = null;

function setHeroBg(slide){
  const bg = slide.getAttribute("data-bg");
  if (bg) slide.style.backgroundImage = `url('${bg}')`;
}
heroSlides.forEach(setHeroBg);

function showHero(i){
  if (!heroSlides.length) return;
  heroSlides.forEach((s) => s.classList.remove("is-active"));
  heroIndex = (i + heroSlides.length) % heroSlides.length;
  heroSlides[heroIndex].classList.add("is-active");
}

function nextHero(){ showHero(heroIndex + 1); }
function prevHero(){ showHero(heroIndex - 1); }

function startHeroAuto(){
  if (!heroSlides.length) return;
  stopHeroAuto();
  heroTimer = setInterval(nextHero, 3000);
}
function stopHeroAuto(){
  if (heroTimer) clearInterval(heroTimer);
  heroTimer = null;
}

if (heroSlides.length){
  showHero(0);
  if (!prefersReduced) startHeroAuto();
}


  // Year
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Mobile nav toggle
  const toggleBtn = $("[data-nav-toggle]");
  const mobileNav = $("[data-mobile-nav]");
  if (toggleBtn && mobileNav) {
    toggleBtn.addEventListener("click", () => {
      const isOpen = mobileNav.classList.toggle("is-open");
      header?.classList.toggle("is-open", isOpen);
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    });

    // Close on link click
    $$(".mobile-link", mobileNav).forEach((a) => {
      a.addEventListener("click", () => {
        mobileNav.classList.remove("is-open");
        header?.classList.remove("is-open");
        toggleBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Smooth scroll with header offset
  const header = $("[data-header]");

  // Transparent header at top, white header after scroll
  function updateHeaderState() {
    if (!header) return;
    const isScrolled = window.scrollY > 16;
    header.classList.toggle("is-scrolled", isScrolled);
  }

  updateHeaderState();
  window.addEventListener("scroll", updateHeaderState, { passive: true });

  const headerOffset = () => (header ? header.getBoundingClientRect().height : 0);

  function smoothScrollToId(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.pageYOffset - headerOffset();
    window.scrollTo({ top, behavior: prefersReduced ? "auto" : "smooth" });
  }

  // Intercept anchor clicks
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const href = a.getAttribute("href");
      if (!href || href.length < 2) return;
      const id = href.slice(1);
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      smoothScrollToId(id);

      // close mobile nav if open
      if (mobileNav?.classList.contains("is-open")) {
        mobileNav.classList.remove("is-open");
        header?.classList.remove("is-open");
        toggleBtn?.setAttribute("aria-expanded", "false");
      }
    });
  });

  // Scroll reveal (IntersectionObserver) + stagger
  const revealEls = $$("[data-reveal]");
  if (!prefersReduced && revealEls.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const el = entry.target;
          // Stagger within same parent grid (simple heuristic)
          const parent = el.parentElement;
          const siblings = parent ? $$("[data-reveal]", parent) : [el];
          const index = siblings.indexOf(el);

          el.style.transitionDelay = `${Math.min(index * 90, 450)}ms`;
          el.classList.add("is-in");
          io.unobserve(el);
        });
      },
      { threshold: 0.18 }
    );

    revealEls.forEach((el) => io.observe(el));
  } else {
    // Reduced motion: show immediately
    revealEls.forEach((el) => el.classList.add("is-in"));
  }

  // Active nav highlight by section in view
  const navLinks = $$(".nav-link");
  const sections = ["menu", "local", "story", "social", "locations"].map((id) => $("#" + id)).filter(Boolean);

  if (navLinks.length && sections.length) {
    const linkById = new Map();
    navLinks.forEach((a) => {
      const href = a.getAttribute("href");
      if (href && href.startsWith("#")) linkById.set(href.slice(1), a);
    });

    const navIO = new IntersectionObserver(
      (entries) => {
        // pick most visible intersecting
        const visible = entries.filter((e) => e.isIntersecting);
        if (!visible.length) return;

        visible.sort((a, b) => (b.intersectionRatio || 0) - (a.intersectionRatio || 0));
        const id = visible[0].target.id;

        navLinks.forEach((a) => a.classList.remove("active"));
        const active = linkById.get(id);
        if (active) active.classList.add("active");
      },
      {
        root: null,
        threshold: [0.18, 0.28, 0.38],
        rootMargin: "-20% 0px -55% 0px"
      }
    );

    sections.forEach((s) => navIO.observe(s));
  }

  // Hero subtle parallax (scroll-based, rAF throttled)
  const heroWrap = $("[data-hero-parallax]");
  if (!prefersReduced && heroWrap) {
    const imgs = $$(".pimg", heroWrap);
    let ticking = false;

    const onScroll = () => {
      if (ticking) return;
      ticking = true;

      window.requestAnimationFrame(() => {
        const rect = heroWrap.getBoundingClientRect();
        const vh = window.innerHeight || 800;

        // progress: -0.5 .. 0.5 roughly
        const progress = ((rect.top + rect.height * 0.5) - vh * 0.5) / vh;

        imgs.forEach((img, i) => {
          const factor = (i + 1) * 6; // 6/12/18 px-ish
          const px = Math.max(-18, Math.min(18, -progress * factor));
          const py = Math.max(-18, Math.min(18, progress * factor));
          img.style.setProperty("--px", `${px}px`);
          img.style.setProperty("--py", `${py}px`);
        });

        ticking = false;
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Filters (optional)
  const filterRoot = $("[data-filter]");
  const grid = $("[data-filter-grid]");
  if (filterRoot && grid) {
    const buttons = $$("[data-filter-btn]", filterRoot);
    const items = $$(".card[data-cat]", grid);

    function setActive(btn) {
      buttons.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
    }

    function applyFilter(cat) {
      items.forEach((card) => {
        const match = cat === "all" || card.dataset.cat === cat;
        card.classList.toggle("is-hidden", !match);
      });
    }

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = btn.getAttribute("data-filter-btn") || "all";
        setActive(btn);

        // tiny fade transition (no layout thrash)
        if (!prefersReduced) {
          grid.style.opacity = "0.6";
          setTimeout(() => {
            applyFilter(cat);
            grid.style.opacity = "1";
          }, 140);
        } else {
          applyFilter(cat);
        }
      });
    });
  }

 // Lightbox for posters
const lightbox = document.querySelector("[data-lightbox-modal]");
const lightboxImg = lightbox ? lightbox.querySelector(".lightbox-img") : null;
const closeTargets = lightbox ? Array.from(lightbox.querySelectorAll("[data-lightbox-close]")) : [];

function openLightbox(src, alt = "Preview") {
  if (!lightbox || !lightboxImg) return;
  lightbox.hidden = false;
  lightboxImg.src = src;
  lightboxImg.alt = alt;
  document.body.style.overflow = "hidden";
  const closeBtn = lightbox.querySelector(".lightbox-close");
  closeBtn?.focus();
}

function closeLightbox() {
  if (!lightbox || !lightboxImg) return;
  lightbox.hidden = true;
  lightboxImg.src = "";
  document.body.style.overflow = "";
}

// Bind poster triggers
document.querySelectorAll("[data-lightbox-src]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const src = btn.getAttribute("data-lightbox-src");
    const img = btn.querySelector("img");
    if (!src) return;
    openLightbox(src, img?.alt || "Preview");
  });

  btn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      btn.click();
    }
  });
});

closeTargets.forEach((el) => el.addEventListener("click", closeLightbox));

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && lightbox && !lightbox.hidden) closeLightbox();
});


  // Video overlay play
  const videoWrap = $("[data-video]");
  if (videoWrap) {
    const video = $("video", videoWrap);
    const overlay = $(".video-overlay", videoWrap);
    if (video && overlay) {
      overlay.addEventListener("click", async () => {
        try {
          overlay.classList.add("is-hidden");
          video.muted = false; // allow sound after interaction
          await video.play();
        } catch {
          overlay.classList.remove("is-hidden");
        }
      });

      video.addEventListener("pause", () => {
        // show overlay if user pauses
        overlay.classList.remove("is-hidden");
      });
      video.addEventListener("ended", () => {
        overlay.classList.remove("is-hidden");
      });
    }
  }
})();
/* ================================
   RIGHTSIDE MENU — INFINITE AUTO SLIDERS (RAILS) v2
   Fixes:
   - Smooth mouse drag (no snap fighting while dragging)
   - Auto resumes reliably after drag/scroll/inertia
   - Top rail moves right→left, bottom rail left→right
================================ */

(function () {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // If your Mac has "Reduce motion" enabled, auto will be OFF.
  // If you still want auto no matter what, change this to: const autoEnabled = true;
  const autoEnabled = !prefersReduced;

  const rails = Array.from(document.querySelectorAll(".rs-rail"));
  if (!rails.length) return;

  const instances = new Map();
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  function getGapPx(trackEl) {
    const cs = getComputedStyle(trackEl);
    const gap = parseFloat(cs.columnGap || cs.gap || "0");
    return Number.isFinite(gap) ? gap : 0;
  }

  function measureStep(trackEl) {
    const firstCard = trackEl.querySelector(".rs-card");
    if (!firstCard) return 0;
    const gap = getGapPx(trackEl);
    return firstCard.getBoundingClientRect().width + gap;
  }

  function clearInstance(rootEl) {
    const inst = instances.get(rootEl);
    if (!inst) return;

    rootEl.removeEventListener("pointerdown", inst.onDown);
    window.removeEventListener("pointermove", inst.onMove);
    window.removeEventListener("pointerup", inst.onUp);
    window.removeEventListener("pointercancel", inst.onUp);
    rootEl.removeEventListener("scroll", inst.onScroll);

    if (inst.autoRaf) cancelAnimationFrame(inst.autoRaf);
    if (inst.inertiaRaf) cancelAnimationFrame(inst.inertiaRaf);
    if (inst.resumeTimer) clearTimeout(inst.resumeTimer);

    instances.delete(rootEl);
  }

  function setup(rootEl, idx) {
    clearInstance(rootEl);

    const viewport = rootEl; // .rs-rail
    const track = rootEl.querySelector(".rs-track");
    if (!track) return;

    // Requirement:
    //  - top rail: right→left => scrollLeft increases => +1
    //  - bottom rail: left→right => scrollLeft decreases => -1
    const direction = idx === 0 ? +1 : -1;

    const speedMultiplier = parseFloat(rootEl.getAttribute("data-speed") || "0.55") || 0.55;
    const baseSpeed = 120 * clamp(speedMultiplier, 0.2, 1.2); // px/sec

    // Clean previous clones
    track.querySelectorAll("[data-rs-clone='1']").forEach((n) => n.remove());

    const originals = Array.from(track.children).filter((n) => n.classList && n.classList.contains("rs-card"));
    const originalCount = originals.length;
    if (originalCount < 2) return;

    let step = measureStep(track);
    if (!step) return;

    const vw = viewport.getBoundingClientRect().width;
    const cloneCount = Math.max(2, Math.ceil(vw / step) + 2);

    // Clone tail at start + head at end
    const headClones = originals.slice(0, cloneCount).map((n) => {
      const c = n.cloneNode(true);
      c.setAttribute("data-rs-clone", "1");
      return c;
    });
    const tailClones = originals.slice(-cloneCount).map((n) => {
      const c = n.cloneNode(true);
      c.setAttribute("data-rs-clone", "1");
      return c;
    });

    tailClones.forEach((c) => track.insertBefore(c, track.firstChild));
    headClones.forEach((c) => track.appendChild(c));

    // Start in real region
    viewport.scrollLeft = step * cloneCount;

    const realStart = () => step * cloneCount;
    const realEnd = () => step * (cloneCount + originalCount);

    const normalizeLoop = () => {
      step = measureStep(track) || step;

      const start = realStart();
      const end = realEnd();

      if (viewport.scrollLeft < start - step * 0.75) {
        viewport.scrollLeft += step * originalCount;
      } else if (viewport.scrollLeft > end + step * 0.75) {
        viewport.scrollLeft -= step * originalCount;
      }
    };

    // Interaction state
    let isDown = false;
    let isInertia = false;

    let startX = 0;
    let startScroll = 0;

    // Inertia
    let lastX = 0;
    let lastT = 0;
    let velocity = 0; // scrollLeft velocity (px/sec)

    // Auto loop
    let autoRunning = false;
    let autoRaf = null;
    let inertiaRaf = null;
    let lastAutoTs = 0;
    let resumeTimer = null;

    const stopAuto = () => {
      autoRunning = false;
      if (autoRaf) cancelAnimationFrame(autoRaf);
      autoRaf = null;
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = null;
    };

    const startAuto = () => {
      if (!autoEnabled) return;
      stopAuto();
      autoRunning = true;
      lastAutoTs = performance.now();

      const tick = (ts) => {
        if (!autoRunning) return;
        const dt = Math.min(0.05, (ts - lastAutoTs) / 1000);
        lastAutoTs = ts;

        viewport.scrollLeft += direction * baseSpeed * dt;
        normalizeLoop();

        autoRaf = requestAnimationFrame(tick);
      };

      autoRaf = requestAnimationFrame(tick);
    };

    // Resume after user stops interacting
    const scheduleResume = (delay = 650) => {
      if (!autoEnabled) return;
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => startAuto(), delay);
    };

    const stopInertia = () => {
      isInertia = false;
      if (inertiaRaf) cancelAnimationFrame(inertiaRaf);
      inertiaRaf = null;
    };

    const startInertia = () => {
      if (Math.abs(velocity) < 120) {
        scheduleResume(500);
        return;
      }

      stopAuto();
      stopInertia();
      isInertia = true;

      let lastTs = performance.now();

      const glide = (ts) => {
        if (!isInertia) return;
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;

        viewport.scrollLeft += velocity * dt;
        normalizeLoop();

        const friction = Math.pow(0.86, dt * 60);
        velocity *= friction;

        if (Math.abs(velocity) < 40) {
          stopInertia();
          scheduleResume(450);
          return;
        }

        inertiaRaf = requestAnimationFrame(glide);
      };

      inertiaRaf = requestAnimationFrame(glide);
    };

    // Pointer handlers
    const onDown = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      isDown = true;

      stopAuto();
      stopInertia();

      viewport.classList.add("is-dragging");
      startX = e.clientX;
      startScroll = viewport.scrollLeft;

      lastX = e.clientX;
      lastT = performance.now();
      velocity = 0;

      try { viewport.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    };

    const onMove = (e) => {
      if (!isDown) return;

      const x = e.clientX;
      const now = performance.now();
      const dx = x - startX;

      viewport.scrollLeft = startScroll - dx;
      normalizeLoop();

      const dt = Math.max(0.001, (now - lastT) / 1000);
      const ddx = x - lastX;
      velocity = (-ddx / dt); // pointer → scroll velocity

      lastX = x;
      lastT = now;

      e.preventDefault();
    };

    const onUp = () => {
      if (!isDown) return;
      isDown = false;
      viewport.classList.remove("is-dragging");

      startInertia();
    };

    const onScroll = () => {
      normalizeLoop();

      // If caused by auto, ignore
      if (autoRunning) return;

      stopAuto();
      if (!isDown && !isInertia) scheduleResume(700);
    };

    viewport.addEventListener("pointerdown", onDown, { passive: false });
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    viewport.addEventListener("scroll", onScroll, { passive: true });

    startAuto();

    instances.set(rootEl, { onDown, onMove, onUp, onScroll, autoRaf, inertiaRaf, resumeTimer });
  }

  rails.forEach((rail, i) => setup(rail, i));

  let rt = null;
  window.addEventListener("resize", () => {
    if (rt) clearTimeout(rt);
    rt = setTimeout(() => {
      rails.forEach((rail, i) => setup(rail, i));
    }, 220);
  });
})();
// Reveal (used for story floating images)
(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealEls = document.querySelectorAll("[data-reveal]");
  if (!revealEls.length) return;

  // Reduced motion: show immediately
  if (prefersReduced) {
    revealEls.forEach((el) => el.classList.add("is-revealed"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.25 }
  );

  revealEls.forEach((el) => io.observe(el));
})();
/* ==========================
   VeganBurg-style Stacked Text
========================== */
document.addEventListener("DOMContentLoaded", () => {
  const root = document.querySelector("[data-vb-stack]");
  if (!root) return;

  const stage = root.querySelector("[data-vb-stage]");
  const items = Array.from(root.querySelectorAll("[data-vb-item]"));
  if (!stage || items.length < 2) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return;

  items.forEach((el, i) => (el.style.zIndex = String(100 - i)));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  const runwayPx = () => {
    const per = Math.max(window.innerHeight * 0.9, 650);
    return per * (items.length - 1);
  };

  let runway = runwayPx();
  root.style.setProperty("--vb-runway", `${Math.round(runway)}px`);

  let ticking = false;

  const render = () => {
    ticking = false;

    const rect = root.getBoundingClientRect();
    const start = window.scrollY + rect.top;
    const end = start + runway;

    const p = clamp((window.scrollY - start) / Math.max(1, (end - start)), 0, 1);
    const t = p * (items.length - 1);

    items.forEach((el, i) => {
      const d = i - t;

      if (d > 1) {
        el.style.opacity = "0";
        el.style.transform = "translate3d(0, 80px, 0) scale(1)";
        return;
      }

      if (d >= 0) {
        const prog = 1 - clamp(d, 0, 1);
        const yIn = (1 - prog) * 80;
        el.style.opacity = String(prog);
        el.style.transform = `translate3d(0, ${yIn}px, 0) scale(1)`;
        return;
      }

      const past = -d;
      const lift = clamp(past, 0, 3) * 18;
      const scale = 1 - clamp(past, 0, 3) * 0.06;
      const fade = 1 - clamp(past, 0, 3) * 0.28;

      el.style.opacity = String(clamp(fade, 0, 1));
      el.style.transform = `translate3d(0, ${-lift}px, 0) scale(${scale})`;
    });
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(render);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    runway = runwayPx();
    root.style.setProperty("--vb-runway", `${Math.round(runway)}px`);
    render();
  });

  render();
});
/* =========================================
   HYPE WALL — Coverflow (INFINITE LOOP + smooth drag)
========================================= */
(function () {
  const mod = (n, m) => ((n % m) + m) % m;

  // shortest circular distance from i to pos (pos can be float)
  function circularDelta(i, pos, n) {
    const p = mod(pos, n);
    let d = i - p;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    return d;
  }

  function initCoverflow(root) {
    const viewport = root.querySelector("[data-cf-viewport]");
    const track = root.querySelector("[data-cf-track]");
    const items = Array.from(root.querySelectorAll("[data-cf-item]"));
    const dotsWrap = root.querySelector("[data-cf-dots]");

    if (!viewport || !track || items.length < 2) return;

    const N = items.length;

    // Build dots
    if (dotsWrap) {
      dotsWrap.innerHTML = "";
      for (let i = 0; i < N; i++) {
        const d = document.createElement("button");
        d.type = "button";
        d.className = "cf-dot";
        d.setAttribute("aria-label", `Go to slide ${i + 1}`);
        d.addEventListener("click", () => goToIndex(i, true));
        dotsWrap.appendChild(d);
      }
    }
    const dots = dotsWrap ? Array.from(dotsWrap.querySelectorAll(".cf-dot")) : [];

    // Prevent native drag
    items.forEach((btn) => {
      btn.setAttribute("draggable", "false");
      btn.addEventListener("dragstart", (e) => e.preventDefault());
    });

    let spacing = 260;
    let pos = 0;       // unbounded float (enables infinite)
    let target = 0;    // unbounded float
    let raf = 0;

    let isDown = false;
    let startX = 0;
    let startPos = 0;
    let moved = false;

    let autoTimer = null;
    const AUTO_MS = 3000;

    function setActiveDot(index) {
      if (!dots.length) return;
      dots.forEach((d, idx) => d.classList.toggle("is-active", idx === index));
    }

    function measure() {
      const rect = items[0].getBoundingClientRect();
      const w = rect.width || 240;
      spacing = Math.max(200, Math.min(360, w * 0.78));
      render();
    }

function render() {
  const active = mod(Math.round(pos), N);
  setActiveDot(active);

  for (let i = 0; i < N; i++) {
    const el = items[i];
    const delta = circularDelta(i, pos, N);
    const ad = Math.abs(delta);

    // ✅ Hide anything beyond 2 steps away (prevents “seeing behind” movement)
    if (ad > 2.05) {
      el.style.opacity = "0";
      el.style.pointerEvents = "none";
      el.style.zIndex = "0";
      el.style.transform = `translate3d(${delta * spacing}px,0,0) scale(0.6) rotateY(${delta * -18}deg)`;
      continue;
    }

    el.style.pointerEvents = "auto";

    // ✅ Stronger size hierarchy: far small → near medium → center big
    let scale, opacity, rotate;

    if (ad < 0.5) {
      // center
      scale = 1.18;
      opacity = 1;
      rotate = 0;
    } else if (ad < 1.5) {
      // left/right neighbor
      scale = 0.94;
      opacity = 0.55;
      rotate = delta * -16;
    } else {
      // second neighbor (edge)
      scale = 0.82;
      opacity = 0.22;
      rotate = delta * -22;
    }

    const x = delta * spacing;

    el.style.transform = `translate3d(${x}px, 0, 0) scale(${scale}) rotateY(${rotate}deg)`;
    el.style.opacity = opacity.toFixed(3);
    el.style.zIndex = String(1000 - Math.round(ad * 100));
  }
}


    function animateToTarget() {
      cancelAnimationFrame(raf);
      const step = () => {
        pos += (target - pos) * 0.14;
        if (Math.abs(target - pos) < 0.001) {
          pos = target;
          render();
          return;
        }
        render();
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }

    // Go to a wrapped index but choose the nearest equivalent around current pos
    function goToIndex(index, smooth = true) {
      const currentWrapped = mod(pos, N);
      const base = pos - currentWrapped; // unbounded base around current cycle
      // pick the closest of {base+index, base+index±N}
      const candidates = [base + index, base + index + N, base + index - N];
      let best = candidates[0];
      let bestDist = Math.abs(candidates[0] - pos);
      for (const c of candidates) {
        const dist = Math.abs(c - pos);
        if (dist < bestDist) {
          best = c;
          bestDist = dist;
        }
      }
      target = best;
      if (smooth) animateToTarget();
      else {
        pos = target;
        render();
      }
    }

    function next() { target = target + 1; animateToTarget(); }
    function prev() { target = target - 1; animateToTarget(); }

    function stopAuto() {
      if (autoTimer) clearInterval(autoTimer);
      autoTimer = null;
    }
    function startAuto() {
      stopAuto();
      autoTimer = setInterval(() => next(), AUTO_MS);
    }

    // Pointer drag: live follow (no “stuck until release”)
    viewport.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      isDown = true;
      moved = false;
      startX = e.clientX;
      startPos = pos;
      viewport.classList.add("is-dragging");
      stopAuto();
      e.preventDefault();
      viewport.setPointerCapture(e.pointerId);
    });

    viewport.addEventListener("pointermove", (e) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 2) moved = true;

      // pos is unbounded -> infinite
      pos = startPos - dx / spacing;
      target = pos;

      render();
      e.preventDefault();
    });

    viewport.addEventListener("pointerup", () => {
      if (!isDown) return;
      isDown = false;
      viewport.classList.remove("is-dragging");

      // snap to nearest integer (still unbounded)
      target = Math.round(pos);
      animateToTarget();
      setTimeout(startAuto, 700);
    });

    viewport.addEventListener("pointercancel", () => {
      if (!isDown) return;
      isDown = false;
      viewport.classList.remove("is-dragging");
      target = Math.round(pos);
      animateToTarget();
      setTimeout(startAuto, 700);
    });

    // Click card to center (ignore click if it was a drag)
    items.forEach((btn, i) => {
      btn.addEventListener("click", (e) => {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        goToIndex(i, true);
      });
    });

    // Layout styles (overlap)
    track.style.position = "relative";
    viewport.style.position = "relative";
    viewport.style.overflow = "hidden";
    viewport.style.touchAction = "pan-y";

    items.forEach((el) => {
      el.style.position = "absolute";
      el.style.left = "50%";
      el.style.top = "50%";
      el.style.translate = "-50% -50%";
      el.style.transformStyle = "preserve-3d";
      el.style.willChange = "transform, opacity";
      el.style.border = "0";
      el.style.background = "transparent";
      el.style.padding = "0";
    });

    function sizeCards() {
      const h = Math.max(320, Math.min(540, viewport.getBoundingClientRect().height * 0.78 || 440));
      items.forEach((el) => {
        el.style.height = `${h}px`;
        el.style.width = `${Math.round(h * 0.72)}px`;
      });
      measure();
    }

    if (!viewport.style.minHeight) viewport.style.minHeight = "520px";
    window.addEventListener("resize", sizeCards);

    // start
    sizeCards();
    pos = 0;
    target = 0;
    render();
    startAuto();

    // pause on hover
    root.addEventListener("mouseenter", stopAuto);
    root.addEventListener("mouseleave", startAuto);
  }

  window.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-coverflow]").forEach(initCoverflow);
  });
})();
