(function() {
    var LUECK = (window.PRAC_EXTRAS_DATA && window.PRAC_EXTRAS_DATA.lueckentext) || [];
    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function readLS(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }

    // 1. Add "My Custom Dictionary" to Flashcards (SRS) Deck Builder
    var origBuildDeck = window.buildDeckCards;
    if (typeof origBuildDeck === "function") {
        window.buildDeckCards = function(deckType) {
            if (deckType === "custom") {
                var list = readLS("de_custom_vocab_v1", []);
                if (!Array.isArray(list)) return [];
                return list.map(function(v) {
                    var deLabel = (v.art === "der" || v.art === "die" || v.art === "das") ? (v.art + " " + v.word) : v.word;
                    return {
                        uid: "cust_" + (v.id || v.word),
                        cat: "My Custom Bank · " + v.art,
                        de: deLabel,
                        en: v.en,
                        extra: (v.pl && v.pl !== "—" ? ("Note/Plural: " + v.pl + " · ") : "") + (v.ex || ""),
                        audio: deLabel
                    };
                });
            }
            return origBuildDeck(deckType);
        };
    }

    // 2. Auto-log mistakes from Quiz, Diktat & Satzbau
    if (typeof window.answerQuiz === "function") {
        var origAnswerQuiz = window.answerQuiz;
        window.answerQuiz = function(chosen, btnEl) {
            var item = (typeof quizItems !== "undefined") ? quizItems[quizIdx] : null;
            var wasAnswered = (typeof quizAnswered !== "undefined") ? quizAnswered : false;
            origAnswerQuiz(chosen, btnEl);
            if (!wasAnswered && item) {
                if (chosen !== item.answer && window.deAddMistake) {
                    window.deAddMistake({
                        uid: "quiz::" + item.q,
                        source: "Quick Quiz",
                        prompt: item.q + " (" + item.sub + ")",
                        correct: item.answer,
                        userAns: chosen,
                        explain: item.explain,
                        audio: item.audio
                    });
                } else if (chosen === item.answer && window.deLogActivity) {
                    window.deLogActivity("drills", 1);
                }
            }
        };
    }
    if (typeof window.checkDiktat === "function") {
        var origCheckDik = window.checkDiktat;
        window.checkDiktat = function() {
            var cur = (typeof dikCurrent !== "undefined") ? dikCurrent : null;
            var raw = (document.getElementById("dikInput") && document.getElementById("dikInput").value || "").trim();
            origCheckDik();
            if (cur) {
                if (raw.toLowerCase().replace(/[.,!?]/g, "") !== cur.de.toLowerCase().replace(/[.,!?]/g, "")) {
                    if (window.deAddMistake) {
                        window.deAddMistake({
                            uid: "diktat::" + cur.id,
                            source: "Diktat",
                            prompt: "Dictation (" + cur.en + ")",
                            correct: cur.de,
                            userAns: raw || "(empty)",
                            explain: "Listen carefully & check capitalization.",
                            audio: cur.de
                        });
                    }
                } else if (window.deLogActivity) {
                    window.deLogActivity("drills", 1);
                }
            }
        };
    }

    // 3. TAB 5: LÜCKENTEXT (FILL-IN-THE-BLANK DRILL)
    var lkPool = [], lkIdx = 0, lkScore = 0, lkDone = 0, lkAnswered = false;
    function initLueckentext() {
        var panel = document.getElementById("panelLueckentext");
        if (!panel) return;
        panel.innerHTML =
            '<div class="de-toolbar-row">' +
                '<div class="de-ctrl-group">' +
                    '<select id="lkCatSelect" class="de-select" onchange="deStartLueck()">' +
                        '<option value="ALL">All Categories (' + LUECK.length + ')</option>' +
                        '<option value="Articles & Cases">Articles &amp; Cases (der/den/dem)</option>' +
                        '<option value="Prepositions">Prepositions (am/im/um/mit)</option>' +
                        '<option value="Verbs & Modals">Verbs &amp; Modals</option>' +
                        '<option value="Negation & Everyday">Negation &amp; Everyday</option>' +
                    '</select>' +
                    '<button type="button" class="de-btn-dark" onclick="deStartLueck()">&#8635; Shuffle</button>' +
                '</div>' +
                '<div class="de-ctrl-group">' +
                    '<span class="de-stat-pill" id="lkProgStat">1 / 1</span>' +
                    '<span class="de-stat-pill" id="lkScoreStat">Score: 0 / 0</span>' +
                '</div>' +
            '</div>' +
            '<div class="de-stage-card">' +
                '<div class="de-quiz-prompt">' +
                    '<div class="de-quiz-tag" id="lkCatTag">Category</div>' +
                    '<div class="de-quiz-q" id="lkSentence" style="font-size:23px;">—</div>' +
                    '<div class="de-quiz-sub">Choose the grammatically correct word to complete the sentence</div>' +
                '</div>' +
                '<div class="de-quiz-options" id="lkOptsBox"></div>' +
                '<div id="lkFeedback" class="de-feedback-box"></div>' +
                '<div style="display:flex;justify-content:center;gap:10px;margin-top:14px;">' +
                    '<button type="button" class="de-btn-light" onclick="deSpeakLueck()">&#9654; Listen Full Sentence</button>' +
                    '<button type="button" class="de-btn-dark" id="lkNextBtn" onclick="deNextLueck()" style="display:none;">Next Sentence &rarr;</button>' +
                '</div>' +
            '</div>';

        window.deStartLueck = function() {
            var cat = document.getElementById("lkCatSelect").value;
            var base = (cat === "ALL") ? LUECK : LUECK.filter(function(x) { return x.cat === cat; });
            lkPool = base.slice().sort(function() { return Math.random() - 0.5; });
            lkIdx = 0; lkScore = 0; lkDone = 0;
            renderLk();
        };
        function renderLk() {
            var item = lkPool[lkIdx];
            if (!item) { window.deStartLueck(); return; }
            lkAnswered = false;
            document.getElementById("lkProgStat").textContent = (lkIdx + 1) + " / " + lkPool.length;
            document.getElementById("lkScoreStat").textContent = "Score: " + lkScore + " / " + lkDone;
            document.getElementById("lkCatTag").textContent = item.cat;
            document.getElementById("lkSentence").textContent = item.q;
            var box = document.getElementById("lkOptsBox");
            box.innerHTML = "";
            var shuffledOpts = item.opts.slice().sort(function() { return Math.random() - 0.5; });
            shuffledOpts.forEach(function(op) {
                var b = document.createElement("button");
                b.type = "button"; b.className = "de-quiz-opt"; b.textContent = op;
                b.onclick = function() {
                    if (lkAnswered) return;
                    lkAnswered = true;
                    lkDone++;
                    var ok = (op === item.ans);
                    if (ok) {
                        lkScore++;
                        if (window.deLogActivity) window.deLogActivity("drills", 1);
                    } else if (window.deAddMistake) {
                        window.deAddMistake({ uid: "lueck::" + item.q, source: "Lückentext", prompt: item.q, correct: item.ans, userAns: op, explain: item.exp, audio: item.full });
                    }
                    box.querySelectorAll("button").forEach(function(x) {
                        x.disabled = true;
                        if (x.textContent === item.ans) x.classList.add("correct");
                        else if (x === b && !ok) x.classList.add("wrong");
                    });
                    document.getElementById("lkScoreStat").textContent = "Score: " + lkScore + " / " + lkDone;
                    var fb = document.getElementById("lkFeedback");
                    fb.innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Richtig!</strong> ' : '<strong style="color:#a31628;">&#10007; Correct: ' + esc(item.ans) + '</strong> &mdash; ') + esc(item.exp) + '<div style="font-family:Georgia,serif;margin-top:4px;color:#3c0811;"><strong>Full:</strong> ' + esc(item.full) + '</div>';
                    fb.classList.add("shown");
                    document.getElementById("lkNextBtn").style.display = "inline-flex";
                    if (typeof pracSpeak === "function") pracSpeak(item.full);
                };
                box.appendChild(b);
            });
            document.getElementById("lkFeedback").classList.remove("shown");
            document.getElementById("lkNextBtn").style.display = "none";
        }
        window.deNextLueck = function() {
            lkIdx = (lkIdx + 1) % lkPool.length;
            renderLk();
        };
        window.deSpeakLueck = function() {
            var item = lkPool[lkIdx];
            if (item && typeof pracSpeak === "function") pracSpeak(item.full);
        };
        window.deStartLueck();
    }

    // 4. TAB 6: AUTOMATIC MISTAKES BANK
    function initMistakesPanel() {
        var panel = document.getElementById("panelMistakes");
        if (!panel) return;
        panel.innerHTML =
            '<div class="de-toolbar-row">' +
                '<div class="de-ctrl-group">' +
                    '<strong style="font-family:Georgia,serif;color:#3c0811;">Automatic Mistakes Bank</strong>' +
                    '<span style="font-size:12.5px;color:#6b4e24;">Missed questions from Quiz, Diktat, Lückentext, Reading &amp; Listening appear here automatically.</span>' +
                '</div>' +
                '<div class="de-ctrl-group">' +
                    '<span class="de-stat-pill" id="mkCountPill">0 Mistakes</span>' +
                    '<button type="button" class="de-btn-light" onclick="deClearAllMistakes()">Clear All</button>' +
                '</div>' +
            '</div>' +
            '<div id="mkListWrap" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px;"></div>';

        window.deRenderMistakes = function() {
            var list = readLS("de_mistakes_v1", []);
            if (!Array.isArray(list)) list = [];
            var cntEl = document.getElementById("deMistakesTabCnt");
            if (cntEl) cntEl.textContent = list.length;
            var pill = document.getElementById("mkCountPill");
            if (pill) pill.textContent = list.length + " Pending";
            var wrap = document.getElementById("mkListWrap");
            if (!wrap) return;
            if (!list.length) {
                wrap.innerHTML = '<div class="de-stage-card" style="grid-column:1/-1;text-align:center;color:#2e5b34;font-weight:700;">&#10003; Zero mistakes pending! Great accuracy — keep drilling.</div>';
                return;
            }
            wrap.innerHTML = list.map(function(m) {
                return '<div class="de-stage-card" style="margin:0;padding:14px 16px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">' +
                    '<div>' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">' +
                            '<span class="de-stat-pill">' + esc(m.source) + ' · Missed ' + (m.count || 1) + 'x</span>' +
                            '<button type="button" class="de-btn-light" style="padding:3px 9px;font-size:11.5px;background:#2e5b34;color:#fff;border-color:#2e5b34;" onclick="deResolveMistake(' + esc(JSON.stringify(m.uid)) + ')">&#10003; Mastered</button>' +
                        '</div>' +
                        '<div style="font-family:Georgia,serif;font-size:15.5px;color:#3c0811;font-weight:700;margin-bottom:5px;">' + esc(m.prompt) + '</div>' +
                        '<div style="font-size:13px;color:#1f5c2a;"><strong>Correct:</strong> ' + esc(m.correct) + '</div>' +
                        (m.userAns ? '<div style="font-size:12.5px;color:#8c2335;"><strong>Your answer:</strong> ' + esc(m.userAns) + '</div>' : '') +
                        (m.explain ? '<div style="font-size:12.5px;color:#5c492c;margin-top:4px;">' + esc(m.explain) + '</div>' : '') +
                    '</div>' +
                    '<div><button type="button" class="de-btn-dark" style="padding:5px 11px;font-size:12px;" onclick="pracSpeak(' + esc(JSON.stringify(m.audio || m.correct)) + ')">&#9654; Listen</button></div>' +
                '</div>';
            }).join("");
        };
        window.deClearAllMistakes = function() {
            if (confirm("Clear all items from your Mistakes Bank?")) {
                localStorage.setItem("de_mistakes_v1", "[]");
                window.deRenderMistakes();
            }
        };
        window.addEventListener("de-mistakes-updated", window.deRenderMistakes);
        window.addEventListener("de-storage-synced", window.deRenderMistakes);
        window.deRenderMistakes();

        if (window.location.hash === "#mistakes") {
            var btn = document.getElementById("deTabMistakesBtn");
            if (btn && typeof switchPracPanel === "function") switchPracPanel("panelMistakes", btn);
        }
    }

    initLueckentext();
    initMistakesPanel();
})();
