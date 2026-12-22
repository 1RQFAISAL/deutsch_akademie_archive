(function() {
    var PD = window.STUDY_POWER_DATA || {};
    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function spk(txt) {
        if (typeof window.studySpeak === "function") window.studySpeak(txt);
        else if (typeof window.deLabSpeak === "function") window.deLabSpeak(txt, 0.7);
    }
    window.dePowerSpeak = spk;

    function highlightVerbs(sentence, v2, endV) {
        var html = esc(sentence);
        if (v2) {
            var re1 = new RegExp("\\b(" + v2.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")\\b");
            html = html.replace(re1, '<span style="background:#3c0811;color:#f7e7c1;padding:1px 6px;border-radius:4px;font-weight:700;">$1</span>');
        }
        if (endV) {
            var re2 = new RegExp("\\b(" + endV.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")\\b(?=[.!?]?$)");
            html = html.replace(re2, '<span style="background:#2e5b34;color:#fff;padding:1px 6px;border-radius:4px;font-weight:700;">$1</span>');
        }
        return html;
    }

    // === TAB 9: SATZ-TRANSFORMER ===
    var trPanel = document.getElementById("panelTransformer");
    if (trPanel && Array.isArray(PD.transformers)) {
        var opts = PD.transformers.map(function(t, i) {
            return '<option value="' + i + '">' + esc(t.label) + '</option>';
        }).join("");

        trPanel.innerHTML =
            '<div class="de-filter-bar">' +
                '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
                    '<strong style="font-family:Georgia,serif;color:#3c0811;">Base Frame:</strong>' +
                    '<select id="deTrSelect" class="de-input" onchange="deRenderTransformer(parseInt(this.value,10))">' + opts + '</select>' +
                '</div>' +
                '<div style="font-size:12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">' +
                    '<span style="background:#3c0811;color:#f7e7c1;padding:2px 8px;border-radius:4px;font-weight:700;">Verb Pos 2 (or Pos 1)</span>' +
                    '<span style="background:#2e5b34;color:#fff;padding:2px 8px;border-radius:4px;font-weight:700;">Satzklammer (End)</span>' +
                '</div>' +
            '</div>' +
            '<div id="deTrSub" style="font-style:italic;color:#6b4e24;font-size:13.5px;margin-bottom:10px;"></div>' +
            '<div id="deTrGrid" class="de-verb-grid"></div>';

        window.deRenderTransformer = function(idx) {
            var item = PD.transformers[idx] || PD.transformers[0];
            if (!item) return;
            document.getElementById("deTrSub").textContent = "Base meaning: " + item.en + " — watch how the German verb bracket shifts across all 6 structures:";
            document.getElementById("deTrGrid").innerHTML = item.forms.map(function(f) {
                return '<div class="de-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:8px;">' +
                    '<div>' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:7px;">' +
                            '<span class="de-type-pill">' + esc(f.tag) + '</span>' +
                            '<button type="button" class="de-spk-mini" onclick="dePowerSpeak(' + esc(JSON.stringify(f.de)) + ')">&#9654;</button>' +
                        '</div>' +
                        '<div style="font-family:Georgia,serif;font-size:18px;line-height:1.6;color:#2c1412;">' + highlightVerbs(f.de, f.v2, f.end) + '</div>' +
                    '</div>' +
                    '<div style="font-size:12.5px;color:#5c492c;border-top:1px dashed rgba(201,154,62,0.55);padding-top:6px;"><strong>Rule:</strong> ' + esc(f.rule) + '</div>' +
                '</div>';
            }).join("");
        };
        window.deRenderTransformer(0);
    }

    // === TAB 10: ALLTAG & A2 BRIDGE ===
    var a2Panel = document.getElementById("panelA2Bridge");
    if (a2Panel) {
        var alltagCards = (PD.alltag || []).map(function(a) {
            return '<div class="de-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:6px;">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">' +
                    '<strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;">' + esc(a.de) + '</strong>' +
                    '<button type="button" class="de-spk-mini" onclick="dePowerSpeak(' + esc(JSON.stringify(a.de)) + ')">&#9654;</button>' +
                '</div>' +
                '<div style="font-size:13.5px;font-weight:700;color:#2e5b34;">' + esc(a.en) + '</div>' +
                '<div style="font-size:12.5px;color:#5c492c;">' + esc(a.use) + '</div>' +
            '</div>';
        }).join("");

        var partRows = (PD.particles || []).map(function(p) {
            return '<tr>' +
                '<td><strong>' + esc(p.word) + '</strong><br><small>' + esc(p.vibe) + '</small></td>' +
                '<td>' + esc(p.plain) + '</td>' +
                '<td><strong>' + esc(p.native) + '</strong><br><small>' + esc(p.en) + '</small></td>' +
                '<td><button type="button" class="de-spk-mini" onclick="dePowerSpeak(' + esc(JSON.stringify(p.native)) + ')">&#9654;</button></td>' +
            '</tr>';
        }).join("");

        var br = PD.a2_bridge || {};
        var connRows = (br.connectors || []).map(function(c) {
            return '<div class="de-gram-ex-row"><div><strong>' + esc(c.conn) + ':</strong> ' + esc(c.ex) + '<div style="font-size:12px;color:#6b4e24;">' + esc(c.en) + '</div></div><button type="button" class="de-spk-mini" onclick="dePowerSpeak(' + esc(JSON.stringify(c.ex)) + ')">&#9654;</button></div>';
        }).join("");

        var mpRows = (br.modal_past || []).map(function(m) {
            return '<tr><td><strong>' + esc(m.inf) + '</strong></td><td class="de-gram-hi">' + esc(m.ich) + '</td><td>' + esc(m.du) + '</td><td>' + esc(m.wir) + '</td><td><button type="button" class="de-spk-mini" style="height:24px;" onclick="dePowerSpeak(' + esc(JSON.stringify(m.ex)) + ')">&#9654;</button></td></tr>';
        }).join("");

        var refRows = (br.reflexive || []).map(function(r) {
            return '<div class="de-gram-ex-row"><div><strong>' + esc(r.verb) + ':</strong> ' + esc(r.ex) + '<div style="font-size:12px;color:#6b4e24;">' + esc(r.en) + '</div></div><button type="button" class="de-spk-mini" onclick="dePowerSpeak(' + esc(JSON.stringify(r.ex)) + ')">&#9654;</button></div>';
        }).join("");

        var cmpRows = (br.comparatives || []).map(function(c) {
            return '<tr><td><strong>' + esc(c.base) + '</strong></td><td class="de-gram-hi">' + esc(c.comp) + '</td><td>' + esc(c.sup) + '</td><td><button type="button" class="de-spk-mini" style="height:24px;" onclick="dePowerSpeak(' + esc(JSON.stringify(c.ex)) + ')">&#9654;</button></td></tr>';
        }).join("");

        a2Panel.innerHTML =
            '<h2 class="de-sec-heading"><span>Everyday Street German (Alltag Reactions)</span><span class="de-sec-note">Sound natural from Day 1</span></h2>' +
            '<div class="de-vocab-grid" style="margin-bottom:16px;">' + alltagCards + '</div>' +
            '<h2 class="de-sec-heading"><span>Magic Flavor Words (Modalpartikeln)</span><span class="de-sec-note">How Germans soften tone &amp; show warmth</span></h2>' +
            '<div class="de-card" style="margin-bottom:16px;"><table class="de-gram-table"><tr><th>Particle</th><th>Textbook</th><th>Natural German</th><th>Audio</th></tr>' + partRows + '</table></div>' +
            '<h2 class="de-sec-heading"><span>A2 Grammar Bridge (Your Next Milestone)</span><span class="de-sec-note">4 core upgrades beyond A1</span></h2>' +
            '<div class="de-gram-grid">' +
                '<div class="de-card"><strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;">1. Verb-Kicker Connectors (weil, dass, wenn, obwohl)</strong>' + connRows + '</div>' +
                '<div class="de-card"><strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;">2. Präteritum (sein, haben &amp; Modal Verbs)</strong><table class="de-gram-table"><tr><th>Verb</th><th>ich/er</th><th>du</th><th>wir/sie</th><th>Ex</th></tr>' + mpRows + '</table></div>' +
                '<div class="de-card"><strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;">3. Reflexive Verbs (ich mich · du dich · er sich)</strong>' + refRows + '</div>' +
                '<div class="de-card"><strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;">4. Comparatives &amp; Superlatives (★ = Irregular)</strong><table class="de-gram-table"><tr><th>Base</th><th>Comparative</th><th>Superlative</th><th>Ex</th></tr>' + cmpRows + '</table></div>' +
            '</div>';
    }
})();
