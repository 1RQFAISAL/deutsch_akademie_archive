(function() {
    var CUSTOM_KEY = "de_custom_vocab_v1";
    var vaultItems = [];
    var favOnly = false;
    var curEntry = null;
    var curKey = "";
    var lxAudio = new Audio();
    var lxSeq = 0;

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function readLS(k, fb) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
    function writeLS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

    function speak(txt, rate) {
        var clean = String(txt || "").trim();
        if (!clean) return;
        var r = typeof rate === "number" ? rate : 1.0;
        lxSeq++;
        var seq = lxSeq;
        fetch("speak.php?rate=" + encodeURIComponent(r.toFixed(1)) + "&text=" + encodeURIComponent(clean))
            .then(function(res) { return res.json(); })
            .then(function(d) {
                if (seq !== lxSeq || !d || !d.ok || !d.audio_url) return;
                lxAudio.src = d.audio_url;
                lxAudio.play().catch(function() {});
            }).catch(function() {});
    }

    function setHeroMode(mode) {
        var isCmp = (mode === "compare");
        document.getElementById("lxTabLookup").classList.toggle("active", !isCmp);
        document.getElementById("lxTabCompare").classList.toggle("active", isCmp);
        document.getElementById("lxSearchForm").style.setProperty("display", isCmp ? "none" : "flex", "important");
        document.getElementById("lxSamplesLookup").style.display = isCmp ? "none" : "flex";
        document.getElementById("lxCompareForm").style.setProperty("display", isCmp ? "flex" : "none", "important");
        document.getElementById("lxSamplesCompare").style.display = isCmp ? "flex" : "none";
    }

    document.addEventListener("click", function(e) {
        var delBtn = e.target.closest("[data-lx-del]");
        if (delBtn) {
            e.stopPropagation();
            var dk = delBtn.getAttribute("data-lx-del");
            fetch("dict_api.php?action=delete", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ key: dk })
            }).then(function() { loadVault(); });
            return;
        }
        var cmpBtn = e.target.closest("[data-lx-cmp]");
        if (cmpBtn) {
            e.stopPropagation();
            var pair = (cmpBtn.getAttribute("data-lx-cmp") || "").split("||");
            if (pair.length === 2) {
                setHeroMode("compare");
                document.getElementById("lxCmp1").value = pair[0];
                document.getElementById("lxCmp2").value = pair[1];
                compareWords(pair[0], pair[1], false);
            }
            return;
        }
        var jmp = e.target.closest("[data-lx-jump]");
        if (jmp) {
            var target = document.getElementById(jmp.getAttribute("data-lx-jump"));
            if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
            return;
        }
        var sp = e.target.closest("[data-lx-spk]");
        if (sp) {
            speak(sp.getAttribute("data-lx-spk"), parseFloat(sp.getAttribute("data-lx-rate") || "1.0"));
            return;
        }
        var qBtn = e.target.closest("[data-lxq]");
        if (qBtn) {
            var q = qBtn.getAttribute("data-lxq");
            setHeroMode("lookup");
            document.getElementById("lxSearchInp").value = q;
            lookupWord(q, false);
        }
    });

    function getFilteredVault() {
        var q = (document.getElementById("lxVaultFilter").value || "").trim().toLowerCase();
        var lvl = document.getElementById("lxLvlFilter").value;
        return vaultItems.filter(function(it) {
            if (favOnly && !it.fav) return false;
            if (lvl !== "ALL" && it.cefr !== lvl) return false;
            if (!q) return true;
            return (it.lemma + " " + it.article + " " + it.en + " " + it.ar + " " + it.pos).toLowerCase().indexOf(q) !== -1;
        });
    }

    function loadVault() {
        fetch("dict_api.php?action=list")
            .then(function(r) { return r.json(); })
            .then(function(d) {
                if (d && d.ok) {
                    vaultItems = d.items || [];
                    document.getElementById("lxVaultCount").textContent = String(vaultItems.length);
                    renderVault();
                }
            }).catch(function() {});
    }

    function renderVault() {
        var box = document.getElementById("lxVaultList");
        var list = getFilteredVault();
        if (!list.length) {
            box.innerHTML = '<div style="text-align:center;font-size:12.5px;color:#7a6238;padding:16px 6px;">No cached words match your filter yet.</div>';
            return;
        }
        box.innerHTML = list.map(function(it) {
            var art = it.article ? ('<span class="lx-badge lx-art-' + esc(it.article) + '" style="font-size:10px;padding:1px 6px;">' + esc(it.article) + '</span> ') : '';
            return '<div class="lx-vault-item" style="display:block;" data-lxq="' + esc(it.lemma) + '">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                    '<div style="font-family:Georgia,serif;font-weight:700;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;">' + (it.fav ? '&#9733; ' : '') + art + esc(it.lemma) + '</div>' +
                    '<div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">' +
                        '<span class="lx-badge lx-cefr-' + esc(it.cefr || "A1") + '" style="font-size:10px;padding:1px 7px;">' + esc(it.cefr || "—") + '</span>' +
                        '<button type="button" class="lx-vault-del" data-lx-del="' + esc(it.key) + '" title="Remove from vault">&times;</button>' +
                    '</div>' +
                '</div>' +
                (it.en ? ('<div class="lx-en-only" style="font-size:11.5px;color:#6b4e24;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">' + esc(it.en) + '</div>') : '') +
                (it.ar ? ('<div class="lx-ar lx-ar-only" style="font-size:12px;color:#5c492c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px;">' + esc(it.ar) + '</div>') : '') +
            '</div>';
        }).join("");
    }

    function lookupWord(query, force) {
        var q = String(query || "").trim();
        if (!q) return;
        var area = document.getElementById("lxResultArea");
        var btn = document.getElementById("lxSearchBtn");
        btn.disabled = true;
        area.innerHTML = '<div class="lx-card" style="text-align:center;padding:34px 20px;"><div style="font-family:Georgia,serif;font-size:20px;font-weight:700;">Analyzing &ldquo;' + esc(q) + '&rdquo; across German, English &amp; Arabic...</div><div style="font-size:13px;color:#7a6238;margin-top:6px;">Fetching definitions, etymology, word parts, morphology, collocations &amp; CEFR level (A1&ndash;C2)</div></div>';

        fetch("dict_api.php?action=lookup", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: q, force: !!force })
        }).then(function(r) { return r.json(); }).then(function(d) {
            btn.disabled = false;
            if (!d || !d.ok || !d.entry) {
                area.innerHTML = '<div class="lx-card" style="border-color:#8c2335;"><strong style="color:#8c2335;">&#9888; ' + esc((d && d.error) || "Lookup failed.") + '</strong></div>';
                return;
            }
            curEntry = d.entry;
            curKey = d.key || "";
            renderEntry(d.entry, !!d.cached);
            loadVault();
        }).catch(function() {
            btn.disabled = false;
            area.innerHTML = '<div class="lx-card" style="border-color:#8c2335;"><strong style="color:#8c2335;">&#9888; Network error contacting php/dict_api.php</strong></div>';
        });
    }

    function compareWords(w1, w2, force) {
        w1 = String(w1 || "").trim();
        w2 = String(w2 || "").trim();
        if (!w1 || !w2) return;
        var area = document.getElementById("lxResultArea");
        var btn = document.getElementById("lxCmpBtn");
        btn.disabled = true;
        area.innerHTML = '<div class="lx-card" style="text-align:center;padding:34px 20px;"><div style="font-family:Georgia,serif;font-size:20px;font-weight:700;">Comparing &ldquo;' + esc(w1) + '&rdquo; vs. &ldquo;' + esc(w2) + '&rdquo;...</div><div style="font-size:13px;color:#7a6238;margin-top:6px;">Building trilingual nuance table, grammar differences &amp; contrasted examples</div></div>';

        fetch("dict_api.php?action=compare", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ word1: w1, word2: w2, force: !!force })
        }).then(function(r) { return r.json(); }).then(function(d) {
            btn.disabled = false;
            if (!d || !d.ok || !d.comparison) {
                area.innerHTML = '<div class="lx-card" style="border-color:#8c2335;"><strong style="color:#8c2335;">&#9888; ' + esc((d && d.error) || "Comparison failed.") + '</strong></div>';
                return;
            }
            renderComparison(d.comparison, !!d.cached, w1, w2);
        }).catch(function() {
            btn.disabled = false;
            area.innerHTML = '<div class="lx-card" style="border-color:#8c2335;"><strong style="color:#8c2335;">&#9888; Network error contacting compare API</strong></div>';
        });
    }

    function renderComparison(c, isCached, raw1, raw2) {
        var area = document.getElementById("lxResultArea");
        var w1 = c.word1 || {}, w2 = c.word2 || {};
        function sideCard(w) {
            return '<div class="lx-tr-box">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">' +
                    '<button type="button" class="lx-chip" style="font-family:Georgia,serif;font-size:16px;" data-lxq="' + esc(w.de) + '">' + esc(w.de) + '</button>' +
                    '<div style="display:flex;gap:5px;align-items:center;">' +
                        '<span class="lx-badge lx-cefr-' + esc((w.cefr || "A1").slice(0,2)) + '">' + esc(w.cefr || "") + '</span>' +
                        '<button type="button" class="lx-btn light mini" data-lx-spk="' + esc(w.de) + '" data-lx-rate="0.9">&#9654;</button>' +
                    '</div>' +
                '</div>' +
                '<div style="font-size:12px;color:#7a6238;margin-top:4px;">' + esc(w.pos || "") + (w.ipa ? (' &middot; IPA ' + esc(w.ipa)) : '') + '</div>' +
                '<div class="lx-en-only" style="font-size:14px;font-weight:700;margin-top:5px;">' + esc(w.en) + '</div>' +
                '<div class="lx-ar lx-ar-only" style="font-size:14.5px;font-weight:700;margin-top:3px;">' + esc(w.ar) + '</div>' +
            '</div>';
        }
        var rowsHtml = (c.rows || []).map(function(r) {
            return '<tr><td><strong>' + esc(r.aspect) + '</strong></td><td>' + esc(r.w1) + '</td><td>' + esc(r.w2) + '</td></tr>';
        }).join("");
        var exHtml = (c.contrasted_examples || []).map(function(ex) {
            return '<div class="lx-ex-row">' +
                '<div style="font-size:12px;font-weight:800;color:#7a6238;margin-bottom:6px;text-transform:uppercase;">' + esc(ex.context) + '</div>' +
                '<div class="lx-cmp-grid" style="margin-top:0;">' +
                    '<div style="background:#fffdf8;border:1px solid #dcc07e;border-radius:6px;padding:8px 10px;display:flex;justify-content:space-between;gap:6px;align-items:center;"><span style="font-family:Georgia,serif;font-weight:700;font-size:14.5px;">' + esc(ex.de1) + '</span><button type="button" class="lx-btn light mini" data-lx-spk="' + esc(ex.de1) + '" data-lx-rate="0.9">&#9654;</button></div>' +
                    '<div style="background:#fffdf8;border:1px solid #dcc07e;border-radius:6px;padding:8px 10px;display:flex;justify-content:space-between;gap:6px;align-items:center;"><span style="font-family:Georgia,serif;font-weight:700;font-size:14.5px;">' + esc(ex.de2) + '</span><button type="button" class="lx-btn light mini" data-lx-spk="' + esc(ex.de2) + '" data-lx-rate="0.9">&#9654;</button></div>' +
                '</div>' +
                (ex.note_en ? ('<div class="lx-en-only" style="font-size:12.5px;color:#5c492c;margin-top:6px;">' + esc(ex.note_en) + '</div>') : '') +
                (ex.note_ar ? ('<div class="lx-ar lx-ar-only" style="font-size:13px;color:#5c492c;margin-top:2px;">' + esc(ex.note_ar) + '</div>') : '') +
            '</div>';
        }).join("");

        area.innerHTML =
            '<div class="lx-card">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">' +
                    '<h2 style="font-family:Georgia,serif;font-size:22px;color:#3c0811;margin:0;">&#9878; ' + esc(w1.de) + ' <span style="color:#7a6238;font-size:16px;">vs.</span> ' + esc(w2.de) + '</h2>' +
                    '<div style="display:flex;gap:6px;align-items:center;"><span class="lx-meta-pill">' + (isCached ? '&#9889; Cached' : '&#10022; Saved') + '</span><button type="button" class="lx-btn light mini" id="lxCmpRefreshBtn">&#8635;</button></div>' +
                '</div>' +
                '<div class="lx-cmp-grid">' + sideCard(w1) + sideCard(w2) + '</div>' +
                '<div style="margin-top:12px;padding:11px 13px;background:#fdf9f0;border:1.5px solid #c99a3e;border-radius:7px;">' +
                    '<div class="lx-en-only" style="font-size:14px;margin-bottom:5px;"><strong>Core Difference:</strong> ' + esc(c.verdict_en) + '</div>' +
                    '<div class="lx-ar lx-ar-only" style="font-size:14.5px;"><strong>الفرق الجوهري:</strong> ' + esc(c.verdict_ar) + '</div>' +
                '</div>' +
            '</div>' +
            '<div class="lx-card"><h2 class="lx-sec-h"><span>Side-by-Side Breakdown</span></h2>' +
                '<table class="lx-table"><tr><th>Aspect</th><th>' + esc(w1.de) + '</th><th>' + esc(w2.de) + '</th></tr>' + rowsHtml + '</table>' +
                '<div class="lx-cmp-grid" style="margin-top:12px;">' +
                    '<div class="lx-sense" style="margin:0;"><strong>Use ' + esc(w1.de) + ' when:</strong><div class="lx-en-only" style="font-size:13px;margin-top:4px;">' + esc(c.when_w1_en) + '</div><div class="lx-ar lx-ar-only" style="font-size:13.5px;margin-top:3px;">' + esc(c.when_w1_ar) + '</div></div>' +
                    '<div class="lx-sense" style="margin:0;border-left-color:#c99a3e;"><strong>Use ' + esc(w2.de) + ' when:</strong><div class="lx-en-only" style="font-size:13px;margin-top:4px;">' + esc(c.when_w2_en) + '</div><div class="lx-ar lx-ar-only" style="font-size:13.5px;margin-top:3px;">' + esc(c.when_w2_ar) + '</div></div>' +
                '</div>' +
            '</div>' +
            '<div class="lx-card"><h2 class="lx-sec-h"><span>Contrasted Context Examples</span></h2>' + exHtml +
                ((c.common_mistake_en || c.common_mistake_ar) ? (
                    '<div style="margin-top:10px;padding:10px 12px;background:#fdeef0;border:1px solid #d48996;border-radius:6px;">' +
                        '<div class="lx-en-only" style="font-size:13px;"><strong>Watch Out:</strong> ' + esc(c.common_mistake_en) + '</div>' +
                        '<div class="lx-ar lx-ar-only" style="font-size:13.5px;margin-top:3px;"><strong>تنبيه شائع:</strong> ' + esc(c.common_mistake_ar) + '</div>' +
                    '</div>'
                ) : '') +
            '</div>';

        document.getElementById("lxCmpRefreshBtn").onclick = function() { compareWords(raw1, raw2, true); };
    }

    function startVaultQuiz() {
        var pool = getFilteredVault().slice().sort(function() { return Math.random() - 0.5; });
        var area = document.getElementById("lxResultArea");
        if (!pool.length) {
            area.innerHTML = '<div class="lx-card" style="text-align:center;padding:28px;"><strong>Your Saved Vault is empty!</strong> Look up a few words first to quiz yourself.</div>';
            return;
        }
        var qi = 0, score = 0, answered = false, useMcq = pool.length >= 4;
        function renderQ() {
            if (qi >= pool.length) {
                var pct = Math.round((score / pool.length) * 100);
                area.innerHTML = '<div class="lx-card" style="text-align:center;padding:32px 20px;">' +
                    '<div style="font-family:Georgia,serif;font-size:24px;font-weight:700;color:#3c0811;">Vault Quiz Complete!</div>' +
                    '<div style="font-size:18px;font-weight:700;color:#266039;margin:10px 0;">Score: ' + score + ' / ' + pool.length + ' (' + pct + '%)</div>' +
                    '<div style="display:flex;justify-content:center;gap:8px;margin-top:14px;"><button type="button" class="lx-btn" id="lxQAgainBtn">&#8635; Quiz Again</button></div>' +
                '</div>';
                document.getElementById("lxQAgainBtn").onclick = startVaultQuiz;
                if (window.deLogActivity) window.deLogActivity("vocab", Math.min(5, score));
                return;
            }
            answered = false;
            var cur = pool[qi];
            var fullDe = (cur.article ? (cur.article + " ") : "") + cur.lemma;
            var bodyHtml = "";
            if (useMcq) {
                var distractors = pool.filter(function(x) { return x.key !== cur.key; }).sort(function() { return Math.random() - 0.5; }).slice(0, 3);
                var opts = [cur].concat(distractors).sort(function() { return Math.random() - 0.5; });
                bodyHtml = '<div id="lxQOpts" style="display:flex;flex-direction:column;gap:8px;margin-top:14px;">' +
                    opts.map(function(o) {
                        return '<button type="button" class="lx-quiz-opt" data-qkey="' + esc(o.key) + '">' +
                            '<div class="lx-en-only" style="font-weight:700;">' + esc(o.en || "—") + '</div>' +
                            '<div class="lx-ar lx-ar-only" style="font-size:14px;margin-top:2px;">' + esc(o.ar || "") + '</div>' +
                        '</button>';
                    }).join("") +
                '</div>';
            } else {
                bodyHtml =
                    '<div id="lxQRevealBox" style="display:none;margin-top:14px;padding:12px;background:#fdf9f0;border:1.5px solid #c99a3e;border-radius:7px;">' +
                        '<div class="lx-en-only" style="font-size:16px;font-weight:700;">' + esc(cur.en) + '</div>' +
                        '<div class="lx-ar lx-ar-only" style="font-size:17px;font-weight:700;margin-top:4px;">' + esc(cur.ar) + '</div>' +
                        (cur.ex ? ('<div style="font-family:Georgia,serif;font-size:13.5px;color:#6b4e24;margin-top:6px;">&ldquo;' + esc(cur.ex) + '&rdquo;</div>') : '') +
                    '</div>' +
                    '<div style="display:flex;justify-content:center;gap:8px;margin-top:14px;" id="lxQFlashBtns">' +
                        '<button type="button" class="lx-btn" id="lxQRevealBtn">Show Meaning</button>' +
                    '</div>' +
                    '<div style="font-size:12px;color:#7a6238;text-align:center;margin-top:10px;">Tip: Save 4+ words in your Vault to unlock automatic Multiple-Choice mode!</div>';
            }

            area.innerHTML =
                '<div class="lx-card">' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">' +
                        '<strong style="font-family:Georgia,serif;color:#3c0811;">&#127919; Vault Review Quiz (' + (qi + 1) + ' / ' + pool.length + ')</strong>' +
                        '<span class="lx-meta-pill">Score: ' + score + '</span>' +
                    '</div>' +
                    '<div style="text-align:center;padding:14px 8px;">' +
                        '<span class="lx-badge lx-cefr-' + esc((cur.cefr || "A1").slice(0,2)) + '">' + esc(cur.cefr || "") + '</span> ' +
                        '<span class="lx-meta-pill">' + esc(cur.pos || "") + '</span>' +
                        '<div style="font-family:Georgia,serif;font-size:30px;font-weight:700;color:#3c0811;margin:10px 0 8px;">' + esc(fullDe) + '</div>' +
                        '<button type="button" class="lx-btn light mini" data-lx-spk="' + esc(fullDe) + '" data-lx-rate="0.9">&#9654; Listen</button>' +
                    '</div>' +
                    bodyHtml +
                    '<div style="display:flex;justify-content:center;gap:8px;margin-top:14px;"><button type="button" class="lx-btn" id="lxQNextBtn" style="display:none;">Next Word &rarr;</button><button type="button" class="lx-btn light" data-lxq="' + esc(cur.lemma) + '" style="display:none;" id="lxQInspectBtn">Inspect Full Entry</button></div>' +
                '</div>';

            speak(fullDe, 0.9);
            if (useMcq) {
                area.querySelectorAll("#lxQOpts .lx-quiz-opt").forEach(function(b) {
                    b.onclick = function() {
                        if (answered) return;
                        answered = true;
                        var ok = b.getAttribute("data-qkey") === cur.key;
                        if (ok) score++;
                        area.querySelectorAll("#lxQOpts .lx-quiz-opt").forEach(function(x) {
                            x.disabled = true;
                            if (x.getAttribute("data-qkey") === cur.key) x.classList.add("ok");
                            else if (x === b && !ok) x.classList.add("bad");
                        });
                        document.getElementById("lxQNextBtn").style.display = "inline-block";
                        document.getElementById("lxQInspectBtn").style.display = "inline-block";
                    };
                });
            } else {
                document.getElementById("lxQRevealBtn").onclick = function() {
                    document.getElementById("lxQRevealBox").style.display = "block";
                    document.getElementById("lxQFlashBtns").innerHTML =
                        '<button type="button" class="lx-btn" style="background:#266039;border-color:#266039;" id="lxQKnewBtn">&#10003; I Knew It</button>' +
                        '<button type="button" class="lx-btn light" id="lxQMissBtn">&#10007; Review Again</button>';
                    document.getElementById("lxQKnewBtn").onclick = function() { score++; qi++; renderQ(); };
                    document.getElementById("lxQMissBtn").onclick = function() { qi++; renderQ(); };
                };
            }
            document.getElementById("lxQNextBtn").onclick = function() { qi++; renderQ(); };
        }
        renderQ();
    }

    function renderEntry(e, isCached) {
        var area = document.getElementById("lxResultArea");
        var lemma = e.lemma || "";
        var fullHead = (e.article ? (e.article + " ") : "") + lemma;
        var artBadge = e.article ? ('<span class="lx-badge lx-art-' + esc(e.article) + '" style="font-size:14px;vertical-align:middle;margin-right:6px;">' + esc(e.article) + '</span>') : '';
        var cefr = e.cefr || "A1";

        var otherHtml = "";
        if (Array.isArray(e.other_matches) && e.other_matches.length) {
            otherHtml = '<div style="margin-top:10px;padding-top:9px;border-top:1px dashed rgba(201,154,62,0.6);display:flex;flex-wrap:wrap;gap:6px;align-items:center;">' +
                '<span style="font-size:12px;font-weight:700;color:#7a6238;">Other German equivalents:</span>' +
                e.other_matches.map(function(m) {
                    return '<span style="display:inline-flex;gap:3px;align-items:center;">' +
                        '<button type="button" class="lx-chip" data-lxq="' + esc(m.de) + '">' + esc(m.de) + ' <span style="opacity:0.75;font-weight:400;">(' + esc(m.cefr || m.pos || "") + ' · ' + esc(m.en || m.ar || "") + ')</span></button>' +
                        '<button type="button" class="lx-chip" style="padding:3px 7px;" title="Compare with ' + esc(lemma) + '" data-lx-cmp="' + esc(lemma + '||' + m.de) + '">&#9878;</button>' +
                    '</span>';
                }).join("") +
            '</div>';
        }

        var sensesHtml = (e.senses || []).map(function(s, i) {
            return '<div class="lx-sense">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:5px;">' +
                    '<strong style="color:#3c0811;">Sense ' + (i + 1) + (s.domain ? (' &middot; ' + esc(s.domain)) : '') + '</strong>' +
                    (s.example_de ? ('<button type="button" class="lx-btn light mini" data-lx-spk="' + esc(s.example_de) + '" data-lx-rate="0.9">&#9654; Example</button>') : '') +
                '</div>' +
                (s.de_def ? ('<div style="font-family:Georgia,serif;font-size:15px;margin-bottom:4px;"><strong>DE:</strong> ' + esc(s.de_def) + '</div>') : '') +
                (s.en_def ? ('<div class="lx-en-only" style="font-size:13.5px;margin-bottom:4px;"><strong>EN:</strong> ' + esc(s.en_def) + '</div>') : '') +
                (s.ar_def ? ('<div class="lx-ar lx-ar-only" style="font-size:14px;margin-bottom:6px;"><strong>AR:</strong> ' + esc(s.ar_def) + '</div>') : '') +
                (s.example_de ? (
                    '<div style="margin-top:6px;padding-top:6px;border-top:1px dashed rgba(201,154,62,0.5);font-size:13.5px;">' +
                        '<div style="font-family:Georgia,serif;font-weight:700;">&ldquo;' + esc(s.example_de) + '&rdquo;</div>' +
                        (s.example_en ? ('<div class="lx-en-only" style="color:#5c492c;font-size:12.5px;">' + esc(s.example_en) + '</div>') : '') +
                        (s.example_ar ? ('<div class="lx-ar lx-ar-only" style="color:#5c492c;font-size:13px;">' + esc(s.example_ar) + '</div>') : '') +
                    '</div>'
                ) : '') +
            '</div>';
        }).join("");

        var m = e.morphology || {};
        var morphBody = '';
        if (m.summary) morphBody += '<div style="font-size:13.5px;margin-bottom:6px;"><strong>Overview:</strong> ' + esc(m.summary) + '</div>';
        if (m.grammar_gov) morphBody += '<div style="font-size:13.5px;margin-bottom:8px;color:#7a4b00;"><strong>Grammar &amp; Case Governance (Rektion):</strong> ' + esc(m.grammar_gov) + '</div>';
        if (Array.isArray(m.noun_cases) && m.noun_cases.length) {
            morphBody += '<table class="lx-table"><tr><th>Case (Kasus)</th><th>Singular</th><th>Plural</th></tr>' +
                m.noun_cases.map(function(c) { return '<tr><td><strong>' + esc(c.case) + '</strong></td><td>' + esc(c.sg) + '</td><td>' + esc(c.pl) + '</td></tr>'; }).join("") + '</table>';
        }
        if (m.verb_info && typeof m.verb_info === "object") {
            var v = m.verb_info;
            morphBody += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">' +
                (v.separable ? ('<span class="lx-meta-pill">Prefix: ' + esc(v.separable) + '</span>') : '') +
                (v.auxiliary ? ('<span class="lx-meta-pill">Auxiliary: ' + esc(v.auxiliary) + '</span>') : '') +
                (v.valency ? ('<span class="lx-meta-pill">Valency: ' + esc(v.valency) + '</span>') : '') +
            '</div>' +
            '<table class="lx-table" style="margin-bottom:10px;"><tr><th>3. Pers. Präsens</th><th>Präteritum</th><th>Perfekt</th><th>Konjunktiv II</th><th>Imperativ</th></tr>' +
            '<tr><td><strong>' + esc(v.praesens_3) + '</strong></td><td><strong>' + esc(v.praeteritum) + '</strong></td><td><strong>' + esc(v.perfekt) + '</strong></td><td>' + esc(v.konjunktiv2) + '</td><td>' + esc(v.imperativ) + '</td></tr></table>';
            if (Array.isArray(v.conjugation) && v.conjugation.length) {
                morphBody += '<table class="lx-table"><tr><th>Pronoun</th><th>Präsens</th><th>Präteritum</th></tr>' +
                    v.conjugation.map(function(r) { return '<tr><td><strong>' + esc(r.p) + '</strong></td><td>' + esc(r.pres) + '</td><td>' + esc(r.past) + '</td></tr>'; }).join("") + '</table>';
            }
        }
        if (m.adj_info && typeof m.adj_info === "object") {
            var a = m.adj_info;
            morphBody += '<table class="lx-table"><tr><th>Positiv</th><th>Komparativ</th><th>Superlativ</th></tr>' +
                '<tr><td><strong>' + esc(a.positiv) + '</strong></td><td><strong>' + esc(a.komparativ) + '</strong></td><td><strong>' + esc(a.superlativ) + '</strong></td></tr></table>' +
                (a.declension_note ? ('<div style="font-size:13px;margin-top:7px;"><strong>Declension Note:</strong> ' + esc(a.declension_note) + '</div>') : '');
        }

        var et = e.etymology || {}, wp = e.word_parts || {};
        var partsHtml = (wp.parts || []).map(function(p) {
            return '<div class="lx-part-box"><div style="font-family:Georgia,serif;font-size:17px;font-weight:700;color:#3c0811;">' + esc(p.piece) + '</div>' +
                '<div style="font-size:11px;font-weight:700;color:#7a6238;text-transform:uppercase;margin:2px 0 4px;">' + esc(p.role) + '</div>' +
                '<div class="lx-en-only" style="font-size:12.5px;">' + esc(p.meaning_en) + '</div>' +
                '<div class="lx-ar lx-ar-only" style="font-size:13px;margin-top:2px;">' + esc(p.meaning_ar) + '</div></div>';
        }).join("");
        var famHtml = (e.word_family || []).map(function(f) {
            return '<button type="button" class="lx-chip" data-lxq="' + esc(f.de) + '">' + esc(f.de) + ' <span style="opacity:0.75;font-weight:400;">[' + esc(f.pos || "") + (f.cefr ? ' · ' + esc(f.cefr) : '') + '] ' + esc(f.en || "") + '</span></button>';
        }).join("");

        var collHtml = (e.collocations || []).map(function(c) {
            return '<div class="lx-ex-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><div style="flex:1;"><div style="font-family:Georgia,serif;font-weight:700;font-size:15px;">' + esc(c.de) + '</div><div class="lx-en-only" style="font-size:12.5px;color:#5c492c;">' + esc(c.en) + '</div><div class="lx-ar lx-ar-only" style="font-size:13px;color:#5c492c;">' + esc(c.ar) + '</div></div><button type="button" class="lx-btn light mini" data-lx-spk="' + esc(c.de) + '" data-lx-rate="0.9">&#9654;</button></div>';
        }).join("");
        var idiomHtml = (e.idioms || []).map(function(id) {
            return '<div class="lx-ex-row" style="display:flex;justify-content:space-between;align-items:center;gap:8px;border-left:4px solid #c99a3e;"><div style="flex:1;"><div style="font-family:Georgia,serif;font-weight:700;font-size:15px;">&ldquo;' + esc(id.de) + '&rdquo;</div><div class="lx-en-only" style="font-size:12.5px;color:#5c492c;">' + esc(id.en) + '</div><div class="lx-ar lx-ar-only" style="font-size:13px;color:#5c492c;">' + esc(id.ar) + '</div></div><button type="button" class="lx-btn light mini" data-lx-spk="' + esc(id.de) + '" data-lx-rate="0.9">&#9654;</button></div>';
        }).join("");

        var synHtml = (e.synonyms || []).map(function(s) {
            return '<div class="lx-ex-row"><div style="display:flex;gap:6px;align-items:center;margin-bottom:4px;"><button type="button" class="lx-chip" data-lxq="' + esc(s.de) + '">' + esc(s.de) + '</button><button type="button" class="lx-chip" style="padding:2px 8px;" data-lx-cmp="' + esc(lemma + '||' + s.de) + '">&#9878; Compare</button></div><div class="lx-en-only" style="font-size:12.5px;">' + esc(s.nuance_en) + '</div><div class="lx-ar lx-ar-only" style="font-size:13px;">' + esc(s.nuance_ar) + '</div></div>';
        }).join("");
        var antHtml = (e.antonyms || []).map(function(a) {
            return '<button type="button" class="lx-chip" data-lxq="' + esc(a.de) + '">' + esc(a.de) + ' <span style="opacity:0.75;font-weight:400;">(' + esc(a.en || a.ar || "") + ')</span></button>';
        }).join("");
        var confHtml = (e.confusables || []).map(function(cf) {
            return '<div class="lx-ex-row" style="border-left:4px solid #8c2335;"><div style="display:flex;gap:6px;align-items:center;margin-bottom:4px;"><button type="button" class="lx-chip" data-lxq="' + esc(cf.de) + '">vs. ' + esc(cf.de) + '</button><button type="button" class="lx-chip" style="padding:2px 8px;" data-lx-cmp="' + esc(lemma + '||' + cf.de) + '">&#9878; Compare</button></div><div class="lx-en-only" style="font-size:12.5px;">' + esc(cf.diff_en) + '</div><div class="lx-ar lx-ar-only" style="font-size:13px;">' + esc(cf.diff_ar) + '</div></div>';
        }).join("");

        var exHtml = (e.examples || []).map(function(ex) {
            return '<div class="lx-ex-row" style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;"><div style="flex:1;"><div style="margin-bottom:4px;"><span class="lx-badge lx-cefr-' + esc((ex.level || "B1").slice(0,2)) + '">' + esc(ex.level || "") + '</span> <span class="lx-meta-pill">' + esc(ex.register || "Context") + '</span></div><div style="font-family:Georgia,serif;font-size:16px;font-weight:700;margin-bottom:3px;">' + esc(ex.de) + '</div><div class="lx-en-only" style="font-size:13px;color:#5c492c;">' + esc(ex.en) + '</div><div class="lx-ar lx-ar-only" style="font-size:13.5px;color:#5c492c;">' + esc(ex.ar) + '</div></div><button type="button" class="lx-btn light mini" data-lx-spk="' + esc(ex.de) + '" data-lx-rate="0.9">&#9654;</button></div>';
        }).join("");

        area.innerHTML =
            '<div class="lx-card">' +
                '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">' +
                    '<div>' +
                        '<div class="lx-headword">' + artBadge + esc(lemma) + '</div>' +
                        (e.plural ? ('<div style="font-size:13.5px;color:#6b4e24;margin-top:3px;">Plural: <strong>' + esc(e.plural) + '</strong></div>') : '') +
                        '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center;">' +
                            '<span class="lx-badge lx-cefr-' + esc(cefr) + '">CEFR ' + esc(cefr) + '</span>' +
                            '<span class="lx-meta-pill">' + esc(e.pos || "") + '</span>' +
                            (e.ipa ? ('<span class="lx-meta-pill">IPA ' + esc(e.ipa) + '</span>') : '') +
                            (e.syllables ? ('<span class="lx-meta-pill">' + esc(e.syllables) + '</span>') : '') +
                            (e.frequency ? ('<span class="lx-meta-pill">' + esc(e.frequency) + '</span>') : '') +
                            (e.register ? ('<span class="lx-meta-pill">' + esc(e.register) + '</span>') : '') +
                            '<span class="lx-meta-pill">' + (isCached ? '&#9889; Offline Cached' : '&#10022; Saved to MAMP') + '</span>' +
                        '</div>' +
                    '</div>' +
                    '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
                        '<button type="button" class="lx-btn mini" data-lx-spk="' + esc(fullHead) + '" data-lx-rate="1.0">&#9654; 1.0x</button>' +
                        '<button type="button" class="lx-btn light mini" data-lx-spk="' + esc(fullHead) + '" data-lx-rate="0.7">&#9654; 0.7x</button>' +
                        '<button type="button" class="lx-btn light mini" id="lxFavBtn">' + (e._fav ? '&#9733; Favorited' : '&#9734; Favorite') + '</button>' +
                        '<button type="button" class="lx-btn mini" id="lxPushSrsBtn">+ My Dictionary (SRS)</button>' +
                        '<button type="button" class="lx-btn light mini" id="lxRefreshBtn" title="Regenerate fresh analysis">&#8635;</button>' +
                    '</div>' +
                '</div>' +
                (e.input_note ? ('<div style="margin-top:9px;font-size:12.5px;color:#7a4b00;background:#fff8e6;border:1px dashed #c99a3e;border-radius:5px;padding:6px 10px;"><strong>Lookup Note:</strong> ' + esc(e.input_note) + '</div>') : '') +
                '<div class="lx-tr-grid">' +
                    '<div class="lx-tr-box lx-en-only"><div style="font-size:11px;font-weight:800;color:#7a6238;text-transform:uppercase;">English Equivalents</div><div style="font-size:17px;font-weight:700;margin-top:3px;">' + esc((e.translations && e.translations.en || []).join(" · ")) + '</div></div>' +
                    '<div class="lx-tr-box lx-ar lx-ar-only"><div style="font-size:11px;font-weight:800;color:#7a6238;">المعاني العربية</div><div style="font-size:18px;font-weight:700;margin-top:3px;">' + esc((e.translations && e.translations.ar || []).join(" ، ")) + '</div></div>' +
                '</div>' +
                otherHtml +
                '<div class="lx-jump-bar">' +
                    '<button type="button" class="lx-jump-link" data-lx-jump="lxSec1">1. Senses</button>' +
                    '<button type="button" class="lx-jump-link" data-lx-jump="lxSec2">2. Morphology</button>' +
                    '<button type="button" class="lx-jump-link" data-lx-jump="lxSec3">3. Etymology &amp; Parts</button>' +
                    '<button type="button" class="lx-jump-link" data-lx-jump="lxSec4">4. Usage &amp; Collocations</button>' +
                    '<button type="button" class="lx-jump-link" data-lx-jump="lxSec5">5. Synonyms &amp; Confusables</button>' +
                    '<button type="button" class="lx-jump-link" data-lx-jump="lxSec6">6. Examples</button>' +
                '</div>' +
            '</div>' +
            '<div class="lx-card" id="lxSec1"><h2 class="lx-sec-h"><span>1. Definitions &amp; Senses (التعاريف والمعاني)</span></h2>' + (sensesHtml || '—') + '</div>' +
            '<div class="lx-card" id="lxSec2"><h2 class="lx-sec-h"><span>2. Morphology, Inflection &amp; Syntax (الصياغة والتصريف)</span></h2>' + (morphBody || '—') + '</div>' +
            '<div class="lx-card" id="lxSec3"><h2 class="lx-sec-h"><span>3. Etymology, Word Parts &amp; Family (الأصل والأجزاء وعائلة الكلمة)</span></h2>' +
                (et.origin_en ? ('<div class="lx-en-only" style="font-size:13.5px;margin-bottom:5px;"><strong>Origin (EN):</strong> ' + esc(et.origin_en) + '</div>') : '') +
                (et.origin_ar ? ('<div class="lx-ar lx-ar-only" style="font-size:14px;margin-bottom:6px;"><strong>أصل الكلمة ومصدرها:</strong> ' + esc(et.origin_ar) + '</div>') : '') +
                (et.cognates ? ('<div style="font-size:13px;color:#6b4e24;margin-bottom:9px;"><strong>Cognates:</strong> ' + esc(et.cognates) + '</div>') : '') +
                (wp.formula ? ('<div style="font-family:Georgia,serif;font-size:15.5px;font-weight:700;color:#3c0811;margin-top:6px;">Structure: ' + esc(wp.formula) + '</div>') : '') +
                (partsHtml ? ('<div class="lx-parts-row">' + partsHtml + '</div>') : '') +
                (famHtml ? ('<div style="margin-top:10px;"><strong style="font-size:13px;display:block;margin-bottom:6px;">Word Family (click any word to inspect):</strong><div style="display:flex;flex-wrap:wrap;gap:6px;">' + famHtml + '</div></div>') : '') +
            '</div>' +
            '<div class="lx-card" id="lxSec4"><h2 class="lx-sec-h"><span>4. Collocations, Idioms &amp; Usage Notes (الاستخدامات والتلازمات)</span></h2>' +
                collHtml +
                (idiomHtml ? ('<div style="margin-top:10px;"><strong style="font-size:13px;display:block;margin-bottom:6px;">Idioms &amp; Fixed Expressions:</strong>' + idiomHtml + '</div>') : '') +
                ((e.usage_notes && (e.usage_notes.en || e.usage_notes.ar)) ? ('<div style="margin-top:10px;padding:10px 12px;background:#fdf9f0;border:1px dashed #c99a3e;border-radius:6px;">' + (e.usage_notes.en ? ('<div class="lx-en-only" style="font-size:13px;margin-bottom:4px;"><strong>Usage Note:</strong> ' + esc(e.usage_notes.en) + '</div>') : '') + (e.usage_notes.ar ? ('<div class="lx-ar lx-ar-only" style="font-size:13.5px;"><strong>ملاحظة الاستخدام:</strong> ' + esc(e.usage_notes.ar) + '</div>') : '') + '</div>') : '') +
            '</div>' +
            '<div class="lx-card" id="lxSec5"><h2 class="lx-sec-h"><span>5. Synonyms, Antonyms &amp; Confusables (المترادفات والأضداد والمتشابهات)</span></h2>' +
                (synHtml ? ('<div style="margin-bottom:10px;"><strong style="font-size:13px;display:block;margin-bottom:6px;">Synonyms &amp; Nuances:</strong>' + synHtml + '</div>') : '') +
                (antHtml ? ('<div style="margin-bottom:10px;"><strong style="font-size:13px;display:block;margin-bottom:6px;">Antonyms:</strong><div style="display:flex;flex-wrap:wrap;gap:6px;">' + antHtml + '</div></div>') : '') +
                (confHtml ? ('<div><strong style="font-size:13px;display:block;margin-bottom:6px;">Commonly Confused With:</strong>' + confHtml + '</div>') : '') +
            '</div>' +
            '<div class="lx-card" id="lxSec6"><h2 class="lx-sec-h"><span>6. Graded Context Examples (أمثلة عملية متدرجة)</span></h2>' + (exHtml || '—') + '</div>';

        document.getElementById("lxFavBtn").onclick = function() {
            fetch("dict_api.php?action=fav", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: curKey }) })
                .then(function(r) { return r.json(); }).then(function(d) {
                    if (d && d.ok) { curEntry._fav = d.fav; document.getElementById("lxFavBtn").innerHTML = d.fav ? "&#9733; Favorited" : "&#9734; Favorite"; loadVault(); }
                });
        };
        document.getElementById("lxRefreshBtn").onclick = function() { lookupWord(curEntry.lemma || curKey, true); };
        document.getElementById("lxPushSrsBtn").onclick = function() {
            var list = readLS(CUSTOM_KEY, []);
            if (!Array.isArray(list)) list = [];
            var enStr = ((curEntry.translations && curEntry.translations.en) || []).slice(0, 2).join(", ");
            var arStr = ((curEntry.translations && curEntry.translations.ar) || []).slice(0, 2).join("، ");
            var exDe = (curEntry.examples && curEntry.examples[0] && curEntry.examples[0].de) || (curEntry.senses && curEntry.senses[0] && curEntry.senses[0].example_de) || "";
            list.unshift({ id: "cv_" + Date.now(), art: curEntry.article || (curEntry.pos || "phrase"), word: lemma, pl: curEntry.plural || "—", en: enStr + (arStr ? (" (" + arStr + ")") : ""), ex: exDe });
            writeLS(CUSTOM_KEY, list);
            this.textContent = "✓ Added to SRS!";
            if (window.deLogActivity) window.deLogActivity("vocab", 1);
        };
    }

    document.getElementById("lxTabLookup").onclick = function() { setHeroMode("lookup"); };
    document.getElementById("lxTabCompare").onclick = function() { setHeroMode("compare"); };
    document.getElementById("lxSearchForm").addEventListener("submit", function(ev) { ev.preventDefault(); lookupWord(document.getElementById("lxSearchInp").value, false); });
    document.getElementById("lxCompareForm").addEventListener("submit", function(ev) { ev.preventDefault(); compareWords(document.getElementById("lxCmp1").value, document.getElementById("lxCmp2").value, false); });
    document.getElementById("lxVaultFilter").addEventListener("input", renderVault);
    document.getElementById("lxLvlFilter").addEventListener("change", renderVault);
    document.getElementById("lxQuizVaultBtn").addEventListener("click", startVaultQuiz);
    document.getElementById("lxFavOnlyBtn").addEventListener("click", function() {
        favOnly = !favOnly;
        this.style.background = favOnly ? "#3c0811" : "";
        this.style.color = favOnly ? "#f7e7c1" : "";
        renderVault();
    });
    document.getElementById("lxExportBtn").addEventListener("click", function() {
        var blob = new Blob([JSON.stringify(vaultItems, null, 2)], { type: "application/json" });
        var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "deutsch_akademie_lexicon.json"; a.click();
    });
    document.getElementById("lxTogEn").addEventListener("click", function() {
        var off = document.body.classList.toggle("lx-hide-en");
        this.classList.toggle("off", off); this.textContent = off ? "EN: OFF" : "EN: ON";
    });
    document.getElementById("lxTogAr").addEventListener("click", function() {
        var off = document.body.classList.toggle("lx-hide-ar");
        this.classList.toggle("off", off); this.textContent = off ? "AR: OFF" : "AR: ON";
    });

    loadVault();
    var params = new URLSearchParams(window.location.search);
    if (params.get("q")) {
        document.getElementById("lxSearchInp").value = params.get("q");
        lookupWord(params.get("q"), false);
    }
})();
