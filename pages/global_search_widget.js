(function() {
    if (window.__deGlobalSearchLoaded) return;
    window.__deGlobalSearchLoaded = true;

    var phpBase = (window.location.pathname.indexOf("/pages/") !== -1) ? "" : "php/";
    var gsAudio = null;
    var gsSeq = 0;
    var gsTimer = null;

    var css = [
        ".de-gs-backdrop{position:fixed;inset:0;background:rgba(20,4,8,0.68);display:none;align-items:flex-start;justify-content:center;padding-top:7vh;z-index:10000;backdrop-filter:blur(2px);}",
        ".de-gs-box{background:#faf4e6;border:2px solid #c99a3e;border-radius:10px;width:94%;max-width:680px;padding:16px 18px;box-shadow:0 16px 40px rgba(0,0,0,0.48);color:#2c1412;font-family:system-ui,-apple-system,sans-serif;box-sizing:border-box;}",
        ".de-gs-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;}",
        ".de-gs-title{font-family:Georgia,serif;font-size:18px;font-weight:700;color:#3c0811;}",
        ".de-gs-close{background:#fdf9f0;border:1px solid #c99a3e;color:#3c0811;border-radius:6px;width:30px;height:30px;font-size:18px;line-height:1;cursor:pointer;}",
        ".de-gs-input{width:100%;box-sizing:border-box;background:#fffdf8;border:2px solid #c99a3e;border-radius:6px;padding:10px 13px;font-size:15px;color:#3c0811;outline:none;margin-bottom:10px;}",
        ".de-gs-input:focus{border-color:#3c0811;}",
        ".de-gs-meta{font-size:12px;color:#7a6238;margin-bottom:8px;display:flex;justify-content:space-between;}",
        ".de-gs-list{max-height:54vh;overflow-y:auto;display:flex;flex-direction:column;gap:7px;}",
        ".de-gs-row{background:#fdf9f0;border:1px solid rgba(201,154,62,0.7);border-radius:6px;padding:9px 11px;display:flex;align-items:center;justify-content:space-between;gap:10px;}",
        ".de-gs-badge{display:inline-block;background:#3c0811;color:#f7e7c1;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:4px;margin-right:6px;vertical-align:middle;}",
        ".de-gs-main{font-family:Georgia,serif;font-size:15.5px;font-weight:700;color:#2c1412;}",
        ".de-gs-sub{font-size:12.5px;color:#5c492c;margin-top:3px;line-height:1.4;}",
        ".de-gs-acts{display:flex;gap:6px;flex-shrink:0;}",
        ".de-gs-btn{background:#3c0811;color:#f5d58a;border:1px solid #26040a;border-radius:5px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;text-decoration:none;white-space:nowrap;}",
        ".de-gs-btn.light{background:#faf4e6;color:#3c0811;border-color:#c99a3e;}",
        ".de-gs-btn:hover{filter:brightness(1.1);}"
    ].join("");

    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);

    function ensureModal() {
        var existing = document.getElementById("deGlobalSearchModal");
        if (existing) return existing;
        var wrap = document.createElement("div");
        wrap.id = "deGlobalSearchModal";
        wrap.className = "de-gs-backdrop";
        wrap.innerHTML =
            '<div class="de-gs-box" onclick="event.stopPropagation()">' +
                '<div class="de-gs-head">' +
                    '<span class="de-gs-title">DeutschAkademie &mdash; Global Search</span>' +
                    '<button type="button" class="de-gs-close" onclick="closeGlobalSearch()" aria-label="Close">&times;</button>' +
                '</div>' +
                '<input type="search" id="deGlobalSearchInput" class="de-gs-input" placeholder="Search 250 sentences, 118 words, 50 verbs, sounds &amp; dialogues...">' +
                '<div class="de-gs-meta"><span id="deGlobalSearchStatus">Type any German or English word (Shortcut: Cmd+K)</span><span>KatjaNeural Audio</span></div>' +
                '<div id="deGlobalSearchList" class="de-gs-list"></div>' +
            '</div>';
        wrap.onclick = function() { window.closeGlobalSearch(); };
        document.body.appendChild(wrap);

        var inp = document.getElementById("deGlobalSearchInput");
        inp.addEventListener("input", function() {
            clearTimeout(gsTimer);
            var val = inp.value.trim();
            gsTimer = setTimeout(function() { runSearch(val); }, 180);
        });
        return wrap;
    }

    function speakText(txt) {
        if (!txt) return;
        if (!gsAudio) gsAudio = new Audio();
        gsSeq++;
        var seq = gsSeq;
        fetch(phpBase + "speak.php?rate=0.7&text=" + encodeURIComponent(txt))
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (seq !== gsSeq || !d || !d.ok || !d.audio_url) return;
                var url = d.audio_url;
                if (phpBase === "php/" && url.indexOf("http") !== 0 && url.indexOf("/") !== 0 && url.indexOf("php/") !== 0) {
                    url = "php/" + url;
                }
                gsAudio.src = url;
                gsAudio.play().catch(function() {});
            }).catch(function() {});
    }

    function runSearch(q) {
        var list = document.getElementById("deGlobalSearchList");
        var status = document.getElementById("deGlobalSearchStatus");
        if (!q) {
            list.innerHTML = "";
            status.textContent = "Type any German or English word (Shortcut: Cmd+K)";
            return;
        }
        status.textContent = "Searching...";
        fetch(phpBase + "global_search.php?q=" + encodeURIComponent(q))
            .then(function(r) { return r.json(); })
            .then(function(d) {
                list.innerHTML = "";
                var items = (d && Array.isArray(d.results)) ? d.results : [];
                status.textContent = items.length ? ("Found " + items.length + " matching entries") : "No matching entries found.";
                items.forEach(function(it) {
                    var row = document.createElement("div");
                    row.className = "de-gs-row";

                    var left = document.createElement("div");
                    left.style.minWidth = "0";
                    var top = document.createElement("div");
                    var badge = document.createElement("span");
                    badge.className = "de-gs-badge";
                    badge.textContent = it.group || "Archive";
                    var main = document.createElement("span");
                    main.className = "de-gs-main";
                    main.textContent = it.title || "";
                    top.appendChild(badge);
                    top.appendChild(main);

                    var sub = document.createElement("div");
                    sub.className = "de-gs-sub";
                    sub.textContent = it.sub || "";
                    left.appendChild(top);
                    left.appendChild(sub);

                    var acts = document.createElement("div");
                    acts.className = "de-gs-acts";

                    if (it.audio) {
                        var spk = document.createElement("button");
                        spk.type = "button";
                        spk.className = "de-gs-btn";
                        spk.innerHTML = "&#9654;";
                        spk.title = "Listen";
                        spk.onclick = function() { speakText(it.audio); };
                        acts.appendChild(spk);
                    }
                    if (it.link) {
                        var go = document.createElement("a");
                        go.className = "de-gs-btn light";
                        go.href = phpBase + it.link;
                        go.textContent = "Open";
                        acts.appendChild(go);
                    }
                    row.appendChild(left);
                    row.appendChild(acts);
                    list.appendChild(row);
                });
            }).catch(function() {
                status.textContent = "Search unavailable right now.";
            });
    }

    window.openGlobalSearch = function() {
        var modal = ensureModal();
        modal.style.display = "flex";
        var inp = document.getElementById("deGlobalSearchInput");
        if (inp) { inp.focus(); inp.select(); }
    };
    window.closeGlobalSearch = function() {
        var modal = document.getElementById("deGlobalSearchModal");
        if (modal) modal.style.display = "none";
        if (gsAudio) { try { gsAudio.pause(); } catch (e) {} }
    };

    document.addEventListener("keydown", function(e) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            window.openGlobalSearch();
        } else if (e.key === "Escape") {
            window.closeGlobalSearch();
        }
    });
})();
