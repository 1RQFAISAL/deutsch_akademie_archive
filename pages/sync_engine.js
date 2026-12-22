(function() {
    if (window.__deSyncEngineLoaded) return;
    window.__deSyncEngineLoaded = true;

    var phpBase = (window.location.pathname.indexOf("/pages/") !== -1) ? "" : "php/";
    var TRACKED_KEYS = [
        "de_mastered_sentences_v1",
        "de_saved_sentences_v1",
        "de_saved_words_sentences_v1",
        "de_srs_progress_v1",
        "de_srs_today_v1",
        "de_mistakes_v1",
        "de_custom_vocab_v1",
        "de_reader_words_v1",
        "de_daily_activity_v1",
        "de_sentences_cols_v1",
        "de_scenarios_done_v1",
        "de_last_location_v1",
        "de_dual_voice_v1",
        "de_a2_mastered_v1",
        "de_lyrics_saved_v1",
        "de_tagebuch_v1",
        "de_auto_umlaut_v1",
        "de_mock_history_v1",
        "de_night_mode_v1",
        "de_blitz_highscore_v1"
    ];
    var SYNC_TS_KEY = "de_sync_local_ts_v1";
    var syncTimer = null;
    var lastSyncStatus = "Connecting to MAMP...";
    var isHydrating = false;

    function todayKey() {
        var d = new Date();
        var m = d.getMonth() + 1;
        var day = d.getDate();
        return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
    }
    function yesterdayKey() {
        var d = new Date(Date.now() - 86400000);
        var m = d.getMonth() + 1;
        var day = d.getDate();
        return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
    }
    function safeRead(k, fb) {
        try {
            var v = localStorage.getItem(k);
            return v ? JSON.parse(v) : fb;
        } catch (e) { return fb; }
    }
    function safeWrite(k, obj) {
        try { localStorage.setItem(k, JSON.stringify(obj)); } catch (e) {}
    }

    function collectTrackedPayload() {
        var out = {};
        TRACKED_KEYS.forEach(function(k) {
            var raw = localStorage.getItem(k);
            if (raw !== null) {
                try { out[k] = JSON.parse(raw); } catch (e) { out[k] = raw; }
            }
        });
        out._updatedAt = Date.now();
        return out;
    }

    function pushToServer() {
        if (isHydrating) return;
        var payload = collectTrackedPayload();
        fetch(phpBase + "user_storage.php?action=save", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        }).then(function(r) { return r.json(); }).then(function(d) {
            if (d && d.ok) {
                lastSyncStatus = "Synced to MAMP ✓ (" + new Date().toLocaleTimeString([], {hour:"2-digit", minute:"2-digit"}) + ")";
                try { origSetItem.call(localStorage, SYNC_TS_KEY, String(d.updatedAt || Date.now())); } catch (e) {}
                var el = document.getElementById("deSyncStatusText");
                if (el) el.textContent = lastSyncStatus;
            }
        }).catch(function() {
            lastSyncStatus = "Local mode (MAMP offline)";
            var el = document.getElementById("deSyncStatusText");
            if (el) el.textContent = lastSyncStatus;
        });
    }

    function schedulePush() {
        if (isHydrating) return;
        clearTimeout(syncTimer);
        syncTimer = setTimeout(pushToServer, 450);
    }

    // Intercept localStorage.setItem safely so ALL pages auto-sync to MAMP
    var origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, val) {
        var prevLen = 0;
        if (key === "de_mastered_sentences_v1") {
            var prevArr = safeRead(key, []);
            prevLen = Array.isArray(prevArr) ? prevArr.length : 0;
        }
        origSetItem.apply(this, arguments);
        if (this === window.localStorage && TRACKED_KEYS.indexOf(key) !== -1 && !isHydrating) {
            try { origSetItem.call(localStorage, SYNC_TS_KEY, String(Date.now())); } catch (e) {}
            if (key === "de_mastered_sentences_v1") {
                try {
                    var newArr = JSON.parse(val);
                    if (Array.isArray(newArr) && newArr.length > prevLen) {
                        window.deLogActivity("sentences", 1);
                    }
                } catch (e) {}
            } else if (key === "de_srs_today_v1") {
                window.deLogActivity("cards", 1);
            }
            schedulePush();
        }
    };

    // Initial load & bidirectional hydration with MAMP
    fetch(phpBase + "user_storage.php?action=load")
        .then(function(r) { return r.json(); })
        .then(function(res) {
            if (!res || !res.ok || !res.data || typeof res.data !== "object") return;
            var srv = res.data;
            var srvTs = parseInt(srv._updatedAt || 0, 10) || 0;
            var locTs = parseInt(localStorage.getItem(SYNC_TS_KEY) || "0", 10) || 0;
            var srvKeys = Object.keys(srv).filter(function(k) { return TRACKED_KEYS.indexOf(k) !== -1; });
            var locHasData = TRACKED_KEYS.some(function(k) { return localStorage.getItem(k) !== null; });

            if (srvKeys.length > 0 && (!locHasData || srvTs > locTs + 1500)) {
                isHydrating = true;
                srvKeys.forEach(function(k) {
                    var v = srv[k];
                    origSetItem.call(localStorage, k, typeof v === "string" ? v : JSON.stringify(v));
                });
                origSetItem.call(localStorage, SYNC_TS_KEY, String(srvTs));
                isHydrating = false;
                lastSyncStatus = "Restored from MAMP ✓";
                window.dispatchEvent(new CustomEvent("de-storage-synced"));
            } else if (locHasData && srvTs === 0) {
                pushToServer();
            } else {
                lastSyncStatus = "Synced to MAMP ✓";
            }
        }).catch(function() {
            lastSyncStatus = "Local storage active";
        });

    // === Global Activity & Streak Tracker ===
    function getDailyObj() {
        var obj = safeRead("de_daily_activity_v1", { streak: 0, lastActiveDay: "", days: {} });
        if (!obj || typeof obj !== "object") obj = { streak: 0, lastActiveDay: "", days: {} };
        if (!obj.days) obj.days = {};
        return obj;
    }

    window.deLogActivity = function(kind, delta) {
        var d = typeof delta === "number" ? delta : 1;
        var obj = getDailyObj();
        var tk = todayKey();
        if (!obj.days[tk]) obj.days[tk] = { sentences: 0, cards: 0, drills: 0, stories: 0 };
        obj.days[tk][kind] = (obj.days[tk][kind] || 0) + d;

        if (obj.lastActiveDay !== tk) {
            if (obj.lastActiveDay === yesterdayKey()) obj.streak = (obj.streak || 0) + 1;
            else obj.streak = 1;
            obj.lastActiveDay = tk;
        }
        safeWrite("de_daily_activity_v1", obj);
    };

    // === Global Mistakes Bank Helpers ===
    window.deAddMistake = function(item) {
        if (!item || !item.prompt || !item.correct) return;
        var list = safeRead("de_mistakes_v1", []);
        if (!Array.isArray(list)) list = [];
        var uid = item.uid || (item.source + "::" + item.prompt);
        var idx = -1;
        for (var i = 0; i < list.length; i++) {
            if (list[i].uid === uid) { idx = i; break; }
        }
        var rec = {
            uid: uid,
            source: item.source || "Practice",
            prompt: item.prompt,
            correct: item.correct,
            userAns: item.userAns || "",
            explain: item.explain || "",
            audio: item.audio || item.correct,
            count: (idx !== -1 ? (list[idx].count || 1) + 1 : 1),
            ts: Date.now()
        };
        if (idx !== -1) list.splice(idx, 1);
        list.unshift(rec);
        if (list.length > 200) list = list.slice(0, 200);
        safeWrite("de_mistakes_v1", list);
        window.dispatchEvent(new CustomEvent("de-mistakes-updated"));
    };

    window.deResolveMistake = function(uid) {
        var list = safeRead("de_mistakes_v1", []);
        if (!Array.isArray(list)) return;
        var next = list.filter(function(m) { return m.uid !== uid; });
        safeWrite("de_mistakes_v1", next);
        window.dispatchEvent(new CustomEvent("de-mistakes-updated"));
    };

    // === Daily Mission + 30m Timer + Backup Modal ===
    var timerSec = 30 * 60;
    var timerRunning = false;
    var timerIv = null;

    var mCss = [
        ".de-dm-backdrop{position:fixed;inset:0;background:rgba(20,4,8,0.68);display:none;align-items:center;justify-content:center;z-index:10001;padding:14px;backdrop-filter:blur(2px);}",
        ".de-dm-box{background:#faf4e6;border:2px solid #c99a3e;border-radius:10px;width:95%;max-width:600px;padding:18px 20px;box-shadow:0 16px 40px rgba(0,0,0,0.48);color:#2c1412;font-family:system-ui,-apple-system,sans-serif;box-sizing:border-box;}",
        ".de-dm-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;}",
        ".de-dm-title{font-family:Georgia,serif;font-size:19px;font-weight:700;color:#3c0811;}",
        ".de-dm-close{background:#fdf9f0;border:1px solid #c99a3e;color:#3c0811;border-radius:6px;width:30px;height:30px;font-size:18px;cursor:pointer;}",
        ".de-dm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:12px;}",
        ".de-dm-card{background:#fdf9f0;border:1px solid #d4aa52;border-radius:7px;padding:10px 12px;}",
        ".de-dm-big{font-family:Georgia,serif;font-size:22px;font-weight:700;color:#3c0811;}",
        ".de-dm-small{font-size:12px;color:#6b4e24;}",
        ".de-dm-bar{height:7px;background:#eadbc0;border:1px solid #c99a3e;border-radius:999px;overflow:hidden;margin-top:6px;}",
        ".de-dm-fill{height:100%;background:linear-gradient(90deg,#6e1020,#3c0811);transition:width 0.2s ease;}",
        ".de-dm-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;background:#f5ecd6;border:1px solid #d4aa52;border-radius:7px;padding:10px 12px;margin-top:10px;}",
        ".de-dm-btn{background:#3c0811;color:#f7e7c1;border:1px solid #26040a;border-radius:6px;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;text-decoration:none;}",
        ".de-dm-btn.light{background:#faf4e6;color:#3c0811;border:1.5px solid #c99a3e;}",
        "@media(max-width:560px){.de-dm-grid{grid-template-columns:1fr;}}"
    ].join("");
    var stEl = document.createElement("style");
    stEl.textContent = mCss;
    document.head.appendChild(stEl);

    function fmtTimer(s) {
        var m = Math.floor(s / 60), r = s % 60;
        return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
    }

    function ensureMissionModal() {
        var el = document.getElementById("deMissionModal");
        if (el) return el;
        el = document.createElement("div");
        el.id = "deMissionModal";
        el.className = "de-dm-backdrop";
        el.innerHTML =
            '<div class="de-dm-box" onclick="event.stopPropagation()">' +
                '<div class="de-dm-head">' +
                    '<span class="de-dm-title">Daily Mission &amp; MAMP Backup</span>' +
                    '<button type="button" class="de-dm-close" onclick="closeMissionModal()">&times;</button>' +
                '</div>' +
                '<div class="de-dm-grid">' +
                    '<div class="de-dm-card"><div class="de-dm-small">Study Streak</div><div class="de-dm-big" id="dmStreakVal">0 Days</div><div class="de-dm-small" id="dmTotalMastered">0 / 250 Sentences Mastered</div></div>' +
                    '<div class="de-dm-card"><div class="de-dm-small">30-Min Study Timer</div><div class="de-dm-big" id="dmTimerDisp">30:00</div>' +
                        '<div style="display:flex;gap:6px;margin-top:6px;">' +
                            '<button type="button" class="de-dm-btn" id="dmTimerToggle" onclick="deToggleStudyTimer()">Start</button>' +
                            '<button type="button" class="de-dm-btn light" onclick="deResetStudyTimer()">Reset</button>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="de-dm-grid">' +
                    '<div class="de-dm-card"><div class="de-dm-small"><strong>5 New Sentences</strong> (<span id="dmSentToday">0</span>/5)</div><div class="de-dm-bar"><div class="de-dm-fill" id="dmSentFill"></div></div></div>' +
                    '<div class="de-dm-card"><div class="de-dm-small"><strong>10 Flashcards (SRS)</strong> (<span id="dmCardToday">0</span>/10)</div><div class="de-dm-bar"><div class="de-dm-fill" id="dmCardFill"></div></div></div>' +
                    '<div class="de-dm-card"><div class="de-dm-small"><strong>5 Active Drills</strong> (<span id="dmDrillToday">0</span>/5)</div><div class="de-dm-bar"><div class="de-dm-fill" id="dmDrillFill"></div></div></div>' +
                    '<div class="de-dm-card"><div class="de-dm-small"><strong>Mistakes to Clear</strong> (<span id="dmMistakeCnt">0</span> pending)</div><div style="margin-top:6px;"><a class="de-dm-btn light" href="' + phpBase + 'practice.html#mistakes">Review Mistakes &rarr;</a></div></div>' +
                '</div>' +
                '<div class="de-dm-row">' +
                    '<div><strong style="font-size:12.5px;color:#3c0811;">MAMP Server Sync:</strong> <span id="deSyncStatusText" style="font-size:12px;color:#5c492c;"></span></div>' +
                    '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                        '<button type="button" class="de-dm-btn" onclick="deForceMampSync()">Sync Now</button>' +
                        '<button type="button" class="de-dm-btn light" onclick="deExportBackup()">Export JSON</button>' +
                        '<label class="de-dm-btn light" style="cursor:pointer;">Import JSON<input type="file" accept=".json" style="display:none;" onchange="deImportBackup(event)"></label>' +
                    '</div>' +
                '</div>' +
            '</div>';
        el.onclick = function() { window.closeMissionModal(); };
        document.body.appendChild(el);
        return el;
    }

    function refreshMissionUI() {
        var act = getDailyObj();
        var t = act.days[todayKey()] || { sentences: 0, cards: 0, drills: 0, stories: 0 };
        var mastered = safeRead("de_mastered_sentences_v1", []);
        var mistakes = safeRead("de_mistakes_v1", []);
        var customV = safeRead("de_custom_vocab_v1", []);

        var setT = function(id, v) { var e = document.getElementById(id); if (e) e.textContent = v; };
        var setW = function(id, p) { var e = document.getElementById(id); if (e) e.style.width = Math.min(100, Math.round(p)) + "%"; };

        setT("dmStreakVal", (act.streak || 0) + ((act.streak === 1) ? " Day" : " Days"));
        setT("dmTotalMastered", (Array.isArray(mastered) ? mastered.length : 0) + " / 250 Sentences · " + (Array.isArray(customV) ? customV.length : 0) + " Custom Words");
        setT("dmSentToday", t.sentences || 0); setW("dmSentFill", ((t.sentences || 0) / 5) * 100);
        setT("dmCardToday", t.cards || 0); setW("dmCardFill", ((t.cards || 0) / 10) * 100);
        setT("dmDrillToday", t.drills || 0); setW("dmDrillFill", ((t.drills || 0) / 5) * 100);
        setT("dmMistakeCnt", Array.isArray(mistakes) ? mistakes.length : 0);
        setT("deSyncStatusText", lastSyncStatus);
        setT("dmTimerDisp", fmtTimer(timerSec));
    }

    window.openMissionModal = function() {
        var m = ensureMissionModal();
        refreshMissionUI();
        m.style.display = "flex";
    };
    window.closeMissionModal = function() {
        var m = document.getElementById("deMissionModal");
        if (m) m.style.display = "none";
    };
    window.deToggleStudyTimer = function() {
        var btn = document.getElementById("dmTimerToggle");
        if (timerRunning) {
            timerRunning = false;
            clearInterval(timerIv);
            if (btn) btn.textContent = "Resume";
        } else {
            timerRunning = true;
            if (btn) btn.textContent = "Pause";
            timerIv = setInterval(function() {
                if (timerSec > 0) {
                    timerSec--;
                    var d = document.getElementById("dmTimerDisp");
                    if (d) d.textContent = fmtTimer(timerSec);
                } else {
                    clearInterval(timerIv);
                    timerRunning = false;
                    if (btn) btn.textContent = "Done ✓";
                }
            }, 1000);
        }
    };
    window.deResetStudyTimer = function() {
        timerRunning = false;
        clearInterval(timerIv);
        timerSec = 30 * 60;
        var d = document.getElementById("dmTimerDisp");
        var btn = document.getElementById("dmTimerToggle");
        if (d) d.textContent = "30:00";
        if (btn) btn.textContent = "Start";
    };
    window.deForceMampSync = function() { pushToServer(); };
    window.deExportBackup = function() {
        var blob = new Blob([JSON.stringify(collectTrackedPayload(), null, 2)], { type: "application/json" });
        var a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "deutschakademie_backup_" + todayKey() + ".json";
        a.click();
    };
    window.deImportBackup = function(ev) {
        var file = ev.target && ev.target.files && ev.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function() {
            try {
                var parsed = JSON.parse(reader.result);
                isHydrating = true;
                TRACKED_KEYS.forEach(function(k) {
                    if (parsed[k] !== undefined) {
                        origSetItem.call(localStorage, k, typeof parsed[k] === "string" ? parsed[k] : JSON.stringify(parsed[k]));
                    }
                });
                isHydrating = false;
                pushToServer();
                refreshMissionUI();
                alert("Backup imported & synced to MAMP successfully!");
                window.location.reload();
            } catch (e) {
                alert("Invalid JSON backup file.");
            }
        };
        reader.readAsText(file);
    };

    document.addEventListener("keydown", function(e) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "m") {
            e.preventDefault();
            window.openMissionModal();
        } else if (e.key === "Escape") {
            window.closeMissionModal();
        }
    });
})();
