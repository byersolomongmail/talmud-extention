/*
 * Renders text from remote APIs (Sefaria / parsha API) without ever assigning it to innerHTML.
 *
 * DOMParser produces a detached document. Its nodes are never attached to the live page;
 * the renderer builds fresh nodes. Only the formatting tags listed below are recreated, and no attribute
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

    function safeFragment(html) {
        const parsed = new DOMParser().parseFromString(String(html ?? ""), "text/html");
        const fragment = document.createDocumentFragment();
        copyChildren(parsed.body, fragment);
        return fragment;
    }

    window.safeFragment = safeFragment;

    // Read both freshly downloaded and older IndexedDB records through the same renderer.
    window.renderCachedSefariaText = function (data, { classes, title, emptyMessage }) {
        const makeDiv = (className, text, dir) => {
            const element = document.createElement("div");
            if (className) element.className = className;
            if (text != null) element.textContent = text;
            if (dir) element.dir = dir;
            return element;
        };
        const segments = (value) => Array.isArray(value) ? value.flat(Infinity) : [value];
        const hebrew = segments(data.he);
        const english = segments(data.text);
        const view = makeDiv(classes.view, null, "rtl");
        view.append(makeDiv(classes.title, typeof title === "string" ? title : ""));
        let hasText = false;

        for (let i = 0; i < Math.max(hebrew.length, english.length); i++) {
            const row = makeDiv(classes.row);
            for (const [text, className, dir] of [
                [hebrew[i], classes.hebrew, "rtl"],
                [english[i], classes.english, "ltr"],
            ]) {
                if (typeof text !== "string" || !text.trim()) continue;
                const column = makeDiv(className, null, dir);
                column.append(safeFragment(text));
                row.append(column);
            }
            if (row.hasChildNodes()) {
                view.append(row);
                hasText = true;
            }
        }
        if (!hasText) view.append(makeDiv(classes.empty || classes.row, emptyMessage));
        return view;
    };
})();
