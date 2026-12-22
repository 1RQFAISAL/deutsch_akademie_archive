(function() {
    if (window.__deGen3UxLoaded) return;
    window.__deGen3UxLoaded = true;
    var LAST_KEY = "de_last_location_v1";
    var phpBase = (window.location.pathname.indexOf("/pages/") !== -1) ? "" : "php/";
    var fileName = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    function readLS(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
    function writeLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function getTabPanelId(btn) {
        if (!btn) return "";
        var dp = btn.getAttribute("data-panel");
        if (dp) return dp;
        var m = (btn.getAttribute("onclick") || "").match(/switch(?:Study|Prac|Exam)Panel\(\s*['"]([^'"]+)['"]/);
        return m ? m[1] : "";
    }

    var st = document.createElement("style");
    st.textContent = [
        ".de-grp-bar{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:9px;padding-bottom:8px;border-bottom:1px dashed rgba(201,154,62,0.55);width:100%;}",
        ".de-grp-lbl{font-family:system-ui,sans-serif;font-size:11.5px;font-weight:700;color:#7a6238;text-transform:uppercase;letter-spacing:0.6px;margin-right:4px;}",
        ".de-grp-btn{background:#f5ecd6;border:1px solid #c99a3e;color:#3c0811;border-radius:999px;padding:4px 12px;font-family:system-ui,sans-serif;font-size:12px;font-weight:700;cursor:pointer;}",
        ".de-grp-btn:hover{background:#ebdcb9;}",
        ".de-grp-btn.active{background:#3c0811;color:#f7e7c1;border-color:#3c0811;}",
        "body.de-night-mode .de-grp-btn{background:#2d1c21 !important;color:#f5e3ba !important;border-color:#9e7b38 !important;}",
        "body.de-night-mode .de-grp-btn.active{background:#c99a3e !important;color:#1b0b0e !important;border-color:#e6b95c !important;}",
        ".de-resume-banner{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;background:#fdf9f0;border:1.5px solid #c99a3e;border-left:5px solid #3c0811;border-radius:7px;padding:11px 15px;margin:0 auto 16px;max-width:960px;box-sizing:border-box;text-align:left;}",
        "body.de-night-mode .de-resume-banner{background:#24161a !important;border-color:#9e7b38 !important;border-left-color:#e6b333 !important;}",
        ".de-radar-wrap,.de-qr-box{margin-top:10px;background:#fdf9f0;border:1px solid #d4aa52;border-radius:7px;padding:10px 12px;}",
        "body.de-night-mode .de-radar-wrap,body.de-night-mode .de-qr-box{background:#1e1216 !important;border-color:#8d6d31 !important;}",
        ".de-radar-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0;}",
        ".de-qr-box{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}",
        "@media(max-width:560px){.de-radar-grid{grid-template-columns:1fr;}}"
    ].join("\n");
    document.head.appendChild(st);

    function setupTabGroups(groups) {
        var hubBar = document.querySelector(".de-hub-bar");
        var tabsWrap = hubBar && hubBar.querySelector(".de-hub-tabs");
        if (!hubBar || !tabsWrap || document.getElementById("deTabGroupBar")) return;
        var bar = document.createElement("div");
        bar.id = "deTabGroupBar"; bar.className = "de-grp-bar";
        bar.innerHTML = '<span class="de-grp-lbl">Filter View:</span>';
        function applyGroup(gKey) {
            bar.querySelectorAll(".de-grp-btn").forEach(function(b) { b.classList.toggle("active", b.getAttribute("data-gkey") === gKey); });
            var allow = groups[gKey] || null, activeVisible = false, firstVisible = null;
            tabsWrap.querySelectorAll(".de-hub-tab").forEach(function(t) {
                var show = !allow || allow.indexOf(getTabPanelId(t)) !== -1;
                t.style.display = show ? "" : "none";
                if (show && !firstVisible) firstVisible = t;
                if (show && t.classList.contains("active")) activeVisible = true;
            });
            if (!activeVisible && firstVisible) firstVisible.click();
        }
        Object.keys(groups).forEach(function(key, idx) {
            var b = document.createElement("button");
            b.type = "button"; b.className = "de-grp-btn" + (idx === 0 ? " active" : "");
            b.setAttribute("data-gkey", key); b.textContent = key;
            b.addEventListener("click", function() { applyGroup(key); });
            bar.appendChild(b);
        });
        hubBar.insertBefore(bar, hubBar.firstChild);
    }

    if (fileName === "study.html") {
        setupTabGroups({
            "All": null,
            "A1 Core": ["panelLaute","panelWortschatz","panelVerben","panelGrammatik","panelDeclension","panelTransformer","panelGenderLego","panelPrepPrefix"],
            "A2": ["panelA2Bridge","panelA2Lab","panelGenderLego","panelPrepPrefix"],
            "Tools & Media": ["panelSpeechLab","panelMyDict","panelStories","panelLyrics","panelTagebuch","panelPhotoLesson","panelSimplifier"]
        });
    } else if (fileName === "practice.html") {
        setupTabGroups({
            "All": null,
            "A1 Core": ["panelFlashcards","panelDiktat","panelSatzbau","panelQuiz","panelLueckentext","panelMistakes","panelAlltagVisuals","panelCognates"],
            "Audio & Speed": ["panelCommute","panelZahlen","panelBlitz","panelMinimal","panelFluency"],
            "A2": ["panelA2Drills","panelMinimal","panelFluency","panelAlltagVisuals","panelCognates"]
        });
    }

    function saveLastLocation(panelId, label) {
        if (fileName === "index.html" || fileName === "index.html" || fileName === "") return;
        var pageMap = { "study.html":"Study","practice.html":"Practice","exam.html":"Exam","sentences.html":"Sentences","resources.html":"Resources","level.html":"Level Guide" };
        writeLS(LAST_KEY, { page: pageMap[fileName] || fileName, tab: label || "", panelId: panelId || "", relUrl: "php/" + fileName + (panelId ? ("#" + panelId) : ""), ts: Date.now() });
    }
    document.addEventListener("click", function(e) {
        var tab = e.target.closest(".de-hub-tab");
        if (tab) saveLastLocation(getTabPanelId(tab), (tab.textContent || "").trim());
    });
    if (fileName !== "index.html" && fileName !== "index.html" && fileName !== "") {
        var activeTab = document.querySelector(".de-hub-tab.active");
        saveLastLocation(activeTab ? getTabPanelId(activeTab) : "", activeTab ? (activeTab.textContent || "").trim() : "");
    }
    var hash = (window.location.hash || "").replace(/^#/, "");
    if (hash) {
        var tabs = document.querySelectorAll(".de-hub-tab");
        for (var i = 0; i < tabs.length; i++) {
            if (getTabPanelId(tabs[i]) === hash) { tabs[i].style.display = ""; tabs[i].click(); break; }
        }
    }

    function renderHomeResumeBanner() {
        if (fileName !== "index.html" && fileName !== "index.html" && fileName !== "") return;
        var last = readLS(LAST_KEY, null);
        if (!last || !last.relUrl) return;
        var old = document.getElementById("deHomeResumeBanner");
        if (old) old.remove();
        var host = document.querySelector("main section") || document.querySelector("main");
        if (!host) return;
        var div = document.createElement("div");
        div.id = "deHomeResumeBanner"; div.className = "de-resume-banner";
        div.innerHTML = '<div><div style="font-size:11.5px;text-transform:uppercase;letter-spacing:0.7px;color:#7a6238;font-weight:700;">Continue Where You Left Off</div>' +
            '<div style="font-family:Georgia,serif;font-size:17px;font-weight:700;color:#3c0811;margin-top:2px;">' + esc(last.page) + (last.tab ? (' &rarr; ' + esc(last.tab)) : '') + '</div></div>' +
            '<a href="' + esc(last.relUrl) + '" style="background:#3c0811;color:#f7e7c1;border:1px solid #26040a;border-radius:6px;padding:8px 16px;font-family:system-ui,sans-serif;font-size:13px;font-weight:700;text-decoration:none;white-space:nowrap;">Resume Now &rarr;</a>';
        var firstH = host.querySelector("h1, h2");
        if (firstH && firstH.nextSibling) host.insertBefore(div, firstH.nextSibling);
        else host.insertBefore(div, host.firstChild);
    }
    renderHomeResumeBanner();
    window.addEventListener("de-storage-synced", renderHomeResumeBanner);

    function computeRadar() {
        var mast = readLS("de_mastered_sentences_v1", []), srs = readLS("de_srs_progress_v1", {}), mistakes = readLS("de_mistakes_v1", []), mocks = readLS("de_mock_history_v1", []), a2m = readLS("de_a2_mastered_v1", []);
        var sentPct = Math.min(100, Math.round(((Array.isArray(mast) ? mast.length : 0) / 250) * 100));
        var vocabPct = Math.min(100, Math.round((Object.keys(srs || {}).filter(function(k) { return srs[k] && srs[k].intervalDays >= 3; }).length / 118) * 100));
        var mkCount = Array.isArray(mistakes) ? mistakes.length : 0;
        var accPct = Math.max(15, 100 - mkCount * 5);
        var bestMock = (Array.isArray(mocks) && mocks.length) ? Math.max.apply(null, mocks.map(function(m) { return m.total || 0; })) : 0;
        var a2Pct = Math.min(100, Math.round(((Array.isArray(a2m) ? a2m.length : 0) / 30) * 100));
        var weakest = { label: "Sentences Mastery", url: phpBase + "sentences.html", pct: sentPct };
        [
            { label: "Clear Mistakes (" + mkCount + ")", url: phpBase + "practice.html#panelMistakes", pct: mkCount > 0 ? Math.min(40, accPct) : 100 },
            { label: "SRS Vocabulary", url: phpBase + "practice.html#panelFlashcards", pct: vocabPct },
            { label: "Goethe Mock Exam", url: phpBase + "exam.html#panelMockExam", pct: bestMock },
            { label: "A2 Bridge Sentences", url: phpBase + "study.html#panelA2Lab", pct: a2Pct }
        ].forEach(function(c) { if (c.pct < weakest.pct) weakest = c; });
        return { sentPct: sentPct, vocabPct: vocabPct, accPct: accPct, bestMock: bestMock, weakest: weakest };
    }

    function enhanceDailyModal() {
        var modal = document.getElementById("deMissionModal");
        var box = modal && modal.querySelector(".de-dm-box");
        if (!box) return;
        box.style.maxHeight = "88vh"; box.style.overflowY = "auto";
        var r = computeRadar(), last = readLS(LAST_KEY, null);
        var resumeHref = last && last.relUrl ? (phpBase === "php/" ? last.relUrl : last.relUrl.replace(/^php\//, "")) : "";
        var radarEl = document.getElementById("deGen3RadarBox") || document.createElement("div");
        radarEl.id = "deGen3RadarBox"; radarEl.className = "de-radar-wrap";
        if (!radarEl.parentNode) box.appendChild(radarEl);
        radarEl.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;"><strong style="font-size:13px;color:#3c0811;">Readiness Radar &amp; Smart Workout</strong><span style="font-size:11.5px;color:#7a6238;">Focus next: <strong>' + esc(r.weakest.label) + '</strong></span></div>' +
            '<div class="de-radar-grid">' +
                '<div class="de-dm-small"><strong>A1 Sentences:</strong> ' + r.sentPct + '%<div class="de-dm-bar"><div class="de-dm-fill" style="width:' + r.sentPct + '%"></div></div></div>' +
                '<div class="de-dm-small"><strong>SRS Mastered:</strong> ' + r.vocabPct + '%<div class="de-dm-bar"><div class="de-dm-fill" style="width:' + r.vocabPct + '%"></div></div></div>' +
                '<div class="de-dm-small"><strong>Accuracy Health:</strong> ' + r.accPct + '%<div class="de-dm-bar"><div class="de-dm-fill" style="width:' + r.accPct + '%"></div></div></div>' +
                '<div class="de-dm-small"><strong>Best Mock Score:</strong> ' + r.bestMock + '/100<div class="de-dm-bar"><div class="de-dm-fill" style="width:' + r.bestMock + '%"></div></div></div>' +
            '</div>' +
            '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:6px;">' +
                '<a class="de-dm-btn" href="' + esc(r.weakest.url) + '">&#9889; Start Smart 15m Workout (' + esc(r.weakest.label) + ')</a>' +
                (resumeHref ? ('<a class="de-dm-btn light" href="' + esc(resumeHref) + '">&#8617; Resume: ' + esc(last.page + (last.tab ? " · " + last.tab : "")) + '</a>') : '') +
            '</div>';

        var qrEl = document.getElementById("deGen3QrBox");
        if (!qrEl) {
            qrEl = document.createElement("div"); qrEl.id = "deGen3QrBox"; qrEl.className = "de-qr-box";
            qrEl.innerHTML = '<div style="font-size:12.5px;color:#5c492c;">Detecting local Wi-Fi URL...</div>';
            box.appendChild(qrEl);
            fetch(phpBase + "lan_info.php").then(function(res) { return res.json(); }).then(function(d) {
                if (!d || !d.url) return;
                var qrSrc = "https://api.qrserver.com/v1/create-qr-code/?size=110x110&margin=4&data=" + encodeURIComponent(d.url);
                qrEl.innerHTML = '<div style="flex:1;min-width:200px;"><strong style="font-size:13px;color:#3c0811;">Open on iPhone / Mobile (Same Wi-Fi)</strong>' +
                    '<div style="font-size:12px;color:#5c492c;margin:4px 0 6px;">Scan QR to sync Commute Mode &amp; Flashcards with MAMP:</div>' +
                    '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;"><code style="font-size:11.5px;background:#f5ecd6;color:#3c0811;padding:3px 7px;border-radius:4px;">' + esc(d.url) + '</code>' +
                    '<button type="button" class="de-dm-btn light" onclick="navigator.clipboard&&navigator.clipboard.writeText(' + esc(JSON.stringify(d.url)) + ')">Copy URL</button></div></div>' +
                    '<img src="' + qrSrc + '" alt="Mobile QR" width="96" height="96" style="border:2px solid #c99a3e;border-radius:6px;background:#fff;" onerror="this.style.display=\'none\'">';
            }).catch(function() { qrEl.innerHTML = '<div style="font-size:12px;color:#6b4e24;">Mobile LAN URL available via MAMP.</div>'; });
        }
        var bakEl = document.getElementById("deGen4BackupBox");
        if (!bakEl) {
            bakEl = document.createElement("div");
            bakEl.id = "deGen4BackupBox";
            bakEl.className = "de-radar-wrap";
            bakEl.innerHTML =
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:7px;">' +
                    '<strong style="font-size:13px;color:#3c0811;">Backup, Anki &amp; Print Sheet</strong>' +
                    '<span id="deBakMsg" style="font-size:11.5px;color:#266039;font-weight:700;"></span>' +
                '</div>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                    '<a class="de-dm-btn" href="' + phpBase + 'backup_api.php?action=download_backup">&#11015; Full Backup (.json)</a>' +
                    '<button type="button" class="de-dm-btn light" id="deRestoreBtn">&#11014; Restore Backup</button>' +
                    '<input type="file" id="deRestoreFile" accept=".json" style="display:none;">' +
                    '<a class="de-dm-btn light" href="' + phpBase + 'backup_api.php?action=export_anki">&#127183; Export Anki (.tsv)</a>' +
                    '<a class="de-dm-btn light" target="_blank" href="' + phpBase + 'backup_api.php?action=print_sheet">&#128424; Print / PDF Sheet</a>' +
                '</div>';
            box.appendChild(bakEl);
            document.getElementById("deRestoreBtn").onclick = function() { document.getElementById("deRestoreFile").click(); };
            document.getElementById("deRestoreFile").onchange = function(ev) {
                var file = ev.target.files && ev.target.files[0];
                if (!file) return;
                var msgEl = document.getElementById("deBakMsg");
                msgEl.textContent = "Restoring...";
                var fr = new FileReader();
                fr.onload = function() {
                    fetch(phpBase + "backup_api.php?action=restore_backup", {
                        method: "POST", headers: { "Content-Type": "application/json" }, body: fr.result
                    }).then(function(r) { return r.json(); }).then(function(d) {
                        if (d && d.ok) {
                            if (d.user_progress && typeof d.user_progress === "object") {
                                Object.keys(d.user_progress).forEach(function(k) {
                                    if (k !== "_updatedAt") {
                                        try { localStorage.setItem(k, typeof d.user_progress[k] === "string" ? d.user_progress[k] : JSON.stringify(d.user_progress[k])); } catch (e) {}
                                    }
                                });
                            }
                            msgEl.textContent = "✓ Restored (" + d.restored.join(", ") + ")! Reloading...";
                            setTimeout(function() { window.location.reload(); }, 900);
                        } else {
                            msgEl.textContent = "⚠️ " + ((d && d.error) || "Restore failed");
                        }
                    }).catch(function() { msgEl.textContent = "⚠️ Restore error"; });
                };
                fr.readAsText(file);
            };
        }
    }
    var origOpen = window.openMissionModal;
    if (typeof origOpen === "function") {
        window.openMissionModal = function() { origOpen(); enhanceDailyModal(); };
    }
})();
