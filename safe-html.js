/*
 * Renders text from remote APIs (Sefaria / parsha API) without ever assigning it to innerHTML.
 *
 * The markup is parsed with DOMParser into an inert document (no scripts run, nothing is loaded),
 * then rebuilt node by node. Only the formatting tags listed below are recreated, and no attribute
 * is copied except dir, lang and links that point to sefaria.org.
 */
(function () {
    "use strict";

    const ALLOWED_TAGS = new Set([
        "A", "B", "BIG", "BR", "DIV", "EM", "H2", "H3", "I", "LI", "OL",
        "P", "SMALL", "SPAN", "STRONG", "SUB", "SUP", "U", "UL",
    ]);
    // These are removed together with everything inside them.
    const DROPPED_TAGS = new Set([
        "SCRIPT", "STYLE", "IFRAME", "FRAME", "OBJECT", "EMBED", "TEMPLATE",
        "NOSCRIPT", "SVG", "MATH", "FORM", "LINK", "META", "BASE",
    ]);
    const LINK_ORIGIN = "https://www.sefaria.org";

    function sefariaUrl(href) {
        try {
            const url = new URL(href, LINK_ORIGIN);
            return url.origin === LINK_ORIGIN ? url.href : null;
        } catch (err) {
            return null;
        }
    }

    function copyChildren(source, target) {
        source.childNodes.forEach((node) => {
            if (node.nodeType === Node.TEXT_NODE) {
                target.appendChild(document.createTextNode(node.nodeValue));
                return;
            }
            if (node.nodeType !== Node.ELEMENT_NODE) return;

            const tag = node.tagName.toUpperCase();
            if (DROPPED_TAGS.has(tag)) return;
            if (!ALLOWED_TAGS.has(tag)) {
                copyChildren(node, target); // keep the text of unknown tags
                return;
            }

            const clean = document.createElement(tag.toLowerCase());
            ["dir", "lang"].forEach((name) => {
                if (node.hasAttribute(name)) clean.setAttribute(name, node.getAttribute(name));
            });
            if (tag === "A" && node.hasAttribute("href")) {
                const url = sefariaUrl(node.getAttribute("href"));
                if (url) {
                    clean.href = url;
                    clean.target = "_blank";
                    clean.rel = "noopener noreferrer";
                }
            }
            copyChildren(node, clean);
            target.appendChild(clean);
        });
    }

    window.safeFragment = function (html) {
        const parsed = new DOMParser().parseFromString(String(html ?? ""), "text/html");
        const fragment = document.createDocumentFragment();
        copyChildren(parsed.body, fragment);
        return fragment;
    };
})();
