(function () {
    "use strict";

    const CSS_TEXT = `
    :root {
      --color-primary: #333333;
      --color-primary-dark: #555555;
      --color-bg-light: #f9f9f9;
      --color-bg-english: #f0f0f0;
      --color-bg-dark: rgba(0,0,0,0.5);
      --color-text: #333333;
      --color-verse-num: #666666;
      --font-hebrew: 'SBL Hebrew', serif;
      --font-english: 'Times New Roman', serif;
      --border-radius: 4px;
      --shadow: 0 2px 4px rgba(0,0,0,0.1);
      --transition: all 0.2s ease;
    }

    body { font-family: Arial, sans-serif; margin: 0; padding: 0; }

    #chummash-btn {
      position: fixed; top: 10px; right: 10px; z-index: 9999;
      background: var(--color-primary);
      color: white; border: none; padding: 10px 10px; border-radius: var(--border-radius);
      cursor: pointer; font-size: 16px; font-weight: normal; box-shadow: var(--shadow);
      transition: var(--transition); user-select: none;
    }
    #chummash-btn:hover { background: var(--color-primary-dark); box-shadow: 0 4px 8px rgba(0,0,0,0.15); }
    #chummash-btn:active { transform: scale(0.98); }

    #alhatorah-btn {
      position: fixed; top: 50px; right: 10px; z-index: 9999;
      background: var(--color-primary);
      color: white; border: none; padding: 10px 10px; border-radius: var(--border-radius);
      cursor: pointer; font-size: 16px; font-weight: normal; box-shadow: var(--shadow);
      transition: var(--transition); user-select: none;
    }
    #alhatorah-btn:hover { background: var(--color-primary-dark); box-shadow: 0 4px 8px rgba(0,0,0,0.15); }
    #alhatorah-btn:active { transform: scale(0.98); }

    #chummash-lightbox {
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: 10000;
      background: var(--color-bg-dark); display: none; align-items: center; justify-content: center;
    }
    #chummash-lightbox.show { display: flex; }

    #lightbox-content {
      background: white; border-radius: var(--border-radius); padding: 20px; max-width: 95vw; max-height: 95vh;
      overflow-y: auto; width: 90%; max-width: 1400px;
      box-shadow: var(--shadow); position: relative;
    }

    #close-lightbox {
      position: absolute; top: 10px; right: 10px; background: none; border: none; font-size: 24px; cursor: pointer;
      color: #666; padding: 5px; border-radius: 50%; transition: var(--transition);
    }
    #close-lightbox:hover { color: var(--color-primary); }

    #parsha-header { text-align: center; margin-bottom: 20px; }
    #parsha-title { font-size: 24px; color: var(--color-primary); margin: 0 0 10px 0; font-weight: normal; }
    #parsha-ref { font-size: 14px; color: #666; font-style: italic; }

    #parsha-select-container {
      display: flex; gap: 10px; margin-bottom: 20px; justify-content: center; flex-wrap: wrap;
      align-items: center;
    }
    #parsha-select {
      border: 1px solid #ddd; border-radius: 4px; min-width: 200px; font-size: 14px;
      background: white; transition: var(--transition);
    }
    #parsha-select:focus { border-color: var(--color-primary); outline: none; }
    .load-btn {
      padding: 8px 16px; background: var(--color-primary); color: white; border: none;
      border-radius: 4px; cursor: pointer; font-size: 14px; font-weight: normal; transition: var(--transition);
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    .load-btn:hover { background: var(--color-primary-dark); box-shadow: 0 2px 4px rgba(0,0,0,0.15); }
    .load-btn:disabled { opacity: 0.6; cursor: not-allowed; }
    .loading { opacity: 0.7; pointer-events: none; }

    .spinner {
      border: 4px solid #f3f3f3; border-top: 4px solid var(--color-primary); border-radius: 50%; width: 30px; height: 30px;
      animation: spin 1s linear infinite; margin: 15px auto;
    }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }

    .error-msg {
      background: #ffebee; color: #c62828; padding: 10px; border-radius: 4px; text-align: center; margin: 15px 0;
      border-left: 4px solid #c62828;
    }

    .tabs {
      display: flex; border-bottom: 1px solid #ddd; margin-bottom: 20px; overflow-x: auto;
    }
    .tab-btn {
      padding: 10px 20px; background: none; border: none; cursor: pointer; white-space: nowrap;
      font-size: 14px; transition: var(--transition); border-bottom: 2px solid transparent; font-weight: normal;
    }
    .tab-btn:hover { border-bottom-color: #ccc; }
    .tab-btn.active { color: var(--color-primary); border-bottom-color: var(--color-primary); font-weight: bold; }
    @media (max-width: 768px) { .tabs { justify-content: center; } .tab-btn { padding: 8px 12px; font-size: 12px; } }

    .tab-content { display: none; }
    .tab-content.active { display: block; }

    .navigation-tools {
      display: flex; gap: 10px; align-items: center; margin-bottom: 15px; flex-wrap: wrap;
    }
    #jump-to-verse {
      padding: 2px; border: 1px solid #ddd; border-radius: 4px; width: 140px; font-size: 12px;
    }
    #jump-to-verse:focus { border-color: var(--color-primary); outline: none; }
    #back-to-top {
      position: fixed; bottom: 20px; right: 20px; background: var(--color-primary); color: white; border: none;
      width: 40px; height: 40px; border-radius: 50%; cursor: pointer; font-size: 16px; z-index: 10001;
      display: none; box-shadow: 0 1px 3px rgba(0,0,0,0.1); transition: var(--transition);
    }
    #back-to-top:hover { background: var(--color-primary-dark); }

    .verse-container { margin-bottom: 15px; }
    .verse {
      background: white; border: 1px solid #e0e0e0; border-radius: 4px; padding: 10px; margin-bottom: 10px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.05); transition: var(--transition);
    }
    .verse:hover { box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .verse-number {
      display: block; font-weight: bold; color: var(--color-verse-num); font-size: 14px; margin-bottom: 8px;
      font-family: monospace; cursor: pointer; padding: 4px 8px; background: #f0f0f0; border-radius: 4px;
      transition: var(--transition); border-left: 3px solid var(--color-primary);
    }
    .verse-number:hover { background: #e0e0e0; }

    .bilingual-row {
      display: grid; grid-template-columns: 1fr 1fr; gap: 15px; align-items: start;
    }
    .hebrew-col {
      direction: rtl; font-family: var(--font-hebrew); font-size: 16px; line-height: 1.6; background: var(--color-bg-light);
      padding: 10px; border-radius: 4px; color: var(--color-text); white-space: pre-wrap;
    }
    .english-col {
      direction: ltr; font-family: var(--font-english); font-size: 14px; line-height: 1.5; background: var(--color-bg-english);
      padding: 10px; border-radius: 4px; color: var(--color-text); white-space: pre-wrap;
    }
    @media (max-width: 768px) {
      .bilingual-row { grid-template-columns: 1fr; gap: 10px; }
      .hebrew-col, .english-col { font-size: 14px; padding: 2px; }
      #lightbox-content { padding: 15px; }
      #parsha-select-container { flex-direction: column; align-items: stretch; }
      .load-btn, #parsha-select { width: 100%; max-width: 300px; }
    }

    .no-content { text-align: center; color: #666; font-style: italic; padding: 15px; }
  `;

    const PARSHIYOT = [
        { name: "Bereishit", ref: "Genesis 1:1-6:8" },
        { name: "Noach", ref: "Genesis 6:9-11:32" },
        { name: "Lech_Lecha", ref: "Genesis 12:1-17:27" },
        { name: "Vayera", ref: "Genesis 18:1-22:24" },
        { name: "Chayei_Sara", ref: "Genesis 23:1-25:18" },
        { name: "Toldot", ref: "Genesis 25:19-28:9" },
        { name: "Vayetzei", ref: "Genesis 28:10-32:3" },
        { name: "Vayishlach", ref: "Genesis 32:4-36:43" },
        { name: "Vayeshev", ref: "Genesis 37:1-40:23" },
        { name: "Miketz", ref: "Genesis 41:1-44:17" },
        { name: "Vayigash", ref: "Genesis 44:18-47:27" },
        { name: "Vayechi", ref: "Genesis 47:28-50:26" },
        { name: "Shemot", ref: "Exodus 1:1-6:1" },
        { name: "Vaera", ref: "Exodus 6:2-9:35" },
        { name: "Bo", ref: "Exodus 10:1-13:16" },
        { name: "Beshalach", ref: "Exodus 13:17-17:16" },
        { name: "Yitro", ref: "Exodus 18:1-20:23" },
        { name: "Mishpatim", ref: "Exodus 21:1-24:18" },
        { name: "Terumah", ref: "Exodus 25:1-27:19" },
        { name: "Tetzaveh", ref: "Exodus 27:20-30:10" },
        { name: "Ki_Tisa", ref: "Exodus 30:11-34:35" },
        { name: "Vayakhel", ref: "Exodus 35:1-38:20" },
        { name: "Pekudei", ref: "Exodus 38:21-40:38" },
        { name: "Vayikra", ref: "Leviticus 1:1-5:26" },
        { name: "Tzav", ref: "Leviticus 6:1-8:36" },
        { name: "Shemini", ref: "Leviticus 9:1-11:47" },
        { name: "Tazria", ref: "Leviticus 12:1-13:59" },
        { name: "Metzora", ref: "Leviticus 14:1-15:33" },
        { name: "Acharei_Mot", ref: "Leviticus 16:1-18:30" },
        { name: "Kedoshim", ref: "Leviticus 19:1-20:27" },
        { name: "Emor", ref: "Leviticus 21:1-24:23" },
        { name: "Behar", ref: "Leviticus 25:1-26:2" },
        { name: "Bechukotai", ref: "Leviticus 26:3-27:34" },
        { name: "Bamidbar", ref: "Numbers 1:1-4:20" },
        { name: "Naso", ref: "Numbers 4:21-7:89" },
        { name: "Behaalotcha", ref: "Numbers 8:1-12:16" },
        { name: "Shlach", ref: "Numbers 13:1-15:41" },
        { name: "Korach", ref: "Numbers 16:1-18:32" },
        { name: "Chukat", ref: "Numbers 19:1-22:1" },
        { name: "Balak", ref: "Numbers 22:2-25:9" },
        { name: "Pinchas", ref: "Numbers 25:10-30:1" },
        { name: "Matot", ref: "Numbers 30:2-32:42" },
        { name: "Masei", ref: "Numbers 33:1-36:13" },
        { name: "Devarim", ref: "Deuteronomy 1:1-3:22" },
        { name: "Vaetchanan", ref: "Deuteronomy 3:23-7:11" },
        { name: "Eikev", ref: "Deuteronomy 7:12-11:25" },
        { name: "Reeh", ref: "Deuteronomy 11:26-16:17" },
        { name: "Shoftim", ref: "Deuteronomy 16:18-21:9" },
        { name: "Ki_Teitzei", ref: "Deuteronomy 21:10-25:19" },
        { name: "Ki_Tavo", ref: "Deuteronomy 26:1-29:8" },
        { name: "Nitzavim", ref: "Deuteronomy 29:9-30:20" },
        { name: "Vayeilech", ref: "Deuteronomy 31:1-30" },
        { name: "Haazinu", ref: "Deuteronomy 32:1-52" },
        { name: "Vezot_HaBerachah", ref: "Deuteronomy 33:1-34:12" },
    ];

    const PDF_PAGES = {
        "Bereishit": 26,
        "Noach": 64,
        "Lech Lecha": 94,
        "Vayera": 124,
        "Chayei Sara": 164,
        "Toldot": 190,
        "Vayetzei": 216,
        "Vayishlach": 248,
        "Vayeshev": 282,
        "Miketz": 310,
        "Vayigash": 342,
        "Vayechi": 364,
        "Shemot": 1,
        "Vaera": 31,
        "Bo": 59,
        "Beshalach": 85,
        "Yitro": 123,
        "Mishpatim": 145,
        "Terumah": 179,
        "Tetzaveh": 203,
        "Ki Tisa": 227,
        "Vayakhel": 259,
        "Pekudei": 279,
        "Vayikra": 1,
        "Tzav": 33,
        "Shemini": 61,
        "Tazria": 87,
        "Metzora": 109,
        "Acharei Mot": 129,
        "Kedoshim": 153,
        "Emor": 177,
        "Behar": 209,
        "Bechukotai": 227,
        "Bamidbar": 56,
        "Naso": 87,
        "Behaalotcha": 153,
        "Shlach": 199,
        "Korach": 229,
        "Chukat": 261,
        "Balak": 297,
        "Pinchas": 325,
        "Matot": 367,
        "Masei": 389,
        "Devarim": 1,
        "Vaetchanan": 29,
        "Eikev": 55,
        "Reeh": 85,
        "Shoftim": 125,
        "Ki Teitzei": 157,
        "Ki Tavo": 187,
        "Nitzavim": 211,
        "Vayeilech": 225,
        "Haazinu": 237,
        "Vezot HaBerachah": 257,
    };

    const PDF_BOOKS = {
        Genesis: (page) => `https://yeshua1blog.wordpress.com/wp-content/uploads/2019/06/sefer_breishis_full_size.pdf#page=${page}`,
        Exodus: (page) => `https://books.google.ca/books?id=xZk9yIYrjJQC&pg=PA${page}&output=embed`,
        Leviticus: (page) => `https://books.google.ca/books?id=uM9afK4SwFgC&pg=PA${page}&output=embed`,
        Numbers: (page) => `https://books.google.ca/books?id=x3BwpKBt6S4C&pg=PA${page}&output=embed`,
        Deuteronomy: (page) => `https://books.google.ca/books?id=VQj6pTwZdf4C&pg=PA${page}&output=embed`,
    };

    const TABS = [
        { id: "torah", label: "Torah", field: "base_text", title: "Torah text", prefix: null },
        { id: "rashi", label: "Rashi", field: "rashi", title: "Rashi", prefix: "Rashi on" },
        { id: "ramban", label: "Ramban", field: "ramban", title: "Ramban", prefix: "Ramban on" },
        { id: "onkelos", label: "Onkelos", field: "targum_onkelos", title: "Targum Onkelos", prefix: "Onkelos" },
        { id: "sforno", label: "Sforno", field: "sforno", title: "Sforno", prefix: "Sforno on" },
    ];

    const ALLOWED_TAGS = new Set([
        "small", "b", "strong", "i", "em", "u", "br", "p", "span", "sup", "sub",
    ]);

    const SEFARIA_BASE = "https://www.sefaria.org/api";
    const ALHATORAH_URL = "https://mg.alhatorah.org/";

    let currentParsha = null;
    let selectedName = null;
    let lightbox = null;

    // ---- DOM helper: text is always added as text nodes, never parsed as HTML ----
    function el(tag, props, ...children) {
        const node = document.createElement(tag);
        Object.entries(props || {}).forEach(([key, value]) => {
            if (key === "style") node.style.cssText = value;
            else if (key === "dataset") Object.assign(node.dataset, value);
            else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
            else if (key in node) node[key] = value;
            else node.setAttribute(key, value);
        });
        node.append(...children.filter((child) => child !== null && child !== undefined));
        return node;
    }

    function requestFullscreen(element) {
        const request =
            element.requestFullscreen ||
            element.mozRequestFullScreen ||
            element.webkitRequestFullscreen ||
            element.msRequestFullscreen;
        if (request) request.call(element);
    }

    // ---- lightbox shell ----
    function closeLightbox() {
        if (!lightbox) return;
        lightbox.classList.remove("show");
        document.body.style.overflow = "";
        document.querySelector("#back-to-top")?.remove();
        document.removeEventListener("keydown", window.chummashKeyHandler);
        setTimeout(() => {
            lightbox?.remove();
            lightbox = null;
        }, 400);
    }

    function openLightbox(...children) {
        const closeButton = el("button", { id: "close-lightbox", title: "Close (ESC)", onclick: closeLightbox }, "×");
        const content = el("div", { id: "lightbox-content" }, closeButton, ...children);
        lightbox = el("div", { id: "chummash-lightbox" }, content);
        lightbox.addEventListener("click", (e) => {
            if (e.target === lightbox) closeLightbox();
        });
        document.body.appendChild(lightbox);
        lightbox.classList.add("show");
        document.body.style.overflow = "hidden";
        window.chummashKeyHandler = (e) => {
            if (e.key === "Escape") closeLightbox();
        };
        document.addEventListener("keydown", window.chummashKeyHandler);
    }

    // ---- text normalization & rendering ----
    function joinText(value) {
        if (value == null) return "";
        if (typeof value === "string" || typeof value === "number") return String(value);
        if (Array.isArray(value)) return value.map(joinText).filter(Boolean).join(" ");
        if (typeof value === "object") {
            return Object.values(value).map(joinText).filter(Boolean).join(" ");
        }
        return "";
    }

    function sanitizeNode(node, doc) {
        if (node.nodeType === Node.TEXT_NODE) {
            return doc.createTextNode(node.nodeValue || "");
        }
        if (node.nodeType !== Node.ELEMENT_NODE) {
            return null;
        }

        const tag = node.tagName.toLowerCase();
        const frag = doc.createDocumentFragment();
        for (const child of Array.from(node.childNodes)) {
            const cleanChild = sanitizeNode(child, doc);
            if (cleanChild) frag.appendChild(cleanChild);
        }

        if (!ALLOWED_TAGS.has(tag)) {
            return frag;
        }

        const cleanEl = doc.createElement(tag);
        cleanEl.appendChild(frag);
        return cleanEl;
    }

    function parseSafeHtml(html) {
        if (typeof window.safeFragment === "function") {
            const external = window.safeFragment(html);
            if (external instanceof Node) return external;
        }
        const parser = new DOMParser();
        const parsed = parser.parseFromString(String(html), "text/html");
        const frag = document.createDocumentFragment();
        for (const child of Array.from(parsed.body.childNodes)) {
            const clean = sanitizeNode(child, document);
            if (clean) frag.appendChild(clean);
        }
        return frag;
    }

    function textColumn(className, text, fallback) {
        const content = text ? parseSafeHtml(text) : fallback;
        return el("div", { className }, content);
    }

    function fetchWithTimeout(url, timeoutMs = 12000) {
        return Promise.race([
            fetch(url, { headers: { accept: "application/json" } }),
            new Promise((_, reject) => setTimeout(() => reject(new Error("Request timeout")), timeoutMs)),
        ]);
    }

    function normalizeSefariaVersionText(rawText, startChapter = 1, startVerse = 1) {
        const out = {};
        if (!rawText) return out;

        const pushSegments = (chap, verse, val) => {
            const c = Number(chap);
            const v = Number(verse);
            if (!Number.isFinite(c) || !Number.isFinite(v)) return;
            const text = joinText(val).trim();
            if (!text) return;
            out[c] ??= {};
            out[c][v] ??= [];
            out[c][v].push(text);
        };

        if (Array.isArray(rawText)) {
            rawText.forEach((chapVal, cIdx) => {
                if (chapVal == null) return;
                const chapNum = startChapter + cIdx;
                if (Array.isArray(chapVal)) {
                    chapVal.forEach((verseVal, vIdx) => {
                        if (verseVal == null) return;
                        const verseNum = cIdx === 0 ? startVerse + vIdx : vIdx + 1;
                        pushSegments(chapNum, verseNum, verseVal);
                    });
                } else if (typeof chapVal === "object") {
                    Object.entries(chapVal).forEach(([vKey, verseVal]) => {
                        pushSegments(chapNum, vKey, verseVal);
                    });
                }
            });
            return out;
        }

        if (typeof rawText === "object") {
            Object.entries(rawText).forEach(([cKey, chapVal]) => {
                if (chapVal == null) return;
                if (Array.isArray(chapVal)) {
                    chapVal.forEach((verseVal, vIdx) => {
                        pushSegments(cKey, vIdx + 1, verseVal);
                    });
                } else if (typeof chapVal === "object") {
                    Object.entries(chapVal).forEach(([vKey, verseVal]) => {
                        pushSegments(cKey, vKey, verseVal);
                    });
                }
            });
        }

        return out;
    }

    function pickVersionText(versions, lang) {
        if (!Array.isArray(versions)) return null;
        const candidates = versions.filter((v) => v?.language === lang && v?.text != null);
        if (!candidates.length) return null;
        candidates.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
        return candidates[0].text;
    }

    function buildCommentaryRef(tabPrefix, baseRef) {
        if (tabPrefix === "Onkelos") {
            return `Onkelos ${baseRef}`;
        }
        return `${tabPrefix} ${baseRef}`;
    }

    async function fetchSefariaTab(ref, tab) {
        const targetRef = tab.prefix ? buildCommentaryRef(tab.prefix, ref) : ref;
        const baseParams = new URLSearchParams({
            version: "source",
            fill_in_missing_segments: "1",
        });
        const enParams = new URLSearchParams({
            version: "english",
            fill_in_missing_segments: "1",
        });

        const [heRes, enRes] = await Promise.all([
            fetchWithTimeout(`${SEFARIA_BASE}/v3/texts/${encodeURIComponent(targetRef)}?${baseParams.toString()}`),
            fetchWithTimeout(`${SEFARIA_BASE}/v3/texts/${encodeURIComponent(targetRef)}?${enParams.toString()}`).catch(() => null),
        ]);

        if (!heRes.ok) {
            return { chapters: {}, isCommentary: Boolean(tab.prefix) };
        }

        const heJson = await heRes.json();
        const enJson = enRes && enRes.ok ? await enRes.json() : null;

        const startMatch = String(heJson?.ref || ref).match(/(\d+):(\d+)/);
        const startChapter = startMatch ? parseInt(startMatch[1], 10) : 1;
        const startVerse = startMatch ? parseInt(startMatch[2], 10) : 1;

        const rawHe = pickVersionText(heJson?.versions, "he");
        const rawEn =
            pickVersionText(enJson?.versions, "en") ||
            pickVersionText(heJson?.versions, "en");

        const heMap = normalizeSefariaVersionText(rawHe, startChapter, startVerse);
        const enMap = normalizeSefariaVersionText(rawEn, startChapter, startVerse);

        const chapters = {};
        const allChaps = new Set([
            ...Object.keys(heMap).map(Number),
            ...Object.keys(enMap).map(Number),
        ]);

        for (const c of Array.from(allChaps).sort((a, b) => a - b)) {
            const heVerses = heMap[c] || {};
            const enVerses = enMap[c] || {};
            const allVerses = new Set([
                ...Object.keys(heVerses).map(Number),
                ...Object.keys(enVerses).map(Number),
            ]);
            chapters[c] = {};
            for (const v of Array.from(allVerses).sort((a, b) => a - b)) {
                chapters[c][v] = {
                    he: (heVerses[v] || []).join("\n"),
                    en: (enVerses[v] || []).join("\n"),
                };
            }
        }

        return { chapters, isCommentary: Boolean(tab.prefix) };
    }

    function renderVerses(data, title) {
        const chapters = data?.chapters;
        if (!chapters || typeof chapters !== "object") {
            return el("div", { className: "no-content" }, `No ${title} available for this parsha on Sefaria`);
        }

        const chapNums = Object.keys(chapters).map(Number).sort((a, b) => a - b);
        if (!chapNums.length) {
            return el("div", { className: "no-content" }, `No ${title} available for this parsha on Sefaria`);
        }

        const container = el("div", { className: "verse-container" });
        let renderedCount = 0;

        try {
            for (const c of chapNums) {
                const verses = chapters[c] || {};
                const verseNums = Object.keys(verses).map(Number).sort((a, b) => a - b);
                for (const v of verseNums) {
                    const { he = "", en = "" } = verses[v] || {};
                    if (!he && !en) continue;
                    renderedCount++;
                    const ref = `${c}:${v}`;
                    container.append(
                        el(
                            "div",
                            { className: "verse", dataset: { verse: ref } },
                            el("div", { className: "verse-number", dataset: { ref }, onclick: copyReference }, ref),
                            el(
                                "div",
                                { className: "bilingual-row" },
                                textColumn("hebrew-col", he, "No Hebrew available"),
                                textColumn("english-col", en, "No English available")
                            )
                        )
                    );
                }
            }
        } catch (err) {
            return el("div", { className: "error-msg" }, `Error rendering ${title}`);
        }

        if (!renderedCount) {
            return el("div", { className: "no-content" }, `No ${title} available for this parsha on Sefaria`);
        }
        return container;
    }

    async function copyReference(event) {
        const label = event.currentTarget;
        const ref = label.dataset.ref;
        try {
            await navigator.clipboard.writeText(ref);
            label.textContent = `✓ ${ref}`;
            label.style.background = "#d4edda";
            setTimeout(() => {
                label.textContent = ref;
                label.style.background = "#e6f3ff";
            }, 2000);
        } catch (err) {
            alert("Copy failed - please select manually.");
        }
    }

    function jumpToVerse(content, event) {
        if (event.key !== "Enter") return;
        const wanted = event.target.value.trim();
        const verse = Array.from(content.querySelectorAll("[data-verse]")).find((v) => v.dataset.verse === wanted);
        if (verse) {
            verse.scrollIntoView({ behavior: "smooth", block: "center" });
            verse.style.outline = "2px solid var(--color-primary)";
            setTimeout(() => {
                verse.style.outline = "none";
            }, 2000);
        } else {
            alert(`Verse ${wanted} not found in this parsha.`);
        }
        event.target.value = "";
    }

    function setUpBackToTop(content) {
        let button = document.querySelector("#back-to-top");
        if (!button) {
            button = el("button", { id: "back-to-top", title: "Back to Top" }, "↑");
            button.addEventListener("click", () => content.scrollTo({ top: 0, behavior: "smooth" }));
            document.body.appendChild(button);
        }
        const update = () => {
            button.style.display = content.scrollTop > 300 ? "block" : "none";
        };
        content.addEventListener("scroll", update);
        update();
    }

    // ---- PDF view ----
    function showPdf(content) {
        const name = String(currentParsha.name).replace(/_/g, " ");
        const entry = PARSHIYOT.find((p) => p.name.replace(/_/g, " ") === name);

        const textView = Array.from(content.childNodes);
        const button = (label, color, onclick) =>
            el("button", {
                style: `padding:8px 12px;background:${color};color:white;border:none;border-radius:4px;cursor:pointer;`,
                onclick,
            }, label);
        const back = button("← Back to Text", "#666", () => content.replaceChildren(...textView));
        back.id = "back-to-text-btn";
        const bar = el("div", { style: "display:flex;gap:10px;margin-bottom:10px;" }, back);
        content.replaceChildren(bar);

        if (!entry) {
            content.append(el("p", null, "PDF view not available for this parsha."));
            return;
        }

        const book = entry.ref.split(" ")[0];
        const frame = el("iframe", {
            id: "chumash-pdf-iframe",
            src: PDF_BOOKS[book](PDF_PAGES[name] || 1),
            style: "width:100%;height:80vh;border:none;",
            allowfullscreen: "true",
        });
        bar.append(
            button("Maximize", "#006666", () => requestFullscreen(frame)),
            button("Open in New Tab", "#006666", () => window.open(frame.src, "_blank"))
        );
        content.append(frame);
    }

    // ---- parsha loading ----
    function renderParsha(content) {
        const pdfButton = el("button", {
            id: "view-pdf-btn",
            style: "margin-left:20px;padding:8px 12px;background:#006666;color:white;border:none;border-radius:4px;cursor:pointer;",
            onclick: () => showPdf(content),
        }, "View PDF");

        const panels = TABS.map((tab, i) =>
            el(
                "div",
                { className: i === 0 ? "tab-content active" : "tab-content", id: `${tab.id}-content` },
                renderVerses(currentParsha[tab.field], tab.title)
            )
        );

        const tabButtons = TABS.map((tab, i) =>
            el("button", {
                className: i === 0 ? "tab-btn active" : "tab-btn",
                onclick: (event) => {
                    tabButtons.forEach((b) => b.classList.remove("active"));
                    panels.forEach((p) => p.classList.remove("active"));
                    event.currentTarget.classList.add("active");
                    panels[i].classList.add("active");
                },
            }, tab.label)
        );

        content.replaceChildren(
            el("h1", { id: "parsha-title" }, String(currentParsha.name), pdfButton),
            el("p", { id: "parsha-ref" }, String(currentParsha.ref)),
            el("div", { className: "tabs" }, ...tabButtons),
            el(
                "div",
                { className: "navigation-tools" },
                el("input", {
                    type: "text",
                    id: "jump-to-verse",
                    placeholder: "Jump to verse (e.g., 12:1)",
                    onkeypress: (event) => jumpToVerse(content, event),
                }),
                el("div", { style: "color:#666;font-size:14px;" }, "(Click verse numbers to copy reference)")
            ),
            el("div", { id: "tab-contents" }, ...panels)
        );
        setUpBackToTop(content);
    }

    async function resolveParshaMeta(name = null) {
        if (!name) {
            const calRes = await fetchWithTimeout(`${SEFARIA_BASE}/calendars?diaspora=1`);
            if (!calRes.ok) throw new Error(`Sefaria calendar failed: ${calRes.status}`);
            const calData = await calRes.json();
            const parshaItem = calData?.calendar_items?.find((item) => item?.title?.en === "Parashat Hashavua");
            if (!parshaItem?.ref) throw new Error("Could not determine current parsha from Sefaria");
            return {
                name: parshaItem.displayValue?.en || "Current Parsha",
                ref: parshaItem.ref,
            };
        }

        const entry = PARSHIYOT.find((p) => p.name === name);
        if (!entry) throw new Error(`Unknown parsha: ${name}`);
        return {
            name: entry.name.replace(/_/g, " "),
            ref: entry.ref,
        };
    }

    async function loadParsha(name = null) {
        const content = lightbox.querySelector("#lightbox-content");
        const picker = lightbox.querySelector("#parsha-select-container");
        try {
            picker?.classList.add("loading");
            content.replaceChildren(
                el("div", { className: "spinner" }),
                el("div", { style: "text-align:center;color:#666;" }, "Loading parsha from Sefaria...")
            );

            const meta = await resolveParshaMeta(name);
            const tabEntries = await Promise.all(
                TABS.map(async (tab) => [tab.field, await fetchSefariaTab(meta.ref, tab)])
            );

            currentParsha = {
                name: meta.name,
                ref: meta.ref,
                ...Object.fromEntries(tabEntries),
            };
            renderParsha(content);
        } catch (err) {
            content.replaceChildren(
                el("div", { className: "error-msg" }, el("h3", null, "Failed to load parsha"), el("p", null, err.message)),
                el("button", { className: "load-btn", onclick: () => loadParsha(selectedName) }, "Retry")
            );
        } finally {
            picker?.classList.remove("loading");
        }
    }

    function openChumash() {
        if (lightbox) return closeLightbox();

        const select = el(
            "select",
            { id: "parsha-select" },
            el("option", { value: "" }, "Select Parsha..."),
            ...PARSHIYOT.map((p) => el("option", { value: p.name }, `${p.name.replace(/_/g, " ")} (${p.ref})`))
        );
        select.addEventListener("change", () => {
            if (!select.value) return;
            selectedName = select.value;
            loadParsha(selectedName);
        });
        const currentButton = el("button", {
            className: "load-btn",
            id: "load-current",
            onclick: () => {
                select.value = "";
                selectedName = null;
                loadParsha();
            },
        }, "Current Parsha");

        openLightbox(
            el("div", { id: "parsha-header" }, el("h1", { id: "parsha-title" }, "Parsha")),
            el("div", { id: "parsha-select-container" }, select, currentButton)
        );
    }

    function openAlHatorah() {
        if (lightbox) return closeLightbox();

        const frame = el("iframe", {
            id: "alhatorah-iframe",
            src: ALHATORAH_URL,
            style: "width:100%;height:80vh;border:none;",
            allowfullscreen: "true",
        });
        openLightbox(
            el(
                "div",
                { id: "alhatorah-controls", style: "display:flex;gap:10px;margin-bottom:10px;" },
                el("button", { id: "alhatorah-fullscreen", className: "load-btn", onclick: () => requestFullscreen(frame) }, "Fullscreen"),
                el("button", { id: "alhatorah-newtab", className: "load-btn", onclick: () => window.open(ALHATORAH_URL, "_blank") }, "Open in New Tab")
            ),
            frame
        );
    }

    // ---- sidebar buttons ----
    function sidebarItem(id, label, title, onOpen) {
        const button = el("button", {
            title,
            style: "width:100%;text-align:left;border:none;cursor:pointer;font-size:16px;font-weight:bold;transition:0.3s;box-shadow:rgba(0,0,0,0.1) 0px 2px 4px;",
        }, label);
        button.addEventListener("mouseover", () => {
            button.style.transform = "translateX(4px)";
            button.style.boxShadow = "0 4px 8px rgba(0,128,128,0.3)";
        });
        button.addEventListener("mouseout", () => {
            button.style.transform = "";
            button.style.boxShadow = "0 2px 4px rgba(0,0,0,0.1)";
        });
        button.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            onOpen();
        });
        return el("li", { className: "menu-item", id }, button);
    }

    document.head.appendChild(el("style", { id: "chummash-styles" }, CSS_TEXT));

    setTimeout(() => {
        const menu = document.getElementById("mainMenu");
        if (!menu) return;
        document.querySelector("#chumash-sidebar-li")?.remove();
        document.querySelector("#alhatorah-sidebar-li")?.remove();
        menu.append(
            sidebarItem("chumash-sidebar-li", "📖 Chummash", "Open Parsha Lightbox", openChumash),
            sidebarItem("alhatorah-sidebar-li", "📖 Al Hatora-Tenach", "Open Al HaTorah Iframe", openAlHatorah)
        );
    }, 100);
})();