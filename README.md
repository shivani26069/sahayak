# Sahayak Live

Voice-first form-filling helper. Gemini hears the person, understands them, answers, and speaks back (Hindi, Telugu, English).

## Run

```bash
cp .env.example .env     # then paste GEMINI_API_KEY=... into .env   (Windows: copy .env.example .env)
npm run check            # tests your key, models, voice in 3 languages and speech understanding. Run this first.
npm start                # open http://localhost:3000 in Chrome
```

`npm run check` prints PASS/FAIL for each piece and tells you the exact fix when something fails
(wrong key, retired model name, rate limit, no internet). The server also does a quick version of this every time it starts.
The mic needs `http://localhost` or `https://`. For a phone demo use a tunnel: `cloudflared tunnel --url http://localhost:3000`.

## Deploy to Netlify

This project uses a Netlify Function for its `/api/*` endpoints; `netlify.toml` routes those requests to the function
and publishes the browser app from `public/`. Connect this folder to Netlify (or deploy it with the Netlify CLI).
In the Netlify site settings, add `GEMINI_API_KEY` as an environment variable with Functions scope, then deploy.
You can also set `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`, `GEMINI_TTS_MODEL`, `GEMINI_TTS_FALLBACK_MODELS`,
and `GEMINI_TTS_VOICE` there to override the defaults. Keep the key in Netlify's environment-variable settings;
do not put it in `netlify.toml` or a committed `.env` file. Redeploy after changing environment variables.

## How it works

```
 Tap to talk ─ record (stops by itself when you stop speaking) ─► POST /api/voice
      one Gemini request: hears the audio + sees the WHOLE form + recent chat ─► {transcript, action, reply, replyLang, box}
 action: next / prev / repeat / slow / normal / goto (jump to a box) / answer (a question) / staff / unclear
      reply ─► POST /api/tts ─► Gemini voice (WAV) ─► speaker           (browser voice if TTS is unavailable)
```

- **Questions in between:** every request includes all boxes (label, what to write, done / current) and the last few turns,
  so it can answer about any part of the form ("what do I write in mobile number?", "how many are left?", "what is a nominee?")
  and jump ("take me to the signature"). It replies in the language the person spoke.
- **Aadhaar-style numbers are never sent to the AI** (only that a number goes in that box).
- **Failures are reported, not hidden.** The app says what is wrong in the person's language and shows a small code
  (`[quota]`, `[key]`, `[model]`, `[network]`); the server terminal prints the full detail.
- **Model drift:** model names change. The server tries `GEMINI_MODEL`, then the fallbacks, and remembers what works.
  Gemini 3.x "thinking" is set to minimal so it cannot use up the answer budget.
- **Guided view:** Page 1 / Page 2 tabs and zoom +/- (and drag to move) on the form while the AI guides.
  The view re-centres on the box automatically when you go to the next one. The "filled form" screen keeps its own Bigger / Smaller.

## Files

`server.js` backend (no dependencies) · `public/index.html` UI · `public/app.js` app logic · `public/img/` logo + form pages ·
`test/` developer-only end-to-end tests with a mock Gemini (`python3 test/run.py`, needs Playwright; not needed to run the app).

## Not yet done

- The in-app "About" text still says the voice is pre-scripted and no AI is used. It is no longer true: audio and text go to Google. Update it.
- Free-tier limits are low (about 10 requests/minute). A turn costs 2 requests (understand + speak); repeated lines are cached.
