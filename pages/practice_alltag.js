(function() {
    var panel = document.getElementById("panelAlltagVisuals");
    if (!panel || panel.dataset.init) return;
    panel.dataset.init = "1";

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function speakDe(txt, rate) {
        if (typeof pracSpeak === "function") { pracSpeak(txt, rate || 0.85); return; }
        fetch("speak.php?rate=" + (rate || 0.85) + "&text=" + encodeURIComponent(txt))
            .then(function(r) { return r.json(); }).then(function(d) {
                if (d && d.ok && d.audio_url) new Audio(d.audio_url).play().catch(function() {});
            });
    }

    var st = document.createElement("style");
    st.textContent = [
        ".av-tabs{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px;}",
        ".av-tab{background:#f5ecd6;border:1.5px solid #c99a3e;color:#3c0811;border-radius:999px;padding:6px 14px;font-size:13px;font-weight:700;cursor:pointer;}",
        ".av-tab.active{background:#3c0811;color:#f7e7c1;border-color:#3c0811;}",
        ".av-db-board{background:#0b2347;color:#fff;border:3px solid #c99a3e;border-radius:9px;padding:14px 16px;font-family:system-ui,monospace;margin-bottom:14px;}",
        ".av-db-table{width:100%;border-collapse:collapse;font-size:13.5px;}",
        ".av-db-table th{text-align:left;color:#ffd54f;border-bottom:1px solid rgba(255,255,255,0.28);padding:6px 7px;font-size:12px;}",
        ".av-db-table td{padding:8px 7px;border-bottom:1px solid rgba(255,255,255,0.14);}",
        ".av-delay{background:#ffd54f;color:#111;padding:1px 6px;border-radius:3px;font-weight:800;font-size:11.5px;}",
        ".av-receipt{background:#fffdf8;color:#222;border:1.5px dashed #7a6238;border-radius:6px;padding:16px 18px;max-width:360px;margin:0 auto 14px;font-family:'Courier New',monospace;font-size:13.5px;box-shadow:0 6px 16px rgba(0,0,0,0.12);}",
        ".av-rec-row{display:flex;justify-content:space-between;padding:3px 0;}"
    ].join("\n");
    document.head.appendChild(st);

    panel.innerHTML =
        '<div class="av-tabs">' +
            '<button type="button" class="av-tab active" data-av="avClock">&#128338; 1. Uhrzeit (Interactive Clock)</button>' +
            '<button type="button" class="av-tab" data-av="avTrain">&#128646; 2. DB Abfahrt (Train Board)</button>' +
            '<button type="button" class="av-tab" data-av="avShop">&#129534; 3. Kassenbon (Supermarket)</button>' +
        '</div>' +
        '<div id="avClock" class="av-sec"></div>' +
        '<div id="avTrain" class="av-sec" style="display:none;"></div>' +
        '<div id="avShop" class="av-sec" style="display:none;"></div>';

    panel.querySelectorAll(".av-tab").forEach(function(b) {
        b.onclick = function() {
            panel.querySelectorAll(".av-tab").forEach(function(x) { x.classList.remove("active"); });
            panel.querySelectorAll(".av-sec").forEach(function(x) { x.style.display = "none"; });
            b.classList.add("active");
            document.getElementById(b.getAttribute("data-av")).style.display = "block";
        };
    });

    // === 1. Interactive German Clock (Uhrzeit) ===
    var hNames = ["zwölf","eins","zwei","drei","vier","fünf","sechs","sieben","acht","neun","zehn","elf","zwölf"];
    function pad2(n) { return (n < 10 ? "0" : "") + n; }
    function officialTime(h, m) {
        var hStr = (h === 1) ? "ein" : String(h);
        return m === 0 ? (hStr + " Uhr") : (hStr + " Uhr " + m);
    }
    function informalTime(h, m) {
        var h12 = h % 12;
        var nextH = (h12 + 1) % 12;
        var curW = hNames[h12] === "eins" ? "eins" : hNames[h12];
        var nextW = hNames[nextH];
        if (m === 0) return (h12 === 1 ? "ein" : curW) + " Uhr";
        if (m === 5) return "fünf nach " + curW;
        if (m === 10) return "zehn nach " + curW;
        if (m === 15) return "Viertel nach " + curW;
        if (m === 20) return "zwanzig nach " + curW;
        if (m === 25) return "fünf vor halb " + nextW;
        if (m === 30) return "halb " + nextW;
        if (m === 35) return "fünf nach halb " + nextW;
        if (m === 40) return "zwanzig vor " + nextW;
        if (m === 45) return "Viertel vor " + nextW;
        if (m === 50) return "zehn vor " + nextW;
        if (m === 55) return "fünf vor " + nextW;
        return m < 30 ? (m + " nach " + curW) : ((60 - m) + " vor " + nextW);
    }

    var clkH = 15, clkM = 30, quizTarget = null;
    document.getElementById("avClock").innerHTML =
        '<div class="de-stage-card" style="display:grid;grid-template-columns:230px minmax(0,1fr);gap:18px;align-items:center;">' +
            '<div style="text-align:center;">' +
                '<svg id="avSvgClock" viewBox="0 0 200 200" width="210" height="210" style="background:#fffdf8;border-radius:50%;border:4px solid #3c0811;box-shadow:0 6px 16px rgba(0,0,0,0.16);"></svg>' +
                '<div id="avDigital" style="font-family:monospace;font-size:26px;font-weight:800;color:#3c0811;margin-top:8px;">15:30</div>' +
            '</div>' +
            '<div>' +
                '<div style="margin-bottom:10px;">' +
                    '<label style="font-size:12.5px;font-weight:700;">Hour (0–23): <span id="avHLbl">15</span></label>' +
                    '<input type="range" id="avHRange" min="0" max="23" value="15" style="width:100%;">' +
                    '<label style="font-size:12.5px;font-weight:700;">Minute (5-min steps): <span id="avMLbl">30</span></label>' +
                    '<input type="range" id="avMRange" min="0" max="55" step="5" value="30" style="width:100%;">' +
                '</div>' +
                '<div style="background:#fdf9f0;border:1.5px solid #c99a3e;border-radius:7px;padding:10px 13px;margin-bottom:9px;">' +
                    '<div style="font-size:11.5px;font-weight:800;color:#7a6238;text-transform:uppercase;">Official (24h · News / Trains)</div>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><strong id="avOffTxt" style="font-family:Georgia,serif;font-size:19px;color:#3c0811;"></strong><button type="button" class="de-btn-light" id="avSpkOff">&#9654;</button></div>' +
                '</div>' +
                '<div style="background:#fdf9f0;border:1.5px solid #3c0811;border-radius:7px;padding:10px 13px;margin-bottom:9px;">' +
                    '<div style="font-size:11.5px;font-weight:800;color:#7a6238;text-transform:uppercase;">Everyday Spoken (Alltag)</div>' +
                    '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><strong id="avInfTxt" style="font-family:Georgia,serif;font-size:19px;color:#3c0811;"></strong><button type="button" class="de-btn-dark" id="avSpkInf">&#9654;</button></div>' +
                '</div>' +
                '<div id="avTrapNote" style="font-size:12.5px;color:#7a4b00;background:#fff4d4;border:1px dashed #c99a3e;border-radius:6px;padding:7px 10px;display:none;margin-bottom:9px;"></div>' +
                '<div style="display:flex;gap:7px;flex-wrap:wrap;">' +
                    '<button type="button" class="de-btn-light" id="avRandTime">&#8635; Random Time</button>' +
                    '<button type="button" class="de-btn-dark" id="avClkQuizBtn">&#127911; Start Listening Quiz</button>' +
                '</div>' +
                '<div id="avClkQuizArea" style="margin-top:10px;"></div>' +
            '</div>' +
        '</div>';

    function drawClock(h, m) {
        var svg = document.getElementById("avSvgClock");
        var marks = "";
        for (var i = 1; i <= 12; i++) {
            var a = (i * 30 - 90) * Math.PI / 180;
            marks += '<text x="' + (100 + 76 * Math.cos(a)) + '" y="' + (105 + 76 * Math.sin(a)) + '" text-anchor="middle" font-family="Georgia,serif" font-size="15" font-weight="700" fill="#3c0811">' + i + '</text>';
        }
        var mAng = (m * 6 - 90) * Math.PI / 180;
        var hAng = (((h % 12) * 30 + m * 0.5) - 90) * Math.PI / 180;
        svg.innerHTML = marks +
            '<line x1="100" y1="100" x2="' + (100 + 48 * Math.cos(hAng)) + '" y2="' + (100 + 48 * Math.sin(hAng)) + '" stroke="#3c0811" stroke-width="6" stroke-linecap="round"/>' +
            '<line x1="100" y1="100" x2="' + (100 + 68 * Math.cos(mAng)) + '" y2="' + (100 + 68 * Math.sin(mAng)) + '" stroke="#c99a3e" stroke-width="4" stroke-linecap="round"/>' +
            '<circle cx="100" cy="100" r="5" fill="#3c0811"/>';
    }
    function updateClock() {
        clkH = parseInt(document.getElementById("avHRange").value, 10);
        clkM = parseInt(document.getElementById("avMRange").value, 10);
        document.getElementById("avHLbl").textContent = clkH;
        document.getElementById("avMLbl").textContent = pad2(clkM);
        document.getElementById("avDigital").textContent = pad2(clkH) + ":" + pad2(clkM);
        document.getElementById("avOffTxt").textContent = "Es ist " + officialTime(clkH, clkM) + ".";
        document.getElementById("avInfTxt").textContent = "Es ist " + informalTime(clkH, clkM) + ".";
        var trap = document.getElementById("avTrapNote");
        if (clkM === 25 || clkM === 30 || clkM === 35) {
            trap.style.display = "block";
            trap.innerHTML = '<strong>&#9888; Classic German Trap:</strong> <em>halb ' + esc(hNames[(clkH % 12 + 1) % 12]) + '</em> means halfway TO ' + ((clkH % 12) + 1) + ' (i.e. ' + pad2(clkH) + ':30), NOT ' + pad2((clkH + 1) % 24) + ':30!';
        } else {
            trap.style.display = "none";
        }
        drawClock(clkH, clkM);
    }
    document.getElementById("avHRange").oninput = updateClock;
    document.getElementById("avMRange").oninput = updateClock;
    document.getElementById("avSpkOff").onclick = function() { speakDe("Es ist " + officialTime(clkH, clkM)); };
    document.getElementById("avSpkInf").onclick = function() { speakDe("Es ist " + informalTime(clkH, clkM)); };
    document.getElementById("avRandTime").onclick = function() {
        document.getElementById("avHRange").value = Math.floor(Math.random() * 24);
        document.getElementById("avMRange").value = [0,5,10,15,20,25,30,35,40,45,50,55][Math.floor(Math.random() * 12)];
        updateClock();
    };
    document.getElementById("avClkQuizBtn").onclick = function() {
        var qs = [
            { h: 15, m: 30, spk: "Es ist halb vier.", opts: ["15:30", "16:30", "15:15", "14:30"], ans: "15:30" },
            { h: 9, m: 45, spk: "Es ist Viertel vor zehn.", opts: ["09:45", "10:15", "09:15", "10:45"], ans: "09:45" },
            { h: 14, m: 15, spk: "Es ist Viertel nach zwei.", opts: ["14:15", "13:45", "14:45", "15:15"], ans: "14:15" },
            { h: 18, m: 25, spk: "Es ist fünf vor halb sieben.", opts: ["18:25", "19:25", "18:35", "17:25"], ans: "18:25" },
            { h: 7, m: 50, spk: "Es ist zehn vor acht.", opts: ["07:50", "08:10", "07:40", "08:50"], ans: "07:50" }
        ];
        quizTarget = qs[Math.floor(Math.random() * qs.length)];
        speakDe(quizTarget.spk, 0.8);
        var qa = document.getElementById("avClkQuizArea");
        qa.innerHTML = '<div style="padding:10px;background:#fdf9f0;border:1.5px solid #c99a3e;border-radius:7px;">' +
            '<div style="font-size:13px;font-weight:700;margin-bottom:7px;">Listen and pick the exact time: <button type="button" class="de-btn-light" id="avRepQ">&#9654; Replay</button></div>' +
            '<div style="display:flex;gap:7px;flex-wrap:wrap;">' + quizTarget.opts.map(function(o) { return '<button type="button" class="de-quiz-opt" style="flex:1;min-width:85px;padding:7px;" data-cq="' + o + '">' + o + '</button>'; }).join("") + '</div>' +
            '<div id="avClkFb" style="font-size:13px;margin-top:7px;"></div></div>';
        document.getElementById("avRepQ").onclick = function() { speakDe(quizTarget.spk, 0.8); };
        qa.querySelectorAll("[data-cq]").forEach(function(b) {
            b.onclick = function() {
                var ok = b.getAttribute("data-cq") === quizTarget.ans;
                document.getElementById("avHRange").value = quizTarget.h;
                document.getElementById("avMRange").value = quizTarget.m;
                updateClock();
                document.getElementById("avClkFb").innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Richtig!</strong> ' : '<strong style="color:#a31628;">&#10007; Answer: ' + quizTarget.ans + '</strong> — ') + esc(quizTarget.spk);
                if (ok && window.deLogActivity) window.deLogActivity("drills", 1);
            };
        });
    };
    updateClock();

    // === 2. DB Abfahrt (Train Station Board) ===
    var trains = [
        { time: "14:12", num: "ICE 504", dest: "Berlin Hbf (über Erfurt)", gleis: "4", note: "+15 Min." },
        { time: "14:25", num: "RE 1", dest: "Hamburg Hbf", gleis: "7", note: "pünktlich" },
        { time: "14:38", num: "ICE 721", dest: "München Hbf", gleis: "2", note: "Gleisänderung → 9" },
        { time: "14:45", num: "S 3", dest: "Flughafen Terminal 1", gleis: "11", note: "pünktlich" },
        { time: "15:05", num: "IC 2024", dest: "Köln Hbf", gleis: "6", note: "fällt aus" }
    ];
    var trainQs = [
        { ann: "Achtung am Gleis vier! Der ICE fünfhundertvier nach Berlin Hauptbahnhof hat heute leider fünfzehn Minuten Verspätung.", q: "How many minutes is the ICE 504 to Berlin delayed?", opts: ["15 minutes", "5 minutes", "Cancelled", "On time"], ans: "15 minutes" },
        { ann: "Bitte beachten Sie: Der ICE siebenhunderteinundzwanzig nach München Hauptbahnhof fährt heute nicht von Gleis zwei, sondern von Gleis neun.", q: "Which platform does the ICE 721 to Munich depart from today?", opts: ["Gleis 9", "Gleis 2", "Gleis 7", "Gleis 4"], ans: "Gleis 9" },
        { ann: "Information zum IC zweitausendvierundzwanzig nach Köln Hauptbahnhof, Abfahrt fünfzehn Uhr fünf: Dieser Zug fällt heute leider aus.", q: "What happened to the 15:05 IC 2024 to Cologne?", opts: ["It is cancelled (fällt aus)", "It is 15 min late", "Platform changed to 11", "It leaves on time"], ans: "It is cancelled (fällt aus)" }
    ];
    var tqIdx = 0;
    document.getElementById("avTrain").innerHTML =
        '<div class="av-db-board">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><strong style="font-size:17px;color:#ffd54f;">Abfahrt · Frankfurt (Main) Hbf</strong><span style="font-size:12px;opacity:0.85;">DB Live Board</span></div>' +
            '<table class="av-db-table"><tr><th>Zeit</th><th>Zug</th><th>Ziel (Destination)</th><th>Gleis</th><th>Hinweis</th></tr>' +
                trains.map(function(t) {
                    var badge = t.note === "pünktlich" ? '<span style="color:#8cf5a6;">pünktlich</span>' : '<span class="av-delay">' + esc(t.note) + '</span>';
                    return '<tr><td><strong>' + t.time + '</strong></td><td>' + t.num + '</td><td>' + esc(t.dest) + '</td><td><strong>' + t.gleis + '</strong></td><td>' + badge + '</td></tr>';
                }).join("") +
            '</table>' +
        '</div>' +
        '<div class="de-stage-card" id="avTrainQBox"></div>';

    function renderTrainQ() {
        var q = trainQs[tqIdx % trainQs.length];
        var box = document.getElementById("avTrainQBox");
        box.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
                '<button type="button" class="de-btn-dark" id="avPlayAnn">&#128226; Play Station Announcement</button>' +
                '<button type="button" class="de-btn-light" id="avNextTrainQ">Next Announcement &rarr;</button>' +
            '</div>' +
            '<div style="font-family:Georgia,serif;font-size:18px;font-weight:700;color:#3c0811;margin-bottom:10px;">' + esc(q.q) + '</div>' +
            '<div class="de-quiz-options">' + q.opts.map(function(o) { return '<button type="button" class="de-quiz-opt" data-to="' + esc(o) + '">' + esc(o) + '</button>'; }).join("") + '</div>' +
            '<div id="avTrainFb" class="de-feedback-box"></div>';
        document.getElementById("avPlayAnn").onclick = function() { speakDe(q.ann, 0.85); };
        document.getElementById("avNextTrainQ").onclick = function() { tqIdx++; renderTrainQ(); };
        box.querySelectorAll("[data-to]").forEach(function(b) {
            b.onclick = function() {
                var ok = b.getAttribute("data-to") === q.ans;
                box.querySelectorAll("[data-to]").forEach(function(x) { x.disabled = true; if (x.getAttribute("data-to") === q.ans) x.classList.add("correct"); else if (x === b && !ok) x.classList.add("wrong"); });
                var fb = document.getElementById("avTrainFb");
                fb.innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Richtig!</strong> ' : '<strong style="color:#a31628;">&#10007; Answer: ' + esc(q.ans) + '</strong> — ') + '<em>"' + esc(q.ann) + '"</em>';
                fb.classList.add("shown");
                if (ok && window.deLogActivity) window.deLogActivity("drills", 1);
            };
        });
    }
    renderTrainQ();

    // === 3. Supermarket Receipt (Kassenbon & Preise) ===
    var shopQs = [
        { spk: "Das macht zusammen zwölf Euro fünfundfünfzig. Zahlen Sie bar oder mit Karte?", q: "You pay with a 20 € bill. How much change (Rückgeld) do you get?", opts: ["7,45 €", "8,45 €", "7,55 €", "6,45 €"], ans: "7,45 €", exp: "20,00 € - 12,55 € = 7,45 € Rückgeld." },
        { spk: "Eine Flasche Mineralwasser kostet neunundachtzig Cent plus fünfundzwanzig Cent Pfand.", q: "What is 'Pfand (0,25 €)' on a German supermarket receipt?", opts: ["Refundable bottle deposit", "Sales tax (MwSt)", "Shopping bag fee", "Cashier tip"], ans: "Refundable bottle deposit", exp: "Pfand is the bottle deposit you get back when returning bottles to the Pfandautomat." },
        { spk: "Möchten Sie den Kassenbon mitnehmen? Nein danke, ich brauche keinen Bon.", q: "What did the cashier ask you?", opts: ["Would you like to take the receipt?", "Do you have a loyalty card?", "Do you need a plastic bag?", "Would you like to pay by card?"], ans: "Would you like to take the receipt?", exp: "der Kassenbon / Bon = supermarket receipt." }
    ];
    var sqIdx = 0;
    document.getElementById("avShop").innerHTML =
        '<div class="av-receipt">' +
            '<div style="text-align:center;font-weight:800;font-size:16px;margin-bottom:6px;">MARKT BERLIN GmbH</div>' +
            '<div style="text-align:center;font-size:11.5px;border-bottom:1px dashed #666;padding-bottom:6px;margin-bottom:6px;">Alexanderplatz 12 · Kassenbon</div>' +
            '<div class="av-rec-row"><span>1x Vollkornbrot</span><span>2,80 €</span></div>' +
            '<div class="av-rec-row"><span>2x Bio-Milch 1L</span><span>2,98 €</span></div>' +
            '<div class="av-rec-row"><span>1x Gouda Käse</span><span>2,49 €</span></div>' +
            '<div class="av-rec-row"><span>1x Äpfel (1 kg)</span><span>3,14 €</span></div>' +
            '<div class="av-rec-row"><span>1x Mineralwasser</span><span>0,89 €</span></div>' +
            '<div class="av-rec-row"><span>+ PFAND EINWEG</span><span>0,25 €</span></div>' +
            '<div class="av-rec-row" style="border-top:1px dashed #333;margin-top:6px;padding-top:6px;font-weight:800;font-size:15px;"><span>SUMME EUR</span><span>12,55 €</span></div>' +
            '<div class="av-rec-row"><span>BAR GEGEBEN</span><span>20,00 €</span></div>' +
            '<div class="av-rec-row"><span>RÜCKGELD</span><span>7,45 €</span></div>' +
        '</div>' +
        '<div class="de-stage-card" id="avShopQBox"></div>';

    function renderShopQ() {
        var q = shopQs[sqIdx % shopQs.length];
        var box = document.getElementById("avShopQBox");
        box.innerHTML =
            '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
                '<button type="button" class="de-btn-dark" id="avPlayShop">&#9654; Play Cashier Audio</button>' +
                '<button type="button" class="de-btn-light" id="avNextShopQ">Next Question &rarr;</button>' +
            '</div>' +
            '<div style="font-family:Georgia,serif;font-size:18px;font-weight:700;color:#3c0811;margin-bottom:10px;">' + esc(q.q) + '</div>' +
            '<div class="de-quiz-options">' + q.opts.map(function(o) { return '<button type="button" class="de-quiz-opt" data-so="' + esc(o) + '">' + esc(o) + '</button>'; }).join("") + '</div>' +
            '<div id="avShopFb" class="de-feedback-box"></div>';
        document.getElementById("avPlayShop").onclick = function() { speakDe(q.spk, 0.85); };
        document.getElementById("avNextShopQ").onclick = function() { sqIdx++; renderShopQ(); };
        box.querySelectorAll("[data-so]").forEach(function(b) {
            b.onclick = function() {
                var ok = b.getAttribute("data-so") === q.ans;
                box.querySelectorAll("[data-so]").forEach(function(x) { x.disabled = true; if (x.getAttribute("data-so") === q.ans) x.classList.add("correct"); else if (x === b && !ok) x.classList.add("wrong"); });
                var fb = document.getElementById("avShopFb");
                fb.innerHTML = (ok ? '<strong style="color:#1f5c2a;">&#10003; Richtig!</strong> ' : '<strong style="color:#a31628;">&#10007; Answer: ' + esc(q.ans) + '</strong> — ') + esc(q.exp);
                fb.classList.add("shown");
                if (ok && window.deLogActivity) window.deLogActivity("drills", 1);
            };
        });
    }
    renderShopQ();
})();
