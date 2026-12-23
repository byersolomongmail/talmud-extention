!(function () {
    "use strict";
    function l() {
        let l = document.getElementById("whatsinaword-lightbox");
        if (l) return (l.style.display = "flex"), void setTimeout(() => (l.style.opacity = "1"), 10);
        (l = document.createElement("div")),
            (l.id = "whatsinaword-lightbox"),
            (l.style.cssText =
                "\n      position: fixed;\n      top: 0; left: 0; width: 100vw; height: 100vh;\n      background: rgba(0,0,0,0.7);\n      z-index: 10000;\n      display: flex;\n      align-items: center;\n      justify-content: center;\n      opacity: 0;\n      transition: opacity 0.3s;\n    ");
        const r = document.createElement("div");
        (r.style.cssText =
            "\n      width: 90vw;\n      height: 90vh;\n      background: white;\n      border-radius: 12px;\n      overflow: hidden;\n      display: flex;\n      flex-direction: column;\n      box-shadow: 0 10px 30px rgba(0,0,0,0.5);\n      transition: all 0.3s;\n    "),
            r.classList.add("lightbox-dialog");
        const c = document.createElement("div");
        (c.style.cssText =
            "\n      padding: 12px 20px;\n      background: #2c3e50;\n      color: white;\n      font-weight: bold;\n      font-size: 18px;\n      display: flex;\n      align-items: center;\n      justify-content: space-between;\n    "),
            (c.innerHTML =
                '\n      <span>🔤 Synonyms</span>\n      <div>\n        <button id="wiaw-maximize-btn" style="background:none;border:none;color:white;font-size:20px;cursor:pointer;margin-right:10px;">🗖</button>\n        <button id="wiaw-fullscreen-btn" style="background:none;border:none;color:white;font-size:20px;cursor:pointer;margin-right:10px;">⛶</button>\n        <button id="wiaw-newtab-btn" style="background:none;border:none;color:white;font-size:18px;cursor:pointer;margin-right:10px;" title="פתח בטאב חדש">🗗</button>\n        <button id="wiaw-close-btn" style="background:none;border:none;color:white;font-size:24px;cursor:pointer;">✕</button>\n      </div>\n    ');
        const g = document.createElement("iframe");
        (g.style.cssText = "width:100%; height:100%; border:none; flex:1;"),
            (g.src = "https://whatsinaword.pages.dev/"),
            r.appendChild(c),
            r.appendChild(g),
            l.appendChild(r),
            document.body.appendChild(l),
            setTimeout(() => (l.style.opacity = "1"), 10),
            (document.getElementById("wiaw-maximize-btn").onclick = () => {
                r.classList.contains("maximized")
                    ? ((r.style.width = "90vw"),
                      (r.style.height = "90vh"),
                      (r.style.top = ""),
                      (r.style.left = ""),
                      (r.style.transform = ""),
                      r.classList.remove("maximized"))
                    : ((r.style.width = "100vw"),
                      (r.style.height = "100vh"),
                      (r.style.top = "0"),
                      (r.style.left = "0"),
                      (r.style.transform = "none"),
                      (r.style.borderRadius = "0"),
                      r.classList.add("maximized"));
            }),
            (document.getElementById("wiaw-fullscreen-btn").onclick = function () {
                document.fullscreenElement
                    ? document.exitFullscreen
                        ? document.exitFullscreen()
                        : document.mozCancelFullScreen
                          ? document.mozCancelFullScreen()
                          : document.webkitExitFullscreen
                            ? document.webkitExitFullscreen()
                            : document.msExitFullscreen && document.msExitFullscreen()
                    : g.requestFullscreen
                      ? g.requestFullscreen()
                      : g.mozRequestFullScreen
                        ? g.mozRequestFullScreen()
                        : g.webkitRequestFullscreen
                          ? g.webkitRequestFullscreen()
                          : g.msRequestFullscreen && g.msRequestFullscreen();
            }),
            (document.getElementById("wiaw-newtab-btn").onclick = () => {
                window.open("https://whatsinaword.pages.dev/", "_blank");
            }),
            (document.getElementById("wiaw-close-btn").onclick = () => {
                (l.style.opacity = "0"), setTimeout(() => (l.style.display = "none"), 300);
            }),
            (l.onclick = (e) => {
                e.target === l && document.getElementById("wiaw-close-btn").click();
            });
    }
    var r = function () {
        const e = document.getElementById("mainMenu");
        if (!e) return;
        if (document.getElementById("whatsinaword-sidebar-li")) return void setTimeout(r, 100);
        const t = document.createElement("li");
        (t.className = "menu-item"), (t.id = "whatsinaword-sidebar-li");
        const n = document.createElement("button");
        (n.innerHTML = "🔤 Synonyms <span style='color: #d97706;font-size: 12px;'>⚠ AI ask LOR</span>"),
            (n.title = "פתח What's In A Word"),
            (n.style.cssText =
                "\n      width: 100%;\n      text-align: left;\n      border: none;\n      cursor: pointer;\n      font-size: 16px;\n      font-weight: bold;\n      transition: 0.3s;\n      background: transparent;\n    "),
            n.addEventListener("mouseover", () => {
                (n.style.background = "#f0f0f0"), (n.style.transform = "translateX(4px)");
            }),
            n.addEventListener("mouseout", () => {
                (n.style.background = ""), (n.style.transform = "");
            }),
            n.addEventListener("click", (e) => {
                e.preventDefault(), e.stopPropagation(), l();
            }),
            t.appendChild(n),
            e.appendChild(t);
    };
    setTimeout(r, 100);
})();
