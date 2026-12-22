(function() {
    var PASS_MIN = 100;
    var crAudio = new Audio();
    var crSeq = 0;
    var shadowToken = 0;
    var lesson = null;
    var stages = [];
    var curStage = 0;
    var stageUnlocked = 0;
    var timerSec = 1500;
    var timerTotal = 1500;
    var timerHandle = null;
    var classFinished = false;
    var remediationMode = false;
    var remQueue = [];
    var remIdx = 0;
    var items = {};

    function localToday() {
        var d = new Date();
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    }
    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function shuffleArr(arr) {
        var a = Array.isArray(arr) ? arr.slice() : [];
        for (var i = a.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
    }
    function normDe(s) {
        return String(s || "").trim().toLowerCase()
            .replace(/ß/g, "ss").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
            .replace(/[.,!?;:„“"()]/g, "").replace(/\s+/g, " ").trim();
    }
    function normRaw(s) { return String(s || "").trim().toLowerCase().replace(/\s+/g, " "); }

    function stopShadowing() {
        shadowToken++;
        try { crAudio.pause(); } catch (e) {}
    }

    function speak(txt, rate) {
        var clean = String(txt || "").trim();
        if (!clean) return;
        crSeq++; var seq = crSeq;
        fetch("speak.php?rate=" + encodeURIComponent(String(rate || 0.88)) + "&text=" + encodeURIComponent(clean))
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (seq !== crSeq || !d || !d.ok || !d.audio_url) return;
                crAudio.onended = null;
                crAudio.onerror = null;
                crAudio.src = d.audio_url;
                crAudio.play().catch(function() {});
            }).catch(function() {});
    }

    function speakAndWait(txt, rate, myToken) {
        return new Promise(function(resolve) {
            var clean = String(txt || "").trim();
            if (!clean || myToken !== shadowToken) { resolve(false); return; }
            crSeq++; var seq = crSeq;
            var done = false;
            function finish(ok) { if (!done) { done = true; resolve(ok); } }
            var safety = setTimeout(function() { finish(true); }, 11000);

            fetch("speak.php?rate=" + encodeURIComponent(String(rate || 0.88)) + "&text=" + encodeURIComponent(clean))
                .then(function(r) { return r.json(); })
                .then(function(d) {
                    if (myToken !== shadowToken || seq !== crSeq || !d || !d.ok || !d.audio_url) {
                        clearTimeout(safety); finish(false); return;
                    }
                    crAudio.onended = function() { clearTimeout(safety); finish(true); };
                    crAudio.onerror = function() { clearTimeout(safety); finish(false); };
                    crAudio.src = d.audio_url;
                    crAudio.play().catch(function() { clearTimeout(safety); finish(false); });
                }).catch(function() { clearTimeout(safety); finish(false); });
        });
    }

    function countdownEcho(seconds, myToken, onTick) {
        return new Promise(function(resolve) {
            var rem = seconds;
            function step() {
                if (myToken !== shadowToken) { resolve(false); return; }
                onTick(rem);
                if (rem <= 0) { resolve(true); return; }
                rem--;
                setTimeout(step, 1000);
            }
            step();
        });
    }

    document.addEventListener("click", function(e) {
        var sp = e.target.closest("[data-cr-spk]");
        if (sp) {
            stopShadowing();
            speak(sp.getAttribute("data-cr-spk"), parseFloat(sp.getAttribute("data-cr-rate") || "0.88"));
        }
    });

    function startTimer(mins) {
        clearInterval(timerHandle);
        timerTotal = (mins || 25) * 60;
        timerSec = timerTotal;
        function draw() {
            var mm = String(Math.floor(timerSec / 60)).padStart(2, "0");
            var ss = String(timerSec % 60).padStart(2, "0");
            var el = document.getElementById("crTimer");
            if (el) el.innerHTML = "&#9201; " + mm + ":" + ss;
        }
        draw();
        timerHandle = setInterval(function() {
            if (classFinished) { clearInterval(timerHandle); return; }
            if (timerSec > 0) { timerSec--; draw(); }
        }, 1000);
    }

    function buildStages(L) {
        stages = [];
        if (Array.isArray(L.spiral_review) && L.spiral_review.length > 0) {
            stages.push({ key: "spiral", label: "0. Spiral Review" });
        }
        stages.push(
            { key: "understand", label: "1. Understand" },
            { key: "memorize",   label: "2. Memorize" },
            { key: "listen",     label: "3. Listen" },
            { key: "read",       label: "4. Read" },
            { key: "write",      label: "5. Write" },
            { key: "speak",      label: "6. Shadow & Speak" },
            { key: "final",      label: "7. Pass (100%)" }
        );
        var stp = document.getElementById("crStepper");
        if (stp) stp.style.setProperty("--cr-cols", String(stages.length));
    }

    function makeItem(obj) {
        obj.answered = false;
        obj.passed = false;
        obj.firstAnswered = false;
        obj.firstPassed = false;
        obj.userAns = "";
        obj.shadowDone = false;
        if (Array.isArray(obj.opts) && obj.opts.length > 1) {
            obj.opts = shuffleArr(obj.opts);
        }
        return obj;
    }

    function recordAttempt(it, ok, userVal, isRemediation) {
        it.answered = true;
        it.userAns = userVal;
        if (!isRemediation && !it.firstAnswered) {
            it.firstAnswered = true;
            it.firstPassed = !!ok;
        }
        it.passed = !!ok;
    }

    function registerItems(L) {
        items = {};
        (L.spiral_review || []).forEach(function(q) {
            items[q.id] = makeItem({
                id: q.id, orig_id: q.orig_id || q.id, source_day: q.source_day || 1,
                source_title: q.source_title || ("Day " + (q.source_day || 1)),
                is_weak_target: !!q.is_weak_target,
                skillKey: "spiral", skill: "Spiral Review (Day " + (q.source_day || 1) + ")",
                kind: q.kind || "mcq", prompt_en: q.prompt_en, audio: q.audio || "",
                opts: q.opts || [], ans: q.ans || "", accept: q.accept || [], show: q.show || "", exp: q.exp || ""
            });
        });
        (L.listen || []).forEach(function(q) {
            items[q.id] = makeItem({ id: q.id, orig_id: q.id, source_day: L.day, skillKey: "listen", skill: "Listening (Hören)", kind: "mcq", prompt_en: q.q_en, audio: q.audio, opts: q.opts, ans: q.ans, exp: q.exp });
        });
        ((L.reading && L.reading.questions) || []).forEach(function(q) {
            items[q.id] = makeItem({ id: q.id, orig_id: q.id, source_day: L.day, skillKey: "read", skill: "Reading (Lesen)", kind: "mcq", prompt_en: q.q_en, audio: "", opts: q.opts, ans: q.ans, exp: q.exp });
        });
        (L.writing || []).forEach(function(q) {
            items[q.id] = makeItem({ id: q.id, orig_id: q.id, source_day: L.day, skillKey: "write", skill: "Writing (Schreiben)", kind: "write", type: q.type, prompt_en: q.prompt_en, audio: q.audio || "", accept: q.accept || [], show: q.show, exp: q.exp });
        });
        (L.speaking || []).forEach(function(q) {
            items[q.id] = makeItem({ id: q.id, orig_id: q.id, source_day: L.day, skillKey: "speak", skill: "Speaking & Shadowing (Sprechen)", kind: "speak", prompt_en: q.en, de_target: q.de, audio: q.de, exp: "Shadow & pronounce clearly: " + q.de });
        });
        (L.final_quiz || []).forEach(function(q) {
            items[q.id] = makeItem({ id: q.id, orig_id: q.id, source_day: L.day, skillKey: "final", skill: "Final Check", kind: "mcq", prompt_en: q.q_en, audio: q.audio || "", opts: q.opts, ans: q.ans, exp: q.exp });
        });
    }

    function calcStats() {
        var all = Object.keys(items).map(function(k) { return items[k]; });
        var total = all.length;
        var passed = all.filter(function(x) { return x.passed; }).length;
        var firstPassed = all.filter(function(x) { return x.firstPassed; }).length;
        var pct = total ? Math.round((passed / total) * 100) : 0;
        var firstPct = total ? Math.round((firstPassed / total) * 100) : 0;

        var skills = {
            listen: { ok: 0, total: 0 },
            read:   { ok: 0, total: 0 },
            write:  { ok: 0, total: 0 },
            speak:  { ok: 0, total: 0 },
            spiral: { ok: 0, total: 0 },
            final:  { ok: 0, total: 0 }
        };
        var missedFirst = [];
        all.forEach(function(it) {
            if (skills[it.skillKey]) {
                skills[it.skillKey].total++;
                if (it.firstPassed) skills[it.skillKey].ok++;
            }
            if (it.firstAnswered && !it.firstPassed) {
                missedFirst.push({ day: it.source_day || lesson.day, orig_id: it.orig_id || it.id, skill: it.skillKey });
            }
        });

        var el = document.getElementById("crScoreLive");
        if (el) el.textContent = "Mastery: " + passed + " / " + total + " (" + pct + "% · Need 100%)";
        return { all: all, total: total, passed: passed, pct: pct, firstPct: firstPct, skills: skills, missedFirst: missedFirst };
    }

    function stageIds(key) {
        if (key === "spiral") return (lesson.spiral_review || []).map(function(x) { return x.id; });
        if (key === "listen") return (lesson.listen || []).map(function(x) { return x.id; });
        if (key === "read")   return ((lesson.reading && lesson.reading.questions) || []).map(function(x) { return x.id; });
        if (key === "write")  return (lesson.writing || []).map(function(x) { return x.id; });
        if (key === "speak")  return (lesson.speaking || []).map(function(x) { return x.id; });
        if (key === "final")  return (lesson.final_quiz || []).map(function(x) { return x.id; });
        return [];
    }

    function allAnswered(ids) { return ids.every(function(id) { return items[id] && items[id].answered; }); }

    function renderStepper() {
        var box = document.getElementById("crStepper");
        box.innerHTML = stages.map(function(stObj, idx) {
            var cls = "cr-step" + (idx === curStage ? " active" : (idx < stageUnlocked ? " done" : ""));
            return '<div class="' + cls + '" data-st="' + idx + '">' + (idx < stageUnlocked && idx !== curStage ? "&#10003; " : "") + esc(stObj.label) + '</div>';
        }).join("");
        box.querySelectorAll(".cr-step").forEach(function(el) {
            el.onclick = function() {
                var idx = parseInt(el.getAttribute("data-st"), 10);
                if (idx <= stageUnlocked) { stopShadowing(); remediationMode = false; curStage = idx; renderStage(); }
            };
        });
    }

    function goStage(idx) {
        if (idx < 0 || idx >= stages.length) return;
        stopShadowing();
        if (idx > stageUnlocked) stageUnlocked = idx;
        curStage = idx;
        remediationMode = false;
        renderStepper();
        renderStage();
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function renderStage() {
        renderStepper();
        calcStats();
        var host = document.getElementById("crStageHost");
        var key = stages[curStage].key;

        // === STAGE: SPIRAL REVIEW ===
        if (key === "spiral") {
            var spIds = stageIds("spiral");
            var spList = lesson.spiral_review || [];
            var srcDays = Array.from(new Set(spList.map(function(x) { return "Day " + x.source_day; }))).join(", ");
            var qHtml = spList.map(function(q, idx) {
                var it = items[q.id];
                var badge = '<span class="cr-pill">From Day ' + q.source_day + ' &middot; ' + esc(q.source_title) + '</span>' + (q.is_weak_target ? ' <span class="cr-pill red">Past Weak Spot</span>' : '');
                var ctrl = "";
                if (q.kind === "write") {
                    ctrl = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
                        '<input type="text" class="cr-inp" style="flex:1;min-width:200px;" id="crWInp_' + esc(q.id) + '" value="' + esc(it.userAns || "") + '" placeholder="Type your German answer..."' + (it.answered ? ' disabled' : '') + '>' +
                        '<button type="button" class="cr-btn" data-wchk="' + esc(q.id) + '"' + (it.answered ? ' disabled' : '') + '>Check</button></div>';
                } else {
                    ctrl = (it.opts || []).map(function(op) {
                        var cls = "cr-opt";
                        if (it.answered) {
                            if (op === q.ans) cls += " ok";
                            else if (op === it.userAns && !it.passed) cls += " bad";
                        }
                        return '<button type="button" class="' + cls + '" data-mcq="' + esc(q.id) + '" data-val="' + esc(op) + '"' + (it.answered ? ' disabled' : '') + '>' + esc(op) + '</button>';
                    }).join("");
                }
                var fb = it.answered
                    ? ('<div style="margin-top:8px;font-size:13.5px;color:' + (it.passed ? '#154a24' : '#7c1325') + ';"><strong>' + (it.passed ? '&#10003; Retained! ' : '&#10007; Correct: ' + esc(q.kind === "write" ? q.show : q.ans) + ' — ') + '</strong>' + esc(q.exp) + '</div>') : '';
                return '<div class="cr-qbox">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:7px;">' +
                        '<div>' + badge + '</div>' +
                        (q.audio ? ('<button type="button" class="cr-btn light mini" data-cr-spk="' + esc(q.audio) + '" data-cr-rate="0.88">&#9654; Audio</button>') : '') +
                    '</div>' +
                    '<strong style="display:block;font-size:15px;color:#3c0811;">Review ' + (idx + 1) + ': ' + esc(q.prompt_en) + '</strong>' +
                    ctrl + fb +
                '</div>';
            }).join("");

            host.innerHTML =
                '<div class="cr-card">' +
                    '<div style="margin-bottom:10px;"><h2 style="font-family:Georgia,serif;font-size:19px;color:#3c0811;margin:0;">&#128260; Stage 0: Cumulative Spiral Review (' + esc(srcDays) + ')</h2>' +
                    '<div style="font-size:13px;color:#6b4e24;margin-top:2px;">Prove you still remember earlier days! Every item counts toward your 100% mastery gate.</div></div>' +
                    qHtml +
                    '<div class="cr-nav-foot">' +
                        '<span style="font-size:13px;color:#6b4e24;">Answer all ' + spList.length + ' review items to begin Day ' + lesson.day + '.</span>' +
                        '<button type="button" class="cr-btn" id="crNextBtn"' + (allAnswered(spIds) ? '' : ' disabled') + '>Start Today&rsquo;s Lesson &rarr; 1. Understand</button>' +
                    '</div>' +
                '</div>';
            bindMcqButtons(host);
            bindWriteButtons(host);
            document.getElementById("crNextBtn").onclick = function() { goStage(curStage + 1); };
            return;
        }

        // === STAGE: UNDERSTAND ===
        if (key === "understand") {
            var vb = lesson.visual_board || {};
            var blocks = (vb.blocks || []).map(function(b) {
                return '<div class="cr-vblock" style="background:' + esc(b.color || "#3c0811") + ';">' +
                    '<div style="font-size:24px;margin-bottom:4px;">' + esc(b.icon || "📘") + '</div>' +
                    '<div style="font-family:Georgia,serif;font-size:19px;font-weight:700;">' + esc(b.de) + '</div>' +
                    '<div style="font-size:12px;opacity:0.88;margin:2px 0;">' + esc(b.sub) + '</div>' +
                    '<div style="font-size:13.5px;font-weight:700;margin-top:4px;border-top:1px solid rgba(255,255,255,0.28);padding-top:4px;">' + esc(b.en) + '</div>' +
                '</div>';
            }).join("");

            host.innerHTML =
                '<div class="cr-card">' +
                    '<div class="cr-doc-box">' +
                        '<div class="cr-doc-ava">&#128105;&#8205;&#127979;</div>' +
                        '<div style="flex:1;min-width:220px;">' +
                            '<div style="font-size:12px;font-weight:800;color:#7a6238;text-transform:uppercase;">Dr. Katja &mdash; Lesson Briefing</div>' +
                            '<div style="font-family:Georgia,serif;font-size:16.5px;font-weight:700;color:#3c0811;margin:3px 0;">&ldquo;' + esc(lesson.doctor_intro_de) + '&rdquo;</div>' +
                            '<div style="font-size:14px;color:#4a3319;line-height:1.55;">' + esc(lesson.doctor_intro_en) + '</div>' +
                        '</div>' +
                        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                            '<button type="button" class="cr-btn mini" data-cr-spk="' + esc(lesson.doctor_intro_de) + '" data-cr-rate="0.88">&#9654; Listen to Tutor</button>' +
                            '<button type="button" class="cr-btn light mini" data-cr-spk="' + esc(lesson.doctor_intro_de) + '" data-cr-rate="0.7">&#9654; 0.7x Slow</button>' +
                        '</div>' +
                    '</div>' +
                    '<h2 style="font-family:Georgia,serif;font-size:18px;color:#3c0811;margin:0 0 8px;">&#127912; ' + esc(vb.heading || "Visual Grammar Board") + '</h2>' +
                    '<div class="cr-vgrid">' + blocks + '</div>' +
                    '<div style="background:#fff8e6;border:1.5px dashed #c99a3e;border-radius:8px;padding:12px 14px;margin-top:10px;">' +
                        '<div style="font-size:14.5px;font-weight:700;color:#3c0811;line-height:1.55;">&#128161; ' + esc(vb.rule_en) + '</div>' +
                    '</div>' +
                    '<div class="cr-nav-foot">' +
                        (curStage > 0 ? '<button type="button" class="cr-btn light" id="crPrevBtn">&larr; Back to Spiral Review</button>' : '<span style="font-size:13px;color:#6b4e24;">Listen to the intro and review the board, then move to Memorize.</span>') +
                        '<button type="button" class="cr-btn" id="crNextBtn">Got It &rarr; 2. Memorize</button>' +
                    '</div>' +
                '</div>';
            if (curStage > 0) document.getElementById("crPrevBtn").onclick = function() { goStage(curStage - 1); };
            document.getElementById("crNextBtn").onclick = function() { goStage(curStage + 1); };
            return;
        }

        // === STAGE: MEMORIZE ===
        if (key === "memorize") {
            var cards = (lesson.vocab || []).map(function(v) {
                var art = v.art ? ('<span class="cr-art-' + esc(v.art) + '">' + esc(v.art) + '</span> ') : '';
                return '<div class="cr-voc-card">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                        '<div><span style="font-size:20px;margin-right:4px;">' + esc(v.icon || "📌") + '</span>' + art + '<strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">' + esc(v.de) + '</strong></div>' +
                        '<div style="display:flex;gap:4px;">' +
                            '<button type="button" class="cr-btn mini" data-cr-spk="' + esc(v.de) + '" data-cr-rate="0.9">&#9654;</button>' +
                            '<button type="button" class="cr-btn light mini" data-cr-spk="' + esc(v.de) + '" data-cr-rate="0.65">0.7x</button>' +
                        '</div>' +
                    '</div>' +
                    '<div style="font-size:14px;color:#266039;font-weight:700;margin-top:5px;">' + esc(v.en) + '</div>' +
                    '<div style="font-family:Georgia,serif;font-size:13px;color:#5c492c;margin-top:6px;padding-top:6px;border-top:1px dashed #d4aa52;display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                        '<span>&ldquo;' + esc(v.ex) + '&rdquo;</span>' +
                        '<button type="button" class="cr-btn light mini" data-cr-spk="' + esc(v.ex) + '" data-cr-rate="0.85">&#9654;</button>' +
                    '</div>' +
                '</div>';
            }).join("");

            host.innerHTML =
                '<div class="cr-card">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">' +
                        '<h2 style="font-family:Georgia,serif;font-size:19px;color:#3c0811;margin:0;">&#129504; Stage 2: Memorize Today&rsquo;s Core Vocabulary</h2>' +
                        '<button type="button" class="cr-btn light mini" id="crPlayAllVoc">&#128266; Play All Words</button>' +
                    '</div>' +
                    '<div class="cr-voc-grid">' + cards + '</div>' +
                    '<div class="cr-nav-foot">' +
                        '<button type="button" class="cr-btn light" id="crPrevBtn">&larr; Back</button>' +
                        '<button type="button" class="cr-btn" id="crNextBtn">Memorized &rarr; 3. Listen</button>' +
                    '</div>' +
                '</div>';

            document.getElementById("crPlayAllVoc").onclick = function() { speak((lesson.vocab || []).map(function(v) { return v.de; }).join(" ... "), 0.8); };
            document.getElementById("crPrevBtn").onclick = function() { goStage(curStage - 1); };
            document.getElementById("crNextBtn").onclick = function() { goStage(curStage + 1); };
            return;
        }

        // === STAGE: LISTEN ===
        if (key === "listen") {
            var lIds = stageIds("listen");
            var qHtml = (lesson.listen || []).map(function(q, idx) {
                var it = items[q.id];
                var optsHtml = (it.opts || []).map(function(op) {
                    var cls = "cr-opt";
                    if (it.answered) {
                        if (op === q.ans) cls += " ok";
                        else if (op === it.userAns && !it.passed) cls += " bad";
                    }
                    return '<button type="button" class="' + cls + '" data-mcq="' + esc(q.id) + '" data-val="' + esc(op) + '"' + (it.answered ? ' disabled' : '') + '>' + esc(op) + '</button>';
                }).join("");
                var fb = it.answered
                    ? ('<div style="margin-top:8px;font-size:13.5px;color:' + (it.passed ? '#154a24' : '#7c1325') + ';"><strong>' + (it.passed ? '&#10003; Richtig! ' : '&#10007; Answer: ' + esc(q.ans) + ' — ') + '</strong>' + esc(q.exp) + '<div style="font-family:Georgia,serif;font-size:13px;color:#5c492c;margin-top:3px;">Audio script: &ldquo;' + esc(q.audio) + '&rdquo;</div></div>') : '';
                return '<div class="cr-qbox">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
                        '<strong style="font-size:15px;color:#3c0811;">Clip ' + (idx + 1) + ': ' + esc(q.q_en) + '</strong>' +
                        '<div style="display:flex;gap:5px;">' +
                            '<button type="button" class="cr-btn mini" data-cr-spk="' + esc(q.audio) + '" data-cr-rate="0.9">&#9654; Play (1.0x)</button>' +
                            '<button type="button" class="cr-btn light mini" data-cr-spk="' + esc(q.audio) + '" data-cr-rate="0.68">&#9654; 0.7x Slow</button>' +
                        '</div>' +
                    '</div>' + optsHtml + fb +
                '</div>';
            }).join("");

            host.innerHTML =
                '<div class="cr-card">' +
                    '<h2 style="font-family:Georgia,serif;font-size:19px;color:#3c0811;margin:0 0 12px;">&#127911; Stage 3: Listening Comprehension (Hören)</h2>' +
                    qHtml +
                    '<div class="cr-nav-foot">' +
                        '<button type="button" class="cr-btn light" id="crPrevBtn">&larr; Back</button>' +
                        '<button type="button" class="cr-btn" id="crNextBtn"' + (allAnswered(lIds) ? '' : ' disabled') + '>Next &rarr; 4. Read</button>' +
                    '</div>' +
                '</div>';
            bindMcqButtons(host);
            document.getElementById("crPrevBtn").onclick = function() { goStage(curStage - 1); };
            document.getElementById("crNextBtn").onclick = function() { goStage(curStage + 1); };
            return;
        }

        // === STAGE: READ (with Shadow Full Dialogue Echo Mode) ===
        if (key === "read") {
            var rIds = stageIds("read");
            var rd = lesson.reading || {};
            var lines = rd.lines || [];
            var linesHtml = lines.map(function(ln, idx) {
                return '<div class="cr-read-line" id="crRdLine_' + idx + '" data-cr-spk="' + esc(ln.de) + '" data-cr-rate="0.88">' +
                    '<div style="flex:1;">' +
                        '<div style="font-family:Georgia,serif;font-size:17px;font-weight:700;color:#3c0811;">' + esc(ln.de) + '</div>' +
                        '<div class="cr-rd-tr" style="display:none;font-size:13px;color:#6b4e24;margin-top:3px;">' + esc(ln.en) + '</div>' +
                    '</div><span class="cr-btn light mini">&#9654;</span></div>';
            }).join("");

            var rqHtml = (rd.questions || []).map(function(q, idx) {
                var it = items[q.id];
                var optsHtml = (it.opts || []).map(function(op) {
                    var cls = "cr-opt";
                    if (it.answered) {
                        if (op === q.ans) cls += " ok";
                        else if (op === it.userAns && !it.passed) cls += " bad";
                    }
                    return '<button type="button" class="' + cls + '" data-mcq="' + esc(q.id) + '" data-val="' + esc(op) + '"' + (it.answered ? ' disabled' : '') + '>' + esc(op) + '</button>';
                }).join("");
                var fb = it.answered ? ('<div style="margin-top:7px;font-size:13.5px;color:' + (it.passed ? '#154a24' : '#7c1325') + ';"><strong>' + (it.passed ? '&#10003; Richtig! ' : '&#10007; Answer: ' + esc(q.ans) + ' — ') + '</strong>' + esc(q.exp) + '</div>') : '';
                return '<div class="cr-qbox"><strong style="display:block;font-size:15px;color:#3c0811;margin-bottom:6px;">Q' + (idx + 1) + ': ' + esc(q.q_en) + '</strong>' + optsHtml + fb + '</div>';
            }).join("");

            host.innerHTML =
                '<div class="cr-card">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">' +
                        '<h2 style="font-family:Georgia,serif;font-size:19px;color:#3c0811;margin:0;">&#128214; Stage 4: Interactive Reading &amp; Dialogue Shadowing</h2>' +
                        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                            '<button type="button" class="cr-btn mini" id="crShadowDlgBtn">&#127911; Shadow Full Dialogue (Echo)</button>' +
                            '<button type="button" class="cr-btn light mini" id="crPlayReadAll">&#9654; Read Full Text</button>' +
                            '<button type="button" class="cr-btn light mini" id="crTogTr">Show/Hide English</button>' +
                        '</div>' +
                    '</div>' +
                    '<div id="crDlgShadowBar" class="cr-shadow-bar"><span id="crDlgShadowTxt"></span><button type="button" class="cr-btn light mini" id="crDlgShadowStop">&#9632; Stop</button></div>' +
                    '<div style="font-family:Georgia,serif;font-size:16px;font-weight:700;color:#7a4b00;margin:8px 0;">' + esc(rd.title || "") + '</div>' +
                    linesHtml +
                    '<div style="margin-top:14px;">' + rqHtml + '</div>' +
                    '<div class="cr-nav-foot">' +
                        '<button type="button" class="cr-btn light" id="crPrevBtn">&larr; Back</button>' +
                        '<button type="button" class="cr-btn" id="crNextBtn"' + (allAnswered(rIds) ? '' : ' disabled') + '>Next &rarr; 5. Write</button>' +
                    '</div>' +
                '</div>';

            document.getElementById("crPlayReadAll").onclick = function() {
                stopShadowing();
                speak(lines.map(function(l) { return l.de; }).join(" "), 0.85);
            };
            document.getElementById("crTogTr").onclick = function() {
                host.querySelectorAll(".cr-rd-tr").forEach(function(el) { el.style.display = (el.style.display === "none") ? "block" : "none"; });
            };
            document.getElementById("crDlgShadowStop").onclick = function() {
                stopShadowing();
                var bar = document.getElementById("crDlgShadowBar");
                if (bar) { bar.className = "cr-shadow-bar"; }
                host.querySelectorAll(".cr-read-line").forEach(function(x) { x.classList.remove("shadow-now"); });
            };
            document.getElementById("crShadowDlgBtn").onclick = async function() {
                stopShadowing();
                var myTok = ++shadowToken;
                var bar = document.getElementById("crDlgShadowBar");
                var txt = document.getElementById("crDlgShadowTxt");
                for (var i = 0; i < lines.length; i++) {
                    if (myTok !== shadowToken) break;
                    host.querySelectorAll(".cr-read-line").forEach(function(x) { x.classList.remove("shadow-now"); });
                    var row = document.getElementById("crRdLine_" + i);
                    if (row) row.classList.add("shadow-now");
                    bar.className = "cr-shadow-bar active";
                    txt.textContent = "🎧 Line " + (i + 1) + "/" + lines.length + " — Listen closely to Dr. Katja...";
                    await speakAndWait(lines[i].de, 0.84, myTok);
                    if (myTok !== shadowToken) break;
                    bar.className = "cr-shadow-bar active echo";
                    await countdownEcho(3, myTok, function(sec) {
                        txt.textContent = "🗣️ Line " + (i + 1) + "/" + lines.length + " — SHADOW ALOUD NOW (" + sec + "s)...";
                    });
                }
                if (myTok === shadowToken) {
                    host.querySelectorAll(".cr-read-line").forEach(function(x) { x.classList.remove("shadow-now"); });
                    bar.className = "cr-shadow-bar active echo";
                    txt.textContent = "✓ Dialogue Shadowing Complete! Now answer the comprehension questions below.";
                }
            };
            bindMcqButtons(host);
            document.getElementById("crPrevBtn").onclick = function() { goStage(curStage - 1); };
            document.getElementById("crNextBtn").onclick = function() { goStage(curStage + 1); };
            return;
        }

        // === STAGE: WRITE ===
        if (key === "write") {
            var wIds = stageIds("write");
            var wHtml = (lesson.writing || []).map(function(q, idx) {
                var it = items[q.id];
                var fb = it.answered
                    ? ('<div style="margin-top:7px;font-size:13.5px;color:' + (it.passed ? '#154a24' : '#7c1325') + ';"><strong>' + (it.passed ? '&#10003; Great! ' : '&#10007; Correct answer: ' + esc(q.show) + ' — ') + '</strong>' + esc(q.exp) + '</div>') : '';
                return '<div class="cr-qbox">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">' +
                        '<strong style="font-size:15px;color:#3c0811;">Exercise ' + (idx + 1) + ': ' + esc(q.prompt_en) + '</strong>' +
                        (q.audio ? ('<button type="button" class="cr-btn light mini" data-cr-spk="' + esc(q.audio) + '" data-cr-rate="0.8">&#9654; Audio</button>') : '') +
                    '</div>' +
                    '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
                        '<input type="text" class="cr-inp" style="flex:1;min-width:200px;" id="crWInp_' + esc(q.id) + '" value="' + esc(it.userAns || "") + '" placeholder="Type your German answer..."' + (it.answered ? ' disabled' : '') + '>' +
                        '<button type="button" class="cr-btn" data-wchk="' + esc(q.id) + '"' + (it.answered ? ' disabled' : '') + '>Check</button>' +
                    '</div>' + fb +
                '</div>';
            }).join("");

            host.innerHTML =
                '<div class="cr-card">' +
                    '<h2 style="font-family:Georgia,serif;font-size:19px;color:#3c0811;margin:0 0 12px;">&#9997;&#65039; Stage 5: Writing &amp; Dictation (Schreiben)</h2>' +
                    wHtml +
                    '<div class="cr-nav-foot">' +
                        '<button type="button" class="cr-btn light" id="crPrevBtn">&larr; Back</button>' +
                        '<button type="button" class="cr-btn" id="crNextBtn"' + (allAnswered(wIds) ? '' : ' disabled') + '>Next &rarr; 6. Shadow &amp; Speak</button>' +
                    '</div>' +
                '</div>';
            bindWriteButtons(host);
            document.getElementById("crPrevBtn").onclick = function() { goStage(curStage - 1); };
            document.getElementById("crNextBtn").onclick = function() { goStage(curStage + 1); };
            return;
        }

        // === STAGE: SHADOWING & SPEAKING ===
        if (key === "speak") {
            var sIds = stageIds("speak");
            var sHtml = (lesson.speaking || []).map(function(q, idx) {
                var it = items[q.id];
                var wordsHtml = q.de.split(/\s+/).map(function(w, wi) {
                    var cls = "cr-spk-word";
                    if (it.answered) {
                        if (it.passed) cls += " ok";
                        else {
                            var spkNorm = normDe(it.userAns).split(/\s+/);
                            cls += (spkNorm.indexOf(normDe(w)) !== -1) ? " ok" : " bad";
                        }
                    }
                    return '<span class="' + cls + '" data-sw="' + esc(q.id) + '_' + wi + '">' + esc(w) + '</span>';
                }).join(" ");
                var fb = it.answered
                    ? ('<div style="margin-top:8px;font-size:13.5px;color:' + (it.passed ? '#154a24' : '#7c1325') + ';">' + (it.passed ? '&#10003; Native echo matched!' : '&#10007; Heard: "' + esc(it.userAns) + '" — shadow it once more or fix it in Remediation.') + '</div>') : '';
                return '<div class="cr-qbox">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">' +
                        '<strong style="font-size:15px;color:#3c0811;">Sentence ' + (idx + 1) + ': ' + esc(q.en) + (it.shadowDone ? ' <span class="cr-pill green">Shadowed &#10003;</span>' : '') + '</strong>' +
                        '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
                            '<button type="button" class="cr-btn mini" data-shadow-id="' + esc(q.id) + '">&#127911; Shadow Echo (0.75x &rarr; 1.0x)</button>' +
                            '<button type="button" class="cr-btn light mini" data-cr-spk="' + esc(q.de) + '" data-cr-rate="0.9">&#9654; 1.0x</button>' +
                            '<button type="button" class="cr-btn light mini" data-cr-spk="' + esc(q.de) + '" data-cr-rate="0.7">0.7x</button>' +
                        '</div>' +
                    '</div>' +
                    '<div id="crShBar_' + esc(q.id) + '" class="cr-shadow-bar"><span id="crShTxt_' + esc(q.id) + '"></span><button type="button" class="cr-btn light mini" data-sh-stop="1">&#9632; Stop</button></div>' +
                    '<div style="text-align:center;margin:10px 0;">' + wordsHtml + '</div>' +
                    '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">' +
                        '<button type="button" class="cr-btn" id="crMicBtn_' + esc(q.id) + '" data-mic-id="' + esc(q.id) + '">&#127908; Record &amp; Score (DE)</button>' +
                        '<button type="button" class="cr-btn light mini" data-self-spk="' + esc(q.id) + '" title="Use if practicing silently without a mic">I Shadowed It Aloud &#10003;</button>' +
                    '</div>' + fb +
                '</div>';
            }).join("");

            host.innerHTML =
                '<div class="cr-card">' +
                    '<h2 style="font-family:Georgia,serif;font-size:19px;color:#3c0811;margin:0 0 6px;">&#127908; Stage 6: Shadowing Echo Studio &amp; Speaking (Sprechen)</h2>' +
                    '<div style="font-size:13.5px;color:#6b4e24;margin-bottom:12px;">Click <strong>Shadow Echo (0.75x &rarr; 1.0x)</strong> to imitate Dr. Katja&rsquo;s rhythm &amp; intonation twice (slow then natural speed), then record your voice for live word-by-word scoring.</div>' +
                    sHtml +
                    '<div class="cr-nav-foot">' +
                        '<button type="button" class="cr-btn light" id="crPrevBtn">&larr; Back</button>' +
                        '<button type="button" class="cr-btn" id="crNextBtn"' + (allAnswered(sIds) ? '' : ' disabled') + '>Next &rarr; 7. Final Pass Gate (100%)</button>' +
                    '</div>' +
                '</div>';

            host.querySelectorAll("[data-sh-stop]").forEach(function(b) {
                b.onclick = function() {
                    stopShadowing();
                    host.querySelectorAll(".cr-shadow-bar").forEach(function(x) { x.className = "cr-shadow-bar"; });
                };
            });

            host.querySelectorAll("[data-shadow-id]").forEach(function(b) {
                b.onclick = async function() {
                    var id = b.getAttribute("data-shadow-id");
                    var it = items[id];
                    stopShadowing();
                    var myTok = ++shadowToken;
                    var bar = document.getElementById("crShBar_" + id);
                    var txt = document.getElementById("crShTxt_" + id);

                    // Step 1: Slow native audio (0.75x)
                    bar.className = "cr-shadow-bar active";
                    txt.textContent = "Step 1/4 — Listen slowly (0.75x) to rhythm & intonation...";
                    await speakAndWait(it.de_target, 0.75, myTok);
                    if (myTok !== shadowToken) return;

                    // Step 2: Slow echo window
                    bar.className = "cr-shadow-bar active echo";
                    await countdownEcho(3, myTok, function(sec) {
                        txt.textContent = "Step 2/4 — SHADOW ALOUD SLOWLY (" + sec + "s)...";
                    });
                    if (myTok !== shadowToken) return;

                    // Step 3: Natural native audio (1.0x)
                    bar.className = "cr-shadow-bar active";
                    txt.textContent = "Step 3/4 — Listen at natural speed (1.0x)...";
                    await speakAndWait(it.de_target, 0.96, myTok);
                    if (myTok !== shadowToken) return;

                    // Step 4: Natural echo window
                    bar.className = "cr-shadow-bar active echo";
                    await countdownEcho(3, myTok, function(sec) {
                        txt.textContent = "Step 4/4 — SHADOW ALOUD AT NATURAL SPEED (" + sec + "s)...";
                    });
                    if (myTok !== shadowToken) return;

                    it.shadowDone = true;
                    txt.textContent = "✓ Shadowing complete! Click 'Record & Score (DE)' now to verify your pronunciation.";
                };
            });

            host.querySelectorAll("[data-mic-id]").forEach(function(b) {
                b.onclick = function() { stopShadowing(); runSpeechCheck(b.getAttribute("data-mic-id"), b, false); };
            });
            host.querySelectorAll("[data-self-spk]").forEach(function(b) {
                b.onclick = function() {
                    stopShadowing();
                    var it = items[b.getAttribute("data-self-spk")];
                    it.shadowDone = true;
                    recordAttempt(it, true, it.de_target, false);
                    speak(it.de_target, 0.88);
                    renderStage();
                };
            });
            document.getElementById("crPrevBtn").onclick = function() { goStage(curStage - 1); };
            document.getElementById("crNextBtn").onclick = function() { goStage(curStage + 1); };
            return;
        }

        // === STAGE: FINAL QUIZ, 100% GATE & REMEDIATION ===
        if (key === "final") {
            if (remediationMode) { renderRemediation(host); return; }
            var fIds = stageIds("final");
            var fDone = allAnswered(fIds);
            var stats = calcStats();

            if (!fDone) {
                var fHtml = (lesson.final_quiz || []).map(function(q, idx) {
                    var it = items[q.id];
                    var optsHtml = (it.opts || []).map(function(op) {
                        var cls = "cr-opt";
                        if (it.answered) {
                            if (op === q.ans) cls += " ok";
                            else if (op === it.userAns && !it.passed) cls += " bad";
                        }
                        return '<button type="button" class="' + cls + '" data-mcq="' + esc(q.id) + '" data-val="' + esc(op) + '"' + (it.answered ? ' disabled' : '') + '>' + esc(op) + '</button>';
                    }).join("");
                    var fb = it.answered ? ('<div style="margin-top:7px;font-size:13.5px;color:' + (it.passed ? '#154a24' : '#7c1325') + ';"><strong>' + (it.passed ? '&#10003; Richtig! ' : '&#10007; Answer: ' + esc(q.ans) + ' — ') + '</strong>' + esc(q.exp) + '</div>') : '';
                    return '<div class="cr-qbox"><strong style="display:block;font-size:15px;color:#3c0811;margin-bottom:6px;">Final Question ' + (idx + 1) + ': ' + esc(q.q_en) + '</strong>' + optsHtml + fb + '</div>';
                }).join("");

                host.innerHTML =
                    '<div class="cr-card">' +
                        '<h2 style="font-family:Georgia,serif;font-size:19px;color:#3c0811;margin:0 0 12px;">&#127942; Stage 7: Final Mastery Check (100% Required to Unlock Menus)</h2>' +
                        fHtml +
                        '<div class="cr-nav-foot">' +
                            '<button type="button" class="cr-btn light" id="crPrevBtn">&larr; Back</button>' +
                            '<span style="font-size:13px;color:#6b4e24;">Answer all 3 questions to verify 100% cumulative mastery.</span>' +
                        '</div>' +
                    '</div>';
                bindMcqButtons(host);
                document.getElementById("crPrevBtn").onclick = function() { goStage(curStage - 1); };
                return;
            }

            if (stats.pct >= PASS_MIN) {
                completeAndUnlock(stats, host);
            } else {
                var missed = stats.all.filter(function(x) { return !x.passed; });
                var listHtml = missed.map(function(m) {
                    var rightText = m.kind === "mcq" ? m.ans : (m.kind === "write" ? m.show : m.de_target);
                    return '<div class="cr-qbox" style="border-left:5px solid #a31628;">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">' +
                            '<span class="cr-pill red">' + esc(m.skill) + '</span>' +
                            (m.audio ? ('<button type="button" class="cr-btn light mini" data-cr-spk="' + esc(m.audio) + '" data-cr-rate="0.8">&#9654; Hear Correct</button>') : '') +
                        '</div>' +
                        '<div style="font-weight:700;margin-top:6px;">' + esc(m.prompt_en) + '</div>' +
                        '<div style="font-size:13.5px;margin-top:4px;"><span style="color:#a31628;">Your answer: ' + esc(m.userAns || "—") + '</span> &nbsp;|&nbsp; <strong style="color:#154a24;">Correct: ' + esc(rightText) + '</strong></div>' +
                        '<div style="font-size:13px;color:#5c492c;margin-top:3px;">&#128161; ' + esc(m.exp) + '</div>' +
                    '</div>';
                }).join("");

                host.innerHTML =
                    '<div class="cr-card" style="border-color:#a31628;">' +
                        '<div style="text-align:center;margin-bottom:14px;">' +
                            '<div style="font-size:38px;">&#129658;</div>' +
                            '<h2 style="font-family:Georgia,serif;color:#7c1325;margin:4px 0;">Current Mastery: ' + stats.pct + '% (' + stats.passed + ' / ' + stats.total + ') &mdash; 100% Required</h2>' +
                            '<div style="font-size:14.5px;color:#5c492c;">Fix <strong>only the ' + missed.length + ' missed item(s) below</strong> until you hit <strong>100%</strong> to unlock all site menus.</div>' +
                        '</div>' +
                        listHtml +
                        '<div style="text-align:center;margin-top:14px;">' +
                            '<button type="button" class="cr-btn" id="crStartRemBtn" style="padding:12px 24px;font-size:15px;">&#129658; Re-Test Missed Items Only (' + missed.length + ')</button>' +
                        '</div>' +
                    '</div>';
                document.getElementById("crStartRemBtn").onclick = function() {
                    remQueue = missed.map(function(m) { return m.id; });
                    remIdx = 0;
                    remediationMode = true;
                    renderRemediation(host);
                };
            }
        }
    }

    function renderRemediation(host) {
        var stats = calcStats();
        if (stats.pct >= PASS_MIN || remIdx >= remQueue.length) {
            remediationMode = false;
            renderStage();
            return;
        }
        var it = items[remQueue[remIdx]];
        var body = "";
        if (it.kind === "mcq") {
            var remOpts = shuffleArr(it.opts || []);
            body = remOpts.map(function(op) { return '<button type="button" class="cr-opt" data-rem-mcq="' + esc(op) + '">' + esc(op) + '</button>'; }).join("");
        } else if (it.kind === "write") {
            body = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' +
                '<input type="text" class="cr-inp" style="flex:1;" id="crRemWInp" placeholder="Re-type the correct German answer...">' +
                '<button type="button" class="cr-btn" id="crRemWBtn">Check</button></div>';
        } else {
            body = '<div style="text-align:center;margin:12px 0;font-family:Georgia,serif;font-size:22px;font-weight:700;color:#3c0811;">' + esc(it.de_target) + '</div>' +
                '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">' +
                '<button type="button" class="cr-btn" id="crRemMicBtn">&#127908; Record &amp; Verify (DE)</button>' +
                '<button type="button" class="cr-btn light mini" id="crRemSelfBtn">I Shadowed It Correctly &#10003;</button></div>';
        }

        host.innerHTML =
            '<div class="cr-card" style="border:2px solid #8c2335;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">' +
                    '<span class="cr-pill red">&#129658; Remediation Clinic (' + (remIdx + 1) + ' / ' + remQueue.length + ') &middot; ' + esc(it.skill) + '</span>' +
                    '<span class="cr-pill">Mastery Now: ' + stats.pct + '% (Target: 100%)</span>' +
                '</div>' +
                '<div class="cr-qbox">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">' +
                        '<strong style="font-size:15.5px;color:#3c0811;">' + esc(it.prompt_en) + '</strong>' +
                        (it.audio ? ('<button type="button" class="cr-btn light mini" data-cr-spk="' + esc(it.audio) + '" data-cr-rate="0.8">&#9654; Audio</button>') : '') +
                    '</div>' + body +
                    '<div id="crRemFb" style="margin-top:9px;font-size:14px;"></div>' +
                '</div>' +
            '</div>';

        function advance(ok, msg) {
            var fb = document.getElementById("crRemFb");
            if (ok) {
                recordAttempt(it, true, it.userAns, true);
                fb.innerHTML = '<strong style="color:#154a24;">&#10003; Fixed!</strong> ' + esc(msg || "");
            } else {
                fb.innerHTML = '<strong style="color:#7c1325;">&#10007; Not quite —</strong> ' + esc(it.exp);
            }
            calcStats();
            setTimeout(function() { remIdx++; renderRemediation(host); }, 850);
        }

        host.querySelectorAll("[data-rem-mcq]").forEach(function(b) {
            b.onclick = function() {
                var pick = b.getAttribute("data-rem-mcq");
                var ok = (pick === it.ans);
                it.userAns = pick;
                b.classList.add(ok ? "ok" : "bad");
                if (it.audio) speak(it.audio, 0.88);
                advance(ok, it.exp);
            };
        });
        var wb = document.getElementById("crRemWBtn");
        if (wb) wb.onclick = function() {
            var val = (document.getElementById("crRemWInp").value || "").trim();
            if (!val) return;
            it.userAns = val;
            var ok = (it.accept || []).some(function(a) { return normDe(a) === normDe(val); }) || normDe(it.show) === normDe(val);
            if (it.audio) speak(it.audio, 0.88);
            advance(ok, ok ? it.show : ("Expected: " + it.show));
        };
        var mb = document.getElementById("crRemMicBtn");
        if (mb) mb.onclick = function() { runSpeechCheck(it.id, mb, true); };
        var sb = document.getElementById("crRemSelfBtn");
        if (sb) sb.onclick = function() { it.userAns = it.de_target; speak(it.de_target, 0.88); advance(true, ""); };
    }

    function runSpeechCheck(itemId, btn, isRem) {
        var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { alert("Speech Recognition is not available here — click 'I Shadowed It Aloud ✓'."); return; }
        var it = items[itemId];
        var rec = new SR();
        rec.lang = "de-DE"; rec.interimResults = false; rec.continuous = false;
        btn.disabled = true; btn.textContent = "🎙️ Listening...";
        rec.onresult = function(ev) {
            var said = (ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || "";
            var tWords = normDe(it.de_target).split(/\s+/).filter(Boolean);
            var sWords = normDe(said).split(/\s+/).filter(Boolean);
            var hits = tWords.filter(function(w) { return sWords.indexOf(w) !== -1; }).length;
            var ok = (tWords.length ? (hits / tWords.length) : 0) >= 0.65;
            recordAttempt(it, ok, said, isRem);
            if (isRem) {
                if (ok) remIdx++;
                renderRemediation(document.getElementById("crStageHost"));
            } else {
                renderStage();
            }
        };
        rec.onerror = function() { btn.disabled = false; btn.innerHTML = "&#127908; Record &amp; Score (DE)"; };
        rec.onend = function() { btn.disabled = false; };
        try { rec.start(); } catch (e) { btn.disabled = false; }
    }

    function bindMcqButtons(host) {
        host.querySelectorAll("[data-mcq]").forEach(function(b) {
            b.onclick = function() {
                var id = b.getAttribute("data-mcq");
                var val = b.getAttribute("data-val");
                var it = items[id];
                if (it.answered) return;
                recordAttempt(it, val === it.ans, val, false);
                if (it.audio) speak(it.audio, 0.88);
                renderStage();
            };
        });
    }

    function bindWriteButtons(host) {
        host.querySelectorAll("[data-wchk]").forEach(function(b) {
            b.onclick = function() {
                var id = b.getAttribute("data-wchk");
                var it = items[id];
                var inp = document.getElementById("crWInp_" + id);
                var val = (inp.value || "").trim();
                if (!val) { inp.focus(); return; }
                var nv = normDe(val), nr = normRaw(val);
                var ok = (it.accept || []).some(function(a) { return normDe(a) === nv || normRaw(a) === nr; }) || normDe(it.show) === nv;
                recordAttempt(it, ok, val, false);
                if (it.audio) speak(it.audio, 0.88);
                renderStage();
            };
        });
    }

    function renderSkillBar(label, ok, total) {
        if (!total) return "";
        var pct = Math.round((ok / total) * 100);
        var col = pct >= 90 ? "#266039" : (pct >= 70 ? "#c99a3e" : "#8c2335");
        return '<div style="display:grid;grid-template-columns:165px 1fr 75px;gap:10px;align-items:center;margin-bottom:7px;font-size:13px;">' +
            '<strong>' + esc(label) + '</strong>' +
            '<div style="height:10px;background:#eadbc0;border-radius:999px;overflow:hidden;"><div style="height:100%;width:' + pct + '%;background:' + col + ';"></div></div>' +
            '<span style="text-align:right;font-weight:800;">' + pct + '% (' + ok + '/' + total + ')</span>' +
        '</div>';
    }

    function completeAndUnlock(stats, host) {
        classFinished = true;
        clearInterval(timerHandle);
        var minsSpent = Math.max(1, Math.round((timerTotal - timerSec) / 60));
        var today = localToday();

        fetch("classroom_api.php?action=complete_day", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                day: lesson.day,
                score_pct: stats.pct,
                first_attempt_pct: stats.firstPct,
                minutes_spent: minsSpent,
                skills: stats.skills,
                missed_first: stats.missedFirst,
                today: today
            })
        }).then(function(r) { return r.json(); }).then(function(d) {
            if (d && d.ok) {
                try { localStorage.setItem("de_classroom_unlock_date_v1", today); } catch (e) {}
                if (window.deLogActivity) window.deLogActivity("drills", 5);
                if (window.deRefreshClassroomGate) window.deRefreshClassroomGate();
            }
            var gb = document.getElementById("crGateBadge");
            if (gb) { gb.className = "cr-pill green"; gb.innerHTML = "&#128275; All Menus Unlocked Today!"; }

            var sk = stats.skills;
            var barsHtml =
                renderSkillBar("Hören (Listening)", sk.listen.ok, sk.listen.total) +
                renderSkillBar("Lesen (Reading)", sk.read.ok, sk.read.total) +
                renderSkillBar("Schreiben (Writing)", sk.write.ok, sk.write.total) +
                renderSkillBar("Sprechen (Speaking)", sk.speak.ok, sk.speak.total) +
                renderSkillBar("Spiral Retention", sk.spiral.ok, sk.spiral.total);

            var cert = d && d.certificate;
            var diagHtml = "";
            if (cert) {
                diagHtml = '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-top:12px;text-align:left;">' +
                    '<div style="background:#eef8f0;border:1px solid #6ab07c;border-radius:7px;padding:10px 12px;font-size:12.5px;"><strong style="color:#154a24;">&#9989; Strengths</strong><ul style="margin:5px 0 0;padding-left:16px;">' + (cert.strengths || []).map(function(x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul></div>' +
                    '<div style="background:#fdf0f2;border:1px solid #d48996;border-radius:7px;padding:10px 12px;font-size:12.5px;"><strong style="color:#7c1325;">&#127919; Focus Next</strong><ul style="margin:5px 0 0;padding-left:16px;">' + (cert.weaknesses || []).map(function(x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul></div>' +
                '</div>';
            }

            host.innerHTML =
                '<div class="cr-card" style="border:2px solid #266039;padding:26px 22px;">' +
                    '<div style="text-align:center;">' +
                        '<div style="font-size:44px;margin-bottom:4px;">&#127891;</div>' +
                        '<h2 style="font-family:Georgia,serif;color:#154a24;margin:0 0 6px;">Day ' + lesson.day + ' Mastered at 100%! (First-Attempt: ' + stats.firstPct + '%)</h2>' +
                        '<div style="font-size:14px;color:#4a3319;max-width:600px;margin:0 auto 16px;">All site menus are unlocked for today! Tomorrow, <strong>Day ' + (lesson.day + 1) + '</strong> begins automatically with a Spiral Review of today&rsquo;s lesson.</div>' +
                    '</div>' +
                    '<div style="background:#fdf9f0;border:1.5px solid #c99a3e;border-radius:8px;padding:14px 16px;margin-bottom:14px;">' +
                        '<strong style="font-family:Georgia,serif;color:#3c0811;display:block;margin-bottom:10px;">Today&rsquo;s 4-Skill Report Card (First-Attempt Honest Accuracy)</strong>' +
                        barsHtml + diagHtml +
                    '</div>' +
                    '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">' +
                        '<a class="cr-btn" style="text-decoration:none;background:#c99a3e;color:#22060a;border-color:#a87d28;" href="certificate.html">&#128220; View Official Certificate (1-Page PDF)</a>' +
                        '<a class="cr-btn green" style="text-decoration:none;" href="study.html">Open Study</a>' +
                        '<a class="cr-btn" style="text-decoration:none;" href="practice.html">Open Practice</a>' +
                        '<a class="cr-btn light" style="text-decoration:none;" href="dictionary.html">Open Lexicon</a>' +
                    '</div>' +
                '</div>';
            loadStatusAndSyllabus();
        });
    }

    function loadStatusAndSyllabus() {
        fetch("classroom_api.php?action=status&today=" + encodeURIComponent(localToday()))
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (!d || !d.ok) return;
                document.getElementById("crStreakBadge").innerHTML = "&#128293; Streak: " + (d.streak || 0) + " day(s)";
                var doneSet = {};
                (d.completed_days || []).forEach(function(c) { doneSet[c.day] = c.score; });
                var grid = document.getElementById("crSyllabusGrid");
                if (grid) {
                    grid.innerHTML = (d.syllabus || []).map(function(s) {
                        var isDone = doneSet[s.day] !== undefined;
                        var isNow = (s.day === d.active_day);
                        return '<div class="cr-syl-item ' + (isDone ? 'done' : (isNow ? 'now' : '')) + '">' +
                            '<div style="display:flex;justify-content:space-between;font-weight:800;font-size:11.5px;color:#3c0811;"><span>Day ' + s.day + ' · ' + esc(s.level) + '</span><span>' + (isDone ? ('&#10003; ' + doneSet[s.day] + '%') : (isNow ? 'Today' : '&#128274;')) + '</span></div>' +
                            '<div style="font-family:Georgia,serif;font-weight:700;margin-top:2px;">' + esc(s.title_de) + '</div>' +
                            '<div style="font-size:12px;color:#5c492c;">' + esc(s.title_en) + '</div>' +
                        '</div>';
                    }).join("");
                }
            });
    }

    function boot() {
        var today = localToday();
        loadStatusAndSyllabus();
        fetch("classroom_api.php?action=get_lesson&today=" + encodeURIComponent(today))
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (!d || !d.ok || !d.lesson) {
                    document.getElementById("crStageHost").innerHTML = '<div class="cr-card" style="border-color:#a31628;"><strong>&#9888; ' + esc((d && d.error) || "Could not load today's lesson") + '</strong></div>';
                    return;
                }
                lesson = d.lesson;
                buildStages(lesson);
                registerItems(lesson);
                document.getElementById("crDayBadge").textContent = "Day " + lesson.day + " / 60";
                document.getElementById("crLvlBadge").textContent = lesson.level || "A1";
                document.getElementById("crTitle").textContent = lesson.title_de;
                document.getElementById("crTitleEn").textContent = lesson.title_en || "";

                if (d.unlocked_today) {
                    var gb = document.getElementById("crGateBadge");
                    gb.className = "cr-pill green";
                    gb.innerHTML = "&#128275; Menus Unlocked Today (Day " + lesson.day + " Mastered)";
                    var bn = document.getElementById("crUnlockedBanner");
                    bn.style.display = "block";
                    bn.innerHTML = '<div class="cr-card" style="border-color:#266039;background:#eaf6ed;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
                        '<div style="font-weight:700;color:#154a24;">&#10003; Day ' + lesson.day + ' completed (' + (d.state.last_score || 100) + '%). All menus are unlocked until midnight. Day ' + d.state.current_day + ' starts tomorrow with a Spiral Review!</div>' +
                        '<div style="display:flex;gap:6px;flex-wrap:wrap;"><a class="cr-btn mini" style="text-decoration:none;background:#c99a3e;color:#22060a;border-color:#a87d28;" href="certificate.html">&#128220; Official Certificate</a><a class="cr-btn green mini" style="text-decoration:none;" href="study.html">Go to Study</a></div>' +
                    '</div>';
                    stageUnlocked = stages.length - 1;
                }
                startTimer(lesson.duration_min || 25);
                renderStage();
            }).catch(function() {
                document.getElementById("crStageHost").innerHTML = '<div class="cr-card">Connection error loading classroom.</div>';
            });
    }

    boot();
})();
