(function() {
    var panel = document.getElementById("panelFormular");
    if (!panel || panel.dataset.init) return;
    panel.dataset.init = "1";

    function esc(s) { return String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
    function norm(s) { return String(s || "").trim().toLowerCase().replace(/\s+/g, " "); }
    function speakDe(txt) {
        fetch("speak.php?rate=0.85&text=" + encodeURIComponent(txt)).then(function(r) { return r.json(); }).then(function(d) {
            if (d && d.ok && d.audio_url) new Audio(d.audio_url).play().catch(function() {});
        });
    }

    var glossary = [
        ["Vorname", "First name"], ["Nachname / Familienname", "Last name"],
        ["Geburtsdatum", "Date of birth (DD.MM.YYYY)"], ["PLZ (Postleitzahl)", "Postal / ZIP code"],
        ["Wohnort", "City of residence"], ["Staatsangehörigkeit", "Nationality"],
        ["Familienstand", "Marital status (ledig = single, verheiratet = married)"],
        ["Zahlungsart", "Payment method (Bar = cash, Karte / EC-Karte = card, Überweisung = bank transfer)"],
        ["Anreise / Abreise", "Arrival / Departure"], ["Unterschrift", "Signature"]
    ];

    var forms = [
        {
            id: "hotel", title: "1. Hotelanmeldung (Hotel Check-in · Goethe A1)",
            brief: "Ihr Freund <strong>Omar Al-Mansoor</strong> (geboren am <strong>12.04.1995</strong>) macht Urlaub in München. Er wohnt in <strong>Berlin (10115)</strong>, ist <strong>ledig</strong> und reist am <strong>18.06.</strong> an (für <strong>3 Nächte</strong>). Er möchte ein <strong>Einzelzimmer</strong> und bezahlt mit <strong>Kreditkarte</strong>.",
            fields: [
                { lbl: "Nachname (Familienname)", hint: "Last name", type: "text", accept: ["al-mansoor", "al mansoor", "mansoor"], show: "Al-Mansoor" },
                { lbl: "Vorname", hint: "First name", type: "text", accept: ["omar"], show: "Omar" },
                { lbl: "Geburtsdatum", hint: "DD.MM.YYYY", type: "text", accept: ["12.04.1995", "12.4.1995"], show: "12.04.1995" },
                { lbl: "PLZ / Wohnort", hint: "ZIP + City", type: "text", accept: ["10115 berlin", "10115, berlin", "berlin 10115"], show: "10115 Berlin" },
                { lbl: "Familienstand", hint: "Marital status", type: "select", opts: ["— wählen —", "ledig", "verheiratet", "geschieden"], accept: ["ledig"], show: "ledig" },
                { lbl: "Zimmertyp", hint: "Room type", type: "select", opts: ["— wählen —", "Einzelzimmer", "Doppelzimmer", "Familienzimmer"], accept: ["einzelzimmer"], show: "Einzelzimmer" },
                { lbl: "Anzahl der Nächte", hint: "Number of nights", type: "text", accept: ["3", "drei", "3 nächte"], show: "3" },
                { lbl: "Zahlungsart", hint: "Payment method", type: "select", opts: ["— wählen —", "Bar", "Kreditkarte", "Überweisung"], accept: ["kreditkarte"], show: "Kreditkarte" }
            ]
        },
        {
            id: "vhs", title: "2. Sprachkurs-Anmeldung (VHS Kurs · Goethe A1/A2)",
            brief: "<strong>Sara Lindner</strong> möchte an der Volkshochschule (VHS) einen <strong>Deutschkurs A2</strong> am <strong>Abend</strong> besuchen. Ihre Adresse ist <strong>Hauptstraße 24, 80331 München</strong>. Sie kommt aus <strong>Österreich</strong> (Staatsangehörigkeit: <strong>österreichisch</strong>) und zahlt per <strong>Überweisung</strong>.",
            fields: [
                { lbl: "Vorname", hint: "First name", type: "text", accept: ["sara"], show: "Sara" },
                { lbl: "Nachname", hint: "Last name", type: "text", accept: ["lindner"], show: "Lindner" },
                { lbl: "Straße / Hausnummer", hint: "Street & No.", type: "text", accept: ["hauptstraße 24", "hauptstrasse 24", "hauptstr. 24"], show: "Hauptstraße 24" },
                { lbl: "PLZ / Ort", hint: "ZIP + City", type: "text", accept: ["80331 münchen", "80331, münchen", "80331 muenchen"], show: "80331 München" },
                { lbl: "Staatsangehörigkeit", hint: "Nationality", type: "text", accept: ["österreichisch", "oesterreichisch", "österreich"], show: "österreichisch" },
                { lbl: "Kursniveau", hint: "Level", type: "select", opts: ["— wählen —", "A1", "A2"], accept: ["a2"], show: "A2" },
                { lbl: "Kurszeit", hint: "Time of day", type: "select", opts: ["— wählen —", "Vormittag (Morning)", "Nachmittag (Afternoon)", "Abend (Evening)"], accept: ["abend (evening)"], show: "Abend (Evening)" },
                { lbl: "Zahlungsart", hint: "Payment", type: "select", opts: ["— wählen —", "Bar", "EC-Karte", "Überweisung"], accept: ["überweisung"], show: "Überweisung" }
            ]
        },
        {
            id: "arzt", title: "3. Patientenbogen (Doctor Clinic Form · A2)",
            brief: "<strong>Karim Haddad</strong> (geboren am <strong>03.11.1992</strong>) hat heute einen Termin bei Dr. Becker. Er ist <strong>verheiratet</strong>, wohnt in <strong>Hamburg</strong> und ist bei der <strong>TK (Techniker Krankenkasse)</strong> versichert. Seine Telefonnummer ist <strong>0176 445566</strong>. Er hat <strong>keine Allergien</strong>.",
            fields: [
                { lbl: "Vorname", hint: "First name", type: "text", accept: ["karim"], show: "Karim" },
                { lbl: "Nachname", hint: "Last name", type: "text", accept: ["haddad"], show: "Haddad" },
                { lbl: "Geburtsdatum", hint: "DD.MM.YYYY", type: "text", accept: ["03.11.1992", "3.11.1992"], show: "03.11.1992" },
                { lbl: "Familienstand", hint: "Marital status", type: "select", opts: ["— wählen —", "ledig", "verheiratet"], accept: ["verheiratet"], show: "verheiratet" },
                { lbl: "Krankenkasse", hint: "Health insurance", type: "text", accept: ["tk", "techniker krankenkasse", "tk (techniker krankenkasse)"], show: "TK (Techniker Krankenkasse)" },
                { lbl: "Telefonnummer", hint: "Phone", type: "text", accept: ["0176 445566", "0176445566"], show: "0176 445566" },
                { lbl: "Allergien?", hint: "Allergies", type: "select", opts: ["— wählen —", "Ja", "Nein (keine)"], accept: ["nein (keine)"], show: "Nein (keine)" }
            ]
        }
    ];

    var fIdx = 0;

    function renderForm() {
        var f = forms[fIdx];
        var fieldsHtml = f.fields.map(function(fld, i) {
            var ctrl = fld.type === "select"
                ? ('<select id="fmFld_' + i + '" class="de-select" style="width:100%;box-sizing:border-box;">' + fld.opts.map(function(o) { return '<option value="' + esc(o) + '">' + esc(o) + '</option>'; }).join("") + '</select>')
                : ('<input id="fmFld_' + i + '" type="text" placeholder="' + esc(fld.hint) + '" style="width:100%;box-sizing:border-box;padding:7px 10px;border:1.5px solid #c99a3e;border-radius:6px;font-size:14px;">');
            return '<div style="margin-bottom:9px;">' +
                '<label style="display:block;font-size:12.5px;font-weight:800;color:#3c0811;margin-bottom:3px;">' + esc(fld.lbl) + ' <span style="font-weight:400;color:#7a6238;">(' + esc(fld.hint) + ')</span></label>' +
                ctrl +
                '<div id="fmFb_' + i + '" style="font-size:12px;margin-top:2px;"></div>' +
            '</div>';
        }).join("");

        panel.innerHTML =
            '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px;">' +
                forms.map(function(x, i) { return '<button type="button" class="' + (i === fIdx ? "de-btn-dark" : "de-btn-light") + '" data-fi="' + i + '">' + esc(x.title.split("(")[0].trim()) + '</button>'; }).join("") +
            '</div>' +
            '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:14px;align-items:start;">' +
                '<div>' +
                    '<div class="de-card" style="margin-bottom:12px;border-left:5px solid #3c0811;">' +
                        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><strong style="font-family:Georgia,serif;font-size:16.5px;color:#3c0811;">Read This Info Card</strong><button type="button" class="de-btn-light" style="padding:3px 9px;font-size:11.5px;" id="fmReadSpk">&#9654; Listen</button></div>' +
                        '<div style="font-family:Georgia,serif;font-size:15.5px;line-height:1.65;">' + f.brief + '</div>' +
                    '</div>' +
                    '<div class="de-card">' +
                        '<strong style="font-family:Georgia,serif;font-size:15.5px;color:#3c0811;display:block;margin-bottom:7px;">Official German Form Glossary</strong>' +
                        glossary.map(function(g) { return '<div style="font-size:12.5px;padding:3px 0;border-bottom:1px dashed rgba(201,154,62,0.45);"><strong>' + esc(g[0]) + ':</strong> ' + esc(g[1]) + '</div>'; }).join("") +
                    '</div>' +
                '</div>' +
                '<div class="de-card" style="border:2px solid #c99a3e;">' +
                    '<strong style="font-family:Georgia,serif;font-size:18px;color:#3c0811;display:block;margin-bottom:10px;border-bottom:1.5px dashed #c99a3e;padding-bottom:6px;">&#128203; ' + esc(f.title) + '</strong>' +
                    fieldsHtml +
                    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">' +
                        '<button type="button" class="de-btn-dark" id="fmCheckBtn">&#10003; Check Form</button>' +
                        '<button type="button" class="de-btn-light" id="fmFillAnsBtn">Show Model Answers</button>' +
                    '</div>' +
                    '<div id="fmScoreOut" style="margin-top:10px;font-weight:800;font-size:14.5px;"></div>' +
                '</div>' +
            '</div>';

        panel.querySelectorAll("[data-fi]").forEach(function(b) {
            b.onclick = function() { fIdx = parseInt(b.getAttribute("data-fi"), 10); renderForm(); };
        });
        document.getElementById("fmReadSpk").onclick = function() {
            speakDe(f.brief.replace(/<[^>]+>/g, ""));
        };
        document.getElementById("fmCheckBtn").onclick = function() {
            var okCnt = 0;
            f.fields.forEach(function(fld, i) {
                var el = document.getElementById("fmFld_" + i);
                var fb = document.getElementById("fmFb_" + i);
                var val = norm(el.value);
                var ok = fld.accept.indexOf(val) !== -1;
                if (ok) {
                    okCnt++;
                    el.style.borderColor = "#266039";
                    fb.innerHTML = '<span style="color:#266039;font-weight:700;">&#10003; Richtig!</span>';
                } else {
                    el.style.borderColor = "#8c2335";
                    fb.innerHTML = '<span style="color:#8c2335;font-weight:700;">&#10007; Expected: ' + esc(fld.show) + '</span>';
                }
            });
            var pct = Math.round((okCnt / f.fields.length) * 100);
            document.getElementById("fmScoreOut").innerHTML = '<span style="color:' + (pct >= 80 ? '#266039' : '#8c2335') + ';">Score: ' + okCnt + ' / ' + f.fields.length + ' (' + pct + '%)</span>';
            if (pct >= 70 && window.deLogActivity) window.deLogActivity("drills", 2);
        };
        document.getElementById("fmFillAnsBtn").onclick = function() {
            f.fields.forEach(function(fld, i) {
                var el = document.getElementById("fmFld_" + i);
                el.value = fld.show;
                el.style.borderColor = "#266039";
            });
        };
    }
    renderForm();
})();
