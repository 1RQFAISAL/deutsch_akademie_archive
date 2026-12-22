(function() {
    var panel = document.getElementById("panelInbox");
    if (!panel || panel.dataset.init) return;
    panel.dataset.init = "1";
    var inbAudio = new Audio();

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function speakDe(txt) {
        fetch("speak.php?rate=0.85&text=" + encodeURIComponent(txt))
            .then(function(r) { return r.json(); }).then(function(d) {
                if (d && d.ok && d.audio_url) { inbAudio.src = d.audio_url; inbAudio.play().catch(function() {}); }
            }).catch(function() {});
    }

    var threads = [
        {
            id: "wa_dinner", channel: "WhatsApp", register: "du (informal)", persona: "Lukas (Friend)",
            title: "Samstag Abendessen? (Dinner Invite)", level: "A1",
            tasks: ["Thank Lukas for the invitation", "Say if you can come on Saturday at 19:00", "Ask what you should bring"],
            opening_de: "Hey! Ich koche am Samstag um 19 Uhr Pasta bei mir. Hast du Zeit und Lust zu kommen? 😊",
            opening_en: "Hey! I'm cooking pasta at my place on Saturday at 7 PM. Do you have time and want to come?"
        },
        {
            id: "wa_wg", channel: "WhatsApp", register: "du (informal)", persona: "Mia (Roommate)",
            title: "Einkaufen für die WG (Supermarket)", level: "A1",
            tasks: ["Tell Mia what you need from the supermarket", "Say when you will be home", "Thank her"],
            opening_de: "Hi! Ich bin gerade im Supermarkt. Brauchst du noch Milch, Brot oder Obst? Wann bist du heute zu Hause?",
            opening_en: "Hi! I'm at the supermarket right now. Do you still need milk, bread, or fruit? When will you be home today?"
        },
        {
            id: "em_doctor", channel: "Email", register: "Sie (formal)", persona: "Praxis Dr. Weber",
            title: "Termin verschieben (Reschedule Appointment)", level: "A2",
            tasks: ["Greet politely (Sehr geehrte Damen und Herren)", "Explain why you cannot come on Tuesday at 10:00", "Ask for a new appointment on Thursday afternoon"],
            opening_de: "Guten Tag, hiermit erinnern wir Sie an Ihren Termin am Dienstag um 10:00 Uhr in der Praxis Dr. Weber. Falls Sie verhindert sind, schreiben Sie uns bitte kurz.",
            opening_en: "Good day, this is a reminder of your appointment on Tuesday at 10:00 at Dr. Weber's clinic. If you cannot make it, please write to us briefly."
        },
        {
            id: "em_hotel", channel: "Email", register: "Sie (formal)", persona: "Hotel Sonnenblick München",
            title: "Zimmerbuchung & Frage (Hotel Inquiry)", level: "A2",
            tasks: ["Ask for a single room for 2 nights next weekend", "Ask if breakfast (Frühstück) is included", "Ask about the price and check-in time"],
            opening_de: "Sehr geehrter Gast, vielen Dank für Ihr Interesse am Hotel Sonnenblick in München. Wie können wir Ihnen bei Ihrer Reiseplanung helfen?",
            opening_en: "Dear guest, thank you for your interest in Hotel Sonnenblick in Munich. How can we help with your travel plans?"
        },
        {
            id: "wa_work", channel: "WhatsApp", register: "du (friendly colleague)", persona: "Jonas (Colleague)",
            title: "Treffen nach der Arbeit (After Work)", level: "A2",
            tasks: ["Say how your day is going", "Suggest a café or time to meet", "Ask if Jonas wants coffee or dinner"],
            opening_de: "Hallo! Endlich fast Feierabend. Wollen wir heute nach der Arbeit noch kurz zusammen sitzen? Wo sollen wir uns treffen?",
            opening_en: "Hello! Almost done with work. Want to sit together briefly after work today? Where should we meet?"
        }
    ];

    var st = document.createElement("style");
    st.textContent = [
        ".inb-grid{display:grid;grid-template-columns:255px minmax(0,1fr);gap:14px;align-items:start;}",
        ".inb-item{background:#fdf9f0;border:1.5px solid #d4aa52;border-radius:7px;padding:10px 11px;margin-bottom:8px;cursor:pointer;}",
        ".inb-item.active{border-color:#3c0811;background:#f3e3bd;}",
        "body.de-night-mode .inb-item{background:#24161a !important;border-color:#8d6d31 !important;color:#f2e6ce !important;}",
        "body.de-night-mode .inb-item.active{background:#3a2329 !important;border-color:#e6b95c !important;}",
        ".inb-chat{background:#f7f1e3;border:1.5px solid #c99a3e;border-radius:9px;padding:14px;min-height:240px;max-height:380px;overflow-y:auto;display:flex;flex-direction:column;gap:9px;margin-bottom:10px;}",
        "body.de-night-mode .inb-chat{background:#180f12 !important;border-color:#8d6d31 !important;}",
        ".inb-bub{max-width:84%;padding:10px 13px;border-radius:10px;font-size:14px;line-height:1.5;}",
        ".inb-bub.them{align-self:flex-start;background:#fffdf8;border:1.5px solid #d4aa52;color:#2c1412;}",
        ".inb-bub.me{align-self:flex-end;background:#3c0811;color:#f7e7c1;}",
        "body.de-night-mode .inb-bub.them{background:#26171c !important;color:#f2e6ce !important;border-color:#8d6d31 !important;}",
        "@media(max-width:820px){.inb-grid{grid-template-columns:1fr;}}"
    ].join("\n");
    document.head.appendChild(st);

    var activeIdx = 0;
    var histories = {};

    function initHist(t) {
        if (!histories[t.id]) histories[t.id] = [{ from: "them", text: t.opening_de, en: t.opening_en }];
        return histories[t.id];
    }

    function renderInbox() {
        var t = threads[activeIdx];
        var hist = initHist(t);
        var listHtml = threads.map(function(th, i) {
            return '<div class="inb-item' + (i === activeIdx ? ' active' : '') + '" data-inb-i="' + i + '">' +
                '<div style="display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:#7a6238;margin-bottom:3px;"><span>' + (th.channel === "Email" ? "&#9993; Email" : "&#128172; WhatsApp") + '</span><span>' + th.level + ' · ' + th.register.split(" ")[0] + '</span></div>' +
                '<div style="font-family:Georgia,serif;font-weight:700;font-size:14.5px;color:#3c0811;">' + esc(th.persona) + '</div>' +
                '<div style="font-size:12px;color:#5c492c;">' + esc(th.title) + '</div>' +
            '</div>';
        }).join("");

        var msgsHtml = hist.map(function(m) {
            return '<div class="inb-bub ' + m.from + '">' +
                '<div>' + esc(m.text) + '</div>' +
                (m.en ? ('<div style="font-size:11.5px;opacity:0.78;margin-top:4px;font-style:italic;">' + esc(m.en) + '</div>') : '') +
                (m.from === "them" ? ('<div style="margin-top:5px;"><button type="button" class="de-btn-light" style="padding:2px 8px;font-size:11px;" data-inb-spk="' + esc(m.text) + '">&#9654; Voice Message</button></div>') : '') +
            '</div>';
        }).join("");

        panel.innerHTML =
            '<div class="inb-grid">' +
                '<div>' + listHtml + '</div>' +
                '<div>' +
                    '<div style="background:#fdf9f0;border:1.5px solid #c99a3e;border-radius:8px;padding:10px 13px;margin-bottom:10px;">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
                            '<strong style="font-family:Georgia,serif;font-size:17px;color:#3c0811;">' + esc(t.persona) + ' &mdash; ' + esc(t.title) + '</strong>' +
                            '<span class="de-stat-pill">' + esc(t.channel) + ' · ' + esc(t.register) + ' · ' + esc(t.level) + '</span>' +
                        '</div>' +
                        '<div style="font-size:12.5px;color:#5c492c;margin-top:6px;"><strong>Mission Checklist:</strong> ' + t.tasks.map(function(x, i) { return '(' + (i + 1) + ') ' + esc(x); }).join(" &nbsp;|&nbsp; ") + '</div>' +
                    '</div>' +
                    '<div class="inb-chat" id="inbChatBox">' + msgsHtml + '</div>' +
                    '<div style="display:flex;gap:8px;align-items:flex-end;">' +
                        '<textarea id="inbReplyInp" rows="2" placeholder="Write your German reply (' + esc(t.register) + ')..." style="flex:1;padding:9px 11px;border:1.5px solid #c99a3e;border-radius:7px;font-size:14px;font-family:inherit;"></textarea>' +
                        '<button type="button" class="de-btn-dark" id="inbSendBtn" style="padding:10px 16px;">Send &amp; Grade &#9654;</button>' +
                    '</div>' +
                    '<div id="inbGradeBox" style="margin-top:10px;"></div>' +
                '</div>' +
            '</div>';

        var cb = document.getElementById("inbChatBox");
        if (cb) cb.scrollTop = cb.scrollHeight;
        panel.querySelectorAll("[data-inb-i]").forEach(function(el) {
            el.onclick = function() { activeIdx = parseInt(el.getAttribute("data-inb-i"), 10); renderInbox(); };
        });
        panel.querySelectorAll("[data-inb-spk]").forEach(function(b) {
            b.onclick = function() { speakDe(b.getAttribute("data-inb-spk")); };
        });
        document.getElementById("inbSendBtn").onclick = function() {
            var inp = document.getElementById("inbReplyInp");
            var txt = (inp.value || "").trim();
            if (!txt) return;
            var btn = this; btn.disabled = true;
            hist.push({ from: "me", text: txt });
            renderInbox();
            document.getElementById("inbGradeBox").innerHTML = '<div style="font-size:13px;color:#7a6238;">Waiting for reply &amp; Goethe A1/A2 rubric grade...</div>';
            fetch("gen5_ai_api.php?action=inbox_reply", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ scenario: t, history: hist.slice(0, -1), message: txt })
            }).then(function(r) { return r.json(); }).then(function(d) {
                if (!d || !d.ok || !d.result) {
                    document.getElementById("inbGradeBox").innerHTML = '<div style="color:#8c2335;font-weight:700;">&#9888; ' + esc((d && d.error) || "Error") + '</div>';
                    return;
                }
                var res = d.result;
                hist.push({ from: "them", text: res.character_reply_de, en: res.character_reply_en });
                renderInbox();
                speakDe(res.character_reply_de);
                var ck = res.checks || {};
                document.getElementById("inbGradeBox").innerHTML =
                    '<div style="background:#fdf9f0;border:1.5px solid #c99a3e;border-left:5px solid ' + ((res.score || 0) >= 70 ? '#266039' : '#8c2335') + ';border-radius:7px;padding:12px 14px;">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">' +
                            '<strong style="font-family:Georgia,serif;color:#3c0811;">Goethe ' + esc(t.level) + ' Rubric Score: ' + esc(res.score) + ' / 100</strong>' +
                            '<span style="font-size:12px;font-weight:700;">' + (ck.greeting_closing ? '&#10003; Greeting' : '&#10007; Greeting') + ' &middot; ' + (ck.register_ok ? '&#10003; Register (' + esc(t.register.split(" ")[0]) + ')' : '&#10007; Register') + ' &middot; ' + esc(ck.points_covered || "") + '</span>' +
                        '</div>' +
                        '<div style="font-size:13.5px;margin-bottom:5px;"><strong>Polished A1/A2 Version:</strong> <span style="font-family:Georgia,serif;color:#266039;font-weight:700;">' + esc(res.corrected_de) + '</span></div>' +
                        '<div style="font-size:13px;color:#5c492c;">' + esc(res.feedback_en) + '</div>' +
                    '</div>';
                if (window.deLogActivity) window.deLogActivity("drills", 2);
            }).catch(function() {
                document.getElementById("inbGradeBox").innerHTML = '<div style="color:#8c2335;">Network error.</div>';
            });
        };
    }
    renderInbox();
})();
