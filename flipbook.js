/* Flip Book — draw a page, copy it, change it a little, then flip! */
(function(){
const W=400,H=300,MAXP=30,MAXB=8;
const COLS=['#2a2340','#ef4444','#f97316','#facc15','#22c55e','#3b82f6','#a855f7','#ec4899','#8b5a2b','#ffffff'];
const SIZES=[[3,'S'],[7,'M'],[14,'L']];
const SPEEDS=[[3,'🐢 Slow'],[6,'🚶 Normal'],[10,'🚀 Fast']];
let ctx,root,B,cur=0,col=COLS[0],size=7,erase=false,onion=true,undo=[],saveT=null,cv,cx,drawing=false,last=null;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const blank=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);return c.toDataURL('image/jpeg',.6)};
const newBook=()=>({id:'f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),k:ctx.k,title:'',pages:[blank()],fps:6,created:Date.now()});
const store=()=>{ctx.save(JSON.parse(JSON.stringify(B)))};
function list(){cv=null;clearTimeout(saveT);const L=ctx.list();
 root.innerHTML=`<div class="top"><button class="btn ghost" id="fx">← Back</button><span class="sp"></span></div>
 <h2>📒 Flip Books</h2><p class="sub">Draw a picture, copy the page, move things a tiny bit, and flip through to make it move!</p>
 <div class="row"><button class="btn" id="fnew" ${L.length>=MAXB?'disabled':''}>＋ New flip book</button></div>
 ${L.length>=MAXB?`<p class="note" style="text-align:center">You have ${MAXB} flip books. Delete one to make a new one.</p>`:''}
 <div class="fb-list">${L.map(b=>`<div class="fb-item"><button class="fb-open" data-o="${b.id}"><img src="${b.pages[0]}" alt=""><b>${esc(b.title||'Untitled')}</b><small>${b.pages.length} page${b.pages.length>1?'s':''}</small></button><div class="row" style="margin:4px 0 0"><button class="btn ghost sm" data-p="${b.id}">▶ Play</button><button class="btn ghost sm" data-d="${b.id}">🗑</button></div></div>`).join('')||'<p class="note" style="text-align:center">No flip books yet. Make your first one!</p>'}</div>
 <div class="card prog"><h3>💡 Ideas</h3><p class="note">A ball bouncing · A flower growing · A stick person waving · The sun rising · A rocket blasting off · A fish swimming across</p></div>`;
 const q=s=>root.querySelector(s);q('#fx').onclick=()=>ctx.exit();q('#fnew').onclick=()=>{B=newBook();cur=0;store();ctx.started&&ctx.started();edit()};
 root.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{B=JSON.parse(JSON.stringify(L.find(x=>x.id===b.dataset.o)));cur=0;ctx.started&&ctx.started();edit()});
 root.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{B=JSON.parse(JSON.stringify(L.find(x=>x.id===b.dataset.p)));play(list)});
 root.querySelectorAll('[data-d]').forEach(b=>{let arm=false;b.onclick=()=>{if(!arm){arm=true;b.textContent='Delete?';setTimeout(()=>{arm=false;b.textContent='🗑'},2500);return}ctx.remove(b.dataset.d);list()}})}
function edit(){undo=[];
 root.innerHTML=`<div class="top"><button class="btn ghost" id="fb">← My books</button><span class="sp"></span><button class="btn" id="fplay">▶ Play</button></div>
 <input id="fbtitle" class="fb-title" maxlength="40" placeholder="Name your flip book" value="${esc(B.title)}">
 <div class="fb-stage"><img id="fon" alt=""><canvas id="fcv" width="${W}" height="${H}"></canvas><span class="fb-num" id="fnum"></span></div>
 <div class="fb-tools"><div class="fb-cols">${COLS.map(c=>`<button class="fb-col" data-c="${c}" style="background:${c}" aria-label="colour"></button>`).join('')}</div>
 <div class="fb-row">${SIZES.map(([s,n])=>`<button class="fb-t" data-s="${s}">${n}</button>`).join('')}<button class="fb-t" id="fer">🧽</button><button class="fb-t" id="fun">↩️</button><button class="fb-t" id="fcl">🗑️ Page</button><button class="fb-t" id="fon2">👻</button></div></div>
 <div class="fb-strip" id="fstrip"></div>
 <div class="row"><button class="btn ghost" id="fprev">◀</button><button class="btn" id="fcopy">⧉ Copy page</button><button class="btn ghost" id="fadd">＋ Blank</button><button class="btn ghost" id="fnext">▶</button></div>
 <p class="note" style="text-align:center">Tip: <b>Copy page</b>, then change one small thing. 👻 shows the last page faintly so you can line things up.</p>`;
 cv=root.querySelector('#fcv');cx=cv.getContext('2d');cx.lineCap='round';cx.lineJoin='round';
 const q=s=>root.querySelector(s);
 q('#fb').onclick=()=>{flush();list()};q('#fplay').onclick=()=>{flush();play(edit)};
 q('#fbtitle').oninput=e=>{B.title=e.target.value.slice(0,40);clearTimeout(saveT);saveT=setTimeout(store,600)};
 root.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{col=b.dataset.c;erase=false;tools()});
 root.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{size=+b.dataset.s;tools()});
 q('#fer').onclick=()=>{erase=!erase;tools()};q('#fon2').onclick=()=>{onion=!onion;tools();showOnion()};
 q('#fun').onclick=()=>{const u=undo.pop();if(u){cx.putImageData(u,0,0);queue()}};
 q('#fcl').onclick=()=>{snap();cx.fillStyle='#fff';cx.fillRect(0,0,W,H);queue()};
 q('#fprev').onclick=()=>go(cur-1);q('#fnext').onclick=()=>go(cur+1);
 q('#fcopy').onclick=()=>addPage(true);q('#fadd').onclick=()=>addPage(false);
 cv.onpointerdown=e=>{e.preventDefault();snap();drawing=true;last=pt(e);dot(last);try{cv.setPointerCapture(e.pointerId)}catch(x){}};
 cv.onpointermove=e=>{if(!drawing)return;e.preventDefault();const p=pt(e);line(last,p);last=p};
 const up=()=>{if(drawing){drawing=false;queue()}};cv.onpointerup=up;cv.onpointercancel=up;cv.onpointerleave=up;
 load();tools()}
function pt(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
function pen(){cx.strokeStyle=cx.fillStyle=erase?'#fff':col;cx.lineWidth=erase?size*2.5:size}
function dot(p){pen();cx.beginPath();cx.arc(p.x,p.y,cx.lineWidth/2,0,Math.PI*2);cx.fill()}
function line(a,b){pen();cx.beginPath();cx.moveTo(a.x,a.y);cx.lineTo(b.x,b.y);cx.stroke()}
function snap(){try{undo.push(cx.getImageData(0,0,W,H));if(undo.length>12)undo.shift()}catch(x){}}
function queue(){clearTimeout(saveT);saveT=setTimeout(flush,700)}
function flush(){clearTimeout(saveT);if(!cv||!B)return;try{B.pages[cur]=cv.toDataURL('image/jpeg',.6)}catch(x){}store();strip()}
function load(){const img=new Image();img.onload=()=>{cx.drawImage(img,0,0,W,H)};img.src=B.pages[cur];showOnion();strip();
 root.querySelector('#fnum').textContent=`Page ${cur+1} of ${B.pages.length}`}
function showOnion(){const o=root.querySelector('#fon');if(!o)return;if(onion&&cur>0){o.src=B.pages[cur-1];o.style.display=''}else o.style.display='none'}
function go(i){if(i<0||i>=B.pages.length||i===cur)return;flush();cur=i;undo=[];cx.fillStyle='#fff';cx.fillRect(0,0,W,H);load()}
function addPage(copy){if(B.pages.length>=MAXP){ctx.say('This flip book is full. Play it, or start a new one!');return}flush();const src=copy?B.pages[cur]:blank();B.pages.splice(cur+1,0,src);cur++;undo=[];store();load();ctx.sfx('ok')}
function strip(){const s=root.querySelector('#fstrip');if(!s)return;s.innerHTML=B.pages.map((p,i)=>`<button class="fb-th ${i===cur?'on':''}" data-g="${i}"><img src="${p}" alt=""><small>${i+1}</small></button>`).join('')+(B.pages.length>1?`<button class="fb-th del" id="fdel" title="Delete this page">✖</button>`:'');
 s.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>go(+b.dataset.g));const on=s.querySelector('.on');if(on)try{on.scrollIntoView({block:'nearest',inline:'center'})}catch(x){}
 const d=s.querySelector('#fdel');if(d){let arm=false;d.onclick=()=>{if(!arm){arm=true;d.textContent='Sure?';return}B.pages.splice(cur,1);cur=Math.max(0,cur-1);store();cx.fillStyle='#fff';cx.fillRect(0,0,W,H);load()}}}
function tools(){root.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',!erase&&b.dataset.c===col));root.querySelectorAll('[data-s]').forEach(b=>b.classList.toggle('on',+b.dataset.s===size));
 root.querySelector('#fer').classList.toggle('on',erase);root.querySelector('#fon2').classList.toggle('on',onion)}
function play(back){cv=null;let i=0,fps=B.fps||6,t=null,loop=true;
 root.innerHTML=`<div class="top"><button class="btn ghost" id="fpb">← Back</button><span class="sp"></span><span class="pill">${B.pages.length} pages</span></div>
 <h2 style="text-align:center">${esc(B.title||'My flip book')}</h2>
 <div class="fb-stage play"><img id="fpi" alt=""></div>
 <div class="row">${SPEEDS.map(([f,n])=>`<button class="btn ghost ${f===fps?'on':''}" data-f="${f}">${n}</button>`).join('')}</div>
 <div class="row"><button class="btn" id="fpp">⏸ Pause</button><button class="btn ghost" id="fpl">🔁 Loop: on</button></div>`;
 const img=root.querySelector('#fpi');const tick=()=>{img.src=B.pages[i];i++;if(i>=B.pages.length){if(loop)i=0;else{stop();root.querySelector('#fpp').textContent='▶ Play';return}}};
 const start=()=>{stop();t=setInterval(tick,1000/fps)},stop=()=>{clearInterval(t);t=null};
 root.querySelector('#fpb').onclick=()=>{stop();back()};
 root.querySelector('#fpp').onclick=e=>{if(t){stop();e.target.textContent='▶ Play'}else{if(i>=B.pages.length)i=0;start();e.target.textContent='⏸ Pause'}};
 root.querySelector('#fpl').onclick=e=>{loop=!loop;e.target.textContent='🔁 Loop: '+(loop?'on':'off')};
 root.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{fps=+b.dataset.f;B.fps=fps;store();root.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('on',x===b));if(t)start()});
 tick();start();
 if(B.pages.length>=6){const got=ctx.award('flip'+B.id,'Made a flip book: '+(B.title||'Untitled'));if(got){ctx.sfx('win');ctx.say('Wow, it moves! You earned a star!')}}}
window.FlipBook={start(c){ctx=c;root=document.getElementById('app');B=null;list()},stop(){clearTimeout(saveT);try{if(B&&cv)flush()}catch(x){}}};
})();
