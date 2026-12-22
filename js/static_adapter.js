/* DeutschAkademie Static Adapter — Runs the full archive on GitHub Pages without PHP or MAMP */
(function () {
    'use strict';

    // Determine whether current page is inside /pages/ or at repo root
    var pathname = (window.location.pathname || '').replace(/\\/g, '/');
    var inPages = /\/pages\//.test(pathname);
    var ROOT = inPages ? '../' : './';
    var DATA_DIR = ROOT + 'data/';
    var PAGES_DIR = inPages ? './' : './pages/';

    window.DA_STATIC = {
        inPages: inPages,
        root: ROOT,
        dataDir: DATA_DIR,
        pagesDir: PAGES_DIR
    };

    var origFetch = window.fetch ? window.fetch.bind(window) : null;

    // ------------------------------------------------------------------
    // Pure-JS MD5 (matches PHP md5() for audio_cache lookup)
    // ------------------------------------------------------------------
    function md5(string) {
        function cmn(q, a, b, x, s, t) {
            a = add32(add32(a, q), add32(x, t));
            return add32((a << s) | (a >>> (32 - s)), b);
        }
        function ff(a, b, c, d, x, s, t) { return cmn((b & c) | ((~b) & d), a, b, x, s, t); }
        function gg(a, b, c, d, x, s, t) { return cmn((b & d) | (c & (~d)), a, b, x, s, t); }
        function hh(a, b, c, d, x, s, t) { return cmn(b ^ c ^ d, a, b, x, s, t); }
        function ii(a, b, c, d, x, s, t) { return cmn(c ^ (b | (~d)), a, b, x, s, t); }
        function add32(a, b) { return (a + b) & 0xFFFFFFFF; }

        function md5cycle(x, k) {
            var a = x[0], b = x[1], c = x[2], d = x[3];
            a = ff(a, b, c, d, k[0], 7, -680876936); d = ff(d, a, b, c, k[1], 12, -389564586); c = ff(c, d, a, b, k[2], 17, 606105819); b = ff(b, c, d, a, k[3], 22, -1044525330);
            a = ff(a, b, c, d, k[4], 7, -176418897); d = ff(d, a, b, c, k[5], 12, 1200080426); c = ff(c, d, a, b, k[6], 17, -1473231341); b = ff(b, c, d, a, k[7], 22, -45705983);
            a = ff(a, b, c, d, k[8], 7, 1770035416); d = ff(d, a, b, c, k[9], 12, -1958414417); c = ff(c, d, a, b, k[10], 17, -42063); b = ff(b, c, d, a, k[11], 22, -1990404162);
            a = ff(a, b, c, d, k[12], 7, 1804603682); d = ff(d, a, b, c, k[13], 12, -40341101); c = ff(c, d, a, b, k[14], 17, -1502002290); b = ff(b, c, d, a, k[15], 22, 1236535329);
            a = gg(a, b, c, d, k[1], 5, -165796510); d = gg(d, a, b, c, k[6], 9, -1069501632); c = gg(c, d, a, b, k[11], 14, 643717713); b = gg(b, c, d, a, k[0], 20, -373897302);
            a = gg(a, b, c, d, k[5], 5, -701558691); d = gg(d, a, b, c, k[10], 9, 38016083); c = gg(c, d, a, b, k[15], 14, -660478335); b = gg(b, c, d, a, k[4], 20, -405537848);
            a = gg(a, b, c, d, k[9], 5, 568446438); d = gg(d, a, b, c, k[14], 9, -1019803690); c = gg(c, d, a, b, k[3], 14, -187363961); b = gg(b, c, d, a, k[8], 20, 1163531501);
            a = gg(a, b, c, d, k[13], 5, -1444681467); d = gg(d, a, b, c, k[2], 9, -51403784); c = gg(c, d, a, b, k[7], 14, 1735328473); b = gg(b, c, d, a, k[12], 20, -1926607734);
            a = hh(a, b, c, d, k[5], 4, -378558); d = hh(d, a, b, c, k[8], 11, -2022574463); c = hh(c, d, a, b, k[11], 16, 1839030562); b = hh(b, c, d, a, k[14], 23, -35309556);
            a = hh(a, b, c, d, k[1], 4, -1530992060); d = hh(d, a, b, c, k[4], 11, 1272893353); c = hh(c, d, a, b, k[7], 16, -155497632); b = hh(b, c, d, a, k[10], 23, -1094730640);
            a = hh(a, b, c, d, k[13], 4, 681279174); d = hh(d, a, b, c, k[0], 11, -358537222); c = hh(c, d, a, b, k[3], 16, -722521979); b = hh(b, c, d, a, k[6], 23, 76029189);
            a = hh(a, b, c, d, k[9], 4, -640364487); d = hh(d, a, b, c, k[12], 11, -421815835); c = hh(c, d, a, b, k[15], 16, 530742520); b = hh(b, c, d, a, k[2], 23, -995338651);
            a = ii(a, b, c, d, k[0], 6, -198630844); d = ii(d, a, b, c, k[7], 10, 1126891415); c = ii(c, d, a, b, k[14], 15, -1416354905); b = ii(b, c, d, a, k[5], 21, -57434055);
            a = ii(a, b, c, d, k[12], 6, 1700485571); d = ii(d, a, b, c, k[3], 10, -1894986606); c = ii(c, d, a, b, k[10], 15, -1051523); b = ii(b, c, d, a, k[1], 21, -2054922799);
            a = ii(a, b, c, d, k[8], 6, 1873313359); d = ii(d, a, b, c, k[15], 10, -30611744); c = ii(c, d, a, b, k[6], 15, -1560198380); b = ii(b, c, d, a, k[13], 21, 1309151649);
            a = ii(a, b, c, d, k[4], 6, -145523070); d = ii(d, a, b, c, k[11], 10, -1120210379); c = ii(c, d, a, b, k[2], 15, 718787259); b = ii(b, c, d, a, k[9], 21, -343485551);
            x[0] = add32(a, x[0]); x[1] = add32(b, x[1]); x[2] = add32(c, x[2]); x[3] = add32(d, x[3]);
        }

        // Convert UTF-8 JS string to raw UTF-8 byte string
        var utf8 = unescape(encodeURIComponent(string));
        var n = utf8.length;
        var state = [1732584193, -271733879, -1732584194, 271733878];
        var i;
        for (i = 64; i <= n; i += 64) {
            var block = [];
            for (var j = 0; j < 64; j += 4) {
                block[j >> 2] = utf8.charCodeAt(i - 64 + j) + (utf8.charCodeAt(i - 64 + j + 1) << 8) +
                    (utf8.charCodeAt(i - 64 + j + 2) << 16) + (utf8.charCodeAt(i - 64 + j + 3) << 24);
            }
            md5cycle(state, block);
        }
        var tail = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        var rem = utf8.substring(i - 64);
        for (j = 0; j < rem.length; j++) tail[j >> 2] |= rem.charCodeAt(j) << ((j % 4) << 3);
        tail[j >> 2] |= 0x80 << ((j % 4) << 3);
        if (j > 55) { md5cycle(state, tail); tail = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; }
        tail[14] = n * 8;
        md5cycle(state, tail);

        var hex = '0123456789abcdef', out = '';
        for (i = 0; i < 4; i++) {
            for (j = 0; j < 4; j++) {
                var byteVal = (state[i] >> (j * 8)) & 0xFF;
                out += hex.charAt((byteVal >> 4) & 0x0F) + hex.charAt(byteVal & 0x0F);
            }
        }
        return out;
    }

    // ------------------------------------------------------------------
    // Cached JSON loaders
    // ------------------------------------------------------------------
    var cache = {};
    function loadJSON(name) {
        if (cache[name]) return cache[name];
        cache[name] = origFetch(DATA_DIR + name).then(function (r) {
            if (!r.ok) return null;
            return r.json();
        }).catch(function () { return null; });
        return cache[name];
    }

    function jsonResponse(obj, status) {
        return new Response(JSON.stringify(obj), {
            status: status || 200,
            headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
    }

    function parseQuery(urlStr) {
        var idx = urlStr.indexOf('?');
        return new URLSearchParams(idx >= 0 ? urlStr.slice(idx + 1) : '');
    }

    function readBody(init) {
        if (!init || !init.body) return {};
        if (typeof init.body === 'string') {
            try { return JSON.parse(init.body); } catch (e) {
                var p = new URLSearchParams(init.body);
                var o = {};
                p.forEach(function (v, k) { o[k] = v; });
                return o;
            }
        }
        if (init.body instanceof FormData) {
            var fd = {};
            init.body.forEach(function (v, k) { fd[k] = v; });
            return fd;
        }
        return {};
    }

    // ------------------------------------------------------------------
    // Audio / TTS handler (uses pre-cached MP3s, falls back to SpeechSynthesis)
    // ------------------------------------------------------------------
    var VOICES = {
        katja: 'de-DE-KatjaNeural',
        conrad: 'de-DE-ConradNeural',
        florian: 'de-DE-FlorianMultilingualNeural',
        seraphina: 'de-DE-SeraphinaMultilingualNeural'
    };

    var manifestSetPromise = null;
    function getAudioManifestSet() {
        if (!manifestSetPromise) {
            manifestSetPromise = loadJSON('audio_manifest.json').then(function (arr) {
                return new Set(Array.isArray(arr) ? arr : []);
            });
        }
        return manifestSetPromise;
    }

    function rateToKey(rate) {
        var r = parseFloat(rate);
        if (isNaN(r)) r = 0.7;
        if (r <= 0.25) return '0.1';
        if (r <= 0.55) return '0.4';
        if (r <= 0.85) return '0.7';
        return '1.0';
    }

    function resolveAudioInfo(text, rate, voiceKey) {
        var clean = String(text || '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
        var vKey = String(voiceKey || 'katja').toLowerCase().trim();
        if (!VOICES[vKey]) vKey = 'katja';
        var voice = VOICES[vKey];
        var rk = rateToKey(rate);
        var hash = md5('edge|' + voice + '|' + rk + '|' + clean);
        if (vKey !== 'katja') hash = vKey + '_' + hash;
        var mp3 = hash + '.mp3';
        return getAudioManifestSet().then(function (set) {
            if (set.has(mp3)) {
                return { ok: true, engine: 'neural', voice: voice, audio_url: PAGES_DIR + 'audio_cache/' + encodeURIComponent(mp3) };
            }
            return { ok: false, engine: 'browser_tts', voice: voice, text: clean, rate: parseFloat(rate) || 0.85 };
        });
    }

    window.DA_speakFallback = function (text, rate) {
        if (!('speechSynthesis' in window) || !text) return;
        try {
            window.speechSynthesis.cancel();
            var u = new SpeechSynthesisUtterance(String(text));
            u.lang = 'de-DE';
            var r = parseFloat(rate);
            u.rate = isNaN(r) ? 0.9 : Math.max(0.5, Math.min(1.25, r));
            window.speechSynthesis.speak(u);
        } catch (e) {}
    };

    window.DA_resolveAudioUrl = resolveAudioInfo;

    function handleSpeak(params) {
        var text = (params.get('text') || '').trim();
        var rate = params.get('rate') || '0.7';
        var voice = params.get('voice') || 'katja';
        if (!text) return Promise.resolve(jsonResponse({ ok: false, error: 'empty_text' }, 400));
        return resolveAudioInfo(text, rate, voice).then(function (info) {
            if (info.ok) return jsonResponse(info);
            return jsonResponse({ ok: false, error: 'not_cached_use_tts', text: text, rate: info.rate });
        });
    }

    // ------------------------------------------------------------------
    // User Progress Storage (localStorage seeded from data/user_progress.json)
    // ------------------------------------------------------------------
    var STORE_KEY = 'da_static_user_progress_v1';
    var ALLOWED_KEYS = [
        'de_mastered_sentences_v1', 'de_saved_sentences_v1', 'de_saved_words_sentences_v1',
        'de_srs_progress_v1', 'de_srs_today_v1', 'de_mistakes_v1', 'de_custom_vocab_v1',
        'de_reader_words_v1', 'de_daily_activity_v1', 'de_sentences_cols_v1', 'de_blitz_highscore_v1',
        'de_night_mode_v1', 'de_mock_history_v1', 'de_auto_umlaut_v1', 'de_tagebuch_v1',
        'de_lyrics_saved_v1', 'de_a2_mastered_v1', 'de_dual_voice_v1', 'de_last_location_v1',
        'de_scenarios_done_v1', '_updatedAt'
    ];

    function getLocalProgress() {
        try {
            var raw = localStorage.getItem(STORE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        return null;
    }

    function setLocalProgress(obj) {
        try { localStorage.setItem(STORE_KEY, JSON.stringify(obj)); } catch (e) {}
    }

    function handleUserStorage(params, init) {
        var action = params.get('action') || 'load';
        var existing = getLocalProgress();
        var basePromise = existing ? Promise.resolve(existing) : loadJSON('user_progress.json').then(function (d) {
            var seed = (d && typeof d === 'object') ? d : {};
            setLocalProgress(seed);
            return seed;
        });

        return basePromise.then(function (current) {
            if (action === 'load') {
                return jsonResponse({ ok: true, data: current });
            }
            if (action === 'save') {
                var payload = readBody(init);
                ALLOWED_KEYS.forEach(function (k) {
                    if (Object.prototype.hasOwnProperty.call(payload, k)) {
                        current[k] = payload[k];
                    }
                });
                current._updatedAt = Date.now();
                setLocalProgress(current);
                return jsonResponse({ ok: true, updatedAt: current._updatedAt });
            }
            return jsonResponse({ ok: false, error: 'Unknown action' });
        });
    }

    // ------------------------------------------------------------------
    // Classroom API (localStorage + data/classroom_curriculum.json)
    // ------------------------------------------------------------------
    var CLASS_KEY = 'da_static_classroom_state_v1';
    function getClassState() {
        try {
            var r = localStorage.getItem(CLASS_KEY);
            if (r) return Promise.resolve(JSON.parse(r));
        } catch (e) {}
        return loadJSON('classroom_state.json').then(function (d) {
            var s = (d && typeof d === 'object') ? d : { current_day: 1, completed_days: {}, student_name: 'Faisal Rakan', xp: 0, streak: 0 };
            try { localStorage.setItem(CLASS_KEY, JSON.stringify(s)); } catch (e) {}
            return s;
        });
    }
    function saveClassState(s) {
        try { localStorage.setItem(CLASS_KEY, JSON.stringify(s)); } catch (e) {}
    }

    function handleClassroomApi(params, init) {
        var body = readBody(init);
        var action = params.get('action') || body.action || 'state';
        return Promise.all([loadJSON('classroom_curriculum.json'), getClassState()]).then(function (res) {
            var cur = res[0] || { days: [] };
            var state = res[1] || {};
            var days = Array.isArray(cur) ? cur : (cur.days || cur.lessons || []);
            if (action === 'state' || action === 'status' || action === 'get_state' || action === 'overview') {
                return jsonResponse({ ok: true, state: state, curriculum: cur, days: days, total_days: days.length, static_mode: true });
            }
            if (action === 'lesson' || action === 'get_lesson' || action === 'get_day') {
                var dayNum = parseInt(params.get('day') || body.day || state.current_day || 1, 10);
                var lesson = days.find(function (d) { return parseInt(d.day, 10) === dayNum; }) || days[dayNum - 1] || days[0] || null;
                return jsonResponse({ ok: !!lesson, day: dayNum, lesson: lesson, state: state, static_mode: true });
            }
            if (action === 'save_step' || action === 'complete_step' || action === 'complete_day' || action === 'save_progress') {
                var dnum = parseInt(body.day || params.get('day') || state.current_day || 1, 10);
                state.completed_days = state.completed_days || {};
                if (action === 'complete_day') {
                    state.completed_days[String(dnum)] = { done: true, score: body.score || 100, at: new Date().toISOString() };
                    state.current_day = Math.min(days.length || 30, Math.max(state.current_day || 1, dnum + 1));
                    state.xp = (parseInt(state.xp, 10) || 0) + 100;
                }
                if (body.step) {
                    state.steps = state.steps || {};
                    state.steps[dnum + '_' + body.step] = true;
                }
                if (body.student_name) state.student_name = body.student_name;
                saveClassState(state);
                return jsonResponse({ ok: true, state: state, static_mode: true });
            }
            if (action === 'set_name' || action === 'update_profile') {
                if (body.name || body.student_name) state.student_name = body.name || body.student_name;
                saveClassState(state);
                return jsonResponse({ ok: true, state: state });
            }
            if (action === 'reset') {
                state = { current_day: 1, completed_days: {}, student_name: state.student_name || 'Student', xp: 0, streak: 0 };
                saveClassState(state);
                return jsonResponse({ ok: true, state: state });
            }
            return jsonResponse({ ok: true, state: state, curriculum: cur, static_mode: true });
        });
    }

    // ------------------------------------------------------------------
    // Global Search (client-side over exported JSON files)
    // ------------------------------------------------------------------
    function handleGlobalSearch(params) {
        var q = (params.get('q') || '').trim().toLowerCase();
        if (!q) return Promise.resolve(jsonResponse({ ok: true, results: [] }));
        return Promise.all([
            loadJSON('sentences_a1_data.json'),
            loadJSON('study_a1_data.json'),
            loadJSON('study_extras_data.json'),
            loadJSON('study_power_data.json'),
            loadJSON('gen2_a2_data.json'),
            loadJSON('lessons.json')
        ]).then(function (data) {
            var results = [];
            var sentences = data[0], study = data[1], stExt = data[2], power = data[3], g2 = data[4], lessons = data[5];

            function push(item) {
                if (results.length < 40) results.push(item);
            }

            if (Array.isArray(lessons)) {
                lessons.forEach(function (ls) {
                    var blob = ((ls.title || '') + ' ' + (ls.content || '') + ' ' + (ls.category || '') + ' ' + (ls.level || '')).toLowerCase();
                    if (blob.indexOf(q) !== -1) {
                        push({ group: 'Lessons (' + (ls.level || 'A1') + ')', title: ls.title, sub: (ls.category || '') + ' · ' + (ls.duration || 0) + ' min', audio: ls.title, link: PAGES_DIR + 'level.html?level=' + encodeURIComponent(ls.level || 'A1') });
                    }
                });
            }

            if (sentences && typeof sentences === 'object') {
                Object.keys(sentences).forEach(function (k) {
                    var arr = sentences[k];
                    if (!Array.isArray(arr)) return;
                    arr.forEach(function (s) {
                        var de = s.de || s.text || '';
                        var en = s.en || s.meaning || '';
                        if ((de + ' ' + en).toLowerCase().indexOf(q) !== -1) {
                            push({ group: 'Sentences', title: de, sub: en, audio: de, link: PAGES_DIR + 'sentences.html' });
                        }
                    });
                });
            }

            if (study && typeof study === 'object') {
                Object.keys(study).forEach(function (k) {
                    var arr = study[k];
                    if (!Array.isArray(arr)) return;
                    arr.forEach(function (w) {
                        var de = w.de || w.word || '';
                        var en = w.en || w.meaning || '';
                        if ((de + ' ' + en).toLowerCase().indexOf(q) !== -1) {
                            push({ group: 'Study · ' + k, title: (w.art ? w.art + ' ' : '') + de, sub: en, audio: de, link: PAGES_DIR + 'study.html' });
                        }
                    });
                });
            }

            if (stExt && Array.isArray(stExt.stories)) {
                stExt.stories.forEach(function (st) {
                    (st.lines || []).forEach(function (ln) {
                        if (((ln.de || '') + ' ' + (ln.en || '') + ' ' + (st.title || '')).toLowerCase().indexOf(q) !== -1) {
                            push({ group: 'Stories', title: ln.de || '', sub: (st.title || '') + ' — ' + (ln.en || ''), audio: ln.de || '', link: PAGES_DIR + 'study.html' });
                        }
                    });
                });
            }

            if (power && Array.isArray(power.alltag)) {
                power.alltag.forEach(function (al) {
                    if (((al.de || '') + ' ' + (al.en || '')).toLowerCase().indexOf(q) !== -1) {
                        push({ group: 'Alltag', title: al.de || '', sub: al.en || '', audio: al.de || '', link: PAGES_DIR + 'study.html' });
                    }
                });
            }

            if (g2 && Array.isArray(g2.a2_sentences)) {
                g2.a2_sentences.forEach(function (s) {
                    if (((s.de || '') + ' ' + (s.en || '')).toLowerCase().indexOf(q) !== -1) {
                        push({ group: 'A2 Sentences', title: s.de || '', sub: s.en || '', audio: s.de || '', link: PAGES_DIR + 'study.html' });
                    }
                });
            }

            // Custom vocab from localStorage
            var prog = getLocalProgress();
            if (prog && Array.isArray(prog.de_custom_vocab_v1)) {
                prog.de_custom_vocab_v1.forEach(function (cv) {
                    var lbl = (cv.art ? cv.art + ' ' : '') + (cv.word || '');
                    if ((lbl + ' ' + (cv.en || '')).toLowerCase().indexOf(q) !== -1) {
                        push({ group: 'My Dictionary', title: lbl, sub: cv.en || '', audio: lbl, link: PAGES_DIR + 'study.html' });
                    }
                });
            }

            return jsonResponse({ ok: true, results: results });
        });
    }

    // ------------------------------------------------------------------
    // Dictionary API (dict_cache.json + window.DE_DICTIONARY + localStorage)
    // ------------------------------------------------------------------
    function handleDictApi(params, init) {
        var body = readBody(init);
        var action = params.get('action') || body.action || 'lookup';
        var word = (params.get('word') || params.get('q') || body.word || '').trim();
        return loadJSON('dict_cache.json').then(function (cacheData) {
            var dict = (cacheData && typeof cacheData === 'object') ? cacheData : {};
            var wl = word.toLowerCase();

            if (action === 'lookup' || action === 'search' || action === 'get') {
                var hit = dict[wl] || dict[word];
                if (!hit && window.DE_DICTIONARY && typeof window.DE_DICTIONARY === 'object') {
                    var dHit = window.DE_DICTIONARY[wl] || window.DE_DICTIONARY[word];
                    if (dHit) hit = { word: word, meaning: dHit.meaning || dHit.en || String(dHit), pos: dHit.type || dHit.pos || '', example: dHit.example || '' };
                }
                if (!hit) {
                    // Case-insensitive search across keys
                    var matchKey = Object.keys(dict).find(function (k) { return k.toLowerCase() === wl; });
                    if (matchKey) hit = dict[matchKey];
                }
                if (hit) return jsonResponse({ ok: true, found: true, entry: hit, data: hit, word: word });
                return jsonResponse({
                    ok: true,
                    found: false,
                    word: word,
                    message: 'Not found in offline dictionary cache. Live AI lookup is disabled on static GitHub Pages.'
                });
            }
            if (action === 'list' || action === 'all') {
                var entries = Object.keys(dict).map(function (k) { return dict[k]; });
                return jsonResponse({ ok: true, entries: entries, count: entries.length });
            }
            if (action === 'status' || action === 'config') {
                return jsonResponse({ ok: true, static_mode: true, provider: 'offline_cache', configured: false });
            }
            return jsonResponse({ ok: true, static_mode: true, message: 'Offline dictionary mode active.' });
        });
    }

    // ------------------------------------------------------------------
    // Backup API (localStorage export/import)
    // ------------------------------------------------------------------
    function handleBackupApi(params) {
        var action = params.get('action') || 'info';
        var prog = getLocalProgress() || {};
        if (action === 'export' || action === 'download') {
            return Promise.resolve(jsonResponse({ ok: true, data: prog, exportedAt: new Date().toISOString() }));
        }
        return Promise.resolve(jsonResponse({ ok: true, static_mode: true, keys: Object.keys(prog).length }));
    }

    // ------------------------------------------------------------------
    // Offline AI Tutor / Gen4 / Gen5 / Live Call stubs
    // ------------------------------------------------------------------
    function handleAiOffline(endpoint, init) {
        var body = readBody(init);
        var msg = (body.message || body.prompt || body.text || '').trim();
        var reply = 'Static GitHub Pages Mode: Live AI backend (' + endpoint + ') is not available without a server. ' +
            'Use the full offline Study, Practice, Sentences, Exam, Dictionary, and Classroom modules anytime!' +
            (msg ? '\n\nYour message: "' + msg + '"' : '');
        return Promise.resolve(jsonResponse({
            ok: true,
            static_mode: true,
            configured: false,
            provider: 'offline',
            reply: reply,
            response: reply,
            text: reply,
            message: reply,
            feedback: reply,
            score: 0,
            corrections: []
        }));
    }

    // ------------------------------------------------------------------
    // Intercept fetch()
    // ------------------------------------------------------------------
    if (origFetch) {
        window.fetch = function (input, init) {
            var url = (typeof input === 'string') ? input : (input && input.url ? input.url : '');
            var cleanPath = url.split('?')[0].split('#')[0];

            // Rewrite *.php API calls
            if (/(?:^|\/)speak\.php$/.test(cleanPath)) return handleSpeak(parseQuery(url));
            if (/(?:^|\/)user_storage\.php$/.test(cleanPath)) return handleUserStorage(parseQuery(url), init);
            if (/(?:^|\/)classroom_api\.php$/.test(cleanPath)) return handleClassroomApi(parseQuery(url), init);
            if (/(?:^|\/)global_search\.php$/.test(cleanPath)) return handleGlobalSearch(parseQuery(url));
            if (/(?:^|\/)dict_api\.php$/.test(cleanPath)) return handleDictApi(parseQuery(url), init);
            if (/(?:^|\/)backup_api\.php$/.test(cleanPath)) return handleBackupApi(parseQuery(url));
            if (/(?:^|\/)lan_info\.php$/.test(cleanPath)) return Promise.resolve(jsonResponse({ ok: true, url: window.location.href, lan_url: window.location.href, static_mode: true }));
            if (/(?:^|\/)(?:ai_tutor|gen4_ai_api|gen5_ai_api|live_call_api)\.php$/.test(cleanPath)) {
                return handleAiOffline(cleanPath.split('/').pop(), init);
            }

            return origFetch(input, init);
        };
    }

    // Auto-rewrite any leftover navigation links ending in .php to .html on DOMContentLoaded
    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('a[href]').forEach(function (a) {
            var href = a.getAttribute('href');
            if (!href || /^(https?:|mailto:|tel:|#|javascript:)/i.test(href)) return;
            if (/\.php(\?|#|$)/i.test(href)) {
                var newHref = href.replace(/\.php(\?|#|$)/i, '.html$1');
                a.setAttribute('href', newHref);
            }
        });
    });
})();
