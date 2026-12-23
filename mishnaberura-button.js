!(function () {
    "use strict";

    // The script is included twice in index.html (once in <body>, once deferred in <head>).
    // Only initialise once.
    if (window.__mishnaBeruraButtonLoaded) return;
    window.__mishnaBeruraButtonLoaded = true;

    // ------------------------------------------------------------------
    // Config / state
    // ------------------------------------------------------------------
    let items = []; // book_ordered.json
    let cur = 0; // current index into items
    let busy = false; // true while a cache / delete job is running

    const POS_KEY = "mishnaberura_lastPosition";
    const COUNT_KEY = "mishnaberura_cacheCount";
    const COLLAPSE_KEY = "mishnaberura_headerCollapsed";
    const MINI_POS_KEY = "mishnaberura_miniPos";
    const BM_KEY = "mishnaberura_bookmarks";
    const POS_VERSION = 2; // bump => ignore stale saved tab (so the new default shows)

    const PDF_BASE = "https://4c4727ef.mishnaberura.pages.dev/";
    const HTML_BASE = "https://1183c3d5.mishnaberura.pages.dev/";
    const VIEW_HASH = "#toolbar=1&navpanes=0&statusbar=0&view=fith";

    // Tab order: HB PDF is first (and the default), PDF is the third (non-default) option.
    const TABS = [
        { mode: "hb_pdf", label: "HB PDF" },
        { mode: "html", label: "HTML" },
        { mode: "pdf", label: "PDF" },
    ];
    const DEFAULT_MODE = "hb_pdf";
    let mode = DEFAULT_MODE;

    const HB_MAP = {
        Chelek_1: { book: "60386", offset: 13 },
        Chelek_2: { book: "60387", offset: 6 },
        Chelek_3: { book: "60388", offset: 8 },
        Chelek_4: { book: "60389", offset: 8 },
        Chelek_5: { book: "60390", offset: 6 },
        Chelek_6: { book: "60391", offset: 6 },
    };
    const HB_BOOK_IDS = Object.values(HB_MAP).map((v) => v.book);

    const hebrewChelekLetters = {
        Chelek_1: "א׳",
        Chelek_2: "ב׳",
        Chelek_3: "ג׳",
        Chelek_4: "ד׳",
        Chelek_5: "ה׳",
        Chelek_6: "ו׳",
    };

    // ------------------------------------------------------------------
    // URL helpers (the cache key is the URL without the #hash)
    // ------------------------------------------------------------------
    function pdfUrl(item) {
        return PDF_BASE + item.pdf.replace(PDF_BASE, "");
    }
    function hbPdfUrl(item) {
        const hb = HB_MAP[item.chelek];
        if (!hb) return null;
        const pg = parseInt(item.page) + hb.offset;
        return `https://beta.hebrewbooks.org/pagefeed/hebrewbooks_org_${hb.book}_${pg}.pdf`;
    }
    function htmlUrl(item) {
        const filename = item.pdf.split("/").pop().replace(".pdf", "");
        return HTML_BASE + item.chelek + "/" + filename.replace(/ /g, "_") + ".html";
    }
    function pageUrls(item) {
        return { hb: hbPdfUrl(item), pdf: pdfUrl(item) };
    }
    // Use the locally cached copy (data URL) when we have one, otherwise the network URL.
    function resolveUrl(url) {
        return typeof window.getCachedPdfUrl === "function" ? window.getCachedPdfUrl(url) : url;
    }
    function isMishnaBeruraKey(key) {
        if (typeof key !== "string") return false;
        if (key.startsWith(PDF_BASE)) return true;
        const m = key.match(/hebrewbooks_org_(\d+)_\d+\.pdf/);
        return !!m && HB_BOOK_IDS.includes(m[1]);
    }

    // ------------------------------------------------------------------
    // Cache layer – shares the "offlinePdfs" store with offline-manager.js, so
    // window.getCachedPdfUrl() / the main viewer pick these up automatically.
    // ------------------------------------------------------------------
    function cacheAvailable() {
        return (
            typeof openDB === "function" && typeof dbPut === "function" && typeof dbGetAllKeys === "function"
        );
    }
    function storeName() {
        return typeof STORE_PDF !== "undefined" ? STORE_PDF : "offlinePdfs";
    }
    function blobToDataUrl(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error || new Error("FileReader failed"));
            reader.readAsDataURL(blob);
        });
    }
    async function getCachedKeys() {
        if (!cacheAvailable()) return new Set();
        try {
            return new Set(await dbGetAllKeys(storeName()));
        } catch (err) {
            return new Set();
        }
    }
    async function cacheUrl(url) {
        const res = await fetch(url);
        if (!res.ok) throw new Error("HTTP " + res.status);
        const blob = new Blob([await res.blob()], { type: "application/pdf" });
        await dbPut(storeName(), url, blob);
        window._pdfBlobUrls = window._pdfBlobUrls || {};
        window._pdfBlobUrls[url] = await blobToDataUrl(blob);
    }
    async function uncacheUrl(url) {
        if (!url) return;
        const database = await openDB();
        const store = storeName();
        await new Promise((resolve, reject) => {
            const tx = database.transaction(store, "readwrite");
            tx.objectStore(store).delete(url);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error || new Error("Delete aborted"));
        });
        if (window._pdfBlobUrls) delete window._pdfBlobUrls[url];
    }

    // Caches BOTH the HB PDF and the PDF for one page.
    async function cachePage(index, keys) {
        const urls = pageUrls(items[index]);
        const result = { ok: true };
        for (const url of [urls.hb, urls.pdf]) {
            if (!url || keys.has(url)) continue;
            try {
                await cacheUrl(url);
                keys.add(url);
            } catch (err) {
                console.warn("[MishnaBerura] cache failed:", url, err);
                result.ok = false;
            }
        }
        return result;
    }
    // Deletes BOTH the HB PDF and the PDF for one page.
    async function deletePage(index) {
        const urls = pageUrls(items[index]);
        await uncacheUrl(urls.hb);
        await uncacheUrl(urls.pdf);
    }
    function rangeEnd(start, extra) {
        return Math.min(start + extra, items.length - 1);
    }

    // ------------------------------------------------------------------
    // Saved position
    // ------------------------------------------------------------------
    function savePosition(index, tab) {
        try {
            localStorage.setItem(POS_KEY, JSON.stringify({ index, tab, v: POS_VERSION }));
        } catch (err) {}
    }
    function readPosition() {
        try {
            return JSON.parse(localStorage.getItem(POS_KEY) || "null");
        } catch (err) {
            return null;
        }
    }
    // Bookmarks: only the position is saved (nothing is cached unless you cache it yourself).
    function readBookmarks() {
        try {
            const list = JSON.parse(localStorage.getItem(BM_KEY) || "[]");
            return Array.isArray(list) ? list : [];
        } catch (err) {
            return [];
        }
    }
    function writeBookmarks(list) {
        try {
            localStorage.setItem(BM_KEY, JSON.stringify(list));
        } catch (err) {}
    }
    function readCacheCount() {
        try {
            const n = parseInt(localStorage.getItem(COUNT_KEY));
            return n >= 1 ? n : 3;
        } catch (err) {
            return 3;
        }
    }

    // ------------------------------------------------------------------
    // Lightbox
    // ------------------------------------------------------------------
    function styledButton(text, bg, extra) {
        const b = document.createElement("button");
        b.textContent = text;
        b.style.cssText =
            "padding:8px 16px; color:white; border:none; border-radius:6px; cursor:pointer; background:" +
            bg +
            ";" +
            (extra || "");
        return b;
    }

    function openLightbox() {
        let lightbox = document.getElementById("mishnaberura-lightbox");
        if (lightbox) {
            lightbox.style.display = "flex";
            setTimeout(() => (lightbox.style.opacity = "1"), 10);
            return;
        }
        if (!items.length) {
            alert("Mishna Berura index is still loading — try again in a moment.");
            return;
        }

        lightbox = document.createElement("div");
        lightbox.id = "mishnaberura-lightbox";
        lightbox.style.cssText =
            "position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); z-index:10000; display:flex; align-items:center; justify-content:center; opacity:0; transition:opacity 0.3s;";

        const dialog = document.createElement("div");
        dialog.style.cssText =
            "width:90vw; height:90vh; background:white; border-radius:12px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 10px 30px rgba(0,0,0,0.5); transition:all 0.3s;";
        dialog.classList.add("lightbox-dialog");

        // ---- title bar ----
        const titleBar = document.createElement("div");
        titleBar.style.cssText =
            "padding:12px 20px; background:#2c3e50; color:white; font-weight:bold; font-size:18px; display:flex; align-items:center; justify-content:space-between;";
        titleBar.innerHTML =
            '<span id="mb-title-text">📖 משנה ברורה</span><div>' +
            '<button id="mb-maximize-btn" style="background:none;border:none;color:white;font-size:20px;cursor:pointer;margin-right:10px;">🗖</button>' +
            '<button id="mb-fullscreen-btn" style="background:none;border:none;color:white;font-size:20px;cursor:pointer;margin-right:10px;">⛶</button>' +
            '<button id="mb-close-btn" style="background:none;border:none;color:white;font-size:24px;cursor:pointer;">✕</button></div>';

        // ---- navigation bar ----
        const navBar = document.createElement("div");
        navBar.style.cssText =
            "padding:10px; background:#ecf0f1; display:flex; align-items:center; gap:10px; flex-wrap:wrap;";

        const prevBtn = styledButton("← הקודם", "#3498db");
        const nextBtn = styledButton("הבא →", "#3498db");

        const chelekContainer = document.createElement("div");
        chelekContainer.style.cssText = "display:flex; gap:6px; align-items:center; flex:1; min-width:320px;";
        const chelekTabs = document.createElement("div");
        chelekTabs.style.cssText = "display:flex; gap:2px; background:#bdc3c7; padding:2px; border-radius:6px;";

        const selectMap = {};
        const tabMap = {};
        for (let num = 1; num <= 6; num++) {
            const key = `Chelek_${num}`;
            const tabBtn = document.createElement("button");
            tabBtn.textContent = `חלק ${hebrewChelekLetters[key]}`;
            tabBtn.style.cssText =
                "padding:4px 8px; font-size:12px; border:none; border-radius:4px; cursor:pointer; background:transparent; color:#333;";
            tabMap[key] = tabBtn;
            chelekTabs.appendChild(tabBtn);

            const sel = document.createElement("select");
            sel.style.cssText = "padding:8px; font-size:14px; width:100%; display:none;";
            selectMap[key] = sel;
            sel.onchange = (evt) => showPage(parseInt(evt.target.value));

            tabBtn.onclick = () => {
                Object.keys(selectMap).forEach((k) => {
                    selectMap[k].style.display = k === key ? "block" : "none";
                    tabMap[k].style.background = k === key ? "#3498db" : "transparent";
                    tabMap[k].style.color = k === key ? "white" : "#333";
                });
                if (selectMap[key].value !== "") showPage(parseInt(selectMap[key].value));
            };
        }

        const optEls = []; // option element per item index
        const baseText = []; // option text without the cached marker
        items.forEach((item, index) => {
            const sel = selectMap[item.chelek];
            if (!sel) return;
            const opt = document.createElement("option");
            opt.value = index;
            const filename = item.pdf.split("/").pop().replace(".pdf", "");
            baseText[index] = `דף ${item.page} - עמ' ${item.wholeBookPage} - ${filename}`;
            opt.textContent = baseText[index];
            optEls[index] = opt;
            sel.appendChild(opt);
        });

        chelekContainer.appendChild(chelekTabs);
        Object.values(selectMap).forEach((sel) => chelekContainer.appendChild(sel));

        // View mode tabs: HB PDF (default) | HTML | PDF
        const modeBox = document.createElement("div");
        modeBox.style.cssText = "display:flex; gap:10px;";
        const modeBtns = {};
        TABS.forEach((t) => {
            const b = styledButton(t.label, "#95a5a6");
            b.onclick = () => showPage(cur, t.mode);
            modeBtns[t.mode] = b;
            modeBox.appendChild(b);
        });
        function paintModeTabs() {
            TABS.forEach((t) => {
                modeBtns[t.mode].style.background = t.mode === mode ? "#3498db" : "#95a5a6";
                modeBtns[t.mode].classList.toggle("active-tab", t.mode === mode);
            });
        }

        const cacheToggleBtn = styledButton("💾 Cache", "#8e44ad");
        cacheToggleBtn.title = "Show / hide the caching options";
        const shrinkBtn = styledButton("⇤", "#34495e", "margin-left:auto;");
        shrinkBtn.title = "Shrink the header into small movable ← → buttons";

        navBar.append(prevBtn, nextBtn, chelekContainer, modeBox, cacheToggleBtn, shrinkBtn);

        // ---- cache bar ----
        const cacheBar = document.createElement("div");
        cacheBar.style.cssText =
            "padding:6px 10px; background:#dfe6e9; display:none; align-items:center; gap:8px; flex-wrap:wrap; font-size:13px; border-top:1px solid #bdc3c7;";

        const countLabel = document.createElement("label");
        countLabel.textContent = "Next pages:";
        countLabel.style.fontWeight = "bold";
        const countInput = document.createElement("input");
        countInput.type = "number";
        countInput.min = "1";
        countInput.max = "50";
        countInput.value = String(readCacheCount());
        countInput.style.cssText = "width:56px; padding:4px;";
        countInput.onchange = () => {
            const n = Math.max(1, Math.min(50, parseInt(countInput.value) || 3));
            countInput.value = String(n);
            try {
                localStorage.setItem(COUNT_KEY, String(n));
            } catch (err) {}
        };
        const getCount = () => Math.max(1, Math.min(50, parseInt(countInput.value) || 3));

        const small = "padding:5px 10px; font-size:12px;";
        const cacheBtn = styledButton("⬇ Cache this + next", "#27ae60", small);
        cacheBtn.title = "Download both HB PDF and PDF for the current page and the next N pages";
        const delPageBtn = styledButton("🗑 Delete this page", "#c0392b", small);
        delPageBtn.title = "Remove both the HB PDF and PDF of the current page from the cache";
        const delRangeBtn = styledButton("🗑 Delete this + next", "#c0392b", small);
        delRangeBtn.title = "Remove both the HB PDF and PDF of the current page and the next N pages";
        const delAllBtn = styledButton("🗑 Delete all Mishna Berura", "#7f1d1d", small);
        delAllBtn.title = "Remove every cached Mishna Berura page (HB PDF and PDF)";

        const pageStatus = document.createElement("span");
        pageStatus.style.cssText = "font-weight:bold; margin-left:6px;";
        const progress = document.createElement("span");
        progress.style.cssText = "color:#555; flex-basis:100%;";
        const totalStatus = document.createElement("span");
        totalStatus.style.cssText = "color:#555; margin-left:auto;";

        // ---- bookmarks (inside the caching section) ----
        const bmRow = document.createElement("div");
        bmRow.style.cssText = "display:flex; align-items:center; gap:8px; flex-wrap:wrap; flex-basis:100%;";
        const bmBtn = styledButton("🔖 Bookmark this page", "#2980b9", small);
        bmBtn.title = "Save the current page as a bookmark (the page itself is not cached)";
        const bmSelect = document.createElement("select");
        bmSelect.style.cssText = "padding:5px; font-size:13px; min-width:240px; max-width:420px;";
        bmSelect.title = "Jump to a bookmark";
        const bmDelBtn = styledButton("🗑 Delete bookmark", "#c0392b", small);
        bmDelBtn.title = "Delete the bookmark selected in the dropdown";
        bmRow.append(bmBtn, bmSelect, bmDelBtn);

        function renderBookmarks(selectIndex) {
            const list = readBookmarks();
            bmSelect.innerHTML = "";
            const head = document.createElement("option");
            head.value = "";
            head.textContent = `🔖 Bookmarks (${list.length})`;
            bmSelect.appendChild(head);
            list.forEach((b, i) => {
                const o = document.createElement("option");
                o.value = String(i);
                o.textContent = b.label;
                bmSelect.appendChild(o);
            });
            if (selectIndex != null) bmSelect.value = String(selectIndex);
        }
        bmBtn.onclick = () => {
            const item = items[cur];
            const filename = item.pdf.split("/").pop().replace(".pdf", "");
            const letter = hebrewChelekLetters[item.chelek] || item.chelek.replace("Chelek_", "");
            const fallback = `דף ${item.page} - ${filename} (חלק ${letter})`;
            const name = prompt("Bookmark name:", fallback);
            if (name === null) return;
            const list = readBookmarks();
            list.push({ index: cur, label: name.trim() || fallback });
            writeBookmarks(list);
            renderBookmarks(list.length - 1);
        };
        bmSelect.onchange = () => {
            if (bmSelect.value === "") return;
            const b = readBookmarks()[parseInt(bmSelect.value)];
            if (b && b.index >= 0 && b.index < items.length) showPage(b.index);
        };
        bmDelBtn.onclick = () => {
            if (bmSelect.value === "") return;
            const list = readBookmarks();
            list.splice(parseInt(bmSelect.value), 1);
            writeBookmarks(list);
            renderBookmarks();
        };
        renderBookmarks();

        cacheBar.append(
            countLabel,
            countInput,
            cacheBtn,
            delPageBtn,
            delRangeBtn,
            delAllBtn,
            pageStatus,
            totalStatus,
            bmRow,
            progress
        );

        const actionBtns = [cacheBtn, delPageBtn, delRangeBtn, delAllBtn];
        function setBusy(v) {
            busy = v;
            actionBtns.forEach((b) => {
                b.disabled = v;
                b.style.opacity = v ? "0.6" : "1";
                b.style.cursor = v ? "not-allowed" : "pointer";
            });
        }

        // Update the cached markers: ✓ = both cached, ◐ = only one of the two
        async function refreshStatus() {
            if (!cacheAvailable()) {
                pageStatus.textContent = "Cache unavailable (offline-manager.js not loaded)";
                return;
            }
            const keys = await getCachedKeys();
            let cachedPages = 0;
            items.forEach((item, i) => {
                const u = pageUrls(item);
                const hb = !!u.hb && keys.has(u.hb);
                const pdf = keys.has(u.pdf);
                if (hb || pdf) cachedPages++;
                if (optEls[i]) optEls[i].textContent = (hb && pdf ? "✓ " : hb || pdf ? "◐ " : "") + baseText[i];
            });
            const c = pageUrls(items[cur]);
            const mark = (ok) => (ok ? "✓" : "✗");
            pageStatus.textContent = `This page — HB PDF ${mark(c.hb && keys.has(c.hb))} · PDF ${mark(keys.has(c.pdf))}`;
            totalStatus.textContent = `${cachedPages} page(s) cached`;
        }

        async function runJob(job) {
            if (busy) return;
            if (!cacheAvailable()) {
                alert("The offline manager (offline-manager.js) is not loaded, so caching is unavailable.");
                return;
            }
            setBusy(true);
            try {
                await job();
            } catch (err) {
                console.error("[MishnaBerura]", err);
                progress.textContent = "Error: " + (err && err.message ? err.message : err);
            } finally {
                setBusy(false);
                await refreshStatus();
            }
        }

        cacheBtn.onclick = () =>
            runJob(async () => {
                const start = cur;
                const end = rangeEnd(start, getCount());
                const total = end - start + 1;
                const keys = await getCachedKeys();
                let failed = 0;
                for (let i = start; i <= end; i++) {
                    progress.textContent = `Caching ${i - start + 1}/${total} — דף ${items[i].page} (HB PDF + PDF)…`;
                    const r = await cachePage(i, keys);
                    if (!r.ok) failed++;
                    await refreshStatus();
                }
                progress.textContent = failed
                    ? `Done: ${total - failed}/${total} pages fully cached, ${failed} had failures (see console).`
                    : `Cached ${total} page(s) ✓ (HB PDF + PDF)`;
            });

        delPageBtn.onclick = () =>
            runJob(async () => {
                await deletePage(cur);
                progress.textContent = `Deleted HB PDF + PDF for דף ${items[cur].page}.`;
            });

        delRangeBtn.onclick = () =>
            runJob(async () => {
                const start = cur;
                const end = rangeEnd(start, getCount());
                const total = end - start + 1;
                if (!confirm(`Delete cached HB PDF + PDF for ${total} page(s)?`)) return;
                for (let i = start; i <= end; i++) await deletePage(i);
                progress.textContent = `Deleted ${total} page(s) from cache.`;
            });

        delAllBtn.onclick = () =>
            runJob(async () => {
                const keys = [...(await getCachedKeys())].filter(isMishnaBeruraKey);
                if (!keys.length) {
                    progress.textContent = "Nothing cached for Mishna Berura.";
                    return;
                }
                if (!confirm(`Delete ALL ${keys.length} cached Mishna Berura file(s) (HB PDF + PDF)?`)) return;
                for (const key of keys) await uncacheUrl(key);
                progress.textContent = `Deleted ${keys.length} cached file(s).`;
            });

        // ---- cache bar toggle ----
        cacheToggleBtn.onclick = () => {
            const show = cacheBar.style.display === "none";
            cacheBar.style.display = show ? "flex" : "none";
            cacheToggleBtn.style.background = show ? "#6c3483" : "#8e44ad";
            if (show) refreshStatus();
        };

        // ---- shrunk header: small movable ← → buttons ----
        const mini = document.createElement("div");
        mini.style.cssText =
            "position:absolute; z-index:10; display:none; align-items:center; gap:4px; padding:4px 6px; background:rgba(44,62,80,0.92); border-radius:8px; box-shadow:0 2px 10px rgba(0,0,0,0.4); touch-action:none; user-select:none;";
        const grip = document.createElement("span");
        grip.textContent = "⠿";
        grip.title = "Drag to move";
        grip.style.cssText = "color:#bdc3c7; cursor:move; font-size:18px; padding:0 4px; line-height:1;";
        const miniPrev = styledButton("←", "#3498db", "padding:4px 10px;");
        const miniNext = styledButton("→", "#3498db", "padding:4px 10px;");
        const miniLabel = document.createElement("span");
        miniLabel.style.cssText = "color:white; font-size:12px; min-width:34px; text-align:center;";
        const miniExpand = styledButton("⤢", "#34495e", "padding:4px 8px;");
        miniExpand.title = "Expand the header";
        mini.append(grip, miniPrev, miniLabel, miniNext, miniExpand);
        lightbox.appendChild(mini);

        function placeMini(left, top) {
            const w = mini.offsetWidth || 170,
                h = mini.offsetHeight || 36;
            mini.style.left = Math.max(0, Math.min(left, window.innerWidth - w)) + "px";
            mini.style.top = Math.max(0, Math.min(top, window.innerHeight - h)) + "px";
        }
        let drag = null;
        grip.addEventListener("pointerdown", (evt) => {
            const r = mini.getBoundingClientRect();
            drag = { dx: evt.clientX - r.left, dy: evt.clientY - r.top };
            grip.setPointerCapture(evt.pointerId); // keeps events flowing even over the iframe
            evt.preventDefault();
        });
        grip.addEventListener("pointermove", (evt) => {
            if (drag) placeMini(evt.clientX - drag.dx, evt.clientY - drag.dy);
        });
        const endDrag = () => {
            if (!drag) return;
            drag = null;
            try {
                localStorage.setItem(
                    MINI_POS_KEY,
                    JSON.stringify({ left: parseInt(mini.style.left), top: parseInt(mini.style.top) })
                );
            } catch (err) {}
        };
        grip.addEventListener("pointerup", endDrag);
        grip.addEventListener("pointercancel", endDrag);

        function setCollapsed(collapsed) {
            navBar.style.display = collapsed ? "none" : "flex";
            titleBar.style.padding = collapsed ? "0" : "12px 20px";
            titleBar.style.justifyContent = collapsed ? "flex-end" : "space-between";
            titleBar.firstElementChild.style.display = collapsed ? "none" : "";
            if (collapsed) cacheBar.dataset.wasOpen = cacheBar.style.display !== "none" ? "1" : "";
            cacheBar.style.display = collapsed ? "none" : cacheBar.dataset.wasOpen ? "flex" : cacheBar.style.display;
            mini.style.display = collapsed ? "flex" : "none";
            if (collapsed) {
                let pos = null;
                try {
                    pos = JSON.parse(localStorage.getItem(MINI_POS_KEY) || "null");
                } catch (err) {}
                placeMini(pos ? pos.left : window.innerWidth - 230, pos ? pos.top : 70);
            }
            try {
                localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "");
            } catch (err) {}
        }
        shrinkBtn.onclick = () => setCollapsed(true);
        miniExpand.onclick = () => setCollapsed(false);
        miniPrev.onclick = () => showPage(cur - 1);
        miniNext.onclick = () => showPage(cur + 1);

        // ---- viewer ----
        const frame = document.createElement("iframe");
        frame.style.cssText = "width:100%; height:100%; border:none; flex:1;";

        function showPage(index, newMode = mode) {
            if (index < 0 || index >= items.length) return;
            cur = index;
            mode = newMode;
            const item = items[index];
            Object.keys(selectMap).forEach((k) => {
                const isCurrent = k === item.chelek;
                selectMap[k].style.display = isCurrent ? "block" : "none";
                if (isCurrent) selectMap[k].value = index;
                tabMap[k].style.background = isCurrent ? "#3498db" : "transparent";
                tabMap[k].style.color = isCurrent ? "white" : "#333";
            });
            prevBtn.disabled = miniPrev.disabled = index === 0;
            nextBtn.disabled = miniNext.disabled = index === items.length - 1;
            miniLabel.textContent = item.page;
            paintModeTabs();
            savePosition(index, mode);

            if (mode === "pdf") {
                frame.src = resolveUrl(pdfUrl(item) + VIEW_HASH);
            } else if (mode === "html") {
                frame.src = htmlUrl(item);
            } else if (mode === "hb_pdf") {
                const hbUrl = hbPdfUrl(item);
                if (!hbUrl) {
                    frame.src =
                        "data:text/html;charset=utf-8," +
                        encodeURIComponent(
                            '<div style="font-family:sans-serif;padding:40px;text-align:center;color:#888;">אין מיפוי HB PDF לחלק זה</div>'
                        );
                } else {
                    frame.src = resolveUrl(hbUrl + VIEW_HASH);
                }
            }
            refreshStatus();
        }

        prevBtn.onclick = () => showPage(cur - 1);
        nextBtn.onclick = () => showPage(cur + 1);

        dialog.append(titleBar, navBar, cacheBar, frame);
        lightbox.appendChild(dialog);
        document.body.appendChild(lightbox);
        setTimeout(() => (lightbox.style.opacity = "1"), 10);

        document.getElementById("mb-maximize-btn").onclick = () => {
            if (dialog.classList.contains("maximized")) {
                dialog.style.width = "90vw";
                dialog.style.height = "90vh";
                dialog.style.top = "";
                dialog.style.left = "";
                dialog.style.transform = "";
                dialog.classList.remove("maximized");
            } else {
                dialog.style.width = "100vw";
                dialog.style.height = "100vh";
                dialog.style.top = "0";
                dialog.style.left = "0";
                dialog.style.transform = "none";
                dialog.style.borderRadius = "0";
                dialog.classList.add("maximized");
            }
        };
        document.getElementById("mb-fullscreen-btn").onclick = function () {
            if (document.fullscreenElement) {
                if (document.exitFullscreen) document.exitFullscreen();
                else if (document.mozCancelFullScreen) document.mozCancelFullScreen();
                else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
                else if (document.msExitFullscreen) document.msExitFullscreen();
            } else if (frame.requestFullscreen) frame.requestFullscreen();
            else if (frame.mozRequestFullScreen) frame.mozRequestFullScreen();
            else if (frame.webkitRequestFullscreen) frame.webkitRequestFullscreen();
            else if (frame.msRequestFullscreen) frame.msRequestFullscreen();
        };
        document.getElementById("mb-close-btn").onclick = () => {
            lightbox.style.opacity = "0";
            setTimeout(() => (lightbox.style.display = "none"), 300);
        };
        lightbox.onclick = (evt) => {
            if (evt.target === lightbox) document.getElementById("mb-close-btn").click();
        };

        try {
            if (localStorage.getItem(COLLAPSE_KEY)) setCollapsed(true);
        } catch (err) {}

        // Restore last position. A tab saved by an older version is ignored so HB PDF is the default.
        const saved = readPosition();
        if (saved && saved.index >= 0 && saved.index < items.length) {
            const savedMode =
                saved.v === POS_VERSION && TABS.some((t) => t.mode === saved.tab) ? saved.tab : DEFAULT_MODE;
            showPage(saved.index, savedMode);
        } else {
            showPage(0, DEFAULT_MODE);
        }
    }

    // ------------------------------------------------------------------
    // Load index + sidebar button
    // ------------------------------------------------------------------
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.getURL) {
        fetch(chrome.runtime.getURL("book_ordered.json"))
            .then((r) => r.json())
            .then((data) => {
                items = data;
            })
            .catch(() => {});
    }

    function addSidebarButton() {
        const menu = document.getElementById("mainMenu");
        if (!menu) return;
        if (document.getElementById("mishnaberura-sidebar-li")) return;
        const li = document.createElement("li");
        li.className = "menu-item";
        li.id = "mishnaberura-sidebar-li";
        const btn = document.createElement("button");
        btn.innerHTML = "📖 משנה ברורה";
        btn.title = "פתח משנה ברורה";
        btn.style.cssText =
            "width:100%; text-align:left; border:none; cursor:pointer; font-size:16px; font-weight:bold; transition:0.3s; background:transparent;";
        btn.addEventListener("mouseover", () => {
            btn.style.background = "#f0f0f0";
            btn.style.transform = "translateX(4px)";
        });
        btn.addEventListener("mouseout", () => {
            btn.style.background = "";
            btn.style.transform = "";
        });
        btn.addEventListener("click", (evt) => {
            evt.preventDefault();
            evt.stopPropagation();
            openLightbox();
        });
        li.appendChild(btn);
        menu.appendChild(li);
    }

    if (document.getElementById("mainMenu")) addSidebarButton();
    else document.addEventListener("DOMContentLoaded", addSidebarButton, { once: true });
})();