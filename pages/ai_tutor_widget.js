(function() {
    if (window.__deAiTutorLoaded) return;
    window.__deAiTutorLoaded = true;

    var phpBase = (window.location.pathname.indexOf("/pages/") !== -1) ? "" : "php/";
    var aiMode = "chat";
    var aiHistory = [];
    var aiAudio = null;
    var aiSeq = 0;

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

    var css = [
        "header{height:auto !important;overflow:visible !important;}",
        "header nav{display:flex !important;flex-wrap:nowrap !important;align-items:center !important;justify-content:center !important;gap:4px !important;white-space:nowrap !important;overflow-x:auto !important;padding:6px 10px !important;}",
        "header nav a{font-size:13.5px !important;padding:2px 5px !important;margin:0 !important;white-space:nowrap !important;}",
        "header nav span{margin:0 2px !important;opacity:0.55 !important;}",
        "header nav button{font-size:12px !important;padding:3px 8px !important;margin:0 !important;white-space:nowrap !important;}",
        "@media(max-width:860px){header nav{flex-wrap:wrap !important;white-space:normal !important;}}",
        "#deAiNavBtn{display:inline-flex !important;align-items:center !important;gap:4px !important;background:linear-gradient(135deg,#c99a3e,#e6bd64) !important;color:#2b060d !important;border:1px solid #fff0c7 !important;border-radius:999px !important;padding:3px 10px !important;font-family:system-ui,-apple-system,sans-serif !important;font-size:12px !important;font-weight:800 !important;cursor:pointer !important;line-height:1.25 !important;}",
        "#deAiNavBtn:hover{filter:brightness(1.08);}",
        ".de-ai-backdrop{position:fixed;inset:0;background:rgba(16,4,8,0.68);display:none;align-items:center;justify-content:center;z-index:10020;padding:12px;backdrop-filter:blur(2px);}",
        ".de-ai-box{background:#faf4e6;border:2px solid #c99a3e;border-radius:10px;width:96%;max-width:740px;height:86vh;max-height:700px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 18px 46px rgba(0,0,0,0.52);color:#2c1412;font-family:system-ui,-apple-system,sans-serif;}",
        "body.de-night-mode .de-ai-box{background:#1b1114 !important;border-color:#9e7b38 !important;color:#f2e6ce !important;}",
        ".de-ai-head{background:#3c0811;color:#f7e7c1;padding:11px 15px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;border-bottom:2px solid #c99a3e;}",
        ".de-ai-title{font-family:Georgia,serif;font-size:18px;font-weight:700;display:flex;align-items:center;gap:7px;}",
        ".de-ai-hbtn{background:rgba(255,243,209,0.14);color:#f7e7c1;border:1px solid rgba(212,170,82,0.65);border-radius:5px;padding:4px 9px;font-size:12px;font-weight:700;cursor:pointer;}",
        ".de-ai-hbtn:hover{background:#c99a3e;color:#2b060d;}",
        ".de-ai-modes{display:flex;gap:6px;padding:8px 12px;background:#f3e8cf;border-bottom:1px solid #d4aa52;flex-wrap:wrap;align-items:center;}",
        "body.de-night-mode .de-ai-modes{background:#24161a !important;border-color:#8d6d31 !important;}",
        ".de-ai-mtab{background:#fdf9f0;border:1px solid #c99a3e;color:#3c0811;border-radius:999px;padding:4px 11px;font-size:12px;font-weight:700;cursor:pointer;}",
        ".de-ai-mtab.active{background:#3c0811;color:#f7e7c1;border-color:#3c0811;}",
        "body.de-night-mode .de-ai-mtab{background:#2d1c21 !important;color:#f5e3ba !important;}",
        "body.de-night-mode .de-ai-mtab.active{background:#c99a3e !important;color:#1b0b0e !important;}",
        ".de-ai-settings{display:none;padding:12px 14px;background:#fdf9f0;border-bottom:1.5px solid #c99a3e;font-size:12.5px;}",
        "body.de-night-mode .de-ai-settings{background:#221419 !important;border-color:#8d6d31 !important;}",
        ".de-ai-sgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:8px;}",
        ".de-ai-inp{width:100%;box-sizing:border-box;background:#fffdf8;border:1.5px solid #c99a3e;border-radius:5px;padding:6px 9px;font-size:13px;color:#3c0811;outline:none;}",
        "body.de-night-mode .de-ai-inp{background:#140c0f !important;color:#f7e7c1 !important;border-color:#9e7b38 !important;}",
        ".de-ai-msgs{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;}",
        ".de-ai-msg{max-width:88%;padding:10px 13px;border-radius:8px;font-size:14px;line-height:1.58;white-space:pre-wrap;word-break:break-word;}",
        ".de-ai-msg.user{align-self:flex-end;background:#3c0811;color:#f7e7c1;border:1px solid #26040a;}",
        ".de-ai-msg.bot{align-self:flex-start;background:#fdf9f0;border:1.5px solid #d4aa52;color:#2c1412;}",
        "body.de-night-mode .de-ai-msg.bot{background:#24161a !important;border-color:#8d6d31 !important;color:#f2e6ce !important;}",
        ".de-ai-msg.bot strong.de-ai-spk{cursor:pointer;color:#3c0811;border-bottom:1.5px dotted #c99a3e;padding:0 2px;border-radius:3px;}",
        "body.de-night-mode .de-ai-msg.bot strong.de-ai-spk{color:#f5d58a !important;}",
        ".de-ai-msg.bot strong.de-ai-spk:hover{background:rgba(212,170,82,0.28);}",
        ".de-ai-foot{padding:10px 12px;background:#f3e8cf;border-top:1.5px solid #d4aa52;display:flex;gap:8px;align-items:flex-end;}",
        "body.de-night-mode .de-ai-foot{background:#24161a !important;border-color:#8d6d31 !important;}",
        ".de-ai-ta{flex:1;resize:none;background:#fffdf8;border:1.5px solid #c99a3e;border-radius:6px;padding:8px 10px;font-family:inherit;font-size:14px;color:#3c0811;outline:none;max-height:110px;}",
        "body.de-night-mode .de-ai-ta{background:#140c0f !important;color:#f7e7c1 !important;border-color:#9e7b38 !important;}",
        ".de-ai-send{background:#3c0811;color:#f7e7c1;border:1px solid #26040a;border-radius:6px;padding:9px 15px;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap;}",
        ".de-ai-send:disabled{opacity:0.5;cursor:not-allowed;}",
        ".de-ai-mini-bar{margin-top:7px;padding-top:6px;border-top:1px dashed rgba(201,154,62,0.5);display:flex;gap:6px;flex-wrap:wrap;}",
        ".de-ai-play{background:#3c0811;color:#f5d58a;border:none;border-radius:4px;padding:3px 9px;font-size:11.5px;font-weight:700;cursor:pointer;}",
        "@media(max-width:560px){.de-ai-sgrid{grid-template-columns:1fr;}}"
    ].join("\n");
    var st = document.createElement("style");
    st.textContent = css;
    document.head.appendChild(st);

    function speakGerman(txt) {
        var clean = String(txt || "").replace(/[*_`#]/g, "").trim();
        if (!clean) return;
        if (!aiAudio) aiAudio = new Audio();
        aiSeq++;
        var seq = aiSeq;
        fetch(phpBase + "speak.php?rate=0.7&text=" + encodeURIComponent(clean))
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (seq !== aiSeq || !d || !d.ok || !d.audio_url) return;
                var u = d.audio_url;
                if (phpBase === "php/" && u.indexOf("http") !== 0 && u.indexOf("/") !== 0 && u.indexOf("php/") !== 0) u = "php/" + u;
                aiAudio.src = u;
                aiAudio.play().catch(function() {});
            }).catch(function() {});
    }

    function formatBotHtml(text) {
        var safe = esc(text);
        return safe.replace(/\*\*([^*]+)\*\*/g, function(_, inner) {
            return '<strong class="de-ai-spk" title="Click to hear KatjaNeural">' + inner + '</strong>';
        });
    }

    function extractGermanForPlay(text) {
        var bolds = [];
        String(text || "").replace(/\*\*([^*]+)\*\*/g, function(_, m) {
            if (/[A-Za-zÄÖÜäöüß]{2,}/.test(m)) bolds.push(m.trim());
        });
        if (bolds.length) return bolds.join(" ... ");
        return String(text || "").replace(/[\u0600-\u06FF]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 260);
    }

    function ensureModal() {
        var m = document.getElementById("deAiTutorModal");
        if (m) return m;
        m = document.createElement("div");
        m.id = "deAiTutorModal";
        m.className = "de-ai-backdrop";
        m.innerHTML =
            '<div class="de-ai-box" onclick="event.stopPropagation()">' +
                '<div class="de-ai-head">' +
                    '<div class="de-ai-title">&#10022; DeutschAkademie AI Tutor <span id="deAiBadge" style="font-size:11px;background:rgba(212,170,82,0.28);padding:2px 8px;border-radius:999px;font-family:system-ui;">A1</span></div>' +
                    '<div style="display:flex;gap:6px;">' +
                        '<button type="button" class="de-ai-hbtn" id="deAiCfgToggle">&#9881; Settings</button>' +
                        '<button type="button" class="de-ai-hbtn" id="deAiClearBtn">Clear</button>' +
                        '<button type="button" class="de-ai-hbtn" onclick="closeAiTutor()">&times;</button>' +
                    '</div>' +
                '</div>' +
                '<div class="de-ai-modes">' +
                    '<button type="button" class="de-ai-mtab active" data-aimode="chat">&#128172; Role-Play Chat</button>' +
                    '<button type="button" class="de-ai-mtab" data-aimode="check">&#9997; Grammar Check</button>' +
                    '<button type="button" class="de-ai-mtab" data-aimode="explain">&#128269; Explain Rule</button>' +
                    '<button type="button" class="de-ai-mtab" data-aimode="drill">&#127919; Mini Drill</button>' +
                '</div>' +
                '<div class="de-ai-settings" id="deAiSettingsBox">' +
                    '<div class="de-ai-sgrid">' +
                        '<div><label><strong>AI Engine</strong></label><select id="aiProvSel" class="de-ai-inp"><option value="gemini">Google Gemini API (Free Key · Fast)</option><option value="ollama">Local Ollama (Offline · 127.0.0.1)</option></select></div>' +
                        '<div><label><strong>Level &amp; Explanation</strong></label><div style="display:flex;gap:6px;"><select id="aiLvlSel" class="de-ai-inp"><option value="A1">A1 Only</option><option value="A2">A2 Only</option></select><select id="aiLangSel" class="de-ai-inp"><option value="en">English</option></select></div></div>' +
                    '</div>' +
                    '<div id="aiGeminiRow" class="de-ai-sgrid">' +
                        '<div><label><strong>Gemini API Key</strong> (<a href="https://aistudio.google.com/apikey" target="_blank" style="color:#8c2335;">Get Free Key</a>)</label><input type="password" id="aiKeyInp" class="de-ai-inp" placeholder="Paste AIza... key (stored locally on MAMP)"></div>' +
                        '<div><label><strong>Gemini Model</strong></label><select id="aiModelSel" class="de-ai-inp"><option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Verified Fast)</option><option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option><option value="gemini-flash-lite-latest">gemini-flash-lite-latest</option><option value="gemini-3.7-flash">gemini-3.7-flash</option><option value="gemini-3.6-flash">gemini-3.6-flash</option><option value="gemini-3.5-flash">gemini-3.5-flash</option></select></div>' +
                    '</div>' +
                    '<div id="aiOllamaRow" class="de-ai-sgrid" style="display:none;">' +
                        '<div><label><strong>Ollama URL</strong></label><input type="text" id="aiOlUrl" class="de-ai-inp" value="http://127.0.0.1:11434"></div>' +
                        '<div><label><strong>Ollama Model</strong></label><input type="text" id="aiOlMod" class="de-ai-inp" value="qwen2.5:3b" placeholder="e.g. qwen2.5:3b or gemma2:2b"></div>' +
                    '</div>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                        '<span id="aiCfgStatus" style="font-weight:700;color:#6b4e24;"></span>' +
                        '<button type="button" class="de-ai-send" style="padding:6px 14px;" id="aiSaveCfgBtn">Save Settings</button>' +
                    '</div>' +
                '</div>' +
                '<div class="de-ai-msgs" id="deAiMsgs"></div>' +
                '<div class="de-ai-foot">' +
                    '<textarea id="deAiInput" class="de-ai-ta" rows="2" placeholder="Write in German or English... (Enter to send, Shift+Enter for new line)"></textarea>' +
                    '<button type="button" class="de-ai-send" id="deAiSendBtn">Send &#9654;</button>' +
                '</div>' +
            '</div>';
        m.onclick = function() { window.closeAiTutor(); };
        document.body.appendChild(m);

        m.querySelectorAll(".de-ai-mtab").forEach(function(b) {
            b.addEventListener("click", function() {
                m.querySelectorAll(".de-ai-mtab").forEach(function(x) { x.classList.remove("active"); });
                b.classList.add("active");
                aiMode = b.getAttribute("data-aimode");
                var ph = {
                    chat: "Say hello in German (e.g. Hallo! Ich möchte einen Kaffee bestellen)...",
                    check: "Paste any German sentence, email, or diary entry to correct...",
                    explain: "Ask any A1/A2 question (e.g. What is the difference between kein and nicht?)...",
                    drill: "Type a topic for 3 quick A1/A2 questions (e.g. Im Restaurant / Dativ)..."
                };
                document.getElementById("deAiInput").placeholder = ph[aiMode] || ph.chat;
            });
        });

        document.getElementById("deAiCfgToggle").onclick = function() {
            var box = document.getElementById("deAiSettingsBox");
            box.style.display = (box.style.display === "block") ? "none" : "block";
        };
        document.getElementById("aiProvSel").onchange = function() {
            var isOl = this.value === "ollama";
            document.getElementById("aiGeminiRow").style.display = isOl ? "none" : "grid";
            document.getElementById("aiOllamaRow").style.display = isOl ? "grid" : "none";
        };
        document.getElementById("aiSaveCfgBtn").onclick = function() {
            var stEl = document.getElementById("aiCfgStatus");
            stEl.textContent = "Saving...";
            fetch(phpBase + "ai_tutor.php?action=save_config", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    provider: document.getElementById("aiProvSel").value,
                    api_key: document.getElementById("aiKeyInp").value,
                    model: document.getElementById("aiModelSel").value,
                    ollama_url: document.getElementById("aiOlUrl").value,
                    ollama_model: document.getElementById("aiOlMod").value,
                    lang: document.getElementById("aiLangSel").value,
                    level: document.getElementById("aiLvlSel").value
                })
            }).then(function(r) { return r.json(); }).then(function(d) {
                if (d && d.ok) {
                    document.getElementById("aiKeyInp").value = "";
                    document.getElementById("deAiBadge").textContent = document.getElementById("aiLvlSel").value + " · " + document.getElementById("aiProvSel").value.toUpperCase();
                    stEl.textContent = "✓ Saved on MAMP!";
                    setTimeout(function() { document.getElementById("deAiSettingsBox").style.display = "none"; }, 700);
                } else {
                    stEl.textContent = "Error saving settings.";
                }
            }).catch(function() { stEl.textContent = "Connection error."; });
        };

        document.getElementById("deAiClearBtn").onclick = function() {
            aiHistory = [];
            renderWelcome();
        };
        document.getElementById("deAiSendBtn").onclick = sendAiMessage;
        document.getElementById("deAiInput").addEventListener("keydown", function(e) {
            if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendAiMessage(); }
        });
        document.getElementById("deAiMsgs").addEventListener("click", function(e) {
            var sp = e.target.closest("strong.de-ai-spk");
            if (sp) speakGerman(sp.textContent);
        });

        loadAiStatus();
        renderWelcome();
        return m;
    }

    function loadAiStatus() {
        fetch(phpBase + "ai_tutor.php?action=status").then(function(r) { return r.json(); }).then(function(d) {
            if (!d || !d.ok) return;
            document.getElementById("aiProvSel").value = d.provider || "gemini";
            document.getElementById("aiProvSel").onchange();
            document.getElementById("aiLvlSel").value = d.level || "A1";
            document.getElementById("aiLangSel").value = "en";
            document.getElementById("aiModelSel").value = d.model || "gemini-3.1-flash-lite";
            document.getElementById("aiOlUrl").value = d.ollama_url || "http://127.0.0.1:11434";
            document.getElementById("aiOlMod").value = d.ollama_model || "qwen2.5:3b";
            document.getElementById("deAiBadge").textContent = (d.level || "A1") + " · " + String(d.provider || "gemini").toUpperCase();
            var stEl = document.getElementById("aiCfgStatus");
            if (d.provider === "gemini" && !d.hasKey) {
                stEl.textContent = "Paste your free Gemini API Key above (or choose Ollama).";
                document.getElementById("deAiSettingsBox").style.display = "block";
            } else {
                stEl.textContent = d.provider === "gemini" ? "✓ Gemini API Key saved on MAMP" : "✓ Local Ollama ready";
            }
        }).catch(function() {});
    }

    function appendMsg(role, text) {
        var box = document.getElementById("deAiMsgs");
        var div = document.createElement("div");
        div.className = "de-ai-msg " + (role === "user" ? "user" : "bot");
        if (role === "user") {
            div.textContent = text;
        } else {
            div.innerHTML = formatBotHtml(text);
            var dePart = extractGermanForPlay(text);
            if (dePart && String(text || "").indexOf("⚠️") !== 0) {
                var bar = document.createElement("div");
                bar.className = "de-ai-mini-bar";
                var btn = document.createElement("button");
                btn.type = "button"; btn.className = "de-ai-play"; btn.innerHTML = "&#9654; Listen German";
                btn.onclick = function() { speakGerman(dePart); };
                bar.appendChild(btn);
                div.appendChild(bar);
            }
        }
        box.appendChild(div);
        box.scrollTop = box.scrollHeight;
        return div;
    }

    function renderWelcome() {
        var box = document.getElementById("deAiMsgs");
        if (!box) return;
        box.innerHTML = "";
        appendMsg("bot", "Hallo! **Ich bin dein DeutschAkademie AI-Lehrer (A1 / A2).**\n\nClick any bold German sentence to hear KatjaNeural, or choose Role-Play Chat, Grammar Check, Explain Rule, or Mini Drill above.");
    }

    function sendAiMessage(forcedText, forcedMode) {
        var inp = document.getElementById("deAiInput");
        var txt = (typeof forcedText === "string" ? forcedText : inp.value).trim();
        if (!txt) return;
        if (forcedMode) {
            aiMode = forcedMode;
            document.querySelectorAll("#deAiTutorModal .de-ai-mtab").forEach(function(x) {
                x.classList.toggle("active", x.getAttribute("data-aimode") === forcedMode);
            });
        }
        inp.value = "";
        appendMsg("user", txt);
        var btn = document.getElementById("deAiSendBtn");
        btn.disabled = true;
        var waitEl = appendMsg("bot", "Thinking...");

        fetch(phpBase + "ai_tutor.php?action=chat", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode: aiMode, message: txt, history: aiHistory })
        }).then(function(r) { return r.json(); }).then(function(d) {
            btn.disabled = false;
            waitEl.remove();
            if (d && d.ok && d.reply) {
                aiHistory.push({ role: "user", text: txt }, { role: "assistant", text: d.reply });
                if (aiHistory.length > 12) aiHistory = aiHistory.slice(-12);
                appendMsg("bot", d.reply);
                if (window.deLogActivity) window.deLogActivity("drills", 1);
            } else {
                appendMsg("bot", "⚠️ " + ((d && d.error) || "Could not reach AI."));
                if (d && d.need_setup) document.getElementById("deAiSettingsBox").style.display = "block";
            }
        }).catch(function() {
            btn.disabled = false;
            waitEl.remove();
            appendMsg("bot", "⚠️ Network error connecting to php/ai_tutor.php.");
        });
    }

    window.openAiTutor = function(prefill, mode) {
        var m = ensureModal();
        m.style.display = "flex";
        if (prefill) {
            sendAiMessage(prefill, mode || "check");
        } else {
            var inp = document.getElementById("deAiInput");
            if (inp) inp.focus();
        }
    };
    window.closeAiTutor = function() {
        var m = document.getElementById("deAiTutorModal");
        if (m) m.style.display = "none";
        if (aiAudio) { try { aiAudio.pause(); } catch (e) {} }
    };

    // Mount ✦ AI button in top navbar
    var nav = document.querySelector("header nav") || document.querySelector("nav");
    if (nav && !document.getElementById("deDictNavBtn")) {
        var dSep = document.createElement("span");
        dSep.style.cssText = "color:rgba(212,170,82,0.55);margin:0 5px;";
        dSep.textContent = "|";
        var dl = document.createElement("a");
        dl.id = "deDictNavBtn";
        dl.href = phpBase + "dictionary.html";
        dl.textContent = "Lexicon";
        dl.title = "Open Advanced Trilingual Lexicon DE/EN/AR (Option+D)";
        dl.style.cssText = "color:#f7e7c1;font-weight:700;text-decoration:none;font-size:13px;";
        nav.appendChild(dSep);
        nav.appendChild(dl);
    }
    if (nav && !document.getElementById("deAiNavBtn")) {
        var sep = document.createElement("span");
        sep.style.cssText = "color:rgba(212,170,82,0.55);margin:0 6px;";
        sep.textContent = "|";
        var b = document.createElement("button");
        b.type = "button"; b.id = "deAiNavBtn";
        b.innerHTML = "&#10022; AI";
        b.title = "Open DeutschAkademie AI Tutor (Cmd+J)";
        b.addEventListener("click", function() { window.openAiTutor(); });
        nav.appendChild(sep);
        nav.appendChild(b);
    }

    // Add "✦ AI Check" shortcuts inside Tagebuch & Exam Schreiben
    setTimeout(function() {
        var tbBtn = document.getElementById("tbCheckBtn");
        if (tbBtn && !document.getElementById("tbAiCheckBtn")) {
            var ab = document.createElement("button");
            ab.type = "button"; ab.id = "tbAiCheckBtn"; ab.className = "de-btn-dark";
            ab.innerHTML = "&#10022; AI Check";
            ab.onclick = function() {
                var val = (document.getElementById("tbBodyArea") && document.getElementById("tbBodyArea").value || "").trim();
                if (!val) { alert("Write your German entry first!"); return; }
                window.openAiTutor(val, "check");
            };
            tbBtn.parentNode.insertBefore(ab, tbBtn.nextSibling);
        }
        var emTa = document.getElementById("emailDraftArea");
        if (emTa && !document.getElementById("emAiCheckBtn")) {
            var wc = document.getElementById("emailWordCount");
            if (wc && wc.parentNode) {
                var eb = document.createElement("button");
                eb.type = "button"; eb.id = "emAiCheckBtn"; eb.className = "de-btn-dark";
                eb.innerHTML = "&#10022; AI Grade Email";
                eb.onclick = function() {
                    var val = (emTa.value || "").trim();
                    if (!val) { alert("Write your German email draft first!"); return; }
                    window.openAiTutor(val, "check");
                };
                wc.parentNode.appendChild(eb);
            }
        }
    }, 350);

    document.addEventListener("keydown", function(e) {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
            e.preventDefault();
            window.openAiTutor();
        } else if (e.altKey && e.key.toLowerCase() === "d") { e.preventDefault(); window.location.href = phpBase + "dictionary.html"; }
        else if (e.key === "Escape") {
            window.closeAiTutor();
        }
    });
})();

// === Gen-4 AI Voice Chat (Mic STT + Auto-Speak + Quick A1/A2 Scenarios) ===
(function() {
    if (window.__deAiVoiceUpgraded) return;
    window.__deAiVoiceUpgraded = true;
    var phpBase = (window.location.pathname.indexOf("/pages/") !== -1) ? "" : "php/";
    var autoSpeak = false;
    var sttRec = null;
    var sttOn = false;
    var vAudio = new Audio();
    var vSeq = 0;

    var st = document.createElement("style");
    st.textContent = [
        ".de-ai-scen-bar{display:flex;flex-wrap:wrap;gap:5px;padding:6px 12px;background:#faf4e6;border-bottom:1px dashed rgba(201,154,62,0.65);align-items:center;}",
        "body.de-night-mode .de-ai-scen-bar{background:#1d1215 !important;border-color:#8d6d31 !important;}",
        ".de-ai-scen{background:#f5ecd6;border:1px solid #c99a3e;color:#3c0811;border-radius:999px;padding:2px 9px;font-size:11.5px;font-weight:700;cursor:pointer;}",
        ".de-ai-scen:hover{background:#3c0811;color:#f7e7c1;}",
        "body.de-night-mode .de-ai-scen{background:#2d1c21 !important;color:#f5e3ba !important;border-color:#9e7b38 !important;}",
        "#deAiMicBtn{background:#f5ecd6;color:#3c0811;border:1.5px solid #c99a3e;border-radius:6px;padding:9px 11px;font-size:14px;font-weight:800;cursor:pointer;line-height:1;}",
        "#deAiMicBtn.rec{background:#a31628 !important;color:#fff !important;border-color:#ff7b89 !important;animation:dePulseMic 1s infinite;}",
        "@keyframes dePulseMic{0%,100%{opacity:1;}50%{opacity:0.55;}}",
        "#deAiAutoSpkBtn.on{background:#c99a3e !important;color:#2b060d !important;border-color:#fff0c7 !important;}"
    ].join("\n");
    document.head.appendChild(st);

    function playDe(txt) {
        var clean = String(txt || "").replace(/[*_`#]/g, "").trim();
        if (!clean) return;
        vSeq++; var seq = vSeq;
        fetch(phpBase + "speak.php?rate=0.8&text=" + encodeURIComponent(clean))
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (seq !== vSeq || !d || !d.ok || !d.audio_url) return;
                var u = d.audio_url;
                if (phpBase === "php/" && u.indexOf("http") !== 0 && u.indexOf("/") !== 0 && u.indexOf("php/") !== 0) u = "php/" + u;
                vAudio.src = u; vAudio.play().catch(function() {});
            }).catch(function() {});
    }

    function wireVoiceUi() {
        var modal = document.getElementById("deAiTutorModal");
        if (!modal || document.getElementById("deAiMicBtn")) return;

        // Auto-Speak toggle button in header
        var cfgBtn = document.getElementById("deAiCfgToggle");
        if (cfgBtn && cfgBtn.parentNode) {
            var ab = document.createElement("button");
            ab.type = "button"; ab.id = "deAiAutoSpkBtn"; ab.className = "de-ai-hbtn";
            ab.innerHTML = "&#128266; Auto-Speak: OFF";
            ab.onclick = function() {
                autoSpeak = !autoSpeak;
                ab.classList.toggle("on", autoSpeak);
                ab.innerHTML = autoSpeak ? "&#128266; Auto-Speak: ON" : "&#128266; Auto-Speak: OFF";
            };
            cfgBtn.parentNode.insertBefore(ab, cfgBtn);
        }

        // Quick A1/A2 Role-Play scenarios bar
        var modesBar = modal.querySelector(".de-ai-modes");
        if (modesBar && !document.getElementById("deAiScenBar")) {
            var sbar = document.createElement("div");
            sbar.id = "deAiScenBar"; sbar.className = "de-ai-scen-bar";
            sbar.innerHTML = '<span style="font-size:11px;font-weight:800;color:#7a6238;">Quick A1/A2 Role-Play:</span>' +
                '<button type="button" class="de-ai-scen" data-sc="Start a short A1 role-play: You are a waiter in a Berlin Café and I am a guest. Greet me and ask what I want to drink.">&#9749; Im Café</button>' +
                '<button type="button" class="de-ai-scen" data-sc="Start a short A1/A2 role-play: You are a doctor receptionist and I want to book an appointment.">&#129658; Beim Arzt</button>' +
                '<button type="button" class="de-ai-scen" data-sc="Start a short A1/A2 role-play: At the airport check-in desk in Frankfurt. Ask for my passport and ticket.">&#9992; Flughafen</button>' +
                '<button type="button" class="de-ai-scen" data-sc="Start a short A1 role-play: We just met at a German course. Introduce yourself simply and ask about me.">&#128075; Kennenlernen</button>' +
                '<button type="button" class="de-ai-scen" data-sc="Start a short A1/A2 role-play: At a German supermarket. Help me find items and tell me the price.">&#128722; Supermarkt</button>';
            modesBar.parentNode.insertBefore(sbar, modesBar.nextSibling);
            sbar.addEventListener("click", function(e) {
                var b = e.target.closest(".de-ai-scen");
                if (!b) return;
                autoSpeak = true;
                var abEl = document.getElementById("deAiAutoSpkBtn");
                if (abEl) { abEl.classList.add("on"); abEl.innerHTML = "&#128266; Auto-Speak: ON"; }
                var chatTab = modal.querySelector('.de-ai-mtab[data-aimode="chat"]');
                if (chatTab) chatTab.click();
                var inp = document.getElementById("deAiInput");
                inp.value = b.getAttribute("data-sc");
                document.getElementById("deAiSendBtn").click();
            });
        }

        // Mic button in footer
        var foot = modal.querySelector(".de-ai-foot");
        var sendBtn = document.getElementById("deAiSendBtn");
        if (foot && sendBtn) {
            var mic = document.createElement("button");
            mic.type = "button"; mic.id = "deAiMicBtn";
            mic.title = "Speak German (Voice Chat)";
            mic.innerHTML = "&#127908;";
            foot.insertBefore(mic, sendBtn);

            mic.onclick = function() {
                var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (!SR) { alert("Speech Recognition is not supported in this browser. Try Safari or Chrome with mic access enabled."); return; }
                if (sttOn && sttRec) { try { sttRec.stop(); } catch (e) {} return; }
                sttRec = new SR();
                sttRec.lang = "de-DE";
                sttRec.interimResults = true;
                sttRec.continuous = false;
                var inp = document.getElementById("deAiInput");
                var baseVal = inp.value ? (inp.value.trim() + " ") : "";
                sttOn = true; mic.classList.add("rec"); mic.innerHTML = "&#9632;";
                sttRec.onresult = function(ev) {
                    var tr = "";
                    for (var i = ev.resultIndex; i < ev.results.length; i++) tr += ev.results[i][0].transcript;
                    inp.value = (baseVal + tr).trim();
                };
                sttRec.onerror = function() { sttOn = false; mic.classList.remove("rec"); mic.innerHTML = "&#127908;"; };
                sttRec.onend = function() {
                    sttOn = false; mic.classList.remove("rec"); mic.innerHTML = "&#127908;";
                    if (autoSpeak && inp.value.trim()) {
                        document.getElementById("deAiSendBtn").click();
                    }
                };
                try { sttRec.start(); } catch (e) { sttOn = false; mic.classList.remove("rec"); mic.innerHTML = "&#127908;"; }
            };
        }

        // Auto-speak incoming bot messages when Auto-Speak is ON
        var msgs = document.getElementById("deAiMsgs");
        if (msgs) {
            var mo = new MutationObserver(function(muts) {
                if (!autoSpeak) return;
                muts.forEach(function(m) {
                    m.addedNodes.forEach(function(n) {
                        if (n.nodeType === 1 && n.classList.contains("bot")) {
                            var txt = (n.textContent || "").trim();
                            if (txt && txt !== "Thinking..." && txt.indexOf("⚠️") !== 0 && txt.indexOf("Ich bin dein DeutschAkademie") === -1) {
                                var bolds = Array.from(n.querySelectorAll("strong.de-ai-spk")).map(function(s) { return s.textContent.trim(); }).filter(Boolean);
                                if (bolds.length) playDe(bolds.join(" ... "));
                            }
                        }
                    });
                });
            });
            mo.observe(msgs, { childList: true });
        }
    }

    var origOpen = window.openAiTutor;
    if (typeof origOpen === "function") {
        window.openAiTutor = function(prefill, mode) {
            origOpen(prefill, mode);
            setTimeout(wireVoiceUi, 20);
        };
    }
})();
