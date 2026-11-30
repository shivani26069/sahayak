// A stand-in for generativelanguage.googleapis.com that follows the documented behaviour closely enough
// to exercise the real server.js and the real browser app: key check, model list, 429/404/400 errors,
// Gemini-3 "thinking tokens" eating maxOutputTokens, structured JSON output, audio-in, PCM audio-out.
const http = require("http");
const U = require("./utterances");
const KEY = process.env.MOCK_KEY || "TEST_KEY";
const DEFAULT = () => ({
  textModels: ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-flash"],
  ttsModels: ["gemini-2.5-flash-preview-tts", "gemini-3.1-flash-tts-preview"],
  quota: [], minimalUnsupported: [], rejectLanguageCode: [], delayMs: 0,
});
let cfg = DEFAULT(), log = [];

const wavFreq = b64 => { // estimate dominant frequency of a 16-bit mono WAV by zero crossings
  const b = Buffer.from(b64, "base64"); if (b.length < 100) return 0;
  const rate = b.readUInt32LE(24), n = (b.length - 44) >> 1; let zc = 0, prev = 0, energy = 0;
  for (let i = 0; i < n; i++) { const v = b.readInt16LE(44 + i * 2); energy += Math.abs(v); if (prev < 0 && v >= 0) zc++; prev = v; }
  if (energy / n < 200) return -1; // silence
  return Math.round(zc / (n / rate) / 50) * 50;
};
const num = (re, s, d = 0) => { const m = re.exec(s); return m ? +m[1] : d; };

function brain(said, ctx) {
  const lines = ctx.split("\n"), boxes = lines.filter(l => /^\d+\. /.test(l));
  const left = num(/(\d+) left after this one/, ctx), cur = num(/on box (\d+)/, ctx, 1);
  const findBox = word => boxes.find(l => l.toLowerCase().includes(word));
  const t = said.toLowerCase();
  const out = (action, reply = "", replyLang = "en-IN", box = 0) => ({ action, reply, replyLang, box });
  if (/(अगला|తర్వాత)/.test(said) || /^(next|done|okay)$/.test(t)) return out("next");
  if (/previous/.test(t)) return out("prev");
  if (/again/.test(t)) return out("repeat");
  if (/slower/.test(t)) return out("slow");
  if (/signature/.test(t)) { const l = findBox("signature"); return out("goto", "", "en-IN", l ? parseInt(l) : 0); }
  if (/how many boxes/.test(t)) return out("answer", `You are on box ${cur}. You have ${left} boxes left after this one.`);
  if (/mobile number box/.test(t)) { const l = findBox("mobile"); const v = /write: (.*)$/.exec(l || ""); return out("answer", `In the mobile number box, write ${v ? v[1] : "your number"}.`); }
  if (/nominee/.test(t) && /[a-z]/.test(t)) return out("answer", "A nominee is the person who will get your money if something happens to you. This box needs the staff, so please ask them.");
  if (/नॉमिनी/.test(said)) return out("answer", "नॉमिनी वह व्यक्ति होता है जिसे आपके बाद आपका पैसा मिलेगा। इस खाने में कर्मचारी की मदद लीजिए।", "hi-IN");
  if (/నామినీ/.test(said)) return out("answer", "నామినీ అంటే మీ తర్వాత మీ డబ్బు పొందే వ్యక్తి. ఈ గడికి సిబ్బందిని అడగండి.", "te-IN");
  if (/savings account/.test(t)) return out("answer", "A savings account keeps your money safe and lets you take it out when you need it.");
  return out("unclear");
}

function textModelReply(model, body) {
  const gc = body.generationConfig || {}, tc = gc.thinkingConfig || {};
  const g3 = /^gemini-3/.test(model);
  if (tc.thinkingLevel && cfg.minimalUnsupported.includes(model) && /minimal/i.test(tc.thinkingLevel)) return { err: [400, "INVALID_ARGUMENT", `Thinking level ${tc.thinkingLevel} is not supported for this model.`] };
  if (tc.thinkingBudget !== undefined && g3) return { err: [400, "INVALID_ARGUMENT", "thinking_budget is not supported with Gemini 3 models, use thinking_level"] };
  const parts = body.contents[0].parts, audio = parts.find(p => p.inlineData), ctx = parts.find(p => p.text).text;
  if (body.generationConfig?.responseMimeType !== "application/json") return { err: [400, "INVALID_ARGUMENT", "this mock expects JSON mode"] };
  const sys = body.systemInstruction?.parts?.[0]?.text || "";
  let said, transcript = "";
  if (audio) {
    const f = wavFreq(audio.inlineData.data);
    const hit = Object.values(U).find(u => u.f === f);
    said = hit ? hit.said : (f >= 200 && f <= 250 ? "next" : ""); // 220 Hz = the mock TTS voice; the diag test has it 'say' next
    transcript = said;
  } else said = JSON.parse(/THE PERSON SAID: (".*")/.exec(ctx)[1]);
  const o = said ? brain(said, ctx) : { action: "unclear", reply: "", replyLang: "en-IN", box: 0 };
  if (audio) o.transcript = transcript;
  // thinking tokens count against maxOutputTokens (documented Gemini 3 behaviour)
  let think = 0;
  if (g3) think = /minimal/i.test(tc.thinkingLevel || "") ? 25 : /low/i.test(tc.thinkingLevel || "") ? 200 : 700;
  else if (/2\.5-flash$/.test(model)) think = tc.thinkingBudget === 0 ? 0 : 400;
  const room = Math.max(0, (gc.maxOutputTokens || 8192) - think) * 3; // ~3 chars per token
  let text = JSON.stringify(o), fin = "STOP";
  if (text.length > room) { text = text.slice(0, room); fin = "MAX_TOKENS"; }
  return { ok: { candidates: [{ content: { role: "model", parts: text ? [{ text }] : [] }, finishReason: fin }], usageMetadata: { thoughtsTokenCount: think } }, said, think, sys };
}
function tone(text) {
  const rate = 24000, secs = Math.min(6, 0.4 + text.length * 0.04), n = Math.floor(rate * secs), b = Buffer.alloc(n * 2);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 220 * i / rate) * 6000), i * 2);
  return b.toString("base64");
}

http.createServer(async (req, res) => {
  const send = (c, o) => { res.writeHead(c, { "Content-Type": "application/json" }); res.end(JSON.stringify(o)); };
  const chunks = []; for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString();
  if (req.url === "/__log") return send(200, log);
  if (req.url === "/__reset") { cfg = DEFAULT(); log = []; return send(200, {}); }
  if (req.url === "/__config") { Object.assign(cfg, JSON.parse(raw || "{}")); return send(200, cfg); }
  const m = /^\/v1beta\/models\/([^:]+):generateContent$/.exec(req.url);
  if (!m || req.method !== "POST") return send(404, { error: { code: 404, message: "not found", status: "NOT_FOUND" } });
  if (cfg.delayMs) await new Promise(r => setTimeout(r, cfg.delayMs));
  const model = m[1], body = JSON.parse(raw), entry = { model, kind: null };
  log.push(entry);
  const fail = (c, st, msg, details) => { entry.status = c; entry.error = msg; send(c, { error: { code: c, message: msg, status: st, ...(details ? { details } : {}) } }); };
  if (req.headers["x-goog-api-key"] !== KEY) return fail(400, "INVALID_ARGUMENT", "API key not valid. Please pass a valid API key.", [{ "@type": "type.googleapis.com/google.rpc.ErrorInfo", reason: "API_KEY_INVALID" }]);
  const isTts = cfg.ttsModels.includes(model), isText = cfg.textModels.includes(model);
  if (!isTts && !isText) return fail(404, "NOT_FOUND", `models/${model} is not found for API version v1beta, or is not supported for generateContent.`);
  if (cfg.quota.includes(model)) return fail(429, "RESOURCE_EXHAUSTED", "You exceeded your current quota, please check your plan and billing details.");
  const wantsAudioOut = (body.generationConfig?.responseModalities || []).includes("AUDIO");
  if (wantsAudioOut && !isTts) return fail(400, "INVALID_ARGUMENT", "The requested combination of response modalities is not supported by the model.");
  if (isTts) {
    entry.kind = "tts";
    const sc = body.generationConfig?.speechConfig || {};
    entry.voice = sc.voiceConfig?.prebuiltVoiceConfig?.voiceName; entry.languageCode = sc.languageCode;
    entry.text = body.contents[0].parts[0].text;
    if (!wantsAudioOut || !entry.voice) return fail(400, "INVALID_ARGUMENT", "TTS requires responseModalities AUDIO and a voice");
    if (sc.languageCode && cfg.rejectLanguageCode.includes(model)) return fail(400, "INVALID_ARGUMENT", "Unsupported languageCode " + sc.languageCode);
    return send(200, { candidates: [{ content: { role: "model", parts: [{ inlineData: { mimeType: "audio/L16;codec=pcm;rate=24000", data: tone(entry.text) } }] }, finishReason: "STOP" }] });
  }
  entry.kind = "text"; entry.cfg = body.generationConfig;
  const r = textModelReply(model, body);
  if (r.err) return fail(...r.err);
  entry.said = r.said; entry.think = r.think; entry.ctx = body.contents[0].parts.find(p => p.text).text; entry.sys = r.sys;
  entry.hadAudio = !!body.contents[0].parts.find(p => p.inlineData);
  send(200, r.ok);
}).listen(+process.env.MOCK_PORT || 8199, () => console.log("mock gemini on " + (process.env.MOCK_PORT || 8199)));
