(function() {
    if (window.__deDictGen4Loaded) return;
    window.__deDictGen4Loaded = true;
    var VOICE2_PARAM = "voice=conrad";
    var podAudio = new Audio();
    var podPlaying = false;
    var podIdx = 0;
    var curPodLines = [];

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function readLS(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }

    var st = document.createElement("style");
    st.textContent = [
        ".xr-strip{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0;}",
        ".xr-chip{border-radius:7px;padding:7px 11px;border:1.5px solid;display:flex;flex-direction:column;gap:2px;}",
        ".xr-subject{background:#e4effa;border-color:#1e4b7a;color:#123458;}",
        ".xr-verb{background:#fbe6ea;border-color:#8c2335;color:#6e1222;}",
        ".xr-akkusativ{background:#e3f4e6;border-color:#266039;color:#154224;}",
        ".xr-dativ{background:#fff1d6;border-color:#b86b00;color:#734200;}",
        ".xr-connector,.xr-prep{background:#f0e7fa;border-color:#693899;color:#46206b;}",
        ".xr-time_place,.xr-other{background:#f3e8cf;border-color:#9e7b38;color:#3c2a12;}",
        ".pod-line{background:#fdf9f0;border:1.5px solid #dcc07e;border-radius:7px;padding:10px 13px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:flex-start;gap:10px;transition:0.15s;}",
        ".pod-line.active{border-color:#3c0811;background:#fff5da;box-shadow:0 0 0 2px rgba(201,154,62,0.5);}",
        ".pod-hl{background:#ffe599;color:#3c0811;padding:0 3px;border-radius:3px;font-weight:800;}",
        "body.de-night-mode .pod-line{background:#26171c !important;border-color:#8d6d31 !important;color:#f2e6ce !important;}",
        "body.de-night-mode .pod-line.active{background:#3a2329 !important;border-color:#e6b95c !important;}"
    ].join("\n");
    document.head.appendChild(st);

    function speakLine(txt, speaker, rate, onEnd) {
        var q = "rate=" + encodeURIComponent(String(rate || 0.9)) + "&text=" + encodeURIComponent(txt);
        if (speaker === "B") q += "&" + VOICE2_PARAM;
        fetch("speak.php?" + q).then(function(r) { return r.json(); }).then(function(d) {
            if (!d || !d.ok || !d.audio_url) { if (onEnd) onEnd(); return; }
            podAudio.onended = function() { if (onEnd) onEnd(); };
            podAudio.onerror = function() { if (onEnd) onEnd(); };
            podAudio.src = d.audio_url;
            podAudio.play().catch(function() { if (onEnd) onEnd(); });
        }).catch(function() { if (onEnd) onEnd(); });
    }

    // إضافة التبويبين الجديدين في بطاقة الهيرو داخل dictionary.html
    var tabsWrap = document.querySelector(".lx-mode-tabs");
    var cmpSamples = document.getElementById("lxSamplesCompare");
    if (!tabsWrap || !cmpSamples) return;

    var tabXray = document.createElement("button");
    tabXray.type = "button"; tabXray.className = "lx-mode-tab"; tabXray.id = "lxTabXray";
    tabXray.innerHTML = "&#129659; Sentence X-Ray";
    var tabPod = document.createElement("button");
    tabPod.type = "button"; tabPod.className = "lx-mode-tab"; tabPod.id = "lxTabPodcast";
    tabPod.innerHTML = "&#127897; Vault &rarr; Podcast (A1/A2)";
    tabsWrap.appendChild(tabXray);
    tabsWrap.appendChild(tabPod);

    // نموذج Sentence X-Ray
    var xrayWrap = document.createElement("div");
    xrayWrap.id = "lxXrayBox"; xrayWrap.style.display = "none";
    xrayWrap.innerHTML =
        '<form id="lxXrayForm" class="lx-search-bar">' +
            '<input id="lxXrayInp" class="lx-inp" type="text" placeholder="Paste any German sentence to X-Ray its grammar (e.g., Ich gebe meinem Freund das Buch, weil er Geburtstag hat)">' +
            '<button type="submit" class="lx-btn" id="lxXrayBtn">&#129659; X-Ray</button>' +
        '</form>' +
        '<div class="lx-samples"><strong>Try:</strong>' +
            '<button type="button" class="lx-chip" data-xr="Ich gebe meinem Freund morgen das neue Buch.">Dativ + Akkusativ</button>' +
            '<button type="button" class="lx-chip" data-xr="Ich lerne jeden Tag Deutsch, weil ich bald nach Berlin reisen möchte.">weil (Verb End)</button>' +
            '<button type="button" class="lx-chip" data-xr="Gestern bin ich um sieben Uhr aufgestanden.">Perfekt + Trennbar</button>' +
        '</div>';
    cmpSamples.parentNode.insertBefore(xrayWrap, cmpSamples.nextSibling);

    // نموذج Vault -> Podcast
    var podWrap = document.createElement("div");
    podWrap.id = "lxPodBox"; podWrap.style.display = "none";
    podWrap.innerHTML =
        '<form id="lxPodForm" class="lx-search-bar" style="flex-wrap:wrap !important;">' +
            '<input id="lxPodWords" class="lx-inp" type="text" placeholder="Target German words (comma-separated) — or click Auto-Fill from Vault / Mistakes below">' +
            '<select id="lxPodLvl" class="lx-inp" style="flex:0 0 95px !important;"><option value="A1">A1 Only</option><option value="A2">A2 Only</option></select>' +
            '<select id="lxPodFmt" class="lx-inp" style="flex:0 0 155px !important;"><option value="podcast">2-Voice Podcast</option><option value="story">Short Story</option></select>' +
            '<button type="submit" class="lx-btn" id="lxPodGenBtn">&#127897; Generate</button>' +
        '</form>' +
        '<div class="lx-samples">' +
            '<button type="button" class="lx-chip" id="lxFillVaultBtn">&#128218; Pull 6 Words from Vault</button>' +
            '<button type="button" class="lx-chip" id="lxFillMistBtn">&#9888; Pull from Mistakes</button>' +
            '<button type="button" class="lx-chip" id="lxSavedPodsBtn">&#127911; Saved Episodes</button>' +
            '<input id="lxPodTopic" class="lx-inp" style="flex:1;min-width:180px;padding:4px 9px;font-size:12.5px;" placeholder="Optional setting (e.g., Im Café, Beim Arzt, Wochenende in München)">' +
        '</div>';
    xrayWrap.parentNode.insertBefore(podWrap, xrayWrap.nextSibling);

    function hideExtraForms() {
        xrayWrap.style.display = "none";
        podWrap.style.display = "none";
        tabXray.classList.remove("active");
        tabPod.classList.remove("active");
    }
    function hideCoreForms() {
        document.getElementById("lxTabLookup").classList.remove("active");
        document.getElementById("lxTabCompare").classList.remove("active");
        document.getElementById("lxSearchForm").style.setProperty("display", "none", "important");
        document.getElementById("lxSamplesLookup").style.display = "none";
        document.getElementById("lxCompareForm").style.setProperty("display", "none", "important");
        document.getElementById("lxSamplesCompare").style.display = "none";
    }

    document.getElementById("lxTabLookup").addEventListener("click", hideExtraForms);
    document.getElementById("lxTabCompare").addEventListener("click", hideExtraForms);
    document.addEventListener("click", function(e) {
        if (e.target.closest("[data-lxq]") || e.target.closest("[data-lx-cmp]")) hideExtraForms();
        var xr = e.target.closest("[data-xr]");
        if (xr) {
            document.getElementById("lxXrayInp").value = xr.getAttribute("data-xr");
            runXray(xr.getAttribute("data-xr"));
        }
    });

    tabXray.onclick = function() { hideCoreForms(); hideExtraForms(); tabXray.classList.add("active"); xrayWrap.style.display = "block"; document.getElementById("lxXrayInp").focus(); };
    tabPod.onclick = function() { hideCoreForms(); hideExtraForms(); tabPod.classList.add("active"); podWrap.style.display = "block"; };

    // === Sentence X-Ray Execution ===
    function runXray(sentence) {
        var s = String(sentence || "").trim();
        if (!s) return;
        var area = document.getElementById("lxResultArea");
        var btn = document.getElementById("lxXrayBtn");
        btn.disabled = true;
        area.innerHTML = '<div class="lx-card" style="text-align:center;padding:30px;"><strong>&#129659; X-Raying sentence structure...</strong></div>';
        fetch("gen4_ai_api.php?action=xray", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sentence: s })
        }).then(function(r) { return r.json(); }).then(function(d) {
            btn.disabled = false;
            if (!d || !d.ok || !d.xray) {
                area.innerHTML = '<div class="lx-card" style="border-color:#8c2335;"><strong>&#9888; ' + esc((d && d.error) || "X-Ray failed") + '</strong></div>';
                return;
            }
            var x = d.xray;
            var chips = (x.chunks || []).map(function(c) {
                var role = String(c.role || "other").toLowerCase();
                return '<div class="xr-chip xr-' + esc(role) + '"><strong style="font-family:Georgia,serif;font-size:17px;">' + esc(c.text) + '</strong><span style="font-size:11px;font-weight:800;text-transform:uppercase;">' + esc(c.label) + '</span></div>';
            }).join("");
            var rows = (x.chunks || []).map(function(c) {
                return '<tr><td><strong>' + esc(c.text) + '</strong></td><td><span class="xr-chip xr-' + esc(c.role || "other") + '" style="display:inline-block;padding:2px 8px;font-size:11px;font-weight:800;">' + esc(c.label) + '</span></td><td>' + esc(c.explain) + '</td></tr>';
            }).join("");
            var trig = Array.isArray(x.case_triggers) && x.case_triggers.length
                ? '<div style="margin-top:10px;font-size:13px;"><strong>Case Triggers:</strong> ' + x.case_triggers.map(esc).join(" · ") + '</div>' : '';

            area.innerHTML =
                '<div class="lx-card">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
                        '<span class="lx-meta-pill">' + esc(x.clause_type || "German Sentence") + '</span>' +
                        '<div style="display:flex;gap:6px;">' +
                            '<button type="button" class="lx-btn mini" data-lx-spk="' + esc(x.sentence) + '" data-lx-rate="1.0">&#9654; 1.0x</button>' +
                            '<button type="button" class="lx-btn light mini" data-lx-spk="' + esc(x.sentence) + '" data-lx-rate="0.7">&#9654; 0.7x</button>' +
                        '</div>' +
                    '</div>' +
                    '<div class="xr-strip">' + chips + '</div>' +
                    '<div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11px;font-weight:700;margin-bottom:10px;">' +
                        '<span class="xr-chip xr-subject" style="padding:2px 7px;">Blue = Subject (Nom)</span>' +
                        '<span class="xr-chip xr-verb" style="padding:2px 7px;">Red = Verb</span>' +
                        '<span class="xr-chip xr-akkusativ" style="padding:2px 7px;">Green = Akkusativ</span>' +
                        '<span class="xr-chip xr-dativ" style="padding:2px 7px;">Orange = Dativ</span>' +
                        '<span class="xr-chip xr-connector" style="padding:2px 7px;">Purple = Connector / Prep</span>' +
                    '</div>' +
                    '<div class="lx-tr-grid">' +
                        '<div class="lx-tr-box lx-en-only"><div style="font-size:11px;font-weight:800;color:#7a6238;">ENGLISH</div><div style="font-size:15px;font-weight:700;margin-top:3px;">' + esc(x.translation_en) + '</div></div>' +
                        '<div class="lx-tr-box lx-ar lx-ar-only"><div style="font-size:11px;font-weight:800;color:#7a6238;">العربية</div><div style="font-size:16px;font-weight:700;margin-top:3px;">' + esc(x.translation_ar) + '</div></div>' +
                    '</div>' +
                    '<div style="margin-top:10px;padding:10px 12px;background:#fdf9f0;border:1.5px solid #c99a3e;border-radius:6px;font-size:13.5px;"><strong>Verb Position Rule:</strong> ' + esc(x.verb_rule) + trig + '</div>' +
                    (x.simpler_a1 ? ('<div style="margin-top:8px;font-size:13px;color:#266039;"><strong>Simpler A1 version:</strong> ' + esc(x.simpler_a1) + '</div>') : '') +
                '</div>' +
                '<div class="lx-card"><h2 class="lx-sec-h"><span>Word-by-Word Grammar Breakdown</span></h2><table class="lx-table"><tr><th>Chunk</th><th>Role</th><th>Why?</th></tr>' + rows + '</table></div>';
        }).catch(function() { btn.disabled = false; area.innerHTML = '<div class="lx-card">Network error.</div>'; });
    }

    document.getElementById("lxXrayForm").addEventListener("submit", function(ev) {
        ev.preventDefault();
        runXray(document.getElementById("lxXrayInp").value);
    });

    // === Vault -> Podcast Execution ===
    document.getElementById("lxFillVaultBtn").onclick = function() {
        fetch("dict_api.php?action=list").then(function(r) { return r.json(); }).then(function(d) {
            var items = (d && d.items) || [];
            if (!items.length) { alert("Look up a few words in the Lexicon first!"); return; }
            var picked = items.slice(0, 6).map(function(i) { return i.lemma; });
            document.getElementById("lxPodWords").value = picked.join(", ");
        });
    };
    document.getElementById("lxFillMistBtn").onclick = function() {
        var mk = readLS("de_mistakes_v1", []);
        if (!Array.isArray(mk) || !mk.length) { alert("No saved mistakes found yet!"); return; }
        var picked = mk.slice(0, 6).map(function(m) { return m.correct || m.prompt || ""; }).filter(Boolean);
        document.getElementById("lxPodWords").value = picked.join(", ");
    };

    function highlightTargets(text, targets) {
        var html = esc(text);
        (targets || []).forEach(function(w) {
            var clean = String(w || "").replace(/^(der|die|das)\s+/i, "").trim();
            if (clean.length < 3) return;
            var re = new RegExp("(" + clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "[A-Za-zÄÖÜäöüß]*)", "gi");
            html = html.replace(re, '<span class="pod-hl">$1</span>');
        });
        return html;
    }

    function stopPod() { podPlaying = false; try { podAudio.pause(); } catch (e) {} document.querySelectorAll(".pod-line.active").forEach(function(el) { el.classList.remove("active"); }); }

    function playNextPodLine(rate) {
        if (!podPlaying || podIdx >= curPodLines.length) { stopPod(); return; }
        document.querySelectorAll(".pod-line").forEach(function(el, i) { el.classList.toggle("active", i === podIdx); });
        var cur = curPodLines[podIdx];
        speakLine(cur.de, cur.speaker, rate, function() {
            if (!podPlaying) return;
            podIdx++;
            setTimeout(function() { playNextPodLine(rate); }, 320);
        });
    }

    function renderEpisode(ep) {
        stopPod();
        curPodLines = ep.lines || [];
        var area = document.getElementById("lxResultArea");
        var linesHtml = curPodLines.map(function(ln, i) {
            var spBadge = ln.speaker === "B"
                ? '<span class="lx-badge lx-art-der">' + esc(ln.name || "Conrad") + '</span>'
                : '<span class="lx-badge lx-art-die">' + esc(ln.name || "Katja") + '</span>';
            return '<div class="pod-line" data-pidx="' + i + '">' +
                '<div style="flex:1;">' +
                    '<div style="margin-bottom:4px;">' + spBadge + '</div>' +
                    '<div style="font-family:Georgia,serif;font-size:16.5px;font-weight:700;line-height:1.5;">' + highlightTargets(ln.de, ep.target_words) + '</div>' +
                    '<div class="lx-en-only" style="font-size:12.5px;color:#6b4e24;margin-top:3px;">' + esc(ln.en) + '</div>' +
                '</div>' +
                '<button type="button" class="lx-btn light mini" data-pod-one="' + i + '">&#9654;</button>' +
            '</div>';
        }).join("");

        var qHtml = (ep.questions || []).map(function(q, qi) {
            return '<div class="lx-sense" style="margin-bottom:10px;">' +
                '<div style="font-weight:700;margin-bottom:7px;">Q' + (qi + 1) + '. ' + esc(q.q) + '</div>' +
                '<div style="display:flex;flex-direction:column;gap:6px;" data-pod-q="' + qi + '">' +
                    (q.opts || []).map(function(op) {
                        return '<button type="button" class="lx-quiz-opt" data-ok="' + (op === q.ans ? "1" : "0") + '" data-exp="' + esc(q.exp || "") + '">' + esc(op) + '</button>';
                    }).join("") +
                '</div><div class="pod-q-fb" style="font-size:12.5px;margin-top:5px;"></div>' +
            '</div>';
        }).join("");

        area.innerHTML =
            '<div class="lx-card">' +
                '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">' +
                    '<div>' +
                        '<span class="lx-badge lx-cefr-' + esc(ep.level || "A1") + '">CEFR ' + esc(ep.level || "A1") + '</span> ' +
                        '<span class="lx-meta-pill">' + (ep.format === "story" ? "Short Story" : "2-Voice Podcast (Katja & Conrad)") + '</span>' +
                        '<h2 style="font-family:Georgia,serif;font-size:23px;color:#3c0811;margin:7px 0 2px;">' + esc(ep.title_de) + '</h2>' +
                        '<div style="font-size:13px;color:#6b4e24;">' + esc(ep.title_en) + '</div>' +
                    '</div>' +
                    '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                        '<button type="button" class="lx-btn mini" id="podPlayAllBtn">&#9654; Play Full Episode (0.9x)</button>' +
                        '<button type="button" class="lx-btn light mini" id="podPlaySlowBtn">&#9654; Slow (0.7x)</button>' +
                        '<button type="button" class="lx-btn light mini" id="podStopBtn">&#9632; Stop</button>' +
                    '</div>' +
                '</div>' +
                '<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:5px;align-items:center;"><strong style="font-size:12px;color:#7a6238;">Target Words:</strong>' +
                    (ep.target_words || []).map(function(w) { return '<span class="pod-hl" style="font-size:12px;padding:2px 7px;">' + esc(w) + '</span>'; }).join("") +
                '</div>' +
            '</div>' +
            '<div class="lx-card"><h2 class="lx-sec-h"><span>Audio Transcript</span></h2>' + linesHtml + '</div>' +
            '<div class="lx-card"><h2 class="lx-sec-h"><span>Comprehension Check (3 Questions)</span></h2>' + qHtml + '</div>';

        document.getElementById("podPlayAllBtn").onclick = function() { stopPod(); podPlaying = true; podIdx = 0; playNextPodLine(0.9); };
        document.getElementById("podPlaySlowBtn").onclick = function() { stopPod(); podPlaying = true; podIdx = 0; playNextPodLine(0.7); };
        document.getElementById("podStopBtn").onclick = stopPod;
        area.querySelectorAll("[data-pod-one]").forEach(function(b) {
            b.onclick = function() {
                stopPod();
                var ln = curPodLines[parseInt(b.getAttribute("data-pod-one"), 10)];
                if (ln) speakLine(ln.de, ln.speaker, 0.9);
            };
        });
        area.querySelectorAll("[data-pod-q] .lx-quiz-opt").forEach(function(b) {
            b.onclick = function() {
                var wrap = b.parentNode;
                wrap.querySelectorAll("button").forEach(function(x) { x.disabled = true; if (x.getAttribute("data-ok") === "1") x.classList.add("ok"); else if (x === b) x.classList.add("bad"); });
                var fb = wrap.nextElementSibling;
                if (fb) fb.innerHTML = (b.getAttribute("data-ok") === "1" ? '<strong style="color:#266039;">&#10003; Richtig!</strong> ' : '<strong style="color:#8c2335;">&#10007; Not quite.</strong> ') + esc(b.getAttribute("data-exp"));
            };
        });
    }

    document.getElementById("lxPodForm").addEventListener("submit", function(ev) {
        ev.preventDefault();
        var raw = (document.getElementById("lxPodWords").value || "").split(/[,،\n]+/).map(function(s) { return s.trim(); }).filter(Boolean);
        if (!raw.length) { alert("Enter words or click Pull 6 Words from Vault first!"); return; }
        var area = document.getElementById("lxResultArea");
        var btn = document.getElementById("lxPodGenBtn");
        btn.disabled = true;
        area.innerHTML = '<div class="lx-card" style="text-align:center;padding:30px;"><strong>&#127897; Writing your custom ' + esc(document.getElementById("lxPodLvl").value) + ' episode...</strong></div>';
        fetch("gen4_ai_api.php?action=podcast", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                words: raw,
                level: document.getElementById("lxPodLvl").value,
                format: document.getElementById("lxPodFmt").value,
                topic: document.getElementById("lxPodTopic").value || "Everyday life in Germany"
            })
        }).then(function(r) { return r.json(); }).then(function(d) {
            btn.disabled = false;
            if (!d || !d.ok || !d.episode) {
                area.innerHTML = '<div class="lx-card" style="border-color:#8c2335;"><strong>&#9888; ' + esc((d && d.error) || "Generation failed") + '</strong></div>';
                return;
            }
            renderEpisode(d.episode);
        }).catch(function() { btn.disabled = false; area.innerHTML = '<div class="lx-card">Network error.</div>'; });
    });

    document.getElementById("lxSavedPodsBtn").onclick = function() {
        var area = document.getElementById("lxResultArea");
        fetch("gen4_ai_api.php?action=list_podcasts").then(function(r) { return r.json(); }).then(function(d) {
            var list = (d && d.items) || [];
            if (!list.length) {
                area.innerHTML = '<div class="lx-card" style="text-align:center;padding:28px;">No saved podcast episodes yet. Click <strong>Pull 6 Words from Vault</strong> and <strong>Generate</strong>!</div>';
                return;
            }
            area.innerHTML = '<div class="lx-card"><h2 class="lx-sec-h"><span>&#127911; Saved Episodes (' + list.length + ')</span></h2>' +
                list.map(function(ep, i) {
                    return '<div class="lx-ex-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                        '<div><span class="lx-badge lx-cefr-' + esc(ep.level || "A1") + '">' + esc(ep.level || "A1") + '</span> <strong style="font-family:Georgia,serif;font-size:16px;">' + esc(ep.title_de) + '</strong><div style="font-size:12px;color:#6b4e24;margin-top:2px;">' + esc(ep.title_en) + ' &middot; ' + esc((ep.target_words || []).join(", ")) + '</div></div>' +
                        '<div style="display:flex;gap:5px;"><button type="button" class="lx-btn mini" data-open-ep="' + i + '">Open</button><button type="button" class="lx-btn light mini" data-del-ep="' + esc(ep.id) + '">&times;</button></div>' +
                    '</div>';
                }).join("") + '</div>';
            area.querySelectorAll("[data-open-ep]").forEach(function(b) {
                b.onclick = function() { renderEpisode(list[parseInt(b.getAttribute("data-open-ep"), 10)]); };
            });
            area.querySelectorAll("[data-del-ep]").forEach(function(b) {
                b.onclick = function() {
                    fetch("gen4_ai_api.php?action=delete_podcast", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: b.getAttribute("data-del-ep") }) })
                        .then(function() { document.getElementById("lxSavedPodsBtn").click(); });
                };
            });
        });
    };
})();
