(function() {
    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function readLS(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }

    var commAudio = new Audio();
    var commCache = {};
    var commRunning = false;
    var commSeq = 0;
    var commTimer = null;
    var commItems = [];
    var commIdx = 0;

    function fetchDeAudio(txt, rate) {
        var clean = String(txt || "").trim();
        var key = rate.toFixed(1) + "|" + clean;
        if (commCache[key]) return Promise.resolve(commCache[key]);
        return fetch("speak.php?rate=" + encodeURIComponent(rate.toFixed(1)) + "&text=" + encodeURIComponent(clean))
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (d && d.ok && d.audio_url) { commCache[key] = d.audio_url; return d.audio_url; }
                return null;
            }).catch(function() { return null; });
    }

    function playDePromise(txt, rate, seq) {
        return new Promise(function(resolve) {
            fetchDeAudio(txt, rate).then(function(url) {
                if (!commRunning || seq !== commSeq || !url) { resolve(); return; }
                var pRate = (rate <= 0.2) ? 0.82 : 1.0;
                commAudio.onended = function() { resolve(); };
                commAudio.onerror = function() { resolve(); };
                commAudio.src = url;
                commAudio.load();
                commAudio.playbackRate = pRate;
                var pr = commAudio.play();
                if (pr && pr.then) pr.then(function() { commAudio.playbackRate = pRate; }).catch(function() { resolve(); });
            });
        });
    }

    function speakEnglishPromise(txt, seq) {
        return new Promise(function(resolve) {
            if (!commRunning || seq !== commSeq || !txt || !window.speechSynthesis) {
                commTimer = setTimeout(resolve, 900);
                return;
            }
            try {
                window.speechSynthesis.cancel();
                var u = new SpeechSynthesisUtterance(txt);
                u.lang = "en-US";
                u.rate = 0.96;
                var done = false;
                var fin = function() { if (!done) { done = true; resolve(); } };
                u.onend = fin;
                u.onerror = fin;
                setTimeout(fin, 4500);
                window.speechSynthesis.speak(u);
            } catch (e) { resolve(); }
        });
    }

    function waitWithCountdown(secs, seq) {
        return new Promise(function(resolve) {
            var left = secs;
            var phaseEl = document.getElementById("commPhaseBadge");
            function tick() {
                if (!commRunning || seq !== commSeq) { resolve(); return; }
                if (left <= 0) { resolve(); return; }
                if (phaseEl) phaseEl.textContent = "Your Turn! Say it in German... (" + left + "s)";
                left--;
                commTimer = setTimeout(tick, 1000);
            }
            tick();
        });
    }

    window.deStopCommute = function() {
        commRunning = false;
        commSeq++;
        clearTimeout(commTimer);
        try { commAudio.pause(); } catch (e) {}
        try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
        var btn = document.getElementById("commStartBtn");
        if (btn) btn.innerHTML = "&#9654; Start Hands-Free Session";
        var ph = document.getElementById("commPhaseBadge");
        if (ph) ph.textContent = "Paused";
    };

    // Hook existing stopPracAudio so switching tabs cleanly stops Commute Mode
    if (typeof window.stopPracAudio === "function") {
        var origStop = window.stopPracAudio;
        window.stopPracAudio = function() {
            window.deStopCommute();
            origStop();
        };
    }

    // =========================================================================
    // TAB 7: COMMUTE / PIMSLEUR HANDS-FREE MODE
    // =========================================================================
    var commPanel = document.getElementById("panelCommute");
    if (commPanel) {
        commPanel.innerHTML =
            '<div class="de-toolbar-row">' +
                '<div class="de-ctrl-group">' +
                    '<select id="commSourceSel" class="de-select" onchange="deStopCommute()">' +
                        '<option value="sentences">250 Core A1 Sentences</option>' +
                        '<option value="saved">My Saved Sentences</option>' +
                        '<option value="mistakes">My Mistakes Bank</option>' +
                        '<option value="vocab">A1 Vocabulary (118)</option>' +
                    '</select>' +
                    '<select id="commPauseSel" class="de-select">' +
                        '<option value="3">Think Pause: 3s</option>' +
                        '<option value="4" selected>Think Pause: 4s</option>' +
                        '<option value="5">Think Pause: 5s</option>' +
                        '<option value="7">Think Pause: 7s</option>' +
                    '</select>' +
                    '<select id="commStyleSel" class="de-select">' +
                        '<option value="pimsleur">EN → Pause → DE (0.7x) → DE (1.0x)</option>' +
                        '<option value="shadow">DE (0.7x) → Pause → DE (1.0x)</option>' +
                    '</select>' +
                '</div>' +
                '<span class="de-stat-pill" id="commProgressPill">Ready</span>' +
            '</div>' +
            '<div class="de-stage-card" style="text-align:center;">' +
                '<div class="de-quiz-tag" id="commPhaseBadge">Hands-Free Audio Coach</div>' +
                '<div id="commEnDisp" style="font-family:Georgia,serif;font-size:21px;color:#5c492c;margin:12px 0 8px;">Press Start to run automated Pimsleur audio drills while walking or driving.</div>' +
                '<div id="commDeDisp" style="font-family:Georgia,serif;font-size:27px;font-weight:700;color:#3c0811;min-height:42px;margin:8px 0 18px;">—</div>' +
                '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">' +
                    '<button type="button" class="de-btn-dark" id="commStartBtn" style="padding:10px 22px;font-size:14.5px;" onclick="deToggleCommute()">&#9654; Start Hands-Free Session</button>' +
                    '<button type="button" class="de-btn-light" onclick="deSkipCommute()">Skip Next &rarr;</button>' +
                    '<button type="button" class="de-btn-light" id="commBlurBtn" onclick="deToggleCommBlind()">Blind Mode: OFF</button>' +
                '</div>' +
            '</div>';

        var commBlind = false;
        window.deToggleCommBlind = function() {
            commBlind = !commBlind;
            document.getElementById("commBlurBtn").textContent = "Blind Mode: " + (commBlind ? "ON" : "OFF");
            document.getElementById("commDeDisp").style.filter = commBlind ? "blur(9px)" : "none";
        };

        function buildCommPool() {
            var src = document.getElementById("commSourceSel").value;
            var arr = [];
            if (src === "saved") {
                var ids = readLS("de_saved_sentences_v1", []);
                (window.SENTENCES_DATA || []).forEach(function(s) {
                    if (ids.indexOf(s.id) !== -1) arr.push({ de: s.de, en: s.en });
                });
            } else if (src === "mistakes") {
                readLS("de_mistakes_v1", []).forEach(function(m) {
                    arr.push({ de: m.audio || m.correct, en: m.prompt });
                });
            } else if (src === "vocab") {
                (window.VOCAB_DATA || []).forEach(function(v) {
                    var de = (v.art === "adj") ? v.word.replace(" / ", ", ") : (v.art + " " + v.word);
                    arr.push({ de: de, en: v.en });
                });
            } else {
                (window.SENTENCES_DATA || []).forEach(function(s) { arr.push({ de: s.de, en: s.en }); });
            }
            if (!arr.length) arr = (window.SENTENCES_DATA || []).map(function(s) { return { de: s.de, en: s.en }; });
            return arr.sort(function() { return Math.random() - 0.5; });
        }

        async function runCommLoop(seq) {
            while (commRunning && seq === commSeq) {
                if (commIdx >= commItems.length) {
                    commItems = buildCommPool();
                    commIdx = 0;
                }
                var item = commItems[commIdx];
                var pauseSec = parseInt(document.getElementById("commPauseSel").value, 10) || 4;
                var style = document.getElementById("commStyleSel").value;

                document.getElementById("commProgressPill").textContent = "Item " + (commIdx + 1) + " / " + commItems.length;
                document.getElementById("commEnDisp").textContent = item.en;
                document.getElementById("commDeDisp").textContent = (style === "pimsleur") ? "..." : item.de;

                // Pre-warm German audio in background
                fetchDeAudio(item.de, 0.7);
                fetchDeAudio(item.de, 1.0);

                if (style === "pimsleur") {
                    document.getElementById("commPhaseBadge").textContent = "1. Listen to Prompt (English)";
                    await speakEnglishPromise(item.en, seq);
                    if (!commRunning || seq !== commSeq) break;
                    await waitWithCountdown(pauseSec, seq);
                    if (!commRunning || seq !== commSeq) break;
                    document.getElementById("commDeDisp").textContent = item.de;
                    document.getElementById("commPhaseBadge").textContent = "2. Native German (Slow 0.7x)";
                    await playDePromise(item.de, 0.7, seq);
                    if (!commRunning || seq !== commSeq) break;
                    await new Promise(function(r) { commTimer = setTimeout(r, 700); });
                    if (!commRunning || seq !== commSeq) break;
                    document.getElementById("commPhaseBadge").textContent = "3. Native German (Natural 1.0x)";
                    await playDePromise(item.de, 1.0, seq);
                } else {
                    document.getElementById("commPhaseBadge").textContent = "1. Shadow Slow (0.7x)";
                    await playDePromise(item.de, 0.7, seq);
                    if (!commRunning || seq !== commSeq) break;
                    await waitWithCountdown(pauseSec, seq);
                    if (!commRunning || seq !== commSeq) break;
                    document.getElementById("commPhaseBadge").textContent = "2. Shadow Natural (1.0x)";
                    await playDePromise(item.de, 1.0, seq);
                }
                if (!commRunning || seq !== commSeq) break;
                if (window.deLogActivity) window.deLogActivity("drills", 1);
                commIdx++;
                await new Promise(function(r) { commTimer = setTimeout(r, 900); });
            }
        }

        window.deToggleCommute = function() {
            if (commRunning) { window.deStopCommute(); return; }
            if (typeof ensurePracAudio === "function") ensurePracAudio();
            commItems = buildCommPool();
            commIdx = 0;
            commRunning = true;
            commSeq++;
            document.getElementById("commStartBtn").innerHTML = "&#9632; Stop Hands-Free";
            runCommLoop(commSeq);
        };
        window.deSkipCommute = function() {
            if (!commRunning) return;
            commIdx++;
            commSeq++;
            clearTimeout(commTimer);
            try { commAudio.pause(); } catch (e) {}
            runCommLoop(commSeq);
        };
    }

    // =========================================================================
    // TAB 8: ZAHLEN-DIKTAT (PRICES, CLOCKS, PHONES, YEARS, PLATFORMS)
    // =========================================================================
    var ONES = ["null","eins","zwei","drei","vier","fünf","sechs","sieben","acht","neun"];
    var TEENS = ["zehn","elf","zwölf","dreizehn","vierzehn","fünfzehn","sechzehn","siebzehn","achtzehn","neunzehn"];
    var TENS = ["","","zwanzig","dreißig","vierzig","fünfzig","sechzig","siebzig","achtzig","neunzig"];

    function n100(n) {
        if (n < 10) return ONES[n];
        if (n < 20) return TEENS[n - 10];
        var u = n % 10, t = Math.floor(n / 10);
        if (u === 0) return TENS[t];
        return (u === 1 ? "ein" : ONES[u]) + "und" + TENS[t];
    }
    function yearToDe(y) {
        if (y >= 2000) return "zweitausend" + (y === 2000 ? "" : n100(y - 2000));
        var hi = Math.floor(y / 100), lo = y % 100;
        return n100(hi) + "hundert" + (lo > 0 ? n100(lo) : "");
    }
    function pad2(n) { return n < 10 ? "0" + n : "" + n; }

    function genZahlenItem(cat) {
        var kinds = (cat === "MIXED") ? ["price", "time", "year", "phone", "platform"] : [cat];
        var k = kinds[Math.floor(Math.random() * kinds.length)];
        if (k === "price") {
            var eur = Math.floor(Math.random() * 88) + 2;
            var cents = [0, 10, 20, 25, 30, 50, 75, 90, 95, 99][Math.floor(Math.random() * 10)];
            var spoken = "Das kostet " + n100(eur) + " Euro" + (cents > 0 ? (" " + n100(cents)) : "") + ".";
            var ans = eur + "." + pad2(cents);
            return { type: "Price (€)", spoken: spoken, displayAns: eur + "," + pad2(cents) + " €", norm: function(v) { return v.replace(/€/g,"").replace(/,/g,".").replace(/\s+/g,""); }, target: ans, placeholder: "e.g. 14.90" };
        }
        if (k === "time") {
            var h = Math.floor(Math.random() * 22) + 1;
            var m = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55][Math.floor(Math.random() * 12)];
            var hW = (h === 1) ? "ein" : n100(h);
            var spoken = "Der Termin ist um " + hW + " Uhr" + (m > 0 ? (" " + n100(m)) : "") + ".";
            var ans = pad2(h) + ":" + pad2(m);
            return { type: "Clock Time (24h)", spoken: spoken, displayAns: ans + " Uhr", norm: function(v) { var d = v.replace(/\D/g,""); if (d.length === 3) d = "0" + d; if (d.length === 2) d = d + "00"; return d; }, target: pad2(h) + pad2(m), placeholder: "e.g. 16:45 or 08:15" };
        }
        if (k === "year") {
            var yr = 1965 + Math.floor(Math.random() * 61);
            var spoken = "Das Jahr ist " + yearToDe(yr) + ".";
            return { type: "Year", spoken: spoken, displayAns: String(yr), norm: function(v) { return v.replace(/\D/g,""); }, target: String(yr), placeholder: "e.g. 1996" };
        }
        if (k === "phone") {
            var digits = ["0","1"];
            for (var i = 0; i < 6; i++) digits.push(String(Math.floor(Math.random() * 10)));
            var spoken = "Meine Telefonnummer ist " + digits.map(function(d) { return ONES[parseInt(d,10)]; }).join(" ") + ".";
            var joined = digits.join("");
            return { type: "Phone Number (8 digits)", spoken: spoken, displayAns: joined.slice(0,4) + " " + joined.slice(4), norm: function(v) { return v.replace(/\D/g,""); }, target: joined, placeholder: "Type 8 digits..." };
        }
        var gl = Math.floor(Math.random() * 24) + 1;
        var spoken = "Der Zug nach Berlin fährt heute von Gleis " + n100(gl) + " ab.";
        return { type: "Train Platform (Gleis)", spoken: spoken, displayAns: "Gleis " + gl, norm: function(v) { return v.replace(/\D/g,""); }, target: String(gl), placeholder: "Platform number (e.g. 17)" };
    }

    var zahlenPanel = document.getElementById("panelZahlen");
    if (zahlenPanel) {
        var zCur = null, zScore = 0, zDone = 0, zStreak = 0, zChecked = false;
        zahlenPanel.innerHTML =
            '<div class="de-toolbar-row">' +
                '<div class="de-ctrl-group">' +
                    '<select id="zCatSel" class="de-select" onchange="deNextZahlen()">' +
                        '<option value="MIXED">Mixed (All Numbers)</option>' +
                        '<option value="price">Prices (€)</option>' +
                        '<option value="time">Clock Times (24h)</option>' +
                        '<option value="year">Years (1965–2026)</option>' +
                        '<option value="phone">Phone Numbers</option>' +
                        '<option value="platform">Train Platforms (Gleis)</option>' +
                    '</select>' +
                    '<select id="zSpeedSel" class="de-select">' +
                        '<option value="auto" selected>Auto-Ramp Speed (0.7x → 1.0x)</option>' +
                        '<option value="0.7">Fixed 0.7x</option>' +
                        '<option value="1.0">Exam Speed 1.0x</option>' +
                    '</select>' +
                '</div>' +
                '<div class="de-ctrl-group">' +
                    '<span class="de-stat-pill" id="zScorePill">Score: 0 / 0</span>' +
                    '<span class="de-stat-pill" id="zStreakPill">Streak: 0</span>' +
                '</div>' +
            '</div>' +
            '<div class="de-stage-card" style="text-align:center;">' +
                '<div class="de-quiz-tag" id="zTypeTag">Price (€)</div>' +
                '<div style="display:flex;justify-content:center;gap:10px;margin:12px 0 14px;flex-wrap:wrap;">' +
                    '<button type="button" class="de-btn-dark" style="padding:10px 20px;font-size:14.5px;" onclick="dePlayZahlen()">&#9654; Listen Number</button>' +
                    '<button type="button" class="de-btn-light" onclick="dePlayZahlen(0.4)">&#128034; Slow (0.4x)</button>' +
                '</div>' +
                '<input type="text" id="zInput" class="de-diktat-input" style="max-width:320px;text-align:center;font-size:22px;letter-spacing:1px;" placeholder="Type digits..." autocomplete="off">' +
                '<div style="display:flex;justify-content:center;gap:10px;margin-top:14px;flex-wrap:wrap;">' +
                    '<button type="button" class="de-btn-dark" onclick="deCheckZahlen()">&#10003; Check Digits</button>' +
                    '<button type="button" class="de-btn-light" onclick="deNextZahlen()">Next Number &rarr;</button>' +
                '</div>' +
                '<div id="zFeedback" class="de-feedback-box" style="text-align:left;"></div>' +
            '</div>';

        function zCurrentRate() {
            var v = document.getElementById("zSpeedSel").value;
            if (v !== "auto") return parseFloat(v);
            return zStreak >= 4 ? 1.0 : 0.7;
        }
        window.deNextZahlen = function() {
            zCur = genZahlenItem(document.getElementById("zCatSel").value);
            zChecked = false;
            document.getElementById("zTypeTag").textContent = zCur.type + " · Speed " + zCurrentRate().toFixed(1) + "x";
            var inp = document.getElementById("zInput");
            inp.value = "";
            inp.placeholder = zCur.placeholder;
            var fb = document.getElementById("zFeedback");
            fb.classList.remove("shown");
            fb.innerHTML = "";
        };
        window.dePlayZahlen = function(forceRate) {
            if (!zCur) window.deNextZahlen();
            var r = (typeof forceRate === "number") ? forceRate : zCurrentRate();
            if (typeof pracSpeak === "function") pracSpeak(zCur.spoken, r);
        };
        window.deCheckZahlen = function() {
            if (!zCur) return;
            var raw = (document.getElementById("zInput").value || "").trim();
            var normUser = zCur.norm(raw);
            var ok = (normUser === zCur.target) || (zCur.type === "Price (€)" && parseFloat(normUser) === parseFloat(zCur.target));
            if (!zChecked) {
                zChecked = true;
                zDone++;
                if (ok) { zScore++; zStreak++; if (window.deLogActivity) window.deLogActivity("drills", 1); }
                else {
                    zStreak = 0;
                    if (window.deAddMistake) window.deAddMistake({ uid: "zahlen::" + zCur.displayAns, source: "Zahlen-Diktat", prompt: zCur.type + " listening", correct: zCur.displayAns + " (" + zCur.spoken + ")", userAns: raw || "(empty)", explain: "German reads ones before tens.", audio: zCur.spoken });
                }
                document.getElementById("zScorePill").textContent = "Score: " + zScore + " / " + zDone;
                document.getElementById("zStreakPill").textContent = "Streak: " + zStreak;
            }
            var fb = document.getElementById("zFeedback");
            fb.innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Richtig! ' + esc(zCur.displayAns) + '</strong>' : '<strong style="color:#a31628;">&#10007; Answer: ' + esc(zCur.displayAns) + '</strong>') +
                '<div style="font-family:Georgia,serif;margin-top:5px;color:#3c0811;"><strong>Transcript:</strong> ' + esc(zCur.spoken) + '</div>';
            fb.classList.add("shown");
        };
        document.getElementById("zInput").addEventListener("keydown", function(e) {
            if (e.key === "Enter") { e.preventDefault(); if (!zChecked) window.deCheckZahlen(); else window.deNextZahlen(); }
        });
        window.deNextZahlen();
    }

    // =========================================================================
    // TAB 9: 60-SECOND ARTICLE BLITZ (1=der, 2=die, 3=das + MAMP HIGH SCORE)
    // =========================================================================
    var BLITZ_HS_KEY = "de_blitz_highscore_v1";
    var blitzPanel = document.getElementById("panelBlitz");
    if (blitzPanel) {
        var nouns = (window.VOCAB_DATA || []).filter(function(v) { return v.art === "der" || v.art === "die" || v.art === "das"; });
        var bRunning = false, bTime = 60, bIv = null, bScore = 0, bTotal = 0, bStreak = 0, bCur = null;

        function getHighScore() { return parseInt(readLS(BLITZ_HS_KEY, 0), 10) || 0; }
        function saveHighScore(val) { try { localStorage.setItem(BLITZ_HS_KEY, JSON.stringify(val)); } catch (e) {} }

        blitzPanel.innerHTML =
            '<div class="de-toolbar-row">' +
                '<div class="de-ctrl-group">' +
                    '<strong style="font-family:Georgia,serif;color:#3c0811;">60-Second Article Blitz</strong>' +
                    '<span style="font-size:12.5px;color:#6b4e24;">Keyboard shortcuts: <strong>1 = der</strong> · <strong>2 = die</strong> · <strong>3 = das</strong></span>' +
                '</div>' +
                '<div class="de-ctrl-group">' +
                    '<span class="de-stat-pill" id="bzTimePill">Time: 60s</span>' +
                    '<span class="de-stat-pill" id="bzScorePill">Score: 0</span>' +
                    '<span class="de-stat-pill" id="bzBestPill">Best: ' + getHighScore() + '</span>' +
                '</div>' +
            '</div>' +
            '<div class="de-stage-card" style="text-align:center;">' +
                '<div id="bzStartScreen">' +
                    '<div style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:#3c0811;margin-bottom:8px;">Build Instant der / die / das Reflexes</div>' +
                    '<p style="font-size:14px;color:#5c492c;margin:0 0 16px;">Answer as many A1 nouns as possible in 60 seconds. Use keys <strong>1, 2, 3</strong> for maximum speed!</p>' +
                    '<button type="button" class="de-btn-dark" style="padding:11px 24px;font-size:15px;" onclick="deStartBlitz()">&#9889; Start 60-Second Blitz</button>' +
                '</div>' +
                '<div id="bzPlayScreen" style="display:none;">' +
                    '<div class="de-quiz-tag" id="bzCatTag">Category</div>' +
                    '<div id="bzWord" style="font-family:Georgia,serif;font-size:34px;font-weight:700;color:#3c0811;margin:10px 0 4px;">—</div>' +
                    '<div id="bzEn" style="font-size:14.5px;color:#6b4e24;margin-bottom:18px;">—</div>' +
                    '<div class="de-quiz-options cols-3">' +
                        '<button type="button" class="de-quiz-opt" style="border-bottom:4px solid #1f4b6e;" onclick="deAnswerBlitz(\'der\')">[1] der</button>' +
                        '<button type="button" class="de-quiz-opt" style="border-bottom:4px solid #8c2335;" onclick="deAnswerBlitz(\'die\')">[2] die</button>' +
                        '<button type="button" class="de-quiz-opt" style="border-bottom:4px solid #2e5b34;" onclick="deAnswerBlitz(\'das\')">[3] das</button>' +
                    '</div>' +
                    '<div id="bzFlash" style="min-height:26px;font-weight:700;font-size:14px;"></div>' +
                '</div>' +
            '</div>';

        function nextBlitzNoun() {
            bCur = nouns[Math.floor(Math.random() * nouns.length)];
            if (!bCur) return;
            document.getElementById("bzCatTag").textContent = bCur.cat + " · Streak: " + bStreak;
            document.getElementById("bzWord").textContent = "___ " + bCur.word;
            document.getElementById("bzEn").textContent = bCur.en + " (Plural: " + bCur.pl + ")";
        }

        window.deStartBlitz = function() {
            if (!nouns.length) return;
            clearInterval(bIv);
            bRunning = true; bTime = 60; bScore = 0; bTotal = 0; bStreak = 0;
            document.getElementById("bzStartScreen").style.display = "none";
            document.getElementById("bzPlayScreen").style.display = "block";
            document.getElementById("bzFlash").textContent = "";
            document.getElementById("bzTimePill").textContent = "Time: 60s";
            document.getElementById("bzScorePill").textContent = "Score: 0";
            nextBlitzNoun();
            bIv = setInterval(function() {
                bTime--;
                document.getElementById("bzTimePill").textContent = "Time: " + bTime + "s";
                if (bTime <= 0) {
                    clearInterval(bIv);
                    bRunning = false;
                    var best = getHighScore();
                    var isNew = bScore > best;
                    if (isNew) { saveHighScore(bScore); best = bScore; }
                    document.getElementById("bzBestPill").textContent = "Best: " + best;
                    var acc = bTotal ? Math.round((bScore / bTotal) * 100) : 0;
                    document.getElementById("bzPlayScreen").style.display = "none";
                    document.getElementById("bzStartScreen").style.display = "block";
                    document.getElementById("bzStartScreen").innerHTML =
                        '<div style="font-family:Georgia,serif;font-size:26px;font-weight:700;color:#3c0811;margin-bottom:6px;">Time\'s Up! Score: ' + bScore + (isNew ? ' 🏆 NEW RECORD!' : '') + '</div>' +
                        '<p style="font-size:14.5px;color:#5c492c;margin:0 0 16px;">Accuracy: ' + acc + '% (' + bScore + ' / ' + bTotal + ') · Personal Best: ' + best + '</p>' +
                        '<button type="button" class="de-btn-dark" style="padding:11px 24px;font-size:15px;" onclick="deStartBlitz()">&#9889; Play Again</button>';
                    if (window.deLogActivity) window.deLogActivity("drills", 2);
                }
            }, 1000);
        };

        window.deAnswerBlitz = function(art) {
            if (!bRunning || !bCur) return;
            bTotal++;
            var fl = document.getElementById("bzFlash");
            if (art === bCur.art) {
                bScore++; bStreak++;
                fl.style.color = "#1f5c2a";
                fl.textContent = "✓ " + bCur.art + " " + bCur.word + "!";
            } else {
                bStreak = 0;
                fl.style.color = "#a31628";
                fl.textContent = "✗ It is " + bCur.art + " " + bCur.word + "!";
                if (window.deAddMistake) {
                    window.deAddMistake({ uid: "blitz::" + bCur.word, source: "60s Blitz", prompt: "___ " + bCur.word + " (" + bCur.en + ")", correct: bCur.art + " " + bCur.word, userAns: art, explain: "Plural: " + bCur.pl, audio: bCur.art + " " + bCur.word });
                }
            }
            document.getElementById("bzScorePill").textContent = "Score: " + bScore;
            nextBlitzNoun();
        };

        document.addEventListener("keydown", function(e) {
            if (!bRunning) return;
            var tag = (e.target && e.target.tagName || "").toLowerCase();
            if (tag === "input" || tag === "textarea" || tag === "select") return;
            if (e.key === "1") window.deAnswerBlitz("der");
            else if (e.key === "2") window.deAnswerBlitz("die");
            else if (e.key === "3") window.deAnswerBlitz("das");
        });
    }
})();
