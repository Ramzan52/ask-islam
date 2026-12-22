(() => {
  const KEY = "ask-islam-zakat-v1";
  const GOLD_NISAB = 85;
  const SILVER_NISAB = 595;
  const RATE = 0.025;

  const fields = [
    "zakat-currency",
    "zakat-gold-g",
    "zakat-gold-price",
    "zakat-silver-g",
    "zakat-silver-price",
    "zakat-cash",
    "zakat-business",
    "zakat-owed",
    "zakat-other",
    "zakat-debts",
    "zakat-nisab",
    "zakat-year",
  ];

  function $(id) { return document.getElementById(id); }

  function num(id) {
    const value = Number($(id)?.value);
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  function money(value, currency) {
    return `${currency} ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }

  function save() {
    const data = {};
    fields.forEach((id) => {
      const el = $(id);
      if (!el) return;
      data[id] = el.type === "checkbox" ? el.checked : el.value;
    });
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!data) return;
      fields.forEach((id) => {
        const el = $(id);
        if (!el || data[id] == null) return;
        if (el.type === "checkbox") el.checked = Boolean(data[id]);
        else el.value = data[id];
      });
    } catch (_) {
      /* keep defaults */
    }
  }

  function calculate() {
    const currency = $("zakat-currency")?.value || "PKR";
    const goldValue = num("zakat-gold-g") * num("zakat-gold-price");
    const silverValue = num("zakat-silver-g") * num("zakat-silver-price");
    const assets = goldValue + silverValue + num("zakat-cash") + num("zakat-business") + num("zakat-owed") + num("zakat-other");
    const debts = num("zakat-debts");
    const net = Math.max(0, assets - debts);
    const basis = $("zakat-nisab")?.value || "silver";
    const nisab = basis === "gold"
      ? GOLD_NISAB * num("zakat-gold-price")
      : SILVER_NISAB * num("zakat-silver-price");
    const yearHeld = Boolean($("zakat-year")?.checked);
    const priceReady = basis === "gold" ? num("zakat-gold-price") > 0 : num("zakat-silver-price") > 0;
    const eligible = priceReady && yearHeld && net >= nisab && nisab > 0;
    const due = eligible ? net * RATE : 0;

    if ($("zakat-gold-value")) $("zakat-gold-value").textContent = money(goldValue, currency);
    if ($("zakat-silver-value")) $("zakat-silver-value").textContent = money(silverValue, currency);
    if ($("zakat-assets")) $("zakat-assets").textContent = money(assets, currency);
    if ($("zakat-net")) $("zakat-net").textContent = money(net, currency);
    if ($("zakat-nisab-value")) {
      $("zakat-nisab-value").textContent = priceReady
        ? `${money(nisab, currency)} · ${basis === "gold" ? "85g gold" : "595g silver"}`
        : "Enter the gold or silver price for the chosen nisab.";
    }
    if ($("zakat-status")) {
      if (!priceReady) $("zakat-status").textContent = "Add today’s gold or silver price to find nisab.";
      else if (!yearHeld) $("zakat-status").textContent = "Zakat is due after wealth stays at nisab for one lunar year.";
      else if (net < nisab) $("zakat-status").textContent = "Net wealth is below nisab, so zakat is not due.";
      else $("zakat-status").textContent = "Nisab is reached. Zakat is 2.5% of net zakatable wealth.";
    }
    const dueEl = $("zakat-due");
    if (dueEl) {
      dueEl.textContent = money(due, currency);
      dueEl.classList.remove("pop");
      void dueEl.offsetWidth;
      dueEl.classList.add("pop");
    }
    $("zakat-result")?.classList.toggle("due", eligible);
    save();
  }

  function bind() {
    load();
    if ($("zakat-currency") && !$("zakat-currency").value) $("zakat-currency").value = "PKR";
    fields.forEach((id) => {
      $(id)?.addEventListener("input", calculate);
      $(id)?.addEventListener("change", calculate);
    });
    $("zakat-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      calculate();
    });
    ["fitr-people", "fitr-amount", "zakat-currency"].forEach((id) => {
      $(id)?.addEventListener("input", fitr);
      $(id)?.addEventListener("change", fitr);
    });
    $("zakat-reset")?.addEventListener("click", () => {
      $("zakat-form")?.reset();
      if ($("zakat-currency")) $("zakat-currency").value = "PKR";
      if ($("zakat-nisab")) $("zakat-nisab").value = "silver";
      if ($("zakat-year")) $("zakat-year").checked = true;
      calculate();
    });
    calculate();
    fitr();
  }

  function fitr() {
    const people = Math.max(0, Number($("fitr-people")?.value) || 0);
    const amount = Math.max(0, Number($("fitr-amount")?.value) || 0);
    const currency = $("zakat-currency")?.value || "PKR";
    if ($("fitr-due")) $("fitr-due").textContent = `${currency} ${(people * amount).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
  }

  window.AskZakat = { calculate, activate: () => { calculate(); fitr(); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
