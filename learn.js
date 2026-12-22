(() => {
  const TASBEEH_KEY = "ask-islam-tasbeeh-v1";
  const PRESETS = [
    { id: "subhan", ar: "سُبْحَانَ اللَّهِ", en: "SubhanAllah", ur: "سبحان اللہ", target: 33 },
    { id: "hamd", ar: "الْحَمْدُ لِلَّهِ", en: "Alhamdulillah", ur: "الحمد للہ", target: 33 },
    { id: "akbar", ar: "اللَّهُ أَكْبَرُ", en: "Allahu Akbar", ur: "اللہ اکبر", target: 34 },
    { id: "tahlil", ar: "لَا إِلَٰهَ إِلَّا اللَّهُ", en: "La ilaha illallah", ur: "لا الہ الا اللہ", target: 100 },
    { id: "istighfar", ar: "أَسْتَغْفِرُ اللَّهَ", en: "Astaghfirullah", ur: "استغفر اللہ", target: 100 },
    { id: "salawat", ar: "اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ", en: "Allahumma salli ala Muhammad", ur: "درود شریف", target: 100 },
  ];

  const state = {
    lang: localStorage.getItem("ask-islam-learn-lang") || "en",
    preset: PRESETS[0],
    count: 0,
    target: 33,
  };

  function $(id) { return document.getElementById(id); }

  function loadTasbeeh() {
    try {
      const saved = JSON.parse(localStorage.getItem(TASBEEH_KEY) || "null");
      if (!saved) return;
      const preset = PRESETS.find((item) => item.id === saved.preset) || PRESETS[0];
      state.preset = preset;
      state.count = Number(saved.count) || 0;
      state.target = Number(saved.target) || preset.target;
    } catch (_) {
      /* keep defaults */
    }
  }

  function saveTasbeeh() {
    localStorage.setItem(TASBEEH_KEY, JSON.stringify({
      preset: state.preset.id,
      count: state.count,
      target: state.target,
    }));
  }

  function renderTasbeeh() {
    const preset = state.preset;
    if ($("tasbeeh-presets")) {
      $("tasbeeh-presets").innerHTML = PRESETS.map((item) => `
        <button type="button" class="chip${item.id === preset.id ? " active" : ""}" data-preset="${item.id}">
          ${state.lang === "ur" ? item.ur : item.en}
        </button>
      `).join("");
    }
    if ($("tasbeeh-ar")) $("tasbeeh-ar").textContent = preset.ar;
    if ($("tasbeeh-label")) $("tasbeeh-label").textContent = state.lang === "ur" ? preset.ur : preset.en;
    if ($("tasbeeh-count")) $("tasbeeh-count").textContent = String(state.count);
    if ($("tasbeeh-target")) $("tasbeeh-target").textContent = `${state.lang === "ur" ? "ہدف" : "Target"} ${state.target}`;
    if ($("tasbeeh-progress")) {
      const pct = Math.min(100, Math.round((state.count / Math.max(1, state.target)) * 100));
      $("tasbeeh-progress").style.width = `${pct}%`;
    }
    $("tasbeeh-presets")?.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = PRESETS.find((item) => item.id === btn.dataset.preset);
        if (!next) return;
        state.preset = next;
        state.target = next.target;
        state.count = 0;
        saveTasbeeh();
        renderTasbeeh();
      });
    });
  }

  function bump() {
    state.count += 1;
    if (state.count === state.target && navigator.vibrate) navigator.vibrate(40);
    saveTasbeeh();
    renderTasbeeh();
  }

  function resetTasbeeh() {
    state.count = 0;
    saveTasbeeh();
    renderTasbeeh();
  }

  function cardDua(item) {
    const title = item.title[state.lang] || item.title.en;
    const meaning = state.lang === "ur" ? item.ur : item.en;
    return `<article class="learn-card">
      <p class="kicker">${title}</p>
      <p class="ar" dir="rtl">${item.ar}</p>
      <p class="translit">${item.tr || ""}</p>
      <p>${meaning}</p>
      <p class="hint">${item.source}</p>
    </article>`;
  }

  function cardZikr(item) {
    const title = item.title[state.lang] || item.title.en;
    const meaning = state.lang === "ur" ? item.ur : item.en;
    return `<article class="learn-card">
      <p class="kicker">${title} · ${item.count}</p>
      <p class="ar" dir="rtl">${item.ar}</p>
      <p>${meaning}</p>
      <p class="hint">${item.source}</p>
    </article>`;
  }

  function renderLearn() {
    const data = window.AskContent || { duas: [], zikr: [], history: [], stories: [] };
    if ($("dua-list")) $("dua-list").innerHTML = data.duas.map(cardDua).join("");
    if ($("zikr-list")) $("zikr-list").innerHTML = data.zikr.map(cardZikr).join("");
    if ($("history-list")) {
      $("history-list").innerHTML = data.history.map((item) => `
        <article class="learn-card history-card">
          <p class="kicker">${item.year}</p>
          <h3>${item.title[state.lang] || item.title.en}</h3>
          <p>${state.lang === "ur" ? item.ur : item.en}</p>
        </article>
      `).join("");
    }
    if ($("story-list")) {
      $("story-list").innerHTML = data.stories.map((item) => `
        <article class="learn-card">
          <h3>${item.title[state.lang] || item.title.en}</h3>
          <p>${state.lang === "ur" ? item.ur : item.en}</p>
          <p class="hint">${item.source}</p>
        </article>
      `).join("");
    }
    document.querySelectorAll("[data-learn-lang]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.learnLang === state.lang);
    });
    renderTasbeeh();
  }

  function setLang(lang) {
    state.lang = lang === "ur" ? "ur" : "en";
    localStorage.setItem("ask-islam-learn-lang", state.lang);
    renderLearn();
  }

  function showLearnTab(name) {
    document.querySelectorAll("[data-learn]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.learn === name);
    });
    ["dua", "zikr", "history", "stories"].forEach((key) => {
      const list = $(`${key === "stories" ? "story" : key}-list`);
      if (!list) return;
      list.hidden = key !== name;
    });
  }

  function bind() {
    loadTasbeeh();
    renderLearn();
    $("tasbeeh-tap")?.addEventListener("click", bump);
    $("tasbeeh-reset")?.addEventListener("click", resetTasbeeh);
    $("tasbeeh-target-33")?.addEventListener("click", () => { state.target = 33; saveTasbeeh(); renderTasbeeh(); });
    $("tasbeeh-target-100")?.addEventListener("click", () => { state.target = 100; saveTasbeeh(); renderTasbeeh(); });
    document.querySelectorAll("[data-learn]").forEach((btn) => {
      btn.addEventListener("click", () => showLearnTab(btn.dataset.learn));
    });
    document.querySelectorAll("[data-learn-lang]").forEach((btn) => {
      btn.addEventListener("click", () => setLang(btn.dataset.learnLang));
    });
    showLearnTab("dua");
  }

  window.AskLearn = { activate: renderLearn, setLang };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
