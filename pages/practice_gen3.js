(function() {
    var D = window.GEN3_DATA || {};
    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    var mpPanel = document.getElementById("panelMinimal");
    if (mpPanel) {
        var pairs = D.minimal_pairs || [], confs = D.confusables || [];
        var mpCur = null, mpTarget = "", mpScore = 0, mpDone = 0, mpAns = false, cfIdx = 0;
        mpPanel.innerHTML =
            '<div class="de-toolbar-row"><div class="de-ctrl-group">' +
                '<select id="mpModeSel" class="de-select"><option value="pairs">Ear Training: Minimal Pairs (schon vs schön)</option><option value="conf">Confusable Traps (kennen/wissen, seit/vor)</option></select>' +
                '<button type="button" class="de-btn-dark" id="mpPlayBtn">&#9654; Play Word</button>' +
            '</div><span class="de-stat-pill" id="mpScorePill">Score: 0 / 0</span></div>' +
            '<div class="de-stage-card"><div class="de-quiz-prompt"><div class="de-quiz-tag" id="mpTag">Minimal Pair</div><div class="de-quiz-q" id="mpPrompt">—</div><div class="de-quiz-sub" id="mpSub"></div></div>' +
            '<div class="de-quiz-options" id="mpOpts"></div><div id="mpFb" class="de-feedback-box"></div>' +
            '<div style="display:flex;justify-content:center;gap:9px;margin-top:14px;"><button type="button" class="de-btn-light" id="mpCompareBtn" style="display:none;">&#9654; Hear Both</button><button type="button" class="de-btn-dark" id="mpNextBtn" style="display:none;">Next &rarr;</button></div></div>';
        function nextMp() {
            var mode = document.getElementById("mpModeSel").value;
            mpAns = false;
            var optsBox = document.getElementById("mpOpts"); optsBox.innerHTML = "";
            document.getElementById("mpFb").classList.remove("shown");
            document.getElementById("mpNextBtn").style.display = "none";
            document.getElementById("mpCompareBtn").style.display = "none";
            if (mode === "pairs") {
                mpCur = pairs[Math.floor(Math.random() * pairs.length)];
                mpTarget = Math.random() < 0.5 ? mpCur.a : mpCur.b;
                document.getElementById("mpPlayBtn").style.display = "inline-flex";
                document.getElementById("mpTag").textContent = "Ear Training · Minimal Pair";
                document.getElementById("mpPrompt").textContent = "Which word did KatjaNeural say?";
                document.getElementById("mpSub").textContent = "Press Play Word and listen closely to vowel length & umlaut";
                [{ w: mpCur.a, en: mpCur.a_en }, { w: mpCur.b, en: mpCur.b_en }].forEach(function(item) {
                    var b = document.createElement("button"); b.type = "button"; b.className = "de-quiz-opt";
                    b.innerHTML = esc(item.w) + '<div style="font-size:12px;font-weight:400;opacity:0.8;">' + esc(item.en) + '</div>';
                    b.onclick = function() {
                        if (mpAns) return; mpAns = true; mpDone++;
                        var ok = item.w === mpTarget;
                        if (ok) { mpScore++; if (window.deLogActivity) window.deLogActivity("drills", 1); }
                        else if (window.deAddMistake) window.deAddMistake({ uid: "mp::" + mpCur.a + "_" + mpCur.b, source: "Minimal Pairs", prompt: mpCur.a + " vs. " + mpCur.b, correct: mpTarget, userAns: item.w, explain: mpCur.tip, audio: mpCur.a + ", " + mpCur.b });
                        optsBox.querySelectorAll("button").forEach(function(x, i) { x.disabled = true; var w = i === 0 ? mpCur.a : mpCur.b; if (w === mpTarget) x.classList.add("correct"); else if (x === b && !ok) x.classList.add("wrong"); });
                        document.getElementById("mpScorePill").textContent = "Score: " + mpScore + " / " + mpDone;
                        var fb = document.getElementById("mpFb");
                        fb.innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Sharp ears!</strong> ' : '<strong style="color:#a31628;">&#10007; It was: ' + esc(mpTarget) + '</strong> &mdash; ') + esc(mpCur.tip);
                        fb.classList.add("shown"); document.getElementById("mpCompareBtn").style.display = "inline-flex"; document.getElementById("mpNextBtn").style.display = "inline-flex";
                    };
                    optsBox.appendChild(b);
                });
            } else {
                var c = confs[cfIdx % confs.length]; cfIdx++; mpCur = c;
                document.getElementById("mpPlayBtn").style.display = "none";
                document.getElementById("mpTag").textContent = "Confusable Traps";
                document.getElementById("mpPrompt").textContent = c.q;
                document.getElementById("mpSub").textContent = "Choose the exact German verb or connector";
                c.opts.slice().sort(function() { return Math.random() - 0.5; }).forEach(function(op) {
                    var b = document.createElement("button"); b.type = "button"; b.className = "de-quiz-opt"; b.textContent = op;
                    b.onclick = function() {
                        if (mpAns) return; mpAns = true; mpDone++;
                        var ok = op === c.ans;
                        if (ok) { mpScore++; if (window.deLogActivity) window.deLogActivity("drills", 1); }
                        else if (window.deAddMistake) window.deAddMistake({ uid: "conf::" + c.q, source: "Confusables", prompt: c.q, correct: c.ans, userAns: op, explain: c.exp, audio: c.full });
                        optsBox.querySelectorAll("button").forEach(function(x) { x.disabled = true; if (x.textContent === c.ans) x.classList.add("correct"); else if (x === b && !ok) x.classList.add("wrong"); });
                        document.getElementById("mpScorePill").textContent = "Score: " + mpScore + " / " + mpDone;
                        var fb = document.getElementById("mpFb");
                        fb.innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Richtig!</strong> ' : '<strong style="color:#a31628;">&#10007; Answer: ' + esc(c.ans) + '</strong> &mdash; ') + esc(c.exp);
                        fb.classList.add("shown"); document.getElementById("mpNextBtn").style.display = "inline-flex";
                        if (typeof pracSpeak === "function") pracSpeak(c.full);
                    };
                    optsBox.appendChild(b);
                });
            }
        }
        document.getElementById("mpModeSel").addEventListener("change", nextMp);
        document.getElementById("mpPlayBtn").addEventListener("click", function() { if (mpTarget && typeof pracSpeak === "function") pracSpeak(mpTarget, 0.7); });
        document.getElementById("mpCompareBtn").addEventListener("click", function() { if (mpCur && typeof pracSpeak === "function") pracSpeak(mpCur.a + " ... " + mpCur.b, 0.7); });
        document.getElementById("mpNextBtn").addEventListener("click", nextMp);
        nextMp();
    }

    var flPanel = document.getElementById("panelFluency");
    if (flPanel) {
        var prompts = D.fluency_prompts || [], flIdx = 0, flSec = 60, flIv = null, flRec = null, flChunks = [], flUrl = null;
        flPanel.innerHTML =
            '<div class="de-toolbar-row"><div class="de-ctrl-group"><strong style="font-family:Georgia,serif;color:#3c0811;">60-Second Fluency Trainer (A1 / A2)</strong><button type="button" class="de-btn-light" id="flShuffleBtn">&#8635; New Topic</button></div><span class="de-stat-pill" id="flTimerPill">&#9201; 60s</span></div>' +
            '<div class="de-stage-card"><div class="de-quiz-tag">Speak continuously for 60s using all 4 keywords</div><div id="flTitle" style="font-family:Georgia,serif;font-size:23px;font-weight:700;color:#3c0811;margin:8px 0 6px;">—</div><div id="flStarter" style="font-size:13.5px;color:#6b4e24;font-style:italic;margin-bottom:12px;"></div>' +
            '<div id="flKeywords" style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;"></div>' +
            '<div style="display:flex;gap:9px;flex-wrap:wrap;margin-bottom:12px;"><button type="button" class="de-btn-dark" id="flStartBtn">&#127908; Start 60s + Mic</button><button type="button" class="de-btn-light" id="flTimerOnlyBtn">&#9201; Timer Only</button><button type="button" class="de-btn-light" id="flStopBtn">&#9632; Stop</button></div>' +
            '<audio id="flAudioOut" controls style="width:100%;height:34px;display:none;margin-bottom:12px;"></audio>' +
            '<div style="background:#fdf9f0;border:1px dashed #c99a3e;border-radius:6px;padding:10px 12px;font-size:13px;"><strong style="color:#3c0811;">Self-Check:</strong><div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:6px;"><label><input type="checkbox"> Used all 4 keywords</label><label><input type="checkbox"> Continuous flow</label><label><input type="checkbox"> Used connector (weil/dass)</label><label><input type="checkbox"> Verb Pos 2 / End</label></div></div></div>';
        function loadFl() {
            var p = prompts[flIdx % prompts.length]; flIdx++;
            document.getElementById("flTitle").textContent = p.title;
            document.getElementById("flStarter").textContent = "Starter: " + p.starter;
            document.getElementById("flKeywords").innerHTML = p.words.map(function(w) { return '<label class="de-stat-pill" style="cursor:pointer;"><input type="checkbox" style="margin-right:5px;">' + esc(w) + '</label>'; }).join("");
        }
        function stopFl() { clearInterval(flIv); if (flRec && flRec.state === "recording") flRec.stop(); }
        function startCd() {
            clearInterval(flIv); flSec = 60; document.getElementById("flTimerPill").textContent = "⏱ 60s";
            flIv = setInterval(function() {
                flSec--; document.getElementById("flTimerPill").textContent = "⏱ " + flSec + "s";
                if (flSec <= 0) { stopFl(); document.getElementById("flTimerPill").textContent = "✓ 60s Done!"; if (window.deLogActivity) window.deLogActivity("drills", 2); }
            }, 1000);
        }
        document.getElementById("flShuffleBtn").onclick = function() { stopFl(); loadFl(); };
        document.getElementById("flStopBtn").onclick = stopFl;
        document.getElementById("flTimerOnlyBtn").onclick = startCd;
        document.getElementById("flStartBtn").onclick = function() {
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { startCd(); return; }
            navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
                flChunks = []; flRec = new MediaRecorder(stream);
                flRec.ondataavailable = function(e) { if (e.data && e.data.size > 0) flChunks.push(e.data); };
                flRec.onstop = function() {
                    stream.getTracks().forEach(function(t) { t.stop(); });
                    if (flUrl) URL.revokeObjectURL(flUrl);
                    flUrl = URL.createObjectURL(new Blob(flChunks, { type: "audio/mp4" }));
                    var a = document.getElementById("flAudioOut"); a.src = flUrl; a.style.display = "block";
                };
                flRec.start(); startCd();
            }).catch(function() { startCd(); });
        };
        loadFl();
    }
})();
