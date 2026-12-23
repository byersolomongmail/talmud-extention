// Content script: runs inside the HebrewBooks reader (in the viewer iframe or in its own tab)
// and remembers the page you are on, so the extension can reopen the book at that page.
//
// The reader keeps the current page in the URL hash (#p=N). The viewer adds &hbk=<key> to the
// reader URL so each dropdown entry gets its own saved page; without it we fall back to sfid.
//
// No polling: a MutationObserver wakes us when the reader's DOM changes (which is what happens when
// you move to another page), and hashchange / popstate cover direct URL changes.
(function () {
    "use strict";
    if (typeof chrome === "undefined" || !chrome.storage || !chrome.storage.local) return;

    const params = new URLSearchParams(location.search);
    const id = params.get("hbk") || params.get("sfid");
    if (!id) return;
    const KEY = "hbPage_" + id;

    let last = null;
    let pending = 0;
    let observer = null;

    function currentPage() {
        const m = /(?:^#|&)p=(\d+)/.exec(location.hash);
        return m ? parseInt(m[1], 10) : null;
    }

    function check() {
        pending = 0;
        const page = currentPage();
        if (!page || page === last) return;
        last = page;
        try {
            chrome.storage.local.set({ [KEY]: page });
        } catch (err) {
            // extension was reloaded/updated: this orphaned script can no longer talk to it
            if (observer) observer.disconnect();
        }
    }

    // Many DOM mutations arrive in bursts while the reader renders a page: coalesce them.
    function schedule() {
        if (!pending) pending = setTimeout(check, 200);
    }

    observer = new MutationObserver(schedule);
    observer.observe(document.documentElement, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
    });
    window.addEventListener("hashchange", check);
    window.addEventListener("popstate", check);
    check();
})();