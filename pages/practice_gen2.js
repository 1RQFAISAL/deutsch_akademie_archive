(function() {
    var D = window.GEN2_A2_DATA || {};
    var panel = document.getElementById("panelA2Drills");
    if (!panel) return;

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function shuf(a) { return a.slice().sort(function() { return Math.random() - 0.5; }); }

    var pool = [], idx = 0, score = 0, done = 0, answered = false;

    function buildPool(mode) {
        var out = [];
        if (mode === "wo" || mode === "mixed") {
            (D.wo_wohin_quiz || []).forEach(function(w) {
                out.push({ tag: "Wo? vs. Wohin?", q: w.q, sub: "Choose Akkusativ (movement) or Dativ (static location)", opts: shuf(w.opts), ans: w.ans, exp: w.exp, audio: w.full });
            });
        }
        if (mode === "prep" || mode === "mixed") {
            var allPreps = ["auf", "an", "für", "über", "mit", "von", "um", "nach", "bei", "zu"];
            (D.verb_preps || []).forEach(function(v) {
                var distract = shuf(allPreps.filter(function(p) { return p !== v.prep; })).slice(0, 3);
                var blankEx = v.ex.replace(new RegExp("\\b" + v.prep + "\\b", "i"), "___");
                out.push({
                    tag: "Verb + Präposition (+" + v.kase + ")",
                    q: v.verb + " ___ (+" + v.kase + ")",
                    sub: v.en + " · " + blankEx,
                    opts: shuf([v.prep].concat(distract)),
                    ans: v.prep,
                    exp: v.verb + " " + v.prep + " (+" + v.kase + ") — " + v.ex,
                    audio: v.ex
                });
            });
        }
        if (mode === "komp" || mode === "mixed") {
            (D.komposita || []).forEach(function(k) {
                out.push({
                    tag: "Komposita Gender Rule",
                    q: "___ " + k.word,
                    sub: k.parts.join(" + ") + " = " + k.en,
                    opts: ["der", "die", "das"],
                    ans: k.art,
                    exp: "The LAST word sets the article → " + k.art + " " + k.word + " · " + k.ex,
                    audio: k.art + " " + k.word
                });
            });
        }
        return shuf(out);
    }

    panel.innerHTML =
        '<div class="de-toolbar-row">' +
            '<div class="de-ctrl-group">' +
                '<select id="a2DrillModeSel" class="de-select">' +
                    '<option value="mixed">Mixed A2 Mastery (All)</option>' +
                    '<option value="wo">Wo? vs. Wohin? (Akk/Dat)</option>' +
                    '<option value="prep">Verben + Präpositionen (28)</option>' +
                    '<option value="komp">Komposita Gender Rule (18)</option>' +
                '</select>' +
                '<button type="button" class="de-btn-dark" id="a2DrillShuffleBtn">&#8635; New Set</button>' +
            '</div>' +
            '<div class="de-ctrl-group">' +
                '<span class="de-stat-pill" id="a2DrillProg">1 / 1</span>' +
                '<span class="de-stat-pill" id="a2DrillScore">Score: 0 / 0</span>' +
            '</div>' +
        '</div>' +
        '<div class="de-stage-card">' +
            '<div class="de-quiz-prompt">' +
                '<div class="de-quiz-tag" id="a2DrillTag">A2 Mastery</div>' +
                '<div class="de-quiz-q" id="a2DrillQ">—</div>' +
                '<div class="de-quiz-sub" id="a2DrillSub"></div>' +
            '</div>' +
            '<div class="de-quiz-options" id="a2DrillOpts"></div>' +
            '<div id="a2DrillFb" class="de-feedback-box"></div>' +
            '<div style="display:flex;justify-content:center;gap:10px;margin-top:14px;">' +
                '<button type="button" class="de-btn-light" id="a2DrillSpkBtn">&#9654; Listen</button>' +
                '<button type="button" class="de-btn-dark" id="a2DrillNextBtn" style="display:none;">Next &rarr;</button>' +
            '</div>' +
        '</div>';

    function startA2Drill() {
        pool = buildPool(document.getElementById("a2DrillModeSel").value);
        idx = 0; score = 0; done = 0;
        renderA2Q();
    }

    function renderA2Q() {
        var it = pool[idx];
        if (!it) { startA2Drill(); return; }
        answered = false;
        document.getElementById("a2DrillProg").textContent = (idx + 1) + " / " + pool.length;
        document.getElementById("a2DrillScore").textContent = "Score: " + score + " / " + done;
        document.getElementById("a2DrillTag").textContent = it.tag;
        document.getElementById("a2DrillQ").textContent = it.q;
        document.getElementById("a2DrillSub").textContent = it.sub;

        var box = document.getElementById("a2DrillOpts");
        box.className = "de-quiz-options" + (it.opts.length === 3 ? " cols-3" : "");
        box.innerHTML = "";
        it.opts.forEach(function(op) {
            var b = document.createElement("button");
            b.type = "button"; b.className = "de-quiz-opt"; b.textContent = op;
            b.onclick = function() {
                if (answered) return;
                answered = true;
                done++;
                var ok = (op === it.ans);
                if (ok) { score++; if (window.deLogActivity) window.deLogActivity("drills", 1); }
                else if (window.deAddMistake) {
                    window.deAddMistake({ uid: "a2drill::" + it.q, source: "A2 Drills", prompt: it.q + " (" + it.sub + ")", correct: it.ans, userAns: op, explain: it.exp, audio: it.audio });
                }
                box.querySelectorAll("button").forEach(function(x) {
                    x.disabled = true;
                    if (x.textContent === it.ans) x.classList.add("correct");
                    else if (x === b && !ok) x.classList.add("wrong");
                });
                document.getElementById("a2DrillScore").textContent = "Score: " + score + " / " + done;
                var fb = document.getElementById("a2DrillFb");
                fb.innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Richtig!</strong> ' : '<strong style="color:#a31628;">&#10007; Answer: ' + esc(it.ans) + '</strong> &mdash; ') + esc(it.exp);
                fb.classList.add("shown");
                document.getElementById("a2DrillNextBtn").style.display = "inline-flex";
                if (typeof window.pracSpeak === "function") window.pracSpeak(it.audio);
            };
            box.appendChild(b);
        });
        document.getElementById("a2DrillFb").classList.remove("shown");
        document.getElementById("a2DrillNextBtn").style.display = "none";
    }

    document.getElementById("a2DrillModeSel").addEventListener("change", startA2Drill);
    document.getElementById("a2DrillShuffleBtn").addEventListener("click", startA2Drill);
    document.getElementById("a2DrillNextBtn").addEventListener("click", function() { idx = (idx + 1) % pool.length; renderA2Q(); });
    document.getElementById("a2DrillSpkBtn").addEventListener("click", function() {
        var it = pool[idx];
        if (it && typeof window.pracSpeak === "function") window.pracSpeak(it.audio);
    });
    startA2Drill();
})();
