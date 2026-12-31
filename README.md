# AuraPrep

Free bilingual PWA for MP Board Class 10. Plain HTML, CSS and JavaScript.

## Publish
Copy these files into the repo root (keep your `.gitattributes`), push to `main`, then GitHub > Settings > Pages > Deploy from branch `main`, folder `/ (root)`.
Site: https://webxforyou.github.io/AuraPrep/

## Test on your PC
Run `python -m http.server 8000` in this folder and open http://localhost:8000 (opening index.html directly will not enable offline mode).

## Supabase
1. SQL Editor: run `supabase/schema.sql`.
2. Authentication > URL Configuration: Site URL `https://webxforyou.github.io/AuraPrep/`; redirect URLs `https://webxforyou.github.io/AuraPrep/**` and `http://localhost:8000/**`.
3. Keep "Confirm email" on. The built-in email sender is tightly limited, so set up custom SMTP before students sign up.
4. Paste the anon / publishable key into `js/config.js`, bump `CACHE_VERSION` in `service-worker.js`, push.

## Adding content
Edit `data/manifest.js` and add an `updates` entry. Put small offline files in `notes/`.
