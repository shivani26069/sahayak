// Scripted "speech" for the tests. Each utterance is a distinct pure tone; the mock Gemini "hears" the
// tone and maps it back to what was "said". Everything else (MediaRecorder -> WAV -> base64 -> server -> API) is real.
module.exports = {
  next:      { f: 400,  said: "next" },
  prev:      { f: 500,  said: "previous box" },
  again:     { f: 600,  said: "say that again" },
  slow:      { f: 700,  said: "please speak slower" },
  q_en:      { f: 800,  said: "What is a nominee?" },
  q_hi:      { f: 900,  said: "नॉमिनी क्या होता है?" },
  q_te:      { f: 1000, said: "నామినీ అంటే ఏమిటి?" },
  goto_sign: { f: 1100, said: "take me to the signature" },
  left:      { f: 1200, said: "how many boxes are left?" },
  other_box: { f: 1300, said: "what will I write in the mobile number box?" },
  noise:     { f: 1400, said: "" },
};
