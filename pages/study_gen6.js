(function() {
    if (window.__deStudyGen6Loaded) return;
    window.__deStudyGen6Loaded = true;
    var CUSTOM_KEY = "de_custom_vocab_v1";
    var g6Audio = new Audio();
    var g6Seq = 0;

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function readLS(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
    function writeLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function speakDe(txt, rate) {
        if (!txt) return;
        g6Seq++; var seq = g6Seq;
        fetch("speak.php?rate=" + encodeURIComponent(String(rate || 0.88)) + "&text=" + encodeURIComponent(txt))
            .then(function(r) { return r.json(); }).then(function(d) {
                if (seq !== g6Seq || !d || !d.ok || !d.audio_url) return;
                g6Audio.src = d.audio_url; g6Audio.play().catch(function() {});
            }).catch(function() {});
    }

    var st = document.createElement("style");
    st.textContent = [
        ".g6-grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start;}",
        ".g6-room-svg{width:100%;max-width:460px;height:auto;background:#fffdf8;border:2px solid #c99a3e;border-radius:10px;display:block;margin:0 auto;}",
        ".g6-case-dat{background:#fff1d6;border:1.5px solid #b86b00;color:#734200;padding:2px 8px;border-radius:5px;font-weight:800;}",
        ".g6-case-akk{background:#e3f4e6;border:1.5px solid #266039;color:#154224;padding:2px 8px;border-radius:5px;font-weight:800;}",
        ".g6-pref-pill{background:#f5ecd6;border:1.5px solid #c99a3e;color:#3c0811;border-radius:8px;padding:7px 13px;font-size:14px;font-weight:800;cursor:pointer;}",
        ".g6-pref-pill.active{background:#3c0811;color:#f7e7c1;border-color:#3c0811;}",
        ".g6-split-box{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0;padding:12px;background:#fdf9f0;border:1.5px dashed #c99a3e;border-radius:8px;}",
        ".g6-fly-pref{background:#8c2335;color:#fff;padding:4px 10px;border-radius:6px;font-family:Georgia,serif;font-weight:800;font-size:18px;}",
        ".g6-fly-stem{background:#1e4b7a;color:#fff;padding:4px 10px;border-radius:6px;font-family:Georgia,serif;font-weight:800;font-size:18px;}",
        ".g6-mic-rec{background:#a31628 !important;color:#fff !important;border-color:#ff7b89 !important;}",
        "body.de-night-mode .g6-split-box{background:#24161a !important;border-color:#9e7b38 !important;}",
        "body.de-night-mode .g6-pref-pill{background:#2d1c21 !important;color:#f5e3ba !important;border-color:#9e7b38 !important;}",
        "body.de-night-mode .g6-pref-pill.active{background:#c99a3e !important;color:#1b0b0e !important;}",
        "@media(max-width:820px){.g6-grid2{grid-template-columns:1fr;}}"
    ].join("\n");
    document.head.appendChild(st);

    // =========================================================================
    // TAB 16: VISUAL PREPOSITIONS ROOM (Wo? vs Wohin?) + PREFIX MULTIPLIER LAB
    // =========================================================================
    var ppPanel = document.getElementById("panelPrepPrefix");
    if (ppPanel && !ppPanel.dataset.init) {
        ppPanel.dataset.init = "1";
        ppPanel.innerHTML =
            '<div class="de-filter-bar"><div class="de-sub-tabs" id="g6SubTabs">' +
                '<button type="button" class="de-sub-tab active" data-g6="g6RoomSec">1. Wo? vs. Wohin? (Interactive SVG Room)</button>' +
                '<button type="button" class="de-sub-tab" data-g6="g6PrefixSec">2. Separable Prefix Multiplier Lab</button>' +
            '</div></div>' +
            '<div id="g6RoomSec" class="g6-sub"></div>' +
            '<div id="g6PrefixSec" class="g6-sub" style="display:none;"></div>';

        ppPanel.querySelectorAll("#g6SubTabs .de-sub-tab").forEach(function(b) {
            b.onclick = function() {
                ppPanel.querySelectorAll("#g6SubTabs .de-sub-tab").forEach(function(x) { x.classList.remove("active"); });
                ppPanel.querySelectorAll(".g6-sub").forEach(function(x) { x.style.display = "none"; });
                b.classList.add("active");
                document.getElementById(b.getAttribute("data-g6")).style.display = "block";
            };
        });

        // --- Sub-tab 1: Interactive SVG Room (9 Two-Way Prepositions) ---
        var objs = {
            buch:  { name: "das Buch", emoji: "📕", akk: "das Buch", vStatic: "liegt", vMove: "lege", en: "the book" },
            tasse: { name: "die Tasse", emoji: "☕", akk: "die Tasse", vStatic: "steht", vMove: "stelle", en: "the cup" },
            katze: { name: "die Katze", emoji: "🐱", akk: "die Katze", vStatic: "sitzt", vMove: "setze", en: "the cat" }
        };
        var preps = [
            { id: "auf",      en: "on top of (touching)",   dat: "auf dem Tisch",          akk: "auf den Tisch",          x: 205, y: 152, sx: 205, sy: 85,  note: "der Tisch → Dativ: dem Tisch | Akkusativ: den Tisch" },
            { id: "unter",    en: "under",                  dat: "unter dem Tisch",        akk: "unter den Tisch",        x: 205, y: 222, sx: 110, sy: 222, note: "der Tisch → Dativ: dem Tisch | Akkusativ: den Tisch" },
            { id: "in",       en: "inside (the box)",       dat: "in der Kiste",           akk: "in die Kiste",           x: 345, y: 212, sx: 345, sy: 140, note: "die Kiste → Dativ: der Kiste | Akkusativ: die Kiste" },
            { id: "neben",    en: "next to (the table)",    dat: "neben dem Tisch",        akk: "neben den Tisch",        x: 92,  y: 214, sx: 45,  sy: 165, note: "der Tisch → Dativ: dem Tisch | Akkusativ: den Tisch" },
            { id: "vor",      en: "in front of (the box)",  dat: "vor der Kiste",          akk: "vor die Kiste",          x: 315, y: 245, sx: 255, sy: 245, note: "die Kiste → Dativ: der Kiste | Akkusativ: die Kiste" },
            { id: "hinter",   en: "behind (the chair)",     dat: "hinter dem Stuhl",       akk: "hinter den Stuhl",       x: 68,  y: 175, sx: 130, sy: 130, note: "der Stuhl → Dativ: dem Stuhl | Akkusativ: den Stuhl" },
            { id: "über",     en: "above (not touching)",   dat: "über dem Tisch",         akk: "über den Tisch",         x: 205, y: 88,  sx: 120, sy: 65,  note: "der Tisch → Dativ: dem Tisch | Akkusativ: den Tisch" },
            { id: "zwischen", en: "between table & box",    dat: "zwischen dem Tisch und der Kiste", akk: "zwischen den Tisch und die Kiste", x: 288, y: 218, sx: 288, sy: 142, note: "Both nouns change case: dem/der (Dat) vs. den/die (Akk)" },
            { id: "an",       en: "at / against the wall",  dat: "an der Wand",            akk: "an die Wand",            x: 382, y: 112, sx: 310, sy: 112, note: "die Wand → Dativ: der Wand | Akkusativ: die Wand" }
        ];
        var rObj = "buch", rPrep = preps[0], rMode = "wo";
        var prepQuiz = [
            { q: "Wo ist das Buch? Es liegt auf ___ Tisch.", opts: ["dem", "den", "das"], ans: "dem", full: "Es liegt auf dem Tisch.", exp: "Wo? (static location, liegen) = Dativ → der Tisch becomes dem Tisch." },
            { q: "Wohin legst du das Buch? Ich lege es auf ___ Tisch.", opts: ["den", "dem", "der"], ans: "den", full: "Ich lege es auf den Tisch.", exp: "Wohin? (movement, legen) = Akkusativ → der Tisch becomes den Tisch." },
            { q: "Die Katze sitzt in ___ Kiste (die Kiste).", opts: ["der", "die", "dem"], ans: "der", full: "Die Katze sitzt in der Kiste.", exp: "Static (sitzen / Wo?) = Dativ → feminine die becomes der." },
            { q: "Ich stelle die Tasse neben ___ Stuhl (der Stuhl).", opts: ["den", "dem", "der"], ans: "den", full: "Ich stelle die Tasse neben den Stuhl.", exp: "Movement (stellen / Wohin?) = Akkusativ → masculine der becomes den." },
            { q: "Das Bild hängt an ___ Wand (die Wand).", opts: ["der", "die", "den"], ans: "der", full: "Das Bild hängt an der Wand.", exp: "Wo? (static hanging) = Dativ → die Wand becomes der Wand." },
            { q: "Ich hänge das Bild an ___ Wand (die Wand).", opts: ["die", "der", "dem"], ans: "die", full: "Ich hänge das Bild an die Wand.", exp: "Wohin? (motion to wall) = Akkusativ → die Wand stays die Wand." }
        ];
        var pqIdx = 0;

        function renderRoom() {
            var o = objs[rObj];
            var p = rPrep;
            var isMove = (rMode === "wohin");
            var deSent = isMove
                ? ("Ich " + o.vMove + " " + o.akk + " " + p.akk + ".")
                : (o.name.charAt(0).toUpperCase() + o.name.slice(1) + " " + o.vStatic + " " + p.dat + ".");
            var enSent = isMove
                ? ("I put/place " + o.en + " " + p.en + ".")
                : (o.en.charAt(0).toUpperCase() + o.en.slice(1) + " is " + p.en + ".");
            var hlSent = esc(deSent).replace(esc(isMove ? p.akk : p.dat), '<span class="' + (isMove ? 'g6-case-akk' : 'g6-case-dat') + '">' + esc(isMove ? p.akk : p.dat) + '</span>');

            var motionSvg = isMove
                ? ('<defs><marker id="g6Arr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#266039"/></marker></defs>' +
                   '<line x1="' + p.sx + '" y1="' + p.sy + '" x2="' + p.x + '" y2="' + p.y + '" stroke="#266039" stroke-width="3.5" stroke-dasharray="6,4" marker-end="url(#g6Arr)"/>' +
                   '<text x="' + p.sx + '" y="' + (p.sy - 6) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#266039">WOHIN? (Akk)</text>')
                : ('<circle cx="' + p.x + '" cy="' + (p.y - 6) + '" r="22" fill="rgba(184,107,0,0.16)" stroke="#b86b00" stroke-width="2" stroke-dasharray="4,3"/>');

            var svg =
                '<svg class="g6-room-svg" viewBox="0 0 440 275">' +
                    // Back Wall & Floor
                    '<rect x="0" y="0" width="440" height="190" fill="#faf4e6"/>' +
                    '<rect x="0" y="190" width="440" height="85" fill="#e8d6b3"/>' +
                    '<line x1="0" y1="190" x2="440" y2="190" stroke="#b8965c" stroke-width="2"/>' +
                    // Wall label
                    '<rect x="372" y="45" width="52" height="105" rx="4" fill="#f1e3c4" stroke="#c99a3e" stroke-width="2"/>' +
                    '<text x="398" y="38" text-anchor="middle" font-size="11" font-weight="700" fill="#6b4e24">die Wand</text>' +
                    // Chair (der Stuhl)
                    '<rect x="52" y="145" width="12" height="72" fill="#7c4f2b"/>' +
                    '<rect x="52" y="182" width="46" height="10" fill="#9c683d"/>' +
                    '<rect x="88" y="188" width="10" height="30" fill="#7c4f2b"/>' +
                    '<text x="74" y="236" text-anchor="middle" font-size="11" font-weight="700" fill="#3c0811">der Stuhl</text>' +
                    // Table (der Tisch)
                    '<rect x="142" y="162" width="126" height="14" rx="3" fill="#8b5428"/>' +
                    '<rect x="154" y="176" width="10" height="62" fill="#6e401c"/>' +
                    '<rect x="246" y="176" width="10" height="62" fill="#6e401c"/>' +
                    '<text x="205" y="192" text-anchor="middle" font-size="12" font-weight="800" fill="#3c0811">der Tisch</text>' +
                    // Box (die Kiste)
                    '<rect x="315" y="190" width="60" height="46" rx="4" fill="#d4aa52" stroke="#8b5428" stroke-width="2.5"/>' +
                    '<text x="345" y="252" text-anchor="middle" font-size="11" font-weight="700" fill="#3c0811">die Kiste</text>' +
                    // Motion arrow or static halo
                    motionSvg +
                    // Moving / static object emoji
                    '<text x="' + p.x + '" y="' + p.y + '" text-anchor="middle" font-size="28">' + o.emoji + '</text>' +
                '</svg>';

            document.getElementById("g6RoomSec").innerHTML =
                '<div class="g6-grid2">' +
                    '<div class="de-card">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' +
                            '<div style="display:flex;gap:5px;">' +
                                '<button type="button" class="' + (rMode === "wo" ? "de-btn-dark" : "de-btn-light") + '" id="g6WoBtn">Wo? (Static &middot; Dativ)</button>' +
                                '<button type="button" class="' + (rMode === "wohin" ? "de-btn-dark" : "de-btn-light") + '" id="g6WohinBtn">Wohin? (Motion &middot; Akkusativ)</button>' +
                            '</div>' +
                            '<select id="g6ObjSel" class="de-select">' +
                                '<option value="buch"' + (rObj === "buch" ? " selected" : "") + '>📕 das Buch (liegen/legen)</option>' +
                                '<option value="tasse"' + (rObj === "tasse" ? " selected" : "") + '>☕ die Tasse (stehen/stellen)</option>' +
                                '<option value="katze"' + (rObj === "katze" ? " selected" : "") + '>🐱 die Katze (sitzen/setzen)</option>' +
                            '</select>' +
                        '</div>' +
                        svg +
                        '<div style="margin-top:12px;text-align:center;">' +
                            '<div style="font-family:Georgia,serif;font-size:20px;font-weight:700;color:#3c0811;line-height:1.5;">' + hlSent + '</div>' +
                            '<div style="font-size:13px;color:#5c492c;margin:4px 0 8px;">' + esc(enSent) + ' &nbsp;|&nbsp; <button type="button" class="de-spk-mini" id="g6RoomSpk">&#9654;</button></div>' +
                            '<div style="font-size:12.5px;background:#fdf9f0;border:1px dashed #c99a3e;border-radius:6px;padding:7px 10px;color:#5c492c;"><strong>Case Shift:</strong> ' + esc(p.note) + '</div>' +
                        '</div>' +
                    '</div>' +
                    '<div>' +
                        '<div class="de-card" style="margin-bottom:12px;">' +
                            '<strong style="font-family:Georgia,serif;font-size:16.5px;color:#3c0811;display:block;margin-bottom:8px;">Pick any of the 9 Two-Way Prepositions:</strong>' +
                            '<div style="display:flex;flex-wrap:wrap;gap:6px;">' +
                                preps.map(function(pr, i) {
                                    return '<button type="button" class="g6-pref-pill' + (pr.id === p.id ? ' active' : '') + '" data-pr-i="' + i + '">' + esc(pr.id) + ' <span style="font-weight:400;font-size:11.5px;opacity:0.85;">(' + esc(pr.en.split(" ")[0]) + ')</span></button>';
                                }).join("") +
                            '</div>' +
                        '</div>' +
                        '<div class="de-card" id="g6PrepQuizCard"></div>' +
                    '</div>' +
                '</div>';

            document.getElementById("g6WoBtn").onclick = function() { rMode = "wo"; renderRoom(); speakDe(o.name + " " + o.vStatic + " " + p.dat); };
            document.getElementById("g6WohinBtn").onclick = function() { rMode = "wohin"; renderRoom(); speakDe("Ich " + o.vMove + " " + o.akk + " " + p.akk); };
            document.getElementById("g6ObjSel").onchange = function() { rObj = this.value; renderRoom(); };
            document.getElementById("g6RoomSpk").onclick = function() { speakDe(deSent, 0.85); };
            document.getElementById("g6RoomSec").querySelectorAll("[data-pr-i]").forEach(function(b) {
                b.onclick = function() { rPrep = preps[parseInt(b.getAttribute("data-pr-i"), 10)]; renderRoom(); };
            });
            renderPrepQuiz();
        }

        function renderPrepQuiz() {
            var q = prepQuiz[pqIdx % prepQuiz.length];
            var box = document.getElementById("g6PrepQuizCard");
            if (!box) return;
            box.innerHTML =
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px;"><strong style="font-family:Georgia,serif;color:#3c0811;">&#9889; Quick Dativ vs. Akkusativ Check</strong><button type="button" class="de-btn-light" style="padding:3px 9px;font-size:12px;" id="g6PqNext">Next &rarr;</button></div>' +
                '<div style="font-family:Georgia,serif;font-size:16.5px;font-weight:700;margin-bottom:9px;">' + esc(q.q) + '</div>' +
                '<div style="display:flex;gap:7px;flex-wrap:wrap;" id="g6PqOpts">' +
                    q.opts.map(function(op) { return '<button type="button" class="de-btn-light" data-pq="' + esc(op) + '">' + esc(op) + '</button>'; }).join("") +
                '</div><div id="g6PqFb" style="font-size:12.5px;margin-top:8px;"></div>';
            document.getElementById("g6PqNext").onclick = function() { pqIdx++; renderPrepQuiz(); };
            box.querySelectorAll("[data-pq]").forEach(function(b) {
                b.onclick = function() {
                    var ok = b.getAttribute("data-pq") === q.ans;
                    box.querySelectorAll("[data-pq]").forEach(function(x) {
                        x.disabled = true;
                        if (x.getAttribute("data-pq") === q.ans) { x.style.background = "#266039"; x.style.color = "#fff"; }
                        else if (x === b && !ok) { x.style.background = "#8c2335"; x.style.color = "#fff"; }
                    });
                    document.getElementById("g6PqFb").innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Richtig!</strong> ' : '<strong style="color:#a31628;">&#10007; ' + esc(q.ans) + '</strong> — ') + esc(q.exp);
                    speakDe(q.full, 0.85);
                    if (ok && window.deLogActivity) window.deLogActivity("drills", 1);
                };
            });
        }
        renderRoom();

        // --- Sub-tab 2: Separable Prefix Multiplier Lab ---
        var prefixData = {
            machen: {
                baseEn: "to make / to do",
                variants: [
                    { pre: "auf", full: "aufmachen", en: "to open", stem: "Ich mache", mid: "das Fenster", perf: "Ich habe das Fenster aufgemacht." },
                    { pre: "zu",  full: "zumachen",  en: "to close", stem: "Ich mache", mid: "die Tür", perf: "Ich habe die Tür zugemacht." },
                    { pre: "an",  full: "anmachen",  en: "to turn ON (light/TV)", stem: "Er macht", mid: "das Licht", perf: "Er hat das Licht angemacht." },
                    { pre: "aus", full: "ausmachen", en: "to turn OFF", stem: "Bitte mach", mid: "den Fernseher", perf: "Ich habe das Licht ausgemacht." },
                    { pre: "mit", full: "mitmachen", en: "to join / participate", stem: "Wir machen", mid: "beim Kurs", perf: "Alle haben mitgemacht." }
                ]
            },
            kommen: {
                baseEn: "to come",
                variants: [
                    { pre: "an",     full: "ankommen",     en: "to arrive", stem: "Der Zug kommt", mid: "um 14 Uhr", perf: "Der Zug ist pünktlich angekommen." },
                    { pre: "mit",    full: "mitkommen",    en: "to come along", stem: "Kommst du", mid: "ins Café", perf: "Sie ist ins Kino mitgekommen." },
                    { pre: "zurück", full: "zurückkommen", en: "to come back", stem: "Ich komme", mid: "am Montag", perf: "Er ist gestern zurückgekommen." },
                    { pre: "rein",   full: "reinkommen",   en: "to come in", stem: "Komm bitte", mid: "kurz", perf: "Sie ist schnell reingekommen." }
                ]
            },
            fahren: {
                baseEn: "to drive / ride",
                variants: [
                    { pre: "ab",     full: "abfahren",     en: "to depart (train/bus)", stem: "Der Zug fährt", mid: "um 8 Uhr", perf: "Der Bus ist schon abgefahren." },
                    { pre: "mit",    full: "mitfahren",    en: "to ride along", stem: "Ich fahre", mid: "mit meinem Freund", perf: "Wir sind nach München mitgefahren." },
                    { pre: "zurück", full: "zurückfahren", en: "to drive/travel back", stem: "Wir fahren", mid: "am Sonntag", perf: "Sie sind abends zurückgefahren." },
                    { pre: "los",    full: "losfahren",    en: "to set off / start driving", stem: "Wir fahren", mid: "morgen früh", perf: "Um 6 Uhr sind wir losgefahren." }
                ]
            },
            stehen: {
                baseEn: "to stand",
                variants: [
                    { pre: "auf", full: "aufstehen", en: "to get up / wake up", stem: "Ich stehe", mid: "um 7 Uhr", perf: "Ich bin früh aufgestanden." },
                    { pre: "an",  full: "anstehen",  en: "to stand in line / queue", stem: "Wir stehen", mid: "an der Kasse", perf: "Ich habe 10 Minuten angestanden." }
                ]
            },
            kaufen: {
                baseEn: "to buy",
                variants: [
                    { pre: "ein", full: "einkaufen", en: "to go grocery shopping", stem: "Ich kaufe", mid: "im Supermarkt", perf: "Ich habe Obst und Brot eingekauft." },
                    { pre: "ab",  full: "abkaufen",  en: "to buy from someone", stem: "Er kauft", mid: "mir das Buch", perf: "Er hat mir das Handy abgekauft." }
                ]
            },
            nehmen: {
                baseEn: "to take",
                variants: [
                    { pre: "mit", full: "mitnehmen", en: "to take along / takeaway", stem: "Ich nehme", mid: "einen Kaffee", perf: "Ich habe meine Jacke mitgenommen." },
                    { pre: "ab",  full: "abnehmen",  en: "to pick up phone / lose weight", stem: "Sie nimmt", mid: "das Telefon", perf: "Niemand hat abgenommen." },
                    { pre: "zu",  full: "zunehmen",  en: "to gain weight / increase", stem: "Er nimmt", mid: "im Urlaub zwei Kilo", perf: "Ich habe leider zugenommen." }
                ]
            }
        };
        var pVerb = "machen", pVarIdx = 0;

        function renderPrefixLab() {
            var grp = prefixData[pVerb];
            if (pVarIdx >= grp.variants.length) pVarIdx = 0;
            var v = grp.variants[pVarIdx];
            var fullSent = v.stem + " " + v.mid + " " + v.pre + (v.stem.indexOf("Kommst") === 0 ? "?" : ".");

            document.getElementById("g6PrefixSec").innerHTML =
                '<div class="de-card" style="margin-bottom:14px;">' +
                    '<div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:12px;">' +
                        '<strong style="font-size:13px;color:#7a6238;">1. Pick Base Verb:</strong>' +
                        Object.keys(prefixData).map(function(k) {
                            return '<button type="button" class="' + (k === pVerb ? "de-btn-dark" : "de-btn-light") + '" data-pv="' + k + '">' + k + ' (' + prefixData[k].baseEn.split("/")[0].trim() + ')</button>';
                        }).join("") +
                    '</div>' +
                    '<div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:14px;">' +
                        '<strong style="font-size:13px;color:#7a6238;">2. Snap on a Prefix:</strong>' +
                        grp.variants.map(function(vr, i) {
                            return '<button type="button" class="g6-pref-pill' + (i === pVarIdx ? ' active' : '') + '" data-pvi="' + i + '">' + esc(vr.pre) + '- &rarr; ' + esc(vr.full) + '</button>';
                        }).join("") +
                    '</div>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
                        '<div><span style="font-family:Georgia,serif;font-size:26px;font-weight:700;color:#3c0811;"><span style="color:#8c2335;">' + esc(v.pre) + '</span>|' + esc(pVerb) + '</span> &nbsp; <strong style="font-size:17px;color:#266039;">= ' + esc(v.en) + '</strong></div>' +
                        '<button type="button" class="de-btn-dark" id="g6PrefSpk">&#9654; Hear Sentence</button>' +
                    '</div>' +
                    '<div class="g6-split-box">' +
                        '<span class="g6-fly-stem">' + esc(v.stem) + '</span>' +
                        '<span style="font-family:Georgia,serif;font-size:18px;font-weight:700;padding:4px 8px;">' + esc(v.mid) + '</span>' +
                        '<span style="color:#7a6238;font-weight:800;">&rarr;</span>' +
                        '<span class="g6-fly-pref">' + esc(v.pre) + (v.stem.indexOf("Kommst") === 0 ? "?" : ".") + '</span>' +
                        '<span style="font-size:12px;color:#7a6238;margin-left:auto;">Prefix flies to the VERY END in Präsens!</span>' +
                    '</div>' +
                    '<div style="font-size:13.5px;color:#5c492c;"><strong>Perfekt (with -ge- in the middle):</strong> <span style="font-family:Georgia,serif;font-weight:700;color:#3c0811;">' + esc(v.perf) + '</span> <button type="button" class="de-spk-mini" id="g6PerfSpk" style="margin-left:5px;">&#9654;</button></div>' +
                '</div>';

            document.getElementById("g6PrefixSec").querySelectorAll("[data-pv]").forEach(function(b) {
                b.onclick = function() { pVerb = b.getAttribute("data-pv"); pVarIdx = 0; renderPrefixLab(); };
            });
            document.getElementById("g6PrefixSec").querySelectorAll("[data-pvi]").forEach(function(b) {
                b.onclick = function() { pVarIdx = parseInt(b.getAttribute("data-pvi"), 10); renderPrefixLab(); speakDe(grp.variants[pVarIdx].stem + " " + grp.variants[pVarIdx].mid + " " + grp.variants[pVarIdx].pre, 0.85); };
            });
            document.getElementById("g6PrefSpk").onclick = function() { speakDe(fullSent, 0.85); };
            document.getElementById("g6PerfSpk").onclick = function() { speakDe(v.perf, 0.85); };
        }
        renderPrefixLab();
    }

    // =========================================================================
    // TAB 17: TEXT -> A1/A2 SIMPLIFIER
    // =========================================================================
    var simPanel = document.getElementById("panelSimplifier");
    if (simPanel && !simPanel.dataset.init) {
        simPanel.dataset.init = "1";
        simPanel.innerHTML =
            '<div class="de-card" style="margin-bottom:14px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
                    '<div><strong style="font-family:Georgia,serif;font-size:19px;color:#3c0811;">&#9986; Text &rarr; A1 / A2 Simplifier</strong>' +
                    '<div style="font-size:12.5px;color:#6b4e24;">Paste any tough German news snippet, email, or YouTube description — get clean A1/A2 German + KatjaNeural audio + SRS vocab.</div></div>' +
                    '<div style="display:flex;gap:7px;"><select id="simLvlSel" class="de-select"><option value="A1">Rewrite to A1</option><option value="A2" selected>Rewrite to A2</option></select><button type="button" class="de-btn-dark" id="simRunBtn">&#10022; Simplify Text</button></div>' +
                '</div>' +
                '<textarea id="simInp" rows="4" placeholder="Paste any difficult German paragraph here..." style="width:100%;box-sizing:border-box;padding:10px 12px;border:1.5px solid #c99a3e;border-radius:7px;font-family:Georgia,serif;font-size:15px;"></textarea>' +
                '<div style="margin-top:7px;"><button type="button" class="de-btn-light" style="padding:3px 10px;font-size:12px;" id="simSampleBtn">Load Sample Tough News Snippet</button></div>' +
            '</div>' +
            '<div id="simOut"></div>';

        document.getElementById("simSampleBtn").onclick = function() {
            document.getElementById("simInp").value = "Aufgrund umfangreicher Bauarbeiten auf der Hauptstrecke zwischen Frankfurt und München müssen Fahrgäste am kommenden Wochenende mit erheblichen Verspätungen sowie kurzfristigen Gleisänderungen rechnen. Es wird empfohlen, vor Reiseantritt die aktuelle Verbindung zu überprüfen.";
        };

        document.getElementById("simRunBtn").onclick = function() {
            var txt = (document.getElementById("simInp").value || "").trim();
            if (!txt) { alert("Paste some German text first!"); return; }
            var btn = this; btn.disabled = true;
            var out = document.getElementById("simOut");
            var lvl = document.getElementById("simLvlSel").value;
            out.innerHTML = '<div class="de-card" style="text-align:center;padding:22px;"><strong>Rewriting into clean ' + esc(lvl) + ' German...</strong></div>';
            fetch("gen5_ai_api.php?action=simplify_text", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text: txt, level: lvl })
            }).then(function(r) { return r.json(); }).then(function(d) {
                btn.disabled = false;
                if (!d || !d.ok || !d.data) {
                    out.innerHTML = '<div class="de-card" style="border-color:#8c2335;"><strong>&#9888; ' + esc((d && d.error) || "Simplification failed") + '</strong></div>';
                    return;
                }
                var R = d.data;
                var chHtml = (R.key_changes || []).map(function(c) {
                    return '<tr><td style="color:#8c2335;">' + esc(c.hard) + '</td><td style="color:#266039;font-weight:700;">' + esc(c.easy) + '</td><td>' + esc(c.why) + '</td></tr>';
                }).join("");
                var vHtml = (R.vocab || []).map(function(v, i) {
                    return '<div class="de-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:6px;">' +
                        '<div><div style="display:flex;justify-content:space-between;align-items:center;">' +
                            '<strong style="font-family:Georgia,serif;font-size:16px;color:#3c0811;">' + esc((v.art ? v.art + " " : "") + v.word) + '</strong>' +
                            '<button type="button" class="de-spk-mini" data-g6-spk="' + esc((v.art ? v.art + " " : "") + v.word) + '">&#9654;</button>' +
                        '</div><div style="font-size:13px;font-weight:700;color:#266039;">' + esc(v.en) + '</div>' +
                        '<div style="font-size:12.5px;color:#5c492c;margin-top:3px;">&ldquo;' + esc(v.ex) + '&rdquo;</div></div>' +
                        '<button type="button" class="de-btn-light" style="padding:4px 8px;font-size:11.5px;" data-sim-srs="' + i + '">+ Save to SRS</button>' +
                    '</div>';
                }).join("");

                out.innerHTML =
                    '<div class="g6-grid2" style="margin-bottom:14px;">' +
                        '<div class="de-card" style="opacity:0.86;"><strong style="font-size:12.5px;color:#7a6238;text-transform:uppercase;">Original Text</strong><div style="font-family:Georgia,serif;font-size:15px;line-height:1.65;margin-top:6px;">' + esc(txt) + '</div></div>' +
                        '<div class="de-card" style="border:2px solid #266039;">' +
                            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                                '<strong style="font-family:Georgia,serif;font-size:17px;color:#266039;">' + esc(R.title_de || (lvl + " Simplified")) + ' (' + esc(lvl) + ')</strong>' +
                                '<div style="display:flex;gap:5px;"><button type="button" class="de-btn-dark" style="padding:4px 10px;font-size:12px;" id="simPlay09">&#9654; 0.9x</button><button type="button" class="de-btn-light" style="padding:4px 10px;font-size:12px;" id="simPlay07">&#9654; 0.7x</button></div>' +
                            '</div>' +
                            '<div style="font-family:Georgia,serif;font-size:16.5px;line-height:1.7;color:#3c0811;font-weight:600;">' + esc(R.simplified_de) + '</div>' +
                            '<div style="font-size:13px;color:#5c492c;margin-top:8px;padding-top:7px;border-top:1px dashed #c99a3e;">' + esc(R.translation_en) + '</div>' +
                        '</div>' +
                    '</div>' +
                    (chHtml ? ('<div class="de-card" style="margin-bottom:14px;"><strong style="font-family:Georgia,serif;font-size:16px;color:#3c0811;display:block;margin-bottom:6px;">How Complex German Became ' + esc(lvl) + '</strong><table style="width:100%;border-collapse:collapse;font-size:13px;"><tr><th style="text-align:left;padding:5px;border-bottom:1px solid #c99a3e;">Original</th><th style="text-align:left;padding:5px;border-bottom:1px solid #c99a3e;">' + esc(lvl) + ' Version</th><th style="text-align:left;padding:5px;border-bottom:1px solid #c99a3e;">Note</th></tr>' + chHtml + '</table></div>') : '') +
                    '<div class="de-card"><strong style="font-family:Georgia,serif;font-size:16px;color:#3c0811;display:block;margin-bottom:8px;">Extracted ' + esc(lvl) + ' Vocabulary</strong><div class="de-vocab-grid">' + vHtml + '</div></div>';

                document.getElementById("simPlay09").onclick = function() { speakDe(R.simplified_de, 0.9); };
                document.getElementById("simPlay07").onclick = function() { speakDe(R.simplified_de, 0.7); };
                out.querySelectorAll("[data-sim-srs]").forEach(function(b) {
                    b.onclick = function() {
                        var v = R.vocab[parseInt(b.getAttribute("data-sim-srs"), 10)];
                        var list = readLS(CUSTOM_KEY, []); if (!Array.isArray(list)) list = [];
                        list.unshift({ id: "cv_" + Date.now() + "_" + Math.floor(Math.random()*99), art: v.art || "word", word: v.word, pl: v.pl || "—", en: v.en, ex: v.ex || "" });
                        writeLS(CUSTOM_KEY, list);
                        b.textContent = "✓ Saved!";
                        if (window.deLogActivity) window.deLogActivity("vocab", 1);
                    };
                });
            }).catch(function() { btn.disabled = false; out.innerHTML = '<div class="de-card">Network error.</div>'; });
        };
    }

    // =========================================================================
    // TAB 13 ENHANCEMENT: AUDIO TAGEBUCH (Speak 30-60s -> AI A1/A2 Polish -> Hear Katja)
    // =========================================================================
    function mountAudioTagebuch() {
        var tb = document.getElementById("panelTagebuch");
        if (!tb || document.getElementById("deAudioTagebuchBox")) return;
        var card = document.createElement("div");
        card.id = "deAudioTagebuchBox";
        card.className = "de-card";
        card.style.cssText = "border:2px solid #c99a3e;margin-bottom:14px;";
        card.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
                '<div><strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">&#127908; Audio Tagebuch (Speak &rarr; AI Polish &rarr; Hear Katja)</strong>' +
                '<div style="font-size:12.5px;color:#6b4e24;">Talk about your day in simple German — we transcribe, polish to natural A1/A2, and read it back natively!</div></div>' +
                '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
                    '<select id="atLvlSel" class="de-select"><option value="A1">Polish to A1</option><option value="A2" selected>Polish to A2</option></select>' +
                    '<button type="button" class="de-btn-dark" id="atMicBtn">&#127908; Record Voice (DE)</button>' +
                    '<button type="button" class="de-btn-light" id="atPolishBtn">&#10022; Polish &amp; Speak</button>' +
                '</div>' +
            '</div>' +
            '<textarea id="atTranscript" rows="2" placeholder="Press Record Voice (DE) and speak for 30-60s about your day... (e.g. Heute bin ich früh aufgestanden und habe Kaffee getrunken...)" style="width:100%;box-sizing:border-box;padding:8px 10px;border:1.5px solid #c99a3e;border-radius:6px;font-size:14px;"></textarea>' +
            '<div id="atResult" style="margin-top:10px;"></div>';
        tb.insertBefore(card, tb.firstChild);

        var rec = null, isRec = false;
        document.getElementById("atMicBtn").onclick = function() {
            var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SR) { alert("Speech Recognition is not available in this browser."); return; }
            var b = this;
            if (isRec && rec) { try { rec.stop(); } catch (e) {} return; }
            rec = new SR(); rec.lang = "de-DE"; rec.continuous = true; rec.interimResults = true;
            var ta = document.getElementById("atTranscript");
            var base = ta.value ? (ta.value.trim() + " ") : "";
            isRec = true; b.classList.add("g6-mic-rec"); b.innerHTML = "&#9632; Stop Recording";
            rec.onresult = function(ev) {
                var full = "";
                for (var i = 0; i < ev.results.length; i++) full += ev.results[i][0].transcript + " ";
                ta.value = (base + full).trim();
            };
            rec.onerror = function() { isRec = false; b.classList.remove("g6-mic-rec"); b.innerHTML = "&#127908; Record Voice (DE)"; };
            rec.onend = function() { isRec = false; b.classList.remove("g6-mic-rec"); b.innerHTML = "&#127908; Record Voice (DE)"; };
            try { rec.start(); } catch (e) { isRec = false; b.classList.remove("g6-mic-rec"); }
        };

        document.getElementById("atPolishBtn").onclick = function() {
            var sp = (document.getElementById("atTranscript").value || "").trim();
            if (!sp) { alert("Record or write a short spoken entry first!"); return; }
            var btn = this; btn.disabled = true;
            var out = document.getElementById("atResult");
            out.innerHTML = '<div style="font-size:13px;color:#7a6238;">Polishing your spoken diary to natural ' + esc(document.getElementById("atLvlSel").value) + ' German...</div>';
            fetch("gen5_ai_api.php?action=audio_diary", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ spoken: sp, level: document.getElementById("atLvlSel").value })
            }).then(function(r) { return r.json(); }).then(function(d) {
                btn.disabled = false;
                if (!d || !d.ok || !d.data) {
                    out.innerHTML = '<div style="color:#8c2335;font-weight:700;">&#9888; ' + esc((d && d.error) || "Polish failed") + '</div>';
                    return;
                }
                var D = d.data;
                var fixHtml = (D.fixes || []).map(function(f) {
                    return '<li style="margin-bottom:4px;"><span style="color:#8c2335;text-decoration:line-through;">' + esc(f.before) + '</span> &rarr; <strong style="color:#266039;">' + esc(f.after) + '</strong> <span style="color:#6b4e24;">(' + esc(f.why) + ')</span></li>';
                }).join("");
                out.innerHTML =
                    '<div style="background:#fdf9f0;border:1.5px solid #266039;border-radius:7px;padding:12px 14px;">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                            '<strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;">' + esc(D.title_de) + '</strong>' +
                            '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                                '<button type="button" class="de-btn-dark" style="padding:4px 10px;font-size:12px;" id="atPlayPol">&#9654; Hear Katja (0.85x)</button>' +
                                '<button type="button" class="de-btn-light" style="padding:4px 10px;font-size:12px;" id="atCopyTb">&darr; Insert into Diary</button>' +
                            '</div>' +
                        '</div>' +
                        '<div style="font-family:Georgia,serif;font-size:16px;font-weight:700;color:#266039;line-height:1.6;">' + esc(D.polished_de) + '</div>' +
                        '<div style="font-size:12.5px;color:#5c492c;margin:4px 0 8px;">' + esc(D.translation_en) + '</div>' +
                        (fixHtml ? ('<ul style="margin:6px 0;padding-left:18px;font-size:12.5px;">' + fixHtml + '</ul>') : '') +
                        (D.upgrade_phrase ? ('<div style="font-size:12.5px;margin-top:6px;padding-top:6px;border-top:1px dashed #c99a3e;"><strong>Bonus Phrase:</strong> <em>' + esc(D.upgrade_phrase.de) + '</em> — ' + esc(D.upgrade_phrase.en) + '</div>') : '') +
                    '</div>';
                speakDe(D.polished_de, 0.85);
                document.getElementById("atPlayPol").onclick = function() { speakDe(D.polished_de, 0.85); };
                document.getElementById("atCopyTb").onclick = function() {
                    var tbArea = document.getElementById("tbBodyArea");
                    if (tbArea) { tbArea.value = D.polished_de; tbArea.focus(); this.textContent = "✓ Inserted!"; }
                };
                if (window.deLogActivity) window.deLogActivity("drills", 2);
            }).catch(function() { btn.disabled = false; });
        };
    }

    mountAudioTagebuch();
    setTimeout(mountAudioTagebuch, 500);
    setTimeout(mountAudioTagebuch, 1400);

    document.addEventListener("click", function(e) {
        var sp = e.target.closest("[data-g6-spk]");
        if (sp) speakDe(sp.getAttribute("data-g6-spk"), 0.85);
    });
})();
