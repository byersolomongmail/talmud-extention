!(function () {
  const POSITION_KEY = "dafFloatingWidgetPosition";

  // --- sanity checks on required globals -----------------------------------
  if (typeof $ !== "function") {
    console.error("[dafim widget] jQuery ($) not found — aborting init.");
    return;
  }

  // BUG FIX: `$("", {...})` selects nothing and creates no element, so the
  // button never actually exists. Must create a real element with `$("<button>")`.
  const printBtn = $("<button>", {
    id: "printDafimBtn",
    type: "button", // BUG FIX: prevent accidental form submission if ever inside a <form>
    text: "🖨",
    style: "height:28px; margin:5px; font-size:14px; cursor:pointer;",
  });

  const menu = $(`
    <div id="dafimMenu" style="display:none;">
      <div style="margin-bottom:8px;">Dafim to download:</div>
      <input id="pdDafCount" type="number" min="1" value="2" style="width:60px; margin-right:8px;" />
      <button id="pdDownload" type="button">⬇ Download PDF</button>
      <div id="pdStatus" style="margin-top:8px; font-size:12px;"></div>
    </div>
  `);

  const widget = $("<div>", {
    id: "daf-floating-widget",
    class: "drag-only-widget",
    css: {
      position: "fixed",
      top: "0px",
      left: "98px",
      width: "max-content",
      height: "max-content",
      minWidth: "unset",
      minHeight: "unset",
      padding: "1px 1px",
      background: "rgba(34, 34, 34, 0.9)",
      color: "white",
      borderRadius: "8px",
      zIndex: "1000",
      display: "flex",
      alignItems: "center",
      gap: "10px",
    },
  });

  const pagingControls = $("#prevPage, #nextPage, #lastPage");
  widget.append(pagingControls);
  widget.append(printBtn, menu);
  $("body").append(widget);

  // BUG FIX: `restrictRect` only keeps the widget in bounds *while dragging*.
  // If the window is resized smaller afterward, a previously valid saved
  // position can end up off-screen. This checks the widget's actual
  // bounding box against the current viewport and returns a corrected
  // {x, y} if it's out of bounds (unchanged otherwise).
  function clampPositionToViewport(el, x, y) {
    const rect = el.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let dx = 0,
      dy = 0;

    if (rect.left < 0) dx = -rect.left;
    else if (rect.right > viewportWidth) dx = viewportWidth - rect.right;

    if (rect.top < 0) dy = -rect.top;
    else if (rect.bottom > viewportHeight) dy = viewportHeight - rect.bottom;

    return { x: x + dx, y: y + dy };
  }

  function applySavedPosition() {
    if (!chrome?.storage?.local) return;

    chrome.storage.local.get([POSITION_KEY], (result) => {
      const pos = result[POSITION_KEY];
      if (!pos) return;

      let x = Number(pos.x) || 0;
      let y = Number(pos.y) || 0;

      widget[0].style.transform = `translate(${x}px, ${y}px)`;
      widget[0].setAttribute("data-x", x);
      widget[0].setAttribute("data-y", y);

      // BUG FIX: the saved position might be stale (e.g. saved on a larger
      // window). Re-clamp on restore so the widget never renders off-screen.
      const clamped = clampPositionToViewport(widget[0], x, y);
      if (clamped.x !== x || clamped.y !== y) {
        x = clamped.x;
        y = clamped.y;
        widget[0].style.transform = `translate(${x}px, ${y}px)`;
        widget[0].setAttribute("data-x", x);
        widget[0].setAttribute("data-y", y);
        chrome.storage.local.set({ [POSITION_KEY]: { x, y } });
      }
    });
  }

  function savePosition(el) {
    if (!chrome?.storage?.local) return;

    let x = parseFloat(el.getAttribute("data-x")) || 0;
    let y = parseFloat(el.getAttribute("data-y")) || 0;

    // BUG FIX: don't persist a position that puts the widget outside the
    // visible viewport — clamp it back in bounds first, and reflect that
    // correction on-screen too so the saved value matches what's shown.
    const clamped = clampPositionToViewport(el, x, y);
    if (clamped.x !== x || clamped.y !== y) {
      x = clamped.x;
      y = clamped.y;
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.setAttribute("data-x", x);
      el.setAttribute("data-y", y);
    }

    chrome.storage.local.set({
      [POSITION_KEY]: { x, y },
    });
  }

  applySavedPosition();

  // BUG FIX: guard against interact.js not being loaded
  if (typeof interact === "function") {
    interact("#daf-floating-widget").draggable({
      ignoreFrom: "button, input",
      inertia: true,
      modifiers: [interact.modifiers.restrictRect({ restriction: "body", endOnly: true })],
      listeners: {
        move(event) {
          document.querySelectorAll("iframe").forEach((f) => {
            f.style.pointerEvents = "none";
          });

          const el = event.target,
            x = (parseFloat(el.getAttribute("data-x")) || 0) + event.dx,
            y = (parseFloat(el.getAttribute("data-y")) || 0) + event.dy;

          el.style.transform = `translate(${x}px, ${y}px)`;
          el.setAttribute("data-x", x);
          el.setAttribute("data-y", y);

          document.querySelectorAll("iframe").forEach((f) => {
            f.style.pointerEvents = "auto";
          });
        },
        end(event) {
          savePosition(event.target);
        },
      },
    });
  } else {
    console.warn("[dafim widget] interact.js not found — dragging disabled.");
  }

  menu.css({
    position: "absolute",
    top: "100%",
    left: "0",
    background: "#222",
    "border-radius": "5px",
    padding: "10px",
    "z-index": "1001",
  });

  printBtn.on("click", () => menu.toggle());

  // Builds the list of hebrewbooks.org page URLs to fetch for `count` dafim
  // starting at the currently selected daf. Returns null (with a status
  // message) if the required page selections can't be read.
  function buildPageUrls(count, statusEl) {
    const mesechtaSelect = $("#cpMstr_ddlMesechtas");
    const dafimOption = $("#cpMstr_ddlDafim option:selected");

    if (mesechtaSelect.length === 0 || dafimOption.length === 0) {
      statusEl.textContent = "Couldn't find the Mesechta/Daf selectors on this page.";
      return null;
    }

    const mesechtaId = parseInt(mesechtaSelect.val());
    if (!Number.isFinite(mesechtaId)) {
      statusEl.textContent = "No Mesechta is selected.";
      return null;
    }

    const bookCode = $(`#cpMstr_ddlMesechtas option[value="${mesechtaId}"]`).attr("hbBook");
    if (!bookCode) {
      statusEl.textContent = "Couldn't determine the book code for the selected Mesechta.";
      return null;
    }

    const selectedDaf = parseInt(dafimOption.val());
    if (!Number.isFinite(selectedDaf)) {
      statusEl.textContent = "No Daf is selected.";
      return null;
    }

    const startPage = 2 * (selectedDaf - 2) + 1;
    const urls = [];
    for (let i = 0; i < count; i++) {
      urls.push(`https://beta.hebrewbooks.org/pagefeed/hebrewbooks_org_${bookCode}_${startPage + 2 * i}.pdf`);
      urls.push(`https://beta.hebrewbooks.org/pagefeed/hebrewbooks_org_${bookCode}_${startPage + 1 + 2 * i}.pdf`);
    }
    return urls;
  }

  const downloadBtn = document.getElementById("pdDownload");
  const countInput = document.getElementById("pdDafCount");
  const statusEl = document.getElementById("pdStatus");

  if (!downloadBtn || !countInput || !statusEl) {
    console.error("[dafim widget] Menu controls not found — aborting listener setup.");
    return;
  }

  downloadBtn.addEventListener("click", async function () {
    // BUG FIX: reject 0/negative/non-numeric counts instead of silently
    // producing an empty PDF or defaulting unexpectedly.
    const rawCount = parseInt(countInput.value);
    if (!Number.isFinite(rawCount) || rawCount < 1) {
      statusEl.textContent = "Please enter a valid number of dafim (1 or more).";
      return;
    }
    const count = rawCount;

    // BUG FIX: guard against PDFLib not being loaded before using it.
    if (!window.PDFLib || !window.PDFLib.PDFDocument) {
      statusEl.textContent = "PDF library (PDFLib) failed to load. Try reloading the page.";
      return;
    }
    const { PDFDocument } = window.PDFLib;

    const pageUrls = buildPageUrls(count, statusEl);
    if (!pageUrls) return; // buildPageUrls already set an explanatory status message

    // BUG FIX: prevent double-clicks from firing overlapping downloads.
    downloadBtn.disabled = true;
    try {
      statusEl.textContent = `Fetching ${pageUrls.length} pages…`;
      const pageBuffers = [];
      for (let i = 0; i < pageUrls.length; i++) {
        statusEl.textContent = `Fetching page ${i + 1}/${pageUrls.length}…`;
        try {
          const res = await fetch(pageUrls[i]);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          pageBuffers.push(await res.arrayBuffer());
        } catch (err) {
          statusEl.textContent = `Failed on page ${i + 1}: ${err.message}`;
          return;
        }
      }

      statusEl.textContent = "Combining…";
      const mergedPdf = await PDFDocument.create();
      for (const buf of pageBuffers) {
        const srcPdf = await PDFDocument.load(buf);
        const copiedPages = await mergedPdf.copyPages(srcPdf, srcPdf.getPageIndices());
        copiedPages.forEach((p) => mergedPdf.addPage(p));
      }

      const mergedBytes = await mergedPdf.save();
      const blob = new Blob([mergedBytes], { type: "application/pdf" });
      const blobUrl = URL.createObjectURL(blob);

      // BUG FIX: fall back to safe defaults if selection text is missing,
      // so the filename never contains a literal "undefined".
      const mesechtaName = ($("#cpMstr_ddlMesechtas option:selected").text() || "mesechta").trim();
      const dafValue = $("#cpMstr_ddlDafim option:selected").val() ?? "daf";

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = `${mesechtaName}_${dafValue}_${count}daf.pdf`;
      link.click();
      URL.revokeObjectURL(blobUrl);

      statusEl.textContent = `Done — ${pageUrls.length} pages combined and downloaded.`;
    } catch (err) {
      // BUG FIX: catch-all so an unexpected error doesn't leave the button
      // permanently disabled or the status message stuck mid-operation.
      console.error("[dafim widget] Unexpected error:", err);
      statusEl.textContent = `Something went wrong: ${err.message}`;
    } finally {
      downloadBtn.disabled = false;
    }
  });
})();