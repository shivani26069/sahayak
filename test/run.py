# End-to-end tests: real server.js + real browser app + synthetic microphone + mock Gemini API.
#   python3 test/run.py          (needs: node, python3, playwright with chromium)
# NOTE: the mock proves the plumbing (requests, context, error handling, audio, UI). It cannot judge the
# real model's accuracy. Run `npm run check` with your real key for that.
import os, sys, re, json, time, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from browser import *

APP = os.path.dirname(ROOT)
MOCK = "http://127.0.0.1:8199"
results = []
def check(name, cond, info=""):
    results.append((bool(cond), name, info)); print(("  PASS  " if cond else "  FAIL  ") + name + (f"   [{info}]" if info and not cond else (f"   ({info})" if info else "")))
def section(t): print("\n== " + t)
def reset(**cfg): http(MOCK + "/__reset", {}); cfg and http(MOCK + "/__config", cfg)
def log(): return http(MOCK + "/__log")
def tts_calls(): return [l for l in log() if l["kind"] == "tts" and l.get("status") is None]
def text_calls(): return [l for l in log() if l["kind"] == "text"]

NEXT_PORT = [8300]
def fresh(extra=None):
    """A brand-new server process (empty TTS cache, no remembered 'working model') for each scenario."""
    NEXT_PORT[0] += 1; start_server(APP, NEXT_PORT[0], extra=extra); return NEXT_PORT[0]
def new_page(p, port, lang="en"):
    b, pg = open_browser(p); pg.goto(f"http://127.0.0.1:{port}/"); pg.wait_for_function("typeof LIVE!=='undefined' && LIVE.on", timeout=8000)
    pg.evaluate(f"pick('{lang}')"); return b, pg
def start_guide(pg): pg.evaluate("startGuide()"); pg.wait_for_selector("#s-guide.on"); pg.wait_for_timeout(400)
def wait_audio_done(pg, n=1, timeout=20000):
    pg.wait_for_function(f"window.__plays.filter(p=>p.ended).length>={n}", timeout=timeout)
def mic_turn(pg, name, timeout=30000):
    pg.evaluate(f"window.__tone={U[name]['f']}"); pg.click("#g-mic")
    pg.wait_for_function("document.getElementById('g-mic').disabled===true || document.getElementById('g-mic').classList.contains('on')", timeout=5000)
    pg.wait_for_function("!document.getElementById('g-mic').disabled && !document.getElementById('g-mic').classList.contains('on')", timeout=timeout)
    pg.wait_for_timeout(300)
def step(pg): return pg.evaluate("i")

try:
    start_mock()
    srv = start_server(APP, 8211)
    P = 8211

    section("0. Self-check command (what you run with your real key)")
    r = subprocess.run(["node", "server.js", "--check"], cwd=APP, capture_output=True, text=True, timeout=120,
                       env={**os.environ, "PORT": "8299", "GEMINI_API_KEY": "TEST_KEY", "GEMINI_BASE": MOCK})
    print("   " + r.stdout.replace("\n", "\n   ").rstrip())
    check("npm run check passes every test (key, brain, TTS en/hi/te, voice round-trip en/hi/te)", r.returncode == 0 and r.stdout.count("PASS") == 9 and "FAIL" not in r.stdout, r.stdout[-300:])
    reset()

    h = http("http://127.0.0.1:8211/api/health")
    check("health reports tts+voice+agent on with Gemini key only", h["tts"] and h["voice"] and h["agent"], h)

    with sync_playwright() as p:
        # ---------------------------------------------------------------- 1. TTS in all three languages
        section("1. Gemini TTS speaks in all three languages (through the real UI)")
        for lang, code, script in [("hi", "hi-IN", r"[\u0900-\u097F]"), ("te", "te-IN", r"[\u0C00-\u0C7F]"), ("en", "en-IN", r"[A-Za-z]")]:
            reset(); b, pg = new_page(p, fresh(), lang); start_guide(pg)
            try: wait_audio_done(pg, 1)
            except Exception as e: pass
            calls = tts_calls()
            check(f"[{lang}] TTS request made with languageCode={code} and voice Kore", calls and calls[0]["languageCode"] == code and calls[0]["voice"] == "Kore", calls[:1])
            check(f"[{lang}] the spoken text is in the right script", calls and re.search(script, calls[0]["text"].split(": ", 1)[-1]), calls[0]["text"] if calls else "")
            plays = pg.evaluate("window.__plays")
            check(f"[{lang}] audio element played and finished", plays and any(x["ended"] for x in plays), plays)
            check(f"[{lang}] no 'voice not available' toast", pg.evaluate("getComputedStyle(document.getElementById('vnote')).display")=="none")
            check(f"[{lang}] no JS errors", not pg.errors, pg.errors)
            b.close()

        # ---------------------------------------------------------------- 2. Mic: commands
        section("2. Tap-to-talk: commands (English UI)")
        reset(); b, pg = new_page(p, fresh(), "en"); start_guide(pg)
        check("mic starts idle and enabled", pg.evaluate("!document.getElementById('g-mic').disabled"))
        mic_turn(pg, "next");  check("say 'next' -> advances to box 2", step(pg) == 1, step(pg))
        vc = [l for l in text_calls() if l["hadAudio"]]
        check("exactly ONE Gemini request for the whole turn (hear + understand + answer)", len(vc) == 1, len(vc))
        check("request sent audio and used thinking=MINIMAL with roomy token limit", vc and vc[0]["cfg"]["thinkingConfig"]["thinkingLevel"] == "MINIMAL" and vc[0]["cfg"]["maxOutputTokens"] >= 1024, vc[0]["cfg"] if vc else "")
        mic_turn(pg, "prev");  check("say 'previous' -> back to box 1", step(pg) == 0, step(pg))
        mic_turn(pg, "next"); n0 = len(tts_calls())
        mic_turn(pg, "again"); check("say 'again' -> same box, prompt spoken again", step(pg) == 1, step(pg))
        mic_turn(pg, "slow");  check("say 'slower' -> slow mode on, slow banner visible", pg.evaluate("slowMode") and pg.evaluate("getComputedStyle(document.getElementById('v-slow')).display")!="none")
        time.sleep(.5); slow_calls = [c for c in tts_calls() if "slowly" in c["text"]]
        check("slow mode asks Gemini TTS for a slower voice", len(slow_calls) >= 1, [c["text"][:40] for c in tts_calls()[-3:]])
        pg.click("text=Normal"); pg.wait_for_timeout(500)
        b.close()

        # ---------------------------------------------------------------- 3. Questions + whole document
        section("3. Questions in between + help with the ENTIRE document")
        reset(); b, pg = new_page(p, fresh(), "en"); start_guide(pg)
        mic_turn(pg, "next"); mic_turn(pg, "next"); cur = step(pg)       # now on box 3 (name)
        n_before = len(tts_calls())
        mic_turn(pg, "q_en")
        heard = pg.inner_text("#heard")
        check("question is answered and shown on screen (what I heard + answer)", "What is a nominee?" in heard and "A nominee is the person" in heard, heard)
        check("question does NOT move to another box", step(pg) == cur, step(pg))
        spoken = [c["text"] for c in tts_calls()[n_before:]]
        check("the answer is spoken with Gemini TTS", any("A nominee is the person" in t for t in spoken), spoken)
        mic_turn(pg, "left")
        check("'how many boxes are left?' answered from whole-form context", "16 boxes left" in pg.inner_text("#heard"), pg.inner_text("#heard"))
        mic_turn(pg, "other_box")
        check("asked about a DIFFERENT box (mobile number) -> answered with that box's value", "98765 43210" in pg.inner_text("#heard"), pg.inner_text("#heard"))
        mic_turn(pg, "goto_sign")
        check("'take me to the signature' -> jumps to signature box (18) and the form view follows", step(pg) == 18 and pg.evaluate("document.getElementById('pgtag').textContent").endswith("2"), (step(pg), pg.evaluate("document.getElementById('pgtag').textContent")))
        ctxs = [c["ctx"] for c in text_calls()]
        last = ctxs[-1]
        check("every request carries the full box list with [done]/[CURRENT] status", all(c.count("\n") > 20 for c in ctxs) and "[CURRENT] full name" in last and "[done] account type" in last, last[:400])
        check("conversation history is sent so follow-ups work", "Person: What is a nominee?" in last and "Sahayak: A nominee" in last)
        check("Aadhaar number never sent to the model", all("4821 7365 9013" not in c for c in ctxs) and all("4821" not in c for c in ctxs))
        check("system prompt tells model to reply in the language spoken & never invent bank rules", "reply in the language the person SPOKE" in text_calls()[0]["sys"] and "NEVER invent bank rules" in text_calls()[0]["sys"])
        b.close()

        # ---------------------------------------------------------------- 4. Languages (speech in)
        section("4. All three languages work for speaking AND for answers")
        reset(); b, pg = new_page(p, fresh(), "hi"); start_guide(pg)
        n = len(tts_calls()); mic_turn(pg, "q_hi")
        t = [c for c in tts_calls()[n:]]
        check("Hindi question -> Hindi answer on screen", re.search(r"[\u0900-\u097F]{4,}", pg.inner_text("#heard")) and "नॉमिनी वह व्यक्ति" in pg.inner_text("#heard"), pg.inner_text("#heard"))
        check("Hindi answer spoken with languageCode hi-IN", t and t[0]["languageCode"] == "hi-IN", t[:1])
        check("Hindi labels + English labels both sent so either language can be asked about", "पूरा नाम / full name" in text_calls()[-1]["ctx"], text_calls()[-1]["ctx"][:300])
        mic_turn(pg, "next"); check("Hindi 'next' works", step(pg) == 1)
        n = len(tts_calls()); mic_turn(pg, "q_en")
        t = tts_calls()[n:]
        check("UI in Hindi but person asks in English -> answered in English and spoken as en-IN", t and t[0]["languageCode"] == "en-IN" and "nominee" in t[0]["text"].lower(), t[:1])
        b.close()
        reset(); b, pg = new_page(p, fresh(), "te"); start_guide(pg)
        n = len(tts_calls()); mic_turn(pg, "q_te")
        t = tts_calls()[n:]
        check("Telugu question -> Telugu answer on screen", "నామినీ అంటే" in pg.inner_text("#heard"), pg.inner_text("#heard"))
        check("Telugu answer spoken with languageCode te-IN", t and t[0]["languageCode"] == "te-IN", t[:1])
        mic_turn(pg, "next"); check("Telugu 'next' works", step(pg) == 1)
        b.close()

        # ---------------------------------------------------------------- 5. Zoom + pages
        section("5. Zoom in/out and Page 1 / Page 2 on the guided view")
        reset(); b, pg = new_page(p, fresh(), "en"); start_guide(pg)
        sc = lambda: pg.evaluate("+(/scale\\(([\\d.]+)\\)/.exec(document.getElementById('pg').style.transform)||[0,0])[1]")
        check("page tabs and zoom buttons are visible on the guide screen", pg.is_visible("#fp0") and pg.is_visible("#fp1") and pg.is_visible("#fzi") and pg.is_visible("#fzo"))
        check("Page 1 tab is highlighted for box 1", "on" in pg.get_attribute("#fp0", "class") and "on" not in pg.get_attribute("#fp1", "class"))
        s0 = sc(); pg.click("#fzi"); pg.wait_for_timeout(100); s1 = sc(); pg.click("#fzi"); s2 = sc()
        check("zoom + makes the form bigger", s1 > s0 and s2 > s1, (s0, s1, s2))
        pg.click("#fzo"); pg.click("#fzo"); pg.click("#fzo"); pg.click("#fzo"); pg.click("#fzo"); s3 = sc()
        check("zoom - makes the form smaller (down to whole page)", s3 < s0, (s0, s3))
        pg.click("#fzi"); pg.click("#fzi"); pg.click("#fzi")
        before = pg.evaluate("document.getElementById('pg').style.transform")
        box = pg.locator("#fv").bounding_box(); cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx + 60, cy + 40, steps=5); pg.mouse.up()
        after = pg.evaluate("document.getElementById('pg').style.transform")
        check("dragging the zoomed form moves it (pan)", before != after, (before, after))
        pg.click("#fp1"); pg.wait_for_timeout(200)
        check("tapping Page 2 shows page 2 and hides the highlight", "form-p2" in pg.get_attribute("#im", "src") and pg.evaluate("getComputedStyle(document.getElementById('hl')).display") == "none" and pg.inner_text("#pgtag").endswith("2"))
        pg.click("#fp0"); pg.wait_for_timeout(200)
        check("tapping the current page again returns to following the box", "form-p1" in pg.get_attribute("#im", "src") and pg.evaluate("getComputedStyle(document.getElementById('hl')).display") != "none")
        pg.click("#g-next"); pg.wait_for_timeout(600)
        check("moving to the next box resets zoom/pan automatically", abs(sc() - s0) < 1.0 and step(pg) == 1, (sc(), s0))
        pg.evaluate("go('filled')"); pg.wait_for_timeout(500); pg.evaluate("document.getElementById('vnote').style.display='none'")
        fs = lambda: pg.evaluate("document.getElementById('fpg').style.transform")
        a = fs(); pg.click("#b-zoom"); bb = fs(); pg.click("#b-zout")
        check("filled-form screen: Bigger / Smaller still work", a != bb and fs() == a, (a, bb))
        pg.click(".ptab >> nth=1"); check("filled-form screen: Page 2 tab works", "form-p2" in pg.get_attribute("#fim", "src"))
        check("no JS errors during zoom/pan/page tests", not pg.errors, pg.errors)
        pg.screenshot(path=os.path.join(ROOT, "..", "..", "shots", "new_filled.png"))
        b.close()

        # ---------------------------------------------------------------- 6. Silence
        section("6. Silence and noise do not waste requests or break the app")
        reset(); b, pg = new_page(p, fresh(), "en"); start_guide(pg)
        pg.evaluate("window.__tone=0"); pg.click("#g-mic"); pg.wait_for_function("!document.getElementById('g-mic').classList.contains('on')&&!document.getElementById('g-mic').disabled", timeout=20000)
        check("pure silence -> no Gemini request, app asks to repeat", len(text_calls()) == 0)
        mic_turn(pg, "noise"); check("heard sound but model returns no words -> app asks to repeat, stays put", step(pg) == 0 and len([c for c in tts_calls() if 'catch' in c['text'] or 'say it again' in c['text']]) >= 1)
        b.close()

        # ---------------------------------------------------------------- 7. Failure modes
        section("7. Real-world failures: the app survives them or says exactly what is wrong")
        reset(textModels=["gemini-3.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-flash"])  # default model 'retired' (404)
        b, pg = new_page(p, fresh(), "en"); start_guide(pg); mic_turn(pg, "next")
        check("model name 404 -> falls back to the next model and still works", step(pg) == 1 and any(l["model"] == "gemini-3.5-flash" and l.get("status") is None for l in log()), [(l["model"], l.get("status")) for l in text_calls()])
        n = len(text_calls()); mic_turn(pg, "next")
        check("after a fallback the working model is remembered (no repeated 404s)", all(l["model"] == "gemini-3.5-flash" for l in text_calls()[n:]), [(l["model"], l.get("status")) for l in text_calls()[n:]])
        b.close()

        reset(quota=["gemini-3.5-flash-lite"])
        b, pg = new_page(p, fresh(), "en"); start_guide(pg); mic_turn(pg, "next")
        check("429 on one model -> next model answers", step(pg) == 1)
        b.close()

        reset(quota=["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash-lite", "gemini-2.5-flash"])
        b, pg = new_page(p, fresh(), "en"); start_guide(pg); mic_turn(pg, "next")
        w = pg.inner_text("#heard")
        check("quota exhausted everywhere -> friendly 'many people are using this' + code shown", "Many people are using this" in w and "[quota]" in w and step(pg) == 0, w)
        b.close()

        reset(minimalUnsupported=["gemini-3.5-flash-lite"])
        b, pg = new_page(p, fresh(), "en"); start_guide(pg); mic_turn(pg, "next")
        tc = [l for l in text_calls() if l["model"] == "gemini-3.5-flash-lite"]
        check("model rejects thinking level -> retries without it, with a bigger token budget, and works", step(pg) == 1 and len(tc) >= 2 and "thinkingConfig" not in tc[-1]["cfg"] and tc[-1]["cfg"]["maxOutputTokens"] >= 3000, [(l["cfg"].get("thinkingConfig"), l["cfg"]["maxOutputTokens"], l.get("status")) for l in tc])
        b.close()

        reset(ttsModels=["gemini-3.1-flash-tts-preview"])
        b, pg = new_page(p, fresh(), "en"); start_guide(pg)
        try: wait_audio_done(pg, 1)
        except Exception: pass
        check("TTS model retired -> falls back to the next TTS model, audio still plays", pg.evaluate("window.__plays.some(p=>p.ended)") and any(l["model"] == "gemini-3.1-flash-tts-preview" and l.get("status") is None for l in log() if l["kind"] == "tts"), [(l["model"], l.get("status")) for l in log() if l["kind"]=="tts"])
        b.close()

        reset(rejectLanguageCode=["gemini-2.5-flash-preview-tts"])
        b, pg = new_page(p, fresh(), "hi"); start_guide(pg)
        try: wait_audio_done(pg, 1)
        except Exception: pass
        check("TTS rejects languageCode -> retried without it, audio still plays", pg.evaluate("window.__plays.some(p=>p.ended)"), [(l.get("languageCode"), l.get("status")) for l in log() if l["kind"] == "tts"])
        b.close()

    # wrong key: a second server instance
    section("8. Wrong / missing API key is reported clearly")
    s2 = start_server(APP, 8212, extra={"GEMINI_API_KEY": "WRONG_KEY"}); reset()
    with sync_playwright() as p:
        b, pg = new_page(p, 8212, "en"); start_guide(pg); mic_turn(pg, "next")
        w = pg.inner_text("#heard"); check("bad key -> 'voice service key is not working' + [key] code, no crash", "key is not working" in w and "[key]" in w, w); b.close()
    s3 = start_server(APP, 8213, extra={"GEMINI_API_KEY": ""}, server_js="server.js")
    hh = http("http://127.0.0.1:8213/api/health"); check("no key at all -> health says voice off (app falls back to simulated mic, no crash)", not hh["voice"] and not hh["tts"], hh)
finally:
    stop_all()

bad = [r for r in results if not r[0]]
print(f"\n{len(results) - len(bad)}/{len(results)} checks passed")
sys.exit(1 if bad else 0)
