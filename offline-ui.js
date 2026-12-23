!(function () {
    "use strict";
    const e = window.TalmudOfflineManager,
        n = document.createElement("style");
    (n.textContent =
        "\n/* ---- Offline Panel ---- */\n#offlinePanel {\n  position: fixed;\n  bottom: 18px;\n  right: 18px;\n  z-index: 99999;\n  background: #1e293b;\n  color: #e2e8f0;\n  border-radius: 14px;\n  box-shadow: 0 8px 32px rgba(0,0,0,0.45);\n  width: 340px;\n  font-family: 'Segoe UI', Arial, sans-serif;\n  font-size: 13px;\n  overflow: hidden;\n  transition: all 0.25s cubic-bezier(0.16,1,0.3,1);\n  user-select: none;\n}\n#offlinePanel.minimized { width: 48px; height: 48px; border-radius: 50%; cursor: pointer; }\n#offlinePanel.minimized #offlinePanelBody { display: none; }\n#offlinePanel.minimized #offlinePanelHeader { border-radius: 50%; padding: 0; justify-content: center; align-items: center; height: 48px; }\n#offlinePanel.minimized #offlinePanelTitle,\n#offlinePanel.minimized #offlinePanelHeaderBtns { display: none; }\n#offlinePanelHeader {\n  display: flex; align-items: center; justify-content: space-between;\n  padding: 10px 14px;\n  background: #0f172a;\n  cursor: move;\n  border-bottom: 1px solid #334155;\n}\n#offlinePanelTitle { font-weight: 700; font-size: 13px; letter-spacing: 0.02em; display: flex; align-items: center; gap: 6px; }\n#offlinePanelTitle .dot {\n  width: 8px; height: 8px; border-radius: 50%;\n  background: #ef4444; display: inline-block;\n  transition: background 0.3s;\n}\n#offlinePanelTitle .dot.online { background: #22c55e; }\n#offlinePanelTitle .dot.cached { background: #f59e0b; }\n#offlinePanelHeaderBtns { display: flex; gap: 4px; }\n#offlinePanelHeaderBtns button {\n  background: none; border: none; color: #94a3b8; cursor: pointer;\n  font-size: 15px; padding: 2px 5px; border-radius: 4px;\n  transition: color 0.15s, background 0.15s;\n}\n#offlinePanelHeaderBtns button:hover { color: #e2e8f0; background: #1e293b; }\n#offlinePanelBody { padding: 12px 14px; display: flex; flex-direction: column; gap: 10px; }\n\n/* Toggle row */\n.offline-toggle-row {\n  display: flex; align-items: center; justify-content: space-between;\n}\n.offline-toggle-label { font-weight: 600; color: #cbd5e1; font-size: 13px; }\n.offline-toggle {\n  position: relative; width: 42px; height: 22px;\n}\n.offline-toggle input { opacity: 0; width: 0; height: 0; }\n.offline-toggle-slider {\n  position: absolute; inset: 0; background: #334155; border-radius: 22px;\n  cursor: pointer; transition: background 0.2s;\n}\n.offline-toggle-slider:before {\n  content: ''; position: absolute; height: 16px; width: 16px;\n  left: 3px; top: 3px; background: #e2e8f0; border-radius: 50%;\n  transition: transform 0.2s;\n}\n.offline-toggle input:checked + .offline-toggle-slider { background: #3b82f6; }\n.offline-toggle input:checked + .offline-toggle-slider:before { transform: translateX(20px); }\n\n/* Scope selector */\n.offline-scope-row { display: flex; gap: 6px; flex-wrap: wrap; }\n.offline-scope-btn {\n  flex: 1; padding: 6px 4px; border: 1px solid #334155; border-radius: 8px;\n  background: #0f172a; color: #94a3b8; cursor: pointer; font-size: 12px;\n  font-weight: 500; text-align: center; transition: all 0.15s;\n  min-width: 60px;\n}\n.offline-scope-btn.active, .offline-scope-btn:hover {\n  border-color: #3b82f6; color: #93c5fd; background: #1e3a5f;\n}\n.offline-scope-btn.active { font-weight: 700; }\n\n/* Download button */\n#offlineDownloadBtn {\n  width: 100%; padding: 8px; border-radius: 8px; border: none;\n  background: #2563eb; color: #fff; font-weight: 700; font-size: 13px;\n  cursor: pointer; transition: background 0.15s;\n}\n#offlineDownloadBtn:hover { background: #1d4ed8; }\n#offlineDownloadBtn:disabled { background: #1e3a5f; color: #64748b; cursor: not-allowed; }\n\n/* Progress */\n#offlineProgressWrap { display: none; }\n#offlineProgressWrap.show { display: block; }\n.offline-progress-bar-bg {\n  background: #1e293b; border-radius: 8px; height: 8px; overflow: hidden;\n  border: 1px solid #334155;\n}\n.offline-progress-bar {\n  height: 100%; background: #3b82f6; border-radius: 8px;\n  transition: width 0.2s; width: 0%;\n}\n.offline-progress-label { font-size: 11px; color: #64748b; margin-top: 4px; }\n\n/* Stats */\n.offline-stats { font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }\n#offlineClearBtn {\n  font-size: 11px; color: #ef4444; background: none; border: none;\n  cursor: pointer; padding: 0; text-decoration: underline;\n}\n#offlineClearBtn:hover { color: #fca5a5; }\n\n/* Status badge */\n.offline-status-badge {\n  display: inline-flex; align-items: center; gap: 5px;\n  padding: 3px 8px; border-radius: 20px;\n  font-size: 11px; font-weight: 600;\n  background: #0f172a; border: 1px solid #334155;\n}\n.offline-status-badge.mode-offline { border-color: #f59e0b; color: #fbbf24; }\n.offline-status-badge.mode-online  { border-color: #22c55e; color: #4ade80; }\n\n/* Offline viewer inside draggable frame */\n.offline-viewer { padding: 12px; font-size: 15px; line-height: 1.8; height: calc(100% - 30px); overflow-y: auto; }\n.offline-title { font-size: 13px; color: #64748b; margin-bottom: 10px; font-weight: 600; }\n.offline-segment { border-bottom: 1px solid #f0f0f0; padding-bottom: 8px; margin-bottom: 8px; }\n.he-text { direction: rtl; font-size: 16px; margin-bottom: 4px; }\n.en-text { direction: ltr; font-size: 13px; color: #555; }\n.offline-error { color: #ef4444; padding: 20px; text-align: center; font-size: 14px; }\n\n/* Resize handle visual indicator */\n.resize-drag {\n  min-width: 160px !important;\n  min-height: 100px !important;\n}\n.resize-drag::after {\n  content: '⤡';\n  position: absolute;\n  bottom: 2px;\n  right: 4px;\n  font-size: 14px;\n  color: rgba(0,0,0,0.25);\n  pointer-events: none;\n  line-height: 1;\n}\n"),
        document.head.appendChild(n);
    const t = document.createElement("div");
    (t.id = "offlinePanel"),
        (t.style.display = "none"),
        (t.innerHTML =
            '\n<div id="offlinePanelHeader">\n  <div id="offlinePanelTitle">\n    <span class="dot" id="offlineStatusDot"></span>\n    <span>📖 Offline Mode</span>\n  </div>\n  <div id="offlinePanelHeaderBtns">\n    <button id="offlinePanelMinBtn" title="Minimize">—</button>\n    <button id="offlinePanelCloseBtn" title="Close">✕</button>\n  </div>\n</div>\n<div id="offlinePanelBody">\n  <div class="offline-toggle-row">\n    <span class="offline-toggle-label">Offline Mode</span>\n    <label class="offline-toggle">\n      <input type="checkbox" id="offlineModeToggle">\n      <span class="offline-toggle-slider"></span>\n    </label>\n  </div>\n  <div style="font-size:11px;color:#475569;">\n    When enabled, Sefaria panels load from local cache instead of the internet.\n  </div>\n  \n  <div style="font-weight:600;color:#94a3b8;font-size:12px;margin-top:2px;">Select Options to Download</div>\n  <div id="offlineOptionsList" style="max-height:100px; overflow-y:auto; border: 1px solid #334155; border-radius: 6px; padding: 5px; background: #0f172a; font-size:11px; color:#cbd5e1;">\n     \x3c!-- Checkboxes will be populated here dynamically --\x3e\n     <div style="color:#64748b; font-style:italic;">Loading options...</div>\n  </div>\n\n  <div style="font-weight:600;color:#94a3b8;font-size:12px;margin-top:2px;">Download Scope</div>\n  <div class="offline-scope-row">\n    <button class="offline-scope-btn active" data-scope="page">This Daf<br><small>(2 sides)</small></button>\n    <button class="offline-scope-btn" data-scope="ten">Next 10<br><small>(20 sides)</small></button>\n    <button class="offline-scope-btn" data-scope="mesechta">Whole<br>Mesechta</button>\n  </div>\n  <button id="offlineDownloadBtn">⬇ Download All Sefaria Options</button>\n  <div id="offlineProgressWrap">\n    <div class="offline-progress-bar-bg"><div class="offline-progress-bar" id="offlineProgressBar"></div></div>\n    <div class="offline-progress-label" id="offlineProgressLabel">Preparing…</div>\n  </div>\n  <div class="offline-stats">\n    <span id="offlineCacheCount">Cache: 0 items</span>\n    <button id="offlineClearBtn">Clear Cache</button>\n  </div>\n  <div class="offline-status-badge mode-online" id="offlineStatusBadge">● Online</div>\n</div>\n'),
        document.body.appendChild(t);
    let o = { dragging: !1, ox: 0, oy: 0 };
    document.getElementById("offlinePanelHeader").addEventListener("mousedown", (e) => {
        if (e.target.closest("#offlinePanelHeaderBtns")) return;
        o.dragging = !0;
        const n = t.getBoundingClientRect();
        (o.ox = e.clientX - n.left), (o.oy = e.clientY - n.top), (t.style.transition = "none"), e.preventDefault();
    }),
        document.addEventListener("mousemove", (e) => {
            o.dragging &&
                ((t.style.left = e.clientX - o.ox + "px"),
                (t.style.top = e.clientY - o.oy + "px"),
                (t.style.bottom = "auto"),
                (t.style.right = "auto"));
        }),
        document.addEventListener("mouseup", () => {
            (o.dragging = !1), (t.style.transition = "");
        }),
        document.getElementById("offlinePanelMinBtn").addEventListener("click", () => {
            t.classList.toggle("minimized");
        }),
        t.addEventListener("click", (e) => {
            t.classList.contains("minimized") &&
                !e.target.closest("#offlinePanelHeaderBtns") &&
                t.classList.remove("minimized");
        }),
        document.getElementById("offlinePanelCloseBtn").addEventListener("click", () => {
            t.style.display = "none";
        });
    let i = "page";
    document.querySelectorAll(".offline-scope-btn").forEach((e) => {
        e.addEventListener("click", () => {
            document.querySelectorAll(".offline-scope-btn").forEach((e) => e.classList.remove("active")),
                e.classList.add("active"),
                (i = e.dataset.scope);
        });
    });
    const l = document.getElementById("offlineModeToggle");
    function a() {
        const n = document.getElementById("offlineStatusDot"),
            t = document.getElementById("offlineStatusBadge");
        e.isOfflineMode()
            ? (n.classList.add("cached"),
              n.classList.remove("online"),
              (t.className = "offline-status-badge mode-offline"),
              (t.textContent = "● Offline Mode Active"))
            : (n.classList.remove("cached"),
              n.classList.add("online"),
              (t.className = "offline-status-badge mode-online"),
              (t.textContent = "● Online"));
    }
   async function s() {
        // Small delay to ensure DB write transactions finish committing
        await new Promise(resolve => setTimeout(resolve, 100));
        const n = await e.getStorageStats();
        document.getElementById("offlineCacheCount").textContent = 
            `Cache: ${n.cachedItems} items (${n.pdfCount} PDFs)`;
    }
    function d() {
        const e = document.getElementById("offlineOptionsList");
        if (!e) return;
        const n = document.getElementById("cpMstr_ddlMesechtas"),
            t = n && n.selectedIndex >= 0 ? n.options[n.selectedIndex].getAttribute("english") || n.value : null;
        let o = window._sefariaOptionsRaw || [];
        if (0 === o.length) {
            const e = document.getElementById("mefarshim");
            e &&
                (o = Array.from(e.options)
                    .filter((e) => e.value && "0" !== e.value)
                    .map((e) => {
                        const n = {};
                        for (const t of e.attributes) n[t.name] = t.value;
                        return { attributes: n, text: e.text };
                    }));
        }
        const i = o.filter(
            (e) =>
                e.attributes &&
                e.attributes.mesechtos &&
                e.attributes.mesechtos.includes(t) &&
                e.attributes.SefariaName &&
                "0" !== e.attributes.value &&
                !e.attributes.SefariaName.startsWith("alHatorah")
        );
        0 !== i.length
            ? ((e.innerHTML =
                  '\n    <label style="display:flex; align-items:center; gap:5px; margin-bottom:4px; font-weight:bold; border-bottom:1px solid #334155; padding-bottom:4px;">\n      <input type="checkbox" id="offlineSelectAll" checked> Select All\n    </label>\n  '),
              i.forEach((n, t) => {
                  const o = n.text || n.attributes.SefariaName;
                  e.innerHTML += `\n      <label style="display:flex; align-items:center; gap:5px; margin-bottom:2px; cursor:pointer;">\n        <input type="checkbox" class="offline-opt-cb" value="${n.attributes.SefariaName}" checked>\n        ${o}\n      </label>\n    `;
              }),
              document.getElementById("offlineSelectAll").addEventListener("change", (e) => {
                  document.querySelectorAll(".offline-opt-cb").forEach((n) => (n.checked = e.target.checked));
              }))
            : (e.innerHTML =
                  '<div style="color:#64748b; font-style:italic;">No options available for this Mesechta.</div>');
    }
    e.loadOfflinePreference((e) => {
        (l.checked = e), a();
    }),
        a(),
        l.addEventListener("change", () => {
            e.setOfflineMode(l.checked), a();
        }),
        s(),
        document.getElementById("offlineDownloadBtn").addEventListener("click", async () => {
            const n = document.getElementById("offlineDownloadBtn"),
                t = document.getElementById("offlineProgressWrap"),
                o = document.getElementById("offlineProgressBar"),
                l = document.getElementById("offlineProgressLabel"),
                a = document.getElementById("cpMstr_ddlMesechtas"),
                d = document.getElementById("cpMstr_ddlDafim"),
                r = a && a.selectedIndex >= 0 ? a.options[a.selectedIndex] : null,
                f = d && d.selectedIndex >= 0 ? d.options[d.selectedIndex] : null;
            if (!r || !f) return void alert("Please select a Mesechta and Daf first.");
            const c = r.getAttribute("english") || r.value,
                p = f.value.includes("b") ? f.value : f.value + "a",
                g = parseInt(r.getAttribute("pages") || "60");
                const hbBookId = r.getAttribute("hbBook") || r.getAttribute("hbbook") || r.dataset?.hbbook || r.dataset?.hbBook;
console.log("Detected HebrewBooks ID for Mesechta:", hbBookId);
            let u = [];
            if (window._sefariaOptionsRaw && window._sefariaOptionsRaw.length > 0) u = window._sefariaOptionsRaw;
            else {
                const e = document.getElementById("mefarshim");
                e &&
                    Array.from(e.options).forEach((e) => {
                        if (!e.value || "0" === e.value) return;
                        const n = {};
                        for (const t of e.attributes) n[t.name] = t.value;
                        u.push({ attributes: n, text: e.textContent });
                    });
            }
            if (0 === u.length)
                return void alert(
                    "Sefaria options not loaded yet. Please wait for the page to fully load and try again."
                );
            (n.disabled = !0), t.classList.add("show"), (o.style.width = "0%"), (l.textContent = "Starting download…");
            const b = Array.from(document.querySelectorAll(".offline-opt-cb:checked")).map((e) => e.value);
            if (0 === b.length) return void alert("Please select at least one option to download.");
            const m = u.filter((e) => e.attributes && b.includes(e.attributes.SefariaName));
            (n.disabled = !0), t.classList.add("show"), (o.style.width = "0%"), (l.textContent = "Starting...");
            try {
                await e.downloadForScope(i, {
                    sefariaOptions: m,
                    currentMesechta: c,
                    currentDaf: p,
                    totalPages: g,
                    hbBook: hbBookId, // NEW: Pass the hbBook string down
                    onProgress: ({ done: e, total: n, ref: t, success: i }) => {
                        const a = n > 0 ? Math.round((e / n) * 100) : 0;
                        (o.style.width = a + "%"), (l.textContent = `${e}/${n} — ${i === false ? "✗" : "✓"} ${t || ""}`);
                    },
                    onComplete: ({ total: e, done: t, failed: i }) => {
                        (l.textContent = `Done! ${t - i.length}/${e} cached. ${i.length} failed.`),
                            (o.style.width = "100%"),
                            (n.disabled = !1),
                            s();
                    },
                });
            } catch (e) {}
        }),
        document.getElementById("offlineClearBtn").addEventListener("click", async () => {
            confirm("Clear all cached texts?") &&
                (await e.clearCache(),
                s(),
                (document.getElementById("offlineProgressLabel").textContent = "Cache cleared."));
        }),
        (window.toggleOfflinePanel = () => {
            (t.style.display = "none" === t.style.display ? "" : "none"), s(), "none" !== t.style.display && d();
        });
    const r = document.getElementById("toggleOffline");
    r && r.addEventListener("click", d);
    const f = document.getElementById("cpMstr_ddlMesechtas");
    f && f.addEventListener("change", d), setTimeout(d, 1e3);
})();
