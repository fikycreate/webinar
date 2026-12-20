
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const ambient = document.querySelector(".ambient");
  const hero = document.querySelector(".hero");
  const bar = document.querySelector(".scroll-progress span");
  const scene = document.querySelector(".orbit-scene");

  
  let scrollY = window.scrollY;
  let scrollTick = false;
  let lastBarRatio = -1;
  function onScrollFx() {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => {
      scrollY = window.scrollY;
      const max = root.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(scrollY / max, 1) : 0;
      if (bar && Math.abs(ratio - lastBarRatio) > 0.001) {
        bar.style.transform = `scaleX(${ratio})`;
        lastBarRatio = ratio;
      }
      if (ambient && !reduce && finePointer) {
        ambient.style.setProperty("--sy", scrollY.toFixed(0));
      }
      scrollTick = false;
    });
  }
  window.addEventListener("scroll", onScrollFx, { passive: true });
  window.addEventListener("resize", onScrollFx, { passive: true });
  onScrollFx();

  
  const confettiColors = ["#22d3ee", "#8b5cf6", "#ff6b8b", "#fbbf24", "#34d399", "#ffffff"];
  function burst(x, y, count = 28) {
    if (reduce) return;
    for (let i = 0; i < count; i++) {
      const piece = document.createElement("i");
      piece.className = "confetti";
      piece.style.left = x + "px";
      piece.style.top = y + "px";
      piece.style.background = confettiColors[i % confettiColors.length];
      document.body.appendChild(piece);
      const angle = Math.random() * Math.PI * 2;
      const power = 70 + Math.random() * 190;
      const dx = Math.cos(angle) * power;
      const dy = Math.sin(angle) * power - 90;
      const anim = piece.animate(
        [
          { transform: "translate(-50%, -50%) rotate(0deg) scale(1)", opacity: 1 },
          { transform: `translate(${dx}px, ${dy + 280}px) rotate(${Math.random() * 720 - 360}deg) scale(.6)`, opacity: 0 },
        ],
        { duration: 900 + Math.random() * 800, easing: "cubic-bezier(.2,.7,.3,1)" }
      );
      anim.onfinish = () => piece.remove();
    }
  }

  
  const orbit = document.querySelector(".orbit");
  if (orbit && scene) {
    orbit.addEventListener("click", (e) => {
      scene.classList.remove("pop");
      void scene.offsetWidth;
      scene.classList.add("pop");
      burst(e.clientX, e.clientY, 24);
    });
  }

 
  const telegramBox = document.getElementById("telegram-box");
  if (telegramBox) {
    new MutationObserver(() => {
      if (!telegramBox.hidden) {
        const r = telegramBox.getBoundingClientRect();
        burst(r.left + r.width / 2, Math.min(Math.max(r.top + 30, 80), window.innerHeight - 80), 46);
      }
    }).observe(telegramBox, { attributes: true, attributeFilter: ["hidden"] });
  }

  
  if (!reduce) {
    document.addEventListener("pointerdown", (e) => {
      const btn = e.target.closest?.(".btn, .tab-btn");
      if (!btn || btn.disabled) return;
      const r = btn.getBoundingClientRect();
      const d = Math.max(r.width, r.height) * 2;
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
      btn.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove());
    });
  }

  if (reduce) return;

  
  if (hero && finePointer) {
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let heroVisible = true;

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; }).observe(hero);
    }

    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 2;
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { target.x = 0; target.y = 0; });

    let lastSy = -1;
    (function loop() {
      if (heroVisible && !document.hidden) {
        cur.x += (target.x - cur.x) * 0.08;
        cur.y += (target.y - cur.y) * 0.08;
        const moved = Math.abs(target.x - cur.x) > 0.001 || Math.abs(target.y - cur.y) > 0.001 || lastSy !== scrollY;
        if (moved) {
          hero.style.setProperty("--hx", cur.x.toFixed(3));
          hero.style.setProperty("--hy", cur.y.toFixed(3));
          hero.style.setProperty("--sy", scrollY.toFixed(0));
          lastSy = scrollY;
        }
      }
      requestAnimationFrame(loop);
    })();
  }

  
  if (finePointer) {
    const tiltSel = ".card:not(.tab-panel):not(.form-card), .highlight-card, .speaker-card";
    let active = null;
    const clear = (el) => {
      el.classList.remove("is-tilting");
      ["--rx", "--ry", "--mx", "--my"].forEach((p) => el.style.removeProperty(p));
    };
    document.addEventListener("pointermove", (e) => {
      const el = e.target.closest?.(tiltSel) || null;
      if (active && active !== el) clear(active);
      active = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.classList.add("is-tilting");
      el.style.setProperty("--rx", ((0.5 - py) * 9).toFixed(2) + "deg");
      el.style.setProperty("--ry", ((px - 0.5) * 11).toFixed(2) + "deg");
      el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", () => { if (active) { clear(active); active = null; } });

    
    const magSel = ".cta-group .btn, .btn-sm, .btn-full";
    document.addEventListener("pointermove", (e) => {
      const b = e.target.closest?.(magSel);
      if (!b) return;
      const r = b.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * 0.18;
      const dy = (e.clientY - (r.top + r.height / 2)) * 0.28;
      b.style.translate = `${dx.toFixed(1)}px ${dy.toFixed(1)}px`;
    }, { passive: true });
    document.addEventListener("pointerout", (e) => {
      const b = e.target.closest?.(magSel);
      if (b) b.style.translate = "";
    });
  }

  
  if (ambient) {
    const canvas = document.createElement("canvas");
    canvas.className = "stars";
    canvas.setAttribute("aria-hidden", "true");
    ambient.prepend(canvas);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const colors = ["34,211,238", "139,92,246", "255,107,139", "255,255,255"];
    const isMobile = window.innerWidth < 700;
    const count = isMobile ? 28 : 90;
    const pts = Array.from({ length: count }, () => ({
      x: Math.random(), y: Math.random(), z: 0.15 + Math.random() * 0.85,
      c: colors[(Math.random() * colors.length) | 0], ph: Math.random() * 6.28,
    }));

    let w = 0, h = 0, dpr = 1, mx = 0, my = 0, tmx = 0, tmy = 0, visible = true, touching = false;
    function size() {
      const maxDpr = isMobile ? 1 : 1.5;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      w = canvas.width = Math.floor(window.innerWidth * dpr);
      h = canvas.height = Math.floor(window.innerHeight * dpr);
    }
    size();
    let rt;
    window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(size, 150); }, { passive: true });
    window.addEventListener("pointermove", (e) => {
      if (!finePointer) return;
      tmx = e.clientX / window.innerWidth - 0.5;
      tmy = e.clientY / window.innerHeight - 0.5;
    }, { passive: true });
    window.addEventListener("touchstart", () => { touching = true; }, { passive: true });
    window.addEventListener("touchend", () => { touching = false; }, { passive: true });
    window.addEventListener("touchcancel", () => { touching = false; }, { passive: true });
    document.addEventListener("visibilitychange", () => { visible = !document.hidden; });

    const wrap = (v) => ((v % 1) + 1) % 1;
    (function draw(t) {
      requestAnimationFrame(draw);
      if (!visible || (isMobile && touching)) return;
      mx += (tmx - mx) * 0.05;
      my += (tmy - my) * 0.05;
      ctx.clearRect(0, 0, w, h);
      const time = t * 0.00002;
      for (const p of pts) {
        const px = wrap(p.x + mx * 0.06 * p.z) * w;
        const py = wrap(p.y - scrollY * 0.00022 * p.z - time * p.z * 12 + my * 0.04 * p.z) * h;
        const r = (0.6 + p.z * 1.9) * dpr;
        const a = (0.25 + p.z * 0.55) * (0.7 + 0.3 * Math.sin(t * 0.002 + p.ph));
        ctx.beginPath();
        ctx.fillStyle = `rgba(${p.c},${a.toFixed(3)})`;
        ctx.arc(px, py, r, 0, 6.2832);
        ctx.fill();
        if (!isMobile && p.z > 0.8) {
          ctx.beginPath();
          ctx.fillStyle = `rgba(${p.c},${(a * 0.18).toFixed(3)})`;
          ctx.arc(px, py, r * 3.4, 0, 6.2832);
          ctx.fill();
        }
      }
    })(0);
  }
})();
