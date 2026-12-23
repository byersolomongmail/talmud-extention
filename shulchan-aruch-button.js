!(function () {
    "use strict";

    if (window.__shulchanAruchButtonLoaded) return;
    window.__shulchanAruchButtonLoaded = true;

    // ------------------------------------------------------------------
    // State
    // ------------------------------------------------------------------
    let items = []; // convertcsv.json rows
    let sections = {}; // section_id -> section_name
    let simanim = {}; // section_id -> { siman_id -> {letter, title} }
    let commentaries = {}; // `${section}_${siman}` -> [{id, name}]
    let curChelek = "";
    let curSiman = "";
    let curPage = ""; // commentary / page id, e.g. "oc123" (changes with ◁ ▷ paging)
    let simanIds = []; // sorted siman ids of the current chelek
    let busy = false;

    let chelekSel, simanSel, commSel, headerEl, frame, pageLabel, miniLabel, miniPrev;

    const POS_KEY = "shulchanaruch_lastPosition";
    const COUNT_KEY = "shulchanaruch_cacheCount";
    const BM_KEY = "shulchanaruch_bookmarks";
    const COLLAPSE_KEY = "shulchanaruch_headerCollapsed";
    const MINI_POS_KEY = "shulchanaruch_miniPos";
    const TUR_BASE = "https://beta.hebrewbooks.org/tursa/";
    const VIEW_HASH = "#toolbar=1&navpanes=0&statusbar=0&view=FitH";
    const ALHATORAH = { oc: "Orach_Chayyim", yd: "Yoreh_Deah", eh: "Even_HaEzer", cm: "Choshen_Mishpat" };

    // ------------------------------------------------------------------
    // Saved position + bookmarks (localStorage)
    // ------------------------------------------------------------------
    function savePosition() {
        try {
            localStorage.setItem(
                POS_KEY,
                JSON.stringify({ chelek: curChelek, simanId: curSiman, commentaryId: curPage })
            );
        } catch (err) {}
    }
    function readPosition() {
        try {
            return JSON.parse(localStorage.getItem(POS_KEY) || "null");
        } catch (err) {
            return null;
        }
    }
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
    // PDF ids / URLs (cache key = URL without the #hash)
    // ------------------------------------------------------------------
    function parseId(id) {
        const m = /^(.*?)(\d+)$/.exec(id);
        return m ? { prefix: m[1], num: parseInt(m[2], 10), width: m[2].length } : null;
    }
    function formatId(p, num) {
        return p.prefix + String(Math.max(1, num)).padStart(p.width, "0");
    }
    function pdfUrl(id) {
        return TUR_BASE + id + ".pdf";
    }
    function resolveUrl(url) {
        return typeof window.getCachedPdfUrl === "function" ? window.getCachedPdfUrl(url) : url;
    }
    function isShulchanAruchKey(key) {
        return typeof key === "string" && key.startsWith(TUR_BASE);
    }
    // ids of the current page followed by the next `extra` pages
    function idsFrom(id, extra) {
        const p = parseId(id);
        if (!p) return [id];
        const out = [];
        for (let i = 0; i <= extra; i++) out.push(formatId(p, p.num + i));
        return out;
    }

    // ------------------------------------------------------------------
    // Cache layer – shares the "offlinePdfs" store with offline-manager.js, so
    // window.getCachedPdfUrl() picks these up automatically.
    // ------------------------------------------------------------------
    function cacheAvailable() {
        return typeof openDB === "function" && typeof dbPut === "function" && typeof dbGetAllKeys === "function";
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

    // ------------------------------------------------------------------
    // Navigation
    // ------------------------------------------------------------------
    function showPdf() {
        if (!curPage) return;
        frame.src = resolveUrl(pdfUrl(curPage) + VIEW_HASH);
        const p = parseId(curPage);
        if (pageLabel) pageLabel.textContent = p ? `עמוד ${p.num}` : curPage;
        if (miniLabel) miniLabel.textContent = p ? String(p.num) : curPage;
        if (miniPrev) miniPrev.disabled = !!p && p.num <= 1;
    }
    function onChelekChange() {
        curChelek = chelekSel.value;
        simanSel.innerHTML = "";
        const group = simanim[curChelek] || {};
        simanIds = Object.keys(group).sort((a, b) => Number(a) - Number(b));
        simanIds.forEach((id) => {
            const o = document.createElement("option");
            o.value = id;
            o.textContent = `${group[id].letter} - ${group[id].title}`;
            simanSel.appendChild(o);
        });
        if (simanSel.options.length > 0) {
            curSiman = simanSel.value;
            onSimanChange();
        }
    }
    function onSimanChange() {
        curSiman = simanSel.value;
        const list = commentaries[`${curChelek}_${curSiman}`] || [];
        commSel.innerHTML = "";
        list.forEach((c) => {
            const o = document.createElement("option");
            o.value = c.id;
            o.textContent = c.name;
            commSel.appendChild(o);
        });
        const s = simanim[curChelek][curSiman];
        headerEl.textContent = `${sections[curChelek]} ${s.letter} - ${s.title}`;
        if (list.length > 0) {
            curPage = commSel.value;
            showPdf();
            savePosition();
        }
    }
    function hasOption(sel, value) {
        return Array.from(sel.options).some((o) => o.value === String(value));
    }
    // Jump to an exact (chelek, siman, page id) – used for the saved position and bookmarks.
    function goTo(chelek, simanId, pageId) {
        if (!sections[chelek]) return;
        chelekSel.value = chelek;
        onChelekChange();
        if (simanId != null && hasOption(simanSel, simanId)) {
            simanSel.value = String(simanId);
            onSimanChange();
        }
        if (pageId) {
            curPage = pageId;
            if (hasOption(commSel, pageId)) commSel.value = pageId;
            showPdf();
            savePosition();
        }
    }
    function prevSiman() {
        const i = simanIds.indexOf(curSiman);
        if (i > 0) {
            curSiman = simanIds[i - 1];
            simanSel.value = curSiman;
            onSimanChange();
        }
    }
    function nextSiman() {
        const i = simanIds.indexOf(curSiman);
        if (i < simanIds.length - 1) {
            curSiman = simanIds[i + 1];
            simanSel.value = curSiman;
            onSimanChange();
        }
    }
    // Continuous paging inside the PDF, independent of the siman index
    function prevPage() {
        const p = curPage && parseId(curPage);
        if (!p || p.num <= 1) return;
        curPage = formatId(p, p.num - 1);
        showPdf();
        savePosition();
    }
    function nextPage() {
        const p = curPage && parseId(curPage);
        if (!p) return;
        curPage = formatId(p, p.num + 1);
        showPdf();
        savePosition();
    }
    function hebrewLetterValue(str) {
        const v = {
            "א": 1, "ב": 2, "ג": 3, "ד": 4, "ה": 5, "ו": 6, "ז": 7, "ח": 8, "ט": 9, "י": 10,
            "כ": 20, "ל": 30, "מ": 40, "נ": 50, "ס": 60, "ע": 70, "פ": 80, "צ": 90,
            "ק": 100, "ר": 200, "ש": 300, "ת": 400, "ך": 20, "ם": 40, "ן": 50, "ף": 80, "ץ": 90,
        };
        return str.split("").reduce((sum, ch) => sum + (v[ch] || 0), 0);
    }
    function openAlHaTorah() {
        const sec = ALHATORAH[curChelek];
        if (sec && curSiman) {
            const n = hebrewLetterValue(simanim[curChelek][curSiman].letter);
            if (n > 0) window.open(`https://turshulchanarukh.alhatorah.org/Full/${sec}/${n}`, "_blank");
            else alert("שגיאה בהמרת אותיות סימן למספר");
        } else alert("לא נמצא מיפוי לחלק זה או סימן לא מוגדר");
    }
    function toggleFullscreen() {
        if (document.fullscreenElement) {
            if (document.exitFullscreen) document.exitFullscreen();
            else if (document.mozCancelFullScreen) document.mozCancelFullScreen();
            else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
            else if (document.msExitFullscreen) document.msExitFullscreen();
        } else if (frame.requestFullscreen) frame.requestFullscreen();
        else if (frame.mozRequestFullScreen) frame.mozRequestFullScreen();
        else if (frame.webkitRequestFullscreen) frame.webkitRequestFullscreen();
        else if (frame.msRequestFullscreen) frame.msRequestFullscreen();
    }

    // ------------------------------------------------------------------
    // Lightbox
    // ------------------------------------------------------------------
    function mk(tag, css, text) {
        const el = document.createElement(tag);
        if (css) el.style.cssText = css;
        if (text != null) el.textContent = text;
        return el;
    }

    function openLightbox() {
        let lightbox = document.getElementById("shulchan-aruch-lightbox");
        if (lightbox) {
            lightbox.style.display = "flex";
            lightbox.style.opacity = "1";
            return;
        }
        if (!items.length) {
            alert("Shulchan Aruch index is still loading — try again in a moment.");
            return;
        }

        lightbox = mk(
            "div",
            "position:fixed; top:0; left:0; width:100vw; height:100vh; background:rgba(0,0,0,0.7); z-index:10000; display:flex; align-items:center; justify-content:center; opacity:0; transition:opacity 0.3s;"
        );
        lightbox.id = "shulchan-aruch-lightbox";
        const dialog = mk(
            "div",
            "width:90vw; height:90vh; background:white; border-radius:12px; overflow:hidden; display:flex; flex-direction:column; box-shadow:0 10px 30px rgba(0,0,0,0.5); transition:all 0.3s;"
        );
        dialog.classList.add("lightbox-dialog");

        const top = mk("div", "background:#2c3e50; flex-shrink:0;");

        // ---- title bar ----
        const titleBar = mk(
            "div",
            "padding:10px 16px; display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid #3d5166;"
        );
        titleBar.appendChild(mk("span", "color:white; font-weight:bold; font-size:18px;", "📖 שולחן ערוך / טור"));
        const winBtns = mk("div", "display:flex; align-items:center; gap:6px;");
        const winCss = "background:none;border:none;color:white;font-size:20px;cursor:pointer;padding:2px 6px;";
        const maxBtn = mk("button", winCss, "🗖");
        const fsBtn = mk("button", winCss, "⛶");
        const closeBtn = mk("button", winCss.replace("20px", "22px"), "✕");
        fsBtn.onclick = toggleFullscreen;
        winBtns.append(maxBtn, fsBtn, closeBtn);
        titleBar.appendChild(winBtns);

        // ---- navigation row ----
        const navBar = mk("div", "padding:8px 12px; display:flex; align-items:center; flex-wrap:wrap; gap:8px;");
        const blue = "background:#3498db;color:white;padding:5px 10px;border:none;border-radius:4px;cursor:pointer;white-space:nowrap;font-size:13px;";
        const dark = "background:#34495e;border:none;color:white;padding:5px 12px;border-radius:4px;cursor:pointer;font-size:15px;";
        const orange = "background:#e67e22;border:none;color:white;padding:5px 10px;border-radius:4px;cursor:pointer;white-space:nowrap;font-size:13px;";
        const selCss = "padding:5px;border-radius:4px;background:white;color:black;font-size:13px;";

        chelekSel = mk("select", selCss);
        for (const id in sections) {
            const o = document.createElement("option");
            o.value = id;
            o.textContent = sections[id];
            chelekSel.appendChild(o);
        }
        chelekSel.onchange = onChelekChange;
        const prevSimanBtn = mk("button", dark, "⟵");
        prevSimanBtn.onclick = prevSiman;
        simanSel = mk("select", selCss + "min-width:180px;flex:1;max-width:280px;");
        simanSel.onchange = onSimanChange;
        const nextSimanBtn = mk("button", dark, "⟶");
        nextSimanBtn.onclick = nextSiman;
        commSel = mk("select", selCss + "min-width:140px;");
        commSel.onchange = () => {
            curPage = commSel.value;
            showPdf();
            savePosition();
        };
        const pageBackBtn = mk("button", orange, "◁ עמוד קודם");
        const pageNextBtn = mk("button", orange, "עמוד הבא ▷");
        pageBackBtn.title = pageNextBtn.title = "דפדוף רציף ב-PDF, ללא קשר לאינדקס הסימנים";
        pageBackBtn.onclick = prevPage;
        pageNextBtn.onclick = nextPage;
        pageLabel = mk("span", "color:#ecf0f1;font-size:12px;white-space:nowrap;padding:0 4px;");
        const alBtn = mk("button", blue, "Al HaTorah");
        alBtn.onclick = openAlHaTorah;
        const sikBtn = mk("button", blue, "סיכומים");
        sikBtn.onclick = () => window.open("https://www.smicha.co.il/sikumim_categories.php?it=1", "_blank");
        const cacheToggleBtn = mk(
            "button",
            "background:#8e44ad;color:white;padding:5px 10px;border:none;border-radius:4px;cursor:pointer;white-space:nowrap;font-size:13px;",
            "💾 Cache"
        );
        cacheToggleBtn.title = "Show / hide the caching and bookmark options";
        const shrinkBtn = mk("button", dark + "margin-left:auto;", "⇤");
        shrinkBtn.title = "Shrink the header into small movable ← → buttons";

        navBar.append(
            chelekSel, prevSimanBtn, simanSel, nextSimanBtn, commSel,
            pageBackBtn, pageLabel, pageNextBtn, alBtn, sikBtn, cacheToggleBtn, shrinkBtn
        );

        // ---- cache + bookmark bar ----
        const cacheBar = mk(
            "div",
            "padding:6px 12px; background:#dfe6e9; display:none; align-items:center; gap:8px; flex-wrap:wrap; font-size:13px; border-top:1px solid #bdc3c7;"
        );
        const countLabel = mk("label", "font-weight:bold;", "Next pages:");
        const countInput = mk("input", "width:56px; padding:4px;");
        countInput.type = "number";
        countInput.min = "1";
        countInput.max = "50";
        countInput.value = String(readCacheCount());
        const getCount = () => Math.max(1, Math.min(50, parseInt(countInput.value) || 3));
        countInput.onchange = () => {
            countInput.value = String(getCount());
            try {
                localStorage.setItem(COUNT_KEY, countInput.value);
            } catch (err) {}
        };
        const small = "padding:5px 10px;font-size:12px;color:white;border:none;border-radius:6px;cursor:pointer;background:";
        const cacheBtn = mk("button", small + "#27ae60", "⬇ Cache this + next");
        cacheBtn.title = "Download the current PDF page and the next N pages";
        const delPageBtn = mk("button", small + "#c0392b", "🗑 Delete this page");
        const delRangeBtn = mk("button", small + "#c0392b", "🗑 Delete this + next");
        const delAllBtn = mk("button", small + "#7f1d1d", "🗑 Delete all Shulchan Aruch");
        delAllBtn.title = "Remove every cached Shulchan Aruch / Tur page";
        const pageStatus = mk("span", "font-weight:bold; margin-left:6px;");
        const totalStatus = mk("span", "color:#555; margin-left:auto;");
        const progress = mk("span", "color:#555; flex-basis:100%;");

        // bookmarks
        const bmRow = mk("div", "display:flex; align-items:center; gap:8px; flex-wrap:wrap; flex-basis:100%;");
        const bmBtn = mk("button", small + "#2980b9", "🔖 Bookmark this page");
        bmBtn.title = "Save the current position as a bookmark (the page itself is not cached)";
        const bmSelect = mk("select", "padding:5px; font-size:13px; min-width:240px; max-width:420px;");
        bmSelect.title = "Jump to a bookmark";
        const bmDelBtn = mk("button", small + "#c0392b", "🗑 Delete bookmark");
        bmDelBtn.title = "Delete the bookmark selected in the dropdown";
        bmRow.append(bmBtn, bmSelect, bmDelBtn);

        cacheBar.append(
            countLabel, countInput, cacheBtn, delPageBtn, delRangeBtn, delAllBtn,
            pageStatus, totalStatus, bmRow, progress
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
        async function refreshStatus() {
            if (!cacheAvailable()) {
                pageStatus.textContent = "Cache unavailable (offline-manager.js not loaded)";
                return;
            }
            const keys = await getCachedKeys();
            const mine = [...keys].filter(isShulchanAruchKey).length;
            pageStatus.textContent = `This page ${curPage && keys.has(pdfUrl(curPage)) ? "✓ cached" : "✗ not cached"}`;
            totalStatus.textContent = `${mine} page(s) cached`;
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
                console.error("[ShulchanAruch]", err);
                progress.textContent = "Error: " + (err && err.message ? err.message : err);
            } finally {
                setBusy(false);
                await refreshStatus();
            }
        }
        cacheBtn.onclick = () =>
            runJob(async () => {
                const ids = idsFrom(curPage, getCount());
                const keys = await getCachedKeys();
                let failed = 0;
                for (let i = 0; i < ids.length; i++) {
                    const url = pdfUrl(ids[i]);
                    progress.textContent = `Caching ${i + 1}/${ids.length} — ${ids[i]}…`;
                    if (keys.has(url)) continue;
                    try {
                        await cacheUrl(url);
                        keys.add(url);
                    } catch (err) {
                        console.warn("[ShulchanAruch] cache failed:", url, err);
                        failed++;
                    }
                }
                progress.textContent = failed
                    ? `Done: ${ids.length - failed}/${ids.length} cached, ${failed} failed (see console).`
                    : `Cached ${ids.length} page(s) ✓`;
            });
        delPageBtn.onclick = () =>
            runJob(async () => {
                await uncacheUrl(pdfUrl(curPage));
                progress.textContent = `Deleted ${curPage} from the cache.`;
            });
        delRangeBtn.onclick = () =>
            runJob(async () => {
                const ids = idsFrom(curPage, getCount());
                if (!confirm(`Delete cached copies of ${ids.length} page(s)?`)) return;
                for (const id of ids) await uncacheUrl(pdfUrl(id));
                progress.textContent = `Deleted ${ids.length} page(s) from the cache.`;
            });
        delAllBtn.onclick = () =>
            runJob(async () => {
                const keys = [...(await getCachedKeys())].filter(isShulchanAruchKey);
                if (!keys.length) {
                    progress.textContent = "Nothing cached for Shulchan Aruch.";
                    return;
                }
                if (!confirm(`Delete ALL ${keys.length} cached Shulchan Aruch file(s)?`)) return;
                for (const key of keys) await uncacheUrl(key);
                progress.textContent = `Deleted ${keys.length} cached file(s).`;
            });
        cacheToggleBtn.onclick = () => {
            const show = cacheBar.style.display === "none";
            cacheBar.style.display = show ? "flex" : "none";
            cacheToggleBtn.style.background = show ? "#6c3483" : "#8e44ad";
            if (show) refreshStatus();
        };

        // ---- bookmarks ----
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
            if (!curSiman || !curPage) return;
            const s = simanim[curChelek][curSiman];
            const p = parseId(curPage);
            const fallback = `${sections[curChelek]} ${s.letter} - ${s.title}${p ? " · עמוד " + p.num : ""}`;
            const name = prompt("Bookmark name:", fallback);
            if (name === null) return;
            const list = readBookmarks();
            list.push({ chelek: curChelek, simanId: curSiman, commentaryId: curPage, label: name.trim() || fallback });
            writeBookmarks(list);
            renderBookmarks(list.length - 1);
        };
        bmSelect.onchange = () => {
            if (bmSelect.value === "") return;
            const b = readBookmarks()[parseInt(bmSelect.value)];
            if (b) goTo(b.chelek, b.simanId, b.commentaryId);
        };
        bmDelBtn.onclick = () => {
            if (bmSelect.value === "") return;
            const list = readBookmarks();
            list.splice(parseInt(bmSelect.value), 1);
            writeBookmarks(list);
            renderBookmarks();
        };
        renderBookmarks();

        top.append(titleBar, navBar, cacheBar);
        dialog.appendChild(top);

        // ---- shrunk header: small movable ← → buttons (continuous page paging) ----
        const mini = mk(
            "div",
            "position:absolute; z-index:10; display:none; align-items:center; gap:4px; padding:4px 6px; background:rgba(44,62,80,0.92); border-radius:8px; box-shadow:0 2px 10px rgba(0,0,0,0.4); touch-action:none; user-select:none;"
        );
        const grip = mk("span", "color:#bdc3c7; cursor:move; font-size:18px; padding:0 4px; line-height:1;", "⠿");
        grip.title = "Drag to move";
        const miniBtn = "background:#3498db;color:white;border:none;border-radius:6px;cursor:pointer;padding:4px 10px;";
        miniPrev = mk("button", miniBtn, "←");
        const miniNext = mk("button", miniBtn, "→");
        miniPrev.title = "◁ עמוד קודם";
        miniNext.title = "עמוד הבא ▷";
        miniLabel = mk("span", "color:white; font-size:12px; min-width:34px; text-align:center;");
        const miniExpand = mk("button", "background:#34495e;color:white;border:none;border-radius:6px;cursor:pointer;padding:4px 8px;", "⤢");
        miniExpand.title = "Expand the header";
        miniPrev.onclick = prevPage;
        miniNext.onclick = nextPage;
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
            titleBar.style.padding = collapsed ? "0" : "10px 16px";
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

        // ---- viewer ----
        const body = mk("div", "flex:1; position:relative; overflow:hidden; display:flex; flex-direction:column;");
        headerEl = mk("div", "padding:2px; background:#f0f0f0; text-align:center; font-weight:bold;");
        frame = mk("iframe", "flex:1; width:100%; border:none;");
        body.append(headerEl, frame);
        dialog.appendChild(body);
        lightbox.appendChild(dialog);
        document.body.appendChild(lightbox);
        setTimeout(() => (lightbox.style.opacity = "1"), 10);

        maxBtn.onclick = () => {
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
        closeBtn.onclick = () => {
            lightbox.style.opacity = "0";
            setTimeout(() => (lightbox.style.display = "none"), 300);
        };
        lightbox.onclick = (evt) => {
            if (evt.target === lightbox) closeBtn.click();
        };

        // refresh the cached marker whenever the page changes
        const origShow = showPdf;
        showPdf = function () {
            origShow();
            if (cacheBar.style.display !== "none") refreshStatus();
        };

        try {
            if (localStorage.getItem(COLLAPSE_KEY)) setCollapsed(true);
        } catch (err) {}

        // restore last position
        const saved = readPosition();
        if (saved && saved.chelek && sections[saved.chelek]) {
            goTo(saved.chelek, saved.simanId, saved.commentaryId);
        } else {
            chelekSel.value = Object.keys(sections)[0];
            onChelekChange();
        }
    }

    // ------------------------------------------------------------------
    // Load index + sidebar button
    // ------------------------------------------------------------------
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.getURL) {
        fetch(chrome.runtime.getURL("convertcsv.json"))
            .then((r) => r.json())
            .then((data) => {
                items = data;
                items.forEach((row) => {
                    if (!sections[row.section_id]) sections[row.section_id] = row.section_name;
                });
                simanim = {};
                commentaries = {};
                items.forEach((row) => {
                    const sec = row.section_id,
                        key = `${sec}_${row.siman_id}`;
                    simanim[sec] = simanim[sec] || {};
                    if (!simanim[sec][row.siman_id])
                        simanim[sec][row.siman_id] = { letter: row.siman_letter, title: row.siman_title };
                    commentaries[key] = commentaries[key] || [];
                    commentaries[key].push({ id: row.commentary_id, name: row.commentary_name });
                });
            })
            .catch(() => {});
    }

    function addSidebarButton() {
        const menu = document.getElementById("mainMenu");
        if (!menu || document.getElementById("shulchan-aruch-sidebar-li")) return;
        const li = document.createElement("li");
        li.className = "menu-item";
        li.id = "shulchan-aruch-sidebar-li";
        const btn = mk(
            "button",
            "width:100%; text-align:left; border:none; cursor:pointer; font-size:16px; font-weight:bold; transition:0.3s; background:transparent;"
        );
        btn.innerHTML = "📖 שולחן ערוך / טור";
        btn.title = "פתח שולחן ערוך";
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
    setTimeout(addSidebarButton, 100);
})();