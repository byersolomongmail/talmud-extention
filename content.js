function addIframeOverlays(t) {
    t.querySelectorAll("iframe").forEach((t) => {
        if (t.dataset.overlayActive) return;
        const e = document.createElement("div");
        (e.className = "iframe-drag-overlay"),
            (e.style.cssText = "position:absolute;inset:0;z-index:9999;cursor:inherit;");
        const n = t.parentElement,
            a = n.style.position;
        "static" === getComputedStyle(n).position &&
            ((n.style.position = "relative"), (n.dataset.overlayFixedPosition = a)),
            n.appendChild(e),
            (t.dataset.overlayActive = "1"),
            (t.dataset.overlayWrapper = "1");
    });
}
function removeIframeOverlays(t) {
    t.querySelectorAll(".iframe-drag-overlay").forEach((t) => t.remove()),
        t.querySelectorAll("iframe").forEach((t) => {
            delete t.dataset.overlayActive;
            const e = t.parentElement;
            e &&
                void 0 !== e.dataset.overlayFixedPosition &&
                ((e.style.position = e.dataset.overlayFixedPosition || ""), delete e.dataset.overlayFixedPosition);
        });
}
$.fn.toggleAttr = function (t, e) {
    return this.each(function () {
        e ? $(this).attr(t, !0) : $(this).removeAttr(t);
    });
};
let activeGesture = null;
window.addEventListener("mousemove", (t) => {
    if (!activeGesture) return;
    const { type: e, target: n } = activeGesture;
    if ("drag" === e) {
        const e = t.clientX - activeGesture.lastX,
            a = t.clientY - activeGesture.lastY;
        (activeGesture.lastX = t.clientX), (activeGesture.lastY = t.clientY);
        const o = (parseFloat(n.getAttribute("data-x")) || 0) + e,
            i = (parseFloat(n.getAttribute("data-y")) || 0) + a;
        (n.style.transform = `translate(${o}px,${i}px)`), n.setAttribute("data-x", o), n.setAttribute("data-y", i);
    } else if ("resize" === e) {
        const e = t.clientX - activeGesture.lastX,
            a = t.clientY - activeGesture.lastY;
        (activeGesture.lastX = t.clientX), (activeGesture.lastY = t.clientY);
        let { w: o, h: i, dataX: r, dataY: s } = activeGesture;
        const l = activeGesture.edge;
        l.right && (o += e),
            l.bottom && (i += a),
            l.left && ((o -= e), (r += e)),
            l.top && ((i -= a), (s += a)),
            (o = Math.max(160, Math.min(o, 0.95 * window.innerWidth))),
            (i = Math.max(100, Math.min(i, 0.9 * window.innerHeight))),
            (n.style.width = o + "px"),
            (n.style.height = i + "px"),
            (n.style.transform = `translate(${r}px,${s}px)`),
            n.setAttribute("data-x", r),
            n.setAttribute("data-y", s),
            (activeGesture.w = o),
            (activeGesture.h = i),
            (activeGesture.dataX = r),
            (activeGesture.dataY = s);
    }
}),
    window.addEventListener("mouseup", () => {
        (activeGesture = null),
            (document.body.style.userSelect = ""),
            document.querySelectorAll("iframe").forEach((t) => {
                t.style.pointerEvents = "auto";
            });
    });
const EDGE_SIZE = 10;
function getEdge(t, e) {
    const n = t.getBoundingClientRect();
    return {
        left: e.clientX - n.left < 10,
        right: n.right - e.clientX < 10,
        top: e.clientY - n.top < 10,
        bottom: n.bottom - e.clientY < 10,
    };
}
function isEdge(t) {
    return t.left || t.right || t.top || t.bottom;
}
document.addEventListener("mousedown", (t) => {
    const e = t.target.closest(".resize-drag");
    if (!e) return;
    if (t.target.closest("button, input, select, textarea, .he-text, .en-text")) return;
    const n = getEdge(e, t);
    (activeGesture = {
        target: e,
        lastX: t.clientX,
        lastY: t.clientY,
        type: isEdge(n) ? "resize" : "drag",
        edge: n,
        w: e.offsetWidth,
        h: e.offsetHeight,
        dataX: parseFloat(e.getAttribute("data-x")) || 0,
        dataY: parseFloat(e.getAttribute("data-y")) || 0,
    }),
        document.querySelectorAll("iframe").forEach((t) => {
            t.style.pointerEvents = "none";
        }),
        (document.body.style.userSelect = "none"),
        t.preventDefault();
}),
    interact(".resize-drag")
        .resizable({
            edges: { left: !0, right: !0, bottom: !0, top: !0 },
            listeners: {
                start(t) {
                    addIframeOverlays(t.target);
                },
                move(t) {
                    const e = t.target;
                    let n = parseFloat(e.getAttribute("data-x")) || 0,
                        a = parseFloat(e.getAttribute("data-y")) || 0;
                    (e.style.width = t.rect.width + "px"),
                        (e.style.height = t.rect.height + "px"),
                        (n += t.deltaRect.left),
                        (a += t.deltaRect.top),
                        (e.style.transform = `translate(${n}px,${a}px)`),
                        e.setAttribute("data-x", n),
                        e.setAttribute("data-y", a);
                },
                end(t) {
                    removeIframeOverlays(t.target);
                },
            },
            modifiers: [
                interact.modifiers.restrictEdges({ outer: "body", endOnly: !0 }),
                interact.modifiers.restrictSize({
                    min: { width: 160, height: 100 },
                    max: { width: 0.95 * window.innerWidth, height: 0.9 * window.innerHeight },
                }),
            ],
            inertia: !0,
        })
        .draggable({
            ignoreFrom: "button, input, select, textarea, .he-text, .en-text",
            inertia: !0,
            modifiers: [interact.modifiers.restrictRect({ restriction: "body", endOnly: !0 })],
            listeners: {
                start(t) {
                    addIframeOverlays(t.target);
                },
                end(t) {
                    removeIframeOverlays(t.target);
                },
            },
        });
const FRAME_MARGIN_TOP = -65,
    FRAME_EXTRA_HEIGHT = 65,
    BUTTON_TOP_OFFSET = 35,
    BUTTON_RIGHT_OFFSET = 5,
    TEMPLATE_TOP_OFFSET = 12,
    FRAME_VERTICAL_OFFSET = 40,
    START_DATE = new Date("1/5/2020"),
    TOTAL_DAYS_CYCLE = 2711,
    INITIAL_DAF_NUMBER = 2,
    TOTAL_MESECHTAS = 37,
    SIDE_A = "a",
    SIDE_B = "b";
let allotzar;
const  torahSpeakerViewerTab = "https://www.torahanytime.com/speakers/REPLACEWITHSPEAKERNUMBER",
 torahTopicViewerTab = "https://www.torahanytime.com/topics/REPLACEWITHTOPICNUMBER",
    otzar = "https://tablet.otzar.org/en/book/book.php?book=REPLACEWITHBOOK&width=-17&scroll=0",
    forNewTab = "https://www.sefaria.org/REPLACEWITHNAME.REPLACEWITHDAFF?lang=he",
    hbViewerTab =
        "https://beta.hebrewbooks.org/reader/reader.aspx?sfid=REPLACEWITHHBNUMBER#p=REPLACEWITHPAGE&fitMode=fitwidth&hlts=&ocr=",
    torahanytimeTemplate = `\n  <div class="resize-drag" id="THEID" name='THEDISPLAYNAME' style="display:block;">\n    <div style="overflow: hidden;">\n      <iframe style="margin-top: -65px; height:calc(100% + ${Math.abs(-65)}px);" src="REPLACEWITHFULLURL"></iframe>\n    </div>\n    <div style="position: absolute;right: 5px;top: 12px;">\n      <button class="close-button" style="float:right;top: 35px;color: black;height: 23px;">X</button>\n      <button class="maximized-button" style="float:right;color: black;">max</button>\n      <button class="minimizedButtonS" style="float:right;color: black;">hide</button>\n      <button class="locked-button" style="float:right;top: 35px;color: black;">unlock</button>\n    </div>\n  </div>`,
    // Floating HebrewBooks window: toolbar on top, the HB reader (or a single-page PDF) filling the rest.
    hbViewerTemplate = `
  <div id="THEID" class="resize-drag win-frame hb-window" name="THEDISPLAYNAME" data-hbnumber="REPLACEWITHHBNUMBER" data-hbkey="REPLACEWITHHBKEY" data-mode="reader" page="REPLACEWITHPAGE">
    <div class="win-inner">
      <div class="win-bar">
        <span class="win-title" dir="auto" title="THEDISPLAYNAME">THEDISPLAYNAME</span>
        <span class="win-spacer"></span>
        <div class="win-group hb-pdf-nav">
          <button class="left10" title="Back 10 pages">&laquo;10</button>
          <button class="left5" title="Back 5 pages">&lsaquo;5</button>
          <button class="left1" title="Previous page">&lsaquo;</button>
        </div>
        <div class="win-group">
          <input type="number" class="page" min="1" value="REPLACEWITHPAGE" title="Current page (tracked automatically). Type a page and press Enter to jump.">
        </div>
        <div class="win-group hb-pdf-nav">
          <button class="right1" title="Next page">&rsaquo;</button>
          <button class="right5" title="Forward 5 pages">5&rsaquo;</button>
          <button class="right10" title="Forward 10 pages">10&raquo;</button>
        </div>
        <div class="win-group">
          <button class="hb-mode" title="Switch between the HebrewBooks reader and single-page PDF">PDF</button>
          <button class="hb-popout" title="Open this book in a new tab at this page">&#8599;</button>
          <button class="locked-button">lock</button>
          <button class="maximized-button" data-icon="1" title="Maximize / restore">&#10530;</button>
          <button class="minimizedButton" title="Hide">&mdash;</button>
          <button class="close-button" title="Close">&#10005;</button>
        </div>
      </div>
      <div class="win-body"><iframe class="frameOne" src="REPLACEWITHFULLURL"></iframe></div>
    </div>
  </div>`,
    // Floating Sefaria (mefarshim) window: one clean toolbar, prev / next daf, content below.
    frameTemplate = `
  <div id="THEID" class="resize-drag win-frame sefaria-window" name="THEDISPLAYNAME" style="display:block;">
    <div class="win-inner">
      <div class="win-bar">
        <div class="win-group sf-nav" daf="REPLACEWITHDAFF">
          <button class="right" title="Previous daf">&lsaquo;</button>
          <button class="left" title="Next daf">&rsaquo;</button>
        </div>
        <span class="win-title" dir="auto" title="THEDISPLAYNAME">THEDISPLAYNAME</span>
        <span class="win-sub"></span>
        <span class="win-spacer"></span>
        <div class="win-group">
          <button class="locked-button">lock</button>
          <button class="maximized-button" data-icon="1" title="Maximize / restore">&#10530;</button>
          <button class="minimizedButtonS" title="Hide">&mdash;</button>
          <button class="close-button" title="Close">&#10005;</button>
        </div>
      </div>
      <div class="win-body"><iframe class="sf-frame" src="https://www.sefaria.org/REPLACEWITHNAME.REPLACEWITHDAFF?lang=he"></iframe></div>
    </div>
  </div>`;

// ---- shared helpers for the floating windows (HebrewBooks + Sefaria) ----
function tsEscapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
// Replaces every placeholder (all occurrences) with an HTML-escaped value, so names containing ' or " are safe.
function tsFillTemplate(tpl, map) {
    return tpl.replace(
        /THEID|THEDISPLAYNAME|REPLACEWITH(?:DAFF|NAME|PAGE|HBNUMBER|HBKEY|FULLURL)/g,
        (k) => (k in map ? tsEscapeHtml(map[k]) : k)
    );
}
function tsEnsureWindowStyles() {
    if (document.getElementById("ts-window-styles")) return;
    const st = document.createElement("style");
    st.id = "ts-window-styles";
    st.textContent = `
.resize-drag.win-frame{background:#fff;border:1px solid #334155;border-radius:10px;overflow:hidden;box-shadow:0 8px 28px rgba(15,23,42,.35)}
.win-frame .win-inner{display:flex;flex-direction:column;width:100%;height:100%}
.win-frame .win-bar{display:flex;align-items:center;gap:8px;flex:0 0 auto;padding:5px 8px;background:linear-gradient(#1e293b,#0f172a);color:#e2e8f0;font:600 13px/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;cursor:move;user-select:none;touch-action:none}
.win-frame .win-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.win-frame .win-sub{color:#94a3b8;font-weight:500;white-space:nowrap}
.win-frame .win-spacer{flex:1 1 auto}
.win-frame .win-group{display:flex;align-items:center;gap:3px;flex:0 0 auto}
.win-frame .win-bar button{position:static!important;float:none!important;top:auto!important;height:24px!important;min-width:26px;margin:0!important;padding:0 8px!important;border:0;border-radius:5px;background:#334155;color:#e2e8f0!important;font:600 12px system-ui,sans-serif;cursor:pointer}
.win-frame .win-bar button:hover{background:#475569}
.win-frame .win-bar .close-button:hover{background:#dc2626}
.win-frame .win-bar input{width:54px;height:22px;box-sizing:border-box;border:1px solid #475569;border-radius:5px;background:#0f172a;color:#e2e8f0;text-align:center;font:12px system-ui,sans-serif}
.win-frame .win-body{position:relative;flex:1 1 auto;min-height:0;overflow:hidden;background:#fff}
.win-frame .win-body iframe{display:block;width:100%;height:100%;border:0}
.win-frame .win-body iframe.sf-frame{margin-top:-65px!important;height:calc(100% + 65px)!important}
.win-frame .hb-pdf-nav{display:none}
.hb-window[data-mode="pdf"] .hb-pdf-nav{display:flex}`;
    document.head.appendChild(st);
}

// ---- HebrewBooks page tracking ----
// One saved page per dropdown entry. hb-reader-tracker.js (content script, runs inside the HB reader)
// writes hbPage_<key> as you read; the viewer reads it back when the book is opened again.
const HB_PAGE_KEY_PREFIX = "hbPage_";
function hbStore() {
    return typeof chrome !== "undefined" && chrome.storage && chrome.storage.local ? chrome.storage.local : null;
}
function hbGetPage(key, cb) {
    const s = hbStore(),
        k = HB_PAGE_KEY_PREFIX + key;
    if (s) return s.get(k, (r) => cb(parseInt((r || {})[k]) || 0));
    let v = 0;
    try {
        v = parseInt(localStorage.getItem(k)) || 0;
    } catch (err) {}
    cb(v);
}
function hbSavePage(key, page) {
    page = parseInt(page);
    if (!key || !(page >= 1)) return;
    const s = hbStore(),
        k = HB_PAGE_KEY_PREFIX + key;
    if (s) s.set({ [k]: page });
    else
        try {
            localStorage.setItem(k, String(page));
        } catch (err) {}
}
if (typeof chrome !== "undefined" && chrome.storage && chrome.storage.onChanged) {
    // keep the toolbar's page box in sync with what the tracker saves
    chrome.storage.onChanged.addListener((changes, area) => {
        if ("local" !== area) return;
        Object.keys(changes).forEach((k) => {
            if (0 !== k.indexOf(HB_PAGE_KEY_PREFIX) || !changes[k].newValue) return;
            const key = k.slice(HB_PAGE_KEY_PREFIX.length),
                win = $(".hb-window").filter(function () {
                    return $(this).attr("data-hbkey") === key;
                });
            win.attr("page", changes[k].newValue).find(".page").not(":focus").val(changes[k].newValue);
        });
    });
}
function hbReaderUrl(hb, page, key, bust) {
    return hbViewerTab
        .replace(
            "REPLACEWITHHBNUMBER",
            () => hb + (key ? "&hbk=" + encodeURIComponent(key) : "") + (bust ? "&_=" + Date.now() : "")
        )
        .replace("REPLACEWITHPAGE", () => page);
}
function hbLoad(win, bust) {
    const hb = win.attr("data-hbnumber"),
        key = win.attr("data-hbkey"),
        page = parseInt(win.attr("page")) || 1;
    let src;
    if ("pdf" === win.attr("data-mode")) {
        src = `https://beta.hebrewbooks.org/pagefeed/hebrewbooks_org_${hb}_${page}.pdf#toolbar=1&navpanes=0&statusbar=0&view=FitHeight`;
        if (window.getCachedPdfUrl) src = window.getCachedPdfUrl(src);
    } else {
        src = hbReaderUrl(hb, page, key, bust);
    }
    win.find("iframe.frameOne").attr("src", src);
}
function hbGoto(win, page, bust) {
    page = Math.max(1, parseInt(page) || 1);
    win.attr("page", page).find(".page").val(page);
    hbSavePage(win.attr("data-hbkey"), page);
    hbLoad(win, bust);
}
async function loadSelectOptions() {
    populateSelect("cpMstr_ddlMesechtas", await fetch("mesechtas_options.json").then((t) => t.json()));
    populateSelect("cpMstr_ddlDafim", await fetch("dafim_options.json").then((t) => t.json()));
    populateSelect("hbSelect", await fetch("hebrewbooks_options.json").then((t) => t.json()), "name");
    
    allotzar = await fetch("otzar_options.json")
        .then((t) => t.json())
        .then((t) =>
            t.map((t) => `<option ${Object.entries(t.attributes).map(([t, e]) => `${t}='${e}'`).join(" ")}>${t.text}</option>`).join("\n")
        );

    const t = await fetch("sefaria_options.json").then((t) => t.json());
    window._sefariaOptionsRaw = t;
    populateSelect("mefarshim", t);
    window.sefariaOptionsRaw = t;

    // Load custom dynamic options from JSON
    const taRawOptions = await fetch("ta_options.json").then((t) => t.json()).catch(() => []);
    const taProcessed = taRawOptions.map(opt => {
        const attrs = opt.attributes || {};
        const id = attrs.number || opt.number || opt.value || opt.id;
        const type = attrs["ta-type"] || opt.type || "speaker";

        return {
            text: opt.text || opt.name || "Unknown Option",
            attributes: {
                value: String(id),
                number: String(id),
                "ta-type": String(type)
            }
        };
    });

    // Hardcoded topics explicitly include `value`, `number`, and `ta-type`
    populateSelect2("torahanytime", [
        { attributes: { value: "18", number: "18", "ta-type": "topic" }, text: "📅 דף יומי (Daf Yomi)" },
        { attributes: { value: "270", number: "270", "ta-type": "topic" }, text: "📅 משנה יומית (Mishna Yomit)" },
        { attributes: { value: "126", number: "126", "ta-type": "topic" }, text: "📅 הלכה יומית (Halacha Yomit)" },
        { attributes: { value: "104", number: "104", "ta-type": "topic" }, text: "📅 מוסר יומי (Mussar Yomi)" },
        { attributes: { value: "23", number: "23", "ta-type": "topic" }, text: "📅 פרשת השבוע (Parasha)" },
        { attributes: { value: "7", number: "7", "ta-type": "topic" }, text: "📅 שבת (Shabbat)" },
        { attributes: { value: "148", number: "148", "ta-type": "topic" }, text: "📅 אמונה (Emuna)" },
        { attributes: { value: "107", number: "107", "ta-type": "topic" }, text: "📅 תפילה (Tefillah/Prayer)" },
        { attributes: { value: "109", number: "109", "ta-type": "topic" }, text: "📅 תשובה (Teshuvah/Repentance)" },
        { attributes: { value: "130", number: "130", "ta-type": "topic" }, text: "📅 פרקי אבות (Pirkei Avot)" },
        ...taProcessed
    ]);
}
document.addEventListener("DOMContentLoaded", async () => {
    try {
        await loadSelectOptions(), initializeEventListeners();
    } catch (t) {}
});
var frameCounter = 0;
function populateSelect(t, e, n = "text") {
    const a = document.getElementById(t);
    a &&
        e.forEach((t) => {
            if (!t) return;
            const e = document.createElement("option");
            Object.entries(t.attributes || t).forEach(([t, n]) => {
                "selected" === t && n
                    ? e.setAttribute("selected", "selected")
                    : n && "selected" !== t && e.setAttribute(t, n);
            }),
                (e.textContent = t[n]),
                a.appendChild(e);
        });
}
function populateSelect2(selectId, items) {
    const $select = $(`#${selectId}`);
    $select.empty().append('<option value="0">Select Option...</option>');

    items.forEach((item) => {
        const $opt = $("<option></option>");
        $opt.text(item.text);

        if (item.attributes) {
            Object.entries(item.attributes).forEach(([key, val]) => {
                $opt.attr(key, val);
            });
        }
        $select.append($opt);
    });
}

function initializeEventListeners() {
    const t = readCookie("saveThis");
    function e(t, e) {
        $(e).empty(),
            $(`${t} option`).each(function () {
                const t = $(this);
                if ("0" !== t.val() && !t.attr("hidden")) {
                    const n = $("<li>").text(t.text()).data("value", t.val());
                    $(e).append(n);
                }
            }),
            $(`${e} li`)
                .off("click")
                .on("click", function () {
                    const e = $(this).data("value");
                    $(t).val(e).trigger("change");
                });
    }
    t && parseString(t),
        (allotzar = allotzar.split("\n")),
        $("#hbform").hide(),
        calcDaf(),
        setUpMefarshimOptions(),
        $("#nextPage").on("click", nextPage),
        $("#lastPage").on("click", lastPage),
        $("#submit").on("click", processFormSubmission),
        $("#cpMstr_ddlMesechtas").on("change", updateMesechtaSelection),
        $("#cpMstr_ddlDafim").on("change", updateDafSelection),
        $("#torahanytime").on("change", handleTorahAnytimeChange),
        $("#mefarshim").on("change", handleMefarshimChange),
        $("#hbSelect").on("change", handleHebrewBooksChange),
        $("#otzarMefarshim").on("change", handleOtzarChange),
        $("#mercava").on("change", handleMercavaChange),
        $("#toggleSidebar").on("click", function () {
            $("#sidebar").toggleClass("collapsed");
            const t = $("#sidebar").hasClass("collapsed") ? 50 : 250;
            $("iframe[type='application/pdf']").css({ "margin-left": t + "px", width: `calc(100% - ${t}px)` }),
                $(".scrollmenu").css({ left: t + "px", width: `calc(98% - ${t}px)` });
        }),
        $("iframe[type='application/pdf']").css({ "margin-left": "250px", width: "calc(100% - 250px)" }),
        $(".scrollmenu").css({ left: "250px", width: "calc(98% - 250px)" }),
        $("#settings").on("click", function () {
            $("settings.toggle2").toggle();
            const t = $("#sidebar").hasClass("collapsed") ? 50 : 250;
            $("settings").css("left", t + "px");
        }),
        e("#cpMstr_ddlMesechtas", "#mesechtasSub"),
        e("#cpMstr_ddlDafim", "#dafimSub"),
        e("#mefarshim", "#mefarshimSub"),
        e("#mercava", "#mercavaSub"),
        e("#hbSelect", "#hbSelectSub"),
        e("#otzarMefarshim", "#otzarMefarshimSub"),
        buildTorahAnytimeSubmenu(),
        (function () {
            const t = document.getElementById("mainMenu") || document.querySelector("ul.menu, nav ul");
            if (!t) return;
            const e = document.createElement("li");
            (e.className = "menu-item offline-menu-item"),
                (e.innerHTML =
                    '<span id="openOfflinePanelBtn" style="cursor:pointer;display:flex;align-items:center;gap:6px;padding:8px 10px;">\n    <span style="font-size:16px;">📵</span>\n    <span>Offline Mode</span>\n  </span>'),
                e.addEventListener("click", () => {
                    window.toggleOfflinePanel && window.toggleOfflinePanel();
                }),
                t.appendChild(e),
                $(document).on("click", ".offline-open-panel-btn", function () {
                    window.toggleOfflinePanel && window.toggleOfflinePanel();
                }),
                $(document).on("click", ".offline-switch-online-btn", function () {
                    switchFrameToOnline($(this).closest(".resize-drag").attr("id"));
                    const t = document.getElementById("offlineModeToggle");
                    t && ((t.checked = !1), t.dispatchEvent(new Event("change")));
                });
        })();
}
function updateMesechtaSelection() {
    const t = 2 * parseInt($("#cpMstr_ddlMesechtas option:selected").attr("pages"));
    let e = 0;
    function n(t, e) {
        $(e).empty(),
            $(`${t} option`).each(function () {
                const t = $(this);
                if ("0" !== t.val() && !t.attr("hidden")) {
                    const n = $("<li>").text(t.text()).data("value", t.val());
                    $(e).append(n);
                }
            }),
            $(`${e} li`)
                .off("click")
                .on("click", function () {
                    const e = $(this).data("value");
                    $(t).val(e).trigger("change");
                });
    }
    $("#cpMstr_ddlDafim option").each(function () {
        $(this).toggleAttr("hidden", e >= t), e++;
    }),
        setUpMefarshimOptions(),
        (document.querySelector("#dafimSub").innerHTML = ""),
        (document.querySelector("#mefarshimSub").innerHTML = ""),
        (document.querySelector("#hbSelectSub").innerHTML = ""),
        (document.querySelector("#otzarMefarshimSub").innerHTML = ""),
        (document.querySelector("#torahanytimeSub").innerHTML = ""),
        n("#cpMstr_ddlDafim", "#dafimSub"),
        n("#mefarshim", "#mefarshimSub"),
        n("#hbSelect", "#hbSelectSub"),
        n("#otzarMefarshim", "#otzarMefarshimSub"),
        buildTorahAnytimeSubmenu(),
        $("#cpMstr_ddlDafim").val("2"),
        changePage($("#cpMstr_ddlMesechtas").val(), 1),
        $(this).blur();
}
function updateDafSelection() {
    const t = $("#cpMstr_ddlMesechtas").val();
    let e = $("#cpMstr_ddlDafim").val();
    (e = e.includes("b") ? 2 * (parseInt(e.substring(0, e.length - 1)) - 2) + 2 : 2 * (parseInt(e) - 2) + 1),
        changePage(t, e),
        $(this).blur();
}
function setupFrameListeners(t, e) {
    const n = $(`#${t}`);
    n
        .css("top", e.top + 40 + "px")
        .attr("data-x", 0)
        .attr("data-y", 0),
        n.on("click", ".close-button", function () {
            n.remove();
        }),
        n.on("click", ".locked-button", function () {
            n.toggleClass("locked");
            const t =
                    parseInt(n.attr("data-y")) +
                    (n.hasClass("locked") ? -$(window).scrollTop() : $(window).scrollTop()),
                e = n.attr("data-x");
            n.css("transform", `translate(${e}px, ${t}px)`),
                n.attr("data-y", t),
                $(this).text("unlock" === $(this).text() ? "lock" : "unlock");
        }),
        n.on("click", ".maximized-button", function () {
            if ((n.toggleClass("maximized"), n.hasClass("maximized"))) {
                const t = n.attr("data-y"),
                    e = -parseFloat(n.css("left"));
                n.css("transform", `translate(${e}px, ${t}px)`), n.attr("data-x", e);
            }
            $(this).data("icon") || $(this).text("max" === $(this).text() ? "min" : "max");
        }),
        n.on("click", ".minimizedButtonS, .minimizedButton", function () {
            if (n.hasClass("toggle")) return;
            const t = n.attr("name"),
                e = n.attr("id");
            n.toggle("toggle"), $("#minimized").append(`<button class="restore-button" data-id="${e}">${t}</button>`);
        }),
        n.find(".left1").length && setupHebrewBooksButtons(`#${t}`),
        n.find(".left").length &&
            (n.on("click", ".left", function () {
                goToNextPage($(this));
            }),
            n.on("click", ".right", function () {
                goToPreviousPage($(this));
            }));
}
function handleTorahAnytimeChange(evt, forceMode) {
    const selectElem = $(this);
    const selectedVal = selectElem.val();
    
    if (!selectedVal || selectedVal === "0") return;

    // Retrieve the selected option tag
    const optionTag = selectElem.find(`option[value="${CSS.escape(selectedVal)}"]`);
    
    // Strict numeric extraction: check attribute 'number', then 'value'
    const idNumber = optionTag.attr("number") || selectedVal;
    const type = (optionTag.attr("ta-type") || "speaker").toLowerCase();
    const displayName = optionTag.text();

    // Guard clause against non-numeric IDs or unparsed text fallback
    if (!idNumber || isNaN(idNumber)) {
        console.error("TorahAnytime Error: Invalid ID extracted.", { idNumber, selectedVal, optionTag });
        selectElem.val("0").blur();
        return;
    }

    // Build modern TorahAnytime clean URLs
    const url = (type === "topic" || type === "category")
        ? `https://www.torahanytime.com/topics/${idNumber}`
        : `https://www.torahanytime.com/speakers/${idNumber}`;

    const useNewTab = forceMode ? "tab" === forceMode : $("#newWindow").is(":checked");
    if (useNewTab) {
        window.open(url);
    } else {
        const frameId = `frame${frameCounter}`;
        const frameHtml = torahanytimeTemplate
            .replace("REPLACEWITHFULLURL", url)
            .replace("THEDISPLAYNAME", displayName)
            .replace("THEID", frameId);

        $("body").append(frameHtml);
        setupFrameListeners(frameId, selectElem.offset());
        frameCounter++;
    }
    
    selectElem.val("0").blur();
}
function buildTorahAnytimeSubmenu() {
    const sub = $("#torahanytimeSub");
    sub.empty();
    let lastType = null;
    $("#torahanytime option").each(function () {
        const opt = $(this);
        if ("0" === opt.val() || opt.attr("hidden")) return;
        const type = (opt.attr("ta-type") || "speaker").toLowerCase();
        if (type !== lastType) {
            sub.append(
                $("<li>")
                    .text("topic" === type ? "— לימוד יומי / Daily Learning —" : "— מרצים / Speakers —")
                    .css({
                        fontWeight: "bold",
                        fontSize: "12px",
                        color: "#888",
                        cursor: "default",
                        padding: "4px 12px",
                        background: "#f7f7f7",
                    })
            ),
                (lastType = type);
        }
        const li = $("<li>").css({
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "6px",
            }),
            label = $("<span>").text(opt.text()).css({
                flex: "1",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                cursor: "default",
            }),
            viewBtn = $("<button>").text("🖼").attr("title", "פתח בחלון צפייה (Viewer)").css({
                border: "none",
                background: "transparent",
                cursor: "pointer",
                fontSize: "15px",
                padding: "0 4px",
            }),
            tabBtn = $("<button>").text("🗗").attr("title", "פתח בטאב חדש (New Tab)").css({
                border: "none",
                background: "transparent",
                cursor: "pointer",
                fontSize: "15px",
                padding: "0 4px",
            });
        viewBtn.on("click", function (e) {
            e.stopPropagation(), $("#torahanytime").val(opt.val()).trigger("change", ["view"]);
        }),
            tabBtn.on("click", function (e) {
                e.stopPropagation(), $("#torahanytime").val(opt.val()).trigger("change", ["tab"]);
            }),
            li.append(label, viewBtn, tabBtn),
            sub.append(li);
    });
}
function setupHebrewBooksButtons(t) {
    const win = $(t),
        hb = win.attr("data-hbnumber"),
        key = win.attr("data-hbkey");
    win.on("change", ".page", function () {
        hbGoto(win, $(this).val(), true);
    });
    [["left10", -10], ["left5", -5], ["left1", -1], ["right1", 1], ["right5", 5], ["right10", 10]].forEach(([cls, d]) =>
        win.on("click", "." + cls, () => updatePageNumber(d, win))
    );
    // Reader <-> single-page PDF
    win.on("click", ".hb-mode", function () {
        const toPdf = "pdf" !== win.attr("data-mode");
        $(this).text(toPdf ? "Reader" : "PDF");
        hbGetPage(key, (p) => {
            if (p) win.attr("page", p).find(".page").val(p);
            win.attr("data-mode", toPdf ? "pdf" : "reader");
            hbLoad(win, true);
        });
    });
    win.on("click", ".hb-popout", () => window.open(hbReaderUrl(hb, parseInt(win.attr("page")) || 1, key)));
}
function updatePageNumber(t, e) {
    hbGoto(e, (parseInt(e.attr("page")) || 1) + t);
}
function updateIframePage(t, e) {
    try {
        const n = t.attr("src").split("_");
        t.attr(
            "src",
            "https://beta.hebrewbooks.org/pagefeed/hebrewbooks_org_" +
                n[2] +
                "_" +
                e +
                ".pdf#toolbar=1&navpanes=0&statusbar=0&view=FitHeight"
        );
    } catch (t) {}
}
function updateIframeBook(t, e) {
    try {
        const n = t.attr("src").split("_");
        t.attr(
            "src",
            "https://beta.hebrewbooks.org/pagefeed/hebrewbooks_org_" +
                e +
                "_" +
                n[3] +
                ".pdf#toolbar=1&navpanes=0&statusbar=0&view=FitHeight"
        );
    } catch (t) {}
}
function updateIframeBookAndPage(t, e, n) {
    try {
        t.attr("src").split("_"),
            t.attr(
                "src",
                "https://beta.hebrewbooks.org/pagefeed/hebrewbooks_org_" +
                    e +
                    "_" +
                    n +
                    ".pdf#toolbar=1&navpanes=0&statusbar=0&view=FitHeight"
            );
    } catch (t) {}
}
function computeAdjacentDaf(t, e) {
    const n = t.slice(-1),
        a = parseInt(t, 10);
    return "next" === e ? ("a" === n ? a + "b" : a + 1 + "a") : "a" === n ? a - 1 + "b" : a + "a";
}
function switchFrameToOnline(t) {
    const e = $("#" + t),
        n = e.attr("data-sefaria-name"),
        a = e.attr("data-mesechta"),
        o = e.attr("data-daf"),
        i = e.attr("data-commentary") || "";
    if (!n || !a || !o) return void e.remove();
    let r = `https://www.sefaria.org/${window.TalmudOfflineManager.buildSefariaRef(n, a, o)}`;
    "English" === i && (r = r.replace("?lang=he", "?lang=bi")),
        e.removeClass("offline"),
        e.find(".offline-frame-title").text(`📖 ${i} — ${a} ${o}`),
        e
            .find(".offline-frame-body")
            .css({ padding: "0", overflow: "hidden", height: "calc(100% - 44px)" })
            .html(
                `<div style="overflow:hidden;height:100%;"><iframe style="width:100%;margin-top:-65px;height:calc(100% + 65px);border:none;" src="${r}"></iframe></div>`
            );
}
function navigateOnlineFrame(t, e) {
    const n = $("#" + t),
        a = n.attr("data-sefaria-name"),
        o = n.attr("data-mesechta"),
        i = n.attr("data-commentary") || "",
        r = computeAdjacentDaf(n.attr("data-daf"), e);
    if (parseInt(r, 10) < 2) return;
    n.attr("data-daf", r);
    let s = `https://www.sefaria.org/${window.TalmudOfflineManager.buildSefariaRef(a, o, r)}`;
    "English" === i && (s = s.replace("?lang=he", "?lang=bi")),
        n.find(".offline-frame-title").text(`📖 ${i} — ${o} ${r}`),
        n.find(".offline-frame-body iframe").attr("src", s);
}
async function buildOfflineFrameBody(t, e, n, a) {
    const o = await window.TalmudOfflineManager.getCachedText(t, e, n);
    return o
        ? window.TalmudOfflineManager.buildOfflineHTML(o)
        : `\n        <div style="padding:20px;font-family:sans-serif;text-align:center;">\n          <div style="font-size:32px;margin-bottom:12px;">📵</div>\n          <h3 style="color:#ef4444;margin-bottom:8px;">Not Available Offline</h3>\n          <p style="color:#555;font-size:14px;margin-bottom:16px;">"${a}" for ${e} ${n} hasn't been downloaded yet.</p>\n          <button class="offline-open-panel-btn" style="background:#2563eb;color:#fff;border:none;padding:8px 16px;border-radius:8px;cursor:pointer;font-size:14px;">Open Offline Manager to Download</button>\n          <br><br>\n          <button class="offline-switch-online-btn" style="color:#64748b;background:none;border:none;cursor:pointer;font-size:12px;text-decoration:underline;">Switch to Online Mode</button>\n        </div>`;
}
async function navigateOfflineFrame(t, e) {
    const n = $("#" + t),
        a = n.attr("data-sefaria-name"),
        o = n.attr("data-mesechta"),
        i = n.attr("data-commentary"),
        r = computeAdjacentDaf(n.attr("data-daf"), e);
    if (parseInt(r, 10) < 2) return;
    n.attr("data-daf", r), n.find(".offline-frame-title").text(`📖 ${i} [OFFLINE] — ${o} ${r}`);
    const s = await buildOfflineFrameBody(a, o, r, i);
    n.find(".offline-frame-body").html(s);
}
function setupOfflineFrameNav(t) {
    const e = $("#" + t);
    e.on("click", ".offline-prev-btn", function () {
        e.hasClass("offline") ? navigateOfflineFrame(t, "prev") : navigateOnlineFrame(t, "prev");
    }),
        e.on("click", ".offline-next-btn", function () {
            e.hasClass("offline") ? navigateOfflineFrame(t, "next") : navigateOnlineFrame(t, "next");
        });
}
async function handleMefarshimChange() {
    const t = $(this);
    if ("0" === t.val()) return;
    const e = $(`#mefarshim option[value="${t.val()}"]`),
        n = e.attr("SefariaName").lastIndexOf("_"),
        a = e.attr("SefariaName").lastIndexOf("?");
    let o = $("#cpMstr_ddlMesechtas option:selected").attr("english");
    const i = e.attr("SefariaName").substring(0, n + 1) + o;
    let r = $("#cpMstr_ddlDafim option:selected").val();
    if ((r.includes("b") || (r += "a"), i.includes("alHatorah")))
        return (
            "Eruvin" === o && (o = "Eiruvin"),
            "Beitza" === o && (o = "Beitzah"),
            "Rosh_Hashanah" === o && (o = "Rosh_HaShanah"),
            "Chullin" === o && (o = "Chulin"),
            "Jerusalem_Talmud_Shekalim" === o
                ? (window.open(`https://yerushalmi.alhatorah.org/Shekalim/${r}`), void t.val("0").blur())
                : (window.open(`https://shas.alhatorah.org/${o}/${r}`), void t.val("0").blur())
        );
    const s = e.attr("SefariaName"),
        l = -1 !== a ? s.substring(a) : "";
    if (window.TalmudOfflineManager && window.TalmudOfflineManager.isOfflineMode()) {
        const n = s,
            a = o,
            i = e.text(),
            l = parseInt($("#cpMstr_ddlMesechtas option:selected").attr("pages")) || 60,
            c = `offlineFrame${frameCounter}`,
            d = `\n        <div class="resize-drag offline" id="${c}" name="${i} [OFFLINE]"\n             data-sefaria-name="${n}" data-mesechta="${a}" data-daf="${r}"\n             data-total-pages="${l}" data-commentary="${i}"\n             style="display:block;width:520px;height:600px;background:#fff;border:2px solid #3b82f6;border-radius:10px;overflow:hidden;">\n          <div class="offline-frame-header" style="display:flex;align-items:center;gap:4px;background:#0f172a;padding:6px 8px;box-sizing:border-box;">\n            <button class="offline-prev-btn" title="Previous page" style="flex-shrink:0;background:#1e293b;color:#93c5fd;border:1px solid #334155;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;">◀</button>\n            <button class="offline-next-btn" title="Next page" style="flex-shrink:0;background:#1e293b;color:#93c5fd;border:1px solid #334155;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;">▶</button>\n            <span class="offline-frame-title" style="flex:1;min-width:0;color:#93c5fd;font-size:12px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 6px;">\n              📖 ${i} [OFFLINE] — ${a} ${r}\n            </span>\n            <button class="locked-button" style="flex-shrink:0;color:#93c5fd;background:none;border:1px solid #334155;border-radius:4px;padding:3px 7px;cursor:pointer;font-size:11px;">lock</button>\n            <button class="maximized-button" data-icon="1" style="flex-shrink:0;color:#93c5fd;background:none;border:1px solid #334155;border-radius:4px;padding:3px 7px;cursor:pointer;font-size:11px;">⤢</button>\n            <button class="minimizedButtonS" style="flex-shrink:0;color:#93c5fd;background:none;border:1px solid #334155;border-radius:4px;padding:3px 7px;cursor:pointer;font-size:11px;">—</button>\n            <button class="close-button" style="flex-shrink:0;color:#93c5fd;background:none;border:1px solid #334155;border-radius:4px;padding:3px 7px;cursor:pointer;font-size:11px;">✕</button>\n          </div>\n          <div class="offline-frame-body" style="overflow-y:auto;height:calc(100% - 44px);box-sizing:border-box;">\n            ${await buildOfflineFrameBody(n, a, r, i)}\n          </div>\n        </div>`;
        return (
            $("body").append(d),
            setupFrameListeners(c, t.offset()),
            setupOfflineFrameNav(c),
            frameCounter++,
            void t.val("0").blur()
        );
    }
    if ($("#newWindow").is(":checked")) {
        let t = `https://www.sefaria.org/${i}.${r}${l}?lang=he`;
        "English" === e.text() && (t = t.replace("?lang=he", "?lang=bi")), window.open(t);
    } else {
        tsEnsureWindowStyles();
        const frameId = `iframe${frameCounter}`,
            label = (o || "").replace(/_/g, " ");
        let html = tsFillTemplate(frameTemplate, {
            THEID: frameId,
            THEDISPLAYNAME: e.text(),
            REPLACEWITHNAME: i,
            REPLACEWITHDAFF: r + l,
        });
        "English" === e.text() && (html = html.replace("?lang=he", "?lang=bi")),
            $("body").append(html),
            $(`#${frameId}`).attr("data-sf-label", label).find(".win-sub").text(`${label} ${r}`),
            setupFrameListeners(frameId, t.offset()),
            frameCounter++;
    }
    t.val("0").blur();
}
function handleMercavaChange() {
    const t = $(this);
    if ("0" !== t.val()) {
        if ("2" === t.val()) {
            let e = $("#cpMstr_ddlDafim").val();
            const n = e.includes("b"),
                a = n ? parseInt(e.substring(0, e.length - 1)) : parseInt(e);
            e = n ? 2 * (a - 2) + 2 : 2 * (a - 2) + 1;
            let o = 0;
            const i = ($("#cpMstr_ddlMesechtas option:selected").attr("exceptions") || "").split(" ").filter((t) => t);
            for (let e = 0; e < i.length; e++) {
                const r = i[e],
                    s = parseInt(r.split("A")[0].split("B")[0]),
                    l = r.includes("B");
                let c = -1;
                try {
                    let t;
                    (t = l ? r.split("B")[1] : r.split("A")[1]), "D" === t ? (c = 4) : "2" === t && (c = -2);
                } catch (t) {}
                if (!(a > s || (s === a && !n && l))) break;
                o += c;
            }
            const r =
                "https://www.themercava.com/app/books/metanav/" +
                (parseInt($("#cpMstr_ddlMesechtas option:selected").attr("mercava")) + 4 * (e - 1) + o);
            window.open(r);
        } else {
            const t =
                "https://www.themercava.com/app/books/metanav/" +
                $("#cpMstr_ddlMesechtas option:selected").attr("mercava");
            window.open(t);
        }
        t.val("0").blur();
    }
}
function handleHebrewBooksChange() {
    const t = $(this);
    if ("0" === t.val()) return;
    if ("-10000" === t.val()) return addAddButtonListener(), void t.val("0");
    const opt = $(`#hbSelect option[value="${t.val()}"]`),
        hb = opt.attr("hbnumber"),
        key = "o" + t.val(), // one tracked page per dropdown entry (several entries can share one book)
        name = opt.text(),
        upto = opt.attr("upto"),
        fallbackPage = upto && "-1" !== upto ? upto : opt.attr("page") || "1",
        offset = t.offset();
    t.val("0").blur();
    // reopen where we left off, otherwise at the entry's own start page
    hbGetPage(key, (saved) => openHebrewBook(hb, key, name, saved || fallbackPage, offset));
}
function openHebrewBook(hb, key, name, page, offset) {
    page = parseInt(page) || 1;
    if ($("#hbWindow").is(":checked") || $("#newWindow").is(":checked")) {
        window.open(hbReaderUrl(hb, page, key));
        return;
    }
    tsEnsureWindowStyles();
    const id = `iframe${frameCounter}`;
    $("body").append(
        tsFillTemplate(hbViewerTemplate, {
            THEID: id,
            THEDISPLAYNAME: name,
            REPLACEWITHHBNUMBER: hb,
            REPLACEWITHHBKEY: key,
            REPLACEWITHPAGE: page,
            REPLACEWITHFULLURL: hbReaderUrl(hb, page, key),
        })
    );
    setupFrameListeners(id, offset);
    frameCounter++;
}
function handleOtzarChange() {
    const t = $(this),
        e = $(`#otzarMefarshim option[value="${t.val()}"]`).attr("Onumber");
    window.open(otzar.replace("REPLACEWITHBOOK", e)), t.val("0").blur();
}
$(document).on("click", ".restore-button", function () {
    const t = $(this).data("id");
    $(`#${t}`).toggle("toggle"), $(this).remove();
}),
    $("#hbform").hide();
var Abool = !1;
(frameCounter = 0), calcDaf(), setUpMefarshimOptions();
var removed = "";
function getString() {
    var t = "";
    return (
        $("#hbSelect option").each(function () {
            "0" != $(this).val() &&
                "-10000" != $(this).val() &&
                "-1" != $(this).attr("upto") &&
                (t += $(this).val() + "O" + $(this).attr("upto") + "X");
        }),
        (t += "ADDED" + added),
        (t += "REMOVED" + removed)
    );
}
function parseString(t) {
    var e = "",
        n = "";
    if (
        (t.includes("ADDED") &&
            ((e = (t = t.split("ADDED"))[1]).includes("REMOVED") && ((n = (e = e.split("REMOVED"))[1]), (e = e[0])),
            (t = t[0])),
        e.length > 0 &&
            ($("#addBook").remove(),
            $("#hbSelect").append(e),
            $("#hbSelect").append('<option id="addBook" value="-10000">Add Hebrewbook</option>'),
            (added += e)),
        n.length > 0)
    ) {
        n = n.split(" ");
        for (var a = 0; a < n.length; a++) $("#hbSelect option[value=" + i[0] + "]").remove();
    }
    var o = t.split("X");
    for (a = 0; a < o.length; a++)
        try {
            var i = o[a].split("O");
            $("#hbSelect option[value=" + i[0] + "]").attr("upto", i[1]);
        } catch {}
}
function addAddButtonListener() {
    $("#hbform").show(),
        $("#HBnumber").focus(),
        $("#remove").find("option").remove(),
        $("#removeForm").toggle("toggle");
    var t = $("#hbSelect > option").clone();
    $("#remove").append(t),
        $("#remove").change(function () {
            $("#removeForm").toggle("toggle");
            var t = $("#remove option:selected").val();
            if ("-10000" == t || 0 == t) return $("#remove").val(0), void alert("invalid");
            (removed += t + " "),
                $("#hbSelect option[value=" + t + "]").remove(),
                $(this).parent().parent().toggle("toggle");
        });
}
function setUpMefarshimOptions() {
    $("#mefarshim option").each(function () {
        "0" != $(this).val() &&
            ($(this).attr("mesechtos").includes($("#cpMstr_ddlMesechtas option:selected").attr("english"))
                ? $(this).removeAttr("hidden")
                : $(this).attr("hidden", "hidden"));
    }),
        $("#hbSelect option").each(function () {
            "0" != $(this).val() &&
                "-10000" != $(this).val() &&
                ($(this).attr("mesechta").includes($("#cpMstr_ddlMesechtas option:selected").attr("english"))
                    ? $(this).removeAttr("hidden")
                    : $(this).attr("hidden", "hidden"));
        }),
        $("#otzarMefarshim").find("option").remove(),
        $("#otzarMefarshim").append("<option value='0'>Otzar.Tablet mefarshim-limited use</option>"),
        jQuery.each(allotzar, function (t, e) {
            e.includes($("#cpMstr_ddlMesechtas option:selected").attr("english")) && $("#otzarMefarshim").append(e);
        }),
        $("#otzarMefarshim option").each(function () {
            "0" != $(this).val() &&
                ($(this).attr("mesechta").includes($("#cpMstr_ddlMesechtas option:selected").attr("english")) ||
                    $(this).remove());
        });
}
function processFormSubmission() {}
function createCookie(t, e, n) {
    var a = new Date();
    a.setTime(a.getTime() + 24 * n * 60 * 60 * 1e3);
    var o = "expires=" + a.toUTCString();
    document.cookie = t + "=" + e + ";" + o + ";path=/";
}
function readCookie(t) {
    for (var e = t + "=", n = document.cookie.split(";"), a = 0; a < n.length; a++) {
        for (var o = n[a]; " " == o.charAt(0); ) o = o.substring(1, o.length);
        if (0 == o.indexOf(e)) return o.substring(e.length, o.length);
    }
    return null;
}
function deleteCookie(t) {
    createCookie(t, "", -1);
}
let history = [];
function loadHistory(t) {
    if (!$("#Cookies").is(":checked")) return (history = []), void (t && t());
    const e = readCookie("history");
    (history = e ? JSON.parse(e) : []), t && t();
}
function saveHistory() {
    $("#Cookies").is(":checked") && createCookie("history", JSON.stringify(history), 365);
}
function addToHistory(t, e, n, a, o) {
    const i = { type: t, mesechta: e, daf: n, extraValue: a || null, text: o, timestamp: new Date().toLocaleString() };
    history.push(i), history.length > 100 && history.shift(), saveHistory(), buildHistorySub();
}
function clearHistory() {
    (history = []), saveHistory(), deleteCookie("history"), buildHistorySub();
}
function replayAction(t) {
    const e = $("#cpMstr_ddlMesechtas"),
        n = $("#cpMstr_ddlDafim"),
        a = e.val(),
        o = n.val();
    if ("navigation" === t.type) e.val(t.mesechta).change(), n.val(t.daf).change();
    else {
        let i;
        switch (t.type) {
            case "mefarshim":
                i = "mefarshim";
                break;
            case "mercava":
                i = "mercava";
                break;
            case "hb":
                i = "hbSelect";
                break;
            case "otzar":
                i = "otzarMefarshim";
                break;
            case "ta":
                i = "torahanytime";
                break;
            default:
                return;
        }
        i && (e.val(t.mesechta), n.val(t.daf), $(`#${i}`).val(t.extraValue).change(), e.val(a), n.val(o));
    }
}
const typeIcons = { navigation: "📄", mefarshim: "📖", mercava: "🚗", hb: "📘", otzar: "💎", ta: "🎥" };
function buildHistorySub() {
    const t = $("#historySub");
    t.empty();
    const e = $("<li>").text("Clear History").css({ color: "red", cursor: "pointer" });
    e.click(clearHistory),
        t.append(e),
        history
            .slice()
            .reverse()
            .forEach((e) => {
                const n = $("<li>").text(
                    `${typeIcons[e.type] || ""} ${e.timestamp} - ${e.type.charAt(0).toUpperCase() + e.type.slice(1)}: ${e.text}`
                );
                n.click(() => replayAction(e)), t.append(n);
            });
}
function calcDaf() {
    var t = START_DATE,
        e = 2,
        n = 1,
        a = (new Date().getTime() - t.getTime()) / 864e5;
    for (a %= 2711, a = Math.floor(a); a > 0; ) {
        var o = parseInt($("#cpMstr_ddlMesechtas option[value=" + n + "]").attr("pages")) + 1 - e;
        a < o ? ((e += a), (a = 0)) : ((a -= o), (e = 2), ++n > 37 && (n = 1));
    }
    $("#cpMstr_ddlMesechtas").val("" + n), $("#cpMstr_ddlDafim").val("" + e), changePage(n, (e = 2 * (e - 2) + 1));
}
function addMinimized() {
    (parent = $(this).parent().parent()),
        $("#" + parent.attr("id")).toggle("toggle"),
        (button =
            "<button onclick=\"$('#" +
            parent.attr("id") +
            "').toggle('toggle');$(this).remove();\" >" +
            parent.attr("name") +
            "</button>"),
        $("#minimized").append(button);
}
function changePage(t, e) {
    var n = $("#cpMstr_ddlMesechtas option[value=" + t + "]").attr("hbBook");

    // 1. Construct the target URL via concatenation
    var targetUrl = "https://beta.hebrewbooks.org/pagefeed/hebrewbooks_org_" + 
                    n + 
                    "_" + 
                    e + 
                    ".pdf#toolbar=1&navpanes=0&statusbar=0&view=fith";

    // 2. Select the iframe
    var iframe = $("iframe[type='application/pdf']");

    // 3. Check for the cached page function and update the src
    if (window.getCachedPdfUrl) {
        iframe.attr("src", window.getCachedPdfUrl(targetUrl));
    } else {
        iframe.attr("src", targetUrl);
    }
}
function nextPage() {
    var t = $("#cpMstr_ddlDafim option:selected");
    $("#cpMstr_ddlDafim").val(t.next().val()), $("#cpMstr_ddlDafim").trigger("change");
}
function lastPage() {
    var t = $("#cpMstr_ddlDafim option:selected");
    $("#cpMstr_ddlDafim").val(t.prev().val()), $("#cpMstr_ddlDafim").trigger("change");
}
// Step a Sefaria window to the next / previous daf (dir = 1 or -1).
function stepDaf(btn, dir) {
    const win = btn.closest(".resize-drag"),
        nav = btn.closest("[daf]"),
        frame = win.find("iframe").first(),
        m = /^(\d+)([ab])(.*)$/.exec(nav.attr("daf") || "");
    if (!m) return;
    let num = parseInt(m[1], 10),
        side = m[2];
    if (dir > 0) {
        if ("a" === side) side = "b";
        else {
            num++;
            side = "a";
        }
    } else if ("b" === side) {
        side = "a";
    } else {
        num--;
        side = "b";
    }
    if (num < 2) return;
    // Work from the clean web URL (the src may be a cached data: URL after the first click)
    const url = frame.attr("data-original-url") || frame.attr("src"),
        qi = url.indexOf("?"),
        base = (qi < 0 ? url : url.slice(0, qi)).replace(/\.\d+[ab]$/, ""),
        query = qi < 0 ? "" : url.slice(qi),
        newUrl = `${base}.${num}${side}${query}`;
    frame.attr("data-original-url", newUrl);
    nav.attr("daf", `${num}${side}${m[3]}`);
    win.find(".win-sub").text(`${win.attr("data-sf-label") || ""} ${num}${side}`.trim());
    frame.attr("src", window.getCachedPdfUrl ? window.getCachedPdfUrl(newUrl) : newUrl);
}
function goToNextPage(t) {
    stepDaf(t, 1);
}
function goToPreviousPage(t) {
    stepDaf(t, -1);
}
document.addEventListener("DOMContentLoaded", function () {
    loadHistory(() => {
        buildHistorySub();
    }),
        $("#cpMstr_ddlMesechtas").change(function () {}),
        $("#cpMstr_ddlDafim").change(function () {
            const t = $("#cpMstr_ddlMesechtas"),
                e = t.find("option:selected").text(),
                n = $(this).find("option:selected").text();
            addToHistory("navigation", t.val(), this.value, null, `${e} ${n}`);
        }),
        $("#mefarshim").change(function () {
            const t = $("#cpMstr_ddlMesechtas"),
                e = $("#cpMstr_ddlDafim"),
                n = t.find("option:selected").text(),
                a = e.find("option:selected").text(),
                o = $(this).find("option:selected").text();
            addToHistory("mefarshim", t.val(), e.val(), this.value, `${o} on ${n} ${a}`);
        }),
        $("#mercava").change(function () {
            const t = $("#cpMstr_ddlMesechtas"),
                e = $("#cpMstr_ddlDafim"),
                n = t.find("option:selected").text(),
                a = e.find("option:selected").text(),
                o = $(this).find("option:selected").text();
            addToHistory("mercava", t.val(), e.val(), this.value, `${o} on ${n} ${a}`);
        }),
        $("#hbSelect").change(function () {
            const t = $("#cpMstr_ddlMesechtas"),
                e = $("#cpMstr_ddlDafim"),
                n = t.find("option:selected").text(),
                a = e.find("option:selected").text(),
                o = $(this).find("option:selected").text();
            addToHistory("hb", t.val(), e.val(), this.value, `${o} on ${n} ${a}`);
        }),
        $("#otzarMefarshim").change(function () {
            const t = $("#cpMstr_ddlMesechtas"),
                e = $("#cpMstr_ddlDafim"),
                n = t.find("option:selected").text(),
                a = e.find("option:selected").text(),
                o = $(this).find("option:selected").text();
            addToHistory("otzar", t.val(), e.val(), this.value, `${o} on ${n} ${a}`);
        }),
        $("#torahanytime").change(function () {
            const t = $("#cpMstr_ddlMesechtas"),
                e = $("#cpMstr_ddlDafim"),
                n = t.find("option:selected").text(),
                a = e.find("option:selected").text(),
                o = $(this).find("option:selected").text();
            addToHistory("ta", t.val(), e.val(), this.value, `${o} on ${n} ${a}`);
        });
}),
    document.addEventListener("DOMContentLoaded", () => {
        const t = document.getElementById("settings");
        t &&
            t.addEventListener("click", () => {
                const e = $("settings");
                e.hasClass("toggle2") ? e.addClass("toggle2") : e.removeClass("toggle2");
                const n = $(t).position();
                e.css({
                    top: n.top + 30 + "px",
                    left: n.left + "px",
                    transform: "translateY(-50%)",
                    position: "fixed",
                });
            }),
            document.addEventListener(
                "wheel",
                function (t) {
                    if (t.altKey)
                        return (
                            t.preventDefault(),
                            t.stopPropagation(),
                            window.scrollBy({ top: 0.8 * t.deltaY, behavior: "smooth" }),
                            !1
                        );
                },
                { passive: !1 }
            );
        const e = document.getElementById("lockTop");
        e &&
            e.addEventListener("change", () => {
                $("#topBar").toggleClass("sticky");
            });
        const n = document.getElementById("cancelButton");
        function a(t) {
            $("body").css("overflow", "hidden"), $("#lightbox-content").empty().append(window.safeFragment(t)), $("#lightbox").show();
        }
        function o() {
            $("#lightbox").hide(), $("body").css("overflow", "");
        }
        function i(t) {
            let e = document.getElementById("hebrewKeyboard");
            e ||
                (e = (function (t) {
                    const e = document.createElement("div");
                    (e.id = "hebrewKeyboard"),
                        (e.style.cssText =
                            "\n    position: absolute;\n    border: 1px solid #ccc;\n    background: #fff;\n    padding: 5px;\n    display: none;\n    z-index: 9999;\n  "),
                        [
                            "א",
                            "ב",
                            "ג",
                            "ד",
                            "ה",
                            "ו",
                            "ז",
                            "ח",
                            "ט",
                            "י",
                            "כ",
                            "ל",
                            "מ",
                            "נ",
                            "ס",
                            "ע",
                            "פ",
                            "צ",
                            "ק",
                            "ר",
                            "ש",
                            "ת",
                            "ך",
                            "ם",
                            "ן",
                            "ף",
                            "ץ",
                        ].forEach((n) => {
                            const a = document.createElement("button");
                            (a.type = "button"),
                                (a.textContent = n),
                                (a.style.margin = "2px"),
                                a.addEventListener("click", function () {
                                    const e = document.querySelector(t);
                                    if (e) {
                                        const t = e.selectionStart,
                                            a = e.selectionEnd,
                                            o = e.value;
                                        (e.value = o.substring(0, t) + n + o.substring(a)),
                                            (e.selectionStart = e.selectionEnd = t + 1),
                                            e.focus();
                                    }
                                }),
                                e.appendChild(a);
                        });
                    var n = document.createElement("button");
                    return (
                        (n.type = "button"),
                        (n.textContent = "Hide"),
                        (n.style.margin = "2px"),
                        n.addEventListener("click", function () {
                            i("#wordInput");
                        }),
                        e.appendChild(n),
                        document.body.appendChild(e),
                        e
                    );
                })(t));
            const n = document.querySelector(t);
            if (n) {
                const t = n.getBoundingClientRect();
                (e.style.top = t.bottom + window.scrollY + "px"),
                    (e.style.left = t.left + window.scrollX + "px"),
                    (e.style.display = "none" === e.style.display || "" === e.style.display ? "block" : "none");
            }
        }
        n &&
            n.addEventListener("click", () => {
                $(n).parent().parent().toggle("toggle"), $("#hbSelect").focus();
            }),
            document.getElementById("overlay").addEventListener("click", () => {
                !(async function () {
                    function t() {
                        const t = document.getElementById("filterColorPicker"),
                            e = document.getElementById("alphaRange"),
                            n = document.getElementById("invertCheckbox"),
                            a = document.getElementById("filterOverlay");
                        if (!(t && e && n && a)) return;
                        const o = t.value;
                        let i = "initial!important";
                        n.checked &&
                            (i =
                                "initial!important; background-color: white!important;\n                mix-blend-mode: difference!important");
                        const r = `rgba(${parseInt(o.substring(1, 3), 16)}, ${parseInt(o.substring(3, 5), 16)}, ${parseInt(o.substring(5, 7), 16)}, ${parseFloat(e.value)})`;
                        a.style.cssText = `\n      all: initial!important;\n      position: fixed!important;\n      top: 0!important;\n      left: 0!important;\n      width: 100vw!important;\n      height: 100vh!important;\n      background: ${r}!important;\n      pointer-events: none!important;\n      z-index: 2147483647!important;\n      filter: ${i};\n    `;
                    }
                    document.getElementById("filterOverlay") ||
                        (function () {
                            const e = document.createElement("div");
                            (e.id = "filterOverlay"),
                                (e.style.cssText =
                                    "\n      all: initial!important;\n      position: fixed!important;\n      top: 0!important;\n      left: 0!important;\n      width: 100vw!important;\n      height: 100vh!important;\n      background: transparent!important;\n      pointer-events: none!important;\n      z-index: 2147483647!important;\n    "),
                                document.body.appendChild(e),
                                (function () {
                                    const e = document.createElement("div");
                                    (e.id = "settingsContainer"),
                                        (e.style.cssText =
                                            "\n      all: initial!important;\n      position: fixed!important;\n      bottom: 10px!important;\n      left: 10px!important;\n      z-index: 2147483648!important;\n      width: 40px!important;\n      height: 40px!important;\n      overflow: hidden!important;\n      transition: width 0.3s ease, height 0.3s ease;\n      border: 1px solid #ccc!important;\n      border-radius: 4px!important;\n      background: #fff!important;\n      font-family: sans-serif!important;\n      font-size: 14px!important;\n      color: #000!important;\n      cursor: pointer!important;\n    ");
                                    const n = document.createElement("div");
                                    (n.id = "gearIcon"),
                                        (n.textContent = "⚙️"),
                                        (n.style.cssText =
                                            "\n      display: flex!important;\n      align-items: center!important;\n      justify-content: center!important;\n      width: 40px!important;\n      height: 40px!important;\n      font-size: 24px!important;\n    "),
                                        e.appendChild(n);
                                    const a = document.createElement("div");
                                    (a.id = "settingsContent"),
                                        (a.style.cssText =
                                            "\n      display: none!important;\n      flex-direction: column!important;\n      padding: 10px!important;\n    ");
                                    const o = document.createElement("div");
                                    (o.style.marginBottom = "10px"), a.appendChild(o);
                                    const i = document.createElement("input");
                                    (i.type = "color"),
                                        (i.id = "filterColorPicker"),
                                        (i.value = "#646464"),
                                        (i.style.cssText =
                                            "\n      all: initial!important;\n      pointer-events: auto!important;\n      z-index: 2147483648!important;\n      width: 40px!important;\n      height: 40px!important;\n      border: none!important;\n      background: none!important;\n    "),
                                        o.appendChild(i);
                                    const r = document.createElement("div");
                                    r.style.marginBottom = "10px";
                                    const s = document.createElement("label");
                                    (s.textContent = "Alpha: "), (s.style.marginRight = "5px"), r.appendChild(s);
                                    const l = document.createElement("input");
                                    (l.type = "range"),
                                        (l.id = "alphaRange"),
                                        (l.min = "0"),
                                        (l.max = "1"),
                                        (l.step = "0.01"),
                                        (l.value = 0.3),
                                        r.appendChild(l),
                                        a.appendChild(r);
                                    const c = document.createElement("div");
                                    c.style.marginBottom = "10px";
                                    const d = document.createElement("label");
                                    (d.textContent = "Invert Overlay Color: "),
                                        (d.style.marginRight = "5px"),
                                        c.appendChild(d);
                                    const p = document.createElement("input");
                                    (p.type = "checkbox"),
                                        (p.id = "invertCheckbox"),
                                        (p.checked = !1),
                                        c.appendChild(p),
                                        a.appendChild(c);
                                    const u = document.createElement("div"),
                                        f = document.createElement("button");
                                    (f.id = "removeAll"),
                                        (f.textContent = "Remove All"),
                                        u.appendChild(f),
                                        a.appendChild(u),
                                        e.appendChild(a),
                                        document.body.appendChild(e),
                                        e.addEventListener("mouseenter", () => {
                                            (e.style.width = "250px"),
                                                (e.style.height = "auto"),
                                                (a.style.display = "flex");
                                        }),
                                        e.addEventListener("mouseleave", () => {
                                            (e.style.width = "40px"),
                                                (e.style.height = "40px"),
                                                (a.style.display = "none");
                                        }),
                                        i.addEventListener("input", t),
                                        l.addEventListener("input", t),
                                        p.addEventListener("change", t),
                                        f.addEventListener("click", () => {
                                            const t = document.getElementById("filterOverlay"),
                                                e = document.getElementById("settingsContainer");
                                            t && t.remove(), e && e.remove();
                                        });
                                })(),
                                t();
                        })();
                })();
            }),
            $(document).ready(function () {
                $("#lightbox-close").on("click", o), $("#lightbox-overlay").on("click", o);
            }),
document.getElementById("lookupBtn").addEventListener("click", function () {
  const word = document.getElementById("wordInput").value.trim();
  if (!word) return;

  fetch(`https://www.sefaria.org/api/words/${encodeURIComponent(word)}`)
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    })
    .then((entries) => {
      if (!Array.isArray(entries) || entries.length === 0) {
        showLightbox("No definition found.");
        return;
      }

      // Group by headword → lexicon
      const grouped = {};

      entries.forEach((entry) => {
        const headword = entry.headword || "—";
        const lexicon = entry.parent_lexicon || "Unknown Lexicon";

        if (!grouped[headword]) {
          grouped[headword] = {
            transliteration: entry.transliteration || "",
            pronunciation: entry.pronunciation || "",
            lexicons: {},
          };
        }

        if (!grouped[headword].transliteration && entry.transliteration) {
          grouped[headword].transliteration = entry.transliteration;
        }
        if (!grouped[headword].pronunciation && entry.pronunciation) {
          grouped[headword].pronunciation = entry.pronunciation;
        }

        if (!grouped[headword].lexicons[lexicon]) {
          grouped[headword].lexicons[lexicon] = [];
        }

        const morphology = entry.content?.morphology || "";
        const senses = entry.content?.senses || [];

        grouped[headword].lexicons[lexicon].push({
          morphology,
          senses,
        });
      });

      // Recursive sense renderer (keeps Sefaria’s HTML)
      function renderSenses(senses, depth = 0) {
        if (!Array.isArray(senses) || senses.length === 0) return "";
        let html = "";
        senses.forEach((sense) => {
          if (sense.definition) {
            html += `<div style="margin-left:${depth * 14}px; margin-bottom:4px;">${sense.definition}</div>`;
          }
          if (sense.senses) {
            html += renderSenses(sense.senses, depth + 1);
          }
        });
        return html;
      }

      let html = "";
      for (const headword in grouped) {
        const data = grouped[headword];

        html += `<h2 style="margin-top:1.2em; margin-bottom:0.3em;">${headword}</h2>`;

        if (data.transliteration) {
          html += `<p style="margin:2px 0;"><i>Transliteration</i>: ${data.transliteration}</p>`;
        }
        if (data.pronunciation) {
          html += `<p style="margin:2px 0;"><i>Pronunciation</i>: ${data.pronunciation}</p>`;
        }

        for (const lexiconName in data.lexicons) {
          html += `<p style="margin:10px 0 4px;"><b>From ${lexiconName}:</b></p>`;

          data.lexicons[lexiconName].forEach((item) => {
            if (item.morphology) {
              html += `<div style="color:#555; font-size:0.92em; margin-bottom:4px;">${item.morphology}</div>`;
            }
            html += renderSenses(item.senses);
          });
        }
      }

      showLightbox(html);
    })
    .catch((err) => {
      console.error("[Dictionary] Sefaria lookup failed:", err);
      showLightbox("Error fetching translation. Please try again.");
    });
});

// ---------- Safe lightbox helper (no dependency on window.safeFragment) ----------
function showLightbox(content) {
  const $lightbox = $("#lightbox");
  const $content = $("#lightbox-content");

  if (!$lightbox.length || !$content.length) {
    console.warn("Lightbox elements (#lightbox / #lightbox-content) not found");
    alert(typeof content === "string" ? content.replace(/<[^>]+>/g, " ").slice(0, 300) : "Results received");
    return;
  }

  $("body").css("overflow", "hidden");
  $content.empty();

  // Create a temporary container, strip any <script> tags, then move the nodes
  const temp = document.createElement("div");
  temp.innerHTML = content;

  // Remove scripts for basic safety
  temp.querySelectorAll("script").forEach((el) => el.remove());

  // Move the cleaned nodes into the lightbox
  while (temp.firstChild) {
    $content[0].appendChild(temp.firstChild);
  }

  $lightbox.show();
}

// ---------- Safe lightbox helper (no dependency on window.safeFragment) ----------
function showLightbox(content) {
  const $lightbox = $("#lightbox");
  const $content = $("#lightbox-content");

  if (!$lightbox.length || !$content.length) {
    console.warn("Lightbox elements (#lightbox / #lightbox-content) not found");
    alert(typeof content === "string" ? content.replace(/<[^>]+>/g, " ").slice(0, 300) : "Results received");
    return;
  }

  $("body").css("overflow", "hidden");
  $content.empty();

  // Create a temporary container, strip any <script> tags, then move the nodes
  const temp = document.createElement("div");
  temp.innerHTML = content;

  // Remove scripts for basic safety
  temp.querySelectorAll("script").forEach((el) => el.remove());

  // Move the cleaned nodes into the lightbox
  while (temp.firstChild) {
    $content[0].appendChild(temp.firstChild);
  }

  $lightbox.show();
}

// ---------- Lightbox helper (works even if original `a` is out of scope) ----------
function showLightbox(content) {
  // Prefer the original helper if it exists
  if (typeof a === "function") {
    a(content);
    return;
  }

  // Fallback implementation
  const $lightbox = $("#lightbox");
  const $content = $("#lightbox-content");

  if ($lightbox.length && $content.length) {
    $("body").css("overflow", "hidden");
    $content.empty();

    if (window.safeFragment) {
      $content.append(window.safeFragment(content));
    } else {
      // last-resort: insert as HTML (your original code already trusted the response)
      $content.html(content);
    }

    $lightbox.show();
  } else {
    // Absolute last resort – at least the user sees something
    console.warn("Lightbox elements not found – showing alert instead");
    alert(typeof content === "string" ? content.replace(/<[^>]+>/g, " ") : "Results received");
  }
}
            document.getElementById("toggleKeyboardBtn").addEventListener("click", function () {
                i("#wordInput");
            });
    });
const HEBREW_NUMBERS = {
    1: "א",
    2: "ב",
    3: "ג",
    4: "ד",
    5: "ה",
    6: "ו",
    7: "ז",
    8: "ח",
    9: "ט",
    10: "י",
    11: "יא",
    12: "יב",
    13: "יג",
    14: "יד",
    15: "טו",
    16: "טז",
    17: "יז",
    18: "יח",
    19: "יט",
    20: "כ",
    21: "כא",
    22: "כב",
    23: "כג",
    24: "כד",
    25: "כה",
    26: "כו",
    27: "כז",
    28: "כח",
    29: "כט",
    30: "ל",
    31: "לא",
    32: "לב",
    33: "לג",
    34: "לד",
    35: "לה",
    36: "לו",
    37: "לז",
    38: "לח",
    39: "לט",
    40: "מ",
    41: "מא",
    42: "מב",
    43: "מג",
    44: "מד",
    45: "מה",
    46: "מו",
    47: "מז",
    48: "מח",
    49: "מט",
    50: "נ",
    51: "נא",
    52: "נב",
    53: "נג",
    54: "נד",
    55: "נה",
    56: "נו",
    57: "נז",
    58: "נח",
    59: "נט",
    60: "ס",
    61: "סא",
    62: "סב",
    63: "סג",
    64: "סד",
    65: "סה",
    66: "סו",
    67: "סז",
    68: "סח",
    69: "סט",
    70: "ע",
    71: "עא",
    72: "עב",
    73: "עג",
    74: "עד",
    75: "עה",
    76: "עו",
    77: "עז",
    78: "עח",
    79: "עט",
    80: "פ",
    81: "פא",
    82: "פב",
    83: "פג",
    84: "פד",
    85: "פה",
    86: "פו",
    87: "פז",
    88: "פח",
    89: "פט",
    90: "צ",
    91: "צא",
    92: "צב",
    93: "צג",
    94: "צד",
    95: "צה",
    96: "צו",
    97: "צז",
    98: "צח",
    99: "צט",
    100: "ק",
    101: "קא",
    102: "קב",
    103: "קג",
    104: "קד",
    105: "קה",
    106: "קו",
    107: "קז",
    108: "קח",
    109: "קט",
    110: "קי",
    111: "קיא",
    112: "קיב",
    113: "קיג",
    114: "קיד",
    115: "קטו",
    116: "קטז",
    117: "קיז",
    118: "קיח",
    119: "קיט",
    120: "קכ",
    121: "קכא",
    122: "קכב",
    123: "קכג",
    124: "קכד",
    125: "קכה",
    126: "קכו",
    127: "קכז",
    128: "קכח",
    129: "קכט",
    130: "קל",
    131: "קלא",
    132: "קלב",
    133: "קלג",
    134: "קלד",
    135: "קלה",
    136: "קלו",
    137: "קלז",
    138: "קלח",
    139: "קלט",
    140: "קמ",
    141: "קמא",
    142: "קמב",
    143: "קמג",
    144: "קמד",
    145: "קמה",
    146: "קמו",
    147: "קמז",
    148: "קמח",
    149: "קמט",
    150: "קנ",
    151: "קנא",
    152: "קנב",
    153: "קנג",
    154: "קנד",
    155: "קנה",
    156: "קנו",
    157: "קנז",
    158: "קנח",
    159: "קנט",
    160: "קס",
    161: "קסא",
    162: "קסב",
    163: "קסג",
    164: "קסד",
    165: "קסה",
    166: "קסו",
    167: "קסז",
    168: "קסח",
    169: "קסט",
    170: "קע",
    171: "קעא",
    172: "קעב",
    173: "קעג",
    174: "קעד",
    175: "קעה",
    176: "קעו",
};
function generateWikisourceURL(t, e, n) {
    return `https://he.wikisource.org/wiki/${t.replace(/ /g, "_")}_${HEBREW_NUMBERS[e]}_${"a" === n ? "א" : "ב"}`;
}
function openWikisource(t, e, n) {
    const a = generateWikisourceURL(t, e, n);
    window.open(a, "_blank");
}
function createWikisourceWindow(t, e, n, a = "main") {
    const o = generateWikisourceURL(t, e, n),
        i = `wikisource-${Date.now()}`,
        r = `\n        <div id="${i}" class="resize-drag" style="width: 800px; height: 600px; top: 100px; left: 100px;">\n            <div class="window-header" style="background: #4a5568; color: white; padding: 5px 10px; cursor: move;">\n                <span>ויקיטקסט - ${t} ${HEBREW_NUMBERS[e]}${"a" === n ? "א" : "ב"}</span>\n                <button onclick="document.getElementById('${i}').remove()" style="float: right; background: #e53e3e; border: none; color: white; padding: 2px 8px; cursor: pointer;">×</button>\n            </div>\n            <iframe src="${o}" style="width: 100%; height: calc(100% - 35px); border: none;"></iframe>\n        </div>\n    `;
    document.getElementById(a).insertAdjacentHTML("beforeend", r);
}
function getCurrentDaf() {
    const t = document.getElementById("cpMstr_ddlMesechtas"),
        e = document.getElementById("cpMstr_ddlDafim");
    if (!t || !e) return null;
    const n = t.options[t.selectedIndex],
        a = n.text,
        o = parseInt(n.getAttribute("pages")) || 0;
    if (!a || 0 === o) return alert("אנא בחר מסכת תקינה."), null;
    const i = e.value;
    if (!i) return alert("אנא בחר דף."), null;
    const r = i.includes("b"),
        s = parseInt(r ? i.substring(0, i.length - 1) : i),
        l = r ? "b" : "a";
    return isNaN(s) || s < 2 || s > o + 1
        ? (alert(`דף ${s} אינו קיים ב${a}. מקסימום: ${o + 1}`), null)
        : { tractateHebrew: a, dafNumber: s, side: l };
}
function openCurrentDafOnWikisource() {
    const t = getCurrentDaf();
    t && openWikisource(t.tractateHebrew, t.dafNumber, t.side);
}
function buildWikisourceSubmenu() {
    const t = document.getElementById("mainMenu");
    if (!t) return;
    const e = t.querySelector(".wikisource-main-item");
    e && e.remove();
    const n = document.createElement("li");
    (n.className = "menu-item expandable-menu-item wikisource-main-item"),
        (n.innerHTML = "<span>📚 ויקיטקסט (Wikisource)</span>");
    const a = document.createElement("ul");
    (a.className = "submenu"),
        (a.style.listStyle = "none"),
        (a.style.padding = "0"),
        (a.style.margin = "0"),
        (a.style.display = "none");
    const o = document.createElement("li");
    (o.innerHTML =
        '<span style="cursor: pointer; padding: 2px; display: block; border-bottom: 1px solid #eee;">פתח דף זה בוויקיטקסט</span>'),
        (o.style.fontSize = "14px"),
        (o.style.backgroundColor = "#f9f9f9"),
        o.addEventListener("click", openCurrentDafOnWikisource),
        a.appendChild(o),
        n.appendChild(a);
    const i = document.getElementById("historyMenu");
    i && i.parentNode === t ? i.insertAdjacentElement("afterend", n) : t.appendChild(n),
        n.addEventListener("mouseenter", () => {
            a.style.display = "block";
        }),
        n.addEventListener("mouseleave", () => {
            a.style.display = "none";
        });
}
document.addEventListener("DOMContentLoaded", function () {
    buildWikisourceSubmenu(), document.getElementById("showMusicBtn").addEventListener("click", showStudyMusicPlayer);
});
document.addEventListener('DOMContentLoaded', () => {
    // Registry of all adjustable typography settings
    const fontControls = [
        { id: 'fontSizeInput', key: 'menuFontSize', varName: '--menu-font-size', unit: 'px' },
        { id: 'lineHeightInput', key: 'menuLineHeight', varName: '--menu-line-height', unit: '' },
        { id: 'mussarHeFontSizeInput', key: 'mussarHeFontSize', varName: '--mussar-he-font-size', unit: 'px' },
        { id: 'mussarEnFontSizeInput', key: 'mussarEnFontSize', varName: '--mussar-en-font-size', unit: 'px' },
        { id: 'chumashHeFontSizeInput', key: 'chumashHeFontSize', varName: '--chumash-he-font-size', unit: 'px' },
        { id: 'chumashEnFontSizeInput', key: 'chumashEnFontSize', varName: '--chumash-en-font-size', unit: 'px' },
        { id: 'offlineHeFontSizeInput', key: 'offlineHeFontSize', varName: '--offline-he-font-size', unit: 'px' },
        { id: 'offlineEnFontSizeInput', key: 'offlineEnFontSize', varName: '--offline-en-font-size', unit: 'px' }
    ];

    // Safe fallback check to ensure Chrome Storage API is available
    const storage = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local 
        ? chrome.storage.local 
        : null;

    // Load stored values on startup
    if (storage) {
        const keys = fontControls.map(c => c.key);
        storage.get(keys, (result) => {
            fontControls.forEach(ctrl => {
                const inputEl = document.getElementById(ctrl.id);
                if (inputEl && result[ctrl.key]) {
                    inputEl.value = result[ctrl.key];
                    document.documentElement.style.setProperty(ctrl.varName, `${result[ctrl.key]}${ctrl.unit}`);
                }
            });
        });
    }

    // Attach listeners to input changes
    fontControls.forEach(ctrl => {
        const inputEl = document.getElementById(ctrl.id);
        if (inputEl) {
            inputEl.addEventListener('input', (e) => {
                const value = e.target.value;
                document.documentElement.style.setProperty(ctrl.varName, `${value}${ctrl.unit}`);
                if (storage) {
                    storage.set({ [ctrl.key]: value });
                }
            });
        }
    });
});
// ---- Stable sidebar order ----
// Several scripts (chumash / mishnaberura / shulchan-aruch / korbanos / mussar / whatsinaword buttons,
// the Offline Mode item, Wikisource) append their <li> to #mainMenu at different, timing-dependent moments
// (setTimeout, DOMContentLoaded, after a chain of fetches), so the order used to change between loads.
// This keeps #mainMenu in the order below no matter when each item arrives. Edit the list to reorder.
(function () {
    const ORDER = [
        (li) => li.classList.contains("wikisource-main-item"),
        (li) => li.id === "chumash-sidebar-li",
        (li) => li.id === "alhatorah-sidebar-li",
        (li) => li.id === "mishnaberura-sidebar-li",
        (li) => li.id === "shulchan-aruch-sidebar-li",
        (li) => li.id === "korbanos-sidebar-li",
        (li) => li.id === "mussar-sidebar-li",
        (li) => li.id === "whatsinaword-sidebar-li",
        (li) => li.classList.contains("offline-menu-item"),
    ];
    // built-in menu items (Mesechtas ... History) and anything unknown rank 0 and keep their current order
    const rank = (li) => {
        const i = ORDER.findIndex((match) => match(li));
        return i < 0 ? 0 : i + 1;
    };
    let sorting = false;
    function sortMenu(menu) {
        if (sorting) return;
        const items = Array.from(menu.children);
        const sorted = items
            .map((el, i) => ({ el, i, r: rank(el) }))
            .sort((a, b) => a.r - b.r || a.i - b.i)
            .map((x) => x.el);
        if (sorted.every((el, i) => el === items[i])) return;
        sorting = true;
        sorted.forEach((el) => menu.appendChild(el));
        sorting = false;
    }
    function init() {
        const menu = document.getElementById("mainMenu");
        if (!menu) return;
        sortMenu(menu);
        new MutationObserver(() => sortMenu(menu)).observe(menu, { childList: true });
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
})();