(function() {
    var mp = document.getElementById("panelMistakes");
    if (!mp || document.getElementById("deMistakeDoctorBox")) return;
    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function readLS(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
    function speakDe(txt) {
        if (typeof pracSpeak === "function") { pracSpeak(txt, 0.85); return; }
        fetch("speak.php?rate=0.85&text=" + encodeURIComponent(txt)).then(function(r) { return r.json(); }).then(function(d) {
            if (d && d.ok && d.audio_url) new Audio(d.audio_url).play().catch(function() {});
        });
    }

    var box = document.createElement("div");
    box.id = "deMistakeDoctorBox";
    box.style.cssText = "background:#fdf9f0;border:2px solid #c99a3e;border-radius:9px;padding:14px 16px;margin-bottom:16px;";
    box.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">' +
            '<div><strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;">&#129658; Smart Mistake Doctor (A1 / A2)</strong>' +
            '<div style="font-size:12.5px;color:#6b4e24;">Analyzes your logged Mistakes + struggling SRS cards and builds a custom 6-question repair drill.</div></div>' +
            '<div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">' +
                '<select id="docLvlSel" class="de-select"><option value="A1">A1 Diagnosis</option><option value="A2">A2 Diagnosis</option></select>' +
                '<button type="button" class="de-btn-dark" id="docRunBtn">&#10022; Diagnose &amp; Build 6Q Repair</button>' +
            '</div>' +
        '</div>' +
        '<div id="docOutput" style="margin-top:12px;"></div>';
    mp.insertBefore(box, mp.firstChild);

    document.getElementById("docRunBtn").onclick = function() {
        var btn = this; btn.disabled = true;
        var out = document.getElementById("docOutput");
        var mistakes = readLS("de_mistakes_v1", []);
        var srs = readLS("de_srs_progress_v1", {});
        var weakVocab = Object.keys(srs || {}).filter(function(k) { return srs[k] && (srs[k].lapses > 0 || (srs[k].intervalDays || 0) <= 1); }).slice(0, 12);
        out.innerHTML = '<div style="font-size:13.5px;color:#7a6238;padding:10px 0;"><strong>&#129658; Diagnosing your weak spots &amp; generating custom 6Q drill...</strong></div>';

        fetch("gen5_ai_api.php?action=mistake_doctor", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mistakes: mistakes, weak_vocab: weakVocab, level: document.getElementById("docLvlSel").value })
        }).then(function(r) { return r.json(); }).then(function(d) {
            btn.disabled = false;
            if (!d || !d.ok || !d.diagnosis) {
                out.innerHTML = '<div style="color:#8c2335;font-weight:700;">&#9888; ' + esc((d && d.error) || "Diagnosis failed") + '</div>';
                return;
            }
            var D = d.diagnosis;
            var spotsHtml = (D.weak_spots || []).map(function(s, i) {
                return '<div style="background:#fffdf8;border:1px solid #d4aa52;border-left:4px solid #8c2335;border-radius:6px;padding:9px 11px;">' +
                    '<strong style="color:#3c0811;">#' + (i + 1) + ' ' + esc(s.pattern) + '</strong>' +
                    '<div style="font-size:12.5px;color:#4a3319;margin:3px 0;">' + esc(s.rule_en) + '</div>' +
                    '<div style="font-family:Georgia,serif;font-size:13px;color:#266039;font-weight:700;">&ldquo;' + esc(s.tip_de) + '&rdquo;</div>' +
                '</div>';
            }).join("");

            var drill = D.drill || [];
            var di = 0, dScore = 0;
            out.innerHTML =
                '<div style="font-family:Georgia,serif;font-size:16.5px;font-weight:700;color:#3c0811;margin-bottom:8px;">' + esc(D.headline) + '</div>' +
                '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-bottom:14px;">' + spotsHtml + '</div>' +
                '<div id="docDrillStage" class="de-stage-card" style="margin:0;"></div>';

            function renderDrill() {
                var stg = document.getElementById("docDrillStage");
                if (di >= drill.length) {
                    stg.innerHTML = '<div style="text-align:center;padding:14px;"><strong style="font-family:Georgia,serif;font-size:20px;color:#266039;">&#10003; Repair Session Complete: ' + dScore + ' / ' + drill.length + '</strong></div>';
                    if (window.deLogActivity) window.deLogActivity("drills", dScore);
                    return;
                }
                var q = drill[di];
                stg.innerHTML =
                    '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><span class="de-stat-pill">Repair Q ' + (di + 1) + ' / ' + drill.length + ' · ' + esc(q.tag) + '</span><span class="de-stat-pill">Score: ' + dScore + '</span></div>' +
                    '<div style="font-family:Georgia,serif;font-size:19px;font-weight:700;color:#3c0811;margin-bottom:10px;">' + esc(q.q) + '</div>' +
                    '<div class="de-quiz-options">' + (q.opts || []).map(function(op) { return '<button type="button" class="de-quiz-opt" data-do="' + esc(op) + '">' + esc(op) + '</button>'; }).join("") + '</div>' +
                    '<div id="docDFb" class="de-feedback-box"></div>' +
                    '<div style="text-align:center;margin-top:10px;"><button type="button" class="de-btn-dark" id="docNextBtn" style="display:none;">Next &rarr;</button></div>';
                stg.querySelectorAll("[data-do]").forEach(function(b) {
                    b.onclick = function() {
                        var ok = b.getAttribute("data-do") === q.ans;
                        if (ok) dScore++;
                        stg.querySelectorAll("[data-do]").forEach(function(x) { x.disabled = true; if (x.getAttribute("data-do") === q.ans) x.classList.add("correct"); else if (x === b && !ok) x.classList.add("wrong"); });
                        var fb = document.getElementById("docDFb");
                        fb.innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Fixed!</strong> ' : '<strong style="color:#a31628;">&#10007; Answer: ' + esc(q.ans) + '</strong> — ') + esc(q.exp);
                        fb.classList.add("shown");
                        document.getElementById("docNextBtn").style.display = "inline-flex";
                        if (q.full_de) speakDe(q.full_de);
                    };
                });
                document.getElementById("docNextBtn").onclick = function() { di++; renderDrill(); };
            }
            renderDrill();
        }).catch(function() { btn.disabled = false; out.innerHTML = '<div style="color:#8c2335;">Network error.</div>'; });
    };
})();
