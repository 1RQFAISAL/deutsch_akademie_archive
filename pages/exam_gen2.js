(function() {
    var DUAL_KEY = "de_dual_voice_v1";
    var dualOn = true;
    try {
        var raw = localStorage.getItem(DUAL_KEY);
        if (raw !== null) dualOn = !!JSON.parse(raw);
    } catch (e) {}

    // Build Role B line map from DIALOGUES_DATA so Role A = Katja, Role B = Conrad
    var roleBLines = {};
    (window.DIALOGUES_DATA || []).forEach(function(dlg) {
        (dlg.lines || []).forEach(function(ln) {
            if (ln.who === "B" && ln.de) roleBLines[ln.de.trim()] = true;
        });
    });

    // Add 2-Voice toggle button inside Dialoge toolbar
    var hideBtn = document.getElementById("dlgHideEnBtn");
    if (hideBtn && !document.getElementById("dlgDualVoiceBtn")) {
        var dvBtn = document.createElement("button");
        dvBtn.type = "button";
        dvBtn.id = "dlgDualVoiceBtn";
        dvBtn.className = "de-btn-light";
        dvBtn.title = "Role A = Katja (Female) · Role B = Conrad (Male)";
        function renderDv() {
            dvBtn.textContent = dualOn ? "2 Voices: ON" : "2 Voices: OFF";
            dvBtn.style.background = dualOn ? "#2e5b34" : "";
            dvBtn.style.color = dualOn ? "#fff" : "";
            dvBtn.style.borderColor = dualOn ? "#2e5b34" : "";
        }
        dvBtn.addEventListener("click", function() {
            dualOn = !dualOn;
            try { localStorage.setItem(DUAL_KEY, JSON.stringify(dualOn)); } catch (e) {}
            renderDv();
        });
        renderDv();
        hideBtn.parentNode.insertBefore(dvBtn, hideBtn.nextSibling);
    }

    // Override fetchExamAudio cleanly to apply Dual Voices inside Dialoge while keeping Katja default everywhere else
    var dualCache = {};
    window.fetchExamAudio = function(txt, r) {
        var clean = String(txt || "").trim();
        var dlgPanel = document.getElementById("panelDialoge");
        var inDialoge = dlgPanel && dlgPanel.classList.contains("active");
        var voice = (dualOn && inDialoge && roleBLines[clean]) ? "conrad" : "katja";
        var key = voice + "|" + r.toFixed(1) + "|" + clean;
        if (dualCache[key]) return Promise.resolve(dualCache[key]);
        var url = "speak.php?rate=" + encodeURIComponent(r.toFixed(1)) + "&text=" + encodeURIComponent(clean) + (voice !== "katja" ? ("&voice=" + encodeURIComponent(voice)) : "");
        return fetch(url)
            .then(function(res) { return res.json(); })
            .then(function(d) {
                if (d && d.ok && d.audio_url) { dualCache[key] = d.audio_url; return d.audio_url; }
                return null;
            }).catch(function() { return null; });
    };

    // Append A2/B1 Formal Email Templates into Exam -> Schreiben
    var a2Emails = window.GEN2_A2_EMAILS || [];
    var sel = document.getElementById("emailTaskSelect");
    if (sel && Array.isArray(window.SCHREIBEN_EMAILS) && a2Emails.length) {
        a2Emails.forEach(function(em) {
            var exists = window.SCHREIBEN_EMAILS.some(function(x) { return x.id === em.id; });
            if (!exists) {
                var newIdx = window.SCHREIBEN_EMAILS.length;
                window.SCHREIBEN_EMAILS.push(em);
                var opt = document.createElement("option");
                opt.value = String(newIdx);
                opt.textContent = em.title;
                sel.appendChild(opt);
            }
        });
    }
})();
