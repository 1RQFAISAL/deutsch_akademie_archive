(function() {
    var D = window.GEN2_A2_DATA || {};
    var DIARY_KEY = "de_tagebuch_v1";
    var LYRICS_KEY = "de_lyrics_saved_v1";
    var CUSTOM_KEY = "de_custom_vocab_v1";
    var A2_MAST_KEY = "de_a2_mastered_v1";

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function readLS(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
    function writeLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function spk(txt) {
        if (typeof window.studySpeak === "function") window.studySpeak(txt);
        else if (typeof window.deLabSpeak === "function") window.deLabSpeak(txt, 0.7);
    }

    function splitSyl(word) {
        var clean = String(word || "").trim().replace(/[.,!?;:„“"()]/g, "");
        if (clean.length <= 4) return clean || "—";
        var lower = clean.toLowerCase(), units = [], i = 0;
        while (i < clean.length) {
            var rem = lower.slice(i), len = 1;
            if (rem.indexOf("sch") === 0) len = 3;
            else if (/^(ch|ck|ph|th|qu|ie|ei|eu|äu|au|ai)/.test(rem)) len = 2;
            units.push(clean.slice(i, i + len));
            i += len;
        }
        var vp = [];
        for (var k = 0; k < units.length; k++) if (/^[aeiouäöüy]/i.test(units[k])) vp.push(k);
        if (vp.length <= 1) return clean;
        var sp = {};
        for (var p = 0; p < vp.length - 1; p++) {
            var a = vp[p], b = vp[p + 1], cc = b - a - 1;
            if (cc === 0) sp[b] = true;
            else if (cc === 1) sp[a + 1] = true;
            else sp[b - 1] = true;
        }
        var out = "";
        for (var m = 0; m < units.length; m++) { if (m > 0 && sp[m]) out += "-"; out += units[m]; }
        return out;
    }

    // Delegated audio handler for data-g2-speak buttons
    document.addEventListener("click", function(e) {
        var btn = e.target.closest("[data-g2-speak]");
        if (btn) {
            e.preventDefault();
            spk(btn.getAttribute("data-g2-speak"));
        }
    });

    // =========================================================================
    // TAB 11: A2 LAB (Wortbildung + Wo/Wohin Simulator + Verben+Prep + A2 Sentences)
    // =========================================================================
    var a2Lab = document.getElementById("panelA2Lab");
    if (a2Lab) {
        a2Lab.innerHTML =
            '<div class="de-filter-bar" style="margin-bottom:14px;">' +
                '<div class="de-sub-tabs" id="g2A2SubTabs">' +
                    '<button type="button" class="de-sub-tab active" data-g2sub="g2SubWort">1. Wortbildung (Komposita &amp; Prefixes)</button>' +
                    '<button type="button" class="de-sub-tab" data-g2sub="g2SubWo">2. Wo? vs. Wohin? Simulator</button>' +
                    '<button type="button" class="de-sub-tab" data-g2sub="g2SubPrep">3. Verben + Präpositionen &amp; Collocations</button>' +
                    '<button type="button" class="de-sub-tab" data-g2sub="g2SubA2Sent">4. A2 Bridge Sentences (30)</button>' +
                '</div>' +
            '</div>' +
            '<div id="g2SubWort" class="g2-subpanel"></div>' +
            '<div id="g2SubWo" class="g2-subpanel" style="display:none;"></div>' +
            '<div id="g2SubPrep" class="g2-subpanel" style="display:none;"></div>' +
            '<div id="g2SubA2Sent" class="g2-subpanel" style="display:none;"></div>';

        a2Lab.querySelectorAll("#g2A2SubTabs .de-sub-tab").forEach(function(tab) {
            tab.addEventListener("click", function() {
                a2Lab.querySelectorAll("#g2A2SubTabs .de-sub-tab").forEach(function(t) { t.classList.remove("active"); });
                a2Lab.querySelectorAll(".g2-subpanel").forEach(function(p) { p.style.display = "none"; });
                tab.classList.add("active");
                var target = document.getElementById(tab.getAttribute("data-g2sub"));
                if (target) target.style.display = "block";
            });
        });

        // --- Sub 1: Wortbildung (Komposita + Verb Prefix Tree) ---
        var trees = D.prefix_trees || {};
        var rootKeys = Object.keys(trees);
        var kompHtml = (D.komposita || []).map(function(k) {
            var full = k.art + " " + k.word;
            return '<div class="de-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:7px;">' +
                '<div>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                        '<div><span class="de-art-badge art-' + esc(k.art) + '">' + esc(k.art) + '</span> <strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;">' + esc(k.word) + '</strong></div>' +
                        '<button type="button" class="de-spk-mini" data-g2-speak="' + esc(full) + '">&#9654;</button>' +
                    '</div>' +
                    '<div style="font-size:12.5px;color:#6b4e24;margin-top:5px;">' + esc(k.parts.join("  +  ")) + '</div>' +
                    '<div style="font-size:13.5px;font-weight:700;color:#2e5b34;margin-top:3px;">= ' + esc(k.en) + '</div>' +
                '</div>' +
                '<div class="de-vocab-ex"><span>' + esc(k.ex) + '</span><button type="button" class="de-spk-mini" style="height:24px;min-width:28px;" data-g2-speak="' + esc(k.ex) + '">&#9654;</button></div>' +
            '</div>';
        }).join("");

        var rootBtns = rootKeys.map(function(rk, idx) {
            return '<button type="button" class="de-sub-tab' + (idx === 0 ? ' active' : '') + '" data-proot="' + esc(rk) + '">' + esc(trees[rk].root) + '</button>';
        }).join("");

        document.getElementById("g2SubWort").innerHTML =
            '<h2 class="de-sec-heading"><span>Verb Prefix Trees (Präfix-Baum)</span><span class="de-sec-note">1 root verb unlocks 5+ essential meanings</span></h2>' +
            '<div class="de-card" style="margin-bottom:16px;">' +
                '<div class="de-sub-tabs" id="g2PrefixTabs" style="margin-bottom:11px;">' + rootBtns + '</div>' +
                '<div id="g2PrefixTableWrap"></div>' +
            '</div>' +
            '<h2 class="de-sec-heading"><span>Compound Word Builder (Komposita)</span><span class="de-sec-note">Golden Rule: The article ALWAYS comes from the LAST word!</span></h2>' +
            '<div class="de-vocab-grid">' + kompHtml + '</div>';

        function renderPrefixTree(rk) {
            var tr = trees[rk];
            if (!tr) return;
            var rows = tr.items.map(function(it) {
                var cleanV = it.verb.replace("|", "");
                return '<tr>' +
                    '<td><strong style="font-family:Georgia,serif;font-size:15.5px;">' + esc(it.verb) + '</strong></td>' +
                    '<td><span class="de-type-pill">' + esc(it.kind) + '</span></td>' +
                    '<td>' + esc(it.en) + '</td>' +
                    '<td><strong>' + esc(it.perf) + '</strong></td>' +
                    '<td>' + esc(it.ex) + '</td>' +
                    '<td><button type="button" class="de-spk-mini" data-g2-speak="' + esc(cleanV + '. ' + it.ex) + '">&#9654;</button></td>' +
                '</tr>';
            }).join("");
            document.getElementById("g2PrefixTableWrap").innerHTML =
                '<table class="de-gram-table"><tr><th>Verb</th><th>Type</th><th>Meaning</th><th>Perfekt</th><th>Example</th><th>Audio</th></tr>' + rows + '</table>';
        }
        document.querySelectorAll("#g2PrefixTabs .de-sub-tab").forEach(function(b) {
            b.addEventListener("click", function() {
                document.querySelectorAll("#g2PrefixTabs .de-sub-tab").forEach(function(x) { x.classList.remove("active"); });
                b.classList.add("active");
                renderPrefixTree(b.getAttribute("data-proot"));
            });
        });
        if (rootKeys.length) renderPrefixTree(rootKeys[0]);

        // --- Sub 2: Wo? vs. Wohin? Interactive Visual Simulator ---
        var simObjects = [
            { label: "die Lampe (standing)", objAkk: "die Lampe", objNom: "Die Lampe", vMove: "stelle", vStay: "steht" },
            { label: "das Buch (lying)", objAkk: "das Buch", objNom: "Das Buch", vMove: "lege", vStay: "liegt" },
            { label: "der Laptop (lying)", objAkk: "den Laptop", objNom: "Der Laptop", vMove: "lege", vStay: "liegt" },
            { label: "die Jacke (hanging)", objAkk: "die Jacke", objNom: "Die Jacke", vMove: "hänge", vStay: "hängt" },
            { label: "die Flasche (standing)", objAkk: "die Flasche", objNom: "Die Flasche", vMove: "stelle", vStay: "steht" },
            { label: "ich / mich (sitting)", objAkk: "mich", objNom: "Ich", vMove: "setze", vStay: "sitze" }
        ];
        var simPlaces = [
            { label: "der Tisch (Masc.)", akk: "den Tisch", dat: "dem Tisch", g: "der" },
            { label: "das Bett (Neut.)", akk: "das Bett", dat: "dem Bett", g: "das" },
            { label: "die Tasche (Fem.)", akk: "die Tasche", dat: "der Tasche", g: "die" },
            { label: "der Schrank (Masc.)", akk: "den Schrank", dat: "dem Schrank", g: "der" },
            { label: "das Zimmer (Neut.)", akk: "das Zimmer", dat: "dem Zimmer", g: "das" },
            { label: "die Wand (Fem.)", akk: "die Wand", dat: "der Wand", g: "die" }
        ];
        var simPreps = ["auf", "in", "neben", "unter", "vor", "hinter", "an", "über"];

        function prepPhrase(prep, place, isAkk) {
            if (isAkk) {
                if (prep === "in" && place.g === "das") return "ins " + place.akk.replace(/^das\s+/, "");
                if (prep === "an" && place.g === "das") return "ans " + place.akk.replace(/^das\s+/, "");
                return prep + " " + place.akk;
            } else {
                if (prep === "in" && (place.g === "der" || place.g === "das")) return "im " + place.dat.replace(/^dem\s+/, "");
                if (prep === "an" && (place.g === "der" || place.g === "das")) return "am " + place.dat.replace(/^dem\s+/, "");
                return prep + " " + place.dat;
            }
        }

        var prepCards = (D.wo_wohin_preps || []).map(function(p) {
            return '<tr><td><strong>' + esc(p.prep) + '</strong></td><td>' + esc(p.en) + '</td><td class="de-gram-hi">' + esc(p.akk) + '</td><td>' + esc(p.dat) + '</td></tr>';
        }).join("");

        document.getElementById("g2SubWo").innerHTML =
            '<div class="de-lab-grid" style="margin-bottom:14px;">' +
                '<div class="de-card">' +
                    '<strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">Live Wo? vs. Wohin? Simulator</strong>' +
                    '<p style="font-size:13px;color:#5c492c;margin:5px 0 10px;">Pick any object, preposition, and location to see how German switches between <strong>Movement (Akkusativ)</strong> and <strong>Position (Dativ)</strong>.</p>' +
                    '<div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px;">' +
                        '<select id="simObjSel" class="de-input">' + simObjects.map(function(o, i) { return '<option value="' + i + '">' + esc(o.label) + '</option>'; }).join("") + '</select>' +
                        '<select id="simPrepSel" class="de-input">' + simPreps.map(function(p) { return '<option value="' + p + '">' + p + '</option>'; }).join("") + '</select>' +
                        '<select id="simPlaceSel" class="de-input">' + simPlaces.map(function(pl, i) { return '<option value="' + i + '">' + esc(pl.label) + '</option>'; }).join("") + '</select>' +
                    '</div>' +
                    '<div class="de-result-box" style="margin-bottom:9px;">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                            '<div><span class="de-type-pill" style="background:#8c2335;color:#fff;border-color:#8c2335;">Wohin? (Movement &rarr; Akkusativ)</span><div id="simWohinOut" style="font-family:Georgia,serif;font-size:18px;font-weight:700;color:#3c0811;margin-top:5px;"></div></div>' +
                            '<button type="button" class="de-spk-mini" id="simWohinSpk">&#9654;</button>' +
                        '</div>' +
                    '</div>' +
                    '<div class="de-result-box">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                            '<div><span class="de-type-pill" style="background:#1f4b6e;color:#fff;border-color:#1f4b6e;">Wo? (Static Location &rarr; Dativ)</span><div id="simWoOut" style="font-family:Georgia,serif;font-size:18px;font-weight:700;color:#3c0811;margin-top:5px;"></div></div>' +
                            '<button type="button" class="de-spk-mini" id="simWoSpk">&#9654;</button>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="de-card">' +
                    '<strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">The 9 Two-Way Prepositions (Wechselpräpositionen)</strong>' +
                    '<table class="de-gram-table"><tr><th>Prep</th><th>Meaning</th><th>Wohin? (+Akk)</th><th>Wo? (+Dat)</th></tr>' + prepCards + '</table>' +
                    '<div style="font-size:12.5px;color:#5c492c;margin-top:8px;"><strong>Action vs State Pairs:</strong> stellen/stehen (vertical) · legen/liegen (flat) · setzen/sitzen (sit) · hängen/hängen (hang).</div>' +
                '</div>' +
            '</div>';

        function updateWoSim() {
            var o = simObjects[parseInt(document.getElementById("simObjSel").value, 10) || 0];
            var prep = document.getElementById("simPrepSel").value;
            var pl = simPlaces[parseInt(document.getElementById("simPlaceSel").value, 10) || 0];
            var wohin = "Ich " + o.vMove + " " + o.objAkk + " " + prepPhrase(prep, pl, true) + ".";
            var wo = o.objNom + " " + o.vStay + " " + prepPhrase(prep, pl, false) + ".";
            document.getElementById("simWohinOut").textContent = wohin;
            document.getElementById("simWoOut").textContent = wo;
            document.getElementById("simWohinSpk").setAttribute("data-g2-speak", wohin);
            document.getElementById("simWoSpk").setAttribute("data-g2-speak", wo);
        }
        ["simObjSel", "simPrepSel", "simPlaceSel"].forEach(function(id) {
            document.getElementById(id).addEventListener("change", updateWoSim);
        });
        updateWoSim();

        // --- Sub 3: Verben mit Präpositionen + Collocations ---
        var vpList = D.verb_preps || [];
        var collList = D.collocations || [];

        document.getElementById("g2SubPrep").innerHTML =
            '<div class="de-filter-bar">' +
                '<div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">' +
                    '<strong style="font-family:Georgia,serif;color:#3c0811;">Verben mit Präpositionen (' + vpList.length + ')</strong>' +
                    '<select id="vpCaseFilter" class="de-input" style="font-size:12.5px;padding:4px 8px;"><option value="ALL">All Cases</option><option value="Akk">+ Akkusativ</option><option value="Dat">+ Dativ</option></select>' +
                '</div>' +
                '<input type="search" id="vpSearchInp" class="de-input" placeholder="Search verb, prep, or meaning..." style="width:230px;font-size:13px;">' +
            '</div>' +
            '<div class="de-card" style="margin-bottom:16px;"><table class="de-gram-table" id="vpTable"></table></div>' +
            '<h2 class="de-sec-heading"><span>Natural Collocations (Nomen-Verb-Verbindungen)</span><span class="de-sec-note">Speak authentic German instead of word-for-word translation</span></h2>' +
            '<div class="de-vocab-grid">' +
                collList.map(function(c) {
                    return '<div class="de-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:6px;">' +
                        '<div>' +
                            '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                                '<strong style="font-family:Georgia,serif;font-size:16px;color:#3c0811;">' + esc(c.de) + '</strong>' +
                                '<button type="button" class="de-spk-mini" data-g2-speak="' + esc(c.ex) + '">&#9654;</button>' +
                            '</div>' +
                            '<div style="font-size:13px;font-weight:700;color:#2e5b34;margin-top:3px;">' + esc(c.en) + '</div>' +
                        '</div>' +
                        '<div class="de-vocab-ex"><span>' + esc(c.ex) + '</span></div>' +
                    '</div>';
                }).join("") +
            '</div>';

        function renderVpTable() {
            var cf = document.getElementById("vpCaseFilter").value;
            var q = (document.getElementById("vpSearchInp").value || "").trim().toLowerCase();
            var filtered = vpList.filter(function(v) {
                var okC = (cf === "ALL" || v.kase === cf);
                var okQ = !q || (v.verb + " " + v.prep + " " + v.kase + " " + v.en + " " + v.ex).toLowerCase().indexOf(q) !== -1;
                return okC && okQ;
            });
            var rows = '<tr><th>Verb + Prep</th><th>Case</th><th>Meaning</th><th>Example Sentence</th><th>Audio</th></tr>' +
                filtered.map(function(v) {
                    return '<tr>' +
                        '<td><strong>' + esc(v.verb) + '</strong> <span class="de-gram-hi">' + esc(v.prep) + '</span></td>' +
                        '<td><span class="de-type-pill">+' + esc(v.kase) + '</span></td>' +
                        '<td>' + esc(v.en) + '</td>' +
                        '<td>' + esc(v.ex) + '</td>' +
                        '<td><button type="button" class="de-spk-mini" data-g2-speak="' + esc(v.ex) + '">&#9654;</button></td>' +
                    '</tr>';
                }).join("");
            document.getElementById("vpTable").innerHTML = rows;
        }
        document.getElementById("vpCaseFilter").addEventListener("change", renderVpTable);
        document.getElementById("vpSearchInp").addEventListener("input", renderVpTable);
        renderVpTable();

        // --- Sub 4: A2 Bridge Sentences (30) ---
        var a2Sents = D.a2_sentences || [];
        function renderA2Sents() {
            var mast = readLS(A2_MAST_KEY, []);
            if (!Array.isArray(mast)) mast = [];
            document.getElementById("g2SubA2Sent").innerHTML =
                '<div class="de-filter-bar"><strong style="font-family:Georgia,serif;color:#3c0811;">A2 Bridge Sentences (' + mast.length + ' / ' + a2Sents.length + ' Mastered)</strong><span style="font-size:12.5px;color:#6b4e24;">Click ✓ to track mastery (synced to MAMP)</span></div>' +
                '<div class="de-verb-grid">' +
                a2Sents.map(function(s) {
                    var done = mast.indexOf(s.id) !== -1;
                    return '<div class="de-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:8px;' + (done ? 'border-color:#2e5b34;' : '') + '">' +
                        '<div>' +
                            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">' +
                                '<span class="de-type-pill">A2 #' + s.id + ' · ' + esc(s.tag) + '</span>' +
                                '<div style="display:flex;gap:6px;">' +
                                    '<button type="button" class="de-spk-mini" data-g2-speak="' + esc(s.de) + '">&#9654;</button>' +
                                    '<button type="button" class="de-btn-light" data-a2mast="' + s.id + '" style="padding:3px 9px;' + (done ? 'background:#2e5b34;color:#fff;border-color:#2e5b34;' : '') + '">' + (done ? '✓ Mastered' : '✓ Mark') + '</button>' +
                                '</div>' +
                            '</div>' +
                            '<div style="font-family:Georgia,serif;font-size:17px;font-weight:700;color:#3c0811;line-height:1.45;">' + esc(s.de) + '</div>' +
                            '<div style="font-size:13px;color:#5c492c;margin-top:4px;">' + esc(s.en) + '</div>' +
                        '</div>' +
                    '</div>';
                }).join("") +
                '</div>';
        }
        document.getElementById("g2SubA2Sent").addEventListener("click", function(e) {
            var b = e.target.closest("[data-a2mast]");
            if (!b) return;
            var id = parseInt(b.getAttribute("data-a2mast"), 10);
            var mast = readLS(A2_MAST_KEY, []);
            if (!Array.isArray(mast)) mast = [];
            var i = mast.indexOf(id);
            if (i === -1) { mast.push(id); if (window.deLogActivity) window.deLogActivity("sentences", 1); }
            else mast.splice(i, 1);
            writeLS(A2_MAST_KEY, mast);
            renderA2Sents();
        });
        renderA2Sents();
        window.addEventListener("de-storage-synced", renderA2Sents);
    }

    // =========================================================================
    // TAB 12: MEDIEN & LYRICS STUDIO (Song Lyrics / .SRT Reader + Gap-Fill)
    // =========================================================================
    var lyrPanel = document.getElementById("panelLyrics");
    if (lyrPanel) {
        var curParsedLines = [];
        var lyrMode = "reader";
        var selectedLyrWord = "";

        lyrPanel.innerHTML =
            '<div class="de-card" style="margin-bottom:14px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
                    '<strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">Medien &amp; Lyrics Studio (Songs &amp; .SRT Subtitles)</strong>' +
                    '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                        '<button type="button" class="de-btn-light" id="lyrLoadSongBtn">Load Sample Song</button>' +
                        '<button type="button" class="de-btn-light" id="lyrLoadSrtBtn">Load Sample .SRT</button>' +
                        '<select id="lyrSavedSel" class="de-input" style="font-size:12.5px;padding:4px 8px;"><option value="">Saved Texts (0)</option></select>' +
                    '</div>' +
                '</div>' +
                '<div style="display:flex;gap:8px;margin-bottom:8px;flex-wrap:wrap;">' +
                    '<input id="lyrTitleInp" class="de-input" placeholder="Title (e.g., Rammstein - Sonne or Dark Ep.1)" style="flex:1;min-width:220px;">' +
                    '<button type="button" class="de-btn-light" id="lyrSaveBtn">Save to MAMP</button>' +
                '</div>' +
                '<textarea id="lyrRawArea" class="de-input" rows="5" style="width:100%;font-family:Georgia,serif;font-size:14.5px;box-sizing:border-box;" placeholder="Paste German song lyrics, article text, or raw .SRT subtitle blocks here..."></textarea>' +
                '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap;">' +
                    '<button type="button" class="de-btn-dark" id="lyrParseReaderBtn">&#9654; Interactive Reader Mode</button>' +
                    '<button type="button" class="de-btn-light" id="lyrParseGapBtn">&#9998; LyricsTraining Gap-Fill (20%)</button>' +
                '</div>' +
            '</div>' +
            '<div id="lyrWordBar" class="de-card" style="display:none;margin-bottom:12px;background:#fff9eb;border-color:#3c0811;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">' +
                    '<div><strong id="lyrSelWord" style="font-family:Georgia,serif;font-size:19px;color:#3c0811;">—</strong> <span id="lyrSelSyl" style="font-size:12.5px;color:#7a6238;margin-left:6px;"></span></div>' +
                    '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
                        '<input id="lyrQuickEn" class="de-input" placeholder="English meaning..." style="width:170px;font-size:12.5px;padding:4px 8px;">' +
                        '<button type="button" class="de-btn-dark" id="lyrSpeakSelBtn">&#9654; Listen</button>' +
                        '<button type="button" class="de-btn-light" id="lyrAddDictBtn">+ Add to My Dictionary</button>' +
                    '</div>' +
                '</div>' +
            '</div>' +
            '<div id="lyrStage" class="de-card"></div>';

        function cleanSrtAndSplit(raw) {
            var lines = String(raw || "").replace(/\r/g, "").split("\n");
            var out = [];
            lines.forEach(function(ln) {
                var t = ln.trim();
                if (!t) return;
                if (/^\d+$/.test(t)) return;
                if (/^\d{2}:\d{2}:\d{2}[,.]\d{3}\s*-->/.test(t)) return;
                t = t.replace(/<[^>]+>/g, "").trim();
                if (t) out.push(t);
            });
            return out;
        }

        function refreshSavedLyricsDropdown() {
            var saved = readLS(LYRICS_KEY, []);
            if (!Array.isArray(saved)) saved = [];
            var sel = document.getElementById("lyrSavedSel");
            sel.innerHTML = '<option value="">Saved Texts (' + saved.length + ')</option>' +
                saved.map(function(s, i) { return '<option value="' + i + '">' + esc(s.title) + '</option>'; }).join("");
        }

        function renderLyricsStage() {
            var stage = document.getElementById("lyrStage");
            if (!curParsedLines.length) {
                stage.innerHTML = '<div style="text-align:center;color:#7a6238;">Paste German lyrics or .SRT subtitles above and click <strong>Interactive Reader Mode</strong> or <strong>Gap-Fill</strong>.</div>';
                return;
            }
            if (lyrMode === "reader") {
                stage.innerHTML = curParsedLines.map(function(ln) {
                    var tokenized = ln.split(/([A-Za-zÄÖÜäöüß]+(?:-[A-Za-zÄÖÜäöüß]+)*)/).map(function(part, idx) {
                        if (idx % 2 === 1) return '<span class="lyr-tok" data-ltok="' + esc(part) + '" style="cursor:pointer;border-bottom:1px dotted #c99a3e;padding:0 1px;">' + esc(part) + '</span>';
                        return esc(part);
                    }).join("");
                    return '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border-bottom:1px dashed rgba(201,154,62,0.5);">' +
                        '<div style="font-family:Georgia,serif;font-size:17px;line-height:1.55;">' + tokenized + '</div>' +
                        '<button type="button" class="de-spk-mini" data-g2-speak="' + esc(ln) + '">&#9654;</button>' +
                    '</div>';
                }).join("");
            } else {
                var gapIdx = 0;
                var html = curParsedLines.map(function(ln) {
                    var parts = ln.split(/([A-Za-zÄÖÜäöüß]+)/);
                    var built = parts.map(function(p, idx) {
                        if (idx % 2 === 1 && p.length >= 4) {
                            gapIdx++;
                            if (gapIdx % 5 === 2) {
                                return '<input type="text" class="de-input lyr-gap-inp" data-ans="' + esc(p) + '" placeholder="' + esc(p[0]) + '..." style="width:' + Math.max(85, p.length * 10) + 'px;padding:2px 6px;font-family:Georgia,serif;font-size:15px;display:inline-block;margin:0 2px;">';
                            }
                        }
                        return esc(p);
                    }).join("");
                    return '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 10px;border-bottom:1px dashed rgba(201,154,62,0.5);">' +
                        '<div style="font-family:Georgia,serif;font-size:16.5px;line-height:1.9;">' + built + '</div>' +
                        '<button type="button" class="de-spk-mini" data-g2-speak="' + esc(ln) + '">&#9654;</button>' +
                    '</div>';
                }).join("");
                stage.innerHTML =
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
                        '<strong style="color:#3c0811;">Listen to each line and fill the missing words:</strong>' +
                        '<div style="display:flex;gap:7px;"><button type="button" class="de-btn-dark" id="lyrCheckGapsBtn">&#10003; Check Gaps</button><button type="button" class="de-btn-light" id="lyrRevealGapsBtn">Reveal All</button></div>' +
                    '</div>' + html + '<div id="lyrGapScore" style="margin-top:10px;font-weight:700;color:#3c0811;"></div>';

                document.getElementById("lyrCheckGapsBtn").onclick = function() {
                    var inps = stage.querySelectorAll(".lyr-gap-inp"), ok = 0;
                    inps.forEach(function(inp) {
                        var ans = inp.getAttribute("data-ans") || "";
                        var good = (inp.value || "").trim().toLowerCase() === ans.toLowerCase();
                        inp.style.borderColor = good ? "#2e5b34" : "#8c2335";
                        inp.style.background = good ? "#eef7ef" : "#fdeef0";
                        if (good) ok++;
                    });
                    document.getElementById("lyrGapScore").textContent = "Gap-Fill Score: " + ok + " / " + inps.length + " (" + Math.round((ok / Math.max(1, inps.length)) * 100) + "%)";
                    if (window.deLogActivity) window.deLogActivity("drills", 1);
                };
                document.getElementById("lyrRevealGapsBtn").onclick = function() {
                    stage.querySelectorAll(".lyr-gap-inp").forEach(function(inp) {
                        inp.value = inp.getAttribute("data-ans") || "";
                        inp.style.borderColor = "#2e5b34";
                    });
                };
            }
        }

        document.getElementById("lyrStage").addEventListener("click", function(e) {
            var tok = e.target.closest(".lyr-tok");
            if (!tok) return;
            selectedLyrWord = tok.getAttribute("data-ltok") || "";
            document.getElementById("lyrWordBar").style.display = "block";
            document.getElementById("lyrSelWord").textContent = selectedLyrWord;
            document.getElementById("lyrSelSyl").textContent = "[" + splitSyl(selectedLyrWord) + "]";
            document.getElementById("lyrQuickEn").value = "";
            spk(selectedLyrWord);
        });
        document.getElementById("lyrSpeakSelBtn").onclick = function() { if (selectedLyrWord) spk(selectedLyrWord); };
        document.getElementById("lyrAddDictBtn").onclick = function() {
            if (!selectedLyrWord) return;
            var en = (document.getElementById("lyrQuickEn").value || "").trim() || "(from Lyrics/SRT)";
            var list = readLS(CUSTOM_KEY, []);
            if (!Array.isArray(list)) list = [];
            list.unshift({ id: "cv_" + Date.now(), art: "phrase", word: selectedLyrWord, pl: "—", en: en, ex: "" });
            writeLS(CUSTOM_KEY, list);
            if (typeof window.deRenderCustomDict === "function") window.deRenderCustomDict();
            document.getElementById("lyrAddDictBtn").textContent = "✓ Saved!";
            setTimeout(function() { document.getElementById("lyrAddDictBtn").textContent = "+ Add to My Dictionary"; }, 1200);
        };

        document.getElementById("lyrLoadSongBtn").onclick = function() {
            document.getElementById("lyrTitleInp").value = "Sample Song — Sonne Excerpt";
            document.getElementById("lyrRawArea").value = (D.sample_lyrics && D.sample_lyrics.song) || "";
            curParsedLines = cleanSrtAndSplit(document.getElementById("lyrRawArea").value);
            lyrMode = "reader";
            renderLyricsStage();
        };
        document.getElementById("lyrLoadSrtBtn").onclick = function() {
            document.getElementById("lyrTitleInp").value = "Sample .SRT — Am Bahnhof";
            document.getElementById("lyrRawArea").value = (D.sample_lyrics && D.sample_lyrics.srt) || "";
            curParsedLines = cleanSrtAndSplit(document.getElementById("lyrRawArea").value);
            lyrMode = "reader";
            renderLyricsStage();
        };
        document.getElementById("lyrParseReaderBtn").onclick = function() {
            curParsedLines = cleanSrtAndSplit(document.getElementById("lyrRawArea").value);
            lyrMode = "reader";
            renderLyricsStage();
        };
        document.getElementById("lyrParseGapBtn").onclick = function() {
            curParsedLines = cleanSrtAndSplit(document.getElementById("lyrRawArea").value);
            lyrMode = "gap";
            renderLyricsStage();
        };
        document.getElementById("lyrSaveBtn").onclick = function() {
            var raw = (document.getElementById("lyrRawArea").value || "").trim();
            if (!raw) return;
            var title = (document.getElementById("lyrTitleInp").value || "").trim() || ("Text " + new Date().toLocaleDateString());
            var saved = readLS(LYRICS_KEY, []);
            if (!Array.isArray(saved)) saved = [];
            saved.unshift({ title: title, raw: raw, ts: Date.now() });
            writeLS(LYRICS_KEY, saved.slice(0, 25));
            refreshSavedLyricsDropdown();
        };
        document.getElementById("lyrSavedSel").addEventListener("change", function() {
            var idx = parseInt(this.value, 10);
            var saved = readLS(LYRICS_KEY, []);
            if (!isNaN(idx) && saved[idx]) {
                document.getElementById("lyrTitleInp").value = saved[idx].title;
                document.getElementById("lyrRawArea").value = saved[idx].raw;
                curParsedLines = cleanSrtAndSplit(saved[idx].raw);
                lyrMode = "reader";
                renderLyricsStage();
            }
        });
        refreshSavedLyricsDropdown();
        document.getElementById("lyrRawArea").value = (D.sample_lyrics && D.sample_lyrics.song) || "";
        curParsedLines = cleanSrtAndSplit(document.getElementById("lyrRawArea").value);
        renderLyricsStage();
    }

    // =========================================================================
    // TAB 13: MEIN TAGEBUCH (GERMAN DIARY + LOCAL RULE CHECKER + AUDIO)
    // =========================================================================
    var tbPanel = document.getElementById("panelTagebuch");
    if (tbPanel) {
        var prompts = D.diary_prompts || ["Schreibe heute 4 Sätze über deinen Tag."];
        var promptIdx = Math.floor(Math.random() * prompts.length);
        var todayIso = (function() {
            var d = new Date(), m = d.getMonth() + 1, day = d.getDate();
            return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
        })();

        tbPanel.innerHTML =
            '<div class="de-lab-grid">' +
                '<div class="de-card">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
                        '<strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">Mein Tagebuch &mdash; Daily German Journal</strong>' +
                        '<input type="date" id="tbDateInp" class="de-input" value="' + todayIso + '">' +
                    '</div>' +
                    '<div style="background:#fdf9f0;border:1px dashed #c99a3e;border-radius:6px;padding:8px 11px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                        '<div style="font-size:13px;color:#4a351c;"><strong>Prompt:</strong> <span id="tbPromptText">' + esc(prompts[promptIdx]) + '</span></div>' +
                        '<button type="button" class="de-btn-light" id="tbNewPromptBtn" style="padding:3px 9px;font-size:12px;">&#8635; Idea</button>' +
                    '</div>' +
                    '<input id="tbTitleInp" class="de-input" placeholder="Entry title (e.g., Ein produktiver Tag)" style="width:100%;margin-bottom:8px;box-sizing:border-box;">' +
                    '<textarea id="tbBodyArea" class="de-input" rows="7" style="width:100%;font-family:Georgia,serif;font-size:15.5px;line-height:1.55;box-sizing:border-box;" placeholder="Heute habe ich ..."></textarea>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:9px;">' +
                        '<span id="tbWcStat" style="font-size:12.5px;font-weight:700;color:#6b4e24;">0 words</span>' +
                        '<div style="display:flex;gap:7px;flex-wrap:wrap;">' +
                            '<button type="button" class="de-btn-light" id="tbCheckBtn">&#10003; Check German</button>' +
                            '<button type="button" class="de-btn-light" id="tbListenBtn">&#9654; Listen to My Entry</button>' +
                            '<button type="button" class="de-btn-dark" id="tbSaveBtn">Save Entry to MAMP</button>' +
                        '</div>' +
                    '</div>' +
                    '<div id="tbCheckerOut" class="de-result-box" style="display:none;margin-top:10px;font-size:13px;line-height:1.55;"></div>' +
                '</div>' +
                '<div class="de-card">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
                        '<strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">Saved Journal Archive</strong>' +
                        '<span id="tbArchiveCnt" class="de-type-pill">0 entries</span>' +
                    '</div>' +
                    '<div id="tbArchiveList" style="display:flex;flex-direction:column;gap:8px;max-height:440px;overflow-y:auto;"></div>' +
                '</div>' +
            '</div>';

        var COMMON_NOUNS = ["arbeit","auto","arbeitgeber","bahnhof","bett","brot","buch","büro","computer","deutsch","e-mail","familie","fenster","film","firma","frage","frau","freizeit","freund","freundin","frühstück","geld","geschenk","gesundheit","handy","haus","hotel","informatik","jacke","jahr","kaffee","kind","kino","kollege","kopf","küche","kurs","lampe","mann","miete","milch","minute","monat","morgen","musik","mutter","nachbar","nacht","name","park","pass","preis","projekt","prüfung","quittung","regen","rechnung","reise","reis","schicht","schlüssel","schreibtisch","schwester","sonne","sport","sprache","stadt","straße","stuhl","stunde","supermarkt","tag","tasche","tee","termin","tisch","tür","uhr","universität","urlaub","vater","wasser","wetter","woche","wochenende","wohnung","wort","zeit","zimmer","zug"];
        var ARTICLES_BEFORE_NOUN = ["der","die","das","den","dem","des","ein","eine","einen","einem","einer","mein","meine","meinen","meinem","dein","deine","kein","keine","keinen","dieser","diese","dieses","im","am","zum","zur","ins","ans"];

        function runLocalGermanCheck(txt) {
            var notes = [];
            var clean = txt.trim();
            if (!clean) return ["Write a few German sentences first!"];
            var words = clean.split(/\s+/);
            var sentences = clean.split(/[.!?]+/).map(function(s) { return s.trim(); }).filter(Boolean);

            sentences.forEach(function(s, i) {
                if (s && /^[a-zäöüß]/.test(s)) {
                    notes.push("Sentence #" + (i + 1) + " starts with a lowercase letter: \"" + s.slice(0, 18) + "...\"");
                }
            });

            var capHints = [];
            for (var i = 0; i < words.length; i++) {
                var w = words[i].replace(/[.,!?;:„“"()]/g, "");
                var prev = i > 0 ? words[i - 1].replace(/[.,!?;:„“"()]/g, "").toLowerCase() : "";
                if (!w || !/^[a-zäöüß]/.test(w)) continue;
                if (COMMON_NOUNS.indexOf(w) !== -1) {
                    capHints.push(w + " → " + w[0].toUpperCase() + w.slice(1));
                } else if (ARTICLES_BEFORE_NOUN.indexOf(prev) !== -1 && w.length >= 4 && !/(e|er|es|en|ig|lich|isch|bar|gut|sehr|viel|neu|alt|groß|klein|kalt|warm|heiß|schön|ruhig|hell|schnell|langsam)$/.test(w)) {
                    capHints.push("Check capitalization after \"" + prev + "\": " + w);
                }
            }
            if (capHints.length) notes.push("Noun Capitalization: " + capHints.slice(0, 6).join(" · "));

            if (/\b(weil|dass|wenn|obwohl)\b/i.test(clean)) {
                notes.push("Subordinate Clause detected (weil / dass / wenn / obwohl): double-check that your conjugated verb sits at the very END of that clause!");
            }
            if (/\b(habe|hast|hat|haben|bin|bist|ist|sind)\b/i.test(clean)) {
                notes.push("Great use of Perfekt / auxiliary verbs! Check that Partizip II (ge-...-t / ge-...-en) sits at the end.");
            }
            if (!notes.length) {
                notes.push("✓ Looks clean! Capitalization and structure passed local checks — press 'Listen to My Entry' to verify flow by ear.");
            }
            return notes;
        }

        function renderDiaryArchive() {
            var entries = readLS(DIARY_KEY, []);
            if (!Array.isArray(entries)) entries = [];
            document.getElementById("tbArchiveCnt").textContent = entries.length + " entries";
            var box = document.getElementById("tbArchiveList");
            if (!entries.length) {
                box.innerHTML = '<div style="text-align:center;color:#7a6238;padding:18px 8px;">No journal entries saved yet. Write 3–5 German sentences on the left and save!</div>';
                return;
            }
            box.innerHTML = entries.map(function(en) {
                return '<div style="background:#fdf9f0;border:1px solid #d4aa52;border-radius:6px;padding:10px 12px;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">' +
                        '<div><span class="de-type-pill">' + esc(en.date) + '</span> <strong style="color:#3c0811;margin-left:4px;">' + esc(en.title) + '</strong></div>' +
                        '<div style="display:flex;gap:5px;">' +
                            '<button type="button" class="de-spk-mini" style="height:24px;" data-g2-speak="' + esc(en.body) + '">&#9654;</button>' +
                            '<button type="button" class="de-btn-light" style="padding:2px 8px;font-size:11.5px;" data-tb-open="' + esc(en.id) + '">Edit</button>' +
                            '<button type="button" class="de-btn-light" style="padding:2px 7px;font-size:11.5px;" data-tb-del="' + esc(en.id) + '">&times;</button>' +
                        '</div>' +
                    '</div>' +
                    '<div style="font-family:Georgia,serif;font-size:14px;color:#2c1412;white-space:pre-line;line-height:1.45;">' + esc(en.body) + '</div>' +
                '</div>';
            }).join("");
        }

        document.getElementById("tbNewPromptBtn").onclick = function() {
            promptIdx = (promptIdx + 1) % prompts.length;
            document.getElementById("tbPromptText").textContent = prompts[promptIdx];
        };
        document.getElementById("tbBodyArea").addEventListener("input", function() {
            var t = (this.value || "").trim();
            var wc = t ? t.split(/\s+/).length : 0;
            document.getElementById("tbWcStat").textContent = wc + " words";
        });
        document.getElementById("tbCheckBtn").onclick = function() {
            var notes = runLocalGermanCheck(document.getElementById("tbBodyArea").value || "");
            var out = document.getElementById("tbCheckerOut");
            out.innerHTML = notes.map(function(n) { return '<div>&bull; ' + esc(n) + '</div>'; }).join("");
            out.style.display = "block";
        };
        document.getElementById("tbListenBtn").onclick = function() {
            var body = (document.getElementById("tbBodyArea").value || "").trim();
            if (body) spk(body);
        };
        document.getElementById("tbSaveBtn").onclick = function() {
            var date = document.getElementById("tbDateInp").value || todayIso;
            var title = (document.getElementById("tbTitleInp").value || "").trim() || ("Tagebuch · " + date);
            var body = (document.getElementById("tbBodyArea").value || "").trim();
            if (!body) { alert("Write at least one German sentence before saving."); return; }
            var entries = readLS(DIARY_KEY, []);
            if (!Array.isArray(entries)) entries = [];
            entries.unshift({ id: "tb_" + Date.now(), date: date, title: title, body: body });
            writeLS(DIARY_KEY, entries);
            if (window.deLogActivity) window.deLogActivity("drills", 2);
            renderDiaryArchive();
            var out = document.getElementById("tbCheckerOut");
            out.innerHTML = '<strong style="color:#1f5c2a;">&#10003; Entry saved &amp; synced to MAMP!</strong>';
            out.style.display = "block";
        };
        document.getElementById("tbArchiveList").addEventListener("click", function(e) {
            var op = e.target.closest("[data-tb-open]");
            if (op) {
                var id = op.getAttribute("data-tb-open");
                var en = readLS(DIARY_KEY, []).find(function(x) { return x.id === id; });
                if (en) {
                    document.getElementById("tbDateInp").value = en.date;
                    document.getElementById("tbTitleInp").value = en.title;
                    document.getElementById("tbBodyArea").value = en.body;
                    document.getElementById("tbWcStat").textContent = (en.body.trim().split(/\s+/).length) + " words";
                }
                return;
            }
            var dl = e.target.closest("[data-tb-del]");
            if (dl) {
                var did = dl.getAttribute("data-tb-del");
                writeLS(DIARY_KEY, readLS(DIARY_KEY, []).filter(function(x) { return x.id !== did; }));
                renderDiaryArchive();
            }
        });
        renderDiaryArchive();
        window.addEventListener("de-storage-synced", renderDiaryArchive);
    }
})();
