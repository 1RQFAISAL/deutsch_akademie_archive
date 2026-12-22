(function() {
    if (window.__dePowerupsUxV3) return;
    window.__dePowerupsUxV3 = true;

    var NIGHT_KEY = "de_night_mode_v1";
    var UMLAUT_KEY = "de_auto_umlaut_v1";

    var autoNightCss = `
body.de-night-mode .cefr-card, body.de-night-mode input:focus, body.de-night-mode select:focus, body.de-night-mode tbody tr:nth-child(even), body.de-night-mode tbody tr:hover, body.de-night-mode .level-badge, body.de-night-mode .welcome-note, body.de-night-mode .de-vid-cat-pill, body.de-night-mode .de-vid-cat-pill:hover, body.de-night-mode .de-vid-progress-bar, body.de-night-mode .de-vid-chap-dot, body.de-night-mode .de-vid-caption-strip, body.de-night-mode .de-hub-bar, body.de-night-mode .de-hub-tab, body.de-night-mode .de-hub-tab:hover, body.de-night-mode .de-btn-light, body.de-night-mode .de-btn-light:hover:not(:disabled), body.de-night-mode .de-select, body.de-night-mode .de-input, body.de-night-mode .de-textarea, body.de-night-mode .de-toolbar-row, body.de-night-mode .de-pill, body.de-night-mode .de-card, body.de-night-mode .de-dlg-item, body.de-night-mode .de-dlg-item:hover, body.de-night-mode .de-bubble, body.de-night-mode .de-bubble.who-B, body.de-night-mode .de-passage-box, body.de-night-mode .de-opt-btn, body.de-night-mode .de-opt-btn:hover, body.de-night-mode .de-q-exp, body.de-night-mode .de-phrase-chip, body.de-night-mode .de-model-box, body.de-night-mode .word-token:hover, body.de-night-mode .de-modal-box, body.de-night-mode .de-modal-x, body.de-night-mode .de-modal-info, body.de-night-mode .de-example-box, body.de-night-mode .de-pair-card, body.de-night-mode .de-syn-speak-btn, body.de-night-mode .de-saved-row, body.de-night-mode #deModalImgWrap img, body.de-night-mode .de-story-card-item, body.de-night-mode .de-story-meta-box, body.de-night-mode .de-story-audio-bar, body.de-night-mode .de-story-rate-select, body.de-night-mode .de-story-control-row, body.de-night-mode .de-story-speed-btn, body.de-night-mode .de-story-stop-btn, body.de-night-mode .de-story-save-btn, body.de-night-mode .de-story-shell, body.de-night-mode .de-story-modal-bar, body.de-night-mode .de-story-pill-btn, body.de-night-mode .de-story-pill-btn:hover, body.de-night-mode .de-story-card-box, body.de-night-mode .de-story-vocab-item, body.de-night-mode.de-level-page 
        #lessonsContainer > *, body.de-night-mode.de-level-page .lessons-grid > *, body.de-night-mode.de-level-page .de-lessons-list > *, body.de-night-mode.de-level-page body.de-focus-mode #lessonsContainer > *, body.de-night-mode.de-level-page body.de-focus-mode .lessons-grid > *, body.de-night-mode.de-level-page body.de-focus-mode .de-lessons-list > *, body.de-night-mode.de-level-page #lessonsContainer > *, body.de-night-mode.de-level-page 
        .de-lessons-grid > *, body.de-night-mode.de-level-page body.de-focus-mode .de-lessons-grid > *, body.de-night-mode.de-level-page .de-lessons-grid > *, body.de-night-mode.de-level-page .cefr-grid > *, body.de-night-mode .de-stat-pill, body.de-night-mode .de-stage-card, body.de-night-mode .de-fc-card, body.de-night-mode .de-fc-badge, body.de-night-mode .de-char-btn, body.de-night-mode .de-diktat-input, body.de-night-mode .de-feedback-box, body.de-night-mode .de-diff-cap, body.de-night-mode .de-diff-err, body.de-night-mode .de-satz-zone, body.de-night-mode .de-satz-bank, body.de-night-mode .de-word-tile, body.de-night-mode .de-word-tile:hover, body.de-night-mode .de-quiz-prog-track, body.de-night-mode .de-quiz-tag, body.de-night-mode .de-quiz-opt, body.de-night-mode .de-quiz-opt:hover:not(:disabled), body.de-night-mode .de-res-tab, body.de-night-mode .de-res-tab:hover, body.de-night-mode .de-res-input, body.de-night-mode .de-res-select, body.de-night-mode .de-res-btn-light, body.de-night-mode .de-res-btn-light:hover, body.de-night-mode .de-res-add-panel, body.de-night-mode .de-res-field input, body.de-night-mode .de-res-field select, body.de-night-mode .de-res-field textarea, body.de-night-mode .de-res-flash.err, body.de-night-mode .de-res-card, body.de-night-mode .de-res-badge, body.de-night-mode .de-res-icon-btn, body.de-night-mode .de-res-icon-btn.del:hover, body.de-night-mode.de-resources-page .de-res-toolbar, body.de-night-mode.de-resources-page .de-res-search, body.de-night-mode.de-resources-page .de-res-select, body.de-night-mode.de-resources-page .de-res-card, body.de-night-mode .de-progress-card, body.de-night-mode .de-progress-track, body.de-night-mode .de-sent-tab, body.de-night-mode .de-sent-tab:hover, body.de-night-mode .de-sent-controls-bar, body.de-night-mode .de-sent-search, body.de-night-mode .de-btn-light:hover, body.de-night-mode .de-toggle-seg, body.de-night-mode .de-sent-card, body.de-night-mode .de-sent-card.mastered, body.de-night-mode .de-sent-card.playing, body.de-night-mode .de-sent-cat-tag, body.de-night-mode .de-sent-master-btn, body.de-night-mode .de-sent-master-btn:hover, body.de-night-mode .de-sent-save-btn, body.de-night-mode .de-sent-save-btn:hover, body.de-night-mode .de-pagi-btn.prev, body.de-night-mode .de-pagi-btn.prev:hover:not(:disabled), body.de-night-mode .de-pagi-btn:disabled, body.de-night-mode .de-modal-close, body.de-night-mode .de-modal-body, body.de-night-mode .de-syl-pill, body.de-night-mode .de-saved-tab-btn, body.de-night-mode .de-ex-chip, body.de-night-mode .de-result-box, body.de-night-mode .de-filter-bar, body.de-night-mode .de-sub-tab, body.de-night-mode .de-vocab-card, body.de-night-mode .de-verb-card, body.de-night-mode .de-type-pill, body.de-night-mode .de-conj-cell, body.de-night-mode .de-perf-row, body.de-night-mode .de-gram-table, body.de-night-mode .de-gram-table tr:nth-child(even) td, body.de-night-mode .de-gram-ex-row, body.de-night-mode .wrap, body.de-night-mode .controls, body.de-night-mode button.pick, body.de-night-mode .card { background-color: #23151a !important; background-image: none !important; border-color: #8d6d31 !important; color: #f2e6ce !important; }
body.de-night-mode .motto, body.de-night-mode .cefr-card span, body.de-night-mode label, body.de-night-mode input[type="text"], body.de-night-mode input[type="email"], body.de-night-mode input[type="password"], body.de-night-mode input[type="tel"], body.de-night-mode input[type="number"], body.de-night-mode select, body.de-night-mode .de-vid-cat-pill, body.de-night-mode .de-vid-timeline-wrap, body.de-night-mode .de-vid-chap-dot, body.de-night-mode .de-vid-caption-strip, body.de-night-mode .de-vid-caption-strip strong, body.de-night-mode .de-subtitle, body.de-night-mode .de-hub-tab, body.de-night-mode .de-btn-light, body.de-night-mode .de-select, body.de-night-mode .de-input, body.de-night-mode .de-textarea, body.de-night-mode .de-pill, body.de-night-mode .de-dlg-item, body.de-night-mode .de-bubble-de, body.de-night-mode .de-bubble-en, body.de-night-mode .de-passage-box, body.de-night-mode .de-opt-btn, body.de-night-mode .de-q-exp, body.de-night-mode .de-form-row label, body.de-night-mode .de-phrase-chip, body.de-night-mode .de-sp-head, body.de-night-mode .de-sp-reveal, body.de-night-mode .de-modal-box, body.de-night-mode .de-modal-title, body.de-night-mode .de-modal-x, body.de-night-mode .de-pair-label, body.de-night-mode .de-syn-speak-btn, body.de-night-mode .de-story-meta-box, body.de-night-mode .de-story-rate-select, body.de-night-mode .de-story-speed-btn, body.de-night-mode .de-story-stop-btn, body.de-night-mode .de-story-save-btn, body.de-night-mode .de-story-pill-btn, body.de-night-mode .de-story-lines, body.de-night-mode .de-story-en-box, body.de-night-mode .de-stat-pill, body.de-night-mode .de-fc-badge, body.de-night-mode .de-fc-front, body.de-night-mode .de-fc-sub, body.de-night-mode .de-fc-answer, body.de-night-mode .de-fc-extra, body.de-night-mode .de-char-btn, body.de-night-mode .de-diktat-input, body.de-night-mode .de-diff-ok, body.de-night-mode .de-satz-en, body.de-night-mode .de-word-tile, body.de-night-mode .de-quiz-tag, body.de-night-mode .de-quiz-q, body.de-night-mode .de-quiz-sub, body.de-night-mode .de-quiz-opt, body.de-night-mode .de-res-subtitle, body.de-night-mode .de-res-tab, body.de-night-mode .de-res-input, body.de-night-mode .de-res-select, body.de-night-mode .de-res-btn-light, body.de-night-mode .de-res-field label, body.de-night-mode .de-res-field input, body.de-night-mode .de-res-field select, body.de-night-mode .de-res-field textarea, body.de-night-mode .de-res-card-title, body.de-night-mode .de-res-badge, body.de-night-mode .de-res-note, body.de-night-mode .de-res-empty, body.de-night-mode .de-sent-subtitle, body.de-night-mode .de-progress-head, body.de-night-mode .de-sent-tab, body.de-night-mode .de-sent-search, body.de-night-mode .de-toggle-btn, body.de-night-mode .de-sent-cat-tag, body.de-night-mode .de-sent-de, body.de-night-mode .de-sent-en, body.de-night-mode .de-sent-save-btn, body.de-night-mode .de-sent-empty, body.de-night-mode .de-pagi-btn.prev, body.de-night-mode .de-pagi-label, body.de-night-mode .de-modal-close, body.de-night-mode .de-syl-pill, body.de-night-mode .de-saved-tab-btn, body.de-night-mode .de-sec-heading, body.de-night-mode .de-sound-rule, body.de-night-mode .de-ex-chip, body.de-night-mode .de-result-de, body.de-night-mode .de-result-sub, body.de-night-mode .de-cal-de, body.de-night-mode .de-cal-en, body.de-night-mode .de-sub-tab, body.de-night-mode .de-vocab-word, body.de-night-mode .de-vocab-en, body.de-night-mode .de-vocab-ex, body.de-night-mode .de-verb-title, body.de-night-mode .de-verb-en, body.de-night-mode .de-type-pill, body.de-night-mode .de-conj-val, body.de-night-mode h1, body.de-night-mode p.sub, body.de-night-mode button.pick, body.de-night-mode .vname, body.de-night-mode .vmeta { color: #f3e4c6 !important; }
`;

    var baseCss = [
        /* Night Toggle Button inside Navbar */
        "#deNightToggleNav{display:inline-flex !important;align-items:center !important;gap:4px !important;background:rgba(245,213,138,0.14) !important;color:#f7e7c1 !important;border:1px solid rgba(212,170,82,0.75) !important;border-radius:999px !important;padding:3px 10px !important;margin-left:2px !important;font-family:system-ui,-apple-system,sans-serif !important;font-size:12px !important;font-weight:700 !important;line-height:1.25 !important;cursor:pointer !important;pointer-events:auto !important;position:relative !important;z-index:20 !important;transition:background 0.15s ease,color 0.15s ease !important;}",
        "#deNightToggleNav:hover{background:#d4aa52 !important;color:#2b060d !important;}",
        "body.de-night-mode #deNightToggleNav{background:#e6b95c !important;color:#1b090d !important;border-color:#fff0c7 !important;}",

        /* Toast Confirmation */
        "#deUxToast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#3c0811;color:#f7e7c1;border:1.5px solid #d4aa52;border-radius:999px;padding:7px 16px;font-family:system-ui,-apple-system,sans-serif;font-size:12.5px;font-weight:700;z-index:10050;box-shadow:0 6px 20px rgba(0,0,0,0.45);opacity:0;pointer-events:none;transition:opacity 0.2s ease;}",
        "#deUxToast.show{opacity:1;}",

        /* Core Archival Night Mode Surfaces */
        "body.de-night-mode{background-color:#12070a !important;color:#f2e6ce !important;}",
        "body.de-night-mode main section, body.de-night-mode main > section, body.de-night-mode .archive-box, body.de-night-mode .paper, body.de-night-mode .parchment, body.de-night-mode .content-box, body.de-night-mode .sheet{background-color:#1a0f13 !important;background-image:none !important;border-color:#9e7b38 !important;color:#f2e6ce !important;box-shadow:0 10px 34px rgba(0,0,0,0.65) !important;}",
        "body.de-night-mode h1, body.de-night-mode h2, body.de-night-mode h3, body.de-night-mode strong{color:#f6e2b3 !important;}",
        "body.de-night-mode p, body.de-night-mode li, body.de-night-mode label, body.de-night-mode td{color:#eadbc0 !important;}",
        "body.de-night-mode .de-card, body.de-night-mode .de-vocab-card, body.de-night-mode .de-verb-card, body.de-night-mode .de-stage-card, body.de-night-mode .de-res-card, body.de-night-mode .de-dlg-item, body.de-night-mode .de-dm-box, body.de-night-mode .de-gs-box{background:#24161a !important;border-color:#8d6d31 !important;color:#f2e6ce !important;}",
        "body.de-night-mode .de-hub-bar, body.de-night-mode .de-toolbar-row, body.de-night-mode .de-filter-bar, body.de-night-mode .de-res-toolbar, body.de-night-mode .de-fc-card, body.de-night-mode .de-result-box, body.de-night-mode .de-passage-box, body.de-night-mode .de-feedback-box, body.de-night-mode .de-model-box, body.de-night-mode .de-satz-zone, body.de-night-mode .de-bubble, body.de-night-mode .de-rdr-line, body.de-night-mode .de-dm-card, body.de-night-mode .de-gs-row{background:#1e1216 !important;border-color:#8d6d31 !important;color:#f2e6ce !important;}",
        "body.de-night-mode .de-bubble.who-B, body.de-night-mode .de-satz-bank, body.de-night-mode .de-perf-row, body.de-night-mode .de-dm-row, body.de-night-mode .de-q-exp{background:#2b1b20 !important;color:#e8d8b7 !important;border-color:#8d6d31 !important;}",
        "body.de-night-mode .de-bubble.active-line, body.de-night-mode .de-rdr-line.playing{background:#351f26 !important;border-color:#e6b333 !important;}",
        "body.de-night-mode .de-hub-tab, body.de-night-mode .de-sub-tab, body.de-night-mode .de-btn-light, body.de-night-mode .de-ex-chip, body.de-night-mode .de-opt-btn, body.de-night-mode .de-quiz-opt, body.de-night-mode .de-word-tile, body.de-night-mode .de-phrase-chip, body.de-night-mode .de-char-btn, body.de-night-mode .de-res-tab, body.de-night-mode .de-dm-btn.light, body.de-night-mode .de-gs-btn.light{background:#2d1c21 !important;border-color:#9e7b38 !important;color:#f5e3ba !important;}",
        "body.de-night-mode .de-hub-tab.active, body.de-night-mode .de-sub-tab.active, body.de-night-mode .de-btn-dark, body.de-night-mode .de-dlg-item.active, body.de-night-mode .de-opt-btn.picked, body.de-night-mode .de-word-tile.placed, body.de-night-mode .de-res-tab.active{background:#c99a3e !important;color:#1b0b0e !important;border-color:#e6b95c !important;}",
        "body.de-night-mode .de-spk-mini{background:#c99a3e !important;color:#1b0b0e !important;border-color:#e6b95c !important;}",
        "body.de-night-mode input[type='text'], body.de-night-mode input[type='search'], body.de-night-mode input[type='number'], body.de-night-mode select, body.de-night-mode textarea{background:#140c0f !important;color:#f7e7c1 !important;border-color:#9e7b38 !important;}",
        "body.de-night-mode .de-gram-table{background:#1e1216 !important;color:#f2e6ce !important;}",
        "body.de-night-mode .de-gram-table th{background:#4f101d !important;color:#f7e7c1 !important;border-color:#8d6d31 !important;}",
        "body.de-night-mode .de-gram-table td{border-color:#6b5225 !important;color:#f2e6ce !important;}",
        "body.de-night-mode .de-gram-table tr:nth-child(even) td{background:#27181d !important;}",
        "body.de-night-mode .de-gram-hi{color:#f5c156 !important;}",
        "body.de-night-mode .de-pill, body.de-night-mode .de-stat-pill, body.de-night-mode .de-type-pill, body.de-night-mode .de-fc-badge, body.de-night-mode .de-quiz-tag, body.de-night-mode .de-conj-cell{background:#2f1d23 !important;color:#f5d58a !important;border-color:#8d6d31 !important;}",
        "body.de-night-mode .de-gram-ex-row{background:#26171c !important;border-color:#8d6d31 !important;color:#f2e6ce !important;}",
        "body.de-night-mode [style*='color:#3c0811'], body.de-night-mode [style*='color: #3c0811'], body.de-night-mode [style*='color:#2c1412'], body.de-night-mode [style*='color: #2c1412']{color:#f6e2b3 !important;}",
        "body.de-night-mode [style*='color:#5c492c'], body.de-night-mode [style*='color:#6b4e24'], body.de-night-mode [style*='color:#4a351c'], body.de-night-mode [style*='color:#7a6238']{color:#d5c097 !important;}",
        "body.de-night-mode [style*='background:#fdf9f0'], body.de-night-mode [style*='background:#faf4e6'], body.de-night-mode [style*='background:#fffdf7'], body.de-night-mode [style*='background:#fff9eb']{background:#221419 !important;color:#f2e6ce !important;}",
        "body.de-night-mode .de-rdr-word.st-new{background:rgba(230,179,51,0.22) !important;}",
        "body.de-night-mode .de-rdr-word.st-learn{background:rgba(214,140,46,0.28) !important;}",

        /* Keep Feedback & Badges Clear in Night Mode */
        "body.de-night-mode .art-der{background:#1f4b6e !important;color:#fff !important;}",
        "body.de-night-mode .art-die{background:#8c2335 !important;color:#fff !important;}",
        "body.de-night-mode .art-das{background:#2e5b34 !important;color:#fff !important;}",
        "body.de-night-mode .de-quiz-opt.correct, body.de-night-mode .de-opt-btn.ok{background:#2e5b34 !important;color:#fff !important;border-color:#7bc484 !important;}",
        "body.de-night-mode .de-quiz-opt.wrong, body.de-night-mode .de-opt-btn.bad{background:#8c2335 !important;color:#fff !important;border-color:#e06c7f !important;}",

        /* Floating Auto-Umlaut Pill */
        "#deAutoUmlautPill{position:fixed;right:14px;bottom:14px;z-index:9990;background:#3c0811;color:#f7e7c1;border:1.5px solid #c99a3e;border-radius:999px;padding:6px 12px;font-family:system-ui,-apple-system,sans-serif;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,0.35);display:inline-flex;align-items:center;gap:6px;opacity:0.94;}",
        "#deAutoUmlautPill:hover{opacity:1;transform:translateY(-1px);}",
        "#deAutoUmlautPill.on{background:#2e5b34;border-color:#7bc484;color:#fff;}",

        /* Heatmap */
        ".de-hm-wrap{margin-top:10px;background:#fdf9f0;border:1px solid #d4aa52;border-radius:7px;padding:9px 11px;}",
        "body.de-night-mode .de-hm-wrap{background:#1e1216 !important;border-color:#8d6d31 !important;}",
        ".de-hm-head{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#5c492c;margin-bottom:6px;}",
        "body.de-night-mode .de-hm-head{color:#d3be96 !important;}",
        ".de-hm-grid{display:grid;grid-template-columns:repeat(21,minmax(0,1fr));gap:3px;}",
        ".de-hm-cell{aspect-ratio:1/1;border-radius:2px;background:#eadbc0;border:1px solid rgba(201,154,62,0.35);}",
        "body.de-night-mode .de-hm-cell{background:#2e1c22;border-color:rgba(184,145,67,0.25);}",
        ".de-hm-cell.lv1{background:#e2bd6b !important;}",
        ".de-hm-cell.lv2{background:#c58932 !important;}",
        ".de-hm-cell.lv3{background:#8c2335 !important;}",
        ".de-hm-cell.lv4{background:#3c0811 !important;border-color:#e6b333 !important;}",

        /* Print */
        "@media print{",
        "  body{background:#fff !important;color:#111 !important;margin:0 !important;padding:0 !important;}",
        "  header, footer, #deAutoUmlautPill, #deUxToast, .de-hub-bar, .de-toolbar-row, .de-filter-bar, .de-spk-mini, .de-btn-dark, .de-btn-light, .de-dm-backdrop, .de-gs-backdrop{display:none !important;}",
        "  main, .container, .main-container, main section, .archive-box{max-width:100% !important;width:100% !important;margin:0 !important;padding:10px !important;border:none !important;box-shadow:none !important;background:#fff !important;color:#111 !important;}",
        "  .de-card, .de-vocab-card, .de-verb-card, .de-stage-card{break-inside:avoid;border:1px solid #bbb !important;background:#fff !important;box-shadow:none !important;color:#111 !important;}",
        "  .de-gram-table th{background:#3c0811 !important;color:#fff !important;-webkit-print-color-adjust:exact;print-color-adjust:exact;}",
        "  body.de-printing-cert .de-exam-shell > *:not(#panelMockExam){display:none !important;}",
        "  body.de-printing-cert #panelMockExam > *:not(#deMockCertWrap){display:none !important;}",
        "  body.de-printing-cert #deMockCertWrap{display:block !important;border:6px double #8a6420 !important;padding:34px !important;background:#fffdf7 !important;-webkit-print-color-adjust:exact;print-color-adjust:exact;}",
        "}"
    ].join("\n");

    var oldSt = document.getElementById("dePowerupsUxStyle");
    if (oldSt) oldSt.remove();
    var st = document.createElement("style");
    st.id = "dePowerupsUxStyle";
    st.textContent = autoNightCss + "\n" + baseCss;
    document.head.appendChild(st);

    var toastTimer = null;
    function showToast(msg) {
        var t = document.getElementById("deUxToast");
        if (!t) {
            t = document.createElement("div");
            t.id = "deUxToast";
            document.body.appendChild(t);
        }
        t.textContent = msg;
        t.classList.add("show");
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function() { t.classList.remove("show"); }, 1600);
    }

    function applyNightMode(isOn) {
        document.body.classList.toggle("de-night-mode", !!isOn);
        var btn = document.getElementById("deNightToggleNav");
        if (btn) {
            btn.innerHTML = isOn ? "&#9728; Light" : "&#9790; Night";
            btn.setAttribute("aria-pressed", isOn ? "true" : "false");
            btn.title = isOn ? "Switch to Archival Cream Mode (Alt+N)" : "Switch to Archival Night Mode (Alt+N)";
        }
    }

    window.deToggleNightMode = function() {
        var next = !document.body.classList.contains("de-night-mode");
        try { localStorage.setItem(NIGHT_KEY, JSON.stringify(next)); } catch (e) {}
        applyNightMode(next);
        showToast(next ? "☾ Archival Night Mode ON" : "☀ Archival Cream Mode ON");
    };

    function mountNightButton() {
        var existing = document.getElementById("deNightToggleNav");
        if (existing) existing.remove();
        var nav = document.querySelector("header nav") || document.querySelector("nav");
        if (!nav) return;

        var sep = document.createElement("span");
        sep.style.cssText = "color:rgba(212,170,82,0.55);margin:0 7px;";
        sep.textContent = "|";

        var btn = document.createElement("button");
        btn.type = "button";
        btn.id = "deNightToggleNav";
        btn.addEventListener("click", function(e) {
            e.preventDefault();
            e.stopPropagation();
            window.deToggleNightMode();
        });

        nav.appendChild(sep);
        nav.appendChild(btn);

        var isOn = false;
        try { isOn = !!JSON.parse(localStorage.getItem(NIGHT_KEY) || "false"); } catch (e) {}
        applyNightMode(isOn);
    }

    mountNightButton();

    window.addEventListener("de-storage-synced", function() {
        try { applyNightMode(!!JSON.parse(localStorage.getItem(NIGHT_KEY) || "false")); } catch (e) {}
    });

    // === Auto-Umlaut Floating Pill (Alt+U) ===
    var autoUmlautOn = false;
    try { autoUmlautOn = !!JSON.parse(localStorage.getItem(UMLAUT_KEY) || "false"); } catch (e) {}

    var oldPill = document.getElementById("deAutoUmlautPill");
    if (oldPill) oldPill.remove();
    var pill = document.createElement("button");
    pill.id = "deAutoUmlautPill";
    pill.type = "button";
    pill.title = "Auto-Umlaut (ae→ä, oe→ö, ue→ü, sz→ß). Shortcut: Alt+U. Tip: a: o: u: s: always work!";
    function renderPill() {
        pill.className = autoUmlautOn ? "on" : "";
        pill.innerHTML = "<span>ÄÖÜ</span><span>" + (autoUmlautOn ? "ON" : "OFF") + "</span>";
    }
    var lastEditableEl = null;
    document.addEventListener("focusin", function(e) {
        var el = e.target;
        if (el && (el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && ["text", "search", ""].indexOf((el.type || "").toLowerCase()) !== -1)) && el.id !== "deNumInput") {
            lastEditableEl = el;
        }
    }, true);

    function convertGermanStr(str, useAuto) {
        if (!str) return str;
        var out = str
            .replace(/a:/g, "ä").replace(/o:/g, "ö").replace(/u:/g, "ü")
            .replace(/A:/g, "Ä").replace(/O:/g, "Ö").replace(/U:/g, "Ü")
            .replace(/s:/g, "ß");
        if (useAuto) {
            out = out
                .replace(/ae/g, "ä").replace(/Ae|AE/g, "Ä")
                .replace(/oe/g, "ö").replace(/Oe|OE/g, "Ö")
                .replace(/sz/g, "ß")
                .replace(/(^|[^qeaQEA])ue/g, "$1ü")
                .replace(/(^|[^qeaQEA])(Ue|UE)/g, "$1Ü");
        }
        return out;
    }

    function /* umlaut disabled */ {
        if (!el || (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA")) return;
        if (el.tagName === "INPUT" && ["text", "search", ""].indexOf((el.type || "").toLowerCase()) === -1) return;
        if (el.id === "deNumInput") return;
        var val = el.value;
        if (!val) return;
        var pos = (typeof el.selectionStart === "number") ? el.selectionStart : val.length;
        var before = val.slice(0, pos);
        var after = val.slice(pos);
        var convBefore = convertGermanStr(before, autoUmlautOn);
        var convAfter = forceWhole ? convertGermanStr(after, autoUmlautOn) : after;
        var nextVal = convBefore + convAfter;
        if (nextVal !== val) {
            el.value = nextVal;
            try { el.selectionStart = el.selectionEnd = convBefore.length; } catch (err) {}
        }
    }

    pill.addEventListener("click", function() {
        autoUmlautOn = !autoUmlautOn;
        try { localStorage.setItem(UMLAUT_KEY, JSON.stringify(autoUmlautOn)); } catch (e) {}
        renderPill();
        if (autoUmlautOn && lastEditableEl) {
            /* umlaut disabled */
        }
        showToast(autoUmlautOn ? "ÄÖÜ Auto-Umlaut ON (ae→ä, oe→ö, ue→ü, sz→ß)" : "ÄÖÜ Auto-Umlaut OFF (a: o: u: s: still active)");
    });
    renderPill();
    /* umlaut pill removed */

    document.addEventListener("keydown", function(e) {
        if (e.altKey && e.key.toLowerCase() === "n") {
            e.preventDefault();
            window.deToggleNightMode();
        } 
    });

    if (false) document.addEventListener("input", function(e) {
        var el = e.target;
        var isPaste = e && e.inputType && e.inputType.indexOf("Paste") !== -1;
        /* umlaut disabled */
    }, true);

    // === Heatmap inside Daily Mission Modal ===
    function fmtKey(d) {
        var m = d.getMonth() + 1, day = d.getDate();
        return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
    }
    function renderHeatmapInDaily() {
        var modal = document.getElementById("deMissionModal");
        if (!modal) return;
        var box = modal.querySelector(".de-dm-box");
        if (!box) return;
        var hm = document.getElementById("deStudyHeatmapBox");
        if (!hm) {
            hm = document.createElement("div");
            hm.id = "deStudyHeatmapBox";
            hm.className = "de-hm-wrap";
            var syncRow = box.querySelector(".de-dm-row");
            if (syncRow) box.insertBefore(hm, syncRow);
            else box.appendChild(hm);
        }
        var act = {};
        try { act = JSON.parse(localStorage.getItem("de_daily_activity_v1") || "{}"); } catch (e) {}
        var days = (act && act.days) ? act.days : {};
        var cells = [], activeDays = 0, totalPts = 0;
        for (var i = 83; i >= 0; i--) {
            var d = new Date(Date.now() - i * 86400000);
            var k = fmtKey(d), rec = days[k] || {};
            var sc = (rec.sentences || 0) + (rec.cards || 0) + (rec.drills || 0) + (rec.stories || 0);
            if (sc > 0) activeDays++;
            totalPts += sc;
            var lv = sc >= 15 ? "lv4" : (sc >= 8 ? "lv3" : (sc >= 4 ? "lv2" : (sc >= 1 ? "lv1" : "")));
            cells.push('<div class="de-hm-cell ' + lv + '" title="' + k + ': ' + sc + ' actions"></div>');
        }
        hm.innerHTML = '<div class="de-hm-head"><strong>12-Week Study Heatmap</strong><span>' + activeDays + ' active days · ' + totalPts + ' actions</span></div><div class="de-hm-grid">' + cells.join("") + '</div>';
    }
    var origOpenMission = window.openMissionModal;
    if (typeof origOpenMission === "function") {
        window.openMissionModal = function() {
            origOpenMission();
            renderHeatmapInDaily();
        };
    }

    window.dePrintCheatSheet = function() {
        document.body.classList.remove("de-printing-cert");
        window.print();
    };
})();

// === Global Selection -> Open in Trilingual Lexicon ===
(function() {
    if (window.__deLexiconPopLoaded) return;
    window.__deLexiconPopLoaded = true;
    var fname = (window.location.pathname.split("/").pop() || "").toLowerCase();
    if (fname === "dictionary.html") return;
    var phpBase = (window.location.pathname.indexOf("/pages/") !== -1) ? "" : "php/";
    var pop = document.createElement("button");
    pop.type = "button";
    pop.id = "deLexSelPop";
    pop.innerHTML = "&#128214; Lexicon";
    pop.style.cssText = "position:fixed;display:none;z-index:10030;background:#3c0811;color:#f7e7c1;border:1.5px solid #d4aa52;border-radius:999px;padding:5px 12px;font-family:system-ui,sans-serif;font-size:12px;font-weight:800;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,0.42);";
    document.body.appendChild(pop);
    var curWord = "";
    pop.addEventListener("mousedown", function(e) { e.preventDefault(); });
    pop.addEventListener("click", function() {
        if (!curWord) return;
        window.open(phpBase + "dictionary.html?q=" + encodeURIComponent(curWord), "_blank");
        pop.style.display = "none";
    });
    function hidePop() { pop.style.display = "none"; curWord = ""; }
    document.addEventListener("mouseup", function(e) {
        if (e.target === pop) return;
        var tag = e.target && e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") { hidePop(); return; }
        setTimeout(function() {
            var sel = window.getSelection();
            var txt = sel ? String(sel.toString() || "").trim() : "";
            if (txt.length < 2 || txt.length > 36 || txt.indexOf("\n") !== -1 || !/[A-Za-zÄÖÜäöüß\u0600-\u06FF]/.test(txt)) {
                hidePop(); return;
            }
            if (!sel.rangeCount) { hidePop(); return; }
            var rect = sel.getRangeAt(0).getBoundingClientRect();
            if (!rect || (rect.width === 0 && rect.height === 0)) { hidePop(); return; }
            curWord = txt.replace(/^[\s.,!?;:„“"()]+|[\s.,!?;:„“"()]+$/g, "");
            if (curWord.length < 2) { hidePop(); return; }
            pop.style.left = Math.max(10, Math.min(window.innerWidth - 115, rect.left + rect.width / 2 - 48)) + "px";
            pop.style.top = Math.max(10, rect.top - 38) + "px";
            pop.style.display = "block";
        }, 15);
    });
    document.addEventListener("scroll", hidePop, true);
    document.addEventListener("keydown", function(e) { if (e.key === "Escape") hidePop(); });
})();
