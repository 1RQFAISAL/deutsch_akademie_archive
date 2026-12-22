(function() {
    var SCENARIOS = window.GEN3_SCENARIOS || [];
    var panel = document.getElementById("panelScenarios");
    if (!panel || !SCENARIOS.length) return;

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    var scAudio = new Audio(), scSeq = 0, scCache = {};
    function scSpeak(txt, voice, onDone) {
        var clean = String(txt || "").trim();
        if (!clean) { if (onDone) onDone(); return; }
        var v = voice || "katja";
        var r = (typeof window.examRate === "number") ? window.examRate : 0.7;
        var key = v + "|" + r.toFixed(1) + "|" + clean;
        scSeq++;
        var seq = scSeq;
        function playU(u) {
            if (seq !== scSeq || !u) { if (onDone) onDone(); return; }
            scAudio.onended = function() { if (seq === scSeq && onDone) onDone(); };
            scAudio.onerror = function() { if (seq === scSeq && onDone) onDone(); };
            scAudio.src = u;
            scAudio.load();
            scAudio.play().catch(function() { if (onDone) onDone(); });
        }
        if (scCache[key]) { playU(scCache[key]); return; }
        fetch("speak.php?rate=" + encodeURIComponent(r.toFixed(1)) + "&text=" + encodeURIComponent(clean) + (v !== "katja" ? ("&voice=" + encodeURIComponent(v)) : ""))
            .then(function(res) { return res.json(); })
            .then(function(d) { if (d && d.ok && d.audio_url) { scCache[key] = d.audio_url; playU(d.audio_url); } else if (onDone) onDone(); })
            .catch(function() { if (onDone) onDone(); });
    }

    var curIdx = 0, stepIdx = 0, pts = 0, maxPts = 0, locked = false;

    panel.innerHTML =
        '<div class="de-toolbar-row">' +
            '<div class="de-ctrl-group">' +
                '<select id="scSelect" class="de-select">' + SCENARIOS.map(function(s, i) { return '<option value="' + i + '">' + esc(s.title) + '</option>'; }).join("") + '</select>' +
                '<button type="button" class="de-btn-dark" id="scRestartBtn">&#8635; Restart Scenario</button>' +
            '</div>' +
            '<span class="de-pill" id="scScorePill">Score: 0 / 0</span>' +
        '</div>' +
        '<div class="de-card" style="max-width:860px;margin:0 auto;">' +
            '<div id="scSetting" style="font-size:13.5px;color:#6b4e24;font-style:italic;margin-bottom:12px;"></div>' +
            '<div id="scLog" class="de-dlg-stage" style="margin-bottom:14px;"></div>' +
            '<div id="scChoices" style="display:flex;flex-direction:column;gap:8px;"></div>' +
            '<div id="scTipBox" class="de-q-exp" style="margin-top:12px;font-size:13.5px;"></div>' +
            '<div style="display:flex;justify-content:center;margin-top:12px;"><button type="button" class="de-btn-dark" id="scNextBtn" style="display:none;">Continue Conversation &rarr;</button></div>' +
        '</div>';

    function appendBub(who, label, de, en, voice) {
        var log = document.getElementById("scLog");
        var b = document.createElement("div");
        b.className = "de-bubble " + (who === "partner" ? "who-A" : "who-B");
        b.innerHTML =
            '<div class="de-bubble-head"><span>' + esc(label) + '</span><button type="button" class="de-spk-mini" style="height:24px;">&#9654;</button></div>' +
            '<p class="de-bubble-de">' + esc(de) + '</p>' +
            (en ? '<p class="de-bubble-en">' + esc(en) + '</p>' : '');
        b.querySelector("button").onclick = function() { scSpeak(de, voice); };
        log.appendChild(b);
    }

    function startScenario(idx) {
        curIdx = idx || 0;
        var sc = SCENARIOS[curIdx];
        stepIdx = 0; pts = 0; maxPts = sc.steps.length * 2; locked = false;
        document.getElementById("scSetting").textContent = "Scenario: " + sc.setting;
        document.getElementById("scLog").innerHTML = "";
        document.getElementById("scScorePill").textContent = "Score: 0 / " + maxPts;
        renderStep();
    }

    function renderStep() {
        var sc = SCENARIOS[curIdx];
        var chBox = document.getElementById("scChoices");
        var tipBox = document.getElementById("scTipBox");
        var nextBtn = document.getElementById("scNextBtn");
        tipBox.classList.remove("shown");
        nextBtn.style.display = "none";
        chBox.innerHTML = "";
        locked = false;

        if (stepIdx >= sc.steps.length) {
            var pct = Math.round((pts / Math.max(1, maxPts)) * 100);
            chBox.innerHTML = '<div style="text-align:center;padding:12px;"><strong style="font-family:Georgia,serif;font-size:21px;color:#3c0811;">Scenario Complete! ' + pts + ' / ' + maxPts + ' (' + pct + '%)</strong><div style="margin-top:10px;"><button type="button" class="de-btn-dark" onclick="document.getElementById(\'scRestartBtn\').click()">Replay Scenario</button></div></div>';
            if (window.deLogActivity) window.deLogActivity("drills", 2);
            return;
        }

        var st = sc.steps[stepIdx];
        appendBub("partner", sc.partner, st.partner_de, st.partner_en, sc.voice);
        scSpeak(st.partner_de, sc.voice);

        var shuffled = st.choices.slice().sort(function() { return Math.random() - 0.5; });
        shuffled.forEach(function(ch) {
            var btn = document.createElement("button");
            btn.type = "button";
            btn.className = "de-opt-btn";
            btn.style.cssText = "text-align:left;padding:10px 13px;line-height:1.45;";
            btn.innerHTML = '<div style="font-family:Georgia,serif;font-size:15.5px;">' + esc(ch.de) + '</div><div style="font-size:12px;font-weight:400;opacity:0.82;">' + esc(ch.en) + '</div>';
            btn.onclick = function() {
                if (locked) return;
                locked = true;
                pts += ch.pts;
                document.getElementById("scScorePill").textContent = "Score: " + pts + " / " + maxPts;
                chBox.querySelectorAll("button").forEach(function(x) { x.disabled = true; });
                btn.classList.add(ch.pts === 2 ? "ok" : (ch.pts === 1 ? "picked" : "bad"));
                var userVoice = (sc.voice === "katja") ? "conrad" : "katja";
                appendBub("user", "You (" + ch.tag + " · +" + ch.pts + " pts)", ch.de, ch.en, userVoice);
                appendBub("partner", sc.partner + " replies", ch.reply_de, "", sc.voice);
                scSpeak(ch.reply_de, sc.voice);

                tipBox.innerHTML = '<strong>Coach Tip (' + esc(ch.tag) + '):</strong> ' + esc(ch.tip);
                tipBox.classList.add("shown");
                if (ch.pts === 0 && window.deAddMistake) {
                    var best = st.choices.find(function(x) { return x.pts === 2; }) || st.choices[0];
                    window.deAddMistake({ uid: "sc::" + sc.id + "_" + stepIdx, source: "Scenarios", prompt: st.partner_de, correct: best.de, userAns: ch.de, explain: ch.tip, audio: best.de });
                }
                nextBtn.textContent = (stepIdx + 1 >= sc.steps.length) ? "View Final Score →" : "Next Turn →";
                nextBtn.style.display = "inline-flex";
            };
            chBox.appendChild(btn);
        });
    }

    document.getElementById("scSelect").addEventListener("change", function() { startScenario(parseInt(this.value, 10)); });
    document.getElementById("scRestartBtn").addEventListener("click", function() { startScenario(curIdx); });
    document.getElementById("scNextBtn").addEventListener("click", function() { stepIdx++; renderStep(); });
    startScenario(0);
})();
