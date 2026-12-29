/* =========================================================
   obsidianepoxy — projects
   Vanilla JS. No dependencies.
   - 3D pointer + scroll parallax on the hero scene
   - live GitHub repo index with search and language filters
   - per-tile 3D tilt
   ========================================================= */

(() => {
  "use strict";

  const GH_USER = "obsidianepoxy";
  const SITE = "https://obsidianepoxy.github.io/";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- tiny helpers ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- clock (IST) ---------- */
  const clockEl = $("#clock");
  const timeFmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
  const tickClock = () => {
    if (clockEl) clockEl.textContent = timeFmt.format(new Date()) + " IST";
  };
  tickClock();
  setInterval(tickClock, 1000);

  /* ---------- 3D parallax engine ---------- */
  const layers = Array.from(document.querySelectorAll("[data-depth]"));
  const scene = $("#heroScene");
  const hero = $("#hero");

  let tx = 0, ty = 0, cx = 0, cy = 0, scrollY = 0, heroVisible = true, rafId = 0;

  const readPointer = (e) => {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    tx = (e.clientX / w - 0.5) * 2;
    ty = (e.clientY / h - 0.5) * 2;
  };

  window.addEventListener("pointermove", readPointer, { passive: true });
  window.addEventListener(
    "touchmove",
    (e) => {
      const t = e.touches && e.touches[0];
      if (t) readPointer(t);
    },
    { passive: true }
  );
  window.addEventListener("scroll", () => { scrollY = window.scrollY || 0; }, { passive: true });

  function frame() {
    cx += (tx - cx) * 0.075;
    cy += (ty - cy) * 0.075;

    for (let i = 0; i < layers.length; i++) {
      const el = layers[i];
      const depth = parseFloat(el.dataset.depth) || 0;
      const spd = parseFloat(el.dataset.scroll) || 0;
      const x = cx * depth * 52;
      const y = cy * depth * 52 + scrollY * spd;
      el.style.transform = "translate3d(" + x.toFixed(2) + "px," + y.toFixed(2) + "px,0)";
    }

    if (scene) {
      scene.style.transform =
        "rotateX(" + (-cy * 4).toFixed(2) + "deg) rotateY(" + (cx * 5).toFixed(2) + "deg)";
    }

    rafId = requestAnimationFrame(frame);
  }

  if (!reduceMotion) {
    if (hero && "IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          heroVisible = entries[0].isIntersecting;
          if (heroVisible && !rafId) rafId = requestAnimationFrame(frame);
          if (!heroVisible && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        },
        { threshold: 0.01 }
      ).observe(hero);
    }
    rafId = requestAnimationFrame(frame);
  }

  /* ---------- reveal on scroll ---------- */
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("in"));
  }

  /* ---------- copy email ---------- */
  const copyBtn = $("#copyEmail");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const mail = "burnerddrr@gmail.com";
      try {
        await navigator.clipboard.writeText(mail);
        copyBtn.textContent = "Copied";
        setTimeout(() => { copyBtn.textContent = "Copy address"; }, 1600);
      } catch (err) {
        copyBtn.textContent = mail;
      }
    });
  }

  /* ---------- project data ---------- */
  const FALLBACK = [
    {
      name: "obsidianepoxy.github.io",
      description: "This page — a 3D parallax project index in vanilla HTML, CSS and JS.",
      html_url: "https://github.com/obsidianepoxy/obsidianepoxy.github.io",
      homepage: SITE,
      language: "HTML",
      topics: ["portfolio", "parallax", "github-pages"],
      stargazers_count: 0,
      pushed_at: "2026-12-29T12:00:00Z",
    },
    {
      name: "mcp-python-starter",
      description: "Minimal Python MCP server starter — tools, resources and prompts over stdio.",
      html_url: "https://github.com/obsidianepoxy/mcp-python-starter",
      homepage: "",
      language: "Python",
      topics: ["mcp", "python", "ai"],
      stargazers_count: 0,
      pushed_at: "2026-12-29T12:00:00Z",
    },
  ];

  const grid = $("#grid");
  const emptyBox = $("#empty");
  const countEl = $("#count");
  const chipsEl = $("#chips");
  const searchEl = $("#search");

  const state = { query: "", lang: "All" };
  let all = [];

  const normalize = (repo) => ({
    name: repo.name,
    desc: repo.description || "No description yet.",
    url: repo.html_url,
    live: repo.homepage || (repo.name === GH_USER + ".github.io" ? SITE : ""),
    lang: repo.language || "Text",
    topics: Array.isArray(repo.topics) ? repo.topics : [],
    stars: repo.stargazers_count || 0,
    pushed: repo.pushed_at || "",
  });

  function tileHTML(p, i) {
    const live = p.live
      ? '<a class="live" href="' + esc(p.live) + '" target="_blank" rel="noopener">Live &#8599;</a>'
      : "";
    const tags = p.topics
      .slice(0, 4)
      .map((t) => "<li>" + esc(t) + "</li>")
      .join("");
    return (
      '<article class="tile project" data-tilt style="animation-delay:' + Math.min(i * 45, 420) + 'ms">' +
        '<div class="tile-top">' +
          '<span class="tile-num mono">' + String(i + 1).padStart(2, "0") + "</span>" +
          '<span class="tile-lang"><i class="lang-dot" aria-hidden="true"></i>' + esc(p.lang) + "</span>" +
        "</div>" +
        '<h3 class="tile-title">' + esc(p.name) + "</h3>" +
        '<p class="tile-desc">' + esc(p.desc) + "</p>" +
        (tags ? '<ul class="tags">' + tags + "</ul>" : "") +
        '<div class="tile-links">' + live +
          '<a href="' + esc(p.url) + '" target="_blank" rel="noopener">Code &#8599;</a>' +
        "</div>" +
      "</article>"
    );
  }

  function attachTilt() {
    if (reduceMotion) return;
    grid.querySelectorAll(".project").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--ry", (px * 9).toFixed(2) + "deg");
        el.style.setProperty("--rx", (-py * 9).toFixed(2) + "deg");
      });
      el.addEventListener("pointerleave", () => {
        el.style.setProperty("--ry", "0deg");
        el.style.setProperty("--rx", "0deg");
      });
    });
  }

  function render() {
    const q = state.query.trim().toLowerCase();
    const shown = all.filter((p) => {
      if (state.lang !== "All" && p.lang !== state.lang) return false;
      if (!q) return true;
      const hay = (p.name + " " + p.desc + " " + p.lang + " " + p.topics.join(" ")).toLowerCase();
      return hay.includes(q);
    });

    grid.innerHTML = shown.map(tileHTML).join("");
    grid.hidden = shown.length === 0;
    if (emptyBox) emptyBox.hidden = shown.length !== 0;
    if (countEl) {
      countEl.textContent =
        "Showing " + shown.length + " of " + all.length + " " + (all.length === 1 ? "project" : "projects");
    }
    attachTilt();
  }

  function buildChips() {
    const langs = Array.from(new Set(all.map((p) => p.lang))).sort();
    const options = ["All"].concat(langs);
    chipsEl.innerHTML = options
      .map(
        (l) =>
          '<button type="button" class="chip" aria-pressed="' + (l === state.lang) + '" data-lang="' +
          esc(l) + '">' + esc(l) + "</button>"
      )
      .join("");
  }

  chipsEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    state.lang = btn.dataset.lang;
    chipsEl.querySelectorAll(".chip").forEach((c) =>
      c.setAttribute("aria-pressed", String(c.dataset.lang === state.lang))
    );
    render();
  });

  let debounceId = 0;
  searchEl.addEventListener("input", () => {
    clearTimeout(debounceId);
    debounceId = setTimeout(() => { state.query = searchEl.value; render(); }, 90);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "/" && document.activeElement !== searchEl) {
      e.preventDefault();
      searchEl.focus();
    } else if (e.key === "Escape" && document.activeElement === searchEl) {
      searchEl.value = "";
      state.query = "";
      render();
      searchEl.blur();
    }
  });

  const clearBtn = $("#clearSearch");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      searchEl.value = "";
      state.query = "";
      state.lang = "All";
      buildChips();
      render();
      searchEl.focus();
    });
  }

  /* ---------- stats ---------- */
  function setStats(repos) {
    const repoEl = $("#statRepos");
    const starEl = $("#statStars");
    if (repoEl) repoEl.textContent = String(repos.length);
    if (starEl) starEl.textContent = String(repos.reduce((n, p) => n + p.stars, 0));
  }

  /* ---------- load from the GitHub API ---------- */
  async function load() {
    let repos = null;
    try {
      const res = await fetch(
        "https://api.github.com/users/" + GH_USER + "/repos?per_page=100&sort=pushed",
        { headers: { Accept: "application/vnd.github+json" } }
      );
      if (res.ok) {
        const data = await res.json();
        repos = data.filter((r) => !r.fork).map(normalize);
      }
    } catch (err) {
      repos = null;
    }

    if (!repos || repos.length === 0) repos = FALLBACK.map(normalize);

    all = repos;
    buildChips();
    render();
    setStats(all);
  }

  load();
})();
