(function() {
    var panel = document.getElementById("panelMockExam");
    if (!panel) return;

    var HOREN = window.EXAM_HOREN_DATA || [];
    var LESEN = window.EXAM_LESEN_DATA || [];
    var EMAILS = window.SCHREIBEN_EMAILS || [];
    var MOCK_HIST_KEY = "de_mock_history_v1";

    var mockRunning = false, mockSec = 65 * 60, mockIv = null;
    var mockAnsH = {}, mockAnsL = {}, mockEmailIdx = 0;

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function readLS(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
    function fmtT(s) { var m = Math.floor(s / 60), r = s % 60; return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r; }

    function flattenLesen() {
        var out = [];
        LESEN.forEach(function(sec, si) {
            (sec.questions || []).forEach(function(q, qi) {
                out.push({ id: "L_" + si + "_" + qi, part: sec.part, title: sec.passage_title, passage: sec.passage, q: q.q, opts: q.options, ans: q.answer });
            });
        });
        return out;
    }

    function renderIntro() {
        var hist = readLS(MOCK_HIST_KEY, []);
        var histHtml = hist.length
            ? '<div style="margin-top:14px;text-align:left;"><strong style="font-size:13px;color:#3c0811;">Past Exam Attempts (Synced to MAMP):</strong><div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:6px;">' +
              hist.slice(0, 6).map(function(h) {
                  return '<span class="de-pill">' + esc(h.date) + ' · ' + h.total + '/100 (' + esc(h.grade) + ')</span>';
              }).join("") + '</div></div>'
            : '';

        panel.innerHTML =
            '<div class="de-card" style="max-width:860px;margin:0 auto;text-align:center;padding:26px 24px;">' +
                '<span class="de-pill">Official Simulation · Start Deutsch 1 (A1)</span>' +
                '<h2 style="font-family:Georgia,serif;font-size:26px;color:#3c0811;margin:10px 0 8px;">Full Goethe A1 Mock Exam (65 Minutes)</h2>' +
                '<p style="font-size:14px;color:#5c492c;max-width:640px;margin:0 auto 16px;line-height:1.55;">Complete all three written/listening sections under a live <strong>65-minute timer</strong> with transcripts and solutions locked until submission. Score <strong>60 / 100 or higher</strong> to unlock your printable <strong>DeutschAkademie A1 Certificate</strong>.</p>' +
                '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:18px;text-align:left;">' +
                    '<div class="de-card" style="padding:11px;"><strong>1. Hören (20 min)</strong><div style="font-size:12.5px;color:#6b4e24;margin-top:3px;">12 Listening Tasks · 30 Points</div></div>' +
                    '<div class="de-card" style="padding:11px;"><strong>2. Lesen (25 min)</strong><div style="font-size:12.5px;color:#6b4e24;margin-top:3px;">12 Reading Tasks · 40 Points</div></div>' +
                    '<div class="de-card" style="padding:11px;"><strong>3. Schreiben (20 min)</strong><div style="font-size:12.5px;color:#6b4e24;margin-top:3px;">Official E-Mail (~30w) · 30 Points</div></div>' +
                '</div>' +
                '<button type="button" class="de-btn-dark" style="padding:11px 24px;font-size:15px;" onclick="deStartFullMock()">&#9201; Begin 65-Minute Exam</button>' +
                histHtml +
            '</div>';
    }

    window.deStartFullMock = function() {
        clearInterval(mockIv);
        mockRunning = true;
        mockSec = 65 * 60;
        mockAnsH = {};
        mockAnsL = {};
        mockEmailIdx = Math.floor(Math.random() * Math.max(1, EMAILS.length));
        var flatL = flattenLesen();
        var em = EMAILS[mockEmailIdx] || { title: "E-Mail", task: "Write a 30-word German email.", points: [], model: "" };

        var horenHtml = HOREN.map(function(h, i) {
            return '<div class="de-card" style="margin-bottom:10px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
                    '<span class="de-pill">' + esc(h.title) + '</span>' +
                    '<button type="button" class="de-btn-dark" style="padding:5px 11px;font-size:12px;" onclick="examSpeak(' + esc(JSON.stringify(h.audio)) + ')">&#9654; Play Audio</button>' +
                '</div>' +
                '<div style="font-weight:700;font-size:14px;margin-bottom:7px;">' + esc(h.q) + '</div>' +
                '<div class="de-lesen-opts">' +
                    h.opts.map(function(op) {
                        return '<button type="button" class="de-opt-btn" onclick="deMockPickH(' + i + ',' + esc(JSON.stringify(op)) + ',this)">' + esc(op) + '</button>';
                    }).join("") +
                '</div>' +
            '</div>';
        }).join("");

        var lesenHtml = flatL.map(function(l, i) {
            return '<div class="de-card" style="margin-bottom:10px;">' +
                '<span class="de-pill">' + esc(l.part) + '</span>' +
                '<strong style="display:block;margin-top:6px;color:#3c0811;">' + esc(l.title) + '</strong>' +
                '<div class="de-passage-box">' + esc(l.passage) + '</div>' +
                '<div style="font-weight:700;font-size:14px;margin-bottom:7px;">Q' + (i + 1) + ': ' + esc(l.q) + '</div>' +
                '<div class="de-lesen-opts">' +
                    l.opts.map(function(op) {
                        return '<button type="button" class="de-opt-btn" onclick="deMockPickL(' + esc(JSON.stringify(l.id)) + ',' + esc(JSON.stringify(op)) + ',this)">' + esc(op) + '</button>';
                    }).join("") +
                '</div>' +
            '</div>';
        }).join("");

        panel.innerHTML =
            '<div class="de-toolbar-row">' +
                '<div class="de-ctrl-group">' +
                    '<button type="button" class="de-hub-tab active" id="mkStepBtn1" onclick="deMockStep(1)">1. Hören (30 pts)</button>' +
                    '<button type="button" class="de-hub-tab" id="mkStepBtn2" onclick="deMockStep(2)">2. Lesen (40 pts)</button>' +
                    '<button type="button" class="de-hub-tab" id="mkStepBtn3" onclick="deMockStep(3)">3. Schreiben (30 pts)</button>' +
                '</div>' +
                '<div class="de-ctrl-group">' +
                    '<span class="de-pill" id="mkTimerPill" style="background:#3c0811;color:#f7e7c1;font-size:13.5px;">&#9201; 65:00</span>' +
                    '<button type="button" class="de-btn-dark" style="background:#2e5b34;border-color:#1f4124;" onclick="deSubmitFullMock()">&#10003; Submit Official Exam</button>' +
                '</div>' +
            '</div>' +
            '<div id="mkStep1">' + horenHtml + '</div>' +
            '<div id="mkStep2" style="display:none;">' + lesenHtml + '</div>' +
            '<div id="mkStep3" style="display:none;">' +
                '<div class="de-card" style="max-width:760px;margin:0 auto;">' +
                    '<span class="de-pill">Schreiben · 30 Points</span>' +
                    '<h3 style="font-family:Georgia,serif;color:#3c0811;margin:9px 0 6px;">' + esc(em.title) + '</h3>' +
                    '<p style="font-size:14px;font-weight:700;color:#2c1412;margin:0 0 8px;">' + esc(em.task) + '</p>' +
                    '<ul style="margin:0 0 12px 18px;font-size:13.5px;color:#4a351c;line-height:1.5;">' + (em.points || []).map(function(p) { return '<li>' + esc(p) + '</li>'; }).join("") + '</ul>' +
                    '<textarea id="mkEmailInput" class="de-textarea" rows="7" style="width:100%;font-family:Georgia,serif;font-size:15.5px;" placeholder="Write your German email (~30 words) including greeting, all 3 points, and closing..." oninput="deUpdateMockWc()"></textarea>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">' +
                        '<span class="de-pill" id="mkWcPill">Words: 0 / Target ~30</span>' +
                        '<button type="button" class="de-btn-dark" style="background:#2e5b34;border-color:#1f4124;" onclick="deSubmitFullMock()">Finish &amp; Grade Exam &rarr;</button>' +
                    '</div>' +
                '</div>' +
            '</div>';

        mockIv = setInterval(function() {
            if (!mockRunning) return;
            mockSec--;
            var tp = document.getElementById("mkTimerPill");
            if (tp) tp.innerHTML = "&#9201; " + fmtT(Math.max(0, mockSec));
            if (mockSec <= 0) window.deSubmitFullMock();
        }, 1000);
    };

    window.deMockStep = function(n) {
        [1, 2, 3].forEach(function(i) {
            var el = document.getElementById("mkStep" + i);
            var b = document.getElementById("mkStepBtn" + i);
            if (el) el.style.display = (i === n) ? "block" : "none";
            if (b) b.classList.toggle("active", i === n);
        });
    };
    window.deMockPickH = function(idx, val, btn) {
        mockAnsH[idx] = val;
        btn.parentNode.querySelectorAll("button").forEach(function(b) { b.classList.remove("picked"); });
        btn.classList.add("picked");
    };
    window.deMockPickL = function(id, val, btn) {
        mockAnsL[id] = val;
        btn.parentNode.querySelectorAll("button").forEach(function(b) { b.classList.remove("picked"); });
        btn.classList.add("picked");
    };
    window.deUpdateMockWc = function() {
        var txt = (document.getElementById("mkEmailInput").value || "").trim();
        var wc = txt ? txt.split(/\s+/).length : 0;
        var el = document.getElementById("mkWcPill");
        if (el) el.textContent = "Words: " + wc + " / Target ~30";
    };

    window.deSubmitFullMock = function() {
        clearInterval(mockIv);
        mockRunning = false;
        if (typeof stopExamAudio === "function") stopExamAudio();

        var hRight = 0;
        HOREN.forEach(function(h, i) { if (mockAnsH[i] === h.ans) hRight++; });
        var hPts = Math.round((hRight / Math.max(1, HOREN.length)) * 30);

        var flatL = flattenLesen();
        var lRight = 0;
        flatL.forEach(function(l) { if (mockAnsL[l.id] === l.ans) lRight++; });
        var lPts = Math.round((lRight / Math.max(1, flatL.length)) * 40);

        var emailTxt = (document.getElementById("mkEmailInput") && document.getElementById("mkEmailInput").value || "").trim();
        var wc = emailTxt ? emailTxt.split(/\s+/).length : 0;
        var low = emailTxt.toLowerCase();
        var hasGreet = /(sehr geehrte|liebe|lieber|hallo|guten tag)/.test(low);
        var hasClose = /(grüßen|grüße|danke|vielen dank|bis bald)/.test(low);
        var hasContent = wc >= 24;
        var sPts = 0;
        if (wc >= 8) sPts += Math.min(14, Math.round((wc / 28) * 14));
        if (hasGreet) sPts += 6;
        if (hasClose) sPts += 6;
        if (hasContent && /[?]|bitte|möchte|kann|termin|zimmer|zeit|kurs|feier/.test(low)) sPts += 4;
        sPts = Math.min(30, sPts);

        var total = hPts + lPts + sPts;
        var passed = total >= 60;
        var grade = total >= 90 ? "Sehr gut" : (total >= 80 ? "Gut" : (total >= 70 ? "Befriedigend" : (total >= 60 ? "Ausreichend" : "Nicht bestanden")));
        var today = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" });

        var hist = readLS(MOCK_HIST_KEY, []);
        if (!Array.isArray(hist)) hist = [];
        hist.unshift({ date: today, total: total, hPts: hPts, lPts: lPts, sPts: sPts, grade: grade });
        try { localStorage.setItem(MOCK_HIST_KEY, JSON.stringify(hist.slice(0, 20))); } catch (e) {}
        if (window.deLogActivity) window.deLogActivity("drills", 3);

        var em = EMAILS[mockEmailIdx] || { model: "" };
        var certHtml =
            '<div id="deMockCertWrap" style="' + (passed ? 'display:block;' : 'display:none;') + 'max-width:780px;margin:18px auto 0;background:#fffdf7;border:5px double #b88b35;border-radius:8px;padding:28px 30px;text-align:center;color:#2c1412;box-shadow:0 8px 24px rgba(60,8,17,0.14);">' +
                '<div style="font-size:12px;letter-spacing:2.5px;text-transform:uppercase;color:#8a6420;font-weight:700;">DeutschAkademie &middot; Archival Certification</div>' +
                '<h2 style="font-family:Georgia,serif;font-size:30px;color:#3c0811;margin:10px 0 4px;">ZERTIFIKAT &mdash; START DEUTSCH 1 (A1)</h2>' +
                '<div style="width:140px;height:3px;margin:8px auto 16px;background:linear-gradient(90deg,#141414 0% 33%,#c81d25 33% 66%,#e6b333 66% 100%);"></div>' +
                '<p style="font-family:Georgia,serif;font-style:italic;font-size:15px;color:#5c492c;margin:0 0 8px;">This certifies that</p>' +
                '<div style="font-family:Georgia,serif;font-size:32px;font-weight:700;color:#3c0811;letter-spacing:1px;margin:4px 0 10px;">Faisal Rakan</div>' +
                '<p style="font-size:14.5px;color:#4a351c;max-width:560px;margin:0 auto 14px;line-height:1.55;">has successfully completed the full simulated <strong>Goethe Start Deutsch 1 (A1)</strong> examination across Listening (Hören), Reading (Lesen), and Writing (Schreiben).</p>' +
                '<div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin:14px 0 18px;">' +
                    '<span class="de-pill">Score: ' + total + ' / 100</span>' +
                    '<span class="de-pill">Prädikat: ' + esc(grade) + '</span>' +
                    '<span class="de-pill">Date: ' + esc(today) + '</span>' +
                '</div>' +
                '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:22px;padding-top:12px;border-top:1px solid #d4aa52;font-size:12px;color:#6b4e24;">' +
                    '<span>DeutschAkademie Archive</span>' +
                    '<span>CEFR Level A1 · Verified Simulation</span>' +
                '</div>' +
            '</div>';

        panel.innerHTML =
            '<div class="de-card" style="max-width:820px;margin:0 auto;text-align:center;">' +
                '<span class="de-pill" style="background:' + (passed ? '#2e5b34' : '#8c2335') + ';color:#fff;border-color:transparent;">' + (passed ? '✓ BESTANDEN (PASSED)' : 'Keep Practicing (< 60)') + '</span>' +
                '<h2 style="font-family:Georgia,serif;font-size:28px;color:#3c0811;margin:10px 0 4px;">Final Score: ' + total + ' / 100 &mdash; ' + esc(grade) + '</h2>' +
                '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:14px 0;">' +
                    '<div class="de-card" style="padding:10px;"><strong>Hören</strong><div style="font-size:20px;color:#3c0811;font-weight:700;">' + hPts + ' / 30</div><small>' + hRight + '/' + HOREN.length + ' correct</small></div>' +
                    '<div class="de-card" style="padding:10px;"><strong>Lesen</strong><div style="font-size:20px;color:#3c0811;font-weight:700;">' + lPts + ' / 40</div><small>' + lRight + '/' + flatL.length + ' correct</small></div>' +
                    '<div class="de-card" style="padding:10px;"><strong>Schreiben</strong><div style="font-size:20px;color:#3c0811;font-weight:700;">' + sPts + ' / 30</div><small>' + wc + ' words</small></div>' +
                '</div>' +
                '<div style="text-align:left;background:#fdf9f0;border:1px dashed #c99a3e;border-radius:6px;padding:11px 13px;margin-bottom:14px;font-size:13.5px;white-space:pre-line;"><strong>Model Email Reference:</strong>\n' + esc(em.model) + '</div>' +
                '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">' +
                    (passed ? '<button type="button" class="de-btn-dark" onclick="dePrintCertificate()">&#128424; Print / Save Certificate (PDF)</button>' : '<button type="button" class="de-btn-light" onclick="document.getElementById(\'deMockCertWrap\').style.display=\'block\'">Preview Certificate Layout</button>') +
                    '<button type="button" class="de-btn-light" onclick="deStartFullMock()">Retake Full Mock Exam</button>' +
                '</div>' +
            '</div>' +
            certHtml;
    };

    window.dePrintCertificate = function() {
        document.body.classList.add("de-printing-cert");
        window.print();
        setTimeout(function() { document.body.classList.remove("de-printing-cert"); }, 600);
    };

    renderIntro();
})();
