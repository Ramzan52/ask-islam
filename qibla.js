(() => {
  const KAABA = { lat: 21.422487, lng: 39.826206 };

  const state = {
    lat: null,
    lng: null,
    label: "",
    qibla: null,
    heading: null,
    compassOn: false,
  };

  function $(id) { return document.getElementById(id); }

  function toRad(deg) { return (deg * Math.PI) / 180; }
  function toDeg(rad) { return (rad * 180) / Math.PI; }

  function cities() {
    return window.AskCities || [];
  }

  function qiblaBearing(lat, lng) {
    const φ1 = toRad(lat);
    const φ2 = toRad(KAABA.lat);
    const Δλ = toRad(KAABA.lng - lng);
    const y = Math.sin(Δλ);
    const x = Math.cos(φ1) * Math.tan(φ2) - Math.sin(φ1) * Math.cos(Δλ);
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
  }

  function distanceKm(lat, lng) {
    const R = 6371;
    const dLat = toRad(KAABA.lat - lat);
    const dLng = toRad(KAABA.lng - lng);
    const a = Math.sin(dLat / 2) ** 2
      + Math.cos(toRad(lat)) * Math.cos(toRad(KAABA.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  function compassPoint(deg) {
    const dirs = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
    return dirs[Math.round(deg / 45) % 8];
  }

  function shortestTurn(from, to) {
    return ((to - from + 540) % 360) - 180;
  }

  function fillCities() {
    const select = $("city-select");
    if (!select || select.options.length > 1) return;
    cities().forEach((city) => {
      const option = document.createElement("option");
      option.value = city.name;
      option.textContent = city.name;
      select.appendChild(option);
    });
  }

  function currentPlace() {
    const saved = window.AskPlace?.load();
    const city = cities().find((item) => item.name === saved?.name) || cities()[0];
    return {
      name: saved?.name || city?.name || "Karachi",
      country: saved?.country || city?.country || "Pakistan",
      lat: saved?.lat ?? city?.lat,
      lng: saved?.lng ?? city?.lng,
      method: saved?.method ?? city?.method ?? 1,
      school: saved?.school ?? city?.school ?? 1,
    };
  }

  function remember(lat, lng, label, extra) {
    const city = cities().find((item) => item.name === label);
    const prev = currentPlace();
    window.AskPlace?.save({
      name: label,
      country: extra?.country || city?.country || prev.country || "",
      lat,
      lng,
      method: extra?.method ?? city?.method ?? prev.method,
      school: extra?.school ?? city?.school ?? prev.school,
    });
  }

  function setLocation(lat, lng, label, persist) {
    state.lat = lat;
    state.lng = lng;
    state.label = label;
    state.qibla = qiblaBearing(lat, lng);
    const select = $("city-select");
    if (select && label) {
      if (![...select.options].some((option) => option.value === label) && label !== "Your location") {
        const option = document.createElement("option");
        option.value = label;
        option.textContent = label;
        select.appendChild(option);
      }
      if ([...select.options].some((option) => option.value === label)) select.value = label;
    }
    render();
    if (persist) remember(lat, lng, label);
  }

  function render() {
    const ring = $("compass-ring");
    const kaaba = $("kaaba-mark");
    const needle = $("qibla-needle");
    const degEl = $("qibla-deg");
    const turnEl = $("qibla-turn");
    const metaEl = $("qibla-meta");
    if (state.qibla == null) return;

    const heading = state.heading;
    const qibla = state.qibla;
    if (ring) ring.style.transform = heading == null ? "rotate(0deg)" : `rotate(${-heading}deg)`;
    if (kaaba) kaaba.style.transform = `translate(-50%, -50%) rotate(${qibla}deg) translateY(-108px) rotate(${-qibla}deg)`;
    if (needle) needle.style.transform = `translate(-50%, -100%) rotate(${qibla}deg)`;

    degEl.textContent = `${qibla.toFixed(1)}°`;
    if (heading == null) {
      turnEl.textContent = `Face ${compassPoint(qibla)} · ${qibla.toFixed(1)}° from north`;
    } else {
      const turn = shortestTurn(heading, qibla);
      if (Math.abs(turn) < 8) turnEl.textContent = "You are facing the Qibla.";
      else if (turn > 0) turnEl.textContent = `Turn right ${Math.abs(turn).toFixed(0)}° to face the Qibla.`;
      else turnEl.textContent = `Turn left ${Math.abs(turn).toFixed(0)}° to face the Qibla.`;
    }

    const km = distanceKm(state.lat, state.lng);
    metaEl.textContent = `${state.label} · ${state.lat.toFixed(4)}, ${state.lng.toFixed(4)} · ${Math.round(km).toLocaleString()} km to the Kaaba`;
  }

  function locate() {
    const turnEl = $("qibla-turn");
    if (!navigator.geolocation) {
      turnEl.textContent = "This browser cannot share location. Choose a city instead.";
      return;
    }
    turnEl.textContent = "Finding your location…";
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation(pos.coords.latitude, pos.coords.longitude, "Your location", true),
      () => {
        turnEl.textContent = "Location permission was denied. Choose a city instead.";
        const place = currentPlace();
        if (place.lat != null) setLocation(place.lat, place.lng, place.name, false);
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }

  function onOrientation(event) {
    let heading = null;
    if (typeof event.webkitCompassHeading === "number") heading = event.webkitCompassHeading;
    else if (event.absolute && typeof event.alpha === "number") heading = (360 - event.alpha) % 360;
    else if (typeof event.alpha === "number") heading = (360 - event.alpha) % 360;
    if (heading == null || Number.isNaN(heading)) return;
    state.heading = heading;
    state.compassOn = true;
    render();
  }

  async function enableCompass() {
    const hint = $("qibla-hint");
    try {
      if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
        const result = await DeviceOrientationEvent.requestPermission();
        if (result !== "granted") {
          hint.textContent = "Compass permission was denied. The Qibla angle from north is still shown.";
          return;
        }
      }
      window.addEventListener("deviceorientationabsolute", onOrientation, true);
      window.addEventListener("deviceorientation", onOrientation, true);
      hint.textContent = "Compass is on. Hold the phone flat and turn until the Kaaba marker is at the top.";
      window.setTimeout(() => {
        if (state.heading == null) {
          hint.textContent = "No compass reading on this device. Use the degree reading from north.";
        }
      }, 1800);
    } catch (_) {
      hint.textContent = "Compass is not available on this device. Use the degree reading from north.";
    }
  }

  function applyCity(name) {
    const city = cities().find((item) => item.name === name);
    if (city) {
      setLocation(city.lat, city.lng, city.name, true);
      return;
    }
    const saved = window.AskPlace?.load();
    if (saved?.name === name && saved.lat != null) setLocation(saved.lat, saved.lng, saved.name, false);
  }

  function applyPlace(place) {
    if (!place || place.lat == null) return;
    remember(place.lat, place.lng, place.name, place);
    setLocation(place.lat, place.lng, place.name, false);
  }

  function bind() {
    fillCities();
    $("btn-locate")?.addEventListener("click", locate);
    $("btn-compass")?.addEventListener("click", enableCompass);
    $("city-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      applyCity($("city-select")?.value);
    });
    $("city-select")?.addEventListener("change", () => applyCity($("city-select").value));
    window.addEventListener("ask-place", (event) => {
      const place = event.detail;
      if (!place || place.lat == null) return;
      if (state.lat === place.lat && state.lng === place.lng && state.label === place.name) return;
      setLocation(place.lat, place.lng, place.name, false);
    });
  }

  function activate() {
    fillCities();
    if (state.qibla != null) return;
    const place = currentPlace();
    if (place.lat != null) setLocation(place.lat, place.lng, place.name, false);
    else locate();
  }

  window.AskQibla = { activate, locate, qiblaBearing, applyPlace };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
