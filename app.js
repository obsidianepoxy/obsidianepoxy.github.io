/* =========================================================
   obsidianepoxy — projects
   Vanilla JS. No dependencies. The 3D lives in scene.js.
   This file handles: accent switching, search, filters,
   tile tilt, toasts and a couple of things you weren't told about.
   ========================================================= */

(() => {
  "use strict";

  const GH_USER = "obsidianepoxy";
  const SITE = "https://obsidianepoxy.github.io/";

  const $ = (sel, root = document) => root.querySelector(sel);
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const root = document.documentElement;

  /* ---------- toasts ---------- */
  const toastBox = $("#toasts");
  function toast(html, ms = 3600) {
    if (!toastBox) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = html;
    toastBox.appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 320);
    }, ms);
  }

  /* ---------- accent ---------- */
  const ACCENTS = [
    { id: "white", hex: "#ffffff" },
    { id: "ice", hex: "#6fe3ff" },
    { id: "ember", hex: "#ff7a45" },
    { id: "ultra", hex: "#b48cff" },
    { id: "rose", hex: "#ff5f9e" },
  ];

  const swatchBox = $("#swatches");
  let accentIndex = 0;

  function paintSwatches() {
    if (!swatchBox) return;
    swatchBox.innerHTML = ACCENTS.map(
      (a, i) =>
        '<button type="button" class="swatch" style="--c:' + a.hex + '" data-accent="' + a.id +
        '" aria-label="' + a.id + ' accent" title="' + a.id +
        '" aria-pressed="' + (i === accentIndex) + '"></button>'
    ).join("");
  }

  function setAccent(index, announce) {
    accentIndex = (index + ACCENTS.length) % ACCENTS.length;
    const a = ACCENTS[accentIndex];
    root.dataset.accent = a.id;
    try { localStorage.setItem("accent", a.id); } catch (e) { /* private mode, fine */ }
    if (swatchBox) {
      swatchBox.querySelectorAll(".swatch").forEach((b, i) =>
        b.setAttribute("aria-pressed", String(i === accentIndex))
      );
    }
    window.dispatchEvent(new CustomEvent("accentchange", { detail: { hex: a.hex } }));
    if (announce) toast("accent: <b>" + a.id + "</b>");
  }

  // restore the last accent before anything paints
  let savedAccent = null;
  try { savedAccent = localStorage.getItem("accent"); } catch (e) {}
  const savedIndex = ACCENTS.findIndex((a) => a.id === savedAccent);
  accentIndex = savedIndex >= 0 ? savedIndex : 0;
  root.dataset.accent = ACCENTS[accentIndex].id;
  paintSwatches();
  // tell the scene which accent we just restored (it may have booted with the default)
  window.dispatchEvent(new CustomEvent("accentchange", { detail: { hex: ACCENTS[accentIndex].hex } }));

  if (swatchBox) {
    swatchBox.addEventListener("click", (e) => {
      const btn = e.target.closest(".swatch");
      if (!btn) return;
      const idx = ACCENTS.findIndex((a) => a.id === btn.dataset.accent);
      if (idx >= 0) setAccent(idx, true);
    });
  }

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

  /* ---------- reveal on scroll ---------- */
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
        toast("email copied. paste it somewhere nice.");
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

  const state = { query: "", lang: "All", liveOnly: false };
  let all = [];

  const normalize = (repo) => ({
    name: repo.name,
    desc: repo.description || "No description yet.",
    url: repo.html_url,
    live: repo.homepage || (repo.has_pages ? (repo.name === GH_USER + ".github.io" ? SITE : SITE + repo.name + "/") : ""),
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
      if (state.liveOnly && !p.live) return false;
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
    const liveCount = all.filter((p) => p.live).length;
    const options = ["All"].concat(langs);
    chipsEl.innerHTML =
      '<button type="button" class="chip" aria-pressed="' + (state.lang === "All") + '" data-lang="All">All</button>' +
      '<button type="button" class="chip" aria-pressed="' + state.liveOnly + '" data-live="1" title="Only the projects with something to open">Live <span class="chip-n">' +
      liveCount + "</span></button>" +
      options.slice(1)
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
    if (btn.dataset.live) {
      state.liveOnly = !state.liveOnly;
      btn.setAttribute("aria-pressed", String(state.liveOnly));
      render();
      return;
    }
    state.lang = btn.dataset.lang;
    chipsEl.querySelectorAll(".chip[data-lang]").forEach((c) =>
      c.setAttribute("aria-pressed", String(c.dataset.lang === state.lang))
    );
    render();
  });

  let debounceId = 0;
  const searchClear = $("#searchClear");
  function syncSearchClear() {
    if (searchClear) searchClear.hidden = searchEl.value.length === 0;
  }
  searchEl.addEventListener("input", () => {
    syncSearchClear();
    clearTimeout(debounceId);
    debounceId = setTimeout(() => { state.query = searchEl.value; render(); }, 90);
  });
  if (searchClear) {
    searchClear.addEventListener("click", () => {
      searchEl.value = "";
      state.query = "";
      syncSearchClear();
      render();
      searchEl.focus();
    });
  }
  syncSearchClear();

  const clearBtn = $("#clearSearch");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      searchEl.value = "";
      state.query = "";
      state.lang = "All";
      state.liveOnly = false;
      syncSearchClear();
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

  /* ---------- the list: snapshot first, then live from GitHub ---------- */

  function show(repos) {
    all = repos;
    buildChips();
    render();
    setStats(all);
  }

  // projects.json is a committed snapshot, so the page draws something on the first frame
  async function fromSnapshot() {
    try {
      const res = await fetch("projects.json", { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json();
      return Array.isArray(data) && data.length ? data.map(normalize) : null;
    } catch (err) {
      return null;
    }
  }

  // the API answers with the truth; when it is rate limited or offline, nothing changes
  async function fromAPI() {
    try {
      const res = await fetch(
        "https://api.github.com/users/" + GH_USER + "/repos?per_page=100&sort=pushed",
        { headers: { Accept: "application/vnd.github+json" } }
      );
      if (!res.ok) return null;
      const data = await res.json();
      const repos = data.filter((r) => !r.fork).map(normalize);
      return repos.length ? repos : null;
    } catch (err) {
      return null;
    }
  }

  async function boot() {
    const snap = await fromSnapshot();
    if (snap) show(snap);

    const live = await fromAPI();
    if (live) show(live);
    else if (!snap) show(FALLBACK.map(normalize));
  }

  const refreshBtn = $("#refreshBtn");
  if (refreshBtn) {
    refreshBtn.addEventListener("click", async () => {
      refreshBtn.disabled = true;
      const live = await fromAPI();
      refreshBtn.disabled = false;
      if (live) {
        show(live);
        toast("reloaded from GitHub");
      } else {
        toast("GitHub did not answer — showing the last list");
      }
    });
  }

  boot();

  /* =========================================================
     the quiet part — keyboard shortcuts and easter eggs
     ========================================================= */

  const HELP =
    '<b>commands</b><br>' +
    "c — next accent &nbsp;·&nbsp; / — search &nbsp;·&nbsp; g — GitHub<br>" +
    "konami code — ? &nbsp;·&nbsp; click the logo five times — ?";

  function showHelp() {
    toast(HELP, 5200);
  }

  const cmdHint = $("#cmdHint");
  if (cmdHint) cmdHint.addEventListener("click", showHelp);

  // typing "help" anywhere (outside inputs) shows the command list
  let typed = "";
  const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
  let konamiPos = 0;

  window.addEventListener("keydown", (e) => {
    const inField =
      document.activeElement &&
      (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA");

    if (e.key === "/" && !inField) {
      e.preventDefault();
      searchEl.focus();
      return;
    }
    if (e.key === "Escape" && document.activeElement === searchEl) {
      searchEl.value = "";
      state.query = "";
      render();
      searchEl.blur();
      return;
    }

    // konami
    if (e.key === KONAMI[konamiPos]) {
      konamiPos++;
      if (konamiPos === KONAMI.length) { konamiPos = 0; overdrive(); }
    } else {
      konamiPos = e.key === KONAMI[0] ? 1 : 0;
    }

    if (inField) return;

    if (e.key === "?") { showHelp(); return; }
    if (e.key === "c" || e.key === "C") { setAccent(accentIndex + 1, true); return; }
    if (e.key === "g" || e.key === "G") { window.open("https://github.com/obsidianepoxy", "_blank", "noopener"); return; }

    typed = (typed + e.key).slice(-4).toLowerCase();
    if (typed === "help") { showHelp(); typed = ""; }
  });

  /* the konami payoff: motion blur goes up, accents cycle, toast */
  let overdriveTimer = 0;
  function overdrive() {
    if (overdriveTimer) return;
    toast("overdrive. motion blur cranked, accents on shuffle.", 4200);
    root.classList.add("overdrive");
    window.dispatchEvent(new CustomEvent("overdrive", { detail: { on: true } }));
    const start = accentIndex;
    let step = 0;
    const shuffle = setInterval(() => {
      step++;
      setAccent(start + step, false);
      if (step >= 10) clearInterval(shuffle);
    }, 420);
    overdriveTimer = setTimeout(() => {
      root.classList.remove("overdrive");
      window.dispatchEvent(new CustomEvent("overdrive", { detail: { on: false } }));
      overdriveTimer = 0;
    }, 5200);
  }

  /* logo, five clicks */
  const brand = $("#brand");
  let brandClicks = 0;
  let brandTimer = 0;
  if (brand) {
    brand.addEventListener("click", (e) => {
      brandClicks++;
      clearTimeout(brandTimer);
      brandTimer = setTimeout(() => { brandClicks = 0; }, 1400);
      if (brandClicks === 5) {
        e.preventDefault();
        brandClicks = 0;
        toast("five clicks. nothing breaks. try the konami code, or press <b>?</b>", 4600);
      }
    });
  }

  /* clicking the clock does the obvious thing */
  if (clockEl) {
    clockEl.style.cursor = "pointer";
    clockEl.addEventListener("click", () => toast("it is " + timeFmt.format(new Date()) + " in Kolkata. time is a construct."));
  }

  /* the console is part of the site too */
  try {
    console.log(
      "%c obsidianepoxy ",
      "background:#ffffff;color:#0b0b0c;font-weight:700;padding:2px 6px",
      "\nhand-written HTML, CSS and JS. three.js for the hero field.\ntype help on the page, or press ?"
    );
  } catch (e) {}
})();
