# TONEVA Web App

Responsive, mobile-first fashion studio website / installable PWA.

## Included working features
- Responsive navigation with Home, Virtual Try-On, Colour Studio, Style Ideas and My Wardrobe.
- Upload personal and garment images and create a side-by-side local preview.
- Explore four colour palettes and colour combinations.
- Filter outfit inspiration cards.
- Add and remove clothing photos from a browser-session wardrobe.
- PWA manifest and service worker for install/offline shell support.

## Important limitation
The Virtual Try-On function is a local side-by-side preview. It does **not** realistically transfer a garment onto a person. Real AI try-on requires a secure backend, an AI provider account, and potentially paid usage. Never expose API keys in `app.js` or browser code.

## Run locally
You can open `index.html` directly for most features. For PWA installation and service-worker behaviour, serve the folder over HTTPS or localhost, for example:
```bash
python -m http.server 8000
```
Then visit `http://localhost:8000`.

## Publish later
A static site host can publish this folder. Free tiers may be available, but domain names, usage limits and terms vary. A parent/guardian or trusted adult should supervise account creation and any payments.

## Privacy
Selected images are previewed locally using browser object URLs and are not uploaded by this starter. The wardrobe is session-only and clears when the page is closed. Do not upload someone else's photo without permission. Before enabling any cloud AI, add explicit consent, private storage, short retention, and deletion controls.
