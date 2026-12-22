(function() {
    if (window.__dePronCoachLoaded) return;
    window.__dePronCoachLoaded = true;
    var pAudio = new Audio();
    var pSeq = 0;

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function normWord(w) { return String(w || "").toLowerCase().replace(/ß/g, "ss").replace(/[^a-zäöü0-9]/g, ""); }
    function speakDe(txt, rate) {
        pSeq++; var seq = pSeq;
        fetch("speak.php?rate=" + encodeURIComponent(String(rate || 0.8)) + "&text=" + encodeURIComponent(txt))
            .then(function(r) { return r.json(); }).then(function(d) {
                if (seq !== pSeq || !d || !d.ok || !d.audio_url) return;
                pAudio.src = d.audio_url; pAudio.play().catch(function() {});
            }).catch(function() {});
    }

    var st = document.createElement("style");
    st.textContent = [
        ".de-pc-btn{background:#f5ecd6;color:#3c0811;border:1px solid #c99a3e;border-radius:5px;padding:2px 7px;font-size:12px;font-weight:700;cursor:pointer;margin-left:4px;vertical-align:middle;}",
        ".de-pc-btn:hover{background:#3c0811;color:#f7e7c1;}",
        ".de-pc-back{position:fixed;inset:0;background:rgba(16,4,8,0.68);display:none;align-items:center;justify-content:center;z-index:10025;padding:12px;backdrop-filter:blur(2px);}",
        ".de-pc-box{background:#faf4e6;border:2px solid #c99a3e;border-radius:10px;width:96%;max-width:600px;padding:18px 20px;box-shadow:0 16px 40px rgba(0,0,0,0.5);font-family:system-ui,sans-serif;color:#2c1412;}",
        "body.de-night-mode .de-pc-box{background:#1b1114 !important;border-color:#9e7b38 !important;color:#f2e6ce !important;}",
        ".de-pc-word{display:inline-block;padding:4px 9px;border-radius:6px;margin:3px;font-family:Georgia,serif;font-size:20px;font-weight:700;cursor:pointer;border:1.5px solid #d4aa52;background:#fdf9f0;}",
        ".de-pc-word.ok{background:#e2f4e6 !important;border-color:#266039 !important;color:#144522 !important;}",
        ".de-pc-word.bad{background:#fdecef !important;border-color:#a31628 !important;color:#8a1020 !important;}",
        ".de-pc-mic{background:#3c0811;color:#f7e7c1;border:none;border-radius:7px;padding:9px 18px;font-size:14px;font-weight:800;cursor:pointer;}",
        ".de-pc-mic.rec{background:#a31628 !important;}"
    ].join("\n");
    document.head.appendChild(st);

    var curTarget = "", rec = null, isRec = false;

    function compareAndRender(target, spoken) {
        var tWords = String(target || "").trim().split(/\s+/).filter(Boolean);
        var sNorm = String(spoken || "").trim().split(/\s+/).map(normWord).filter(Boolean);
        var si = 0, hits = 0;
        var html = tWords.map(function(w) {
            var nw = normWord(w);
            var matched = false;
            for (var look = si; look < Math.min(sNorm.length, si + 3); look++) {
                if (sNorm[look] === nw) { matched = true; si = look + 1; break; }
            }
            if (!matched && sNorm.indexOf(nw) !== -1) matched = true;
            if (matched) hits++;
            return '<span class="de-pc-word ' + (matched ? "ok" : "bad") + '" data-pc-w="' + esc(w) + '" title="Click to hear slow (0.7x)">' + esc(w) + '</span>';
        }).join(" ");
        var pct = tWords.length ? Math.round((hits / tWords.length) * 100) : 0;
        document.getElementById("dePcWords").innerHTML = html;
        document.getElementById("dePcResult").innerHTML =
            '<div style="font-size:13px;margin-top:8px;"><strong>You said:</strong> ' + esc(spoken || "—") + '</div>' +
            '<div style="font-size:16px;font-weight:800;margin-top:5px;color:' + (pct >= 80 ? '#1f5c2a' : '#8c2335') + ';">Accuracy: ' + pct + '% (' + hits + '/' + tWords.length + ' words) — Click any red word to hear it slowly!</div>';
        if (pct >= 80 && window.deLogActivity) window.deLogActivity("drills", 1);
    }

    function ensureModal() {
        var m = document.getElementById("dePronCoachModal");
        if (m) return m;
        m = document.createElement("div");
        m.id = "dePronCoachModal"; m.className = "de-pc-back";
        m.innerHTML =
            '<div class="de-pc-box" onclick="event.stopPropagation()">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;border-bottom:1.5px dashed #c99a3e;padding-bottom:8px;">' +
                    '<strong style="font-family:Georgia,serif;font-size:19px;color:#3c0811;">&#127908; Color-Coded Pronunciation Checker</strong>' +
                    '<button type="button" class="de-pc-btn" id="dePcClose">&times;</button>' +
                '</div>' +
                '<div id="dePcWords" style="text-align:center;padding:12px 6px;"></div>' +
                '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:10px 0;">' +
                    '<button type="button" class="de-pc-mic" id="dePcMicBtn">&#127908; Start Speaking (DE)</button>' +
                    '<button type="button" class="de-pc-btn" style="padding:8px 13px;" id="dePcHear1">&#9654; 1.0x</button>' +
                    '<button type="button" class="de-pc-btn" style="padding:8px 13px;" id="dePcHearSlow">&#9654; 0.7x Slow</button>' +
                '</div>' +
                '<div id="dePcResult" style="text-align:center;min-height:46px;font-size:13px;color:#6b4e24;">Press Start Speaking and read the German sentence aloud.</div>' +
            '</div>';
        m.onclick = function() { m.style.display = "none"; if (rec && isRec) try { rec.stop(); } catch (e) {} };
        document.body.appendChild(m);
        document.getElementById("dePcClose").onclick = m.onclick;
        document.getElementById("dePcHear1").onclick = function() { speakDe(curTarget, 1.0); };
        document.getElementById("dePcHearSlow").onclick = function() { speakDe(curTarget, 0.7); };
        document.getElementById("dePcWords").addEventListener("click", function(e) {
            var w = e.target.closest("[data-pc-w]");
            if (w) speakDe(w.getAttribute("data-pc-w"), 0.7);
        });
        document.getElementById("dePcMicBtn").onclick = function() {
            var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) { alert("Speech Recognition is not supported in this browser."); return; }
            var b = this;
            if (isRec && rec) { try { rec.stop(); } catch (e) {} return; }
            rec = new SR(); rec.lang = "de-DE"; rec.interimResults = true; rec.continuous = false;
            isRec = true; b.classList.add("rec"); b.textContent = "■ Listening... (Click to stop)";
            var latest = "";
            rec.onresult = function(ev) {
                latest = "";
                for (var i = 0; i < ev.results.length; i++) latest += ev.results[i][0].transcript + " ";
                document.getElementById("dePcResult").textContent = "Hearing: " + latest.trim();
            };
            rec.onerror = function() { isRec = false; b.classList.remove("rec"); b.innerHTML = "&#127908; Start Speaking (DE)"; };
            rec.onend = function() {
                isRec = false; b.classList.remove("rec"); b.innerHTML = "&#127908; Start Speaking (DE)";
                compareAndRender(curTarget, latest.trim());
            };
            try { rec.start(); } catch (e) { isRec = false; b.classList.remove("rec"); }
        };
        return m;
    }

    window.openPronounceCoach = function(sentence) {
        curTarget = String(sentence || "").trim();
        if (!curTarget) return;
        var m = ensureModal();
        document.getElementById("dePcWords").innerHTML = curTarget.split(/\s+/).map(function(w) {
            return '<span class="de-pc-word" data-pc-w="' + esc(w) + '">' + esc(w) + '</span>';
        }).join(" ");
        document.getElementById("dePcResult").textContent = "Press Start Speaking and read the German sentence aloud.";
        m.style.display = "flex";
    };

    // حقن زر 🎙 تلقائياً بجانب جمل sentences.html
    function scanSentences() {
        var fname = (window.location.pathname.split("/").pop() || "").toLowerCase();
        if (fname === "sentences.html") {
            document.querySelectorAll("tbody tr").forEach(function(tr) {
                if (tr.querySelector(".de-pc-btn")) return;
                var cells = tr.querySelectorAll("td");
                if (cells.length < 2) return;
                var deText = "";
                for (var i = 0; i < Math.min(3, cells.length); i++) {
                    var t = (cells[i].textContent || "").replace(/[▶🔊✓★]/g, "").trim();
                    if (t.length > 4 && /[A-Za-zÄÖÜäöüß]/.test(t) && !/^\d+$/.test(t)) { deText = t; break; }
                }
                if (!deText) return;
                var playBtn = tr.querySelector("button");
                var b = document.createElement("button");
                b.type = "button"; b.className = "de-pc-btn"; b.title = "Check Pronunciation (Color-Coded)";
                b.innerHTML = "&#127908;";
                b.onclick = function(ev) { ev.stopPropagation(); window.openPronounceCoach(deText); };
                if (playBtn && playBtn.parentNode) playBtn.parentNode.insertBefore(b, playBtn.nextSibling);
                else cells[cells.length - 1].appendChild(b);
            });
        }
        // حقن أداة فحص النطق المباشرة داخل Study -> Speech & Mic
        var spPanel = document.getElementById("panelSpeechLab");
        if (spPanel && !document.getElementById("deSpCoachCard")) {
            var drills = [
                "Guten Morgen! Ich hätte gern einen Kaffee mit Milch.",
                "Entschuldigung, wie komme ich zum Hauptbahnhof?",
                "Ich lerne jeden Tag dreißig Minuten Deutsch.",
                "Können Sie das bitte noch einmal langsam wiederholen?",
                "Am Wochenende möchte ich meine Freunde in München besuchen."
            ];
            var di = 0;
            var card = document.createElement("div");
            card.id = "deSpCoachCard";
            card.style.cssText = "background:#fdf9f0;border:1.5px solid #c99a3e;border-radius:8px;padding:12px 15px;margin-bottom:14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;";
            card.innerHTML =
                '<div style="flex:1;min-width:220px;"><strong style="color:#3c0811;font-family:Georgia,serif;">&#127908; Color-Coded Pronunciation Checker (A1/A2)</strong>' +
                '<input id="deSpCustomInp" type="text" value="' + esc(drills[0]) + '" style="width:100%;box-sizing:border-box;margin-top:6px;padding:7px 10px;border:1.5px solid #c99a3e;border-radius:6px;font-family:Georgia,serif;font-size:15px;"></div>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                    '<button type="button" class="de-pc-btn" style="padding:8px 12px;" id="deSpRandBtn">&#8635; Random A1/A2</button>' +
                    '<button type="button" class="de-pc-mic" style="padding:8px 14px;font-size:13px;" id="deSpLaunchBtn">&#127908; Test Pronunciation</button>' +
                '</div>';
            spPanel.insertBefore(card, spPanel.firstChild);
            document.getElementById("deSpRandBtn").onclick = function() { di = (di + 1) % drills.length; document.getElementById("deSpCustomInp").value = drills[di]; };
            document.getElementById("deSpLaunchBtn").onclick = function() { window.openPronounceCoach(document.getElementById("deSpCustomInp").value); };
        }
    }

    scanSentences();
    setTimeout(scanSentences, 600);
    setTimeout(scanSentences, 1500);
    var mo = new MutationObserver(function() { scanSentences(); });
    if (document.body) mo.observe(document.body, { childList: true, subtree: true });
})();

// === Gen-5 Shadowing Echo Studio (Native -> Auto-Record -> Side-by-Side A/B Echo) ===
(function() {
    if (window.__deEchoStudioLoaded) return;
    window.__deEchoStudioLoaded = true;
    var echoNatAudio = new Audio();
    var echoUsrAudio = new Audio();
    var echoRec = null, echoChunks = [], echoBlobUrl = null, echoNatUrl = null, echoTimer = null;

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

    function ensureEchoUi() {
        var box = document.querySelector("#dePronCoachModal .de-pc-box");
        if (!box || document.getElementById("deEchoSection")) return;
        var sec = document.createElement("div");
        sec.id = "deEchoSection";
        sec.style.cssText = "margin-top:12px;padding-top:12px;border-top:1.5px dashed #c99a3e;text-align:center;";
        sec.innerHTML =
            '<div style="font-size:12.5px;font-weight:800;color:#3c0811;margin-bottom:8px;">&#128257; Shadowing Echo Studio (Listen Native &rarr; Record You &rarr; Hear Both Back-to-Back)</div>' +
            '<div style="display:flex;justify-content:center;gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:8px;">' +
                '<select id="deEchoRate" style="padding:6px 8px;border:1.5px solid #c99a3e;border-radius:6px;font-size:12.5px;font-weight:700;"><option value="0.7">0.7x Slow</option><option value="0.9" selected>0.9x Natural</option><option value="1.0">1.0x Full</option></select>' +
                '<button type="button" class="de-pc-mic" style="padding:7px 14px;font-size:13px;" id="deEchoStartBtn">&#128257; Start Echo Loop</button>' +
                '<button type="button" class="de-pc-btn" style="padding:7px 11px;display:none;" id="deEchoDoneBtn">&#9632; Stop Early</button>' +
                '<button type="button" class="de-pc-btn" style="padding:7px 11px;display:none;" id="deEchoReplayAB">&#9654; Replay A &rarr; B</button>' +
            '</div>' +
            '<div id="deEchoStatus" style="font-size:12.5px;color:#6b4e24;min-height:18px;"></div>';
        box.appendChild(sec);

        function playAB() {
            if (!echoNatUrl || !echoBlobUrl) return;
            var stEl = document.getElementById("deEchoStatus");
            stEl.innerHTML = '<strong style="color:#1e4b7a;">1/2 Playing Native (KatjaNeural)...</strong>';
            echoNatAudio.src = echoNatUrl;
            echoNatAudio.onended = function() {
                setTimeout(function() {
                    stEl.innerHTML = '<strong style="color:#266039;">2/2 Playing Your Voice...</strong>';
                    echoUsrAudio.src = echoBlobUrl;
                    echoUsrAudio.onended = function() { stEl.innerHTML = '<strong>Done!</strong> Click Replay A &rarr; B or raise speed to 1.0x.'; };
                    echoUsrAudio.play().catch(function() {});
                }, 420);
            };
            echoNatAudio.play().catch(function() {});
        }
        document.getElementById("deEchoReplayAB").onclick = playAB;
        document.getElementById("deEchoDoneBtn").onclick = function() {
            clearTimeout(echoTimer);
            if (echoRec && echoRec.state === "recording") echoRec.stop();
        };

        document.getElementById("deEchoStartBtn").onclick = function() {
            var words = Array.from(document.querySelectorAll("#dePcWords .de-pc-word")).map(function(w) { return w.textContent.trim(); }).join(" ").trim();
            if (!words) return;
            var rate = document.getElementById("deEchoRate").value || "0.9";
            var stEl = document.getElementById("deEchoStatus");
            var doneBtn = document.getElementById("deEchoDoneBtn");
            var repBtn = document.getElementById("deEchoReplayAB");
            repBtn.style.display = "none";
            stEl.innerHTML = '<strong style="color:#1e4b7a;">Step 1: Listen closely to KatjaNeural...</strong>';

            fetch("speak.php?rate=" + encodeURIComponent(rate) + "&text=" + encodeURIComponent(words))
                .then(function(r) { return r.json(); }).then(function(d) {
                    if (!d || !d.ok || !d.audio_url) { stEl.textContent = "Audio failed."; return; }
                    echoNatUrl = d.audio_url;
                    echoNatAudio.src = echoNatUrl;
                    echoNatAudio.onended = function() {
                        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { stEl.textContent = "Microphone unavailable."; return; }
                        navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
                            echoChunks = [];
                            echoRec = new MediaRecorder(stream);
                            echoRec.ondataavailable = function(e) { if (e.data && e.data.size > 0) echoChunks.push(e.data); };
                            echoRec.onstop = function() {
                                clearTimeout(echoTimer);
                                doneBtn.style.display = "none";
                                stream.getTracks().forEach(function(t) { t.stop(); });
                                if (echoBlobUrl) URL.revokeObjectURL(echoBlobUrl);
                                var mime = (echoChunks[0] && echoChunks[0].type) || "audio/mp4";
                                echoBlobUrl = URL.createObjectURL(new Blob(echoChunks, { type: mime }));
                                repBtn.style.display = "inline-block";
                                playAB();
                                if (window.deLogActivity) window.deLogActivity("drills", 1);
                            };
                            var recMs = Math.min(7500, Math.max(3800, words.split(/\s+/).length * 650));
                            stEl.innerHTML = '<strong style="color:#a31628;">Step 2: &#127908; YOUR TURN — Repeat aloud now!</strong>';
                            doneBtn.style.display = "inline-block";
                            echoRec.start();
                            echoTimer = setTimeout(function() { if (echoRec && echoRec.state === "recording") echoRec.stop(); }, recMs);
                        }).catch(function() { stEl.textContent = "Microphone permission denied."; });
                    };
                    echoNatAudio.play().catch(function() {});
                });
        };
    }

    var origOpenPC = window.openPronounceCoach;
    if (typeof origOpenPC === "function") {
        window.openPronounceCoach = function(sentence) {
            origOpenPC(sentence);
            setTimeout(ensureEchoUi, 20);
        };
    }
})();
