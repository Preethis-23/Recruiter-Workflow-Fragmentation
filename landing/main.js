// ══════════════════════════════════════════
//  Recruiter Workflow — landing motion layer
// ══════════════════════════════════════════
(() => {
  "use strict";

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── 1. scroll reveal with stagger ───────────────── */
  document.querySelectorAll("[data-reveal]").forEach((el) => {
    const d = el.getAttribute("data-delay");
    if (d) el.style.setProperty("--d", d);
  });

  const revealIO = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        revealIO.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -8% 0px" }
  );
  document.querySelectorAll("[data-reveal]").forEach((el) => revealIO.observe(el));

  /* ── 2. sticky nav state ─────────────────────────── */
  const nav = document.getElementById("nav");
  const onScrollNav = () => {
    if (window.scrollY > 12) nav.classList.add("scrolled");
    else nav.classList.remove("scrolled");
  };
  onScrollNav();
  window.addEventListener("scroll", onScrollNav, { passive: true });

  /* ── 3. number counters ──────────────────────────── */
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);

  const animateCount = (el) => {
    const target = parseFloat(el.dataset.count || "0");
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const suffix = el.dataset.suffix || "";
    const duration = 1700;
    const start = performance.now();

    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const value = target * easeOut(p);
      el.textContent =
        (decimals ? value.toFixed(decimals) : Math.round(value).toLocaleString("en-US")) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (!reduced) {
    const countIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          animateCount(e.target);
          countIO.unobserve(e.target);
        });
      },
      { threshold: 0.6 }
    );
    document.querySelectorAll("[data-count]").forEach((el) => countIO.observe(el));
  } else {
    document.querySelectorAll("[data-count]").forEach((el) => {
      const decimals = parseInt(el.dataset.decimals || "0", 10);
      const v = parseFloat(el.dataset.count);
      el.textContent = (decimals ? v.toFixed(decimals) : v.toLocaleString("en-US")) + (el.dataset.suffix || "");
    });
  }

  /* ── 4. hero mockup parallax tilt ────────────────── */
  const tilt = document.getElementById("tilt");
  const stage = document.querySelector(".hero-stage");
  const floats = document.querySelectorAll("[data-float]");

  if (tilt && stage && !reduced && window.matchMedia("(hover: hover)").matches) {
    let raf = null;
    let tx = 0, ty = 0;

    stage.addEventListener("mousemove", (e) => {
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      tx = px;
      ty = py;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        tilt.style.transform = `rotateX(${(-ty * 5).toFixed(2)}deg) rotateY(${(tx * 7).toFixed(2)}deg) translateY(-4px)`;
        floats.forEach((f, i) => {
          const depth = 10 + i * 8;
          f.style.transform = `translate3d(${(tx * depth).toFixed(1)}px, ${(ty * depth).toFixed(1)}px, 0)`;
        });
        raf = null;
      });
    });

    stage.addEventListener("mouseleave", () => {
      tilt.style.transform = "rotateX(0deg) rotateY(0deg) translateY(0)";
      floats.forEach((f) => (f.style.transform = "translate3d(0,0,0)"));
    });
  }

  /* ── 5. card cursor spotlight ────────────────────── */
  document.querySelectorAll(".spotlight").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
      card.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
    });
  });

  /* ── 6. magnetic buttons ─────────────────────────── */
  if (!reduced && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".magnet").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.16;
        const y = (e.clientY - r.top - r.height / 2) * 0.28;
        btn.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.transform = "translate(0, 0)";
      });
    });
  }

  /* ── 7. workflow spine progress ──────────────────── */
  const flow = document.getElementById("flow");
  const fill = document.getElementById("spineFill");

  if (flow && fill) {
    const updateSpine = () => {
      const r = flow.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = r.height + vh * 0.35;
      const travelled = vh * 0.78 - r.top;
      const pct = Math.max(0, Math.min(1, travelled / total));
      fill.style.height = `${(pct * 100).toFixed(2)}%`;
    };
    updateSpine();
    window.addEventListener("scroll", updateSpine, { passive: true });
    window.addEventListener("resize", updateSpine);
  }

  /* ── 8. gentle anchor offset for fixed nav ───────── */
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    });
  });
})();
