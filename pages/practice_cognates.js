(function() {
    var panel = document.getElementById("panelCognates");
    if (!panel || panel.dataset.init) return;
    panel.dataset.init = "1";

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function speakDe(txt) {
        if (typeof pracSpeak === "function") { pracSpeak(txt, 0.85); return; }
        fetch("speak.php?rate=0.85&text=" + encodeURIComponent(txt)).then(function(r) { return r.json(); }).then(function(d) {
            if (d && d.ok && d.audio_url) new Audio(d.audio_url).play().catch(function() {});
        });
    }

    var shifts = [
        { rule: "p → pf / f", pairs: [["apple","der Apfel"],["help","helfen"],["sleep","schlafen"],["ship","das Schiff"],["open","offen"],["pound","das Pfund"]] },
        { rule: "t → ss / z", pairs: [["water","das Wasser"],["eat","essen"],["street","die Straße"],["ten","zehn"],["time","die Zeit"],["cat","die Katze"]] },
        { rule: "d → t",      pairs: [["day","der Tag"],["door","die Tür"],["drink","trinken"],["good","gut"],["cold","kalt"],["bread","das Brot"]] },
        { rule: "k → ch",     pairs: [["book","das Buch"],["cook","kochen"],["make","machen"],["milk","die Milch"],["break","brechen"],["week","die Woche"]] },
        { rule: "th → d",     pairs: [["thank","danken"],["think","denken"],["three","drei"],["brother","der Bruder"],["earth","die Erde"],["thing","das Ding"]] }
    ];

    var traps = [
        { de: "bekommen", looks: "become", real: "to receive / get", realDe: "werden = become", ex: "Ich bekomme eine E-Mail." },
        { de: "das Gift", looks: "gift (present)", real: "poison!", realDe: "das Geschenk = gift", ex: "Achtung, das ist Gift!" },
        { de: "aktuell", looks: "actually", real: "current / up-to-date", realDe: "eigentlich = actually", ex: "Das sind die aktuellen Nachrichten." },
        { de: "der Chef", looks: "chef (cook)", real: "boss / manager", realDe: "der Koch = chef", ex: "Mein Chef ist sehr freundlich." },
        { de: "fast", looks: "fast (quick)", real: "almost / nearly", realDe: "schnell = fast", ex: "Ich bin fast fertig!" },
        { de: "das Gymnasium", looks: "gym", real: "academic high school", realDe: "das Fitnessstudio = gym", ex: "Meine Schwester geht aufs Gymnasium." },
        { de: "eventuell", looks: "eventually", real: "possibly / maybe", realDe: "schließlich = eventually", ex: "Ich komme eventuell etwas später." },
        { de: "der Rock", looks: "rock (stone)", real: "skirt", realDe: "der Stein = rock", ex: "Sie trägt einen blauen Rock." },
        { de: "hell", looks: "hell", real: "bright / light-colored", realDe: "die Hölle = hell", ex: "Das Zimmer ist sehr hell und schön." },
        { de: "brav", looks: "brave", real: "well-behaved (kids/pets)", realDe: "mutig = brave", ex: "Der Hund ist sehr brav." },
        { de: "wandern", looks: "wander", real: "to go hiking", realDe: "umherirren = wander", ex: "Am Sonntag gehen wir in den Bergen wandern." },
        { de: "spenden", looks: "spend money", real: "to donate (charity/blood)", realDe: "ausgeben = spend", ex: "Wir spenden Kleidung für Kinder." }
    ];

    panel.innerHTML =
        '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px;">' +
            '<button type="button" class="de-btn-dark" data-cg="cgShifts">&#9889; 1. English &rarr; German Sound Shifts</button>' +
            '<button type="button" class="de-btn-light" data-cg="cgTraps">&#9888; 2. False Friends Radar (' + traps.length + ')</button>' +
            '<button type="button" class="de-btn-light" data-cg="cgQuiz">&#127919; 3. Trap Buster Quiz</button>' +
        '</div>' +
        '<div id="cgShifts" class="cg-sec"></div>' +
        '<div id="cgTraps" class="cg-sec" style="display:none;"></div>' +
        '<div id="cgQuiz" class="cg-sec" style="display:none;"></div>';

    panel.querySelectorAll("[data-cg]").forEach(function(b) {
        b.onclick = function() {
            panel.querySelectorAll("[data-cg]").forEach(function(x) { x.className = "de-btn-light"; });
            panel.querySelectorAll(".cg-sec").forEach(function(x) { x.style.display = "none"; });
            b.className = "de-btn-dark";
            document.getElementById(b.getAttribute("data-cg")).style.display = "block";
        };
    });

    // 1. Sound Shifts
    document.getElementById("cgShifts").innerHTML =
        '<div class="de-stage-card" style="margin-bottom:12px;"><strong>The Free Vocabulary Hack:</strong> English and German are sister languages. Learn these 5 sound-shift patterns and unlock hundreds of A1/A2 words instantly!</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">' +
            shifts.map(function(s) {
                return '<div class="de-stage-card" style="margin:0;padding:14px;">' +
                    '<div style="font-family:Georgia,serif;font-size:18px;font-weight:700;color:#3c0811;margin-bottom:8px;border-bottom:1px dashed #c99a3e;padding-bottom:5px;">' + esc(s.rule) + '</div>' +
                    s.pairs.map(function(p) {
                        return '<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-size:14px;">' +
                            '<span>' + esc(p[0]) + ' &rarr; <strong style="color:#266039;">' + esc(p[1]) + '</strong></span>' +
                            '<button type="button" class="de-btn-light" style="padding:2px 7px;font-size:11px;" data-cg-spk="' + esc(p[1]) + '">&#9654;</button>' +
                        '</div>';
                    }).join("") +
                '</div>';
            }).join("") +
        '</div>';

    // 2. False Friends Cards
    document.getElementById("cgTraps").innerHTML =
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:12px;">' +
            traps.map(function(t) {
                return '<div class="de-stage-card" style="margin:0;padding:14px;border-left:5px solid #8c2335;">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">' +
                        '<strong style="font-family:Georgia,serif;font-size:19px;color:#3c0811;">' + esc(t.de) + '</strong>' +
                        '<button type="button" class="de-btn-light" style="padding:2px 8px;font-size:11px;" data-cg-spk="' + esc(t.de + ". " + t.ex) + '">&#9654;</button>' +
                    '</div>' +
                    '<div style="font-size:12.5px;color:#8c2335;">&#10007; NOT: <s>' + esc(t.looks) + '</s></div>' +
                    '<div style="font-size:14px;font-weight:800;color:#266039;margin:3px 0;">&#10003; Real meaning: ' + esc(t.real) + '</div>' +
                    '<div style="font-size:12px;color:#6b4e24;margin-bottom:5px;">(' + esc(t.realDe) + ')</div>' +
                    '<div style="font-family:Georgia,serif;font-size:13.5px;border-top:1px dashed #c99a3e;padding-top:5px;">&ldquo;' + esc(t.ex) + '&rdquo;</div>' +
                '</div>';
            }).join("") +
        '</div>';

    // 3. Trap Buster Quiz
    var qPool = traps.slice().sort(function() { return Math.random() - 0.5; });
    var qi = 0, qScore = 0, qDone = 0;
    function renderTrapQ() {
        var t = qPool[qi % qPool.length];
        var otherReals = traps.filter(function(x) { return x.de !== t.de; }).sort(function() { return Math.random() - 0.5; }).slice(0, 2).map(function(x) { return x.real; });
        var opts = [t.real, t.looks, otherReals[0], otherReals[1]].sort(function() { return Math.random() - 0.5; });
        var box = document.getElementById("cgQuiz");
        box.innerHTML =
            '<div class="de-toolbar-row"><span class="de-stat-pill">False Friend Trap Buster</span><span class="de-stat-pill">Score: ' + qScore + ' / ' + qDone + '</span></div>' +
            '<div class="de-stage-card">' +
                '<div class="de-quiz-prompt"><div class="de-quiz-tag">Don\'t fall for the English look-alike!</div><div class="de-quiz-q">' + esc(t.de) + '</div><div class="de-quiz-sub">&ldquo;' + esc(t.ex) + '&rdquo; <button type="button" class="de-btn-light" style="padding:2px 8px;font-size:11px;margin-left:5px;" data-cg-spk="' + esc(t.ex) + '">&#9654;</button></div></div>' +
                '<div class="de-quiz-options">' + opts.map(function(op) { return '<button type="button" class="de-quiz-opt" data-tqo="' + esc(op) + '">' + esc(op) + '</button>'; }).join("") + '</div>' +
                '<div id="cgQFb" class="de-feedback-box"></div>' +
                '<div style="text-align:center;margin-top:12px;"><button type="button" class="de-btn-dark" id="cgQNext" style="display:none;">Next Trap &rarr;</button></div>' +
            '</div>';
        box.querySelectorAll("[data-tqo]").forEach(function(b) {
            b.onclick = function() {
                qDone++;
                var ok = b.getAttribute("data-tqo") === t.real;
                if (ok) { qScore++; if (window.deLogActivity) window.deLogActivity("drills", 1); }
                else if (window.deAddMistake) window.deAddMistake({ uid: "ff::" + t.de, source: "False Friends", prompt: t.de, correct: t.real, userAns: b.getAttribute("data-tqo"), explain: "NOT " + t.looks + " (" + t.realDe + ")", audio: t.ex });
                box.querySelectorAll("[data-tqo]").forEach(function(x) { x.disabled = true; if (x.getAttribute("data-tqo") === t.real) x.classList.add("correct"); else if (x === b && !ok) x.classList.add("wrong"); });
                var fb = document.getElementById("cgQFb");
                fb.innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Trap dodged!</strong> ' : '<strong style="color:#a31628;">&#10007; Caught by the trap!</strong> ') + esc(t.de) + ' = <strong>' + esc(t.real) + '</strong> (' + esc(t.realDe) + ')';
                fb.classList.add("shown");
                document.getElementById("cgQNext").style.display = "inline-flex";
                speakDe(t.ex);
            };
        });
        document.getElementById("cgQNext").onclick = function() { qi++; renderTrapQ(); };
    }
    renderTrapQ();

    panel.addEventListener("click", function(e) {
        var sp = e.target.closest("[data-cg-spk]");
        if (sp) speakDe(sp.getAttribute("data-cg-spk"));
    });
})();
