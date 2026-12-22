(() => {
  const MONTHS = [
    "Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani",
    "Jumada al-Awwal", "Jumada al-Thani", "Rajab", "Shaban",
    "Ramadan", "Shawwal", "Dhul Qadah", "Dhul Hijjah",
  ];

  const state = {
    month: 7,
    year: 1448,
    today: null,
    days: [],
  };

  function $(id) { return document.getElementById(id); }

  function setToday(date) {
    state.today = date;
    if (date?.hijri) {
      state.month = Number(date.hijri.month.number);
      state.year = Number(date.hijri.year);
    }
    renderHead();
  }

  function renderHead() {
    const hijri = state.today?.hijri;
    const greg = state.today?.gregorian;
    if ($("cal-today-hijri") && hijri) {
      $("cal-today-hijri").textContent = `${greg?.weekday?.en || hijri.weekday.en}, ${hijri.day} ${hijri.month.en} ${hijri.year} AH`;
    }
    if ($("cal-today-greg") && greg) {
      $("cal-today-greg").textContent = `${greg.weekday.en}, ${greg.day} ${greg.month.en} ${greg.year}`;
    }
    if ($("cal-today-ar") && hijri) {
      $("cal-today-ar").textContent = `${hijri.day} ${hijri.month.ar} ${hijri.year}`;
    }
    const holidays = hijri?.holidays || [];
    if ($("cal-today-holiday")) {
      $("cal-today-holiday").textContent = holidays.length ? holidays.join(" · ") : "No listed occasion today.";
    }
  }

  function weekdayIndex(name) {
    return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].indexOf(name);
  }

  function renderGrid() {
    const grid = $("cal-grid");
    if (!grid || !state.days.length) return;
    const first = weekdayIndex(state.days[0].gregorian.weekday.en);
    const blanks = Array.from({ length: Math.max(0, first) }, () => `<div class="cal-cell empty"></div>`);
    const cells = state.days.map((day) => {
      const hijri = day.hijri;
      const greg = day.gregorian;
      const isToday = state.today && hijri.date === state.today.hijri.date;
      const holiday = (hijri.holidays || [])[0] || "";
      return `<article class="cal-cell${isToday ? " today" : ""}${holiday ? " holiday" : ""}">
        <strong>${hijri.day}</strong>
        <span>${greg.day} ${greg.month.en.slice(0, 3)}</span>
        ${holiday ? `<em>${holiday}</em>` : ""}
      </article>`;
    });
    grid.innerHTML = blanks.concat(cells).join("");
    if ($("cal-month-label")) $("cal-month-label").textContent = `${MONTHS[state.month - 1]} ${state.year} AH`;
    const events = state.days.filter((day) => (day.hijri.holidays || []).length);
    if ($("cal-events")) {
      $("cal-events").innerHTML = events.length
        ? events.map((day) => `<li><strong>${day.hijri.day} ${day.hijri.month.en}</strong> · ${day.hijri.holidays.join(", ")} <span>${day.gregorian.day} ${day.gregorian.month.en}</span></li>`).join("")
        : "<li>No listed occasions this month.</li>";
    }
  }

  async function loadMonth(month, year) {
    state.month = month;
    state.year = year;
    if ($("cal-status")) $("cal-status").textContent = "Loading Islamic calendar…";
    try {
      const res = await fetch(`https://api.aladhan.com/v1/hToGCalendar/${month}/${year}`);
      if (!res.ok) throw new Error("Calendar failed");
      const json = await res.json();
      state.days = json.data || [];
      renderHead();
      renderGrid();
      if ($("cal-status")) $("cal-status").textContent = "";
    } catch (_) {
      if ($("cal-status")) $("cal-status").textContent = "Could not load the Islamic calendar. Check the internet and try again.";
    }
  }

  function shift(delta) {
    let month = state.month + delta;
    let year = state.year;
    if (month < 1) { month = 12; year -= 1; }
    if (month > 12) { month = 1; year += 1; }
    loadMonth(month, year);
  }

  async function activate() {
    if (!state.today) {
      try {
        const now = new Date();
        const stamp = `${String(now.getDate()).padStart(2, "0")}-${String(now.getMonth() + 1).padStart(2, "0")}-${now.getFullYear()}`;
        const res = await fetch(`https://api.aladhan.com/v1/gToH?date=${stamp}`);
        const json = await res.json();
        setToday(json.data);
      } catch (_) {
        /* keep defaults */
      }
    }
    renderHead();
    await loadMonth(state.month, state.year);
  }

  function bind() {
    $("cal-prev")?.addEventListener("click", () => shift(-1));
    $("cal-next")?.addEventListener("click", () => shift(1));
    $("cal-this")?.addEventListener("click", () => {
      if (state.today?.hijri) loadMonth(Number(state.today.hijri.month.number), Number(state.today.hijri.year));
    });
  }

  window.AskCalendar = { activate, setToday, loadMonth };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
