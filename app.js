(() => {
  const tabs = [...document.querySelectorAll(".tab")];
  const moreViews = new Set(["more", "qibla", "calendar", "zakat", "tasbeeh", "worship", "ramadan"]);
  const views = {
    home: document.getElementById("view-home"),
    ask: document.getElementById("view-ask"),
    quran: document.getElementById("view-quran"),
    hadith: document.getElementById("view-hadith"),
    namaz: document.getElementById("view-namaz"),
    calendar: document.getElementById("view-calendar"),
    qibla: document.getElementById("view-qibla"),
    zakat: document.getElementById("view-zakat"),
    tasbeeh: document.getElementById("view-tasbeeh"),
    learn: document.getElementById("view-learn"),
    worship: document.getElementById("view-worship"),
    ramadan: document.getElementById("view-ramadan"),
    more: document.getElementById("view-more"),
  };

  function show(name) {
    tabs.forEach((tab) => {
      const active = tab.dataset.view === "more" ? moreViews.has(name) : tab.dataset.view === name;
      tab.classList.toggle("active", active);
    });
    Object.entries(views).forEach(([key, view]) => {
      if (!view) return;
      const on = key === name;
      view.classList.toggle("active", on);
      view.hidden = !on;
    });
    if (name === "home") window.AskHome?.activate();
    if (name === "qibla") window.AskQibla?.activate();
    if (name === "namaz") {
      window.AskPrayer?.activate();
      window.AskWorship?.activateTracker();
    }
    if (name === "calendar") window.AskCalendar?.activate();
    if (name === "tasbeeh" || name === "learn") window.AskLearn?.activate();
    if (name === "zakat") window.AskZakat?.activate();
    if (name === "quran") window.AskLibrary?.activateQuran();
    if (name === "hadith") window.AskLibrary?.activateHadith();
    if (name === "worship") window.AskWorship?.activate();
    if (name === "ramadan") window.AskWorship?.activateRamadan();
    window.scrollTo(0, 0);
  }

  tabs.forEach((tab) => tab.addEventListener("click", () => show(tab.dataset.view)));
  document.getElementById("btn-open-zakat")?.addEventListener("click", () => show("zakat"));
  document.querySelectorAll("[data-go]").forEach((btn) => {
    btn.addEventListener("click", () => show(btn.dataset.go));
  });
  window.AskApp = { show };
  window.AskIslam?.open();
  show("home");
})();
