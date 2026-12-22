(function() {
    var DATA = window.STUDY_EXTRAS_DATA || { declension_presets: [], stories: [] };
    var CUSTOM_KEY = "de_custom_vocab_v1";
    var READER_KEY = "de_reader_words_v1";
    var labRate = 0.7;
    var labAudio = null;
    var labSeq = 0;
    var labCache = {};

    function readLS(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
    function writeLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

    function speakCustom(text, rateOverride, onDone) {
        var clean = String(text || "").trim();
        if (!clean) { if (onDone) onDone(); return; }
        var r = (typeof rateOverride === "number") ? rateOverride : labRate;
        if (!labAudio) labAudio = new Audio();
        labSeq++;
        var seq = labSeq;
        var pRate = (r <= 0.2) ? 0.82 : 1.0;
        var key = r.toFixed(1) + "|" + clean;

        function runUrl(u) {
            if (seq !== labSeq || !u) { if (onDone) onDone(); return; }
            labAudio.onended = function() { if (seq === labSeq && onDone) onDone(); };
            labAudio.onerror = function() { if (seq === labSeq && onDone) onDone(); };
            labAudio.src = u;
            labAudio.load();
            labAudio.playbackRate = pRate;
            var p = labAudio.play();
            if (p && p.then) p.then(function() { if (seq === labSeq) labAudio.playbackRate = pRate; }).catch(function() { if (onDone) onDone(); });
        }
        if (labCache[key]) { runUrl(labCache[key]); return; }
        fetch("speak.php?rate=" + encodeURIComponent(r.toFixed(1)) + "&text=" + encodeURIComponent(clean))
            .then(function(res) { return res.json(); })
            .then(function(d) {
                if (d && d.ok && d.audio_url) { labCache[key] = d.audio_url; runUrl(d.audio_url); }
                else if (onDone) onDone();
            }).catch(function() { if (onDone) onDone(); });
    }
    window.deLabSpeak = speakCustom;

    // Shared Syllable & Pronunciation Analyzer
    function splitSyllables(word) {
        var clean = String(word || "").trim();
        if (!clean) return "—";
        if (clean.indexOf(" ") !== -1) return clean.split(/\s+/).map(splitSyllables).join(" · ");
        if (clean.indexOf("-") !== -1) return clean.split("-").map(splitSyllables).join("-");
        var stripped = clean.replace(/[.,!?;:„“"()]/g, "");
        if (stripped.length <= 4) return stripped;
        var lower = stripped.toLowerCase();
        var units = [], i = 0;
        while (i < stripped.length) {
            var rem = lower.slice(i), len = 1;
            if (rem.indexOf("sch") === 0) len = 3;
            else if (/^(ch|ck|ph|th|qu|ie|ei|eu|äu|au|ai)/.test(rem)) len = 2;
            units.push(stripped.slice(i, i + len));
            i += len;
        }
        var vPos = [];
        for (var k = 0; k < units.length; k++) if (/^[aeiouäöüy]/i.test(units[k])) vPos.push(k);
        if (vPos.length <= 1) return stripped;
        var splits = {};
        for (var p = 0; p < vPos.length - 1; p++) {
            var a = vPos[p], b = vPos[p + 1], cCnt = b - a - 1;
            if (cCnt === 0) splits[b] = true;
            else if (cCnt === 1) splits[a + 1] = true;
            else {
                var lc = units[b - 1].toLowerCase(), pc = units[b - 2].toLowerCase();
                if ((pc === "s" && (lc === "t" || lc === "p")) || ((lc === "r" || lc === "l") && /[bpdtgkf]/.test(pc))) splits[b - 2] = true;
                else splits[b - 1] = true;
            }
        }
        var out = "";
        for (var m = 0; m < units.length; m++) { if (m > 0 && splits[m]) out += "-"; out += units[m]; }
        return out;
    }

    function pronHints(text) {
        var lower = String(text || "").toLowerCase();
        var rules = [];
        if (/sch/.test(lower)) rules.push("sch = 'sh'");
        if (/\b(sp|st)/.test(lower)) rules.push("initial sp/st = 'shp / sht'");
        if (/ie/.test(lower)) rules.push("ie = long 'ee'");
        if (/ei|ai/.test(lower)) rules.push("ei/ai = 'eye'");
        if (/eu|äu/.test(lower)) rules.push("eu/äu = 'oy'");
        if (/au/.test(lower)) rules.push("au = 'ow'");
        if (/[aou]ch/.test(lower)) rules.push("hard ch (like Arabic خ)");
        else if (/ch/.test(lower)) rules.push("soft ch (breathy 'h' in 'huge')");
        if (/ä/.test(lower)) rules.push("ä = open 'eh'");
        if (/ö/.test(lower)) rules.push("ö = rounded 'eh'");
        if (/ü/.test(lower)) rules.push("ü = rounded 'ee'");
        if (/ß/.test(lower)) rules.push("ß = sharp 'ss'");
        if (/z|tz/.test(lower)) rules.push("z/tz = 'ts'");
        if (/\bv/.test(lower)) rules.push("initial v = 'f'");
        if (/w/.test(lower)) rules.push("w = 'v'");
        if (/\bj/.test(lower)) rules.push("j = 'y'");
        if (/[aeiouäöü]h/.test(lower)) rules.push("silent h lengthens vowel");
        return rules.length ? rules.join(" · ") : "Clear first-syllable stress & crisp final consonants.";
    }

    // =========================================================================
    // TAB 5: INTERACTIVE DECLENSION ENGINE
    // =========================================================================
    function adjStem(adj) {
        var a = String(adj || "").trim().toLowerCase();
        if (!a) return "";
        if (a === "hoch") return "hoh";
        if (a === "dunkel") return "dunkl";
        if (a === "teuer") return "teur";
        return a;
    }
    function buildDeclensionTable(art, noun, plural, adj, isWeak) {
        var g = (art === "die" || art === "das") ? art : "der";
        var n = String(noun || "Tisch").trim();
        var pl = String(plural || (n + "e")).trim();
        var a = adjStem(adj);

        var genNoun = n;
        if (g === "der" || g === "das") {
            if (isWeak) genNoun = /e$/.test(n) ? (n + "n") : (n + "en");
            else if (/[sßxz]$/.test(n.toLowerCase()) || n.length <= 5) genNoun = n + "es";
            else genNoun = n + "s";
        }
        var accDatNoun = (g === "der" && isWeak) ? (/e$/.test(n) ? (n + "n") : (n + "en")) : n;
        var datPl = /[ns]$/.test(pl.toLowerCase()) ? pl : (pl + "n");

        var defArt = {
            der: ["der", "den", "dem", "des"],
            die: ["die", "die", "der", "der"],
            das: ["das", "das", "dem", "des"],
            pl:  ["die", "die", "den", "der"]
        };
        var indArt = {
            der: ["ein", "einen", "einem", "eines"],
            die: ["eine", "eine", "einer", "einer"],
            das: ["ein", "ein", "einem", "eines"],
            pl:  ["keine", "keine", "keinen", "keiner"]
        };
        var weakAdj = {
            der: ["e", "en", "en", "en"],
            die: ["e", "e", "en", "en"],
            das: ["e", "e", "en", "en"],
            pl:  ["en", "en", "en", "en"]
        };
        var mixAdj = {
            der: ["er", "en", "en", "en"],
            die: ["e", "e", "en", "en"],
            das: ["es", "es", "en", "en"],
            pl:  ["en", "en", "en", "en"]
        };

        var cases = ["Nominativ (Subject)", "Akkusativ (Direct Obj)", "Dativ (Indirect)", "Genitiv (Possession)"];
        var rows = [];
        for (var i = 0; i < 4; i++) {
            var nForm = (i === 0) ? n : ((i === 3) ? genNoun : accDatNoun);
            var plForm = (i === 2) ? datPl : pl;
            var defPhrase = defArt[g][i] + (a ? (" " + a + weakAdj[g][i]) : "") + " " + nForm;
            var indPhrase = indArt[g][i] + (a ? (" " + a + mixAdj[g][i]) : "") + " " + nForm;
            var possPrefix = indArt[g][i].replace(/^ein/, "mein");
            var possPhrase = possPrefix + (a ? (" " + a + mixAdj[g][i]) : "") + " " + nForm;
            var plDef = defArt.pl[i] + (a ? (" " + a + weakAdj.pl[i]) : "") + " " + plForm;
            rows.push({ kase: cases[i], def: defPhrase, ind: indPhrase, poss: possPhrase, pl: plDef });
        }
        return rows;
    }

    function initDeclensionPanel() {
        var panel = document.getElementById("panelDeclension");
        if (!panel) return;
        var presetsHtml = (DATA.declension_presets || []).map(function(p, idx) {
            return '<button type="button" class="de-ex-chip" style="font-size:12px;" onclick="dePickDeclPreset(' + idx + ')">' + esc(p.art + " " + p.noun) + '</button>';
        }).join("");

        panel.innerHTML =
            '<div class="de-card" style="margin-bottom:14px;">' +
                '<strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">Interactive German Declension Engine (Nominativ · Akkusativ · Dativ · Genitiv)</strong>' +
                '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:11px 0;">' +
                    '<select id="decArt" class="de-input" onchange="deRenderDeclension()"><option value="der">der (Masc.)</option><option value="die">die (Fem.)</option><option value="das">das (Neut.)</option></select>' +
                    '<input id="decAdj" class="de-input" placeholder="Adjective (optional: neu, kalt)" value="groß" style="width:210px;" oninput="deRenderDeclension()">' +
                    '<input id="decNoun" class="de-input" placeholder="Noun (e.g. Tisch)" value="Tisch" style="width:165px;" oninput="deRenderDeclension()">' +
                    '<input id="decPlural" class="de-input" placeholder="Plural (e.g. Tische)" value="Tische" style="width:165px;" oninput="deRenderDeclension()">' +
                    '<label style="font-size:12.5px;color:#3c0811;font-weight:700;display:inline-flex;align-items:center;gap:4px;"><input type="checkbox" id="decWeak" onchange="deRenderDeclension()"> n-Declension</label>' +
                '</div>' +
                '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">' + presetsHtml + '</div>' +
                '<div id="decTableWrap"></div>' +
            '</div>';

        window.dePickDeclPreset = function(idx) {
            var p = DATA.declension_presets[idx];
            if (!p) return;
            document.getElementById("decArt").value = p.art;
            document.getElementById("decAdj").value = p.adj || "";
            document.getElementById("decNoun").value = p.noun;
            document.getElementById("decPlural").value = p.pl || "";
            document.getElementById("decWeak").checked = !!p.weak;
            window.deRenderDeclension();
        };
        window.deRenderDeclension = function() {
            var rows = buildDeclensionTable(
                document.getElementById("decArt").value,
                document.getElementById("decNoun").value,
                document.getElementById("decPlural").value,
                document.getElementById("decAdj").value,
                document.getElementById("decWeak").checked
            );
            var html = '<table class="de-gram-table"><tr><th>Case</th><th>Definite (the)</th><th>Indefinite (a / an)</th><th>Possessive (my)</th><th>Plural (the)</th></tr>';
            rows.forEach(function(r) {
                html += '<tr>' +
                    '<td><strong>' + esc(r.kase) + '</strong></td>' +
                    '<td><button type="button" class="de-ex-chip" style="font-size:12.5px;" onclick="deLabSpeak(' + esc(JSON.stringify(r.def)) + ')">&#9654; ' + esc(r.def) + '</button></td>' +
                    '<td><button type="button" class="de-ex-chip" style="font-size:12.5px;" onclick="deLabSpeak(' + esc(JSON.stringify(r.ind)) + ')">&#9654; ' + esc(r.ind) + '</button></td>' +
                    '<td><button type="button" class="de-ex-chip" style="font-size:12.5px;" onclick="deLabSpeak(' + esc(JSON.stringify(r.poss)) + ')">&#9654; ' + esc(r.poss) + '</button></td>' +
                    '<td><button type="button" class="de-ex-chip" style="font-size:12.5px;" onclick="deLabSpeak(' + esc(JSON.stringify(r.pl)) + ')">&#9654; ' + esc(r.pl) + '</button></td>' +
                '</tr>';
            });
            html += '</table>';
            document.getElementById("decTableWrap").innerHTML = html;
        };
        window.deRenderDeclension();
    }

    // =========================================================================
    // TAB 6: FREE PRONUNCIATION + SHADOWING MIC + SPEECH MATCH LAB
    // =========================================================================
    var mediaRec = null, recChunks = [], recBlobUrl = null, speechRec = null;

    function initSpeechLabPanel() {
        var panel = document.getElementById("panelSpeechLab");
        if (!panel) return;
        panel.innerHTML =
            '<div class="de-lab-grid">' +
                '<div class="de-card">' +
                    '<strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">Free German Pronunciation &amp; Syllable Analyzer</strong>' +
                    '<p style="font-size:13px;color:#5c492c;margin:6px 0 10px;">Type ANY German word or sentence to hear native KatjaNeural audio at 4 speeds, split syllables &amp; inspect phonetic rules.</p>' +
                    '<textarea id="spFreeInput" class="de-input" rows="3" style="width:100%;font-family:Georgia,serif;font-size:16px;box-sizing:border-box;">Entschuldigung, ich lerne jeden Tag Deutsch.</textarea>' +
                    '<div style="display:flex;flex-wrap:wrap;gap:7px;margin:10px 0;">' +
                        '<button type="button" class="de-btn-dark" onclick="deAnalyzeAndSpeak(0.7)">&#9654; Speak (0.7x)</button>' +
                        '<button type="button" class="de-btn-light" onclick="deAnalyzeAndSpeak(1.0)">1.0x Normal</button>' +
                        '<button type="button" class="de-btn-light" onclick="deAnalyzeAndSpeak(0.4)">0.4x Slow</button>' +
                        '<button type="button" class="de-btn-light" onclick="deAnalyzeAndSpeak(0.1)">0.1x Ultra Slow</button>' +
                    '</div>' +
                    '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px;">' +
                        ['Brötchen','Eichhörnchen','Waschmaschine','Krankenhaus','Sehenswürdigkeit','Ich möchte bitte zahlen.'].map(function(w) {
                            return '<button type="button" class="de-ex-chip" style="font-size:12px;" onclick="document.getElementById(\'spFreeInput\').value=' + esc(JSON.stringify(w)) + ';deAnalyzeAndSpeak(0.7);">' + esc(w) + '</button>';
                        }).join("") +
                    '</div>' +
                    '<div class="de-result-box">' +
                        '<div style="font-size:13px;margin-bottom:6px;"><strong>Syllables:</strong> <span id="spSylOut" style="font-family:Georgia,serif;font-size:16px;color:#3c0811;font-weight:700;">—</span></div>' +
                        '<div style="font-size:13px;color:#5c492c;"><strong>Phonetic Rules:</strong> <span id="spRulesOut">—</span></div>' +
                    '</div>' +
                '</div>' +

                '<div class="de-card">' +
                    '<strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">Shadowing Mic Studio &amp; Speech Check (de-DE)</strong>' +
                    '<p style="font-size:13px;color:#5c492c;margin:6px 0 10px;">1) Listen to KatjaNeural on the left. 2) Record your voice to compare side-by-side, or run live German Speech Recognition.</p>' +
                    '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">' +
                        '<button type="button" class="de-btn-dark" id="spRecBtn" onclick="deToggleMicRecord()">&#127908; Record My Voice</button>' +
                        '<button type="button" class="de-btn-light" id="spPlayMineBtn" onclick="dePlayMyRecording()" disabled>&#9654; Play My Recording</button>' +
                        '<button type="button" class="de-btn-light" onclick="deCompareBoth()">&#8646; Native &rarr; Mine</button>' +
                    '</div>' +
                    '<audio id="spMineAudio" controls style="width:100%;height:34px;margin-bottom:12px;display:none;"></audio>' +
                    '<div style="border-top:1px dashed #c99a3e;padding-top:10px;">' +
                        '<strong style="font-size:13.5px;color:#3c0811;">Live German Speech Recognition (Browser Mic)</strong>' +
                        '<div style="display:flex;gap:8px;margin:8px 0;flex-wrap:wrap;">' +
                            '<button type="button" class="de-btn-dark" id="spSttBtn" onclick="deStartGermanSTT()">&#127897; Speak &amp; Score Match</button>' +
                            '<span id="spSttStatus" style="font-size:12.5px;color:#7a6238;align-self:center;">Ready</span>' +
                        '</div>' +
                        '<div class="de-result-box" id="spSttOut" style="font-size:13.5px;color:#3c0811;">Press "Speak & Score Match" and read the German text aloud.</div>' +
                    '</div>' +
                '</div>' +
            '</div>';

        window.deAnalyzeAndSpeak = function(rate) {
            var txt = (document.getElementById("spFreeInput").value || "").trim();
            document.getElementById("spSylOut").textContent = splitSyllables(txt);
            document.getElementById("spRulesOut").textContent = pronHints(txt);
            speakCustom(txt, rate);
        };
        window.deToggleMicRecord = function() {
            var btn = document.getElementById("spRecBtn");
            if (mediaRec && mediaRec.state === "recording") {
                mediaRec.stop();
                btn.innerHTML = "&#127908; Record My Voice";
                return;
            }
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
                alert("Microphone recording is not supported in this browser context.");
                return;
            }
            navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream) {
                recChunks = [];
                mediaRec = new MediaRecorder(stream);
                mediaRec.ondataavailable = function(e) { if (e.data && e.data.size > 0) recChunks.push(e.data); };
                mediaRec.onstop = function() {
                    stream.getTracks().forEach(function(t) { t.stop(); });
                    var blob = new Blob(recChunks, { type: "audio/mp4" });
                    if (recBlobUrl) URL.revokeObjectURL(recBlobUrl);
                    recBlobUrl = URL.createObjectURL(blob);
                    var aEl = document.getElementById("spMineAudio");
                    aEl.src = recBlobUrl;
                    aEl.style.display = "block";
                    document.getElementById("spPlayMineBtn").disabled = false;
                };
                mediaRec.start();
                btn.innerHTML = "&#9632; Stop Recording";
            }).catch(function() {
                alert("Please allow microphone permission in Safari to record your voice.");
            });
        };
        window.dePlayMyRecording = function() {
            var aEl = document.getElementById("spMineAudio");
            if (aEl && aEl.src) { aEl.currentTime = 0; aEl.play().catch(function() {}); }
        };
        window.deCompareBoth = function() {
            var txt = (document.getElementById("spFreeInput").value || "").trim();
            speakCustom(txt, 0.7, function() {
                setTimeout(function() { window.dePlayMyRecording(); }, 350);
            });
        };
        window.deStartGermanSTT = function() {
            var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            var out = document.getElementById("spSttOut");
            var st = document.getElementById("spSttStatus");
            if (!SR) {
                out.textContent = "SpeechRecognition is not enabled in this browser. Use 'Record My Voice' above to compare your audio directly!";
                return;
            }
            if (speechRec) { try { speechRec.stop(); } catch (e) {} }
            speechRec = new SR();
            speechRec.lang = "de-DE";
            speechRec.interimResults = false;
            speechRec.maxAlternatives = 1;
            st.textContent = "Listening (de-DE)... Speak now!";
            speechRec.onresult = function(ev) {
                var heard = (ev.results[0] && ev.results[0][0]) ? ev.results[0][0].transcript : "";
                var target = (document.getElementById("spFreeInput").value || "").trim();
                var norm = function(s) { return s.toLowerCase().replace(/[.,!?;:„“"()]/g, "").trim().split(/\s+/).filter(Boolean); };
                var tw = norm(target), hw = norm(heard), hits = 0;
                tw.forEach(function(w) { if (hw.indexOf(w) !== -1) hits++; });
                var pct = tw.length ? Math.round((hits / tw.length) * 100) : 0;
                st.textContent = "Match: " + pct + "%";
                out.innerHTML = '<div><strong>Heard:</strong> ' + esc(heard) + '</div><div style="margin-top:4px;"><strong>Match Score:</strong> <span style="color:' + (pct >= 80 ? '#1f5c2a' : '#8c2335') + ';font-weight:700;">' + pct + '%</span></div>';
                if (window.deLogActivity) window.deLogActivity("drills", 1);
            };
            speechRec.onerror = function(ev) { st.textContent = "Mic error: " + (ev.error || "blocked"); };
            speechRec.start();
        };
        document.getElementById("spSylOut").textContent = splitSyllables(document.getElementById("spFreeInput").value);
        document.getElementById("spRulesOut").textContent = pronHints(document.getElementById("spFreeInput").value);
    }

    // =========================================================================
    // TAB 7: MY PERSONAL DICTIONARY (Synced to MAMP + Search + SRS)
    // =========================================================================
    function initCustomDictPanel() {
        var panel = document.getElementById("panelMyDict");
        if (!panel) return;
        panel.innerHTML =
            '<div class="de-card" style="margin-bottom:14px;">' +
                '<strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">Add Word or Phrase to My Personal Bank</strong>' +
                '<p style="font-size:12.5px;color:#6b4e24;margin:4px 0 10px;">Saved automatically on MAMP &middot; Appears instantly in Global Search (Cmd+K) &amp; Practice Flashcards (SRS).</p>' +
                '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-bottom:9px;">' +
                    '<select id="cdArt" class="de-input"><option value="der">der (Masc.)</option><option value="die">die (Fem.)</option><option value="das">das (Neut.)</option><option value="verb">Verb</option><option value="adj">Adjective</option><option value="phrase">Phrase</option></select>' +
                    '<input id="cdWord" class="de-input" placeholder="German word / phrase *">' +
                    '<input id="cdPlural" class="de-input" placeholder="Plural or note (optional)">' +
                    '<input id="cdEn" class="de-input" placeholder="English meaning *">' +
                    '<input id="cdEx" class="de-input" placeholder="Example sentence (optional)">' +
                '</div>' +
                '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
                    '<button type="button" class="de-btn-dark" onclick="deAddCustomEntry()">+ Save to My Bank</button>' +
                    '<input type="search" id="cdFilter" class="de-input" placeholder="Filter my dictionary..." style="width:220px;" oninput="deRenderCustomDict()">' +
                    '<span id="cdCountPill" style="font-size:12.5px;font-weight:700;color:#3c0811;">0 custom entries</span>' +
                '</div>' +
            '</div>' +
            '<div id="cdGrid" class="de-vocab-grid"></div>';

        window.deAddCustomEntry = function() {
            var art = document.getElementById("cdArt").value;
            var word = (document.getElementById("cdWord").value || "").trim();
            var pl = (document.getElementById("cdPlural").value || "").trim() || "—";
            var en = (document.getElementById("cdEn").value || "").trim();
            var ex = (document.getElementById("cdEx").value || "").trim();
            if (!word || !en) { alert("Please enter both German word and English meaning."); return; }
            var list = readLS(CUSTOM_KEY, []);
            if (!Array.isArray(list)) list = [];
            list.unshift({ id: "cv_" + Date.now(), art: art, word: word, pl: pl, en: en, ex: ex });
            writeLS(CUSTOM_KEY, list);
            document.getElementById("cdWord").value = "";
            document.getElementById("cdPlural").value = "";
            document.getElementById("cdEn").value = "";
            document.getElementById("cdEx").value = "";
            window.deRenderCustomDict();
        };
        window.deDeleteCustomEntry = function(id) {
            var list = readLS(CUSTOM_KEY, []).filter(function(x) { return x.id !== id; });
            writeLS(CUSTOM_KEY, list);
            window.deRenderCustomDict();
        };
        window.deRenderCustomDict = function() {
            var list = readLS(CUSTOM_KEY, []);
            if (!Array.isArray(list)) list = [];
            var q = (document.getElementById("cdFilter").value || "").trim().toLowerCase();
            var filtered = list.filter(function(x) {
                return !q || (x.art + " " + x.word + " " + x.en + " " + x.ex).toLowerCase().indexOf(q) !== -1;
            });
            document.getElementById("cdCountPill").textContent = list.length + " custom entries";
            var grid = document.getElementById("cdGrid");
            if (!filtered.length) {
                grid.innerHTML = '<div class="de-card" style="grid-column:1/-1;text-align:center;color:#7a6238;">No custom entries yet. Add any German word you encounter above!</div>';
                return;
            }
            grid.innerHTML = filtered.map(function(v) {
                var badgeCls = (v.art === "der" || v.art === "die" || v.art === "das") ? ("art-" + v.art) : "art-adj";
                var spk = (v.art === "der" || v.art === "die" || v.art === "das") ? (v.art + " " + v.word) : v.word;
                return '<article class="de-vocab-card">' +
                    '<div>' +
                        '<div class="de-vocab-top">' +
                            '<div><span class="de-art-badge ' + badgeCls + '">' + esc(v.art) + '</span> <span class="de-vocab-word">' + esc(v.word) + '</span></div>' +
                            '<div style="display:flex;gap:5px;">' +
                                '<button type="button" class="de-spk-mini" onclick="deLabSpeak(' + esc(JSON.stringify(spk)) + ')">&#9654;</button>' +
                                '<button type="button" class="de-btn-light" style="padding:2px 7px;" onclick="deDeleteCustomEntry(' + esc(JSON.stringify(v.id)) + ')">&times;</button>' +
                            '</div>' +
                        '</div>' +
                        '<div class="de-vocab-meta" style="margin-top:4px;">Note/Plural: ' + esc(v.pl) + ' · Syllables: ' + esc(splitSyllables(v.word)) + '</div>' +
                        '<div class="de-vocab-en" style="margin-top:4px;">' + esc(v.en) + '</div>' +
                    '</div>' +
                    (v.ex ? '<div class="de-vocab-ex"><span>' + esc(v.ex) + '</span><button type="button" class="de-spk-mini" style="height:24px;min-width:28px;" onclick="deLabSpeak(' + esc(JSON.stringify(v.ex)) + ')">&#9654;</button></div>' : '') +
                '</article>';
            }).join("");
        };
        window.deRenderCustomDict();
        window.addEventListener("de-storage-synced", window.deRenderCustomDict);
    }

    // =========================================================================
    // TAB 8: GRADED READER (LINGQ-STYLE WORD STATUS + LINE AUDIO + COMPREHENSION)
    // =========================================================================
    var curStoryIdx = 0, storyPlaying = false, storyLineIdx = 0, selectedReaderWord = "";

    function initStoriesPanel() {
        var panel = document.getElementById("panelStories");
        if (!panel) return;
        var stCss = document.createElement("style");
        stCss.textContent = [
            ".de-rdr-word{cursor:pointer;border-radius:3px;padding:1px 2px;transition:background 0.12s ease;}",
            ".de-rdr-word.st-new{background:rgba(212,170,82,0.34);border-bottom:1.5px solid #c99a3e;}",
            ".de-rdr-word.st-learn{background:rgba(214,140,46,0.28);border-bottom:1.5px solid #b86e14;}",
            ".de-rdr-word.st-known{background:transparent;border-bottom:1px dotted rgba(46,91,52,0.35);}",
            ".de-rdr-line{padding:9px 11px;border-radius:6px;border:1px solid rgba(201,154,62,0.45);background:#fdf9f0;margin-bottom:8px;}",
            ".de-rdr-line.playing{border-color:#3c0811;background:#fff9eb;box-shadow:0 0 0 2px rgba(60,8,17,0.15);}",
            ".de-rdr-hide-en .de-rdr-en{filter:blur(5px);cursor:pointer;user-select:none;}",
            ".de-rdr-hide-en .de-rdr-en.rev{filter:none;}"
        ].join("");
        document.head.appendChild(stCss);

        var opts = (DATA.stories || []).map(function(s, i) {
            return '<option value="' + i + '">' + esc("[" + s.level + "] " + s.title) + '</option>';
        }).join("");

        panel.innerHTML =
            '<div class="de-filter-bar">' +
                '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
                    '<select id="rdrStorySelect" class="de-input" onchange="deLoadStory(parseInt(this.value,10))">' + opts + '</select>' +
                    '<button type="button" class="de-btn-dark" id="rdrPlayBtn" onclick="deTogglePlayStory()">&#9654; Listen Story</button>' +
                    '<button type="button" class="de-btn-light" id="rdrEnBtn" onclick="deToggleStoryEn()">Hide EN</button>' +
                '</div>' +
                '<div style="font-size:12px;color:#5c492c;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
                    '<span><strong style="background:rgba(212,170,82,0.34);padding:1px 6px;border-radius:3px;">New</strong></span>' +
                    '<span><strong style="background:rgba(214,140,46,0.28);padding:1px 6px;border-radius:3px;">Learning</strong></span>' +
                    '<span><strong style="border-bottom:1.5px dotted #2e5b34;padding:1px 4px;">Known</strong></span>' +
                '</div>' +
            '</div>' +
            '<div id="rdrInspector" class="de-card" style="display:none;margin-bottom:12px;background:#fff9eb;border-color:#3c0811;">' +
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
                    '<div>' +
                        '<strong id="rdrWordTitle" style="font-family:Georgia,serif;font-size:19px;color:#3c0811;">—</strong> ' +
                        '<span id="rdrWordSyl" style="font-size:12.5px;color:#7a6238;margin-left:6px;"></span>' +
                        '<div id="rdrWordRules" style="font-size:12.5px;color:#5c492c;margin-top:3px;"></div>' +
                    '</div>' +
                    '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                        '<button type="button" class="de-btn-dark" onclick="deLabSpeak(window._rdrCurWord, 0.7)">&#9654; 0.7x</button>' +
                        '<button type="button" class="de-btn-light" onclick="deLabSpeak(window._rdrCurWord, 0.4)">0.4x</button>' +
                        '<button type="button" class="de-btn-light" onclick="deSetWordStatus(\'new\')">New</button>' +
                        '<button type="button" class="de-btn-light" onclick="deSetWordStatus(\'learn\')">Learning</button>' +
                        '<button type="button" class="de-btn-light" style="background:#2e5b34;color:#fff;border-color:#2e5b34;" onclick="deSetWordStatus(\'known\')">&#10003; Known</button>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div class="de-lab-grid">' +
                '<div class="de-card" id="rdrLinesBox"></div>' +
                '<div class="de-card" id="rdrQuizBox"></div>' +
            '</div>';

        function wrapReaderWords(sentence) {
            var statuses = readLS(READER_KEY, {});
            return sentence.split(/([A-Za-zÄÖÜäöüß]+(?:-[A-Za-zÄÖÜäöüß]+)*)/).map(function(part, i) {
                if (i % 2 === 1) {
                    var st = statuses[part.toLowerCase()] || "new";
                    return '<span class="de-rdr-word st-' + st + '" data-rw="' + esc(part) + '">' + esc(part) + '</span>';
                }
                return esc(part);
            }).join("");
        }

        window.deLoadStory = function(idx) {
            storyPlaying = false;
            curStoryIdx = idx || 0;
            var s = DATA.stories[curStoryIdx];
            if (!s) return;
            var linesBox = document.getElementById("rdrLinesBox");
            linesBox.innerHTML = '<h3 style="font-family:Georgia,serif;color:#3c0811;margin:0 0 10px;">' + esc(s.title) + '</h3>' +
                s.lines.map(function(ln, li) {
                    return '<div class="de-rdr-line" data-rli="' + li + '">' +
                        '<div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start;">' +
                            '<div style="font-family:Georgia,serif;font-size:16.5px;line-height:1.55;color:#2c1412;">' + wrapReaderWords(ln.de) + '</div>' +
                            '<button type="button" class="de-spk-mini" onclick="deLabSpeak(' + esc(JSON.stringify(ln.de)) + ')">&#9654;</button>' +
                        '</div>' +
                        '<div class="de-rdr-en" onclick="this.classList.toggle(\'rev\')" style="font-size:13px;color:#6b4e24;margin-top:4px;">' + esc(ln.en) + '</div>' +
                    '</div>';
                }).join("");

            var qBox = document.getElementById("rdrQuizBox");
            qBox.innerHTML = '<h3 style="font-family:Georgia,serif;color:#3c0811;margin:0 0 10px;">Comprehension Check</h3>' +
                s.questions.map(function(q, qi) {
                    return '<div style="margin-bottom:12px;padding-bottom:10px;border-bottom:1px dashed rgba(201,154,62,0.5);">' +
                        '<div style="font-weight:700;font-size:14px;color:#3c0811;margin-bottom:6px;">' + (qi + 1) + '. ' + esc(q.q) + '</div>' +
                        '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
                            q.opts.map(function(op) {
                                return '<button type="button" class="de-btn-light" onclick="deCheckStoryQ(this,' + esc(JSON.stringify(op)) + ',' + esc(JSON.stringify(q.ans)) + ',' + esc(JSON.stringify(q.q)) + ')">' + esc(op) + '</button>';
                            }).join("") +
                        '</div>' +
                    '</div>';
                }).join("");
        };

        window.deCheckStoryQ = function(btn, chosen, ans, qText) {
            var wrap = btn.parentNode;
            var ok = chosen === ans;
            wrap.querySelectorAll("button").forEach(function(b) {
                b.disabled = true;
                if (b.textContent === ans) { b.style.background = "#2e5b34"; b.style.color = "#fff"; b.style.borderColor = "#2e5b34"; }
                else if (b === btn && !ok) { b.style.background = "#8c2335"; b.style.color = "#fff"; b.style.borderColor = "#8c2335"; }
            });
            if (!ok && window.deAddMistake) {
                window.deAddMistake({ uid: "story::" + qText, source: "Stories", prompt: qText, correct: ans, userAns: chosen, explain: "From Graded Reader", audio: ans });
            } else if (ok && window.deLogActivity) {
                window.deLogActivity("stories", 1);
            }
        };

        document.getElementById("rdrLinesBox").addEventListener("click", function(e) {
            var wEl = e.target.closest(".de-rdr-word");
            if (!wEl) return;
            selectedReaderWord = wEl.getAttribute("data-rw") || "";
            window._rdrCurWord = selectedReaderWord;
            document.getElementById("rdrInspector").style.display = "block";
            document.getElementById("rdrWordTitle").textContent = selectedReaderWord;
            document.getElementById("rdrWordSyl").textContent = "[" + splitSyllables(selectedReaderWord) + "]";
            document.getElementById("rdrWordRules").textContent = pronHints(selectedReaderWord);
            speakCustom(selectedReaderWord, 0.7);
        });

        window.deSetWordStatus = function(status) {
            if (!selectedReaderWord) return;
            var map = readLS(READER_KEY, {});
            map[selectedReaderWord.toLowerCase()] = status;
            writeLS(READER_KEY, map);
            document.querySelectorAll('.de-rdr-word').forEach(function(el) {
                if ((el.getAttribute("data-rw") || "").toLowerCase() === selectedReaderWord.toLowerCase()) {
                    el.classList.remove("st-new", "st-learn", "st-known");
                    el.classList.add("st-" + status);
                }
            });
        };

        window.deToggleStoryEn = function() {
            var box = document.getElementById("rdrLinesBox");
            box.classList.toggle("de-rdr-hide-en");
            document.getElementById("rdrEnBtn").textContent = box.classList.contains("de-rdr-hide-en") ? "Show EN" : "Hide EN";
        };

        window.deTogglePlayStory = function() {
            var btn = document.getElementById("rdrPlayBtn");
            if (storyPlaying) {
                storyPlaying = false;
                labSeq++;
                if (labAudio) { try { labAudio.pause(); } catch (e) {} }
                document.querySelectorAll(".de-rdr-line.playing").forEach(function(x) { x.classList.remove("playing"); });
                btn.innerHTML = "&#9654; Listen Story";
                return;
            }
            var s = DATA.stories[curStoryIdx];
            if (!s) return;
            storyPlaying = true;
            storyLineIdx = 0;
            btn.innerHTML = "&#9632; Stop Story";
            function stepLine() {
                if (!storyPlaying || storyLineIdx >= s.lines.length) {
                    storyPlaying = false;
                    document.querySelectorAll(".de-rdr-line.playing").forEach(function(x) { x.classList.remove("playing"); });
                    btn.innerHTML = "&#9654; Listen Story";
                    return;
                }
                document.querySelectorAll(".de-rdr-line.playing").forEach(function(x) { x.classList.remove("playing"); });
                var el = document.querySelector('.de-rdr-line[data-rli="' + storyLineIdx + '"]');
                if (el) el.classList.add("playing");
                speakCustom(s.lines[storyLineIdx].de, 0.7, function() {
                    if (!storyPlaying) return;
                    storyLineIdx++;
                    setTimeout(stepLine, 400);
                });
            }
            stepLine();
        };

        window.deLoadStory(0);
    }

    initDeclensionPanel();
    initSpeechLabPanel();
    initCustomDictPanel();
    initStoriesPanel();
})();
