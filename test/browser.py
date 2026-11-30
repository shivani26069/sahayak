# Shared helpers: start mock + server, drive Chromium with a synthetic microphone.
import subprocess, time, json, os, urllib.request, signal
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.abspath(__file__))
U = json.loads(subprocess.check_output(["node","-e","console.log(JSON.stringify(require('./utterances.js')))"],cwd=ROOT))
PROCS=[]
def sh(cmd, env=None, cwd=None):
    p=subprocess.Popen(cmd,env={**os.environ,**(env or {})},cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True); PROCS.append(p); return p
def stop_all():
    for p in PROCS:
        try: p.send_signal(signal.SIGTERM)
        except Exception: pass
    PROCS.clear()
def http(url, data=None, method=None):
    req=urllib.request.Request(url,data=json.dumps(data).encode() if data is not None else None,method=method or ("POST" if data is not None else "GET"),headers={"Content-Type":"application/json"})
    with urllib.request.urlopen(req,timeout=20) as r: return json.loads(r.read() or b"{}")
def wait_port(port, tries=40):
    for _ in range(tries):
        try: urllib.request.urlopen(f"http://127.0.0.1:{port}/",timeout=1); return
        except urllib.error.HTTPError: return
        except Exception: time.sleep(.25)
    raise RuntimeError(f"port {port} never came up")
def start_mock(port=8199):
    sh(["node","mock-gemini.js"],{"MOCK_PORT":str(port)},ROOT); wait_port(port)
def start_server(app_dir, port, mock_port=8199, extra=None, server_js="server.js"):
    env={"PORT":str(port),"GEMINI_API_KEY":"TEST_KEY","GEMINI_BASE":f"http://127.0.0.1:{mock_port}","SKIP_STARTUP_CHECK":"1","SARVAM_API_KEY":""}
    env.update(extra or {})
    p=sh(["node",server_js],env,app_dir); wait_port(port); return p

# Replaces getUserMedia with a WebAudio tone (1.6 s) so MediaRecorder / decode / WAV conversion are all real.
INIT = """
(() => {
  window.__tone = 0; window.__plays = []; window.__mic = 0;
  navigator.mediaDevices.getUserMedia = async () => {
    window.__mic++;
    const ac = new AudioContext(), dest = ac.createMediaStreamDestination();
    if (window.__tone > 0) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = window.__tone; g.gain.value = 0.6; o.connect(g).connect(dest); o.start(); o.stop(ac.currentTime + 1.6); }
    else { const o = ac.createOscillator(), g = ac.createGain(); g.gain.value = 0; o.connect(g).connect(dest); o.start(); }
    return dest.stream;
  };
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () { const e = { src: this.src.slice(0,40), t: Date.now(), ended: false }; window.__plays.push(e); this.addEventListener('ended', () => e.ended = true); return play.apply(this, arguments); };
})();
"""
def open_browser(p, w=390, h=844):
    b=p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    ctx=b.new_context(viewport={"width":w,"height":h}); ctx.add_init_script(INIT)
    pg=ctx.new_page(); pg.errors=[]; pg.on("pageerror",lambda e:pg.errors.append(str(e)))
    return b,pg
