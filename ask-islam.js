(() => {
  const LEVELS = [
    { id: "basics", title: "Level 1 · Basics", blurb: "Faith, pillars, Quran, dua, repentance", samples: ["What are the five pillars of Islam?", "How do I make dua?", "توبہ کیسے کریں؟"] },
    { id: "worship", title: "Level 2 · Worship", blurb: "Wudu, salah, fasting, Hajj, Qibla, missed prayers", samples: ["What breaks wudu?", "نماز رہ جائے تو کیا کریں؟", "Which direction is the Qibla?"] },
    { id: "family", title: "Level 3 · Family", blurb: "Parents, marriage, hijab, manners at home", samples: ["What does Islam say about parents?", "ayat shadi ky bary may", "biwi"] },
    { id: "money", title: "Level 4 · Money and Zakat", blurb: "Nisab, gold, savings, business, zakat al-fitr", samples: ["What is the nisab for zakat?", "Is zakat due on gold jewelry?", "Can I give zakat to my brother?"] },
    { id: "daily", title: "Level 5 · Daily life", blurb: "Food, interest, honesty, neighbors", samples: ["Is bank interest haram?", "Is alcohol forbidden in small amounts?", "پڑوسی کے حقوق کیا ہیں؟"] },
    { id: "advanced", title: "Level 6 · Advanced", blurb: "Death, inheritance, fatwa, personal cases", samples: ["What is a fatwa?", "How does Islamic inheritance work?", "What should Muslims do when someone dies?"] },
  ];

  const STOP = new Set("a an the of to for in on at by from with and or is are was were be been being do does did can could should would may might i me my we our you your it its this that these those what who whom whose which when where why how if then than as about into over after before not no yes please tell explain ruling islam islamic haram halal allowed permissible ayah ayat aayat ky kya kia ki ke ka ko se mein may main bary bare baare hai hain nahi nahin".split(" "));
  const SYNONYMS = {
    zakah: "zakat", zakaat: "zakat", zakaah: "zakat",
    salah: "prayer", salat: "prayer", namaz: "prayer",
    sawm: "fasting", roza: "fasting", ramazan: "ramadan",
    wudhu: "wudu", ablution: "wudu",
    jummah: "jumuah", jumma: "jumuah", friday: "jumuah",
    jewellery: "jewelry",
    interest: "riba", usury: "riba",
    songs: "music", song: "music", singing: "music", musical: "music",
    instruments: "music", instrument: "music", nasheed: "music",
    kaaba: "qibla", kaba: "qibla", makkah: "qibla", mecca: "qibla",
    shaadi: "marriage", shadi: "marriage", nikah: "marriage",
    biwi: "wife", zauja: "wife", shohar: "husband",
    talaq: "divorce",
  };

  const HADITH_FILES = [
    { id: "bukhari", name: "Sahih al-Bukhari", file: "hadith-bukhari.min.json", ur: "urd-bukhari" },
    { id: "muslim", name: "Sahih Muslim", file: "hadith-muslim.min.json", ur: "urd-muslim" },
    { id: "abudawud", name: "Sunan Abi Dawud", file: "hadith-abudawud.min.json", ur: "urd-abudawud" },
  ];

  const state = { open: false, busy: false, hadithReady: null, hadiths: [], listenLang: "ur-PK", recognition: null };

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

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function detectLang(question) {
    return window.AskLang?.detect(question) || "en";
  }

  function termsFrom(question) {
    const words = normalize(question).split(" ").filter(Boolean);
    const terms = [];
    const add = (term) => {
      const mapped = SYNONYMS[term] || term;
      if (!mapped || STOP.has(mapped) || window.AskLang?.URDU_STOP?.has(mapped) || mapped.length < 2) return;
      if (!terms.includes(mapped)) terms.push(mapped);
    };
    words.forEach((word) => {
      const expanded = window.AskLang?.expandWord(word) || [SYNONYMS[word] || word];
      expanded.forEach(add);
      add(word);
    });
    if (terms.includes("zakat") && !terms.includes("zakah")) terms.push("zakah");
    if (terms.includes("prayer") && !terms.includes("salah")) terms.push("salah");
    if (terms.includes("wife") && !terms.includes("marriage")) terms.push("marriage");
    if (terms.includes("husband") && !terms.includes("marriage")) terms.push("marriage");
    return terms;
  }

  function scoreText(text, terms) {
    const hay = normalize(text);
    let score = 0;
    terms.forEach((term) => {
      if (hay.includes(term)) score += term.length >= 5 ? 4 : 2;
    });
    return score;
  }

  async function fetchJson(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Request failed");
    return res.json();
  }

  async function loadHadith() {
    if (state.hadithReady) return state.hadithReady;
    state.hadithReady = Promise.all(
      HADITH_FILES.map(async (book) => {
        const rows = await fetchJson(book.file);
        return rows.map((row) => ({ ...row, bookId: book.id, book: book.name, urEdition: book.ur }));
      })
    ).then((groups) => {
      state.hadiths = groups.flat();
      return state.hadiths;
    }).catch(() => {
      state.hadiths = [];
      return state.hadiths;
    });
    return state.hadithReady;
  }

  async function searchQuran(question, terms, lang) {
    const keyTerms = terms.filter((t) => t !== "zakah" && t !== "salah" && t !== "ayah").slice(0, 4).join(" ");
    const queries = [keyTerms || question].filter(Boolean);
    if (terms.includes("zakat")) queries.push("zakah", "zakat");
    if (terms.includes("music")) queries.push("idle speech", "amusement of speech");
    if (terms.includes("qibla")) queries.push("qiblah", "sacred mosque");
    if (terms.includes("marriage") || terms.includes("wife")) queries.push("marriage", "wives", "nikah");
    if (lang === "ur") {
      (window.AskLang?.urduSearchTerms(question) || []).forEach((term) => queries.push(term));
      if (terms.includes("marriage")) queries.push("نکاح", "شادی");
      if (terms.includes("wife")) queries.push("بیوی");
    }
    const seen = new Set();
    const hits = [];
    const searchLang = lang === "ur" ? "ur" : "en";
    for (const q of queries) {
      try {
        const data = await fetchJson(`https://api.quran.com/api/v4/search?q=${encodeURIComponent(q)}&size=8&language=${searchLang}`);
        (data.search?.results || []).forEach((row) => {
          if (!row.verse_key || seen.has(row.verse_key)) return;
          seen.add(row.verse_key);
          const translation = stripHtml(row.translations?.[0]?.text || "");
          const blob = `${row.verse_key} ${translation} ${row.text || ""}`;
          const score = scoreText(blob, terms) + (lang === "ur" ? scoreText(blob, window.AskLang.urduSearchTerms(question)) : 0);
          if (terms.length && score <= 0 && !terms.includes("music") && !terms.includes("qibla") && !terms.includes("marriage")) return;
          hits.push({
            key: row.verse_key,
            arabic: row.text || "",
            translation,
            score: score + 1,
            url: `https://quran.com/${row.verse_key.replace(":", "/")}`,
          });
        });
      } catch (_) {
        /* keep going with other queries */
      }
    }
    hits.sort((a, b) => b.score - a.score);
    return hits.slice(0, 5);
  }

  async function fetchAyat(keys, lang) {
    const translationId = lang === "ur" ? 234 : 20;
    const out = [];
    for (const key of keys || []) {
      try {
        const data = await fetchJson(`https://api.quran.com/api/v4/verses/by_key/${key}?translations=${translationId}&fields=text_uthmani`);
        const verse = data.verse;
        if (!verse) continue;
        out.push({
          key: verse.verse_key,
          arabic: verse.text_uthmani || "",
          translation: stripHtml(verse.translations?.[0]?.text || ""),
          url: `https://quran.com/${String(verse.verse_key).replace(":", "/")}`,
        });
      } catch (_) {
        /* skip missing verse */
      }
    }
    return out;
  }

  function findHadith(bookId, number) {
    return state.hadiths.find((row) => row.bookId === bookId && Number(row.n) === Number(number));
  }

  async function urduHadithText(row) {
    if (!row?.urEdition) return "";
    try {
      const data = await fetchJson(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${row.urEdition}/${row.n}.json`);
      return data.hadiths?.[0]?.text || "";
    } catch (_) {
      return "";
    }
  }

  async function searchHadith(terms, preferred, lang) {
    await loadHadith();
    const picked = [];
    const seen = new Set();
    (preferred || []).forEach((ref) => {
      const row = findHadith(ref.book, ref.n);
      if (!row) return;
      const id = `${row.bookId}-${row.n}`;
      if (seen.has(id)) return;
      seen.add(id);
      picked.push(row);
    });
    const ranked = state.hadiths
      .map((row) => ({ row, score: scoreText(row.t, terms) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || a.row.t.length - b.row.t.length);
    ranked.forEach((item) => {
      const id = `${item.row.bookId}-${item.row.n}`;
      if (seen.has(id) || picked.length >= 5) return;
      seen.add(id);
      picked.push(item.row);
    });
    const rows = picked.slice(0, 5);
    const urduTexts = lang === "ur" ? await Promise.all(rows.map((row) => urduHadithText(row))) : [];
    return rows.map((row, index) => ({
      book: row.book,
      number: row.n,
      text: (lang === "ur" && urduTexts[index]) ? urduTexts[index] : row.t,
      grade: row.g || "",
      url: row.bookId === "bukhari"
        ? `https://sunnah.com/bukhari:${row.n}`
        : row.bookId === "muslim"
          ? `https://sunnah.com/muslim:${row.n}`
          : `https://sunnah.com/abudawud:${row.n}`,
    }));
  }

  function searchFatwa(question, terms) {
    const bank = window.AskFatwas || [];
    return bank
      .map((item) => {
        const tags = (item.tags || []).join(" ");
        const blob = `${item.q} ${tags}`;
        let score = scoreText(blob, terms) * 2 + scoreText(item.a, terms);
        const titleHits = terms.filter((term) => normalize(item.q).includes(term)).length;
        score += titleHits * 8;
        if (normalize(item.q) === normalize(question)) score += 12;
        const matched = terms.filter((term) => normalize(`${blob} ${item.a}`).includes(term));
        return { item, score, matched: matched.length };
      })
      .filter((row) => row.matched > 0 && row.score >= 4)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((row) => row.item);
  }

  function excerpt(text, max) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    return clean.length > max ? `${clean.slice(0, max).trim()}…` : clean;
  }

  function fatwaCopy(item, lang) {
    if (lang !== "ur") return { q: item.q, a: item.a };
    const ur = window.AskFatwasUr?.[item.id];
    return { q: ur?.q || item.q, a: ur?.a || item.a };
  }

  function renderAyat(list, lang) {
    if (!list.length) return `<p class="empty">${escapeHtml(window.AskLang.t(lang, "noAyah"))}</p>`;
    return list.map((item) => `
      <article class="source">
        <p class="kicker">${escapeHtml(window.AskLang.t(lang, "ayah"))} ${escapeHtml(item.key)}</p>
        <p class="ar" dir="rtl">${escapeHtml(item.arabic)}</p>
        <p class="${lang === "ur" ? "ur" : ""}" ${lang === "ur" ? 'dir="rtl"' : ""}>${escapeHtml(item.translation)}</p>
        <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener">${escapeHtml(window.AskLang.t(lang, "readQuran"))}</a>
      </article>
    `).join("");
  }

  function renderHadith(list, lang) {
    if (!list.length) return `<p class="empty">${escapeHtml(window.AskLang.t(lang, "noHadith"))}</p>`;
    return list.map((item) => `
      <article class="source">
        <p class="kicker">${escapeHtml(item.book)} ${escapeHtml(item.number)}${item.grade ? ` · ${escapeHtml(item.grade)}` : ""}</p>
        <p class="${lang === "ur" ? "ur" : ""}" ${lang === "ur" ? 'dir="rtl"' : ""}>${escapeHtml(excerpt(item.text, 620))}</p>
        <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener">${escapeHtml(window.AskLang.t(lang, "readHadith"))}</a>
      </article>
    `).join("");
  }

  function renderFatwa(list, question, lang) {
    const searchUrl = lang === "ur"
      ? `https://islamqa.info/ur/search?q=${encodeURIComponent(question)}`
      : `https://islamqa.info/en/search?q=${encodeURIComponent(question)}&search_engine=internal&type=answer`;
    const cards = list.map((item) => {
      const copy = fatwaCopy(item, lang);
      return `
      <article class="source">
        <p class="kicker">${escapeHtml(window.AskLang.t(lang, "fatwa"))} · ${escapeHtml(item.source)}</p>
        <h4 class="${lang === "ur" ? "ur" : ""}" ${lang === "ur" ? 'dir="rtl"' : ""}>${escapeHtml(copy.q)}</h4>
        <p class="${lang === "ur" ? "ur" : ""}" ${lang === "ur" ? 'dir="rtl"' : ""}>${escapeHtml(copy.a)}</p>
        <a href="${escapeHtml(item.url)}" target="_blank" rel="noopener">${escapeHtml(window.AskLang.t(lang, "openFatwa"))}</a>
      </article>`;
    }).join("");
    return `${cards || `<p class="empty">${escapeHtml(window.AskLang.t(lang, "noFatwa"))}</p>`}
      <p class="more"><a href="${escapeHtml(searchUrl)}" target="_blank" rel="noopener">${escapeHtml(window.AskLang.t(lang, "moreFatwa"))}</a></p>`;
  }

  function addMessage(html, who) {
    const log = $("ask-log");
    if (!log) return;
    const bubble = document.createElement("div");
    bubble.className = `msg ${who}`;
    bubble.innerHTML = html;
    log.appendChild(bubble);
    log.scrollTop = log.scrollHeight;
  }

  async function answerQuestion(question) {
    const q = String(question || "").trim();
    if (!q || state.busy) return;
    const lang = detectLang(q);
    state.busy = true;
    openChat();
    addMessage(`<p class="${lang === "ur" ? "ur" : ""}" ${lang === "ur" ? 'dir="rtl"' : ""}>${escapeHtml(q)}</p>`, "user");
    addMessage(`<p>${escapeHtml(window.AskLang.t(lang, "searching"))}</p>`, "bot");
    const pending = $("ask-log")?.lastElementChild;
    const terms = termsFrom(q);
    try {
      const fatwas = searchFatwa(q, terms);
      const preferredHadith = (fatwas[0]?.hadith || []).concat(fatwas[1]?.hadith || []);
      const preferredAyat = [...new Set((fatwas[0]?.ayat || []).concat(fatwas[1]?.ayat || []))];
      const [liveAyat, citedAyat, hadith] = await Promise.all([
        searchQuran(q, terms, lang),
        fetchAyat(preferredAyat.slice(0, 4), lang),
        searchHadith(terms, preferredHadith, lang),
      ]);
      const ayatMap = new Map();
      citedAyat.forEach((item) => {
        if (item?.key && !ayatMap.has(item.key)) ayatMap.set(item.key, item);
      });
      liveAyat.forEach((item) => {
        if (!item?.key || ayatMap.has(item.key)) return;
        const matched = scoreText(`${item.translation} ${item.arabic}`, terms);
        if (terms.length && matched <= 0 && citedAyat.length && !terms.includes("marriage")) return;
        ayatMap.set(item.key, item);
      });
      const ayatKeys = [...ayatMap.keys()].slice(0, 5);
      const ayat = await fetchAyat(ayatKeys, lang);
      const lead = fatwas[0]
        ? fatwaCopy(fatwas[0], lang).a
        : window.AskLang.t(lang, "fallback");
      if (pending) {
        pending.innerHTML = `
          <p class="lead ${lang === "ur" ? "ur" : ""}" ${lang === "ur" ? 'dir="rtl"' : ""}>${escapeHtml(lead)}</p>
          <p class="note">${escapeHtml(window.AskLang.t(lang, "note"))}</p>
          <h3>${escapeHtml(window.AskLang.t(lang, "ayat"))}</h3>
          ${renderAyat(ayat, lang)}
          <h3>${escapeHtml(window.AskLang.t(lang, "hadith"))}</h3>
          ${renderHadith(hadith, lang)}
          <h3>${escapeHtml(window.AskLang.t(lang, "fatwa"))}</h3>
          ${renderFatwa(fatwas, q, lang)}
        `;
      }
    } catch (_) {
      if (pending) pending.innerHTML = `<p>${escapeHtml(window.AskLang.t(lang, "failed"))}</p>`;
    }
    state.busy = false;
    $("ask-log").scrollTop = $("ask-log").scrollHeight;
  }

  function renderLevels() {
    const grid = $("ask-levels");
    if (!grid) return;
    grid.innerHTML = LEVELS.map((level) => `
      <article class="level">
        <h3>${escapeHtml(level.title)}</h3>
        <p>${escapeHtml(level.blurb)}</p>
        <div class="samples">
          ${level.samples.map((sample) => `<button type="button" class="chip" data-ask="${escapeHtml(sample)}">${escapeHtml(sample)}</button>`).join("")}
        </div>
      </article>
    `).join("");
    grid.querySelectorAll("[data-ask]").forEach((btn) => {
      btn.addEventListener("click", () => answerQuestion(btn.dataset.ask));
    });
  }

  function openChat() {
    state.open = true;
    $("ask-chat")?.classList.add("open");
    $("ask-fab")?.setAttribute("aria-expanded", "true");
    $("ask-input")?.focus();
  }

  function closeChat() {
    state.open = false;
    $("ask-chat")?.classList.remove("open");
    $("ask-fab")?.setAttribute("aria-expanded", "false");
  }

  function setListenStatus(text) {
    if ($("voice-status")) $("voice-status").textContent = text || "";
    if ($("chat-voice-status")) $("chat-voice-status").textContent = text || "";
  }

  function startListen(targetId, langCode) {
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const lang = langCode === "en-US" ? "en" : "ur";
    if (!Rec) {
      setListenStatus(window.AskLang.t(lang, "noMic"));
      return;
    }
    if (state.recognition) {
      try { state.recognition.stop(); } catch (_) { /* ignore */ }
    }
    const recognition = new Rec();
    state.recognition = recognition;
    state.listenLang = langCode;
    recognition.lang = langCode;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setListenStatus(window.AskLang.t(lang, lang === "ur" ? "listenUr" : "listenEn"));
    recognition.onresult = (event) => {
      const said = event.results?.[0]?.[0]?.transcript || "";
      setListenStatus("");
      if ($(targetId)) $(targetId).value = said;
      if (said) answerQuestion(said);
    };
    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") setListenStatus(window.AskLang.t(lang, "micDenied"));
      else if (event.error === "no-speech") setListenStatus(lang === "ur" ? "کوئی آواز نہیں سنی گئی۔ دوبارہ کوشش کریں۔" : "No speech was heard. Try again.");
      else setListenStatus(window.AskLang.t(lang, "noMic"));
    };
    recognition.onend = () => {
      if ($("voice-status")?.textContent?.includes("Listening") || $("voice-status")?.textContent?.includes("سن")) {
        setListenStatus("");
      }
    };
    try {
      recognition.start();
    } catch (_) {
      setListenStatus(window.AskLang.t(lang, "noMic"));
    }
  }

  function open() {
    renderLevels();
    loadHadith();
    if (!$("ask-log")?.children.length) {
      addMessage(`<p>${escapeHtml(window.AskLang.t("en", "welcome"))}</p>`, "bot");
    }
  }

  function bind() {
    $("ask-fab")?.addEventListener("click", () => {
      if (state.open) closeChat();
      else openChat();
    });
    $("ask-close")?.addEventListener("click", closeChat);
    $("ask-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = $("ask-input");
      const value = input?.value || "";
      if (input) input.value = "";
      answerQuestion(value);
    });
    $("ask-page-form")?.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = $("ask-page-input");
      const value = input?.value || "";
      if (input) input.value = "";
      answerQuestion(value);
    });
    $("btn-listen-ur")?.addEventListener("click", () => startListen("ask-page-input", "ur-PK"));
    $("btn-listen-en")?.addEventListener("click", () => startListen("ask-page-input", "en-US"));
    $("btn-chat-listen-ur")?.addEventListener("click", () => startListen("ask-input", "ur-PK"));
    $("btn-chat-listen-en")?.addEventListener("click", () => startListen("ask-input", "en-US"));
  }

  window.AskIslam = { open, answerQuestion, bind, startListen };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
