(() => {
  const SALAH_KEY = "ask-islam-salah-v1";
  const FAST_KEY = "ask-islam-fast-v1";
  const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

  const state = {
    lang: localStorage.getItem("ask-islam-learn-lang") || "en",
    guide: "wudu",
    adhkar: "morning",
  };

  function $(id) { return document.getElementById(id); }

  function todayKey() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  function loadMap(key) {
    try { return JSON.parse(localStorage.getItem(key) || "{}"); }
    catch (_) { return {}; }
  }

  function saveMap(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  function renderTracker() {
    const box = $("salah-tracker");
    if (!box) return;
    const data = loadMap(SALAH_KEY);
    const today = data[todayKey()] || {};
    box.innerHTML = PRAYERS.map((name) => `
      <button type="button" class="track-btn${today[name] ? " done" : ""}" data-salah="${name}">
        <strong>${name}</strong>
        <span>${today[name] ? "Prayed" : "Mark prayed"}</span>
      </button>
    `).join("");
    box.querySelectorAll("[data-salah]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const all = loadMap(SALAH_KEY);
        const day = all[todayKey()] || {};
        day[btn.dataset.salah] = !day[btn.dataset.salah];
        all[todayKey()] = day;
        saveMap(SALAH_KEY, all);
        renderTracker();
        renderHomeTracker();
      });
    });
    const done = PRAYERS.filter((name) => today[name]).length;
    if ($("salah-tracker-status")) $("salah-tracker-status").textContent = `${done} of 5 prayers marked today.`;
  }

  function renderHomeTracker() {
    const el = $("home-salah");
    if (!el) return;
    const today = loadMap(SALAH_KEY)[todayKey()] || {};
    const done = PRAYERS.filter((name) => today[name]).length;
    el.textContent = `${done} of 5 prayers marked today`;
  }

  function renderFasting() {
    const data = loadMap(FAST_KEY);
    const key = todayKey();
    const on = Boolean(data[key]);
    if ($("fast-today")) $("fast-today").textContent = on ? "Today is marked as a fast." : "Today is not marked yet.";
    if ($("fast-toggle")) $("fast-toggle").textContent = on ? "Unmark today's fast" : "Mark today's fast";
    const days = Object.keys(data).filter((item) => data[item]).sort().reverse();
    if ($("fast-count")) $("fast-count").textContent = `${days.length} fast${days.length === 1 ? "" : "s"} logged`;
    if ($("fast-log")) {
      $("fast-log").innerHTML = days.slice(0, 12).map((item) => `<li>${item}</li>`).join("") || "<li>No fasts logged yet.</li>";
    }
    const prayer = window.AskPrayer?.snapshot?.();
    if (prayer?.timings) {
      if ($("fast-sehri")) $("fast-sehri").textContent = String(prayer.timings.Imsak || prayer.timings.Fajr || "—").split(" ")[0];
      if ($("fast-iftar")) $("fast-iftar").textContent = String(prayer.timings.Maghrib || "—").split(" ")[0];
    }
  }

  function renderNames() {
    const q = ($("names-search")?.value || "").trim().toLowerCase();
    const rows = (window.AskWorshipData?.names || []).filter((item, index) => {
      if (!q) return true;
      return String(index + 1) === q || item[0].toLowerCase().includes(q) || item[1].includes($("names-search").value) || item[2].toLowerCase().includes(q) || item[3].includes($("names-search").value);
    });
    if ($("names-grid")) {
      $("names-grid").innerHTML = rows.map((item) => {
        const n = window.AskWorshipData.names.indexOf(item) + 1;
        return `<article class="name-card">
          <p class="kicker">${n}</p>
          <p class="ar" dir="rtl">${item[1]}</p>
          <strong>${item[0]}</strong>
          <p>${state.lang === "ur" ? item[3] : item[2]}</p>
        </article>`;
      }).join("");
    }
  }

  function renderKalimas() {
    if (!$("kalima-list")) return;
    $("kalima-list").innerHTML = (window.AskWorshipData?.kalimas || []).map((item) => `
      <article class="learn-card">
        <p class="kicker">${item.title[state.lang] || item.title.en}</p>
        <p class="ar" dir="rtl">${item.ar}</p>
        <p class="translit">${item.tr}</p>
        <p>${state.lang === "ur" ? item.ur : item.en}</p>
      </article>
    `).join("");
  }

  function renderAdhkar() {
    const rows = window.AskWorshipData?.adhkar?.[state.adhkar] || [];
    document.querySelectorAll("[data-adhkar]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.adhkar === state.adhkar);
    });
    if ($("adhkar-list")) {
      $("adhkar-list").innerHTML = rows.map((item) => `
        <article class="learn-card">
          <p class="kicker">${item.count}×</p>
          <p class="ar" dir="rtl">${item.ar}</p>
          <p>${state.lang === "ur" ? item.ur : item.en}</p>
        </article>
      `).join("");
    }
  }

  function renderGuides() {
    const guides = window.AskWorshipData?.guides || {};
    document.querySelectorAll("[data-guide]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.guide === state.guide);
    });
    const guide = guides[state.guide];
    const box = $("guide-panel");
    if (!box || !guide) return;
    if (guide.rows) {
      box.innerHTML = `<h3>${guide.title[state.lang] || guide.title.en}</h3>
        <p class="hint">${guide.note[state.lang] || guide.note.en}</p>
        <div class="rakat-table">${guide.rows.map((row) => `
          <article><strong>${row.name}</strong><span>Fard ${row.fard}</span><span>${row.before}</span><span>${row.after}</span></article>
        `).join("")}</div>`;
      return;
    }
    box.innerHTML = `<h3>${guide.title[state.lang] || guide.title.en}</h3>
      <p class="hint">${guide.note[state.lang] || guide.note.en}</p>
      <ol class="guide-steps">${guide.steps.map((step) => `<li>${state.lang === "ur" ? step.ur : step.en}</li>`).join("")}</ol>`;
  }

  function setLang(lang) {
    state.lang = lang === "ur" ? "ur" : "en";
    renderNames();
    renderKalimas();
    renderAdhkar();
    renderGuides();
  }

  function activateWorship() {
    renderNames();
    renderKalimas();
    renderAdhkar();
    renderGuides();
  }

  function bind() {
    $("names-search")?.addEventListener("input", renderNames);
    document.querySelectorAll("[data-guide]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.guide = btn.dataset.guide;
        renderGuides();
      });
    });
    document.querySelectorAll("[data-adhkar]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.adhkar = btn.dataset.adhkar;
        renderAdhkar();
      });
    });
    document.querySelectorAll("[data-worship-lang]").forEach((btn) => {
      btn.addEventListener("click", () => {
        localStorage.setItem("ask-islam-learn-lang", btn.dataset.worshipLang);
        setLang(btn.dataset.worshipLang);
      });
    });
    $("fast-toggle")?.addEventListener("click", () => {
      const data = loadMap(FAST_KEY);
      const key = todayKey();
      data[key] = !data[key];
      saveMap(FAST_KEY, data);
      renderFasting();
    });
    $("mosque-link")?.addEventListener("click", () => {
      const place = window.AskPlace?.load();
      const query = place?.lat != null
        ? `mosque near ${place.lat},${place.lng}`
        : `mosque near ${place?.name || "me"}`;
      window.open(`https://www.google.com/maps/search/${encodeURIComponent(query)}`, "_blank", "noopener");
    });
    renderTracker();
    renderFasting();
    activateWorship();
  }

  window.AskWorship = {
    activate: activateWorship,
    activateTracker: renderTracker,
    activateRamadan: renderFasting,
    renderHomeTracker,
    setLang,
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
