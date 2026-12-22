(function() {
    if (window.__deClassroomGateLoaded) return;
    window.__deClassroomGateLoaded = true;

    var STORE_UNLOCK = "de_classroom_unlock_date_v1";
    var phpBase = (window.location.pathname.indexOf("/pages/") !== -1) ? "" : "php/";
    var fname = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    var isClassroomPage = (fname === "classroom.html" || fname === "certificate.html");
    var isHomePage = (fname === "" || fname === "index.html" || fname === "index.html");

    function localToday() {
        var d = new Date();
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }

    var state = {
        unlocked: (localStorage.getItem(STORE_UNLOCK) === localToday()),
        currentDay: 1,
        titleDe: "",
        titleEn: ""
    };

    var st = document.createElement("style");
    st.textContent = [
        "#deClassNavBtn{background:#8c2335 !important;color:#fff !important;border:1px solid #f5d58a !important;border-radius:999px !important;padding:2px 9px !important;font-weight:800 !important;font-size:12.5px !important;text-decoration:none !important;white-space:nowrap;}",
        "#deClassNavBtn.ok{background:#266039 !important;border-color:#9df0b8 !important;}",
        "header nav a.de-locked-link, header nav button.de-locked-link{opacity:0.46 !important;cursor:not-allowed !important;position:relative;}",
        "#deGateOverlay{position:fixed;inset:0;background:rgba(24,5,10,0.92);backdrop-filter:blur(5px);z-index:10040;display:flex;align-items:center;justify-content:center;padding:18px;font-family:system-ui,-apple-system,sans-serif;}",
        ".de-gate-card{background:#faf4e6;border:2.5px solid #c99a3e;border-radius:12px;max-width:520px;width:100%;padding:26px 24px;text-align:center;color:#2c1412;box-shadow:0 20px 50px rgba(0,0,0,0.55);}",
        ".de-gate-btn{display:inline-block;background:#3c0811;color:#f7e7c1;border:1.5px solid #26040a;border-radius:8px;padding:11px 24px;font-size:15px;font-weight:800;text-decoration:none;cursor:pointer;margin-top:12px;}",
        ".de-gate-btn:hover{background:#5a1220;}",
        "#deHomeClassBanner{max-width:1060px;margin:14px auto 0;padding:13px 18px;background:#faf4e6;border:2px solid #8c2335;border-radius:10px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;box-shadow:0 8px 22px rgba(0,0,0,0.22);}"
    ].join("\n");
    document.head.appendChild(st);

    function mountNavBtn() {
        var nav = document.querySelector("header nav");
        if (!nav || document.getElementById("deClassNavBtn")) return;
        var a = document.createElement("a");
        a.id = "deClassNavBtn";
        a.href = phpBase + "classroom.html";
        var sep = document.createElement("span");
        sep.style.cssText = "color:rgba(212,170,82,0.55);margin:0 3px;";
        sep.textContent = "|";
        var firstLink = nav.querySelector("a");
        if (firstLink && firstLink.nextSibling) {
            nav.insertBefore(a, firstLink.nextSibling);
            nav.insertBefore(sep, a);
        } else {
            nav.appendChild(sep);
            nav.appendChild(a);
        }
    }

    function applyGateUI() {
        mountNavBtn();
        var classBtn = document.getElementById("deClassNavBtn");
        if (classBtn) {
            classBtn.classList.toggle("ok", state.unlocked);
            classBtn.innerHTML = state.unlocked ? "&#127891; Class &#10003;" : ("&#127891; Day " + state.currentDay);
            classBtn.title = state.unlocked ? "Today's class passed! Menus unlocked until tomorrow." : "Attend today's mandatory class (100% pass) to unlock all menus";
        }

        var nav = document.querySelector("header nav");
        if (nav) {
            nav.querySelectorAll("a, button").forEach(function(el) {
                var id = el.id || "";
                var href = (el.getAttribute("href") || "").toLowerCase();
                var keepOpen = (id === "deClassNavBtn" || id === "deA1ModeBtn" || id === "deNightBtn" || id === "deAiNavBtn" || href.indexOf("index.html") !== -1 || href.indexOf("classroom.html") !== -1);
                if (keepOpen) { el.classList.remove("de-locked-link"); return; }
                el.classList.toggle("de-locked-link", !state.unlocked);
                if (!state.unlocked) el.setAttribute("title", "Locked — pass today's class with 100% first");
            });
        }

        var existingOv = document.getElementById("deGateOverlay");
        if (!state.unlocked && !isClassroomPage && !isHomePage) {
            if (!existingOv) {
                var ov = document.createElement("div");
                ov.id = "deGateOverlay";
                ov.innerHTML =
                    '<div class="de-gate-card">' +
                        '<div style="font-size:44px;margin-bottom:6px;">&#128274;</div>' +
                        '<h2 style="font-family:Georgia,serif;margin:0 0 8px;color:#3c0811;font-size:22px;">Menu Locked Until Today&rsquo;s Class Is Complete</h2>' +
                        '<div style="font-size:14.5px;color:#4a3319;line-height:1.6;margin-bottom:10px;">Complete <strong>Day ' + state.currentDay + '</strong> (Understand &middot; Memorize &middot; Listen &middot; Read &middot; Write &middot; Speak) with at least <strong>100% mastery</strong> to unlock all menus until tomorrow.</div>' +
                        (state.titleDe ? ('<div style="background:#fdf9f0;border:1px dashed #c99a3e;border-radius:7px;padding:8px 12px;margin:8px 0;font-family:Georgia,serif;font-weight:700;color:#3c0811;">Day ' + state.currentDay + ': ' + state.titleDe + '<div style="font-family:system-ui,sans-serif;font-size:12.5px;font-weight:600;color:#6b4e24;margin-top:2px;">' + state.titleEn + '</div></div>') : '') +
                        '<a class="de-gate-btn" href="' + phpBase + 'classroom.html">&#127891; Enter Today&rsquo;s Class (Day ' + state.currentDay + ')</a>' +
                    '</div>';
                document.body.appendChild(ov);
            }
        } else if (existingOv) {
            existingOv.remove();
        }

        if (isHomePage) {
            var hb = document.getElementById("deHomeClassBanner");
            if (!state.unlocked) {
                if (!hb) {
                    hb = document.createElement("div");
                    hb.id = "deHomeClassBanner";
                    var hdr = document.querySelector("header");
                    if (hdr && hdr.parentNode) hdr.parentNode.insertBefore(hb, hdr.nextSibling);
                }
                hb.innerHTML =
                    '<div style="flex:1;">' +
                        '<strong style="color:#8c2335;font-size:15.5px;">&#128274; Mandatory Daily Class (Day ' + state.currentDay + ') Ready!</strong>' +
                        '<div style="font-size:13.5px;color:#4a3319;margin-top:2px;">' + (state.titleDe ? (state.titleDe + ' — ' + state.titleEn + ' · ') : '') + 'Pass with 100% to unlock all menus until tomorrow.</div>' +
                    '</div>' +
                    '<a class="de-gate-btn" style="margin:0;padding:8px 18px;font-size:14px;" href="' + phpBase + 'classroom.html">&#127891; Start Day ' + state.currentDay + ' Class</a>';
            } else if (hb) {
                hb.remove();
            }
        }
    }

    document.addEventListener("click", function(e) {
        if (state.unlocked) return;
        var locked = e.target.closest("header nav .de-locked-link");
        if (locked) {
            e.preventDefault();
            e.stopPropagation();
            if (!isClassroomPage) window.location.href = phpBase + "classroom.html";
        }
    }, true);

    function syncGateFromServer() {
        var today = localToday();
        fetch(phpBase + "classroom_api.php?action=status&today=" + encodeURIComponent(today))
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (!d || !d.ok) return;
                state.unlocked = !!d.unlocked_today;
                state.currentDay = d.active_day || d.current_day || 1;
                state.titleDe = (d.active_meta && d.active_meta.title_de) || "";
                state.titleEn = (d.active_meta && d.active_meta.title_en) || "";
                try {
                    if (state.unlocked) localStorage.setItem(STORE_UNLOCK, today);
                    else localStorage.removeItem(STORE_UNLOCK);
                } catch (e) {}
                applyGateUI();
            }).catch(function() { applyGateUI(); });
    }

    window.deRefreshClassroomGate = syncGateFromServer;
    function bootGate() { applyGateUI(); syncGateFromServer(); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bootGate);
    else bootGate();

    setTimeout(applyGateUI, 350);
    setInterval(function() {
        if (state.unlocked && localStorage.getItem(STORE_UNLOCK) !== localToday()) {
            state.unlocked = false;
            syncGateFromServer();
        }
    }, 60000);
})();
