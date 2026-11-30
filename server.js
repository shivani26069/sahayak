// Sahayak live-voice backend. Zero dependencies, Node >= 20.6.
// Keeps API keys on the server and exposes these endpoints to the browser:
//   POST /api/voice  {lang, audio(base64), mime, i, total, step, form, history} -> {transcript, action, reply, replyLang, box}
//   POST /api/tts    {text, lang, pace}                                         -> audio/wav
//   GET  /api/health                                                            -> what is configured
//   GET  /api/diag   (localhost only) live self-test of key, models, TTS, voice
//   (optional Sarvam path: /api/stt, /api/agent)
// Run:  npm start        |  self-test:  npm run check
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

/* ---------- .env loader (so it works with plain `node server.js`, on Windows too) ---------- */
(function loadEnv() {
  const p = path.join(__dirname, ".env");
  if (!fs.existsSync(p)) return;
  for (let line of fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "").split(/\r?\n/)) {
    line = line.trim();
    if (!line || line[0] === "#") continue;
    const m = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v[0] === '"' && v.endsWith('"')) || (v[0] === "'" && v.endsWith("'"))) v = v.slice(1, -1);
    else v = v.replace(/\s+#.*$/, "");
    if (v !== "" && !process.env[m[1]]) process.env[m[1]] = v;
  }
})();

const E = process.env;
const clean = s => String(s || "").replace(/[\r\n\s"']/g, ""); // keys never contain whitespace or quotes
const PORT = +E.PORT || 3000;
const SARVAM_KEY = clean(E.SARVAM_API_KEY);
const GEMINI_KEY = clean(E.GEMINI_API_KEY);
const GEMINI_BASE = (E.GEMINI_BASE || "https://generativelanguage.googleapis.com").replace(/\/+$/, "");
const SPEAKER = E.SARVAM_SPEAKER || "shubh";
const TTS_MODEL = E.SARVAM_TTS_MODEL || "bulbul:v3";
const STT_MODEL = E.SARVAM_STT_MODEL || "saaras:v3";
const GEMINI_TTS_VOICE = E.GEMINI_TTS_VOICE || "Kore";
const TTS_PROVIDER = (E.TTS_PROVIDER || "gemini").toLowerCase();
const uniq = a => [...new Set(a.map(s => String(s || "").trim()).filter(Boolean))];
// Model chains: the first one that works is remembered and tried first next time.
// Free-tier quotas are per model, so falling through to the next model also helps when one is rate limited.
const TEXT_MODELS = uniq([E.GEMINI_MODEL || "gemini-3.5-flash-lite", ...(E.GEMINI_FALLBACK_MODELS || "gemini-3.5-flash,gemini-2.5-flash-lite,gemini-2.5-flash").split(",")]);
const TTS_MODELS = uniq([E.GEMINI_TTS_MODEL || "gemini-3.8-flash-lite-tts", ...(E.GEMINI_TTS_FALLBACK_MODELS || "gemini-3.8-flash-tts,gemini-2.5-flash-preview-tts,gemini-3.1-flash-tts-preview").split(",")]);
const good = { text: null, tts: null };

const LANGS = { "hi-IN": "Hindi", "te-IN": "Telugu", "en-IN": "Indian English" };
const ACTIONS = ["next", "prev", "repeat", "slow", "normal", "goto", "answer", "staff", "unclear"];
const SILENT = ["next", "prev", "repeat", "slow", "normal", "goto"]; // the app speaks the next prompt itself

/* ---------- tiny helpers ---------- */
const readBody = (req, limit = 8e6) =>
  new Promise((res, rej) => {
    const chunks = []; let n = 0;
    req.on("data", c => { n += c.length; if (n > limit) { rej(new Error("too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => res(Buffer.concat(chunks)));
    req.on("error", rej);
  });
const parseJSONBody = async (req, limit) => { try { return JSON.parse((await readBody(req, limit)).toString() || "{}"); } catch { throw new ApiError("bad_request", 400, "invalid JSON body"); } };
const json = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json" }); res.end(JSON.stringify(obj)); };
const sha = s => crypto.createHash("sha1").update(s).digest("hex");
const str = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f]+/g, " ").slice(0, n);

// Small LRU so repeated prompts (same step, same language) cost nothing after the first time.
const cache = new Map();
const cacheGet = k => { if (!cache.has(k)) return null; const v = cache.get(k); cache.delete(k); cache.set(k, v); return v; };
const cacheSet = (k, v) => { cache.set(k, v); if (cache.size > 400) cache.delete(cache.keys().next().value); };

function pcmToWav(pcm, rate = 24000, ch = 1, bits = 16) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(ch, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * ch * bits / 8, 28); h.writeUInt16LE(ch * bits / 8, 32); h.writeUInt16LE(bits, 34);
  h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

/* ---------- Gemini call with classification, retries and model fallback ---------- */
class ApiError extends Error { constructor(code, status, detail) { super(detail); this.code = code; this.status = status; this.detail = detail; } }
const shortErr = j => { const e = j && j.error; return (e ? `${e.status || ""} ${e.message || ""}` : JSON.stringify(j || {})).trim().slice(0, 240); };
function classify(status, j) {
  const e = (j && j.error) || {}, blob = `${e.message || ""} ${JSON.stringify(e.details || "")}`;
  if (/API_KEY_INVALID|API key not valid|API key expired|API_KEY_/i.test(blob) || status === 401) return "key";
  if (status === 429 || e.status === "RESOURCE_EXHAUSTED") return "quota";
  if (status === 404 || /is not found|not supported for generateContent|no longer available/i.test(e.message || "")) return "model";
  if (status === 403) return /leaked|API key/i.test(blob) ? "key" : "denied";
  if (status === 400) return "bad";
  return "upstream";
}
/**
 * build(model, relax) -> request body.  relax 0 = full request, relax 1 = without optional extras
 * (thinkingConfig / languageCode) in case this model rejects them.
 * check(json) -> true when the answer is usable.
 */
async function gemini(kind, models, build, check) {
  if (!GEMINI_KEY) throw new ApiError("nokey", 503, "GEMINI_API_KEY is not set");
  const order = good[kind] && models.includes(good[kind]) ? [good[kind], ...models.filter(m => m !== good[kind])] : models;
  let last = null;
  for (const model of order) {
    for (let relax = 0; relax <= 1; relax++) {
      let r, j;
      try {
        r = await fetch(`${GEMINI_BASE}/v1beta/models/${model}:generateContent`, {
          method: "POST", headers: { "x-goog-api-key": GEMINI_KEY, "Content-Type": "application/json" },
          body: JSON.stringify(build(model, relax)), signal: AbortSignal.timeout(40000),
        });
        j = await r.json().catch(() => ({}));
      } catch (e) { last = new ApiError(e.name === "TimeoutError" ? "timeout" : "network", 0, `${model}: ${e.message}`); continue; }
      if (r.ok) {
        if (check(j)) { good[kind] = model; return { j, model }; }
        const fr = j.candidates?.[0]?.finishReason, blocked = j.promptFeedback?.blockReason;
        last = new ApiError("empty", 502, `${model}: unusable answer (finishReason=${fr || "?"}${blocked ? ", blocked=" + blocked : ""})`);
        continue; // retry relaxed, then next model
      }
      const code = classify(r.status, j);
      last = new ApiError(code, r.status, `${model}: ${shortErr(j)}`);
      if (code === "key") throw last;                          // nothing else will work
      if (code === "quota" || code === "model" || code === "denied") break; // try the next model
      // "bad" / "upstream": loop again with relaxed settings, then next model
    }
  }
  throw last || new ApiError("upstream", 502, "no model answered");
}
const firstText = j => (j.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
function parseLooseJSON(t) {
  t = String(t || "").replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try { return JSON.parse(t); } catch { /* fall through */ }
  const m = t.match(/\{[\s\S]*\}/); if (m) { try { return JSON.parse(m[0]); } catch { /* ignore */ } }
  return null;
}

/* ---------- TTS ---------- */
async function ttsSarvam(text, lang, pace) {
  const r = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST",
    headers: { "api-subscription-key": SARVAM_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ text, target_language_code: lang, speaker: SPEAKER, model: TTS_MODEL, pace, speech_sample_rate: 24000 }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.audios?.[0]) throw new ApiError("upstream", 502, "Sarvam TTS " + r.status + " " + JSON.stringify(j).slice(0, 200));
  return Buffer.from(j.audios[0], "base64"); // WAV
}
const audioPart = j => (j.candidates?.[0]?.content?.parts || []).find(p => p.inlineData?.data)?.inlineData;
async function ttsGemini(text, lang, pace) {
  const { j } = await gemini("tts", TTS_MODELS, (model, relax) => ({
    contents: [{ parts: [{ text }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: GEMINI_TTS_VOICE } }, ...(relax === 0 && LANGS[lang] ? { languageCode: lang } : {}) },
    },
  }), j => !!audioPart(j));
  const a = audioPart(j);
  const buf = Buffer.from(a.data, "base64");
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WAVE") return buf;
  const rate = +(/rate=(\d+)/.exec(a.mimeType || "") || [])[1] || 24000; // older Gemini TTS returns raw 16-bit mono PCM
  return pcmToWav(buf, rate);
}
async function makeTTS(text, lang, pace) {
  const useGemini = TTS_PROVIDER === "gemini" || !SARVAM_KEY;
  if (useGemini ? !GEMINI_KEY : !SARVAM_KEY) throw new ApiError("nokey", 503, "no tts key configured");
  const key = sha([useGemini ? "g" : "s", lang, pace, text].join("|"));
  let wav = cacheGet(key);
  if (!wav) { wav = useGemini ? await ttsGemini(text, lang, pace) : await ttsSarvam(text, lang, pace); cacheSet(key, wav); }
  return wav;
}
async function handleTTS(req, res) {
  const { text, lang = "en-IN", pace = 0.9 } = await parseJSONBody(req);
  if (!text || typeof text !== "string" || text.length > 2400) throw new ApiError("bad_request", 400, "bad text");
  if (!LANGS[lang]) throw new ApiError("bad_request", 400, "bad lang");
  const wav = await makeTTS(text, lang, Math.min(1.5, Math.max(0.5, +pace || 0.9)));
  res.writeHead(200, { "Content-Type": "audio/wav", "Content-Length": wav.length, "Cache-Control": "private, max-age=3600" });
  res.end(wav);
}

/* ---------- STT (Sarvam, optional) ---------- */
async function handleSTT(req, res, url) {
  if (!SARVAM_KEY) throw new ApiError("nokey", 503, "no stt key configured");
  const lang = url.searchParams.get("lang") || "unknown";
  const type = (req.headers["content-type"] || "audio/webm").split(";")[0];
  const buf = await readBody(req);
  if (buf.length < 800) return json(res, 200, { transcript: "" }); // basically silence
  const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";
  const fd = new FormData();
  fd.append("file", new Blob([buf], { type }), "speech." + ext);
  fd.append("model", STT_MODEL);
  if (STT_MODEL.startsWith("saaras")) fd.append("mode", "transcribe");
  if (LANGS[lang]) fd.append("language_code", lang);
  const r = await fetch("https://api.sarvam.ai/speech-to-text", { method: "POST", headers: { "api-subscription-key": SARVAM_KEY }, body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError("upstream", 502, "Sarvam STT " + r.status + " " + JSON.stringify(j).slice(0, 200));
  json(res, 200, { transcript: (j.transcript || "").trim(), language: j.language_code });
}

/* ---------- The brain: one Gemini request per turn ---------- */
const FORM_NAME = "Post Office Savings Bank - Account Opening Application Form (2 pages)";
const SYSTEM = lang => `You are Sahayak, a kind, patient voice assistant who helps a person fill in a paper form BY HAND, one box at a time. The person may have low literacy and only listens to you; everything you say is spoken aloud.

You get: (1) the whole form as a numbered list of boxes with their status, and which box is CURRENT, (2) the recent conversation, and (3) what the person just said (as text, or as attached audio). You help with the ENTIRE document, not only the current box. Decide what they want and return JSON.

ACTIONS
- next    : they finished writing / want the next box ("next", "done", "okay", "I wrote it")
- prev    : they want the previous box
- repeat  : they did not hear or understand and want the current box said again
- slow    : they want you to speak slower
- normal  : they want normal speed again
- goto    : they want to jump to a particular box or part of the form ("go to the signature", "take me to the nominee", "box 5"). Set "box" to that box's number from the list.
- answer  : they asked a question (about the current box, any other box, a word on the form, why something is asked, how to write something, what happens next, how many boxes are left...) or chatted. Answer it from the form list.
- staff   : the question needs an official, legal, money or personal decision, or you are not sure. Tell them kindly to ask the staff at the counter.
- unclear : you could not understand them. Politely ask them to say it again.

RULES
- LANGUAGE: reply in the language the person SPOKE (Hindi, Telugu or English). If you cannot tell, use ${LANGS[lang] || "English"}. Put that language in "replyLang" (hi-IN, te-IN or en-IN). Write Hindi in Devanagari and Telugu in Telugu script, never in Roman letters.
- For next, prev, repeat, slow, normal, goto: "reply" MUST be an empty string (the app speaks the box prompt itself).
- "box" is only used for goto; otherwise 0.
- Use very simple, short, spoken words. One to three short sentences. No lists, no markdown, no emoji, no brackets.
- Ground every answer in the form list you were given. Explaining ordinary words (nominee, KYC, signature, savings account, PIN code) in simple terms is fine. NEVER invent bank rules, fees, interest rates, minimum balances, eligibility or legal facts; if unsure use "staff".
- Never ask for or repeat OTPs, PINs or passwords. If they offer one, tell them never to share it.
- Never fill, choose or change a value for them; you only explain what to write and where. The sample values shown on the form are what they should copy.
- If a question is mixed with a command (for example "what is a nominee, then next"), answer the question first (action "answer"); they can say next after.
- If they just greet or thank you, answer briefly and kindly, then remind them they can say "next" when they have written the box.`;

const VSCHEMA = withTranscript => ({
  type: "OBJECT",
  properties: {
    ...(withTranscript ? { transcript: { type: "STRING" } } : {}),
    action: { type: "STRING", enum: ACTIONS },
    reply: { type: "STRING" },
    replyLang: { type: "STRING", enum: Object.keys(LANGS) },
    box: { type: "INTEGER" },
  },
  required: [...(withTranscript ? ["transcript"] : []), "action", "reply", "replyLang", "box"],
});

function describeBox(f) {
  const v = str(f.value, 90), o = str(f.opt, 40);
  if (f.kind === "tick") return `tick the option "${o}"`;
  if (f.kind === "staff") return "this part must be filled with the staff's help";
  if (f.kind === "sign") return "the person signs by hand";
  return v ? `write: ${v}` : "write it";
}
function contextBlock(b, withAudio) {
  const form = (Array.isArray(b.form) ? b.form : []).slice(0, 60).map(f => ({ label: str(f.label, 60), kind: str(f.kind, 10), value: f.value, opt: f.opt, page: f.page | 0 }));
  const total = form.length || (b.total | 0), cur = Math.max(0, Math.min(Math.max(total - 1, 0), b.i | 0));
  const lines = form.length
    ? form.map((f, n) => `${n + 1}. ${n < cur ? "[done] " : n === cur ? "[CURRENT] " : ""}${f.label} (page ${f.page || "?"}): ${describeBox(f)}`).join("\n")
    : `CURRENT BOX: ${JSON.stringify(b.step || {})}`;
  const hist = (Array.isArray(b.history) ? b.history : []).slice(-6).map(h => `${h.role === "model" ? "Sahayak" : "Person"}: ${str(h.text, 300)}`).join("\n");
  return `FORM: ${FORM_NAME}. The person copies the shown sample details onto their own paper form.
BOXES (${total} in total; the person is on box ${cur + 1}, ${Math.max(0, total - cur - 1)} left after this one):
${lines}

RECENT CONVERSATION:
${hist || "(none yet)"}

${withAudio
    ? 'The attached audio is what the person just said. First write exactly what they said in "transcript" (in the script of the language they spoke; empty string if there is no speech or only noise). Then decide "action", "reply", "replyLang" and "box".'
    : `THE PERSON SAID: ${JSON.stringify(str(b.transcript, 500))}`}`;
}
function genConfig(model, relax, schema) {
  const g3 = /^gemini-3/.test(model);
  // Gemini 3.x "thinks" by default and thinking tokens count against maxOutputTokens, so keep it minimal and leave lots of room.
  const c = { responseMimeType: "application/json", responseSchema: schema, maxOutputTokens: g3 && relax ? 3000 : 1024 };
  if (!g3) c.temperature = 0.2; // Google recommends leaving temperature at its default on Gemini 3
  if (relax === 0) { if (g3) c.thinkingConfig = { thinkingLevel: "MINIMAL" }; else if (/2\.5-flash/.test(model)) c.thinkingConfig = { thinkingBudget: 0 }; }
  return c;
}
async function askBrain(b, audio) {
  const lang = LANGS[b.lang] ? b.lang : "en-IN", withAudio = !!audio, schema = VSCHEMA(withAudio);
  const parts = [];
  if (withAudio) parts.push({ inlineData: { mimeType: audio.mime || "audio/wav", data: audio.data } });
  parts.push({ text: contextBlock(b, withAudio) });
  const { j } = await gemini("text", TEXT_MODELS, (model, relax) => ({
    systemInstruction: { parts: [{ text: SYSTEM(lang) }] },
    contents: [{ role: "user", parts }],
    generationConfig: genConfig(model, relax, schema),
  }), j => { const o = parseLooseJSON(firstText(j)); return !!(o && ACTIONS.includes(o.action)); });
  const o = parseLooseJSON(firstText(j)) || {};
  const total = (Array.isArray(b.form) ? b.form.length : 0) || (b.total | 0);
  let action = ACTIONS.includes(o.action) ? o.action : "unclear";
  let box = Math.round(+o.box) || 0;
  if (action === "goto" && !(box >= 1 && box <= total)) action = "unclear";
  const reply = SILENT.includes(action) ? "" : str(o.reply, 600).trim();
  return { transcript: str(o.transcript, 500).trim(), action, reply, replyLang: LANGS[o.replyLang] ? o.replyLang : lang, box: action === "goto" ? box : 0 };
}
async function handleVoice(req, res) {
  const b = await parseJSONBody(req, 12e6);
  if (!b.audio || typeof b.audio !== "string") throw new ApiError("bad_request", 400, "no audio");
  json(res, 200, await askBrain(b, { data: b.audio, mime: b.mime }));
}
async function handleAgent(req, res) { // text-in variant (used when Sarvam does the speech-to-text)
  const b = await parseJSONBody(req);
  const out = await askBrain(b, null);
  json(res, 200, out);
}

/* ---------- self-test: proves key, models, TTS in 3 languages, and speech understanding ---------- */
async function diagnose() {
  const out = [], step = async (name, fn) => { const t = Date.now(); try { const detail = await fn(); out.push({ name, ok: true, ms: Date.now() - t, detail: detail || "" }); } catch (e) { out.push({ name, ok: false, ms: Date.now() - t, code: e.code || "error", detail: str(e.detail || e.message, 300) }); } };
  await step("API key present", async () => { if (!GEMINI_KEY) throw new ApiError("nokey", 0, "GEMINI_API_KEY is empty. Put it in .env"); return /^(AIza|AQ\.)/.test(GEMINI_KEY) ? "looks right" : "unusual key prefix (check you copied the whole key)"; });
  if (!GEMINI_KEY) return out;
  const form = [{ label: "account type", kind: "tick", opt: "Savings", page: 1 }, { label: "full name", kind: "text", value: "LAKSHMI DEVI", page: 1 }, { label: "signature", kind: "sign", page: 2 }];
  await step("Brain (text) understands a question", async () => { const r = await askBrain({ lang: "en-IN", transcript: "What is a savings account?", i: 0, form }, null); if (r.action !== "answer" && r.action !== "staff") throw new ApiError("bad", 0, "unexpected action " + r.action + " reply=" + r.reply); return `model ${good.text}; action=${r.action}; reply="${r.reply}"`; });
  await step("Brain understands 'next'", async () => { const r = await askBrain({ lang: "en-IN", transcript: "next", i: 0, form }, null); if (r.action !== "next") throw new ApiError("bad", 0, "expected next, got " + r.action); return "action=next"; });
  const samples = {};
  for (const [lang, text] of [["en-IN", "Here you choose the account type. Mark Savings."], ["hi-IN", "यहाँ आपको पूरा नाम लिखना है।"], ["te-IN", "ఇక్కడ మీరు పూర్తి పేరు రాయాలి."]])
    await step(`TTS speaks ${LANGS[lang]}`, async () => { const w = await makeTTS(text, lang, 0.9); if (w.length < 8000) throw new ApiError("empty", 0, "audio too short: " + w.length + " bytes"); samples[lang] = w; return `${good.tts}; ${(w.length / 48000).toFixed(1)}s of audio`; });
  for (const [lang, said] of [["hi-IN", "अगला"], ["te-IN", "తర్వాత"], ["en-IN", "next"]])
    if (samples[lang] || lang === "en-IN") await step(`Voice round-trip (${LANGS[lang]})`, async () => {
      const wav = await makeTTS(said, lang, 0.9), r = await askBrain({ lang, i: 0, form, history: [] }, { data: wav.toString("base64"), mime: "audio/wav" });
      if (!r.transcript) throw new ApiError("empty", 0, "model heard nothing");
      return `heard "${r.transcript}" -> action=${r.action}${r.action === "next" ? "" : " (expected next)"}`;
    });
  return out;
}
const printDiag = rows => { for (const r of rows) console.log(`  ${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ms ? ` (${r.ms} ms)` : ""}${r.detail ? "  - " + r.detail : ""}${r.ok ? "" : `  [${r.code}]`}`); const bad = rows.filter(r => !r.ok); console.log(bad.length ? `\n${bad.length} check(s) failed. ${hint(bad[0])}` : "\nAll checks passed."); return !bad.length; };
function hint(r) {
  switch (r.code) {
    case "nokey": return "Fix: create a .env file next to server.js containing GEMINI_API_KEY=your_key (get one at https://aistudio.google.com/apikey).";
    case "key": return "Fix: Google rejected the key. Make a new one at https://aistudio.google.com/apikey and paste it in .env with no spaces or quotes.";
    case "quota": return "Fix: free-tier limit reached on every model. Wait a minute (limits are per minute and per day) or enable billing.";
    case "model": return "Fix: the model name was not found. Open https://ai.google.dev/gemini-api/docs/models and set GEMINI_MODEL (and GEMINI_TTS_MODEL) in .env.";
    case "denied": return "Fix: this key/project may not have access to that model or region. Try another model name in .env.";
    case "network": case "timeout": return "Fix: this computer could not reach generativelanguage.googleapis.com. Check internet/VPN/firewall.";
    default: return "See the detail above; model names change often, check https://ai.google.dev/gemini-api/docs/models.";
  }
}

/* ---------- server ---------- */
const PUB = path.join(__dirname, "public");
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".json": "application/json" };
const isLocal = req => /^(::1|127\.0\.0\.1|::ffff:127\.0\.0\.1)$/.test(req.socket.remoteAddress || "");
const HTTP_FOR = { key: 502, nokey: 503, quota: 429, model: 502, denied: 502, timeout: 504, network: 502, bad_request: 400 };

const requestHandler = async (req, res) => {
  const url = new URL(req.url, "http://x");
  try {
    if (req.method === "GET" && url.pathname === "/api/health")
      return json(res, 200, { tts: TTS_PROVIDER === "gemini" ? !!GEMINI_KEY : !!(SARVAM_KEY || GEMINI_KEY), stt: !!SARVAM_KEY, agent: !!GEMINI_KEY, voice: !!GEMINI_KEY, prefetch: !!(TTS_PROVIDER === "gemini" ? GEMINI_KEY : (SARVAM_KEY || GEMINI_KEY)), ttsProvider: TTS_PROVIDER, models: { text: good.text || TEXT_MODELS[0], tts: good.tts || TTS_MODELS[0] } });
    if (req.method === "GET" && url.pathname === "/api/diag") { if (!isLocal(req)) return json(res, 403, { error: "localhost only" }); return json(res, 200, await diagnose()); }
    if (req.method === "POST" && url.pathname === "/api/tts") return await handleTTS(req, res);
    if (req.method === "POST" && url.pathname === "/api/stt") return await handleSTT(req, res, url);
    if (req.method === "POST" && url.pathname === "/api/agent") return await handleAgent(req, res);
    if (req.method === "POST" && url.pathname === "/api/voice") return await handleVoice(req, res);
    if (req.method === "GET") {
      const f = path.normalize(path.join(PUB, decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname)));
      if (f.startsWith(PUB + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile()) {
        const ext = path.extname(f);
        res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream", "Cache-Control": /^\.(png|jpe?g|webp)$/.test(ext) ? "public, max-age=86400" : "no-cache" });
        return fs.createReadStream(f).pipe(res);
      }
    }
    json(res, 404, { error: "not_found" });
  } catch (e) {
    const api = e instanceof ApiError, code = api ? e.code : e.message === "too large" ? "too_large" : "upstream";
    console.error(`[error] ${url.pathname} -> ${code}: ${e.detail || e.message}`);
    // the browser gets a short code (so it can say something useful) plus the detail for the developer
    if (!res.headersSent) json(res, code === "too_large" ? 413 : HTTP_FOR[code] || 502, { error: code, detail: str(e.detail || e.message, 240) });
  }
};
const server = http.createServer(requestHandler);

if (process.argv.includes("--check")) {
  console.log(`Sahayak self-check  (text: ${TEXT_MODELS.join(" > ")} | tts: ${TTS_MODELS.join(" > ")})\n`);
  diagnose().then(r => process.exit(printDiag(r) ? 0 : 1));
} else if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Sahayak running on http://localhost:${PORT}`);
    console.log(`  TTS: ${TTS_PROVIDER}  | Gemini key: ${GEMINI_KEY ? "yes" : "NO  <- create .env with GEMINI_API_KEY=..."}  | Sarvam key: ${SARVAM_KEY ? "yes" : "no"}`);
    console.log(`  Text models: ${TEXT_MODELS.join(" > ")}\n  TTS models:  ${TTS_MODELS.join(" > ")}`);
    if (GEMINI_KEY && !E.SKIP_STARTUP_CHECK) { // quick check so problems show up here, not as "something went wrong" in the app
      console.log("  Checking your Gemini key and models (run `npm run check` for the full test)...");
      (async () => {
        const rows = []; const t = Date.now();
        try { await askBrain({ lang: "en-IN", transcript: "next", i: 0, form: [{ label: "name", kind: "text", value: "A", page: 1 }] }, null); rows.push({ ok: true, name: `Brain OK (${good.text})` }); } catch (e) { rows.push({ ok: false, name: "Brain (text/voice) FAILED", code: e.code, detail: e.detail || e.message }); }
        try { await makeTTS("Hello", "en-IN", 0.9); rows.push({ ok: true, name: `Voice OK (${good.tts})` }); } catch (e) { rows.push({ ok: false, name: "Voice (TTS) FAILED", code: e.code, detail: e.detail || e.message }); }
        console.log(); printDiag(rows); console.log(`  (took ${Date.now() - t} ms)\n`);
      })();
    }
  });
} else {
  module.exports = { requestHandler };
}
