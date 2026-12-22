(function() {
    var HOREN = window.EXAM_HOREN_DATA || [];
    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }

    // Hook gradeLesenExam to record missed Reading questions into Mistakes Bank
    if (typeof window.gradeLesenExam === "function") {
        var origGradeLesen = window.gradeLesenExam;
        window.gradeLesenExam = function() {
            origGradeLesen();
            document.querySelectorAll("#panelLesen .de-lesen-q").forEach(function(qBox) {
                var ans = qBox.getAttribute("data-ans") || "";
                var picked = qBox.querySelector(".de-opt-btn.picked");
                var qTxt = (qBox.querySelector("div") && qBox.querySelector("div").textContent) || "";
                var exp = (qBox.querySelector(".de-q-exp") && qBox.querySelector(".de-q-exp").textContent) || "";
                if (picked && picked.getAttribute("data-val") !== ans && window.deAddMistake) {
                    window.deAddMistake({ uid: "lesen::" + qTxt, source: "Exam · Lesen", prompt: qTxt, correct: ans, userAns: picked.getAttribute("data-val"), explain: exp, audio: qTxt });
                }
            });
            if (window.deLogActivity) window.deLogActivity("drills", 1);
        };
    }

    var panel = document.getElementById("panelHoeren");
    if (!panel) return;

    var cardsHtml = HOREN.map(function(item, idx) {
        return '<div class="de-card de-hoeren-q" data-hidx="' + idx + '" data-ans="' + esc(item.ans) + '">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">' +
                '<span class="de-pill">' + esc(item.part) + '</span>' +
                '<div style="display:flex;gap:6px;">' +
                    '<button type="button" class="de-btn-dark" style="padding:5px 11px;font-size:12px;" onclick="examSpeak(' + esc(JSON.stringify(item.audio)) + ')">&#9654; Play Audio</button>' +
                    '<button type="button" class="de-btn-light" style="padding:5px 9px;font-size:12px;" onclick="this.closest(\'.de-hoeren-q\').querySelector(\'.de-h-trans\').classList.toggle(\'shown\')">Transcript</button>' +
                '</div>' +
            '</div>' +
            '<strong style="font-family:Georgia,serif;font-size:16px;color:#3c0811;">' + esc(item.title) + '</strong>' +
            '<div class="de-h-trans de-q-exp" style="font-family:Georgia,serif;font-size:14px;color:#2c1412;margin:8px 0;"><strong>Transcript:</strong> ' + esc(item.audio) + '</div>' +
            '<div style="font-family:system-ui,sans-serif;font-size:14px;font-weight:700;color:#2c1412;margin:9px 0 7px;">' + esc(item.q) + '</div>' +
            '<div class="de-lesen-opts">' +
                item.opts.map(function(op) {
                    return '<button type="button" class="de-opt-btn" data-val="' + esc(op) + '" onclick="dePickHoerenOpt(this)">' + esc(op) + '</button>';
                }).join("") +
            '</div>' +
            '<div class="de-q-exp de-h-exp">' + esc(item.exp) + '</div>' +
        '</div>';
    }).join("");

    panel.innerHTML =
        '<div class="de-toolbar-row">' +
            '<div class="de-ctrl-group">' +
                '<button type="button" class="de-btn-dark" onclick="deGradeHoeren()">&#10003; Grade Listening Exam</button>' +
                '<button type="button" class="de-btn-light" onclick="deResetHoeren()">&#8635; Reset Answers</button>' +
            '</div>' +
            '<span class="de-pill" id="hoerenScorePill">Start Deutsch 1 · Hören (12 Questions)</span>' +
        '</div>' +
        '<div class="de-lesen-grid">' + cardsHtml + '</div>';

    window.dePickHoerenOpt = function(btn) {
        var box = btn.closest(".de-hoeren-q");
        box.querySelectorAll(".de-opt-btn").forEach(function(b) { b.classList.remove("picked", "ok", "bad"); });
        btn.classList.add("picked");
    };
    window.deGradeHoeren = function() {
        var boxes = document.querySelectorAll("#panelHoeren .de-hoeren-q");
        var right = 0;
        boxes.forEach(function(box) {
            var idx = parseInt(box.getAttribute("data-hidx"), 10);
            var item = HOREN[idx];
            var ans = box.getAttribute("data-ans");
            var picked = box.querySelector(".de-opt-btn.picked");
            box.querySelectorAll(".de-opt-btn").forEach(function(b) {
                b.classList.remove("ok", "bad");
                if (b.getAttribute("data-val") === ans) b.classList.add("ok");
            });
            if (picked) {
                if (picked.getAttribute("data-val") === ans) right++;
                else {
                    picked.classList.add("bad");
                    if (item && window.deAddMistake) {
                        window.deAddMistake({ uid: "horen::" + item.title, source: "Exam · Hören", prompt: item.title + ": " + item.q, correct: ans, userAns: picked.getAttribute("data-val"), explain: item.exp, audio: item.audio });
                    }
                }
            }
            var exp = box.querySelector(".de-h-exp");
            var tr = box.querySelector(".de-h-trans");
            if (exp) exp.classList.add("shown");
            if (tr) tr.classList.add("shown");
        });
        var pct = Math.round((right / Math.max(1, boxes.length)) * 100);
        document.getElementById("hoerenScorePill").textContent = "Score: " + right + " / " + boxes.length + " (" + pct + "%) — " + (pct >= 60 ? "Passed!" : "Keep Listening");
        if (window.deLogActivity) window.deLogActivity("drills", 1);
    };
    window.deResetHoeren = function() {
        document.querySelectorAll("#panelHoeren .de-opt-btn").forEach(function(b) { b.classList.remove("picked", "ok", "bad"); });
        document.querySelectorAll("#panelHoeren .de-h-exp, #panelHoeren .de-h-trans").forEach(function(e) { e.classList.remove("shown"); });
        document.getElementById("hoerenScorePill").textContent = "Start Deutsch 1 · Hören (12 Questions)";
    };
})();
