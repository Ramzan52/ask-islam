(() => {
  const QURAN_KEY = "ask-islam-quran-v1";
  const HADITH_BOOKS = [
    { id: "bukhari", name: "Sahih al-Bukhari", file: "hadith-bukhari.min.json", ur: "urd-bukhari" },
    { id: "muslim", name: "Sahih Muslim", file: "hadith-muslim.min.json", ur: "urd-muslim" },
    { id: "abudawud", name: "Sunan Abi Dawud", file: "hadith-abudawud.min.json", ur: "urd-abudawud" },
  ];

  const state = {
    chapters: [],
    surah: 1,
    verses: [],
    last: JSON.parse(localStorage.getItem(QURAN_KEY) || "null"),
    book: "bukhari",
    hadiths: {},
    hadithQuery: "",
    hadithPage: 0,
    audio: null,
  };

  function $(id) { return document.getElementById(id); }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stripHtml(value) {
    return String(value || "").replace(/<[^>]+>/g, "");
  }

  function saveLast(surah, ayah) {
    state.last = { surah, ayah, at: Date.now() };
    localStorage.setItem(QURAN_KEY, JSON.stringify(state.last));
    renderContinue();
  }

  function renderContinue() {
    const box = $("quran-continue");
    if (!box) return;
    if (!state.last?.surah) {
      box.hidden = true;
      return;
    }
    const chapter = state.chapters.find((item) => item.id === state.last.surah);
    box.hidden = false;
    box.innerHTML = `<button class="btn ghost" type="button" id="quran-resume">Continue ${escapeHtml(chapter?.name_simple || "Surah")} ${state.last.surah}:${state.last.ayah || 1}</button>`;
    $("quran-resume")?.addEventListener("click", () => openSurah(state.last.surah, state.last.ayah || 1));
  }

  async function loadChapters() {
    if (state.chapters.length) return state.chapters;
    const res = await fetch("https://api.quran.com/api/v4/chapters?language=en");
    if (!res.ok) throw new Error("chapters");
    const json = await res.json();
    state.chapters = json.chapters || [];
    return state.chapters;
  }

  function renderSurahList(query) {
    const list = $("quran-surahs");
    if (!list) return;
    const q = String(query || "").trim().toLowerCase();
    const rows = state.chapters.filter((item) => {
      if (!q) return true;
      return String(item.id) === q
        || item.name_simple.toLowerCase().includes(q)
        || item.name_arabic.includes(query)
        || (item.translated_name?.name || "").toLowerCase().includes(q);
    });
    list.innerHTML = rows.map((item) => `
      <button type="button" class="surah-hit${item.id === state.surah ? " active" : ""}" data-surah="${item.id}">
        <strong>${item.id}. ${escapeHtml(item.name_simple)}</strong>
        <span>${escapeHtml(item.translated_name?.name || "")} · ${item.verses_count} ayat</span>
        <em class="ar">${escapeHtml(item.name_arabic)}</em>
      </button>
    `).join("") || `<p class="hint">No surah matched.</p>`;
    list.querySelectorAll("[data-surah]").forEach((btn) => {
      btn.addEventListener("click", () => openSurah(Number(btn.dataset.surah), 1));
    });
  }

  async function fetchSurah(id) {
    const verses = [];
    let page = 1;
    while (page) {
      const res = await fetch(`https://api.quran.com/api/v4/verses/by_chapter/${id}?language=en&translations=20,234&fields=text_uthmani&per_page=50&page=${page}`);
      if (!res.ok) throw new Error("verses");
      const json = await res.json();
      verses.push(...(json.verses || []));
      page = json.pagination?.next_page || 0;
    }
    return verses;
  }

  function translationOf(verse, resourceId) {
    return stripHtml((verse.translations || []).find((item) => item.resource_id === resourceId)?.text || "");
  }

  function audioUrl(surah, ayah) {
    return `https://everyayah.com/data/Alafasy_128kbps/${String(surah).padStart(3, "0")}${String(ayah).padStart(3, "0")}.mp3`;
  }

  function playAyah(surah, ayah) {
    if (!state.audio) state.audio = new Audio();
    state.audio.src = audioUrl(surah, ayah);
    state.audio.play().catch(() => {
      if ($("quran-status")) $("quran-status").textContent = "Could not play this recitation. Check the internet and try again.";
    });
    saveLast(surah, ayah);
  }

  function renderVerses(focusAyah) {
    const box = $("quran-reader");
    const chapter = state.chapters.find((item) => item.id === state.surah);
    if ($("quran-title")) {
      $("quran-title").textContent = chapter
        ? `${chapter.id}. ${chapter.name_simple} · ${chapter.name_arabic}`
        : "Quran";
    }
    if (!box) return;
    box.innerHTML = state.verses.map((verse) => `
      <article class="ayah-card" id="ayah-${verse.verse_number}">
        <div class="ayah-top">
          <p class="kicker">${escapeHtml(verse.verse_key)}</p>
          <button class="btn ghost" type="button" data-play="${verse.verse_number}">Listen</button>
        </div>
        <p class="ar ayah-ar" dir="rtl">${escapeHtml(verse.text_uthmani)}</p>
        <p>${escapeHtml(translationOf(verse, 20))}</p>
        <p class="ur" dir="rtl">${escapeHtml(translationOf(verse, 234))}</p>
      </article>
    `).join("");
    box.querySelectorAll("[data-play]").forEach((btn) => {
      btn.addEventListener("click", () => playAyah(state.surah, Number(btn.dataset.play)));
    });
    if (focusAyah) {
      document.getElementById(`ayah-${focusAyah}`)?.scrollIntoView({ block: "center" });
      saveLast(state.surah, focusAyah);
    }
  }

  async function openSurah(id, ayah) {
    state.surah = id;
    if ($("quran-status")) $("quran-status").textContent = "Loading surah…";
    try {
      await loadChapters();
      state.verses = await fetchSurah(id);
      renderSurahList($("quran-search")?.value);
      renderVerses(ayah || 1);
      if ($("quran-status")) $("quran-status").textContent = "";
    } catch (_) {
      if ($("quran-status")) $("quran-status").textContent = "Could not load the Quran. Check the internet and try again.";
    }
  }

  async function loadHadithBook(id) {
    if (state.hadiths[id]) return state.hadiths[id];
    const book = HADITH_BOOKS.find((item) => item.id === id);
    const res = await fetch(book.file);
    state.hadiths[id] = await res.json();
    return state.hadiths[id];
  }

  function filteredHadith() {
    const rows = state.hadiths[state.book] || [];
    const q = state.hadithQuery.trim().toLowerCase();
    if (!q) return rows;
    if (/^\d+$/.test(q)) return rows.filter((row) => String(row.n) === q || String(row.n).startsWith(q));
    return rows.filter((row) => String(row.t || "").toLowerCase().includes(q));
  }

  function renderHadith() {
    const rows = filteredHadith();
    const pageSize = 12;
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    if (state.hadithPage >= pages) state.hadithPage = pages - 1;
    const slice = rows.slice(state.hadithPage * pageSize, state.hadithPage * pageSize + pageSize);
    const book = HADITH_BOOKS.find((item) => item.id === state.book);
    if ($("hadith-status")) {
      $("hadith-status").textContent = `${book.name} · ${rows.length} hadith${state.hadithQuery ? " matched" : ""}`;
    }
    if ($("hadith-list")) {
      $("hadith-list").innerHTML = slice.map((row) => `
        <article class="learn-card">
          <p class="kicker">${escapeHtml(book.name)} ${row.n}</p>
          <p>${escapeHtml(row.t)}</p>
          <p class="ur hadith-ur" data-ur="${row.n}" dir="rtl"></p>
          <a href="https://sunnah.com/${state.book === "abudawud" ? "abudawud" : state.book}:${row.n}" target="_blank" rel="noopener">Read on Sunnah.com</a>
        </article>
      `).join("") || `<p class="hint">No hadith matched.</p>`;
    }
    if ($("hadith-page")) $("hadith-page").textContent = `Page ${state.hadithPage + 1} of ${pages}`;
    slice.forEach(async (row) => {
      const el = document.querySelector(`[data-ur="${row.n}"]`);
      if (!el) return;
      try {
        const res = await fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${book.ur}/${row.n}.json`);
        const json = await res.json();
        el.textContent = json.hadiths?.[0]?.text || "";
      } catch (_) {
        el.textContent = "";
      }
    });
  }

  async function activateQuran() {
    try {
      await loadChapters();
      renderSurahList($("quran-search")?.value);
      renderContinue();
      if (!state.verses.length) await openSurah(state.last?.surah || 1, state.last?.ayah || 1);
    } catch (_) {
      if ($("quran-status")) $("quran-status").textContent = "Could not load the Quran. Check the internet and try again.";
    }
  }

  async function activateHadith() {
    if ($("hadith-status")) $("hadith-status").textContent = "Loading hadith…";
    try {
      await loadHadithBook(state.book);
      renderHadith();
    } catch (_) {
      if ($("hadith-status")) $("hadith-status").textContent = "Could not load this hadith collection.";
    }
  }

  function bind() {
    $("quran-search")?.addEventListener("input", () => renderSurahList($("quran-search").value));
    $("quran-prev")?.addEventListener("click", () => openSurah(Math.max(1, state.surah - 1), 1));
    $("quran-next")?.addEventListener("click", () => openSurah(Math.min(114, state.surah + 1), 1));
    $("hadith-book")?.addEventListener("change", async () => {
      state.book = $("hadith-book").value;
      state.hadithPage = 0;
      await activateHadith();
    });
    $("hadith-search")?.addEventListener("input", () => {
      state.hadithQuery = $("hadith-search").value;
      state.hadithPage = 0;
      renderHadith();
    });
    $("hadith-prev")?.addEventListener("click", () => {
      state.hadithPage = Math.max(0, state.hadithPage - 1);
      renderHadith();
    });
    $("hadith-next")?.addEventListener("click", () => {
      state.hadithPage += 1;
      renderHadith();
    });
  }

  window.AskLibrary = { activateQuran, activateHadith, openSurah, last: () => state.last };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
