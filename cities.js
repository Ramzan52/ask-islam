window.AskCities = [
  { name: "Karachi", country: "Pakistan", lat: 24.8607, lng: 67.0011, method: 1, school: 1 },
  { name: "Lahore", country: "Pakistan", lat: 31.5204, lng: 74.3587, method: 1, school: 1 },
  { name: "Islamabad", country: "Pakistan", lat: 33.6844, lng: 73.0479, method: 1, school: 1 },
  { name: "Rawalpindi", country: "Pakistan", lat: 33.5651, lng: 73.0169, method: 1, school: 1 },
  { name: "Faisalabad", country: "Pakistan", lat: 31.4504, lng: 73.135, method: 1, school: 1 },
  { name: "Multan", country: "Pakistan", lat: 30.1575, lng: 71.5249, method: 1, school: 1 },
  { name: "Peshawar", country: "Pakistan", lat: 34.0151, lng: 71.5249, method: 1, school: 1 },
  { name: "Quetta", country: "Pakistan", lat: 30.1798, lng: 66.975, method: 1, school: 1 },
  { name: "Sharjah", country: "United Arab Emirates", lat: 25.3463, lng: 55.4209, method: 8, school: 0 },
  { name: "Dubai", country: "United Arab Emirates", lat: 25.2048, lng: 55.2708, method: 8, school: 0 },
  { name: "Abu Dhabi", country: "United Arab Emirates", lat: 24.4539, lng: 54.3773, method: 8, school: 0 },
  { name: "Makkah", country: "Saudi Arabia", lat: 21.3891, lng: 39.8579, method: 4, school: 0 },
  { name: "Madinah", country: "Saudi Arabia", lat: 24.5247, lng: 39.5692, method: 4, school: 0 },
  { name: "London", country: "United Kingdom", lat: 51.5074, lng: -0.1278, method: 3, school: 0 },
  { name: "New York", country: "United States", lat: 40.7128, lng: -74.006, method: 2, school: 0 },
  { name: "Toronto", country: "Canada", lat: 43.6532, lng: -79.3832, method: 2, school: 0 },
  { name: "Sydney", country: "Australia", lat: -33.8688, lng: 151.2093, method: 3, school: 0 },
];

window.AskGeo = {
  methodFor(country, code) {
    const key = String(code || country || "").toUpperCase();
    const name = String(country || "").toLowerCase();
    if (key === "PK" || name.includes("pakistan")) return { method: 1, school: 1 };
    if (key === "SA" || name.includes("saudi")) return { method: 4, school: 0 };
    if (["AE", "QA", "KW", "BH", "OM"].includes(key) || /emirates|qatar|kuwait|bahrain|oman/.test(name)) return { method: 8, school: 0 };
    if (["US", "CA"].includes(key) || /united states|canada/.test(name)) return { method: 2, school: 0 };
    if (key === "EG" || name.includes("egypt")) return { method: 5, school: 0 };
    return { method: 3, school: 0 };
  },
  async search(query) {
    const q = String(query || "").trim();
    if (q.length < 2) return [];
    const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`);
    if (!res.ok) throw new Error("City search failed");
    const json = await res.json();
    return (json.results || []).map((row) => {
      const rule = this.methodFor(row.country, row.country_code);
      return {
        name: row.name,
        country: row.country || "",
        lat: row.latitude,
        lng: row.longitude,
        method: rule.method,
        school: rule.school,
        label: `${row.name}${row.admin1 ? `, ${row.admin1}` : ""}${row.country ? `, ${row.country}` : ""}`,
      };
    });
  },
};

window.AskPlace = {
  key: "ask-islam-place-v1",
  load() {
    try {
      return JSON.parse(localStorage.getItem(this.key) || "null");
    } catch (_) {
      return null;
    }
  },
  save(place) {
    localStorage.setItem(this.key, JSON.stringify(place));
    window.dispatchEvent(new CustomEvent("ask-place", { detail: place }));
  },
};
