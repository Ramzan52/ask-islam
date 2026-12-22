(() => {
  const PRAYERS = [
    { key: "Fajr", label: "Fajr" },
    { key: "Sunrise", label: "Sunrise" },
    { key: "Dhuhr", label: "Dhuhr" },
    { key: "Asr", label: "Asr" },
    { key: "Maghrib", label: "Maghrib" },
    { key: "Isha", label: "Isha" },
  ];
  const METHODS = [
    { id: 1, name: "Karachi" },
    { id: 2, name: "ISNA" },
    { id: 3, name: "Muslim World League" },
    { id: 4, name: "Umm al-Qura" },
    { id: 5, name: "Egyptian" },
    { id: 8, name: "Gulf" },
  ];

  const state = {
    place: null,
    data: null,
    timer: null,
  };

  function $(id) { return document.getElementById(id); }

  function fillSelect(id, items, valueKey, labelKey) {
    const select = $(id);
    if (!select) return;
    select.innerHTML = items.map((item) => `<option value="${item[valueKey]}">${item[labelKey]}</option>`).join("");
  }

  function defaultPlace() {
    const saved = window.AskPlace.load();
    if (saved?.name) return saved;
    const city = window.AskCities[0];
    return { name: city.name, country: city.country, lat: city.lat, lng: city.lng, method: city.method, school: city.school };
  }

  function cityByName(name) {
    return window.AskCities.find((city) => city.name === name);
  }

  function cleanTime(value) {
    return String(value || "").split(" ")[0];
  }

  function minutesOf(value) {
    const [h, m] = cleanTime(value).split(":").map(Number);
    return h * 60 + m;
  }

  function nowInZone(timeZone) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());
    const hour = Number(parts.find((part) => part.type === "hour")?.value || 0);
    const minute = Number(parts.find((part) => part.type === "minute")?.value || 0);
    return hour * 60 + minute;
  }

  function nextPrayer(timings, timeZone) {
    const now = nowInZone(timeZone);
    const upcoming = PRAYERS.filter((item) => item.key !== "Sunrise")
      .map((item) => ({ ...item, mins: minutesOf(timings[item.key]) }))
      .find((item) => item.mins > now);
    if (upcoming) {
      return { ...upcoming, wait: upcoming.mins - now, tomorrow: false };
    }
    const fajr = minutesOf(timings.Fajr);
    return { key: "Fajr", label: "Fajr", mins: fajr, wait: 24 * 60 - now + fajr, tomorrow: true };
  }

  function formatWait(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h <= 0) return `${m} min`;
    return `${h} hr ${m} min`;
  }

  async function fetchTimings(place) {
    const method = place.method ?? 1;
    const school = place.school ?? 0;
    const url = place.lat != null
      ? `https://api.aladhan.com/v1/timings?latitude=${place.lat}&longitude=${place.lng}&method=${method}&school=${school}`
      : `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(place.name)}&country=${encodeURIComponent(place.country)}&method=${method}&school=${school}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Prayer times failed");
    const json = await res.json();
    return json.data;
  }

  function renderToday(data, place) {
    const hijri = data.date.hijri;
    const greg = data.date.gregorian;
    const next = nextPrayer(data.timings, data.meta.timezone);
    const holiday = (hijri.holidays || [])[0] || "";
    if ($("today-hijri")) $("today-hijri").textContent = `${hijri.day} ${hijri.month.en} ${hijri.year} AH`;
    if ($("today-greg")) $("today-greg").textContent = `${greg.weekday.en}, ${greg.day} ${greg.month.en} ${greg.year}`;
    if ($("today-next")) $("today-next").textContent = `Next: ${next.label} in ${formatWait(next.wait)} · ${place.name}`;
    if ($("today-holiday")) $("today-holiday").textContent = holiday;
  }

  function renderNamaz() {
    const data = state.data;
    const place = state.place;
    if (!data || !place) return;
    const next = nextPrayer(data.timings, data.meta.timezone);
    $("namaz-city-label").textContent = `${place.name}${place.country ? `, ${place.country}` : ""}`;
    $("namaz-next").textContent = `${next.label} in ${formatWait(next.wait)}${next.tomorrow ? " · tomorrow" : ""}`;
    $("namaz-sehri").textContent = cleanTime(data.timings.Imsak || data.timings.Fajr);
    $("namaz-iftar").textContent = cleanTime(data.timings.Maghrib);
    $("namaz-method").textContent = data.meta.method?.name || "";
    $("namaz-list").innerHTML = PRAYERS.map((item) => {
      const active = item.key === next.key ? " active" : "";
      return `<article class="prayer-card${active}"><p>${item.label}</p><strong>${cleanTime(data.timings[item.key])}</strong></article>`;
    }).join("");
  }

  async function load(place) {
    state.place = place;
    window.AskPlace.save(place);
    if ($("namaz-status")) $("namaz-status").textContent = "Loading prayer times…";
    try {
      state.data = await fetchTimings(place);
      renderToday(state.data, place);
      renderNamaz();
      if ($("namaz-status")) $("namaz-status").textContent = "";
      window.AskCalendar?.setToday(state.data.date);
    } catch (_) {
      if ($("namaz-status")) $("namaz-status").textContent = "Could not load prayer times. Check the internet and try again.";
    }
  }

  function ensureCityOption(select, place) {
    if (!select || !place?.name) return;
    if (![...select.options].some((option) => option.value === place.name)) {
      const option = document.createElement("option");
      option.value = place.name;
      option.textContent = place.country ? `${place.name}, ${place.country}` : place.name;
      select.appendChild(option);
    }
    select.value = place.name;
  }

  function applyPlace(place) {
    if (!place) return;
    ensureCityOption($("namaz-city-select"), place);
    ensureCityOption($("city-select"), place);
    if ($("namaz-method-select") && place.method != null) $("namaz-method-select").value = String(place.method);
    if ($("namaz-school-select") && place.school != null) $("namaz-school-select").value = String(place.school);
    load(place);
  }

  function applyCity(name) {
    const city = cityByName(name);
    if (city) {
      applyPlace({ name: city.name, country: city.country, lat: city.lat, lng: city.lng, method: city.method, school: city.school });
      return;
    }
    if (state.place?.name === name) applyPlace(state.place);
  }

  function applySettings() {
    const method = Number($("namaz-method-select")?.value ?? 1);
    const school = Number($("namaz-school-select")?.value ?? 0);
    const place = state.place || defaultPlace();
    if (place.lat != null) {
      load({ ...place, method, school });
      return;
    }
    applyCity($("namaz-city-select")?.value);
  }

  async function searchWorldCity(inputId, resultsId) {
    const query = $(inputId)?.value || "";
    const box = $(resultsId);
    if (!box) return;
    box.innerHTML = `<p class="hint">Searching cities…</p>`;
    try {
      const rows = await window.AskGeo.search(query);
      if (!rows.length) {
        box.innerHTML = `<p class="hint">No city found. Try the city and country, such as Istanbul Turkey.</p>`;
        return;
      }
      box.innerHTML = rows.map((row, index) => `<button type="button" class="city-hit" data-city-index="${index}">${row.label}</button>`).join("");
      box.querySelectorAll("[data-city-index]").forEach((btn) => {
        btn.addEventListener("click", () => {
          applyPlace(rows[Number(btn.dataset.cityIndex)]);
          box.innerHTML = "";
          if ($(inputId)) $(inputId).value = "";
        });
      });
    } catch (_) {
      box.innerHTML = `<p class="hint">City search failed. Check the internet and try again.</p>`;
    }
  }

  function bind() {
    fillSelect("namaz-city-select", window.AskCities, "name", "name");
    fillSelect("namaz-method-select", METHODS, "id", "name");
    const place = defaultPlace();
    ensureCityOption($("namaz-city-select"), place);
    if ($("namaz-method-select")) $("namaz-method-select").value = String(place.method ?? 1);
    if ($("namaz-school-select")) $("namaz-school-select").value = String(place.school ?? 0);

    $("namaz-city-select")?.addEventListener("change", () => applyCity($("namaz-city-select").value));
    $("namaz-method-select")?.addEventListener("change", applySettings);
    $("namaz-school-select")?.addEventListener("change", applySettings);
    $("namaz-city-search")?.addEventListener("submit", (event) => {
      event.preventDefault();
      searchWorldCity("namaz-city-query", "namaz-city-results");
    });
    $("qibla-city-search")?.addEventListener("submit", (event) => {
      event.preventDefault();
      searchWorldCity("qibla-city-query", "qibla-city-results");
    });
    $("today-card")?.addEventListener("click", () => window.AskApp?.show("namaz"));

    window.addEventListener("ask-place", (event) => {
      const place = event.detail;
      if (!place || (state.place && place.name === state.place.name && place.lat === state.place.lat && place.method === state.place.method && place.school === state.place.school)) return;
      state.place = place;
      ensureCityOption($("namaz-city-select"), place);
      if ($("namaz-method-select") && place.method != null) $("namaz-method-select").value = String(place.method);
      if ($("namaz-school-select") && place.school != null) $("namaz-school-select").value = String(place.school);
      load(place);
    });

    load(place);
    state.timer = window.setInterval(() => {
      if (state.data && state.place) {
        renderToday(state.data, state.place);
        renderNamaz();
      }
    }, 30000);
  }

  window.AskPrayer = {
    load,
    applyCity,
    applyPlace,
    activate: () => state.data && renderNamaz(),
    snapshot: () => state.data,
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
