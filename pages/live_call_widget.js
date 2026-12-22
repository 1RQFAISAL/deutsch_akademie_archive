(function() {
    if (window.__deLiveCallLoaded) return;
    window.__deLiveCallLoaded = true;

    var phpBase = (window.location.pathname.indexOf("/pages/") !== -1) ? "" : "php/";
    var SILENT_WAV = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

    var callActive = false;
    var callMuted = false;
    var callState = "idle";
    var callMode = "tutor";      // tutor | immersion
    var voiceMode = "turbo";     // turbo (0ms macOS voices) | smart (instant EN + parallel Katja DE)
    var callLevel = "A1";
    var callHistory = [];
    var callAudio = new Audio();
    var activeUtterance = null;
    var playbackCancelled = false;

    var mediaStream = null, audioCtx = null, sourceNode = null, procNode = null;
    var sampleRate = 48000;
    var preChunks = [];
    var speechChunks = [];
    var speechDetected = false;
    var speechStartTs = 0;
    var lastVoiceTs = 0;
    var vadThreshold = 0.017;

    var cachedVoices = [];
    function refreshVoices() {
        try { cachedVoices = window.speechSynthesis ? window.speechSynthesis.getVoices() : []; } catch (e) {}
    }
    refreshVoices();
    if (window.speechSynthesis && "onvoiceschanged" in window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = refreshVoices;
    }

    function pickBestVoice(langPrefix) {
        if (!cachedVoices.length) refreshVoices();
        var list = cachedVoices.filter(function(v) { return (v.lang || "").toLowerCase().indexOf(langPrefix) === 0; });
        if (!list.length) return null;
        var prefs = langPrefix === "de"
            ? ["anna", "petra", "markus", "sandy", "shelley", "helena", "martin"]
            : ["samantha", "ava", "allison", "alex", "daniel", "siri"];
        for (var i = 0; i < prefs.length; i++) {
            for (var j = 0; j < list.length; j++) {
                if ((list[j].name || "").toLowerCase().indexOf(prefs[i]) !== -1) return list[j];
            }
        }
        return list[0];
    }

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

    var st = document.createElement("style");
    st.textContent = [
        "#deLiveCallTrigger{background:#1f6f3b !important;color:#fff !important;border:1px solid #9df0b8 !important;border-radius:5px;padding:4px 10px;font-size:12px;font-weight:800;cursor:pointer;}",
        "#deLiveCallTrigger:hover{filter:brightness(1.12);}",
        "#deLiveCallOverlay{position:absolute;inset:0;background:linear-gradient(160deg,#25060c 0%,#3c0811 55%,#1b0408 100%);color:#f7e7c1;z-index:20;display:none;flex-direction:column;font-family:system-ui,-apple-system,sans-serif;}",
        ".lc-top{padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;border-bottom:1px solid rgba(212,170,82,0.35);}",
        ".lc-pill{background:rgba(255,243,209,0.12);color:#f7e7c1;border:1px solid rgba(212,170,82,0.55);border-radius:999px;padding:3px 10px;font-size:11.5px;font-weight:700;cursor:pointer;}",
        ".lc-pill.active{background:#c99a3e;color:#22060a;border-color:#fff0c7;}",
        ".lc-center{padding:14px 16px 10px;display:flex;flex-direction:column;align-items:center;gap:8px;}",
        ".lc-orb{width:84px;height:84px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#f5d58a,#c99a3e 55%,#7c4c15 100%);display:flex;align-items:center;justify-content:center;font-size:32px;transition:transform 0.1s,box-shadow 0.15s;}",
        ".lc-orb.listening{box-shadow:0 0 0 11px rgba(46,204,113,0.24);background:radial-gradient(circle at 35% 35%,#8ef5b2,#27ae60 60%,#145a32 100%);}",
        ".lc-orb.recording{box-shadow:0 0 0 16px rgba(231,76,60,0.34);background:radial-gradient(circle at 35% 35%,#ff9aa2,#c0392b 60%,#641e16 100%);}",
        ".lc-orb.thinking{animation:lcSpinPulse 0.8s infinite;background:radial-gradient(circle at 35% 35%,#fff0c7,#c99a3e 60%,#7a4b00 100%);}",
        ".lc-orb.speaking{animation:lcSpeakPulse 0.65s infinite;background:radial-gradient(circle at 35% 35%,#9fd3ff,#2980b9 60%,#154360 100%);}",
        "@keyframes lcSpinPulse{0%,100%{transform:scale(0.95);}50%{transform:scale(1.07);}}",
        "@keyframes lcSpeakPulse{0%,100%{transform:scale(1);box-shadow:0 0 0 6px rgba(159,211,255,0.28);}50%{transform:scale(1.07);box-shadow:0 0 0 16px rgba(159,211,255,0.12);}}",
        ".lc-meter-wrap{width:165px;height:6px;background:rgba(255,255,255,0.14);border-radius:999px;overflow:hidden;}",
        ".lc-meter-bar{height:100%;width:0%;background:#6ef29e;transition:width 0.05s;}",
        ".lc-log{flex:1;overflow-y:auto;padding:10px 15px;display:flex;flex-direction:column;gap:8px;border-top:1px solid rgba(212,170,82,0.2);border-bottom:1px solid rgba(212,170,82,0.2);background:rgba(0,0,0,0.18);}",
        ".lc-line{max-width:86%;padding:8px 12px;border-radius:9px;font-size:13.5px;line-height:1.5;}",
        ".lc-line.user{align-self:flex-end;background:rgba(201,154,62,0.22);border:1px solid rgba(212,170,82,0.5);color:#fff6dc;}",
        ".lc-line.bot{align-self:flex-start;background:rgba(255,253,245,0.1);border:1px solid rgba(255,243,209,0.22);color:#fdf6e3;}",
        ".lc-de-seg{color:#ffd97d;font-weight:800;cursor:pointer;border-bottom:1px dotted #ffd97d;padding:0 2px;}",
        ".lc-controls{padding:11px 14px;display:flex;justify-content:center;align-items:center;gap:9px;flex-wrap:wrap;}",
        ".lc-cbtn{background:rgba(255,243,209,0.14);color:#fff;border:1px solid rgba(212,170,82,0.55);border-radius:999px;padding:8px 15px;font-size:12.5px;font-weight:700;cursor:pointer;}",
        ".lc-cbtn:hover{background:rgba(212,170,82,0.3);}",
        ".lc-cbtn.hangup{background:#c0392b;border-color:#ff8a80;color:#fff;padding:8px 20px;}",
        ".lc-cbtn.hangup:hover{background:#e74c3c;}"
    ].join("\n");
    document.head.appendChild(st);

    function setCallState(stName, msg) {
        callState = stName;
        var orb = document.getElementById("lcOrb");
        var stEl = document.getElementById("lcStatus");
        var sendBtn = document.getElementById("lcSendNowBtn");
        var intBtn = document.getElementById("lcInterruptBtn");
        if (orb) {
            orb.className = "lc-orb " + stName;
            orb.innerHTML = stName === "recording" ? "&#127908;" : stName === "thinking" ? "&#9889;" : stName === "speaking" ? "&#128266;" : "&#128222;";
        }
        if (stEl) stEl.textContent = msg;
        if (sendBtn) sendBtn.style.display = (stName === "recording") ? "inline-block" : "none";
        if (intBtn) intBtn.style.display = (stName === "speaking") ? "inline-block" : "none";
    }

    function appendCallLog(role, htmlOrText) {
        var box = document.getElementById("lcLog");
        if (!box) return;
        var d = document.createElement("div");
        d.className = "lc-line " + role;
        d.setAttribute("dir", "auto");
        if (role === "user") d.textContent = htmlOrText;
        else d.innerHTML = htmlOrText;
        box.appendChild(d);
        box.scrollTop = box.scrollHeight;
    }

    // ضغط الصوت إلى 8kHz Mono WAV مع قص الصمت النهائي لرفع فوري
    function encodeFastWavBase64(chunks, inRate) {
        // قص آخر ~450ms من الصمت الزائد في نهاية التسجيل
        var trimCount = Math.max(0, Math.min(chunks.length - 6, Math.floor((0.45 * inRate) / 2048)));
        var used = trimCount > 0 ? chunks.slice(0, chunks.length - trimCount) : chunks;
        var total = 0;
        for (var i = 0; i < used.length; i++) total += used[i].length;
        var merged = new Float32Array(total);
        var off = 0;
        for (var j = 0; j < used.length; j++) { merged.set(used[j], off); off += used[j].length; }

        var outRate = 8000;
        var ratio = inRate / outRate;
        var outLen = Math.max(1, Math.floor(merged.length / ratio));
        var buf = new ArrayBuffer(44 + outLen * 2);
        var view = new DataView(buf);
        function ws(o, s) { for (var k = 0; k < s.length; k++) view.setUint8(o + k, s.charCodeAt(k)); }
        ws(0, "RIFF");
        view.setUint32(4, 36 + outLen * 2, true);
        ws(8, "WAVE");
        ws(12, "fmt ");
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, outRate, true);
        view.setUint32(28, outRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        ws(36, "data");
        view.setUint32(40, outLen * 2, true);
        var pos = 44;
        for (var n = 0; n < outLen; n++) {
            var s = merged[Math.min(merged.length - 1, Math.floor(n * ratio))];
            s = Math.max(-1, Math.min(1, s));
            view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
            pos += 2;
        }
        var bytes = new Uint8Array(buf);
        var bin = "";
        for (var b = 0; b < bytes.length; b += 8192) {
            bin += String.fromCharCode.apply(null, bytes.subarray(b, b + 8192));
        }
        return btoa(bin);
    }

    function speakInstantBrowser(text, lang) {
        return new Promise(function(resolve) {
            if (playbackCancelled || !text || !window.speechSynthesis) { resolve(); return; }
            var done = false;
            var finish = function() { if (!done) { done = true; clearTimeout(guard); resolve(); } };
            var guard = setTimeout(finish, Math.max(2500, text.length * 140));
            try {
                window.speechSynthesis.cancel();
                var u = new SpeechSynthesisUtterance(text);
                var v = pickBestVoice(lang === "de" ? "de" : "en");
                if (v) u.voice = v;
                u.lang = (lang === "de") ? "de-DE" : "en-US";
                u.rate = (lang === "de") ? 0.94 : 1.08;
                u.onend = finish;
                u.onerror = finish;
                activeUtterance = u;
                window.speechSynthesis.speak(u);
            } catch (e) { finish(); }
        });
    }

    function playAudioUrl(url) {
        return new Promise(function(resolve) {
            if (!url || playbackCancelled) { resolve(); return; }
            var full = url;
            if (phpBase === "php/" && full.indexOf("http") !== 0 && full.indexOf("/") !== 0 && full.indexOf("php/") !== 0) full = "php/" + full;
            callAudio.onended = function() { resolve(); };
            callAudio.onerror = function() { resolve(); };
            callAudio.src = full;
            var p = callAudio.play();
            if (p && p.catch) p.catch(function() { resolve(); });
        });
    }

    function fetchKatjaUrl(text) {
        return fetch(phpBase + "speak.php?rate=0.9&text=" + encodeURIComponent(text))
            .then(function(r) { return r.json(); })
            .then(function(d) { return (d && d.ok && d.audio_url) ? d.audio_url : ""; })
            .catch(function() { return ""; });
    }

    function stopSpeakingNow() {
        playbackCancelled = true;
        try { callAudio.pause(); } catch (e) {}
        try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
    }

    function resumeListening() {
        if (!callActive) return;
        speechDetected = false;
        speechChunks = [];
        preChunks = [];
        if (callMuted) setCallState("idle", "Muted — click Unmute to talk");
        else setCallState("listening", "Listening... speak naturally (Space = instant send)");
    }

    function flushAndSend() {
        if (!callActive || callState !== "recording") return;
        var chunksCopy = speechChunks.slice();
        speechDetected = false;
        speechChunks = [];
        preChunks = [];
        if (!chunksCopy.length) { resumeListening(); return; }

        var tReq = performance.now();
        setCallState("thinking", "⚡ Replying...");
        var wavB64 = encodeFastWavBase64(chunksCopy, sampleRate);

        fetch(phpBase + "live_call_api.php", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                audio_b64: wavB64,
                mime: "audio/wav",
                mode: callMode,
                level: callLevel,
                history: callHistory
            })
        }).then(function(r) { return r.json(); }).then(function(d) {
            if (!callActive) return;
            if (!d || !d.ok) {
                appendCallLog("bot", "⚠️ " + esc((d && d.error) || "Voice call error"));
                setTimeout(resumeListening, 600);
                return;
            }
            if (d.silent || !d.segments || !d.segments.length) {
                resumeListening();
                return;
            }
            var sec = ((performance.now() - tReq) / 1000).toFixed(1);
            if (d.heard) {
                appendCallLog("user", d.heard);
                callHistory.push({ role: "user", text: d.heard });
            }
            var replyText = d.segments.map(function(s) { return s.text; }).join(" ");
            callHistory.push({ role: "model", text: replyText });
            if (callHistory.length > 8) callHistory = callHistory.slice(-8);

            var botHtml = d.segments.map(function(s) {
                return s.lang === "de"
                    ? '<span class="lc-de-seg" data-lc-replay="' + esc(s.text) + '" title="Click to hear KatjaNeural">' + esc(s.text) + '</span>'
                    : esc(s.text);
            }).join(" ");
            appendCallLog("bot", botHtml);

            playbackCancelled = false;
            setCallState("speaking", "Speaking (" + sec + "s reply)...");

            // إذا كان الوضع Smart Katja نبدأ تحميل أصوات الألماني بالتوازي فوراً قبل حتى ما يخلص الإنجليزي
            var prefetches = d.segments.map(function(seg) {
                return (voiceMode === "smart" && seg.lang === "de") ? fetchKatjaUrl(seg.text) : null;
            });

            var chain = Promise.resolve();
            d.segments.forEach(function(seg, i) {
                chain = chain.then(function() {
                    if (playbackCancelled) return;
                    if (voiceMode === "smart" && seg.lang === "de" && prefetches[i]) {
                        return prefetches[i].then(function(url) {
                            return url ? playAudioUrl(url) : speakInstantBrowser(seg.text, "de");
                        });
                    }
                    return speakInstantBrowser(seg.text, seg.lang);
                });
            });
            chain.then(function() {
                if (!callActive) return;
                if (window.deLogActivity) window.deLogActivity("drills", 1);
                setTimeout(resumeListening, 160);
            });
        }).catch(function() {
            if (!callActive) return;
            appendCallLog("bot", "⚠️ Connection hiccup — still listening.");
            setTimeout(resumeListening, 600);
        });
    }

    function startCall() {
        if (callActive) return;
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            alert("Microphone access requires localhost or HTTPS in Safari.");
            return;
        }
        try { callAudio.src = SILENT_WAV; callAudio.play().catch(function() {}); } catch (e) {}
        refreshVoices();

        var overlay = document.getElementById("deLiveCallOverlay");
        if (overlay) overlay.style.display = "flex";
        callActive = true;
        callMuted = false;
        callHistory = [];
        var logEl = document.getElementById("lcLog");
        if (logEl) logEl.innerHTML = "";
        appendCallLog("bot", '⚡ Turbo Call connected! Just ask naturally — e.g. <em>"What is good morning in German?"</em>');
        setCallState("thinking", "Opening mic...");

        navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
            .then(function(stream) {
                if (!callActive) { stream.getTracks().forEach(function(t) { t.stop(); }); return; }
                mediaStream = stream;
                var AC = window.AudioContext || window.webkitAudioContext;
                audioCtx = new AC();
                if (audioCtx.state === "suspended") audioCtx.resume();
                sampleRate = audioCtx.sampleRate || 48000;
                sourceNode = audioCtx.createMediaStreamSource(stream);
                procNode = audioCtx.createScriptProcessor(2048, 1, 1);

                procNode.onaudioprocess = function(ev) {
                    if (!callActive || callMuted) return;
                    if (callState !== "listening" && callState !== "recording") return;

                    var input = ev.inputBuffer.getChannelData(0);
                    var sum = 0;
                    for (var i = 0; i < input.length; i++) sum += input[i] * input[i];
                    var rms = Math.sqrt(sum / input.length);

                    var meter = document.getElementById("lcMeterBar");
                    if (meter) meter.style.width = Math.min(100, Math.round(rms * 900)) + "%";

                    var copy = new Float32Array(input.length);
                    copy.set(input);
                    var now = Date.now();

                    if (!speechDetected) {
                        preChunks.push(copy);
                        if (preChunks.length > 5) preChunks.shift();
                        if (rms > vadThreshold) {
                            speechDetected = true;
                            speechStartTs = now;
                            lastVoiceTs = now;
                            speechChunks = preChunks.slice();
                            setCallState("recording", "Hearing you... (short pause or Space to send)");
                        }
                    } else {
                        speechChunks.push(copy);
                        if (rms > vadThreshold * 0.78) lastVoiceTs = now;
                        var silentMs = now - lastVoiceTs;
                        var durMs = now - speechStartTs;
                        if ((silentMs >= 650 && durMs >= 320) || durMs >= 10000) {
                            flushAndSend();
                        }
                    }
                };

                sourceNode.connect(procNode);
                procNode.connect(audioCtx.destination);
                resumeListening();
            })
            .catch(function() {
                alert("Could not access microphone. Please allow Microphone permission in Safari.");
                hangUpCall();
            });
    }

    function hangUpCall() {
        callActive = false;
        callState = "idle";
        stopSpeakingNow();
        if (procNode) { try { procNode.disconnect(); } catch (e) {} procNode = null; }
        if (sourceNode) { try { sourceNode.disconnect(); } catch (e) {} sourceNode = null; }
        if (audioCtx) { try { audioCtx.close(); } catch (e) {} audioCtx = null; }
        if (mediaStream) { mediaStream.getTracks().forEach(function(t) { t.stop(); }); mediaStream = null; }
        var overlay = document.getElementById("deLiveCallOverlay");
        if (overlay) overlay.style.display = "none";
    }

    function mountCallUi() {
        var modal = document.getElementById("deAiTutorModal");
        var box = modal && modal.querySelector(".de-ai-box");
        if (!box || document.getElementById("deLiveCallTrigger")) return;
        box.style.position = "relative";

        var cfgBtn = document.getElementById("deAiCfgToggle");
        if (cfgBtn && cfgBtn.parentNode) {
            var trig = document.createElement("button");
            trig.type = "button"; trig.id = "deLiveCallTrigger";
            trig.innerHTML = "&#128222; Live Call";
            trig.title = "Turbo Hands-Free Voice Call (Cmd+Shift+L)";
            trig.onclick = startCall;
            cfgBtn.parentNode.insertBefore(trig, cfgBtn);
        }

        var ov = document.createElement("div");
        ov.id = "deLiveCallOverlay";
        ov.innerHTML =
            '<div class="lc-top">' +
                '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
                    '<strong style="font-family:Georgia,serif;font-size:16px;">&#128222; Live Call</strong>' +
                    '<button type="button" class="lc-pill active" id="lcModeTutor">EN + DE</button>' +
                    '<button type="button" class="lc-pill" id="lcModeImm">DE Only</button>' +
                    '<button type="button" class="lc-pill active" id="lcVoiceTurbo" title="0ms instant macOS voices">&#9889; Turbo</button>' +
                    '<button type="button" class="lc-pill" id="lcVoiceSmart" title="Instant EN + Prefetched KatjaNeural DE">&#127897; Smart Katja</button>' +
                    '<select id="lcLvlSel" class="lc-pill" style="padding:2px 8px;"><option value="A1">A1</option><option value="A2">A2</option></select>' +
                '</div>' +
                '<div style="display:flex;align-items:center;gap:5px;font-size:11px;opacity:0.85;"><span>Mic</span><input id="lcSensRng" type="range" min="8" max="40" value="17" style="width:65px;"></div>' +
            '</div>' +
            '<div class="lc-center">' +
                '<div id="lcOrb" class="lc-orb">&#128222;</div>' +
                '<div id="lcStatus" style="font-size:13.5px;font-weight:700;text-align:center;">Ready</div>' +
                '<div class="lc-meter-wrap"><div id="lcMeterBar" class="lc-meter-bar"></div></div>' +
            '</div>' +
            '<div class="lc-log" id="lcLog"></div>' +
            '<div class="lc-controls">' +
                '<button type="button" class="lc-cbtn" id="lcMuteBtn">&#127908; Mute</button>' +
                '<button type="button" class="lc-cbtn" id="lcSendNowBtn" style="display:none;">&#10148; Send (Space)</button>' +
                '<button type="button" class="lc-cbtn" id="lcInterruptBtn" style="display:none;">&#9197; Interrupt</button>' +
                '<button type="button" class="lc-cbtn hangup" id="lcHangupBtn">&#128222; Hang Up</button>' +
            '</div>';
        box.appendChild(ov);

        document.getElementById("lcModeTutor").onclick = function() { callMode = "tutor"; this.classList.add("active"); document.getElementById("lcModeImm").classList.remove("active"); };
        document.getElementById("lcModeImm").onclick = function() { callMode = "immersion"; this.classList.add("active"); document.getElementById("lcModeTutor").classList.remove("active"); };
        document.getElementById("lcVoiceTurbo").onclick = function() { voiceMode = "turbo"; this.classList.add("active"); document.getElementById("lcVoiceSmart").classList.remove("active"); };
        document.getElementById("lcVoiceSmart").onclick = function() { voiceMode = "smart"; this.classList.add("active"); document.getElementById("lcVoiceTurbo").classList.remove("active"); };
        document.getElementById("lcLvlSel").onchange = function() { callLevel = this.value; };
        document.getElementById("lcSensRng").oninput = function() { vadThreshold = parseInt(this.value, 10) / 1000; };
        document.getElementById("lcMuteBtn").onclick = function() {
            callMuted = !callMuted;
            this.innerHTML = callMuted ? "&#128263; Unmute" : "&#127908; Mute";
            if (callState === "listening" || callState === "idle") resumeListening();
        };
        document.getElementById("lcSendNowBtn").onclick = flushAndSend;
        document.getElementById("lcInterruptBtn").onclick = function() { stopSpeakingNow(); resumeListening(); };
        document.getElementById("lcHangupBtn").onclick = hangUpCall;
        document.getElementById("lcLog").addEventListener("click", function(e) {
            var sp = e.target.closest("[data-lc-replay]");
            if (sp && callState !== "speaking") {
                fetchKatjaUrl(sp.getAttribute("data-lc-replay")).then(function(u) { if (u) playAudioUrl(u); });
            }
        });
    }

    var origOpen = window.openAiTutor;
    if (typeof origOpen === "function") {
        window.openAiTutor = function(prefill, mode) {
            origOpen(prefill, mode);
            setTimeout(mountCallUi, 25);
        };
    }
    var origClose = window.closeAiTutor;
    if (typeof origClose === "function") {
        window.closeAiTutor = function() { hangUpCall(); origClose(); };
    }

    document.addEventListener("keydown", function(e) {
        if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "l") {
            e.preventDefault();
            if (typeof window.openAiTutor === "function") { window.openAiTutor(); setTimeout(startCall, 80); }
        } else if (callActive && e.code === "Space" && e.target.tagName !== "INPUT" && e.target.tagName !== "TEXTAREA") {
            if (callState === "recording") { e.preventDefault(); flushAndSend(); }
            else if (callState === "speaking") { e.preventDefault(); stopSpeakingNow(); resumeListening(); }
        }
    });
})();
