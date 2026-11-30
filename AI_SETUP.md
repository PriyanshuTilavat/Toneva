# Toneva AI integration setup

Toneva's static frontend cannot safely hold a private AI API key. This branch adds a separate Node.js backend with a **Replicate virtual try-on adapter**. Other providers (OpenAI, Gemini, Anthropic) are **not connected**: their keys alone cannot make them implement clothing transfer.

## Backend setup
1. Install Node.js 20 or newer.
2. From the project root, configure environment variables in your private shell or deployment service, based on `server/.env.example`. The sample file is not loaded automatically; do not commit your secret-filled version.
3. Configure `REPLICATE_API_TOKEN` and `REPLICATE_TRYON_VERSION` using a supported version of a try-on model accepting `human_img`, `garm_img` and `garment_des`. Model inputs vary, so verify the model API schema before use.
4. Set `FRONTEND_ORIGIN` to your exact frontend origin (e.g. `http://localhost:8000`) and run `node server/index.js`.
5. Serve the frontend via `python -m http.server 8000`. The UI expects `http://localhost:3000` for local development. For production, reverse-proxy `/api/*` to the backend on the same origin or change the public API base URL in `app.js` to the backend HTTPS URL.
6. Before public release, implement user authentication, provider-usage quotas/billing limits, persistent distributed rate limiting, image retention policy, deletion controls, abuse protection and tighter production error handling.

## AI capabilities
- **Virtual Try-On:** Replicate prediction create/status polling; images are sent to your configured backend and then to Replicate when explicitly requested.
- **Colour Studio:** local curated palettes; no API required.
- **Style Ideas:** local static cards; no API required.
- **Wardrobe:** session-local images; no API required.
- **OpenAI, Gemini, Anthropic:** placeholders only; add task-specific server adapters after choosing exact models and consent/data policies.

Do not expose real keys in HTML, JavaScript, README, Git history, browser storage or public environment files. Configure secrets with your backend hosting provider. Never put secrets in GitHub Actions unless the workflow needs them, and never put server secrets in frontend builds. Rotate any key that was ever publicly committed.

The included backend is an integration starter, not a hardened public production service. The Replicate model version is intentionally not guessed; model compatibility and required input fields must be checked before enabling.
