(() => {
  function $(id) { return document.getElementById(id); }

  function dayIndex() {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    return Math.floor((now - start) / 86400000);
  }

  async function loadAyah() {
    const keys = window.AskWorshipData?.dailyAyat || ["2:255"];
    const key = keys[dayIndex() % keys.length];
    if ($("home-ayah-status")) $("home-ayah-status").textContent = "Loading ayah of the day…";
    try {
      const res = await fetch(`https://api.quran.com/api/v4/verses/by_key/${key}?translations=20,234&fields=text_uthmani`);
      const json = await res.json();
      const verse = json.verse;
      const en = (verse.translations || []).find((item) => item.resource_id === 20)?.text || "";
      const ur = (verse.translations || []).find((item) => item.resource_id === 234)?.text || "";
      if ($("home-ayah-key")) $("home-ayah-key").textContent = `Ayah ${verse.verse_key}`;
      if ($("home-ayah-ar")) $("home-ayah-ar").textContent = verse.text_uthmani || "";
      if ($("home-ayah-en")) $("home-ayah-en").textContent = en.replace(/<[^>]+>/g, "");
      if ($("home-ayah-ur")) $("home-ayah-ur").textContent = ur;
      if ($("home-ayah-status")) $("home-ayah-status").textContent = "";
      $("home-ayah-open")?.addEventListener("click", () => {
        const [surah, ayah] = String(verse.verse_key).split(":").map(Number);
        window.AskApp?.show("quran");
        window.AskLibrary?.openSurah(surah, ayah);
      }, { once: true });
    } catch (_) {
      if ($("home-ayah-status")) $("home-ayah-status").textContent = "Could not load today's ayah.";
    }
  }

  function renderContinue() {
    const last = window.AskLibrary?.last?.();
    if ($("home-continue")) {
      $("home-continue").textContent = last?.surah
        ? `Continue Quran ${last.surah}:${last.ayah || 1}`
        : "Start with Surah al-Fatihah";
    }
  }

  function activate() {
    window.AskWorship?.renderHomeTracker();
    renderContinue();
    if (!$("home-ayah-ar")?.textContent) loadAyah();
  }

  function bind() {
    document.querySelectorAll("[data-go]").forEach((btn) => {
      btn.addEventListener("click", () => window.AskApp?.show(btn.dataset.go));
    });
    $("home-continue")?.addEventListener("click", () => {
      const last = window.AskLibrary?.last?.();
      window.AskApp?.show("quran");
      window.AskLibrary?.openSurah(last?.surah || 1, last?.ayah || 1);
    });
    activate();
  }

  window.AskHome = { activate };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
