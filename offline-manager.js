// --- 1. Add STORE_PDF to the Database Initialization ---
const DB_NAME = "TalmudExtOfflineDB",
    DB_VERSION = 5, // Bump to 3 to force the browser to upgrade the database
    STORE_TEXT = "sefariaTexts",
    STORE_META = "offlineMeta",
    STORE_PDF = "offlinePdfs";

let db;
async function openDB() {
    return (
        db ||
        new Promise((e, t) => {
            // IMPORTANT: Use DB_VERSION here instead of a hardcoded 1
            const n = indexedDB.open(DB_NAME, DB_VERSION);
            (n.onupgradeneeded = (e) => {
                const t = e.target.result;
                t.objectStoreNames.contains(STORE_TEXT) || t.createObjectStore(STORE_TEXT);
                t.objectStoreNames.contains(STORE_META) || t.createObjectStore(STORE_META);
                t.objectStoreNames.contains(STORE_PDF) || t.createObjectStore(STORE_PDF);
            }),
                (n.onsuccess = (t) => {
                    (db = t.target.result), e(db);
                }),
                (n.onerror = () => t(n.error));
        })
    );
}

// --- 2. Synchronous Memory Cache & getCachedPdfUrl ---
window._pdfBlobUrls = {};

// Chrome's built-in PDF viewer frequently fails to render blob: URLs whose origin is
// chrome-extension://... when embedded in an <iframe> (the native PDF plugin can't reliably
// reach into that origin's blob storage partition). data: URLs sidestep this entirely since
// they're self-contained and don't depend on any storage partition, so we convert PDFs to
// base64 data URLs instead of using URL.createObjectURL().
function blobToDataURL(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error || new Error("FileReader failed"));
        reader.readAsDataURL(blob);
    });
}

// Load all cached PDFs into memory as fast local URLs immediately
async function loadCachedPdfsIntoMemory() {
    const keys = await dbGetAllKeys(STORE_PDF);
    console.log(`[OfflinePDF] Loading ${keys.length} cached PDF(s) from IndexedDB:`, keys);
    for (const url of keys) {
        try {
            const blob = await dbGet(STORE_PDF, url);
            if (blob) {
                window._pdfBlobUrls[url] = await blobToDataURL(blob);
            }
        } catch(e) {
            console.error(`[OfflinePDF] Failed to load cached PDF ${url}:`, e);
        }
    }
    console.log(`[OfflinePDF] ${Object.keys(window._pdfBlobUrls).length} PDF data URL(s) ready in memory.`);
    swapMainIframeToCacheIfAvailable();
}
openDB().then(loadCachedPdfsIntoMemory);

// The initial page-load PDF (calcDaf()/changePage() in content.js) always fires before this
// async cache finishes loading, so it always starts out pointing at the live network URL.
// Once the cache is ready, check the currently-loaded PDF iframe and swap it over if we
// already have that page cached — this fixes the "first daf on load ignores the cache" race.
function swapMainIframeToCacheIfAvailable() {
    try {
        const iframe = document.querySelector("iframe[type='application/pdf']");
        if (!iframe || !iframe.src) return;
        const currentSrc = iframe.src;
        const cleanUrl = currentSrc.split('#')[0].split('?')[0];
        if (window._pdfBlobUrls[cleanUrl] && !currentSrc.startsWith('data:')) {
            const hash = currentSrc.includes('#') ? '#' + currentSrc.split('#')[1] : '';
            console.log(`[OfflinePDF] Swapping initial iframe to cached PDF for ${cleanUrl}`);
            iframe.src = window._pdfBlobUrls[cleanUrl] + hash;
        }
    } catch (e) {
        console.error("[OfflinePDF] Failed to swap main iframe to cache:", e);
    }
}

// The function checks memory for the file, and if not, uses the regular url
window.getCachedPdfUrl = function(url) {
    // Strip query parameters and hashes to match the clean URL stored in cache
    const cleanUrl = url.split('#')[0].split('?')[0];
    
    if (window._pdfBlobUrls && window._pdfBlobUrls[cleanUrl]) {
        // Re-append the original hash (like #toolbar=1) to the local blob URL so UI features still work
        const hash = url.includes('#') ? '#' + url.split('#')[1] : '';
        console.log("[OfflinePDF] Serving cached PDF for", cleanUrl);
        return window._pdfBlobUrls[cleanUrl] + hash;
    }
    
    console.log("[OfflinePDF] No cached PDF for", cleanUrl, "- falling back to network URL");
    // Fallback: If not found, return the normal web URL
    return url;
};

// --- 3. Update downloadForScope to Fetch PDFs ---
// Notice the newly added 'hbBook: h' parameter in the arguments list
async function downloadForScope(
    e,
    { sefariaOptions: t, currentMesechta: n, currentDaf: o, totalPages: r, hbBook: h, onProgress: a, onComplete: c }
) {
    const i = t.filter(
        (e) =>
            e.attributes.mesechtos &&
            e.attributes.mesechtos.includes(n) &&
            e.attributes.SefariaName &&
            "0" !== e.attributes.value &&
            !e.attributes.SefariaName.startsWith("alHatorah")
    );
    
    let s = "page" === e ? 2 : "ten" === e ? 20 : 2 * r;
    cacheIframeNavigation(s / 2);
    
    const f = getDafRange(o, s, r);
    
    // Safely calculate the total requests. If h (hbBook) is missing, don't add PDF counts
    const pdfCount = h ? f.length : 0;
    const l = (i.length * f.length) + pdfCount; 
    let d = 0;
    const u = [];

    // 2. Download and cache the PDFs with explicit MIME types and error tracking
    if (!h) {
        console.warn("[OfflinePDF] No hbBook id provided for this mesechta — skipping PDF download.");
    }
    if (h) {
        console.log(`[OfflinePDF] Starting PDF download for hbBook=${h}, ${f.length} daf(s):`, f);
        for (const daf of f) {
            // Real HebrewBooks page number, matching changePage()/calcDaf() in content.js:
            // side a -> 2*(dafNum-2)+1, side b -> 2*(dafNum-2)+2 (Talmud pagination starts at 2a)
            const side = daf.slice(-1);
            const dafNum = parseInt(daf, 10);
            const pageNum = 2 * (dafNum - 2) + (side === "b" ? 2 : 1);
            const pdfUrl = `https://beta.hebrewbooks.org/pagefeed/hebrewbooks_org_${h}_${pageNum}.pdf`;
            let isSuccess = false;
            
            try {
                console.log(`[OfflinePDF] Daf ${daf} -> page ${pageNum}. Fetching ${pdfUrl}`);
                const res = await fetch(pdfUrl);
                if (res.ok) {
                    const blob = await res.blob();
                    const pdfBlob = new Blob([blob], { type: 'application/pdf' });
                    
                    await dbPut(STORE_PDF, pdfUrl, pdfBlob); 
                    window._pdfBlobUrls[pdfUrl] = await blobToDataURL(pdfBlob);
                    isSuccess = true;
                    console.log(`[OfflinePDF] Cached Daf ${daf} (${pdfBlob.size} bytes) -> ${pdfUrl}`);
                    u.push({ success: true, ref: `PDF Daf ${daf}` });
                } else {
                    console.warn(`[OfflinePDF] Failed HTTP ${res.status} for Daf ${daf} -> ${pdfUrl}`);
                    u.push({ success: false, ref: `PDF Daf ${daf}`, error: `HTTP ${res.status}` });
                }
            } catch (err) {
                console.error(`[OfflinePDF] Error fetching Daf ${daf} -> ${pdfUrl}:`, err);
                u.push({ success: false, ref: `PDF Daf ${daf}`, error: err.message });
            }
            
            d++;
            a && a({ done: d, total: l, ref: `PDF Daf ${daf}`, success: isSuccess });
        }
    
    }

    // Existing Sefaria text download logic
    for (const e of i) {
        for (const t of f) {
            const o = await downloadAndCacheText(e.attributes.SefariaName, n, t, (e) => {
                d++;
                a && a({ done: d, total: l, ...e });
            });
            u.push(o);
        }
    }
        
    const failed = u.filter((e) => !e.success);
    return c && c({ total: l, done: d, failed: failed }), u;
}

// ... rest of file (getStorageStats, clearCache, etc.) remains unchanged. Ensure clearCache also clears STORE_PDF if desired.
async function dbGet(e, t) {
    const n = await openDB();
    return new Promise((o, r) => {
        const a = n.transaction(e, "readonly").objectStore(e).get(t);
        (a.onsuccess = () => o(a.result)), (a.onerror = () => r(a.error));
    });
}
async function dbPut(e, t, n) {
    const o = await openDB();
    return new Promise((r, a) => {
        const c = o.transaction(e, "readwrite").objectStore(e).put(n, t);
        (c.onsuccess = () => r()), (c.onerror = () => a(c.error));
    });
}
async function dbGetAllKeys(e) {
    const t = await openDB();
    return new Promise((n, o) => {
        const r = t.transaction(e, "readonly").objectStore(e).getAllKeys();
        (r.onsuccess = () => n(r.result)), (r.onerror = () => o(r.error));
    });
}
function buildSefariaRef(e, t, n) {
    const o = e.lastIndexOf("_"),
        r = e.substring(0, o + 1),
        a = e.lastIndexOf("?");
    return r + t + "." + n + (-1 !== a ? e.substring(a) : "");
}
function dafNumberToSide(e) {
    return e.includes("b") ? e : e + "a";
}
async function fetchSefariaText(e) {
    const t = `https://www.sefaria.org/api/texts/${encodeURIComponent(e)}?lang=he&context=0&pad=0`,
        n = await fetch(t);
    if (!n.ok) throw new Error(`HTTP ${n.status} for ${e}`);
    return n.json();
}
let _offlineModeActive = !1;
function isOfflineMode() {
    return _offlineModeActive;
}
function setOfflineMode(e) {
    (_offlineModeActive = e),
        "undefined" != typeof chrome && chrome.storage && chrome.storage.local.set({ offlineModeActive: e });
}
function loadOfflinePreference(e) {
    "undefined" != typeof chrome && chrome.storage
        ? chrome.storage.local.get("offlineModeActive", (t) => {
              (_offlineModeActive = !!t.offlineModeActive), e && e(_offlineModeActive);
          })
        : e && e(_offlineModeActive);
}
function cacheKey(e, t, n) {
    return `${e}__${t}__${n}`;
}
async function downloadAndCacheText(e, t, n, o) {
    const r = buildSefariaRef(e, t, n),
        a = cacheKey(e, t, n);
    try {
        const e = await fetchSefariaText(r);
        return await dbPut(STORE_TEXT, a, e), o && o({ success: !0, ref: r, key: a }), { success: !0, ref: r };
    } catch (e) {
        return o && o({ success: !1, ref: r, key: a, error: e.message }), { success: !1, ref: r, error: e.message };
    }
}
function getDafRange(e, t, n) {
    const o = [];
    let r = parseInt(e),
        a = e.includes("b") ? "b" : "a",
        c = 0;
    for (; c < t && r <= n + 1; ) o.push(r + a), "a" === a ? (a = "b") : ((a = "a"), r++), c++;
    return o;
}
async function cacheIframeNavigation(e) {
    const t = Array.from(document.querySelectorAll("button")),
        n = t.find((e) => e.textContent.includes("<<")),
        o = t.find((e) => e.textContent.includes(">>"));
    if (!o || !n) return;
    const r = document.getElementById("cpMstr_ddlDafim");
    r && r.value.includes("b") && (o.click(), await new Promise((e) => setTimeout(e, 1500)));
    const a = 2 * e - 1;
    for (let e = 0; e < a; e++) n.click(), await new Promise((e) => setTimeout(e, 1500));
    for (let e = 0; e < a; e++) o.click(), await new Promise((e) => setTimeout(e, 500));
}
async function getCachedText(e, t, n) {
    const o = cacheKey(e, t, n);
    return dbGet(STORE_TEXT, o);
}
async function isCached(e, t, n) {
    return null != (await getCachedText(e, t, n));
}
async function getStorageStats() {
    const textKeys = await dbGetAllKeys(STORE_TEXT);
    let pdfKeys = [];
    try {
        pdfKeys = await dbGetAllKeys(STORE_PDF);
    } catch (err) {
        console.warn("Could not retrieve PDF keys for stats:", err);
    }
    
    return { 
        cachedItems: textKeys.length + pdfKeys.length, 
        textCount: textKeys.length,
        pdfCount: pdfKeys.length,
        keys: textKeys 
    };
}
async function clearCache() {
    const e = await openDB();
    return new Promise((t, n) => {
        // Open transaction for both stores
        const transaction = e.transaction([STORE_TEXT, STORE_PDF], "readwrite");
        
        transaction.objectStore(STORE_TEXT).clear();
        transaction.objectStore(STORE_PDF).clear();
        
        transaction.oncomplete = () => {
            // Data URLs need no manual cleanup (unlike the old blob: URLs) — just drop the map
            window._pdfBlobUrls = {};
            t();
        };
        transaction.onerror = () => n(transaction.error);
    });
}
function buildOfflineHTML(e) {
    if (!e) return '<div class="offline-error">Text not cached. Please download while online.</div>';
    function t(e) {
        return e ? ("string" == typeof e ? [e] : Array.isArray(e) ? e.flat(1 / 0) : []) : [];
    }
    const n = t(e.he),
        o = t(e.text);
    let r = `<div class="offline-viewer" dir="rtl">\n    <div class="offline-title">${e.ref || e.title || ""}</div>`;
    const a = Math.max(n.length, o.length);
    if (0 === a) return r + '<div class="offline-segment">No text available for this selection.</div></div>';
    for (let e = 0; e < a; e++)
        (r += '<div class="offline-segment">'),
            n[e] && "" !== n[e].trim() && (r += `<div class="he-text" dir="rtl">${n[e]}</div>`),
            o[e] && "" !== o[e].trim() && (r += `<div class="en-text" dir="ltr">${o[e]}</div>`),
            (r += "</div>");
    return (r += "</div>"), r;
}
window.TalmudOfflineManager = {
    isOfflineMode: isOfflineMode,
    setOfflineMode: setOfflineMode,
    loadOfflinePreference: loadOfflinePreference,
    downloadForScope: downloadForScope,
    getCachedText: getCachedText,
    isCached: isCached,
    getStorageStats: getStorageStats,
    clearCache: clearCache,
    buildOfflineHTML: buildOfflineHTML,
    downloadAndCacheText: downloadAndCacheText,
    cacheKey: cacheKey,
    buildSefariaRef: buildSefariaRef,
    getDafRange: getDafRange,
};