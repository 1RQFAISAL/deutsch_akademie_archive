# DeutschAkademie — Personal German Learning Archive (Static Edition)

A static, GitHub Pages-ready version of **DeutschAkademie** converted from PHP/MAMP to pure **HTML, CSS, JavaScript, and JSON**.

## Features
- **Levels (`A1`, `A2`, `B1`, `B2`)**: Dynamic filtering via `URLSearchParams` (`?level=A1&cat=ALL`) reading from `data/lessons.json` + browser `localStorage`.
- **Daily German Stories**: Rotates automatically from `data/daily_stories.json` with a story selector.
- **Study, Practice, Sentences, Exam, Classroom, Dictionary, Certificate, Voice Lab, Resources**: All converted to static HTML/JS with zero PHP or MySQL required.
- **Audio Pronunciation**: Plays pre-cached Neural German MP3s (`pages/audio_cache/`) via pure-JS MD5 lookup, automatically falling back to the browser's Web Speech API (`de-DE`).
- **Local Progress Persistence**: Progress, custom lessons, resources, and classroom state are saved in your browser's `localStorage` via `js/static_adapter.js`.
