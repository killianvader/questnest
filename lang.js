/* Language Island — free Spanish & French starter for After-School Quest */
(function(){
const LANGS={es:{flag:'🇪🇸',name:'Spanish',native:'Español',tts:'es-ES',hi:'¡Hola!'},fr:{flag:'🇫🇷',name:'French',native:'Français',tts:'fr-FR',hi:'Bonjour !'}};
/* [emoji, English, Spanish, French] */
const TOP={
greet:['👋','Hello & manners',[['👋','hello','hola','bonjour'],['🙋‍♂️','goodbye','adiós','au revoir'],['🙏','please','por favor','s\'il vous plaît'],['💐','thank you','gracias','merci'],['🌙','good night','buenas noches','bonne nuit'],['✅','yes','sí','oui'],['❌','no','no','non'],['📛','my name is…','me llamo…','je m\'appelle…']]],
num:['🔢','Numbers 1–10',[['1️⃣','one','uno','un'],['2️⃣','two','dos','deux'],['3️⃣','three','tres','trois'],['4️⃣','four','cuatro','quatre'],['5️⃣','five','cinco','cinq'],['6️⃣','six','seis','six'],['7️⃣','seven','siete','sept'],['8️⃣','eight','ocho','huit'],['9️⃣','nine','nueve','neuf'],['🔟','ten','diez','dix']]],
col:['🎨','Colours',[['🔴','red','rojo','rouge'],['🔵','blue','azul','bleu'],['🟢','green','verde','vert'],['🟡','yellow','amarillo','jaune'],['🟠','orange','naranja','orange'],['🟣','purple','morado','violet'],['⚫','black','negro','noir'],['⚪','white','blanco','blanc'],['🟤','brown','marrón','marron'],['🌸','pink','rosa','rose']]],
ani:['🐾','Animals',[['🐶','dog','el perro','le chien'],['🐱','cat','el gato','le chat'],['🐦','bird','el pájaro','l\'oiseau'],['🐟','fish','el pez','le poisson'],['🐴','horse','el caballo','le cheval'],['🐮','cow','la vaca','la vache'],['🐷','pig','el cerdo','le cochon'],['🐭','mouse','el ratón','la souris'],['🐰','rabbit','el conejo','le lapin'],['🦁','lion','el león','le lion']]],
fam:['👨‍👩‍👧','Family',[['👩‍👧','mum','la mamá','la maman'],['👨‍👦','dad','el papá','le papa'],['👦','brother','el hermano','le frère'],['👧','sister','la hermana','la sœur'],['👵','grandma','la abuela','la grand-mère'],['👴','grandpa','el abuelo','le grand-père'],['👶','baby','el bebé','le bébé'],['👨‍👩‍👧‍👦','family','la familia','la famille']]],
food:['🍎','Food',[['🍎','apple','la manzana','la pomme'],['🍞','bread','el pan','le pain'],['💧','water','el agua','l\'eau'],['🥛','milk','la leche','le lait'],['🧀','cheese','el queso','le fromage'],['🍌','banana','el plátano','la banane'],['🥚','egg','el huevo','l\'œuf'],['🎂','cake','el pastel','le gâteau'],['🍚','rice','el arroz','le riz'],['🍗','chicken','el pollo','le poulet']]]};
let ctx,root,L,lang;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const shuffle=a=>[...a].sort(()=>Math.random()-.5),pick=a=>a[Math.floor(Math.random()*a.length)];
const col=()=>lang==='es'?2:3;
let VOICES=[];function loadVoices(){try{VOICES=speechSynthesis.getVoices()}catch(e){}}loadVoices();try{speechSynthesis.onvoiceschanged=loadVoices}catch(e){}
const hasVoice=()=>!VOICES.length||VOICES.some(v=>v.lang&&v.lang.toLowerCase().startsWith(lang));
function speak(t,slow){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t.replace('…',''));u.lang=LANGS[lang].tts;u.rate=slow?.6:.8;const v=VOICES.find(v=>v.lang===LANGS[lang].tts)||VOICES.find(v=>v.lang&&v.lang.toLowerCase().startsWith(lang));if(v)u.voice=v;speechSynthesis.speak(u)}catch(e){}}
const today=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function streak(){const D=L.days||[];let n=0;const d=new Date();for(;;){const s=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;if(D.includes(s)){n++;d.setDate(d.getDate()-1)}else break}return n}
function pickLang(){root.innerHTML=`<div class="top"><button class="btn ghost" id="lx">← Back</button></div>
 <h2>🏝️ Language Island</h2><p class="sub">Learn a new language with pictures and sounds. Pick one to start!</p>
 <div class="lgrid">${Object.entries(LANGS).map(([k,v])=>`<button class="lcard" data-l="${k}"><span>${v.flag}</span><b>${v.name}</b><small>${v.native} · ${Object.values(TOP).reduce((t,x)=>t+x[2].length,0)} words</small>${(L[k]&&Object.keys(L[k]).length)?`<small>⭐ ${Object.values(L[k]).reduce((t,x)=>t+x,0)} stars</small>`:''}</button>`).join('')}
 <div class="lcard soon"><span>🇳🇬</span><b>Yoruba · Igbo · Hausa</b><small>Coming soon</small></div></div>`;
 root.querySelector('#lx').onclick=()=>ctx.exit();root.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{lang=b.dataset.l;L.last=lang;ctx.save(L);home()})}
function home(){const P=L[lang]||{},V=LANGS[lang];
 root.innerHTML=`<div class="top"><button class="btn ghost" id="lb">← Languages</button><span class="sp"></span>${streak()?`<span class="pill">🔥 ${streak()} day${streak()>1?'s':''}</span>`:''}</div>
 <h2>${V.flag} ${V.name}</h2><p class="sub">${esc(V.hi)} Pick a topic. Learn the words first, then play!</p>
 ${hasVoice()?'':`<div class="lockmsg">🔈 This device has no ${V.name} voice, so words may sound English. Try another device, or add a ${V.name} voice in the device's speech settings.</div>`}
 <div class="hgrid">${Object.entries(TOP).map(([k,t])=>{const s=P[k]||0;return`<button class="hs ${s?'d':''}" data-t="${k}"><span>${t[0]}</span><b>${esc(t[1])}</b><small>${'⭐'.repeat(s)}${'☆'.repeat(3-s)}</small></button>`}).join('')}</div>`;
 root.querySelector('#lb').onclick=pickLang;root.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>learn(b.dataset.t,0))}
function learn(tk,i){const T=TOP[tk],W=T[2],w=W[i],c=col();
 root.innerHTML=`<div class="top"><button class="btn ghost" id="lb">← Topics</button><span class="sp"></span><span class="pill">${i+1} / ${W.length}</span></div>
 <div class="card prog learn"><div class="le" style="font-size:96px">${w[0]}</div><h2 class="lw">${esc(w[c])}</h2><p class="note" style="font-size:18px">= ${esc(w[1])}</p>
 <div class="row"><button class="btn" id="lh">🔊 Hear it</button><button class="btn ghost" id="ls">🐢 Slowly</button></div><p class="gr">Say it out loud 3 times! 🗣️</p></div>
 <div class="row"><button class="btn ghost" id="lp" ${i?'':'disabled'}>◀</button>${i<W.length-1?'<button class="btn" id="ln">Next ▶</button>':'<button class="btn" id="lg">🎮 Play the game!</button>'}</div>`;
 speak(w[c]);const q=s=>root.querySelector(s);
 q('#lb').onclick=home;q('#lh').onclick=()=>speak(w[c]);q('#ls').onclick=()=>speak(w[c],true);q('#lp').onclick=()=>learn(tk,i-1);
 if(q('#ln'))q('#ln').onclick=()=>learn(tk,i+1);if(q('#lg'))q('#lg').onclick=()=>play(tk)}
function play(tk){const W=TOP[tk][2],c=col(),young=ctx.grade<=1,N=8;let n=0,right=0;
 const order=shuffle([...W,...W]).slice(0,N);
 const next=()=>{if(n>=N)return finish();const w=order[n],kind=young?pick(['listen','listen','seepic']):pick(['listen','seepic','seeword','listen']);
  const others=shuffle(W.filter(x=>x!==w)).slice(0,3),opts=shuffle([w,...others]);
  const prompt=kind==='listen'?'Listen! Tap the right picture.':kind==='seepic'?`Which one is “${w[c]}”?`:'What is this called?';
  root.innerHTML=`<div class="top"><button class="btn ghost" id="lb">✕</button><span class="sp"></span><span class="pill">${n+1} / ${N} · ⭐ ${right}</span></div>
  <h2 style="text-align:center">${esc(prompt)}</h2>
  ${kind==='seeword'?`<div style="font-size:100px;text-align:center">${w[0]}</div>`:`<div class="row"><button class="btn" id="lh">🔊 Hear it again</button></div>`}
  <div class="opts ${kind==='seeword'?'':'pics'}">${opts.map((o,i)=>`<button class="opt" data-o="${i}">${kind==='seeword'?esc(o[c]):`${o[0]}<small class="lbl">${esc(o[1])}</small>`}</button>`).join('')}</div><p class="gr" id="lf" style="text-align:center"></p>`;
  if(kind!=='seeword')speak(w[c]);const q=s=>root.querySelector(s);q('#lb').onclick=home;if(q('#lh'))q('#lh').onclick=()=>speak(w[c]);
  let first=true;
  root.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const o=opts[+b.dataset.o];if(o===w){b.classList.add('right');if(first)right++;ctx.sfx('win');speak(w[c]);q('#lf').textContent=`✅ ${w[0]} ${w[c]} = ${w[1]}`;root.querySelectorAll('[data-o]').forEach(x=>x.disabled=true);n++;setTimeout(next,1400)}
   else{first=false;b.classList.add('wrong');b.disabled=true;ctx.sfx('no');q('#lf').textContent=`That one is “${o[c]}” (${o[1]}). Try again!`}})};
 const finish=()=>{const st=right>=8?3:right>=6?2:right>=4?1:0;L[lang]=L[lang]||{};const prev=L[lang][tk]||0;L[lang][tk]=Math.max(prev,st);L.days=[...new Set([...(L.days||[]),today()])].slice(-60);ctx.save(L);
  const got=st>=2?ctx.award(lang+tk,`${LANGS[lang].name}: ${TOP[tk][1]}`):false;ctx.sfx(st>=2?'win':'no');
  root.innerHTML=`<div class="done card"><div style="font-size:80px">${st===3?'🏆':st===2?'🌟':st===1?'👍':'💪'}</div><h2>${right} out of ${N}!</h2><p class="gr" style="font-size:30px">${'⭐'.repeat(st)}${'☆'.repeat(3-st)}</p>
  ${got?'<p class="gr">+1 ★ added to your stars!</p>':''}<p class="note">${st<3?'Play again to earn all 3 stars.':'Perfect! Try another topic.'}</p>
  <div class="row"><button class="btn ghost" id="la">Learn again</button><button class="btn ghost" id="lr">Play again</button><button class="btn" id="lt">Topics</button></div></div>`;
  ctx.say(st>=2?'Fantastic!':'Good try! Practise and play again.');
  root.querySelector('#la').onclick=()=>learn(tk,0);root.querySelector('#lr').onclick=()=>play(tk);root.querySelector('#lt').onclick=home};
 next()}
window.LanguageIsland={start(c){ctx=c;L=ctx.load()||{};root=document.getElementById('app');lang=null;pickLang()},stop(){try{speechSynthesis.cancel()}catch(e){}}};
})();
