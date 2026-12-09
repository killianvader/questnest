/* Comic Maker — make-your-own comics for After-School Quest */
(function(){
const BG={
 park:{n:'Park',bg:'linear-gradient(#bfe6ff 60%,#8fd16a 60%)',d:'🌳 ☁️ 🌼'},
 school:{n:'School',bg:'linear-gradient(#ffe9b8 65%,#c98d55 65%)',d:'🏫 📚 ✏️'},
 home:{n:'Home',bg:'linear-gradient(#ffd9e6 62%,#d8a878 62%)',d:'🛋️ 🖼️ 🪴'},
 kitchen:{n:'Kitchen',bg:'linear-gradient(#e8f4ff 62%,#bfbfbf 62%)',d:'🍳 🧁 🍎'},
 beach:{n:'Beach',bg:'linear-gradient(#9fd8ff 45%,#3fa7e0 45%,#3fa7e0 62%,#f4dc9c 62%)',d:'☀️ 🐚 ⛱️'},
 forest:{n:'Forest',bg:'linear-gradient(#cdebc0 60%,#5c8f3b 60%)',d:'🌲 🍄 🌲'},
 space:{n:'Space',bg:'radial-gradient(circle at 30% 30%,#3b3f8c,#0d0f2b)',d:'🪐 ⭐ 🌙'},
 castle:{n:'Castle',bg:'linear-gradient(#d9ccff 62%,#9a8f7d 62%)',d:'🏰 🚩 🐉'},
 city:{n:'City',bg:'linear-gradient(#c9e4ff 60%,#7d8794 60%)',d:'🏙️ 🚕 🚦'},
 ocean:{n:'Under the sea',bg:'linear-gradient(#5fc3e8,#1d5f9e)',d:'🐠 🫧 🪸'},
 snow:{n:'Snow',bg:'linear-gradient(#dfefff 60%,#ffffff 60%)',d:'⛄ ❄️ 🌲'},
 night:{n:'Night',bg:'linear-gradient(#2a2d5c 62%,#3d4a3a 62%)',d:'🌙 ✨ 🦉'}
};
const CH=['🧒','👧','👦','👩','👨','👵','🐱','🐶','🐰','🦊','🐻','🐼','🐸','🦁','🐵','🦄','🐉','🤖','👽','👻','🦸','🧙','🧚','👸','🤴','🧜','🦖','🐧','🐢','🐝'];
const WORDS1=['I','you','we','the','a','is','can','see','like','go','look','come','play','help','my','me','it','to','and','big','fun','yes','no','here','what','where','said','!','?','.'];
const PLAN4=['Beginning: who is in the story and where are they?','Something happens — a problem or a surprise!','The characters try to fix it.','It gets harder or funnier…','The big moment!','The ending: how is it solved? What did they learn?'];
let ctx,root,C,cur=0,tab='scene',slot=0,focus=null;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const newPanel=()=>({bg:'park',ch:[null,null,null],fl:[false,false,false],sp:['','',''],cap:''});
const newComic=()=>({id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),title:'',panels:[newPanel(),newPanel(),newPanel()],k:ctx.k,created:Date.now(),done:false});
function panelHtml(p,big){const b=BG[p.bg]||BG.park;
 return`<div class="cm-pan ${big?'big':''}" style="background:${b.bg}">${p.cap?`<div class="cm-cap">${esc(p.cap)}</div>`:''}<div class="cm-dec">${b.d}</div>
 ${p.ch.map((c,i)=>c?`<div class="cm-ch s${i}"><span style="${p.fl[i]?'display:inline-block;transform:scaleX(-1)':''}">${c}</span>${p.sp[i]?`<div class="cm-sp">${esc(p.sp[i])}</div>`:''}</div>`:'').join('')}</div>`}
function save(){ctx.save(C)}
/* ---------- home: my comics ---------- */
function home(){const L=ctx.list();
 root.innerHTML=`<div class="top"><button class="btn ghost" id="cx">← Game Zone</button><span class="sp"></span></div>
 <h2>💬 Comic Maker</h2>
 <div class="row"><button class="btn" id="cnew">✨ Make a new comic</button></div>
 ${L.length?`<div class="cm-list">${L.map(c=>`<button class="card cm-item" data-o="${c.id}">${panelHtml(c.panels[0])}<b>${esc(c.title||'Untitled comic')}</b><span class="note">${c.done?'📖 Finished':'✏️ Draft'} · ${c.panels.length} panels</span></button>`).join('')}</div>`:'<p class="note" style="text-align:center">No comics yet. Make your first one!</p>'}`;
 root.querySelector('#cx').onclick=()=>ctx.exit();
 root.querySelector('#cnew').onclick=()=>{C=newComic();cur=0;tab='scene';slot=0;save();edit()};
 root.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{C=JSON.parse(JSON.stringify(L.find(x=>x.id===b.dataset.o)));cur=0;C.done?read():edit()})}
/* ---------- editor ---------- */
function edit(){const p=C.panels[cur],g1=ctx.grade<=1;
 root.innerHTML=`<div class="top"><button class="btn ghost" id="cb">← My comics</button><span class="sp"></span><button class="btn ghost" id="cread">👀 Preview</button></div>
 <label class="field"><span>Comic title</span><input id="ctitle" maxlength="40" value="${esc(C.title)}" placeholder="${g1?'My comic':'The Day the Robot Lost Its Dog'}"></label>
 <div class="cm-strip">${C.panels.map((q,i)=>`<button class="cm-th ${i===cur?'on':''}" data-p="${i}">${panelHtml(q)}<span>${i+1}</span></button>`).join('')}${C.panels.length<6?'<button class="cm-th add" id="cadd">＋<span>Add</span></button>':''}</div>
 ${!g1?`<p class="cm-plan">📝 Panel ${cur+1}: ${esc(PLAN4[cur===C.panels.length-1&&cur>=2?5:Math.min(cur,4)])}</p>`:''}
 ${panelHtml(p,true)}
 <div class="seg cm-tabs">${[['scene','🏞️ Scene'],['chars','🧒 Characters'],['words','💬 Words']].map(([v,l])=>`<button data-tab="${v}" class="${tab===v?'on':''}">${l}</button>`).join('')}</div>
 <div class="card prog">${tab==='scene'?`<div class="cm-pick">${Object.entries(BG).map(([k,b])=>`<button class="cm-bg ${p.bg===k?'on':''}" data-bg="${k}" style="background:${b.bg}"><span>${b.d.split(' ')[0]}</span><small>${b.n}</small></button>`).join('')}</div>`
  :tab==='chars'?`<div class="seg">${['Left','Middle','Right'].map((l,i)=>`<button data-sl="${i}" class="${slot===i?'on':''}">${l} ${p.ch[i]||'—'}</button>`).join('')}</div>
   <div class="cm-chars"><button class="cm-c" data-c="">🚫</button>${CH.map(c=>`<button class="cm-c ${p.ch[slot]===c?'on':''}" data-c="${c}">${c}</button>`).join('')}</div>
   ${p.ch[slot]?`<div class="row"><button class="btn ghost" id="cflip">↔️ Turn around</button></div>`:''}`
  :`${p.ch.map((c,i)=>c?`<label class="field"><span>${c} says…</span><input class="cm-in" data-w="${i}" maxlength="70" value="${esc(p.sp[i])}" placeholder="${g1?'Tap words below or type':'Type what they say'}"></label>`:'').join('')||'<p class="note">Add a character first, then give them words.</p>'}
   <label class="field"><span>📜 Caption box (the narrator)</span><input class="cm-in" data-w="cap" maxlength="80" value="${esc(p.cap)}" placeholder="${g1?'One day…':'Meanwhile, at the castle…'}"></label>
   ${g1?`<p class="note">Word bank — tap a word to add it:</p><div class="cm-bank">${WORDS1.map(w=>`<button class="cm-wd" data-add="${esc(w)}">${esc(w)}</button>`).join('')}</div>`:''}`}
 </div>
 <div class="row"><button class="btn ghost" id="cdel" ${C.panels.length<=1?'disabled':''}>🗑️ Remove panel ${cur+1}</button><button class="btn" id="cfin">✅ Finish my comic</button></div>
 <p class="note" id="cmsg" style="text-align:center"></p>`;
 const $=s=>root.querySelector(s);
 $('#cb').onclick=()=>{save();home()};
 $('#cread').onclick=()=>{save();read(true)};
 $('#ctitle').oninput=e=>{C.title=e.target.value;save()};
 root.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{cur=+b.dataset.p;edit()});
 if($('#cadd'))$('#cadd').onclick=()=>{const n=newPanel();n.bg=p.bg;n.ch=[...p.ch];n.fl=[...p.fl];C.panels.push(n);cur=C.panels.length-1;save();edit()};
 root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;edit()});
 root.querySelectorAll('[data-bg]').forEach(b=>b.onclick=()=>{p.bg=b.dataset.bg;ctx.sfx('ok');save();edit()});
 root.querySelectorAll('[data-sl]').forEach(b=>b.onclick=()=>{slot=+b.dataset.sl;edit()});
 root.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{p.ch[slot]=b.dataset.c||null;if(!p.ch[slot])p.sp[slot]='';ctx.sfx('ok');save();edit()});
 if($('#cflip'))$('#cflip').onclick=()=>{p.fl[slot]=!p.fl[slot];save();edit()};
 root.querySelectorAll('.cm-in').forEach(inp=>{inp.onfocus=()=>focus=inp.dataset.w;inp.oninput=()=>{const w=inp.dataset.w;if(w==='cap')p.cap=inp.value;else p.sp[+w]=inp.value;save();upd()}});
 root.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{let w=focus;if(w==null){const first=p.ch.findIndex(Boolean);w=first>=0?String(first):'cap'}
  const curv=w==='cap'?p.cap:p.sp[+w],add=b.dataset.add,punct=/^[!?.]$/.test(add);let v=(curv+(punct||!curv?'':' ')+add);
  if(v.length===add.length&&!punct)v=v.charAt(0).toUpperCase()+v.slice(1);
  if(w==='cap')p.cap=v.slice(0,80);else p.sp[+w]=v.slice(0,70);save();ctx.say(add);focus=w;edit();const i=root.querySelector(`.cm-in[data-w="${w}"]`);if(i)i.focus()});
 $('#cdel').onclick=()=>{if(C.panels.length<=1)return;C.panels.splice(cur,1);cur=Math.max(0,cur-1);save();edit()};
 $('#cfin').onclick=finish;
 function upd(){const big=root.querySelector('.cm-pan.big');if(big)big.outerHTML=panelHtml(p,true);const th=root.querySelectorAll('.cm-th')[cur];if(th)th.querySelector('.cm-pan').outerHTML=panelHtml(p)}}
function finish(){const g1=ctx.grade<=1,msg=t=>{root.querySelector('#cmsg').textContent=t;ctx.say(t)};
 if(!C.title.trim())return msg('Give your comic a title first!');
 if(C.panels.length<3)return msg('A comic needs at least 3 panels. Tap ＋ to add more.');
 const empty=C.panels.findIndex(p=>!p.cap.trim()&&!p.sp.some(s=>s.trim()));
 if(empty>=0){cur=empty;tab='words';edit();return msg(`Panel ${empty+1} has no words yet. Add a speech bubble or caption.`)}
 const tips=[];const all=C.panels.flatMap(p=>[p.cap,...p.sp]).filter(s=>s.trim());
 if(all.some(s=>/^[a-z]/.test(s.trim())))tips.push('Start sentences with a capital letter.');
 if(all.some(s=>!/[.!?…"]$/.test(s.trim())))tips.push('End sentences with . ! or ?');
 if(!g1&&all.join(' ').split(/\s+/).length<25)tips.push('Try adding more detail — Xavi-level comics have 25+ words.'.replace('Xavi-level',ctx.name+"'s"));
 const ov=document.createElement('div');ov.className='ov gq';
 ov.innerHTML=`<div class="card" role="dialog"><div style="font-size:56px">🎉</div><h3>Ready to publish?</h3>${tips.length?`<p class="gr">✏️ Editor tips:</p>${tips.map(t=>`<p class="gr">• ${esc(t)}</p>`).join('')}<p class="note">You can fix these first, or publish now.</p>`:'<p class="gr">✨ Great writing — capitals and punctuation look good!</p>'}
 <div class="row"><button class="btn ghost" id="cfix">Fix it</button><button class="btn" id="cpub">📖 Publish</button></div></div>`;
 document.body.appendChild(ov);
 ov.querySelector('#cfix').onclick=()=>ov.remove();
 ov.querySelector('#cpub').onclick=()=>{ov.remove();C.done=true;C.finished=Date.now();save();const got=ctx.award(C.id,C.title);ctx.sfx('win');ctx.say(got?'Your comic is published! One star!':'Your comic is published!');read()}}
/* ---------- reader ---------- */
function read(preview){root.innerHTML=`<div class="top"><button class="btn ghost" id="cb">${preview?'← Keep editing':'← My comics'}</button><span class="sp"></span><button class="speak" id="csay">🔊 Read it to me</button></div>
 <h2 style="text-align:center">${esc(C.title||'Untitled comic')}</h2><p class="note" style="text-align:center">by ${esc(ctx.name)}</p>
 <div class="cm-read">${C.panels.map(p=>panelHtml(p,true)).join('')}</div>
 ${!preview&&C.done?`<div class="row"><button class="btn ghost" id="cedit">✏️ Edit</button><button class="btn ghost" id="cdelc">🗑️ Delete</button></div>`:''}`;
 const $=s=>root.querySelector(s);
 $('#cb').onclick=()=>preview?edit():home();
 $('#csay').onclick=()=>ctx.read([C.title,...C.panels.flatMap(p=>[p.cap,...p.sp])].filter(s=>s&&s.trim()).join('. '));
 if($('#cedit'))$('#cedit').onclick=()=>{C.done=false;save();cur=0;edit()};
 if($('#cdelc'))$('#cdelc').onclick=()=>{const ov=document.createElement('div');ov.className='ov gq';ov.innerHTML=`<div class="card" role="dialog"><h3>Delete this comic?</h3><p class="gr">It will be gone for good.</p><div class="row"><button class="btn ghost" id="cno">Keep it</button><button class="btn" id="cyes">Delete</button></div></div>`;document.body.appendChild(ov);ov.querySelector('#cno').onclick=()=>ov.remove();ov.querySelector('#cyes').onclick=()=>{ov.remove();ctx.remove(C.id);home()}}}
window.ComicMaker={start(c){ctx=c;root=document.getElementById('app');ctx.started();home()},stop(){document.querySelectorAll('.ov.gq').forEach(o=>o.remove())}};
})();
