const IMG=["img/form-p1.jpg","img/form-p2.jpg"],PW=910,PH=1286;
/* ---------- i18n ---------- */
const T={hi:{},te:{},en:{}};
Object.assign(T.hi,{home:"होम",proto:"प्रोटोटाइप",close:"बंद करें",back:"वापस",aboutT:"सहायक के बारे में",aboutB:["सहायक एक आवाज़-आधारित फ़ॉर्म भरने का सहायक है।","यह आपकी आवाज़ और सवालों को समझने तथा आपकी भाषा में बोलकर मार्गदर्शन देने के लिए Google Gemini AI का उपयोग करता है।","स्क्रीन पर दिखने वाला फ़ॉर्म और विवरण डेमो के लिए नमूना डेटा हैं। बोलने पर आपकी आवाज़ और फ़ॉर्म की जानकारी प्रोसेसिंग के लिए Google को भेजी जाती है।"],

homeNote:"Google Gemini AI से लाइव आवाज़ मार्गदर्शन। डेमो में नमूना फ़ॉर्म दिखाया गया है।",homeSay:"मैं फ़ॉर्म भरने में आपकी मदद करूँगा।",
demoTag:"डेमो",upTitle:"अपना फ़ॉर्म अपलोड कीजिए",upNote:"फ़ोटो लीजिए या फ़ाइल चुनिए। अभी डेमो के लिए पोस्ट ऑफ़िस का फ़ॉर्म खुलेगा।",upTap:"यहाँ दबाइए, डेमो में दिखेगा कि ये कैसे काम करता है।",upBtn:"फ़ॉर्म अपलोड करें",reading:"मैं आपका फ़ॉर्म पढ़ रहा हूँ…",pUp:"फ़ॉर्म अपलोड करने के लिए यहाँ दबाइए।",
listening:"सुन रहा हूँ…",


filledTitle:"भरा हुआ फ़ॉर्म",filledSay:"ये आपका फ़ॉर्म है, पहले से भरा हुआ। हर खाने को देखिए और यही शब्द अपने फ़ॉर्म में लिखिए। बड़ा देखने के लिए, बड़ा दबाइए।",copyHint:"भूरे अक्षर अपने कागज़ के फ़ॉर्म पर उतारिए",checkStaff:"जमा करने से पहले कर्मचारी से जँचवाइए।",guideBtn:"खाना-खाना बताइए",finBtn:"मैंने लिख लिया",zoomIn:"बड़ा",zoomOut:"छोटा",page:"पन्ना",tagStaff:"कर्मचारी से पूछिए",tagSign:"यहाँ खुद दस्तख़त कीजिए",pZoom:"फ़ॉर्म को बड़ा करने के लिए ये दबाइए।",pGuide:"अगर आप चाहें कि मैं एक-एक खाना समझाऊँ, तो ये दबाइए।",
L:{acct:"खाते का प्रकार",name:"पूरा नाम",hus:"पति या पिता का नाम",addr:"पता",pin:"पिन कोड",mob:"मोबाइल नंबर",dob:"जन्म तारीख",oper:"खाता चलाने का तरीका",amt:"पहली जमा राशि, अंकों में",words:"जमा राशि, शब्दों में",nom:"नॉमिनी",aad:"आधार नंबर",sign:"दस्तख़त",cdate:"तारीख",cpay:"किसे भुगतान",cwords:"रकम शब्दों में",cfig:"रकम अंकों में",title:"टाइटल",gender:"लिंग",kycp:"फ़ोटो पहचान दस्तावेज़",kyca:"पते के प्रमाण का दस्तावेज़",mode:"जमा करने का तरीका"},
intro:(l,v,k)=>{const f=["dob","amt","words","cdate"].includes(k),a=f?"आपकी":"आपका";return `यहाँ आपको ${l} ${f?"लिखनी":"लिखना"} है।${v?` ${a} ${l} है ${v}।`:` ${a} ${l} नीचे दिखाया है।`} ये अक्षर इस खाने में भरिए।`},tick:(l,o)=>`यहाँ आपको ${l} बताना है। “${o}” पर निशान लगाइए।`,staff:l=>`यहाँ ${l} भरना है। मुझे इसके बारे में पक्का नहीं पता। कृपया कर्मचारी से पूछिए।`,sign:l=>`यहाँ आपको ${l} करना है। अपने हाथ से अपना दस्तख़त कीजिए।`,
noteAad:"ये नंबर सिर्फ़ मेमोरी में है और काम पूरा होते ही मिट जाएगा।",noteMatch:"अंक और शब्द एक जैसे होने चाहिए। साफ़ लिखिए। काट-छाँट मत कीजिए।",noteSelf:"अगर पैसे आप खुद ले रहे हैं, तो SELF लिखिए।",lead:"अब ये अक्षर एक-एक करके लिखिए।",leadW:"अब ये शब्द एक-एक करके लिखिए।",
next:"अगला",nextSub:"लिख लिया? तो ये दबाइए",rep:"दोबारा",slow:"धीरे",prev:"पिछला",mic:"बोलकर बताइए",slowOn:"अब मैं धीरे बोल रहा हूँ",normal:"सामान्य",slowSay:"ठीक है, अब मैं धीरे बोलूँगा।",normSay:"ठीक है, अब सामान्य गति से।",
tRep:"अगर आप लिख नहीं पाए, तो मुझे दोबारा सुनने के लिए ये दबाइए।",tSlow:"अगर मैं तेज़ बोल रहा हूँ, तो धीरे सुनने के लिए ये दबाइए।",tNext:"जब लिख लें, तो अगला खाना सुनने के लिए ये दबाइए। आप बोल भी सकते हैं: अगला।",
doneTitle:"हो गया!",doneSub:"सभी खाने भर गए। जमा करने से पहले फ़ॉर्म कर्मचारी को दिखाइए।",again:"फिर से शुरू करें",});
Object.assign(T.te,{home:"హోమ్",proto:"ప్రోటోటైప్",close:"మూసివేయండి",back:"వెనక్కి",aboutT:"సహాయక్ గురించి",aboutB:["సహాయక్ అనేది మాటల ద్వారా ఫారం నింపడానికి సహాయపడే యాప్.","మీ మాటలను, ప్రశ్నలను అర్థం చేసుకోవడానికి మరియు మీ భాషలో సమాధానం చెప్పడానికి ఇది Google Gemini AI ని ఉపయోగిస్తుంది.","స్క్రీన్‌పై కనిపించే ఫారం మరియు వివరాలు డెమో కోసం నమూనా డేటా మాత్రమే. మీరు మాట్లాడినప్పుడు ఆడియో మరియు ఫారం వివరాలు ప్రాసెసింగ్ కోసం Googleకు పంపబడతాయి."],

homeNote:"Google Gemini AI తో లైవ్ వాయిస్ మార్గదర్శనం. డెమోలో నమూనా ఫారం చూపబడుతుంది.",homeSay:"ఫారం నింపడంలో నేను మీకు సహాయం చేస్తాను.",
demoTag:"డెమో",upTitle:"మీ ఫారం అప్‌లోడ్ చేయండి",upNote:"ఫోటో తీయండి లేదా ఫైల్ ఎంచుకోండి. ఇప్పుడు డెమో కోసం పోస్టాఫీస్ ఫారం తెరుచుకుంటుంది.",upTap:"ఇక్కడ నొక్కండి, ఇది ఎలా పనిచేస్తుందో డెమోలో కనిపిస్తుంది.",upBtn:"ఫారం అప్‌లోడ్ చేయండి",reading:"మీ ఫారం చదువుతున్నాను…",pUp:"ఫారం అప్‌లోడ్ చేయడానికి ఇక్కడ నొక్కండి.",
listening:"వింటున్నాను…",


filledTitle:"నింపిన ఫారం",filledSay:"ఇది మీ ఫారం, ముందే నింపబడింది. ప్రతి గడిని చూసి, ఇవే మాటలను మీ ఫారంలో రాయండి. పెద్దగా చూడాలంటే, పెద్దది నొక్కండి.",copyHint:"గోధుమ రంగు అక్షరాలను మీ కాగితం ఫారంపై రాయండి",checkStaff:"సమర్పించే ముందు సిబ్బందితో సరిచూసుకోండి.",guideBtn:"గడి గడిగా చెప్పండి",finBtn:"నేను రాసేశాను",zoomIn:"పెద్దది",zoomOut:"చిన్నది",page:"పేజీ",tagStaff:"సిబ్బందిని అడగండి",tagSign:"ఇక్కడ మీరే సంతకం చేయండి",pZoom:"ఫారం పెద్దగా చూడటానికి ఇది నొక్కండి.",pGuide:"నేను ఒక్కో గడినీ వివరించాలంటే ఇది నొక్కండి.",
L:{acct:"ఖాతా రకం",name:"పూర్తి పేరు",hus:"భర్త లేదా తండ్రి పేరు",addr:"చిరునామా",pin:"పిన్ కోడ్",mob:"మొబైల్ నంబర్",dob:"పుట్టిన తేదీ",oper:"ఖాతా నిర్వహణ విధానం",amt:"మొదటి జమ మొత్తం, అంకెల్లో",words:"జమ మొత్తం, అక్షరాల్లో",nom:"నామినీ",aad:"ఆధార్ నంబర్",sign:"సంతకం",cdate:"తేదీ",cpay:"ఎవరికి చెల్లింపు",cwords:"మొత్తం అక్షరాల్లో",cfig:"మొత్తం అంకెల్లో",title:"టైటిల్",gender:"లింగం",kycp:"ఫోటో గుర్తింపు పత్రం",kyca:"చిరునామా రుజువు పత్రం",mode:"జమ చేసే విధానం"},
intro:(l,v)=>`ఇక్కడ మీరు ${l} రాయాలి.${v?` మీ ${l} ${v}.`:` మీ ${l} కింద చూపబడింది.`} ఈ అక్షరాలను ఈ గడిలో రాయండి.`,tick:(l,o)=>`ఇక్కడ మీరు ${l} చెప్పాలి. “${o}” పై గుర్తు పెట్టండి.`,staff:l=>`ఇక్కడ ${l} నింపాలి. దీని గురించి నాకు ఖచ్చితంగా తెలియదు. దయచేసి సిబ్బందిని అడగండి.`,sign:l=>`ఇక్కడ మీరు ${l} చేయాలి. మీ చేత్తో మీరే సంతకం చేయండి.`,
noteAad:"ఈ నంబర్ మెమరీలోనే ఉంటుంది, పని పూర్తి కాగానే తొలగిపోతుంది.",noteMatch:"అంకెలు, అక్షరాలు ఒకేలా ఉండాలి. స్పష్టంగా రాయండి. కొట్టివేతలు చేయవద్దు.",noteSelf:"డబ్బు మీరే తీసుకుంటే SELF అని రాయండి.",lead:"ఇప్పుడు ఈ అక్షరాలను ఒక్కొక్కటిగా రాయండి.",leadW:"ఇప్పుడు ఈ పదాలను ఒక్కొక్కటిగా రాయండి.",
next:"తర్వాత",nextSub:"రాశారా? అయితే ఇది నొక్కండి",rep:"మళ్ళీ",slow:"నెమ్మదిగా",prev:"ముందు",mic:"మాట్లాడండి",slowOn:"ఇప్పుడు నెమ్మదిగా చెబుతున్నాను",normal:"మామూలుగా",slowSay:"సరే, ఇప్పుడు నెమ్మదిగా చెబుతాను.",normSay:"సరే, ఇప్పుడు మామూలు వేగంతో.",
tRep:"మీరు రాయలేకపోతే, నేను మళ్ళీ చెప్పడానికి ఇది నొక్కండి.",tSlow:"నేను వేగంగా చెబితే, నెమ్మదిగా వినడానికి ఇది నొక్కండి.",tNext:"రాసిన తర్వాత, తర్వాతి గడి వినడానికి ఇది నొక్కండి. మీరు ‘తర్వాత’ అని కూడా చెప్పవచ్చు.",
doneTitle:"అయిపోయింది!",doneSub:"అన్ని గడులు నిండాయి. సమర్పించే ముందు ఫారం సిబ్బందికి చూపించండి.",again:"మళ్ళీ మొదలుపెట్టండి",});
Object.assign(T.en,{home:"Home",proto:"PROTOTYPE",close:"Close",back:"Back",aboutT:"About Sahayak",aboutB:["Sahayak is a voice-first assistant that helps you fill paper forms step by step.","It uses Google Gemini AI to hear what you say, answer questions in your own language, and speak guidance aloud.","The form and details shown on screen are sample data for this demo. When you talk, your voice audio and form context are sent to Google for processing."],

homeNote:"Live AI voice guidance powered by Google Gemini. Demo uses a sample form.",homeSay:"I will help you fill your form.",
demoTag:"DEMO",upTitle:"Upload your form",upNote:"Take a photo or choose a file. For this demo, the Post Office form opens.",upTap:"Click here to see how it works in the demo.",upBtn:"Upload form",reading:"Reading your form…",pUp:"Click here to upload your form.",
listening:"Listening…",


filledTitle:"Your filled form",filledSay:"Here is your form, already filled. Look at each box and write the same words on your own form. Press Bigger to see it larger.",copyHint:"Copy the brown writing onto your paper form",checkStaff:"Check with the staff before you submit.",guideBtn:"Guide me box by box",finBtn:"I have finished copying",zoomIn:"Bigger",zoomOut:"Smaller",page:"Page",tagStaff:"Ask the staff",tagSign:"Sign here yourself",pZoom:"Press this to make the form bigger.",pGuide:"If you want me to explain one box at a time, press this.",
L:{acct:"account type",name:"full name",hus:"husband or father name",addr:"address",pin:"PIN code",mob:"mobile number",dob:"date of birth",oper:"way the account is operated",amt:"first deposit, in figures",words:"deposit amount, in words",nom:"nominee",aad:"Aadhaar number",sign:"signature",cdate:"date",cpay:"pay to",cwords:"amount in words",cfig:"amount in figures",title:"title",gender:"gender",kycp:"photo ID document",kyca:"address proof document",mode:"mode of deposit"},
intro:(l,v)=>`Here you need to write your ${l}.${v?` Your ${l} is ${v}.`:` It is shown below.`} Write these in this box.`,tick:(l,o)=>`Here you choose the ${l}. Mark “${o}”.`,staff:l=>`Here is the ${l} part. I am not sure about this. Please ask the staff.`,sign:l=>`Here you give your ${l}. Sign with your own hand.`,
noteAad:"This number stays in memory only and is erased when you finish.",noteMatch:"The figures and the words must match. Write neatly. Do not cut or overwrite.",noteSelf:"If you are taking the money yourself, write SELF.",lead:"Now write these letters one by one.",leadW:"Now write these words one by one.",
next:"Next",nextSub:"Done writing? Press this",rep:"Again",slow:"Slower",prev:"Previous",mic:"Tap to talk",slowOn:"Now speaking slowly",normal:"Normal",slowSay:"Okay, I will speak slowly now.",normSay:"Okay, normal speed again.",
tRep:"If you could not write it, press this and I will say it again.",tSlow:"If I am too fast, press this to hear it slowly.",tNext:"When you have written it, press this for the next box. You can also say: next.",
doneTitle:"All done!",doneSub:"All boxes are filled. Show the form to the staff before you submit.",again:"Start again",});
Object.assign(T.hi,{homeTitle:"फ़ॉर्म भरने में मदद",homeSub:"मैं आपको बोलकर बताऊँगा कि क्या लिखना है",have:"मेरे पास फ़ॉर्म है",demo:"डेमो फ़ॉर्म",demoSub:"नमूना फ़ॉर्म से सीखिए",pHave:"अगर आपके पास फ़ॉर्म है, तो ये दबाइए।",pDemo:"सीखने के लिए डेमो फ़ॉर्म, ये दबाइए।",doneSay:"सभी खाने भर गए। फ़ॉर्म कर्मचारी को दिखाइए।"});
Object.assign(T.te,{homeTitle:"ఫారం నింపడానికి సహాయం",homeSub:"ఏం రాయాలో నేను చెబుతాను",have:"నా దగ్గర ఫారం ఉంది",demo:"డెమో ఫారం",demoSub:"నమూనా ఫారంతో నేర్చుకోండి",pHave:"మీ దగ్గర ఫారం ఉంటే, ఇది నొక్కండి.",pDemo:"నేర్చుకోవడానికి డెమో ఫారం, ఇది నొక్కండి.",doneSay:"అన్ని గడులు నిండాయి. ఫారం సిబ్బందికి చూపించండి."});
Object.assign(T.en,{homeTitle:"Help with your form",homeSub:"I will tell you what to write, by voice",have:"I have a form",demo:"Demo form",demoSub:"Learn with a sample form",pHave:"If you have a form, press this.",pDemo:"To learn with a sample form, press this.",doneSay:"All boxes are filled. Show the form to the staff."});
Object.assign(T.hi,{thinking:"सोच रहा हूँ…",noHear:"माफ़ कीजिए, मैं सुन नहीं पाया। कृपया दोबारा बोलिए।",micDenied:"मुझे माइक्रोफ़ोन की अनुमति चाहिए। कृपया अनुमति दीजिए।",oops:"कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश कीजिए।"});
Object.assign(T.te,{thinking:"ఆలోచిస్తున్నాను…",noHear:"క్షమించండి, నాకు వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి.",micDenied:"నాకు మైక్రోఫోన్ అనుమతి కావాలి. దయచేసి అనుమతి ఇవ్వండి.",oops:"ఏదో తప్పు జరిగింది. దయచేసి మళ్ళీ ప్రయత్నించండి."});
Object.assign(T.en,{thinking:"Thinking…",noHear:"Sorry, I did not catch that. Please say it again.",micDenied:"I need microphone permission. Please allow it.",oops:"Something went wrong. Please try again."});
Object.assign(T.hi,{errKey:"आवाज़ की सेवा की चाबी ठीक नहीं है। कृपया ऐप बनाने वाले को बताइए।",errQuota:"अभी बहुत लोग उपयोग कर रहे हैं। थोड़ी देर बाद फिर कोशिश कीजिए।",errModel:"आवाज़ की सेवा अभी उपलब्ध नहीं है। कृपया बाद में कोशिश कीजिए।",errNet:"इंटरनेट या सर्वर से जुड़ नहीं पा रहा हूँ। कृपया जाँचिए।"});
Object.assign(T.te,{errKey:"స్వర సేవ కీ సరిగా లేదు. దయచేసి యాప్ తయారు చేసినవారికి చెప్పండి.",errQuota:"ఇప్పుడు చాలా మంది వాడుతున్నారు. కొంచెం సేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.",errModel:"స్వర సేవ ఇప్పుడు అందుబాటులో లేదు. దయచేసి తర్వాత ప్రయత్నించండి.",errNet:"ఇంటర్నెట్ లేదా సర్వర్‌కు కనెక్ట్ కాలేకపోతున్నాను. దయచేసి చూడండి."});
Object.assign(T.en,{errKey:"The voice service key is not working. Please tell the person who set up the app.",errQuota:"Many people are using this right now. Please try again in a little while.",errModel:"The voice service is not available right now. Please try again later.",errNet:"I cannot reach the internet or the server. Please check."});
/* ---------- helpers ---------- */
const SP={hi:"hi-IN",te:"te-IN",en:"en-IN"},$=id=>document.getElementById(id),sleep=ms=>new Promise(r=>setTimeout(r,ms));
let lang="en",run=0,rate=.95,slowMode=false,toured=false,i=0;
function txt(){document.querySelectorAll("[data-t]").forEach(e=>{const v=T[lang][e.dataset.t];if(typeof v=="string")e.textContent=v});document.documentElement.lang=lang}
let blocked=false,vtimer=0;
function voiceBad(){const n=$("vnote");n.style.display="block";clearTimeout(vtimer);vtimer=setTimeout(()=>n.style.display="none",4500)}
function speakBrowser(t,l=lang,r=rate){return new Promise(res=>{if(!window.speechSynthesis){voiceBad();sleep(Math.min(t.length*60,2500)).then(res);return}const u=new SpeechSynthesisUtterance(t);u.lang=SP[l];u.rate=r;let d=0;const f=()=>{if(!d){d=1;res()}};u.onend=f;u.onerror=e=>{const er=e&&e.error;if(er=="canceled"||er=="interrupted")return f();if(er=="not-allowed"){blocked=true;return f()}voiceBad();sleep(Math.min(t.length*60,2500)).then(f)};setTimeout(f,Math.max(1500,t.length*100/r));speechSynthesis.speak(u)})}
async function tour(items,id){for(let k=0;k<items.length;k++){if(id!==run)return;const [b,t]=items[k],e=$(b);if(!e)continue;e.classList.add("point");await speak(t,lang,rate,k===0?()=>prefetchSeq(items.slice(1).map(([,txt])=>[txt,lang,rate]),id):undefined);if(id!==run){e.classList.remove("point");return}await sleep(40);e.classList.remove("point")}}
function go(s){stopSpeech();run++;$("vnote").style.display="none";document.querySelectorAll(".screen").forEach(e=>e.classList.remove("on"));$("s-"+s).classList.add("on");document.querySelectorAll(".point").forEach(e=>e.classList.remove("point"));document.querySelectorAll(".say").forEach(e=>e.classList.remove("say"));
 $("topbar").classList.toggle("hh",s=="lang");$("topbar").classList.toggle("hid",s=="splash");$("prog").style.width="0";const f={lang:langIntro,home:homeIntro,upload:uploadIntro,filled:filledIntro,done:doneIntro}[s];f&&f()}
function about(o){const onL=$("s-lang").classList.contains("on"),ls=onL?["hi","te","en"]:[lang];$("abT").textContent=ls.map(x=>T[x].aboutT).join(" · ");$("abB").innerHTML=ls.map(x=>T[x].aboutB.map(y=>`<p>${y}</p>`).join("")).join('<hr style="margin:12px 0;border:0;border-top:1px solid var(--line)">');document.querySelector("#about .btn span").textContent=onL?"बंद करें · మూసివేయండి · Close":T[lang].close;$("about").classList.toggle("open",!!o)}
let splashT=0;function leaveSplash(){clearTimeout(splashT);if($("s-splash").classList.contains("on"))go("lang")}
function goHome(){go("home")}
function restart(){go("home")}
/* ================= LIVE VOICE: Sarvam STT/TTS + Gemini brain, via /api/* ================= */
const LIVE={on:false,tts:false,stt:false,agent:false,voice:false,prefetch:false};
const PACE={normal:1.0,slow:.7};               /* tune these two numbers for speaking speed */
const paceFor=r=>r<.8?PACE.slow:PACE.normal;
async function initLive(){try{const r=await fetch("/api/health",{cache:"no-store"});if(r.ok){const h=await r.json();LIVE.tts=!!h.tts;LIVE.stt=!!h.stt;LIVE.agent=!!h.agent;LIVE.voice=!!h.voice;LIVE.prefetch=!!h.prefetch;LIVE.on=LIVE.tts}}catch(e){}}
const audioCache=new Map();
let ttsCooldownUntil=0;
function ttsFetch(text,l,pace){const key=l+"|"+pace+"|"+text;if(audioCache.has(key))return audioCache.get(key);
 if(Date.now()<ttsCooldownUntil)return Promise.reject(new Error("tts cooldown"));
 const p=fetch("/api/tts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,lang:SP[l],pace})}).then(async r=>{if(!r.ok){if(r.status===429||r.status===503)ttsCooldownUntil=Date.now()+(r.status===429?15000:60000);throw new Error("tts "+r.status)}return URL.createObjectURL(await r.blob())});
 audioCache.set(key,p);p.catch(()=>audioCache.delete(key));return p}
let curAudio=null,curDone=null;
function stopSpeech(){if(curAudio){try{curAudio.pause()}catch(e){}curAudio=null}if(curDone){const f=curDone;curDone=null;f()}window.speechSynthesis&&speechSynthesis.cancel()}
function speak(t,l=lang,r=rate,onPlay){if(!LIVE.on){onPlay&&onPlay();return speakBrowser(t,l,r)}
 return new Promise(async res=>{stopSpeech();let done=false;const fin=()=>{if(!done){done=true;if(curDone===fin)curDone=null;res()}};curDone=fin;
  try{const pace=paceFor(r),url=await ttsFetch(t,l,pace);if(done)return;const a=new Audio(url);a.playbackRate=pace>=0.9?1.12:0.86;curAudio=a;a.onended=fin;a.onerror=fin;await a.play();if(!done&&onPlay)onPlay()}
  catch(e){if(done)return;if(e&&e.name=="NotAllowedError"){blocked=true;return fin()}onPlay&&onPlay();speakBrowser(t,l,r).then(fin)}})}
function stepMsg(idx){const t=T[lang],f=STEPS[idx];if(!f)return null;const k=f.k;
 if(f.kind=="tick")return t.tick(t.L[k],f.opt);if(f.kind=="staff")return t.staff(t.L[k]);if(f.kind=="sign")return t.sign(t.L[k]);return t.intro(t.L[k],"",k)}
function prefetch(text,l=lang,r=rate){if(!LIVE.on||!LIVE.prefetch||!text||Date.now()<ttsCooldownUntil)return Promise.resolve();return ttsFetch(text,l,paceFor(r)).catch(()=>{})}
function prefetchSeq(items,id){if(!LIVE.on||!LIVE.prefetch||!items||!items.length)return;let idx=0;
 const nextItem=()=>{if((id!=null&&id!==run)||idx>=items.length)return;const [txt,l=lang,r=rate]=items[idx++];prefetch(txt,l,r).finally(nextItem)};
 nextItem();if(items.length>1)nextItem()}
function prefetchStep(idx){const m=stepMsg(idx);if(m)prefetch(m)}
/* fast path: obvious one-word commands skip the AI round trip */
const QI=[["next",["next","done","okay","continue","finished","अगला","आगे","हो गया","लिख लिया","ठीक है","తర్వాత","తరువాత","రాశాను","రాసేశాను","అయింది","సరే"]],
["prev",["previous","go back","पिछला","वापस","ముందు","వెనక్కి"]],
["repeat",["again","repeat","दोबारा","फिर से","మళ్ళీ","మళ్లీ"]],
["slow",["slow","धीरे","నెమ్మదిగా"]]];
const QW=/\?|\b(what|why|how|which|who|where|when)\b|क्या|कैसे|क्यों|कौन|कितने|कहाँ|ఏమి|ఏమిటి|ఎలా|ఎందుకు|ఎన్ని|ఎవరు|ఎక్కడ/i;
function quickIntent(s){if(QW.test(s))return null;s=s.toLowerCase().replace(/[.,!?।]/g," ").trim();if(s.split(/\s+/).length>3)return null;for(const [a,ws] of QI)if(ws.some(w=>s.includes(w)))return a;return null}
const convo=[];let rec=null;
function micUI(st){const b=$("g-mic"),t=T[lang];b.classList.toggle("on",st=="rec");b.lastElementChild.textContent=st=="rec"?t.listening:st=="think"?t.thinking:t.mic;b.disabled=st=="think"}
function showHeard(said,reply){$("heard").innerHTML="<i class='ico i-mic'></i> <b></b>"+(reply?"\n<i class='ico i-spk'></i> <span></span>":"");$("heard").querySelector("b").textContent=said;if(reply)$("heard").querySelector("span").textContent=reply}
async function mic(){
 if(!LIVE.on||!(LIVE.stt||LIVE.voice))return micLegacy();
 if(rec){rec.stop();return}                       /* tap again = stop and send */
 const id=++run,t=T[lang];stopSpeech();
 let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch(e){console.error("[sahayak] microphone:",e);showWarn(t.micDenied,e&&e.name);await speak(t.micDenied);return}
 if(id!==run){stream.getTracks().forEach(x=>x.stop());return}
 const mime=["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg;codecs=opus"].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||"";
 const mr=new MediaRecorder(stream,mime?{mimeType:mime}:undefined),chunks=[];rec=mr;mr.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
 const AC=window.AudioContext||window.webkitAudioContext,ac=new AC(),an=ac.createAnalyser();an.fftSize=1024;ac.createMediaStreamSource(stream).connect(an);
 const buf=new Uint8Array(an.fftSize);let heard=false,quiet=0,manual=false;const t0=Date.now();
 const origStop=mr.stop.bind(mr);mr.stop=()=>{manual=true;if(mr.state!="inactive")origStop()};
 const iv=setInterval(()=>{an.getByteTimeDomainData(buf);let sum=0;for(const v of buf){const d=(v-128)/128;sum+=d*d}
  if(Math.sqrt(sum/buf.length)>.01){heard=true;quiet=0}else quiet+=100;const el=Date.now()-t0;
  if((heard&&quiet>1000)||el>15000||(!heard&&el>6000)||id!==run){if(mr.state!="inactive")origStop()}},100);
 const stopped=new Promise(r=>{mr.onstop=r});mr.start();micUI("rec");
 await stopped;clearInterval(iv);rec=null;stream.getTracks().forEach(x=>x.stop());try{ac.close()}catch(e){}
 if(id!==run){micUI("idle");return}
 if(!heard&&!(manual&&Date.now()-t0>1200)){micUI("idle");await speak(t.noHear);return}   /* silence: do not waste a request */
 micUI("think");
 try{const raw=new Blob(chunks,{type:mr.mimeType||mime||"audio/webm"});if(LIVE.stt)await handleUtterance(raw,id);else await handleVoice(await blobToWav(raw),id)}
 catch(e){console.error("[sahayak] voice turn failed:",e);if(id===run){showWarn(t.oops,e&&e.code);await speak(t.oops)}}finally{micUI("idle")}}

/* convert whatever the browser recorded into 16 kHz mono WAV (accepted by both Gemini and Sarvam) */
async function blobToWav(blob){
 const AC=window.AudioContext||window.webkitAudioContext,ac=new AC();
 const dec=await ac.decodeAudioData(await blob.arrayBuffer());try{ac.close()}catch(e){}
 const sr=16000,off=new OfflineAudioContext(1,Math.max(1,Math.ceil(dec.duration*sr)),sr),src=off.createBufferSource();src.buffer=dec;src.connect(off.destination);src.start();
 const pcm=(await off.startRendering()).getChannelData(0),out=new DataView(new ArrayBuffer(44+pcm.length*2)),w=(o,s)=>{for(let k=0;k<s.length;k++)out.setUint8(o+k,s.charCodeAt(k))};
 w(0,"RIFF");out.setUint32(4,36+pcm.length*2,true);w(8,"WAVEfmt ");out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,1,true);out.setUint32(24,sr,true);out.setUint32(28,sr*2,true);out.setUint16(32,2,true);out.setUint16(34,16,true);w(36,"data");out.setUint32(40,pcm.length*2,true);
 for(let k=0;k<pcm.length;k++){const v=Math.max(-1,Math.min(1,pcm[k]));out.setInt16(44+k*2,v<0?v*32768:v*32767,true)}
 return new Blob([out],{type:"audio/wav"})}
const b64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(",")[1]);r.onerror=rej;r.readAsDataURL(blob)});
/* what the AI is told: the WHOLE form (every box + its status) so it can answer about any part of the document.
   Aadhaar-style numbers are never sent: only the fact that a number goes there. */
const maskV=v=>v==null?null:String(v).replace(/\b\d{4} \d{4} \d{4}\b/g,"(Aadhaar number, shown on screen)");
function formCtx(){const t=T[lang];return STEPS.map(f=>({label:lang=="en"?t.L[f.k]:t.L[f.k]+" / "+T.en.L[f.k],kind:f.kind,value:maskV(f.v),opt:f.opt||null,page:f.p+1}))}
const voiceBody=extra=>JSON.stringify({lang:SP[lang],i,total:STEPS.length,form:formCtx(),history:convo.slice(-6),...extra});
const ERRK={key:"errKey",nokey:"errKey",quota:"errQuota",model:"errModel",denied:"errModel",network:"errNet",timeout:"errNet"};
async function apiJSON(url,init){let r;try{r=await fetch(url,init)}catch(e){throw Object.assign(new Error(String(e)),{code:"network"})}
 if(!r.ok){let e={};try{e=await r.json()}catch(_){}throw Object.assign(new Error(e.detail||"HTTP "+r.status),{code:e.error||(r.status==429?"quota":"http"+r.status)})}
 return r.json()}
function showWarn(msg,code){const h=$("heard");h.innerHTML="<i class='ico i-mute'></i> <b></b>"+(code?"\n<small></small>":"");h.querySelector("b").textContent=msg;if(code)h.querySelector("small").textContent="["+code+"]"}
async function voiceFail(e,id){console.error("[sahayak] request failed:",e.code,e.message);if(id!==run)return;const t=T[lang],msg=t[ERRK[e.code]]||t.oops;showWarn(msg,e.code);await speak(msg)}
const langOf=c=>Object.keys(SP).find(k=>SP[k]==c)||lang;
async function finishTurn(text,j,id){const t=T[lang],act=j.action,reply=j.reply||"";
 if(id!==run)return;convo.push({role:"user",text});if(reply)convo.push({role:"model",text:reply});
 if(act=="next")return next();if(act=="prev")return prev();if(act=="repeat")return repeat();if(act=="slow")return slow();if(act=="normal")return normal();
 if(act=="goto"&&j.box>=1&&j.box<=STEPS.length){i=j.box-1;return show()}       /* "take me to the signature" */
 showHeard(text,reply);
 await speak(reply||t.noHear,reply?langOf(j.replyLang):lang)}
/* ONE Gemini request does speech-to-text + understanding + answer */
async function handleVoice(wav,id){let j;
 try{j=await apiJSON("/api/voice",{method:"POST",headers:{"Content-Type":"application/json"},body:voiceBody({mime:"audio/wav",audio:await b64(wav)})})}catch(e){return voiceFail(e,id)}
 if(id!==run)return;if(!j.transcript){await speak(T[lang].noHear);return}
 showHeard(j.transcript);await finishTurn(j.transcript,j,id)}
/* optional Sarvam path: Sarvam transcribes, Gemini decides */
async function handleUtterance(blob,id){const t=T[lang];let text="";
 try{text=((await apiJSON("/api/stt?lang="+SP[lang],{method:"POST",headers:{"Content-Type":blob.type||"audio/webm"},body:blob})).transcript||"").trim()}catch(e){return voiceFail(e,id)}
 if(id!==run)return;if(!text){await speak(t.noHear);return}
 showHeard(text);
 let j,q=quickIntent(text);
 if(q)j={action:q,reply:"",replyLang:SP[lang],box:0};
 else if(LIVE.agent){try{j=await apiJSON("/api/agent",{method:"POST",headers:{"Content-Type":"application/json"},body:voiceBody({transcript:text})})}catch(e){return voiceFail(e,id)}}
 else j={action:"unclear",reply:"",replyLang:SP[lang],box:0};
 await finishTurn(text,j,id)}
/* ================= end live voice ================= */
/* language + home + upload */
async function langIntro(){if(!$("s-lang").classList.contains("on"))return;stopSpeech();const id=++run;blocked=false;$("b-spk").classList.remove("point");
 const items=[["b-hi","आप कौन सी भाषा बोलते हैं? "+$("p-hi").textContent,"hi"],["b-te","మీరు ఏ భాష మాట్లాడతారు? "+$("p-te").textContent,"te"],["b-en","Which language do you speak? For English, press this.","en"]];
 for(let k=0;k<items.length;k++){
  if(id!==run)return;const [b,t,l]=items[k],e=$(b),c=$("p-"+b.slice(2));e.classList.add("point");c&&c.classList.add("say");
  await speak(t,l,rate,k===0?()=>prefetchSeq(items.slice(1).map(([,txt,lg])=>[txt,lg,rate]),id):undefined);
  e.classList.remove("point");c&&c.classList.remove("say");if(blocked&&id===run){$("b-spk").classList.add("point");return}}}
function pick(l){lang=l;txt();go("home");const v=window.speechSynthesis&&speechSynthesis.getVoices?speechSynthesis.getVoices():[];if(!LIVE.on&&v.length&&!v.some(x=>(x.lang||"").toLowerCase().startsWith(l)))voiceBad()}
async function homeIntro(){const id=run,t=T[lang],items=[["b-have",t.pHave],["b-demo",t.pDemo]];await speak(t.homeSay,lang,rate,()=>prefetchSeq(items.map(([,txt])=>[txt,lang,rate]),id));await tour(items,id)}
async function uploadIntro(){const id=run;$("b-up").style.display="flex";$("upmsg").textContent="";prefetch(T[lang].reading);await tour([["upbox",T[lang].pUp]],id)}
async function doUpload(){if($("b-up").style.display=="none")return;const id=++run,t=T[lang];$("upbox").classList.remove("point");$("b-up").style.display="none";$("upmsg").textContent=t.reading;await speak(t.reading,lang,rate,()=>prefetchSeq([[t.filledSay,lang,rate],[t.pZoom,lang,rate],[t.pGuide,lang,rate]],id));if(id!==run)return;go("filled")}
/* ---------- the form: sample values and where each one is written (image px) ---------- */
const D={first:"LAKSHMI",last:"DEVI",hus:"RAMULU",flat:"12-4",street:"MAIN ROAD",city:"MEDAK",state:"TELANGANA",pin:"502110",mob:"98765 43210",dob:"04/07/62",aad:"4821 7365 9013",dep:"500",depW:"FIVE HUNDRED ONLY"};
const todayS=()=>{const d=new Date(),p=n=>String(n).padStart(2,"0");return p(d.getDate())+"/"+p(d.getMonth()+1)+"/"+d.getFullYear()};
const STEPS=[
{k:"acct",p:0,r:[234,246,102,20],kind:"tick",opt:"Savings",ink:[{ring:1,x:230,y:243,w:112,h:25}]},
{k:"title",p:0,r:[65,329,120,24],kind:"text",v:"MRS",ink:[{x:80,y:332,t:"MRS"}]},
{k:"name",p:0,r:[185,329,573,24],kind:"text",v:D.first+" "+D.last,ink:[{x:196,y:332,t:D.first},{x:625,y:332,t:D.last}]},
{k:"gender",p:0,r:[758,329,104,24],kind:"text",v:"F",ink:[{x:802,y:332,t:"F"}]},
{k:"hus",p:0,r:[36,424,822,16],kind:"text",v:D.hus,ink:[{x:445,y:412,t:D.hus}]},
{k:"addr",p:0,r:[233,494,189,110],kind:"text",v:`${D.flat} ${D.street}, ${D.city}, ${D.city}, ${D.state}`,ink:[{x:242,y:495,t:D.flat},{x:242,y:517,t:D.street},{x:242,y:539,t:D.city},{x:242,y:561,t:D.city},{x:242,y:583,t:D.state}]},
{k:"pin",p:0,r:[233,603,189,22],kind:"text",v:D.pin,ink:[{x:242,y:605,t:D.pin}]},
{k:"mob",p:0,r:[233,625,189,22],kind:"text",v:D.mob,ink:[{x:242,y:627,t:D.mob}]},
{k:"dob",p:0,r:[77,704,237,22],kind:"text",v:D.dob,ink:[{x:86,y:705,t:D.dob}]},
{k:"oper",p:0,r:[37,801,122,24],kind:"tick",opt:"Single/Self",ink:[{x:134,y:798,t:"&#10003;",fs:26}]},
{k:"kycp",p:0,r:[160,905,103,48],kind:"text",v:"AADHAAR "+D.aad,ink:[{x:168,y:911,t:"AADHAAR",fs:13},{x:166,y:933,t:D.aad,fs:11.5}]},
{k:"kyca",p:0,r:[476,905,117,48],kind:"text",v:"AADHAAR "+D.aad,ink:[{x:482,y:911,t:"AADHAAR",fs:13},{x:481,y:933,t:D.aad,fs:11.5}]},
{k:"amt",p:0,r:[352,990,148,20],kind:"text",v:D.dep,ink:[{x:372,y:988,t:D.dep}]},
{k:"words",p:0,r:[548,990,285,20],kind:"words",v:D.depW,ink:[{x:560,y:988,t:D.depW,fs:15}]},
{k:"mode",p:0,r:[36,1007,300,17],kind:"text",v:"CASH",ink:[{x:160,y:1007,t:"CASH",fs:15}]},
{k:"nom",p:0,r:[36,1072,840,92],kind:"staff",ink:[{x:60,y:1128,tag:"tagStaff"}]},
{k:"aad",p:1,r:[190,38,672,22],kind:"text",v:D.aad,ink:[{x:205,y:36,t:D.aad}]},
{k:"cdate",p:1,r:[43,584,160,22],kind:"text",v:todayS(),ink:[{x:96,y:584,t:todayS()}]},
{k:"sign",p:1,r:[55,655,290,82],kind:"sign",ink:[{x:72,y:690,tag:"tagSign"}]}];
const EXTRA=[];
const FILLS=()=>STEPS.flatMap(s=>s.ink.map(x=>({...x,p:s.p}))).concat(EXTRA);
const inkHTML=(f,t,cls)=>f.tag?`<div class="ftag ${cls||""}" style="left:${f.x}px;top:${f.y}px">${t[f.tag]}</div>`:f.ring?`<div class="fring ${cls||""}" style="left:${f.x}px;top:${f.y}px;width:${f.w}px;height:${f.h}px"></div>`:`<span class="fv2 ${cls||""}" style="left:${f.x}px;top:${f.y}px;font-size:${f.fs||17}px">${f.t}</span>`;
/* ---------- pre-filled view ---------- */
let fz=1,fp=0;
function renderFilled(){const box=$("fscroll"),z=((box.clientWidth||380)/PW)*fz,t=T[lang];$("fim").src=IMG[fp];$("fim").style.width=PW+"px";
 $("fov").innerHTML=FILLS().filter(f=>f.p==fp).map(f=>inkHTML(f,t)).join("");
 const q=$("fpg");q.style.width=PW+"px";q.style.height=PH+"px";q.style.transform=`scale(${z})`;$("fin").style.width=PW*z+"px";$("fin").style.height=PH*z+"px";
 $("ftitle").textContent=t.filledTitle;document.querySelectorAll(".ptab").forEach((e,n)=>{e.textContent=t.page+" "+(n+1);e.classList.toggle("on",n==fp)})}
function zoom(d){fz=Math.min(3,Math.max(1,fz+d));renderFilled()}
function fsel(p){fp=p;$("fscroll").scrollTo(0,0);renderFilled()}
async function filledIntro(){fz=1;fp=0;renderFilled();const id=run,t=T[lang],items=[["b-zoom",t.pZoom],["b-guide",t.pGuide]];await speak(t.filledSay,lang,rate,()=>prefetchSeq(items.map(([,txt])=>[txt,lang,rate]),id));await tour(items,id)}
/* ---------- guided, box by box, with the value written in brown ink on the form ---------- */
let fvOn=false,gz=1,gdx=0,gdy=0,gpeek=null;            /* manual zoom multiplier, manual pan, page the person is peeking at */
const resetView=()=>{gz=1;gdx=0;gdy=0;gpeek=null};
function formView(){const f=STEPS[i],t=T[lang];if(!fvOn){$("form").innerHTML='<div class="fv" id="fv"><div class="pg" id="pg"><img id="im" alt=""><div id="gov"></div><div class="hl" id="hl"></div></div>'
  +'<div class="fvt"><button class="fvb" id="fp0" onclick="gPage(0)"></button><button class="fvb" id="fp1" onclick="gPage(1)"></button></div>'
  +'<div class="fvz"><button class="fvb" id="fzo" onclick="gZoom(-1)">&#8722;</button><button class="fvb" id="fzi" onclick="gZoom(1)">+</button></div><span class="pgtag" id="pgtag"></span></div>';fvOn=true;bindPan()}
 const fv=$("fv"),Wd=fv.clientWidth||380,Hd=fv.clientHeight||260,im=$("im"),shown=gpeek==null?f.p:gpeek,peek=shown!=f.p;
 if(im.dataset.p!=shown){im.src=IMG[shown];im.dataset.p=shown}
 const Sm=Wd/PW,Smin=Math.min(Wd/PW,Hd/PH);let S,bx,by;
 if(!peek){const [x,y,w,h]=f.r,S0=Math.max(Sm*1.2,Math.min(Wd*.9/w,Sm*3.2));S=Math.min(Sm*6,Math.max(Smin,S0*gz));bx=Wd/2-(x+w/2)*S;by=Hd/2-(y+h/2)*S}
 else{S=Math.min(Sm*6,Math.max(Smin,Sm*gz));bx=0;by=0}
 const cl=(v,vw,pw)=>pw<=vw?(vw-pw)/2:Math.min(0,Math.max(vw-pw,v)),tx=cl(bx+gdx,Wd,PW*S),ty=cl(by+gdy,Hd,PH*S);gdx=tx-bx;gdy=ty-by;   /* keep the page on screen */
 const pg=$("pg");pg.style.width=PW+"px";pg.style.height=PH+"px";pg.style.transform=`translate(${tx}px,${ty}px) scale(${S})`;im.style.width=PW+"px";
 $("gov").innerHTML=STEPS.slice(0,i+1).flatMap((s,j)=>s.p==shown?s.ink.filter(k=>!k.tag||j==i).map(k=>inkHTML(k,t,j==i?"new":"")):[]).join("");
 const [x,y,w,h]=f.r;$("hl").style.display=peek?"none":"block";
 $("hl").style.cssText+=`;left:${x-3}px;top:${y-3}px;width:${w+6}px;height:${h+6}px;border-width:${3/S}px`;
 $("pgtag").textContent=t.page+" "+(shown+1);$("fzo").setAttribute("aria-label",t.zoomOut);$("fzi").setAttribute("aria-label",t.zoomIn);$("fzo").title=t.zoomOut;$("fzi").title=t.zoomIn;
 [0,1].forEach(n=>{const e=$("fp"+n);e.textContent=t.page+" "+(n+1);e.classList.toggle("on",n==shown)})}
function gPage(n){if(n==STEPS[i].p){resetView()}else{gpeek=n;gz=1;gdx=0;gdy=0}formView()}   /* tap the current page again = back to following the box */
function gZoom(d){gz=Math.min(4,Math.max(.3,gz*(d>0?1.4:1/1.4)));formView()}
function bindPan(){const fv=$("fv");let d=null;
 fv.addEventListener("pointerdown",e=>{if(e.target.closest(".fvb"))return;d={x:e.clientX,y:e.clientY,dx:gdx,dy:gdy};fv.classList.add("drag");try{fv.setPointerCapture(e.pointerId)}catch(_){}});
 fv.addEventListener("pointermove",e=>{if(!d)return;gdx=d.dx+e.clientX-d.x;gdy=d.dy+e.clientY-d.y;formView()});
 const end=()=>{d=null;fv.classList.remove("drag")};fv.addEventListener("pointerup",end);fv.addEventListener("pointercancel",end)}
window.addEventListener("resize",()=>{if($("s-guide").classList.contains("on"))formView();else if($("s-filled").classList.contains("on"))renderFilled()});
function startGuide(){i=0;rate=.95;slowMode=false;toured=false;fvOn=false;convo.length=0;resetView();go("guide");show()}
function show(){const f=STEPS[i];resetView();formView();$("prog").style.width=((i+1)/STEPS.length*100)+"%";
 $("v-guide").style.display=slowMode?"none":"block";$("v-slow").style.display=slowMode?"none":"none";if(slowMode){$("v-slow").style.display="block"}$("g-back").style.display=i?"flex":"none";
 const wd=f.kind=="words"||(f.kind=="text"&&f.v.length>16),units=wd?f.v.split(" "):f.kind=="text"?[...f.v]:null;
 $("letters").innerHTML=units?units.map((c,n)=>`<span class="l ${c==" "?"sp":""} ${wd?"w":""}" id="l${n}">${c==" "?"":c}</span>`).join(""):f.kind=="tick"?`<span class="l big">${f.opt}</span>`:`<span style="font-size:2.4rem">${f.kind=="sign"?"<i class='ico i-pen'></i>":"<i class='ico i-help'></i>"}</span>`;
 $("cap").textContent="";$("heard").textContent="";say()}
const SYM={"/":"slash","-":"dash",",":"comma",".":"dot"};
async function say(){const id=++run,t=T[lang],f=STEPS[i],k=f.k;stopSpeech();let msg,cap;
 if(f.kind=="tick")msg=cap=t.tick(t.L[k],f.opt);else if(f.kind=="staff")msg=cap=t.staff(t.L[k]);else if(f.kind=="sign")msg=cap=t.sign(t.L[k]);else{msg=t.intro(t.L[k],"",k);cap=t.intro(t.L[k],f.v,k)}
 $("cap").textContent=(f.kind=="text"||f.kind=="words")?t.L[k]+": "+f.v:cap;
 const tourItems=!toured&&i==0&&!slowMode?[["g-rep",t.tRep],["g-slow",t.tSlow],["g-next",t.tNext]]:null;
 await speak(msg,lang,rate,()=>{const q=[];if(tourItems)for(const [,txt] of tourItems)q.push([txt,lang,rate]);const nxt=stepMsg(i+1);if(nxt)q.push([nxt,lang,rate]);prefetchSeq(q,id)});
 if(id!==run)return;
 if(tourItems){toured=true;await tour(tourItems,id)}}
let lk=0;const busy=()=>{const n=Date.now();if(n-lk<450)return true;lk=n;return false};
function next(){if(busy())return;if(i<STEPS.length-1){i++;show()}else go("done")}
function prev(){if(busy())return;if(i>0){i--;show()}}
function repeat(){say()}
async function slow(){slowMode=true;rate=.45;const id=++run;stopSpeech();$("v-guide").style.display="none";$("v-slow").style.display="block";await speak(T[lang].slowSay,lang,rate,()=>prefetchStep(i));if(id!==run)return;say()}
async function normal(){slowMode=false;rate=.95;const id=++run;stopSpeech();$("v-guide").style.display="block";$("v-slow").style.display="none";await speak(T[lang].normSay,lang,rate,()=>prefetchStep(i));if(id!==run)return;say()}
let on=false;function micLegacy(){const b=$("g-mic");if(on)return;on=true;const id=run;b.classList.add("on");b.lastElementChild.textContent=T[lang].listening;setTimeout(()=>{on=false;b.classList.remove("on");b.lastElementChild.textContent=T[lang].mic;if(id===run&&$("s-guide").classList.contains("on"))next()},1800)}
function doneIntro(){speak(T[lang].doneSay)}
txt();$("logo2").src=$("logo1").src;window.addEventListener("load",async()=>{await initLive();splashT=setTimeout(leaveSplash,2400)});
