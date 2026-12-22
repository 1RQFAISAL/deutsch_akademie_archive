(function() {
    if (window.__deStudyGen5Loaded) return;
    window.__deStudyGen5Loaded = true;
    var CUSTOM_KEY = "de_custom_vocab_v1";
    var g5Audio = new Audio();
    var g5Seq = 0;

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function readLS(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
    function writeLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function speakDe(txt, rate) {
        if (!txt) return;
        g5Seq++; var seq = g5Seq;
        fetch("speak.php?rate=" + encodeURIComponent(String(rate || 0.9)) + "&text=" + encodeURIComponent(txt))
            .then(function(r) { return r.json(); }).then(function(d) {
                if (seq !== g5Seq || !d || !d.ok || !d.audio_url) return;
                g5Audio.src = d.audio_url; g5Audio.play().catch(function() {});
            }).catch(function() {});
    }

    var st = document.createElement("style");
    st.textContent = [
        ".g5-art-der{background:#1e4b7a;color:#fff;padding:2px 8px;border-radius:999px;font-weight:800;font-size:12px;}",
        ".g5-art-die{background:#8c2335;color:#fff;padding:2px 8px;border-radius:999px;font-weight:800;font-size:12px;}",
        ".g5-art-das{background:#266039;color:#fff;padding:2px 8px;border-radius:999px;font-weight:800;font-size:12px;}",
        ".g5-lego-stage{background:#fdf9f0;border:2px solid #c99a3e;border-radius:9px;padding:18px;margin-bottom:14px;}",
        "body.de-night-mode .g5-lego-stage{background:#221419 !important;border-color:#9e7b38 !important;}",
        ".g5-blocks{display:flex;flex-wrap:wrap;gap:9px;margin:14px 0;align-items:stretch;}",
        ".g5-blk{border-radius:8px;padding:10px 14px;border:2px solid;display:flex;flex-direction:column;gap:3px;min-width:92px;transition:transform 0.2s;}",
        ".g5-blk.clickable{cursor:pointer;}.g5-blk.clickable:hover{transform:translateY(-3px);}",
        ".g5-blk-subj{background:#e4effa;border-color:#1e4b7a;color:#123458;}",
        ".g5-blk-verb{background:#fbe6ea;border-color:#8c2335;color:#6e1222;}",
        ".g5-blk-time{background:#fff1d6;border-color:#b86b00;color:#734200;}",
        ".g5-blk-obj{background:#e3f4e6;border-color:#266039;color:#154224;}",
        ".g5-blk-conn{background:#f0e7fa;border-color:#693899;color:#46206b;}",
        ".g5-dropzone{border:2px dashed #c99a3e;border-radius:10px;background:#fdf9f0;padding:24px;text-align:center;cursor:pointer;transition:0.15s;}",
        ".g5-dropzone:hover,.g5-dropzone.over{background:#f5ecd6;border-color:#3c0811;}",
        "body.de-night-mode .g5-dropzone{background:#221419 !important;border-color:#9e7b38 !important;}"
    ].join("\n");
    document.head.appendChild(st);

    // =========================================================================
    // TAB 14: GENDER MEMORY LAB + LEGO WORD-ORDER BOARD
    // =========================================================================
    var glPanel = document.getElementById("panelGenderLego");
    if (glPanel && !glPanel.dataset.init) {
        glPanel.dataset.init = "1";
        glPanel.innerHTML =
            '<div class="de-filter-bar"><div class="de-sub-tabs" id="glSubTabs">' +
                '<button type="button" class="de-sub-tab active" data-gl="glGender">1. der / die / das Memory Lab</button>' +
                '<button type="button" class="de-sub-tab" data-gl="glLego">2. Lego Word-Order Board (A1/A2)</button>' +
            '</div></div>' +
            '<div id="glGender" class="gl-sub"></div>' +
            '<div id="glLego" class="gl-sub" style="display:none;"></div>';

        glPanel.querySelectorAll("#glSubTabs .de-sub-tab").forEach(function(b) {
            b.onclick = function() {
                glPanel.querySelectorAll("#glSubTabs .de-sub-tab").forEach(function(x) { x.classList.remove("active"); });
                glPanel.querySelectorAll(".gl-sub").forEach(function(x) { x.style.display = "none"; });
                b.classList.add("active");
                document.getElementById(b.getAttribute("data-gl")).style.display = "block";
            };
        });

        // --- Part A: der/die/das Memory Lab ---
        var suffixRules = [
            { art: "der", ends: "-er · -ig · -ling · -ismus · -or · Days · Months · Seasons", ex: "der Lehrer, der Honig, der Frühling, der Montag, der Motor" },
            { art: "die", ends: "-ung · -heit · -keit · -schaft · -tion · -tät · -ei · -ik", ex: "die Zeitung, die Freiheit, die Möglichkeit, die Station, die Bäckerei" },
            { art: "das", ends: "-chen · -lein · -ment · -um · -ma · -o · Infinitive Nouns", ex: "das Mädchen, das Dokument, das Zentrum, das Thema, das Essen" }
        ];
        var suffixDrill = [
            { w: "Zeitung", ans: "die", rule: "-ung is ALWAYS die" },
            { w: "Mädchen", ans: "das", rule: "-chen (diminutive) is ALWAYS das" },
            { w: "Freiheit", ans: "die", rule: "-heit is ALWAYS die" },
            { w: "Frühling", ans: "der", rule: "-ling and seasons are ALWAYS der" },
            { w: "Möglichkeit", ans: "die", rule: "-keit is ALWAYS die" },
            { w: "Dokument", ans: "das", rule: "-ment is almost always das" },
            { w: "Information", ans: "die", rule: "-tion is ALWAYS die" },
            { w: "Zentrum", ans: "das", rule: "-um is ALWAYS das" },
            { w: "Honig", ans: "der", rule: "-ig is ALWAYS der" },
            { w: "Bäckerei", ans: "die", rule: "-ei is ALWAYS die" },
            { w: "Freundschaft", ans: "die", rule: "-schaft is ALWAYS die" },
            { w: "Thema", ans: "das", rule: "-ma (Greek origin) is das" }
        ];
        var sdIdx = 0, sdScore = 0, sdTotal = 0;

        document.getElementById("glGender").innerHTML =
            '<div class="de-gram-grid" style="margin-bottom:14px;">' +
                suffixRules.map(function(r) {
                    return '<div class="de-card">' +
                        '<div style="margin-bottom:6px;"><span class="g5-art-' + r.art + '">' + r.art.toUpperCase() + '</span> <strong style="margin-left:6px;font-size:13.5px;">' + esc(r.ends) + '</strong></div>' +
                        '<div style="font-size:13px;color:#5c492c;">' + esc(r.ex) + '</div>' +
                    '</div>';
                }).join("") +
            '</div>' +
            '<div class="de-card" style="margin-bottom:14px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
                    '<strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;">&#9889; Golden Suffix Speed Check</strong>' +
                    '<span class="de-stat-pill" id="sdScorePill">Score: 0 / 0</span>' +
                '</div>' +
                '<div style="text-align:center;padding:8px 0;">' +
                    '<div id="sdWord" style="font-family:Georgia,serif;font-size:28px;font-weight:700;color:#3c0811;margin-bottom:10px;">—</div>' +
                    '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">' +
                        '<button type="button" class="de-btn-dark" style="background:#1e4b7a;border-color:#1e4b7a;" data-sd="der">der (Blue)</button>' +
                        '<button type="button" class="de-btn-dark" style="background:#8c2335;border-color:#8c2335;" data-sd="die">die (Red)</button>' +
                        '<button type="button" class="de-btn-dark" style="background:#266039;border-color:#266039;" data-sd="das">das (Green)</button>' +
                    '</div>' +
                    '<div id="sdFb" style="font-size:13px;margin-top:9px;min-height:20px;"></div>' +
                '</div>' +
            '</div>' +
            '<div class="de-card">' +
                '<strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;display:block;margin-bottom:6px;">&#129504; AI Color-Memory Generator (For Tricky Nouns Without Suffix Rules)</strong>' +
                '<div style="font-size:12.5px;color:#6b4e24;margin-bottom:10px;">Blue = <strong>der</strong> · Red = <strong>die</strong> · Green = <strong>das</strong> — Saved offline in MAMP!</div>' +
                '<form id="mnForm" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' +
                    '<input id="mnInp" type="text" placeholder="Enter any tricky noun (e.g. Löffel, Gabel, Messer, Brücke, Bahnhof)..." style="flex:1;min-width:220px;padding:8px 11px;border:1.5px solid #c99a3e;border-radius:6px;font-size:14px;">' +
                    '<button type="submit" class="de-btn-dark" id="mnGenBtn">&#10022; Generate Memory Picture</button>' +
                '</form>' +
                '<div id="mnOut"></div>' +
                '<div id="mnSavedBox" style="margin-top:12px;"></div>' +
            '</div>';

        function showSd() {
            var cur = suffixDrill[sdIdx % suffixDrill.length];
            document.getElementById("sdWord").textContent = "___ " + cur.w;
        }
        document.getElementById("glGender").querySelectorAll("[data-sd]").forEach(function(b) {
            b.onclick = function() {
                var cur = suffixDrill[sdIdx % suffixDrill.length];
                var pick = b.getAttribute("data-sd");
                sdTotal++;
                var ok = pick === cur.ans;
                if (ok) { sdScore++; if (window.deLogActivity) window.deLogActivity("drills", 1); }
                document.getElementById("sdScorePill").textContent = "Score: " + sdScore + " / " + sdTotal;
                document.getElementById("sdFb").innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Richtig!</strong> ' : '<strong style="color:#a31628;">&#10007; ' + cur.ans + ' ' + cur.w + '</strong> — ') + esc(cur.rule);
                speakDe(cur.ans + " " + cur.w, 0.9);
                sdIdx++;
                setTimeout(showSd, 650);
            };
        });
        showSd();

        function renderMnemonicCard(it) {
            return '<div style="background:#fdf9f0;border:1.5px solid #c99a3e;border-radius:8px;padding:12px 14px;margin-bottom:8px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                    '<div><span class="g5-art-' + esc(it.art) + '">' + esc(it.art) + '</span> <strong style="font-family:Georgia,serif;font-size:19px;color:#3c0811;margin-left:5px;">' + esc(it.word) + '</strong> <span style="font-size:13px;color:#6b4e24;">(' + esc(it.en) + ' · Pl: ' + esc(it.plural) + ')</span></div>' +
                    '<button type="button" class="de-spk-mini" data-g5-spk="' + esc(it.art + " " + it.word + ". " + (it.example_de || "")) + '">&#9654;</button>' +
                '</div>' +
                '<div style="font-size:13.5px;margin-bottom:5px;"><strong>&#127912; ' + esc(it.color_cue) + ' Picture:</strong> ' + esc(it.mnemonic_en) + '</div>' +
                '<div style="font-size:12.5px;color:#6b4e24;"><strong>Rule:</strong> ' + esc(it.ending_rule) + ' &nbsp;|&nbsp; <em>"' + esc(it.example_de) + '"</em></div>' +
            '</div>';
        }
        function loadSavedMnemonics() {
            fetch("gen5_ai_api.php?action=list_mnemonics").then(function(r) { return r.json(); }).then(function(d) {
                var items = (d && d.items) || [];
                if (!items.length) return;
                items.sort(function(a, b) { return (b._ts || 0) - (a._ts || 0); });
                document.getElementById("mnSavedBox").innerHTML = '<strong style="font-size:13px;color:#7a6238;display:block;margin-bottom:6px;">Saved Memory Cards (' + items.length + '):</strong>' + items.slice(0, 8).map(renderMnemonicCard).join("");
            }).catch(function() {});
        }
        document.getElementById("mnForm").onsubmit = function(ev) {
            ev.preventDefault();
            var w = (document.getElementById("mnInp").value || "").trim();
            if (!w) return;
            var btn = document.getElementById("mnGenBtn"); btn.disabled = true;
            document.getElementById("mnOut").innerHTML = '<div style="font-size:13px;color:#7a6238;">Creating color memory card...</div>';
            fetch("gen5_ai_api.php?action=mnemonic", {
                method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ word: w })
            }).then(function(r) { return r.json(); }).then(function(d) {
                btn.disabled = false;
                if (d && d.ok && d.item) {
                    document.getElementById("mnOut").innerHTML = renderMnemonicCard(d.item);
                    speakDe(d.item.art + " " + d.item.word, 0.85);
                    loadSavedMnemonics();
                } else {
                    document.getElementById("mnOut").innerHTML = '<div style="color:#8c2335;font-weight:700;">' + esc((d && d.error) || "Failed") + '</div>';
                }
            }).catch(function() { btn.disabled = false; });
        };
        loadSavedMnemonics();

        // --- Part B: Interactive Lego Word-Order Board (Pos 2, TeKaMoLo, weil/dass) ---
        var legoCases = [
            {
                name: "1. Position 2 Inversion (Time First)",
                subj: "Ich", verb: "lerne", time: "morgen", place: "im Café", obj: "Deutsch",
                weilLead: "Ich bin motiviert, weil"
            },
            {
                name: "2. Travel & TeKaMoLo (Time → Manner → Place)",
                subj: "Wir", verb: "fahren", time: "am Samstag", place: "mit dem Zug nach München", obj: "",
                weilLead: "Ich freue mich, weil"
            },
            {
                name: "3. Everyday Work & Object",
                subj: "Mein Kollege", verb: "schickt", time: "heute Abend", place: "", obj: "eine E-Mail",
                weilLead: "Ich weiß, dass"
            },
            {
                name: "4. Restaurant & Polite Request",
                subj: "Ich", verb: "trinke", time: "nach der Arbeit", place: "zu Hause", obj: "einen Tee",
                weilLead: "Er bleibt hier, weil"
            }
        ];
        var lIdx = 0, lMode = "normal";

        function renderLego() {
            var c = legoCases[lIdx];
            var blocks = [], sentence = "", ruleTxt = "";
            function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ""; }
            function lowSubj(s) { return (s === "Ich" || s === "Wir" || s === "Mein Kollege") ? (s === "Mein Kollege" ? "mein Kollege" : s.toLowerCase()) : s; }

            if (lMode === "normal") {
                blocks.push({ cls: "subj", lbl: "Pos 1 · Subject", txt: c.subj });
                blocks.push({ cls: "verb", lbl: "Pos 2 · VERB (Locked!)", txt: c.verb });
                if (c.time) blocks.push({ cls: "time", lbl: "Time (Wann?)", txt: c.time, move: "time_first" });
                if (c.place) blocks.push({ cls: "obj", lbl: "Manner/Place", txt: c.place, move: "place_first" });
                if (c.obj) blocks.push({ cls: "obj", lbl: "Object (Akk)", txt: c.obj });
                ruleTxt = "Standard order (Subject → Verb → Time → Place/Object). Click the orange Time block or 'Time First' button to watch Position 2 inversion happen!";
            } else if (lMode === "time_first") {
                blocks.push({ cls: "time", lbl: "Pos 1 · TIME (Moved!)", txt: cap(c.time) });
                blocks.push({ cls: "verb", lbl: "Pos 2 · VERB (Stays #2!)", txt: c.verb });
                blocks.push({ cls: "subj", lbl: "Pos 3 · Subject Jumped!", txt: lowSubj(c.subj) });
                if (c.place) blocks.push({ cls: "obj", lbl: "Manner/Place", txt: c.place });
                if (c.obj) blocks.push({ cls: "obj", lbl: "Object (Akk)", txt: c.obj });
                ruleTxt = "Inversion Rule: Putting Time in Position 1 pushes the Subject behind the Verb — because the conjugated verb NEVER leaves Position 2 in a main clause!";
            } else if (lMode === "question") {
                blocks.push({ cls: "verb", lbl: "Pos 1 · VERB (Yes/No Q)", txt: cap(c.verb) });
                blocks.push({ cls: "subj", lbl: "Pos 2 · Subject", txt: lowSubj(c.subj) });
                if (c.time) blocks.push({ cls: "time", lbl: "Time", txt: c.time });
                if (c.place) blocks.push({ cls: "obj", lbl: "Manner/Place", txt: c.place });
                if (c.obj) blocks.push({ cls: "obj", lbl: "Object", txt: c.obj });
                ruleTxt = "Ja/Nein Question Rule: Move the conjugated Verb to Position 1 and put the Subject right behind it.";
            } else if (lMode === "weil") {
                blocks.push({ cls: "conn", lbl: "Connector (Verb Kicker!)", txt: c.weilLead });
                blocks.push({ cls: "subj", lbl: "Subject", txt: lowSubj(c.subj) });
                if (c.time) blocks.push({ cls: "time", lbl: "Time", txt: c.time });
                if (c.place) blocks.push({ cls: "obj", lbl: "Manner/Place", txt: c.place });
                if (c.obj) blocks.push({ cls: "obj", lbl: "Object", txt: c.obj });
                blocks.push({ cls: "verb", lbl: "END · Verb Kicked!", txt: c.verb });
                ruleTxt = "Nebensatz Rule (weil / dass): The connector kicks the conjugated Verb all the way to the VERY END of the sentence!";
            }

            sentence = blocks.map(function(b) { return b.txt; }).join(" ") + (lMode === "question" ? "?" : ".");
            document.getElementById("glLego").innerHTML =
                '<div class="g5-lego-stage">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
                        '<select id="legoCaseSel" class="de-select">' +
                            legoCases.map(function(x, i) { return '<option value="' + i + '"' + (i === lIdx ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join("") +
                        '</select>' +
                        '<button type="button" class="de-btn-dark" id="legoSpeakBtn">&#9654; Hear Sentence</button>' +
                    '</div>' +
                    '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px;">' +
                        '<button type="button" class="' + (lMode === "normal" ? "de-btn-dark" : "de-btn-light") + '" data-lm="normal">1. Normal (S-V-T-O)</button>' +
                        '<button type="button" class="' + (lMode === "time_first" ? "de-btn-dark" : "de-btn-light") + '" data-lm="time_first">2. Time First (Inversion!)</button>' +
                        '<button type="button" class="' + (lMode === "question" ? "de-btn-dark" : "de-btn-light") + '" data-lm="question">3. Yes/No Question</button>' +
                        '<button type="button" class="' + (lMode === "weil" ? "de-btn-dark" : "de-btn-light") + '" data-lm="weil">4. Add weil / dass (Verb End!)</button>' +
                    '</div>' +
                    '<div class="g5-blocks">' +
                        blocks.map(function(b) {
                            return '<div class="g5-blk g5-blk-' + b.cls + (b.move ? ' clickable" data-lm="' + b.move : '') + '">' +
                                '<span style="font-size:10.5px;font-weight:800;text-transform:uppercase;opacity:0.85;">' + esc(b.lbl) + '</span>' +
                                '<strong style="font-family:Georgia,serif;font-size:20px;">' + esc(b.txt) + '</strong>' +
                            '</div>';
                        }).join("") +
                    '</div>' +
                    '<div style="font-family:Georgia,serif;font-size:21px;font-weight:700;color:#3c0811;margin:8px 0;">' + esc(sentence) + '</div>' +
                    '<div style="font-size:13.5px;color:#5c492c;background:#fff8e6;border:1px dashed #c99a3e;border-radius:6px;padding:9px 12px;"><strong>Rule:</strong> ' + esc(ruleTxt) + '</div>' +
                '</div>';

            document.getElementById("legoCaseSel").onchange = function() { lIdx = parseInt(this.value, 10); renderLego(); };
            document.getElementById("legoSpeakBtn").onclick = function() { speakDe(sentence, 0.85); };
            document.getElementById("glLego").querySelectorAll("[data-lm]").forEach(function(el) {
                el.onclick = function() { lMode = el.getAttribute("data-lm"); renderLego(); speakDe(sentence, 0.85); };
            });
        }
        renderLego();
    }

    // =========================================================================
    // TAB 15: PHOTO -> A1/A2 LESSON (Upload / Drag / Cmd+V Screenshot)
    // =========================================================================
    var phPanel = document.getElementById("panelPhotoLesson");
    if (phPanel && !phPanel.dataset.init) {
        phPanel.dataset.init = "1";
        phPanel.innerHTML =
            '<div class="de-card" style="margin-bottom:14px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">' +
                    '<div><strong style="font-family:Georgia,serif;font-size:19px;color:#3c0811;">&#128248; Photo / Screenshot &rarr; A1/A2 German Lesson</strong>' +
                    '<div style="font-size:12.5px;color:#6b4e24;">Upload a restaurant menu, street sign, movie frame, or press <strong>Cmd+V</strong> to paste any screenshot!</div></div>' +
                    '<select id="phLvlSel" class="de-select"><option value="A1">A1 Level Only</option><option value="A2">A2 Level Only</option></select>' +
                '</div>' +
                '<div id="phDrop" class="g5-dropzone">' +
                    '<div style="font-size:15px;font-weight:700;color:#3c0811;">Click to Choose Photo, Drag &amp; Drop Here, or Press Cmd+V</div>' +
                    '<div style="font-size:12px;color:#7a6238;margin-top:4px;">Automatically compressed locally before sending to Gemini Vision</div>' +
                    '<input type="file" id="phFileInp" accept="image/*" style="display:none;">' +
                '</div>' +
                '<div id="phPreviewWrap" style="display:none;margin-top:12px;text-align:center;">' +
                    '<img id="phPreviewImg" style="max-height:240px;max-width:100%;border-radius:8px;border:2px solid #c99a3e;">' +
                    '<div style="margin-top:8px;"><button type="button" class="de-btn-dark" id="phAnalyzeBtn">&#10022; Turn Into A1/A2 Lesson</button></div>' +
                '</div>' +
            '</div>' +
            '<div id="phResult"></div>';

        var curImgB64 = "";
        function processImageFile(file) {
            if (!file || !file.type.startsWith("image/")) return;
            var reader = new FileReader();
            reader.onload = function(ev) {
                var img = new Image();
                img.onload = function() {
                    var maxSide = 1024;
                    var w = img.width, h = img.height;
                    if (w > maxSide || h > maxSide) {
                        var sc = maxSide / Math.max(w, h);
                        w = Math.round(w * sc); h = Math.round(h * sc);
                    }
                    var cv = document.createElement("canvas");
                    cv.width = w; cv.height = h;
                    cv.getContext("2d").drawImage(img, 0, 0, w, h);
                    var dataUrl = cv.toDataURL("image/jpeg", 0.82);
                    curImgB64 = dataUrl.split(",")[1] || "";
                    document.getElementById("phPreviewImg").src = dataUrl;
                    document.getElementById("phPreviewWrap").style.display = "block";
                };
                img.src = ev.target.result;
            };
            reader.readAsDataURL(file);
        }

        var drop = document.getElementById("phDrop");
        var inp = document.getElementById("phFileInp");
        drop.onclick = function() { inp.click(); };
        inp.onchange = function() { if (inp.files && inp.files[0]) processImageFile(inp.files[0]); };
        drop.ondragover = function(e) { e.preventDefault(); drop.classList.add("over"); };
        drop.ondragleave = function() { drop.classList.remove("over"); };
        drop.ondrop = function(e) { e.preventDefault(); drop.classList.remove("over"); if (e.dataTransfer.files && e.dataTransfer.files[0]) processImageFile(e.dataTransfer.files[0]); };
        document.addEventListener("paste", function(e) {
            if (phPanel.style.display === "none" && !phPanel.classList.contains("active")) return;
            var items = e.clipboardData && e.clipboardData.items;
            if (!items) return;
            for (var i = 0; i < items.length; i++) {
                if (items[i].type.indexOf("image") !== -1) { processImageFile(items[i].getAsFile()); break; }
            }
        });

        document.getElementById("phAnalyzeBtn").onclick = function() {
            if (!curImgB64) return;
            var btn = this; btn.disabled = true;
            var out = document.getElementById("phResult");
            out.innerHTML = '<div class="de-card" style="text-align:center;padding:24px;"><strong>&#128248; Reading image &amp; building your ' + esc(document.getElementById("phLvlSel").value) + ' German lesson...</strong></div>';
            fetch("gen5_ai_api.php?action=photo_lesson", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ image_base64: curImgB64, mime: "image/jpeg", level: document.getElementById("phLvlSel").value })
            }).then(function(r) { return r.json(); }).then(function(d) {
                btn.disabled = false;
                if (!d || !d.ok || !d.lesson) {
                    out.innerHTML = '<div class="de-card" style="border-color:#8c2335;"><strong>&#9888; ' + esc((d && d.error) || "Vision analysis failed") + '</strong></div>';
                    return;
                }
                var L = d.lesson;
                var vHtml = (L.vocab || []).map(function(v, idx) {
                    var artBadge = v.art ? ('<span class="g5-art-' + esc(v.art) + '">' + esc(v.art) + '</span> ') : '';
                    return '<div class="de-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:6px;">' +
                        '<div><div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                            '<div>' + artBadge + '<strong style="font-family:Georgia,serif;font-size:16.5px;color:#3c0811;">' + esc(v.word) + '</strong></div>' +
                            '<button type="button" class="de-spk-mini" data-g5-spk="' + esc((v.art ? v.art + " " : "") + v.word) + '">&#9654;</button>' +
                        '</div>' +
                        '<div style="font-size:13px;font-weight:700;color:#266039;margin-top:3px;">' + esc(v.en) + (v.pl && v.pl !== "—" ? (' <span style="font-weight:400;color:#6b4e24;">(Pl: ' + esc(v.pl) + ')</span>') : '') + '</div>' +
                        '<div style="font-size:12.5px;color:#5c492c;margin-top:4px;">&ldquo;' + esc(v.ex) + '&rdquo;</div></div>' +
                        '<button type="button" class="de-btn-light" style="padding:4px 8px;font-size:11.5px;" data-ph-srs="' + idx + '">+ Save to SRS</button>' +
                    '</div>';
                }).join("");

                var sHtml = (L.sentences || []).map(function(s) {
                    return '<div class="de-gram-ex-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:7px;">' +
                        '<div><strong style="font-family:Georgia,serif;font-size:15.5px;">' + esc(s.de) + '</strong><div style="font-size:12.5px;color:#5c492c;">' + esc(s.en) + '</div></div>' +
                        '<button type="button" class="de-spk-mini" data-g5-spk="' + esc(s.de) + '">&#9654;</button>' +
                    '</div>';
                }).join("");

                var qHtml = (L.quiz || []).map(function(q, qi) {
                    return '<div style="background:#fdf9f0;border:1px solid #d4aa52;border-radius:7px;padding:10px 12px;margin-bottom:8px;">' +
                        '<div style="font-weight:700;margin-bottom:6px;">Q' + (qi + 1) + '. ' + esc(q.q) + '</div>' +
                        '<div style="display:flex;gap:6px;flex-wrap:wrap;" data-phq="' + qi + '">' +
                            (q.opts || []).map(function(op) { return '<button type="button" class="de-btn-light" data-ok="' + (op === q.ans ? "1" : "0") + '" data-exp="' + esc(q.exp || "") + '">' + esc(op) + '</button>'; }).join("") +
                        '</div><div class="phq-fb" style="font-size:12.5px;margin-top:5px;"></div></div>';
                }).join("");

                out.innerHTML =
                    '<div class="de-card" style="margin-bottom:14px;"><strong style="font-family:Georgia,serif;font-size:21px;color:#3c0811;">' + esc(L.scene_de) + '</strong><div style="font-size:13px;color:#6b4e24;margin-bottom:12px;">' + esc(L.scene_en) + '</div>' +
                    '<div class="de-vocab-grid">' + vHtml + '</div></div>' +
                    '<div class="de-card" style="margin-bottom:14px;"><strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;display:block;margin-bottom:8px;">5 Descriptive Sentences</strong>' + sHtml + '</div>' +
                    '<div class="de-card"><strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;display:block;margin-bottom:8px;">Quick Check</strong>' + qHtml + '</div>';

                out.querySelectorAll("[data-ph-srs]").forEach(function(b) {
                    b.onclick = function() {
                        var v = L.vocab[parseInt(b.getAttribute("data-ph-srs"), 10)];
                        var list = readLS(CUSTOM_KEY, []); if (!Array.isArray(list)) list = [];
                        list.unshift({ id: "cv_" + Date.now() + "_" + Math.floor(Math.random()*99), art: v.art || v.pos || "word", word: v.word, pl: v.pl || "—", en: v.en, ex: v.ex || "" });
                        writeLS(CUSTOM_KEY, list);
                        b.textContent = "✓ Saved!";
                        if (window.deLogActivity) window.deLogActivity("vocab", 1);
                    };
                });
                out.querySelectorAll("[data-phq] button").forEach(function(b) {
                    b.onclick = function() {
                        var wrap = b.parentNode;
                        wrap.querySelectorAll("button").forEach(function(x) {
                            x.disabled = true;
                            if (x.getAttribute("data-ok") === "1") { x.style.background = "#266039"; x.style.color = "#fff"; }
                            else if (x === b) { x.style.background = "#8c2335"; x.style.color = "#fff"; }
                        });
                        var fb = wrap.nextElementSibling;
                        if (fb) fb.textContent = (b.getAttribute("data-ok") === "1" ? "✓ Richtig! " : "✗ ") + b.getAttribute("data-exp");
                    };
                });
            }).catch(function() { btn.disabled = false; out.innerHTML = '<div class="de-card">Network error.</div>'; });
        };
    }

    document.addEventListener("click", function(e) {
        var sp = e.target.closest("[data-g5-spk]");
        if (sp) speakDe(sp.getAttribute("data-g5-spk"), 0.85);
    });
})();
