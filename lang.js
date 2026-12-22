(() => {
  const ROMAN = {
    biwi: ["wife", "marriage"],
    biwiyan: ["wife", "marriage"],
    zauja: ["wife", "marriage"],
    shohar: ["husband", "marriage"],
    shadi: ["marriage", "nikah"],
    shaadi: ["marriage", "nikah"],
    nikah: ["marriage", "nikah"],
    talaq: ["divorce", "talaq"],
    khula: ["divorce", "khula"],
    walidain: ["parents"],
    walida: ["mother", "parents"],
    maa: ["mother", "parents"],
    walid: ["father", "parents"],
    baap: ["father", "parents"],
    aulaad: ["children", "family"],
    namaz: ["prayer", "salah"],
    namazain: ["prayer", "salah"],
    wazu: ["wudu"],
    wuzu: ["wudu"],
    roza: ["fasting", "ramadan"],
    rozay: ["fasting", "ramadan"],
    sehri: ["fasting", "ramadan"],
    iftari: ["fasting", "ramadan"],
    zakat: ["zakat"],
    zakah: ["zakat"],
    hajj: ["hajj"],
    umrah: ["hajj", "umrah"],
    qibla: ["qibla"],
    dua: ["dua"],
    tauba: ["repent", "tawbah"],
    toba: ["repent", "tawbah"],
    gunah: ["sin"],
    jhoot: ["lying"],
    sood: ["riba", "interest"],
    byaj: ["riba", "interest"],
    sharab: ["alcohol"],
    musiqi: ["music"],
    gana: ["music"],
    hijab: ["hijab"],
    parda: ["hijab"],
    wirasat: ["inheritance"],
    miras: ["inheritance"],
    janaza: ["death", "funeral"],
    maut: ["death"],
    qabar: ["death", "grave"],
    quran: ["quran"],
    hadees: ["hadith", "sunnah"],
    hadith: ["hadith", "sunnah"],
    sunnat: ["sunnah"],
    fatwa: ["fatwa"],
    halal: ["halal", "food"],
    haram: ["haram"],
    masjid: ["mosque", "prayer"],
    jumma: ["jumuah", "friday"],
    jummah: ["jumuah", "friday"],
    safar: ["travel", "prayer"],
    aurat: ["women"],
    mard: ["men"],
    haiz: ["menses", "women"],
    ayat: ["ayah"],
    aayat: ["ayah"],
  };

  const URDU = {
    "بیوی": ["wife", "marriage"],
    "بیویاں": ["wife", "marriage"],
    "شوہر": ["husband", "marriage"],
    "شادی": ["marriage", "nikah"],
    "نکاح": ["marriage", "nikah"],
    "طلاق": ["divorce", "talaq"],
    "خلع": ["divorce", "khula"],
    "والدین": ["parents"],
    "ماں": ["mother", "parents"],
    "باپ": ["father", "parents"],
    "اولاد": ["children", "family"],
    "نماز": ["prayer", "salah"],
    "وضو": ["wudu"],
    "روزہ": ["fasting", "ramadan"],
    "روزے": ["fasting", "ramadan"],
    "زکوۃ": ["zakat"],
    "زکات": ["zakat"],
    "حج": ["hajj"],
    "عمرہ": ["hajj", "umrah"],
    "قبلہ": ["qibla"],
    "دعا": ["dua"],
    "توبہ": ["repent", "tawbah"],
    "گناہ": ["sin"],
    "جھوٹ": ["lying"],
    "سود": ["riba", "interest"],
    "شراب": ["alcohol"],
    "موسیقی": ["music"],
    "گانا": ["music"],
    "حجاب": ["hijab"],
    "پردہ": ["hijab"],
    "وراثت": ["inheritance"],
    "میراث": ["inheritance"],
    "جنازہ": ["death", "funeral"],
    "موت": ["death"],
    "قرآن": ["quran"],
    "حدیث": ["hadith", "sunnah"],
    "سنت": ["sunnah"],
    "فتوی": ["fatwa"],
    "فتویٰ": ["fatwa"],
    "حلال": ["halal", "food"],
    "حرام": ["haram"],
    "مسجد": ["mosque", "prayer"],
    "جمعہ": ["jumuah", "friday"],
    "سفر": ["travel", "prayer"],
    "عورت": ["women"],
    "حیض": ["menses", "women"],
    "آیت": ["ayah"],
    "آیات": ["ayah"],
  };

  const URDU_STOP = new Set("کے کی کا کو سے میں پر ہے ہیں ہو ہوں کیا کیوں کیسے بارے بارےمیں میں بارے میں اور یا یہ وہ جو جس کہ نہ نہیں بھی تو ہی ایک آیت آیات اسلام اسلامی بارےمیں بتائیں بتائو بتائیں بارے میں".split(" "));
  const ROMAN_MARKERS = new Set("kya ky kia ki ke ka ko se mein may main bary bare baare hai hain ho nahi nahin aur ya yeh woh jo ke barey".split(" "));

  const UI = {
    en: {
      searching: "Searching ayat, hadith, and fatwa…",
      failed: "Search failed. Check the internet connection and try again.",
      note: "This is a research helper for everyone. It is not a personal fatwa.",
      fallback: "Here are the closest ayat, hadith, and fatwa matches for your question. Read the sources, and ask a scholar if the case is personal.",
      ayat: "Ayat",
      hadith: "Hadith",
      fatwa: "Fatwa",
      noAyah: "No close ayah match was found for this wording. Try a shorter keyword such as zakat, prayer, or marriage.",
      noHadith: "No close hadith match was found in Bukhari, Muslim, or Abu Dawud for these words.",
      noFatwa: "No stored fatwa matched closely. You can still search published answers.",
      moreFatwa: "Search more fatwas on IslamQA",
      readQuran: "Read on Quran.com",
      readHadith: "Read on Sunnah.com",
      openFatwa: "Open published fatwa",
      ayah: "Ayah",
      welcome: "Ask any Islamic question. I will search ayat, hadith, and published fatwa, then show the sources here. You can type English, Urdu, or Roman Urdu such as “biwi” or “ayat shadi ky bary may”.",
      listenUr: "Listening in Urdu…",
      listenEn: "Listening in English…",
      noMic: "Voice search is not available in this browser. Type the question instead.",
      micDenied: "Microphone permission was denied. Type the question instead.",
    },
    ur: {
      searching: "آیات، حدیث اور فتویٰ تلاش ہو رہے ہیں…",
      failed: "تلاش نہیں ہو سکی۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔",
      note: "یہ تحقیقی مدد ہے، ذاتی فتویٰ نہیں۔ ذاتی معاملے کے لیے مستند عالم سے رجوع کریں۔",
      fallback: "آپ کے سوال سے قریب ترین آیات، احادیث اور فتاویٰ یہ ہیں۔ مصادر پڑھیں، اور ذاتی معاملہ ہو تو عالم سے پوچھیں۔",
      ayat: "آیات",
      hadith: "حدیث",
      fatwa: "فتویٰ",
      noAyah: "اس عبارت سے قریبی آیت نہیں ملی۔ زکوٰۃ، نماز یا نکاح جیسا مختصر لفظ آزمائیں۔",
      noHadith: "ان الفاظ پر بخاری، مسلم یا ابو داؤد میں قریبی حدیث نہیں ملی۔",
      noFatwa: "محفوظ فتاویٰ میں قریبی جواب نہیں ملا۔ آپ شائع شدہ فتاویٰ بھی تلاش کر سکتے ہیں۔",
      moreFatwa: "اسلام سوال و جواب پر مزید فتاویٰ تلاش کریں",
      readQuran: "قرآن پر پڑھیں",
      readHadith: "سنہ پر پڑھیں",
      openFatwa: "شائع شدہ فتویٰ کھولیں",
      ayah: "آیت",
      welcome: "کوئی بھی اسلامی سوال پوچھیں۔ میں آیات، حدیث اور شائع شدہ فتویٰ تلاش کر کے یہاں دکھاؤں گا۔ آپ اردو، رومن اردو یا انگریزی میں لکھ سکتے ہیں، جیسے «آیات شادی کے بارے میں» یا biwi۔",
      listenUr: "اردو میں سن رہا ہوں…",
      listenEn: "انگریزی میں سن رہا ہوں…",
      noMic: "اس براؤزر میں آواز سے تلاش دستیاب نہیں۔ سوال لکھ دیں۔",
      micDenied: "مائیکروفون کی اجازت نہیں ملی۔ سوال لکھ دیں۔",
    },
  };

  function hasUrduScript(text) {
    return /[\u0600-\u06FF]/.test(String(text || ""));
  }

  function wordsOf(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .filter(Boolean);
  }

  function detect(text) {
    const raw = String(text || "");
    if (hasUrduScript(raw)) return "ur";
    const words = wordsOf(raw);
    if (words.some((word) => ROMAN_MARKERS.has(word))) return "ur";
    const englishAsk = words.some((word) => ["what", "who", "why", "how", "when", "where", "is", "are", "does", "can", "should"].includes(word));
    if (!englishAsk && words.some((word) => ROMAN[word])) return "ur";
    return "en";
  }

  function expandWord(word) {
    if (ROMAN[word]) return ROMAN[word];
    if (URDU[word]) return URDU[word];
    return [word];
  }

  function urduSearchTerms(text) {
    return wordsOf(text).filter((word) => URDU[word] || hasUrduScript(word)).slice(0, 4);
  }

  window.AskLang = {
    ROMAN,
    URDU,
    URDU_STOP,
    UI,
    detect,
    expandWord,
    urduSearchTerms,
    hasUrduScript,
    t(lang, key) {
      return (UI[lang] || UI.en)[key] || UI.en[key] || key;
    },
  };
})();
