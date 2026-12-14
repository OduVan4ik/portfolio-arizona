/* ============================================
   Portfolio Arizona — interactions
   ============================================ */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Hero title reveal ---------- */
  window.addEventListener("load", () => {
    const lines = document.querySelectorAll(".hero__title .line__inner");
    lines.forEach((el, i) => {
      el.style.transition = "transform 1.15s cubic-bezier(0.16,1,0.3,1)";
      el.style.transitionDelay = (0.15 + i * 0.12) + "s";
      requestAnimationFrame(() => { el.style.transform = "translateY(0)"; });
    });
  });

  /* ---------- Hero object: zoom 20%→100% + play once, after title reveal ---------- */
  const heroGif = document.querySelector(".hero__gif");
  if (heroGif) {
    const figure = heroGif.closest(".hero__visual");
    const playSrc = heroGif.getAttribute("data-src") || heroGif.getAttribute("src");
    const endSrc = heroGif.getAttribute("data-end");
    const DURATION = parseInt(heroGif.getAttribute("data-duration"), 10) || 3000;
    const START_DELAY = 1550; // заголовок дорисовывается ~1.54с после load

    // Предзагрузка + декод: гарантируем, что WebP и стоп-кадр готовы ДО старта
    // таймера. Иначе на медленной сети (Shift+F5) таймер стопа срабатывает,
    // пока анимация ещё на «глиняных» кадрах — и стоп фиксируется на глине.
    const preload = (src) => new Promise((resolve) => {
      if (!src) return resolve();
      const im = new Image();
      im.decoding = "async";
      const done = () => resolve(im);
      im.onload = () => { (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(done); };
      im.onerror = done;
      im.src = src;
    });

    const reveal = () => {
      if (figure) figure.classList.add("is-zoomed"); // зум на статичной глине
      if (playSrc) heroGif.src = playSrc;            // старт с комка глины
      if (endSrc) setTimeout(() => { heroGif.src = endSrc; }, DURATION); // стоп на открытых глазах
    };

    if (reduceMotion) {
      if (figure) figure.classList.add("is-zoomed");
      if (endSrc) heroGif.src = endSrc;
    } else {
      window.addEventListener("load", () => {
        setTimeout(() => {
          if (figure) figure.classList.add("is-zoomed"); // зум сразу, на лёгкой глине
          // таймер морфа запускаем только когда WebP и стоп-кадр декодированы
          Promise.all([preload(playSrc), preload(endSrc)]).then(() => {
            if (playSrc) heroGif.src = playSrc;
            if (endSrc) setTimeout(() => { heroGif.src = endSrc; }, DURATION);
          });
        }, START_DELAY);
      }, { once: true });
    }
  }

  /* ---------- Scroll reveal ---------- */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-in");
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -8% 0px" }
  );
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------- Custom cursor ---------- */
  const cursor = document.querySelector(".cursor");
  if (cursor && window.matchMedia("(hover:hover)").matches) {
    window.addEventListener("mousemove", (e) => {
      cursor.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%,-50%)`;
    });

    const labels = { view: "смотреть", mail: "написать" };
    document.querySelectorAll("a, [data-cursor]").forEach((el) => {
      el.addEventListener("mouseenter", () => {
        cursor.classList.add("is-hover");
        const l = el.getAttribute("data-cursor");
        if (l) cursor.setAttribute("data-label", labels[l] || l);
        else cursor.removeAttribute("data-label");
      });
      el.addEventListener("mouseleave", () => {
        cursor.classList.remove("is-hover");
        cursor.removeAttribute("data-label");
      });
    });
  }

  /* ---------- Hero canvas: flowing desert gradient ---------- */
  const canvas = document.getElementById("heroCanvas");
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext("2d");
    let w, h, dpr;
    let mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", (e) => {
      mouse.tx = e.clientX / window.innerWidth;
      mouse.ty = e.clientY / window.innerHeight;
    });

    // soft blobs
    const blobs = [
      { r: 0.55, c: [200, 137, 90], s: 0.6, ox: 0.35, oy: 0.45 },
      { r: 0.42, c: [127, 157, 143], s: 0.9, ox: 0.75, oy: 0.3 },
      { r: 0.5, c: [157, 127, 143], s: 0.45, ox: 0.6, oy: 0.75 },
    ];

    let t = 0;
    function draw() {
      t += 0.0032;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;

      ctx.clearRect(0, 0, w, h);
      // base vignette
      const g0 = ctx.createRadialGradient(w * 0.5, h * 0.4, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
      g0.addColorStop(0, "#141210");
      g0.addColorStop(1, "#0c0b0a");
      ctx.fillStyle = g0;
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = "lighter";
      blobs.forEach((b, i) => {
        const drift = Math.sin(t * b.s + i * 2.1) * 0.08;
        const px = (b.ox + drift + (mouse.x - 0.5) * 0.12) * w;
        const py = (b.oy + Math.cos(t * b.s + i) * 0.08 + (mouse.y - 0.5) * 0.12) * h;
        const rad = Math.min(w, h) * b.r * (1 + Math.sin(t * b.s + i) * 0.05);
        const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, `rgba(${b.c[0]},${b.c[1]},${b.c[2]},0.20)`);
        g.addColorStop(0.5, `rgba(${b.c[0]},${b.c[1]},${b.c[2]},0.07)`);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalCompositeOperation = "source-over";

      requestAnimationFrame(draw);
    }
    draw();
  }
})();
