(function() {
    if (window.__deA1FocusLoaded) return;
    window.__deA1FocusLoaded = true;

    var STORE_KEY = "de_a1_only_mode";
    if (localStorage.getItem(STORE_KEY) === null) {
        try { localStorage.setItem(STORE_KEY, "1"); } catch (e) {}
    }
    var isA1Only = localStorage.getItem(STORE_KEY) === "1";
    var pageName = (window.location.pathname.split("/").pop() || "").toLowerCase();

    var st = document.createElement("style");
    st.textContent = [
        "body.de-a1-only .de-a2-hidden{display:none !important;}",
        "#deA1ModeBtn{border-radius:999px;padding:3px 9px !important;font-size:11.5px !important;font-weight:800;cursor:pointer;white-space:nowrap;transition:0.15s;border:1px solid #d4aa52;}",
        "#deA1ModeBtn.on{background:#266039 !important;color:#fff !important;border-color:#9df0b8 !important;}",
        "#deA1ModeBtn.off{background:rgba(255,243,209,0.14) !important;color:#f7e7c1 !important;border-color:rgba(212,170,82,0.7) !important;}",
        "#deA1Toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#3c0811;color:#f7e7c1;border:1.5px solid #d4aa52;border-radius:999px;padding:7px 16px;font-family:system-ui,sans-serif;font-size:12.5px;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,0.45);z-index:10050;opacity:0;pointer-events:none;transition:opacity 0.2s;}"
    ].join("\n");
    document.head.appendChild(st);

    var toastEl = null, toastTimer = null;
    function showToast(msg) {
        if (!toastEl) {
            toastEl = document.createElement("div");
            toastEl.id = "deA1Toast";
            document.body.appendChild(toastEl);
        }
        toastEl.textContent = msg;
        toastEl.style.opacity = "1";
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function() { if (toastEl) toastEl.style.opacity = "0"; }, 2200);
    }

    function isA2OnlyText(txt) {
        var s = String(txt || "");
        return /\bA2\b/i.test(s) && !/\bA1\b/i.test(s);
    }

    function updateNavBtn() {
        var btn = document.getElementById("deA1ModeBtn");
        if (!btn) return;
        btn.className = isA1Only ? "on" : "off";
        btn.innerHTML = isA1Only ? "&#128274; A1" : "&#128275; A1+A2";
        btn.title = isA1Only
            ? "A1-Only Focus Mode is ON (A2 tabs & options hidden). Click to unlock A2."
            : "A1 + A2 Unlocked. Click to switch back to A1-Only Focus Mode.";
    }

    function applyA1Mode() {
        document.body.classList.toggle("de-a1-only", isA1Only);
        updateNavBtn();

        // 1. إخفاء التبويبات والأزرار الخاصة بـ A2 فقط (خارج صفحة القاموس الشامل)
        if (pageName !== "dictionary.html") {
            var tabSelectors = ".de-hub-tab, .de-sub-tab, .de-filter-btn, .de-lvl-btn, [data-panel], [data-level], [data-lvl]";
            document.querySelectorAll(tabSelectors).forEach(function(el) {
                if (el.id === "deA1ModeBtn" || el.closest("#deAiTutorModal") || el.closest("#deLiveCallOverlay")) return;
                var dp = (el.getAttribute("data-panel") || "") + " " + (el.getAttribute("onclick") || "");
                var dl = (el.getAttribute("data-level") || el.getAttribute("data-lvl") || "").toUpperCase();
                var isA2Tab = /panelA2/i.test(dp) || dl === "A2" || isA2OnlyText(el.textContent);
                if (isA2Tab) {
                    el.classList.add("de-a2-hidden");
                }
            });

            // إذا كان التبويب النشط حالياً مخفياً بوضع A1، انتقل تلقائياً لأول تبويب A1 ظاهر
            if (isA1Only) {
                var activeHidden = document.querySelector(".de-hub-tab.active.de-a2-hidden");
                if (activeHidden && activeHidden.parentNode) {
                    var firstVis = activeHidden.parentNode.querySelector(".de-hub-tab:not(.de-a2-hidden)");
                    if (firstVis) firstVis.click();
                }
            }

            // إخفاء محادثات A2 داخل Real-Life Inbox في exam.html
            var inbItems = document.querySelectorAll("#panelInbox .inb-item");
            inbItems.forEach(function(item) {
                if (isA2OnlyText(item.textContent)) item.classList.add("de-a2-hidden");
            });
            if (isA1Only) {
                var activeInb = document.querySelector("#panelInbox .inb-item.active.de-a2-hidden");
                if (activeInb) {
                    var firstA1Inb = document.querySelector("#panelInbox .inb-item:not(.de-a2-hidden)");
                    if (firstA1Inb) firstA1Inb.click();
                }
            }
        }

        // 2. قفل قوائم اختيار المستوى (A1 / A2 فقط) على A1 مع استثناء فلتر خزنة القاموس A1-C2
        document.querySelectorAll("select").forEach(function(sel) {
            if (sel.id === "lxLvlFilter" || sel.id === "aiModelSel") return;
            var opts = Array.from(sel.options || []);
            var hasA1 = opts.some(function(o) { return String(o.value).toUpperCase() === "A1"; });
            var hasA2 = opts.some(function(o) { return String(o.value).toUpperCase() === "A2"; });
            var hasB1 = opts.some(function(o) { return String(o.value).toUpperCase() === "B1"; });
            if (!hasA1 || !hasA2 || hasB1) return;

            opts.forEach(function(o) {
                if (String(o.value).toUpperCase() === "A2") {
                    o.hidden = isA1Only;
                    o.disabled = isA1Only;
                }
            });
            if (isA1Only && String(sel.value).toUpperCase() === "A2") {
                sel.value = "A1";
                sel.dispatchEvent(new Event("change", { bubbles: true }));
            }
        });
    }

    function mountNavButton() {
        var nav = document.querySelector("header nav");
        if (!nav || document.getElementById("deA1ModeBtn")) return;
        var sep = document.createElement("span");
        sep.style.cssText = "color:rgba(212,170,82,0.55);margin:0 3px;";
        sep.textContent = "|";
        var btn = document.createElement("button");
        btn.type = "button";
        btn.id = "deA1ModeBtn";
        btn.onclick = function() {
            isA1Only = !isA1Only;
            try { localStorage.setItem(STORE_KEY, isA1Only ? "1" : "0"); } catch (e) {}
            applyA1Mode();
            showToast(isA1Only ? "🔒 A1-Only Mode ON — A2 hidden for clean focus" : "🔓 A1 + A2 Unlocked");
        };
        var aiBtn = document.getElementById("deAiNavBtn");
        if (aiBtn && aiBtn.parentNode === nav) {
            nav.insertBefore(btn, aiBtn);
            nav.insertBefore(sep, aiBtn);
        } else {
            nav.appendChild(sep);
            nav.appendChild(btn);
        }
        updateNavBtn();
    }

    function init() {
        mountNavButton();
        applyA1Mode();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();

    setTimeout(init, 350);
    setTimeout(init, 1200);

    var debTimer = null;
    if (typeof MutationObserver !== "undefined" && document.body) {
        new MutationObserver(function() {
            clearTimeout(debTimer);
            debTimer = setTimeout(init, 150);
        }).observe(document.body, { childList: true, subtree: true });
    }
})();
