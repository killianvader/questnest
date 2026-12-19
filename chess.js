/* QuestNest Chess: family games played turn by turn from any device, practice vs the computer, and piece lessons. */
(function(){
/* ---------------- rules engine ---------------- */
const VAL={p:100,n:320,b:330,r:500,q:900,k:0};
const PST={p:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
 n:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
 b:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
 r:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
 q:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
 k:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]};
const FILES='abcdefgh';
const sqName=i=>FILES[i%8]+(8-(i>>3));const sqIdx=s=>(8-+s[1])*8+FILES.indexOf(s[0]);
const isW=p=>p&&p===p.toUpperCase();const colorOf=p=>p?(isW(p)?'w':'b'):null;
function initial(){const b=Array(64).fill('');const back='rnbqkbnr';for(let f=0;f<8;f++){b[f]=back[f];b[8+f]='p';b[48+f]='P';b[56+f]=back[f].toUpperCase()}return{b,turn:'w',cast:'KQkq',ep:-1,half:0,full:1}}
const ND=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],KD=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]],BD=[[-1,-1],[-1,1],[1,-1],[1,1]],RD=[[-1,0],[1,0],[0,-1],[0,1]];
function attacked(st,sq,by){const b=st.b,r=sq>>3,f=sq&7;
 const pr=by==='w'?r+1:r-1,P=by==='w'?'P':'p';if(pr>=0&&pr<8){if(f>0&&b[pr*8+f-1]===P)return true;if(f<7&&b[pr*8+f+1]===P)return true}
 const N=by==='w'?'N':'n',K=by==='w'?'K':'k';for(const[dr,df]of ND){const rr=r+dr,ff=f+df;if(rr>=0&&rr<8&&ff>=0&&ff<8&&b[rr*8+ff]===N)return true}
 for(const[dr,df]of KD){const rr=r+dr,ff=f+df;if(rr>=0&&rr<8&&ff>=0&&ff<8&&b[rr*8+ff]===K)return true}
 const ray=(dirs,set)=>{for(const[dr,df]of dirs){let rr=r+dr,ff=f+df;while(rr>=0&&rr<8&&ff>=0&&ff<8){const p=b[rr*8+ff];if(p){if(colorOf(p)===by&&set.includes(p.toLowerCase()))return true;break}rr+=dr;ff+=df}}return false};
 return ray(BD,['b','q'])||ray(RD,['r','q'])}
const kingSq=(st,c)=>st.b.indexOf(c==='w'?'K':'k');
const inCheck=(st,c)=>attacked(st,kingSq(st,c),c==='w'?'b':'w');
function pseudo(st){const b=st.b,c=st.turn,out=[];
 for(let i=0;i<64;i++){const p=b[i];if(!p||colorOf(p)!==c)continue;const t=p.toLowerCase(),r=i>>3,f=i&7;
  const add=(to,flag)=>{if(t==='p'&&(to>>3===0||to>>3===7)){for(const pr of'qrbn')out.push({from:i,to,promo:pr,flag})}else out.push({from:i,to,flag})};
  if(t==='p'){const d=c==='w'?-1:1,start=c==='w'?6:1,one=i+d*8;if(one>=0&&one<64&&!b[one]){add(one);if(r===start&&!b[one+d*8])out.push({from:i,to:one+d*8,flag:'dbl'})}
   for(const df of[-1,1]){const ff=f+df;if(ff<0||ff>7)continue;const to=(r+d)*8+ff;if(to<0||to>63)continue;if(b[to]&&colorOf(b[to])!==c)add(to);else if(to===st.ep)out.push({from:i,to,flag:'ep'})}}
  else if(t==='n'||t==='k'){for(const[dr,df]of(t==='n'?ND:KD)){const rr=r+dr,ff=f+df;if(rr<0||rr>7||ff<0||ff>7)continue;const to=rr*8+ff;if(!b[to]||colorOf(b[to])!==c)out.push({from:i,to})}
   if(t==='k'){const opp=c==='w'?'b':'w';if(c==='w'&&i===60){if(st.cast.includes('K')&&!b[61]&&!b[62]&&b[63]==='R'&&!attacked(st,60,opp)&&!attacked(st,61,opp)&&!attacked(st,62,opp))out.push({from:60,to:62,flag:'ck'});if(st.cast.includes('Q')&&!b[59]&&!b[58]&&!b[57]&&b[56]==='R'&&!attacked(st,60,opp)&&!attacked(st,59,opp)&&!attacked(st,58,opp))out.push({from:60,to:58,flag:'cq'})}
    if(c==='b'&&i===4){if(st.cast.includes('k')&&!b[5]&&!b[6]&&b[7]==='r'&&!attacked(st,4,opp)&&!attacked(st,5,opp)&&!attacked(st,6,opp))out.push({from:4,to:6,flag:'ck'});if(st.cast.includes('q')&&!b[3]&&!b[2]&&!b[1]&&b[0]==='r'&&!attacked(st,4,opp)&&!attacked(st,3,opp)&&!attacked(st,2,opp))out.push({from:4,to:2,flag:'cq'})}}}
  else{const dirs=t==='b'?BD:t==='r'?RD:BD.concat(RD);for(const[dr,df]of dirs){let rr=r+dr,ff=f+df;while(rr>=0&&rr<8&&ff>=0&&ff<8){const to=rr*8+ff;if(b[to]){if(colorOf(b[to])!==c)out.push({from:i,to});break}out.push({from:i,to});rr+=dr;ff+=df}}}}
 return out}
function make(st,m){const b=st.b.slice(),p=b[m.from],c=st.turn,t=p.toLowerCase();let cast=st.cast,ep=-1,half=st.half+1;const cap=b[m.to];
 if(t==='p'||cap)half=0;b[m.to]=m.promo?(c==='w'?m.promo.toUpperCase():m.promo):p;b[m.from]='';
 if(m.flag==='ep'){b[m.to+(c==='w'?8:-8)]=''}if(m.flag==='dbl')ep=(m.from+m.to)/2;
 if(m.flag==='ck'){b[m.to-1]=b[m.to+1];b[m.to+1]=''}if(m.flag==='cq'){b[m.to+1]=b[m.to-2];b[m.to-2]=''}
 if(t==='k')cast=cast.replace(c==='w'?/[KQ]/g:/[kq]/g,'');
 const rk={63:'K',56:'Q',7:'k',0:'q'};if(rk[m.from])cast=cast.replace(rk[m.from],'');if(rk[m.to])cast=cast.replace(rk[m.to],'');
 return{b,turn:c==='w'?'b':'w',cast,ep,half,full:st.full+(c==='b'?1:0)}}
function legal(st){return pseudo(st).filter(m=>!inCheck(make(st,m),st.turn))}
function san(st,m){const p=st.b[m.from],t=p.toLowerCase(),cap=st.b[m.to]||m.flag==='ep';let s;
 if(m.flag==='ck')s='O-O';else if(m.flag==='cq')s='O-O-O';
 else if(t==='p')s=(cap?FILES[m.from&7]+'x':'')+sqName(m.to)+(m.promo?'='+m.promo.toUpperCase():'');
 else{const amb=legal(st).filter(x=>x.to===m.to&&x.from!==m.from&&st.b[x.from]===p);let d='';if(amb.length){d=amb.some(x=>(x.from&7)===(m.from&7))?(amb.some(x=>(x.from>>3)===(m.from>>3))?sqName(m.from):sqName(m.from)[1]):FILES[m.from&7]}s=t.toUpperCase()+d+(cap?'x':'')+sqName(m.to)}
 const n=make(st,m),lm=legal(n);if(inCheck(n,n.turn))s+=lm.length?'+':'#';return s}
const uci=m=>sqName(m.from)+sqName(m.to)+(m.promo||'');
function fromUci(st,u){return legal(st).find(m=>uci(m)===u)}
function insufficient(st){const pcs=st.b.filter(Boolean).map(p=>p.toLowerCase()).filter(p=>p!=='k');return pcs.length===0||(pcs.length===1&&(pcs[0]==='b'||pcs[0]==='n'))}
function replay(moves){let st=initial();const hist=[st],sans=[];const keys={};const key=s=>s.b.join(',')+s.turn+s.cast+s.ep;keys[key(st)]=1;let rep=false;
 for(const u of moves||[]){const m=fromUci(st,u);if(!m)break;sans.push(san(st,m));st=make(st,m);hist.push(st);const k=key(st);keys[k]=(keys[k]||0)+1;if(keys[k]>=3)rep=true}
 return{st,hist,sans,rep}}
function outcome(R){const st=R.st,lm=legal(st);if(!lm.length)return inCheck(st,st.turn)?{result:st.turn==='w'?'0-1':'1-0',reason:'checkmate'}:{result:'1/2',reason:'stalemate'};
 if(insufficient(st))return{result:'1/2',reason:'not enough pieces to checkmate'};if(st.half>=100)return{result:'1/2',reason:'50 moves without a capture'};if(R.rep)return{result:'1/2',reason:'the same position three times'};return null}
/* ---------------- computer player ---------------- */
function evalSt(st){let s=0;for(let i=0;i<64;i++){const p=st.b[i];if(!p)continue;const t=p.toLowerCase(),w=isW(p);const v=VAL[t]+PST[t][w?i:(56-(i&56))+(i&7)];s+=w?v:-v}return st.turn==='w'?s:-s}
function order(st,ms){return ms.map(m=>({m,k:(st.b[m.to]?VAL[st.b[m.to].toLowerCase()]*10-VAL[st.b[m.from].toLowerCase()]:0)+(m.promo?800:0)})).sort((a,b)=>b.k-a.k).map(x=>x.m)}
let NODES=0;
function search(st,d,a,bt){NODES++;const ms=legal(st);if(!ms.length)return inCheck(st,st.turn)?-100000-d:0;if(d===0)return quies(st,a,bt,3);
 for(const m of order(st,ms)){const v=-search(make(st,m),d-1,-bt,-a);if(v>=bt)return bt;if(v>a)a=v;if(NODES>140000)break}return a}
function quies(st,a,bt,d){const sp=evalSt(st);if(sp>=bt)return bt;if(sp>a)a=sp;if(d===0)return a;
 for(const m of order(st,pseudo(st).filter(m=>st.b[m.to]))){const n=make(st,m);if(inCheck(n,st.turn))continue;const v=-quies(n,-bt,-a,d-1);if(v>=bt)return bt;if(v>a)a=v}return a}
function bestMove(st,level){const ms=legal(st);if(!ms.length)return null;const depth={easy:1,medium:2,hard:3}[level]||2,noise={easy:220,medium:45,hard:6}[level]||40;NODES=0;
 const scored=order(st,ms).map(m=>({m,v:-search(make(st,m),depth-1,-1e9,1e9)+(Math.random()*2-1)*noise}));scored.sort((a,b)=>b.v-a.v);return scored[0].m}
function hintMove(st){NODES=0;const ms=legal(st);if(!ms.length)return null;return order(st,ms).map(m=>({m,v:-search(make(st,m),1,-1e9,1e9)})).sort((a,b)=>b.v-a.v)[0].m}

/* ---------------- screens ---------------- */
const GLYPH={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const PNAME={k:'King',q:'Queen',r:'Rook',b:'Bishop',n:'Knight',p:'Pawn'};
let C,root,sel=null,flip=false,thinking=false,G=null,LAST=null;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const q=s=>root.querySelector(s);
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
const nameOf=(g,pid)=>pid==='ai'?'Computer ('+g.ai+')':(C.members().find(x=>x.id===pid)||{name:pid}).name;
const myColor=g=>g.white===C.me?'w':g.black===C.me?'b':null;
const toMove=g=>{if(g.result)return null;return(g.moves||[]).length%2===0?g.white:g.black};
function lobby(){C.setView(lobby);G=null;const L=C.list().filter(g=>g.white===C.me||g.black===C.me).sort((a,b)=>(b.updated||0)-(a.updated||0));
 const mine=L.filter(g=>toMove(g)===C.me),wait=L.filter(g=>!g.result&&toMove(g)!==C.me),done=L.filter(g=>g.result).slice(0,6);
 const row=g=>{const opp=g.white===C.me?g.black:g.white;const mc=myColor(g);return`<button class="ch-row" data-g="${g.id}"><span class="ch-av">${mc==='w'?'♔':'♚'}</span><span style="flex:1;min-width:0"><b>vs ${esc(nameOf(g,opp))}${unreadChat(g)?` <span class="ubadge">💬 ${unreadChat(g)}</span>`:''}</b><small>${g.result?resultText(g):toMove(g)===C.me?'♟️ Your move':'Waiting for '+esc(nameOf(g,toMove(g)))} · ${(g.moves||[]).length} moves · ${ago(g.updated||g.created)}</small></span><span>▶</span></button>`};
 root.innerHTML=`${C.root?'':'<div class="top"><button class="btn ghost" id="cx">← Back</button><span class="sp"></span></div>'}<h2>♟️ Chess</h2><p class="sub">Play the family from any device. Make a move whenever you're free; they get a turn alert.</p>
 ${C.recordFor?recordHtml(C.recordFor):''}${C.kid?trophyHtml():''}
 ${C.recordFor?'<h3>♟️ Your own games</h3>':''}<div class="row"><button class="btn" id="cnew">＋ New game</button><button class="btn ghost" id="clearn">📘 Learn the pieces</button></div>
 ${mine.length?`<h3>Your move (${mine.length})</h3>${mine.map(row).join('')}`:''}
 ${wait.length?`<h3>Waiting</h3>${wait.map(row).join('')}`:''}
 ${done.length?`<h3>Finished</h3>${done.map(row).join('')}`:''}
 ${!L.length?'<p class="note" style="text-align:center">No games yet. Start one with someone in your family, or practise against the computer.</p>':''}`;
 if(q('#cx'))q('#cx').onclick=()=>C.exit();q('#cnew').onclick=newGame;q('#clearn').onclick=()=>learn('p');
 root.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>openGame(b.dataset.g));root.querySelectorAll('[data-rp]').forEach(b=>b.onclick=()=>replayView(b.dataset.rp,lobby));const rs=q('#rshow');if(rs)rs.onclick=()=>{SHOWALL=!SHOWALL;lobby()}}
function resultText(g){if(g.result==='1/2')return'🤝 Draw'+(g.reason?' ('+g.reason+')':'');const wonW=g.result==='1-0';const winner=wonW?g.white:g.black;if(winner!==C.me&&C.kid)return'💪 Good game! Play again?';return(winner===C.me?'🏆 You won':'Won by '+nameOf(g,winner))+(g.reason?' ('+g.reason+')':'')}
function newGame(){let opp=null,lvl='easy',col='random';const M=C.members().filter(m=>m.id!==C.me);
 const draw=()=>{root.innerHTML=`<div class="top"><button class="btn ghost" id="cb">← Back</button></div><h2>New game</h2><h3>Play against</h3>
 <div class="ch-pick">${M.map(m=>`<button class="chc ${opp===m.id?'on':''}" data-o="${m.id}"><span>${m.icon}</span>${esc(m.name)}</button>`).join('')}<button class="chc ${opp==='ai'?'on':''}" data-o="ai"><span>🤖</span>Computer</button></div>
 ${opp==='ai'?`<h3>How hard?</h3><div class="seg sm">${[['easy','🐣 Easy'],['medium','🦊 Medium'],['hard','🦁 Hard']].map(([v,n])=>`<button data-l="${v}" class="${lvl===v?'on':''}">${n}</button>`).join('')}</div>`:''}
 <h3>Your pieces</h3><div class="seg sm">${[['white','♔ White (moves first)'],['black','♚ Black'],['random','🎲 Surprise me']].map(([v,n])=>`<button data-c="${v}" class="${col===v?'on':''}">${n}</button>`).join('')}</div>
 <div class="row"><button class="btn" id="cgo" ${opp?'':'disabled'}>Start game ▶</button></div>`;
  q('#cb').onclick=lobby;root.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{opp=b.dataset.o;draw()});root.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{lvl=b.dataset.l;draw()});root.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{col=b.dataset.c;draw()});
  q('#cgo').onclick=()=>{let w=col==='white'||(col==='random'&&Math.random()<.5);const g={id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),white:w?C.me:opp,black:w?opp:C.me,ai:opp==='ai'?lvl:null,moves:[],result:null,created:Date.now(),updated:Date.now(),by:C.me};
   C.save(g);if(opp!=='ai')C.notify(`♟️ ${C.myName} wants to play chess!`,`${C.myName} started a new game with you.`,'chessnew-'+g.id);openGame(g.id)}};draw()}
function openGame(id){sel=null;const g=C.get(id);if(!g){lobby();return}G=g;flip=myColor(g)==='b';C.setView(()=>{const ng=C.get(id);if(!ng){lobby();return}if(thinking)return;G=ng;board()});board();maybeAI()}
function board(msg){const g=G,R=replay(g.moves),st=R.st;const mc=myColor(g),myTurn=!g.result&&toMove(g)===C.me;const lm=myTurn?legal(st):[];
 const lastU=(g.moves||[]).slice(-1)[0];const lf=lastU?sqIdx(lastU.slice(0,2)):-1,lt=lastU?sqIdx(lastU.slice(2,4)):-1;const chk=inCheck(st,st.turn)?kingSq(st,st.turn):-1;
 const targets=sel!=null?lm.filter(m=>m.from===sel).map(m=>m.to):[];
 const caps={w:[],b:[]};const cnt={};for(const p of st.b)if(p)cnt[p]=(cnt[p]||0)+1;const full={p:8,n:2,b:2,r:2,q:1};for(const t in full){for(const c of['w','b']){const P=c==='w'?t.toUpperCase():t;const miss=Math.max(0,full[t]-(cnt[P]||0));for(let i=0;i<miss;i++)caps[c].push(GLYPH[t])}}
 const oppId=g.white===C.me?g.black:g.white,oppC=mc==='w'?'b':'w';
 let cells='';for(let vi=0;vi<64;vi++){const i=flip?63-vi:vi;const r=i>>3,f=i&7,dark=(r+f)%2===1,p=st.b[i];
  cells+=`<button class="ch-sq ${dark?'dk':'lt'} ${i===lf||i===lt?'last':''} ${i===sel?'sel':''} ${i===chk?'chk':''} ${targets.includes(i)?(p?'cap':'tg'):''}" data-s="${i}">${p?`<span class="pc ${isW(p)?'w':'b'}">${GLYPH[p.toLowerCase()]}</span>`:''}${(flip?r===0:r===7)?`<i class="cf">${FILES[f]}</i>`:''}${(flip?f===7:f===0)?`<i class="cr">${8-r}</i>`:''}</button>`}
 const status=g.result?resultText(g):myTurn?(chk>=0?'⚠️ Check! Your move':'♟️ Your move'):thinking?'🤖 Thinking…':'⏳ Waiting for '+esc(nameOf(g,toMove(g)));
 root.innerHTML=`<div class="top"><button class="btn ghost" id="cb">← Games</button><span class="sp"></span><span class="pill">${status}</span></div>
 <div class="ch-pl"><b>${oppC==='w'?'♔':'♚'} ${esc(nameOf(g,oppId))}</b><span class="ch-caps">${caps[mc==='w'?'w':'b'].join('')}</span></div>
 <div class="ch-board">${cells}</div>
 <div class="ch-pl"><b>${mc==='w'?'♔':'♚'} ${esc(C.myName)} (you)</b><span class="ch-caps">${caps[oppC].join('')}</span></div>
 <p class="ch-msg" id="cmsg">${msg?esc(msg):''}</p>
 <div class="row">${myTurn?'<button class="btn ghost" id="chint">💡 Hint</button>':''}${g.ai&&!g.result&&(g.moves||[]).length>=2?'<button class="btn ghost" id="cundo">↶ Undo</button>':''}${!g.result?'<button class="btn ghost" id="cres">🏳️ Resign</button>':`<button class="btn" id="cagain">🔁 Rematch</button><button class="btn ghost" id="crp">🎬 Replay</button>`}<button class="btn ghost" id="cflip">🔄 Flip board</button></div>
 ${chatHtml(g)}
 ${R.sans.length?`<p class="note ch-moves">${R.sans.map((s,i)=>i%2===0?`<b>${i/2+1}.</b> ${s}`:s).join(' ')}</p>`:''}`;
 q('#cb').onclick=lobby;q('#cflip').onclick=()=>{flip=!flip;board()};bindChat(g);
 root.querySelectorAll('.ch-sq').forEach(b=>b.onclick=()=>tap(+b.dataset.s));
 if(q('#chint'))q('#chint').onclick=()=>{const m=hintMove(st);if(!m)return;sel=m.from;board(`💡 Try moving your ${PNAME[st.b[m.from].toLowerCase()]} on ${sqName(m.from)}.`);C.say('Try moving your '+PNAME[st.b[m.from].toLowerCase()])};
 if(q('#cundo'))q('#cundo').onclick=()=>{const n=(g.moves.length%2===0)?2:1;g.moves=g.moves.slice(0,-n);g.updated=Date.now();C.save(g);sel=null;board()};
 if(q('#cres'))q('#cres').onclick=()=>{const b=q('#cres');if(b.dataset.arm){g.result=mc==='w'?'0-1':'1-0';g.reason='resigned';g.by_res=C.me;g.updated=g.ended=Date.now();C.save(g);if(!g.ai)C.notify(`♟️ ${C.myName} resigned`,`You won the chess game!`,'chess-'+g.id);board();return}b.dataset.arm=1;b.textContent='Sure? Tap again'};
 if(q('#crp'))q('#crp').onclick=()=>replayView(g.id,()=>openGame(g.id));
 if(q('#cagain'))q('#cagain').onclick=()=>{const ng={id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),white:g.black,black:g.white,ai:g.ai,moves:[],result:null,created:Date.now(),updated:Date.now(),by:C.me};C.save(ng);if(!g.ai)C.notify(`♟️ ${C.myName} wants a rematch!`,'A new chess game is waiting.','chessnew-'+ng.id);openGame(ng.id)}}
/* in-game chat between the two players */
let DRAFT='',DFOCUS=false;
const QUICK=['Good move! 👍','Your turn! ⏰','Oops! 😅','Hmm, thinking… 🤔','Nice try! 💪','Good game! 🤝'];
function unreadChat(g){const n=(g.chat||[]).length,seen=((g.seen||{})[C.me])||0;return Math.max(0,n-seen)}
function chatHtml(g){if(g.ai)return'';const L=(g.chat||[]).slice(-30);
 return`<div class="card ch-chat"><h3 style="margin:0 0 6px">💬 Game chat</h3><div class="ch-cl" id="ccl">${L.length?L.map(m=>`<div class="ch-cm ${m.from===C.me?'me':''}"><b>${esc(m.name)}</b> ${esc(m.text)}</div>`).join(''):'<p class="note" style="margin:0">Say hi to your opponent!</p>'}</div>
 <div class="ch-qr">${QUICK.map(t=>`<button class="pill" data-qr="${esc(t)}">${esc(t)}</button>`).join('')}</div>
 <form id="ccf" class="ch-cf"><input id="cchat" maxlength="200" placeholder="Message ${esc(nameOf(g,g.white===C.me?g.black:g.white))}…" autocomplete="off"><button class="btn">Send</button></form></div>`}
function bindChat(g){if(g.ai||!q('#ccf'))return;const cl=q('#ccl');cl.scrollTop=cl.scrollHeight;const inp=q('#cchat');inp.value=DRAFT;inp.oninput=()=>{DRAFT=inp.value};inp.onfocus=()=>{DFOCUS=true};inp.onblur=()=>{DFOCUS=false};if(DFOCUS){try{inp.focus({preventScroll:true})}catch(x){}}
 if(unreadChat(g)){g.seen=Object.assign({},g.seen,{[C.me]:(g.chat||[]).length});C.save(g)}
 const send=t=>{t=String(t||'').trim().slice(0,200);if(!t)return;const ng=C.get(g.id)||g;ng.chat=[...(ng.chat||[]),{from:C.me,name:C.myName,text:t,at:Date.now()}].slice(-60);ng.seen=Object.assign({},ng.seen,{[C.me]:ng.chat.length});ng.updated=Date.now();C.save(ng);G=ng;
  DRAFT='';C.notify(`♟️💬 ${C.myName}`,t,'chesschat-'+g.id);board()};
 q('#ccf').onsubmit=e=>{e.preventDefault();send(q('#cchat').value)};root.querySelectorAll('[data-qr]').forEach(b=>b.onclick=()=>send(b.dataset.qr))}
/* ---------- records (Parent corner) and trophies (kids) ---------- */
let SHOWALL=false;
const RANK=g=>g.ai==='hard'?5:g.ai==='medium'?3:g.ai==='easy'?1:4;
function howText(g,pid){const won=(g.result==='1-0'&&g.white===pid)||(g.result==='0-1'&&g.black===pid),opp=g.white===pid?g.black:g.white,on=nameOf(g,opp);
 if(g.result==='1/2')return{icon:'🤝',t:`Draw with ${on}`,how:g.reason==='stalemate'?'stalemate (no legal moves, but not in check)':g.reason};
 if(won)return{icon:'🏆',t:`Beat ${on}`,how:g.reason==='checkmate'?'by checkmate':g.reason==='resigned'?`${on} resigned`:g.reason};
 return{icon:'💪',t:`Lost to ${on}`,how:g.reason==='checkmate'?'checkmated':g.reason==='resigned'?'resigned':g.reason}}
function fmtD(t){return new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric'})}
function statsFor(pid){const L=C.list().filter(g=>(g.white===pid||g.black===pid)&&g.result).sort((a,b)=>(b.ended||b.updated||0)-(a.ended||a.updated||0));
 const won=g=>(g.result==='1-0'&&g.white===pid)||(g.result==='0-1'&&g.black===pid);const rec=list=>({w:list.filter(won).length,d:list.filter(g=>g.result==='1/2').length,l:list.filter(g=>g.result!=='1/2'&&!won(g)).length});
 const fam=L.filter(g=>!g.ai),cpu={easy:L.filter(g=>g.ai==='easy'),medium:L.filter(g=>g.ai==='medium'),hard:L.filter(g=>g.ai==='hard')};
 const wins=L.filter(won);const best=wins.slice().sort((a,b)=>RANK(b)-RANK(a)||(b.ended||0)-(a.ended||0))[0];const longest=L.slice().sort((a,b)=>(b.moves||[]).length-(a.moves||[]).length)[0];
 return{L,fam:rec(fam),cpu:{easy:rec(cpu.easy),medium:rec(cpu.medium),hard:rec(cpu.hard)},wins,best,longest,mates:wins.filter(g=>g.reason==='checkmate').length,last5:L.slice(0,5).map(g=>howText(g,pid).icon),open:C.list().filter(g=>(g.white===pid||g.black===pid)&&!g.result).length,won}}
function recordHtml(pid){const m=C.members().find(x=>x.id===pid);if(!m)return'';const S=statsFor(pid);const n=m.name;
 const r=x=>`<b>${x.w}</b> won · <b>${x.l}</b> lost · <b>${x.d}</b> drawn`;
 const rows=(SHOWALL?S.L:S.L.slice(0,8)).map(g=>{const h=howText(g,pid);return`<button class="ch-row" data-rp="${g.id}"><span class="ch-av">${h.icon}</span><span style="flex:1;min-width:0"><b>${esc(h.t)}</b><small>${fmtD(g.ended||g.updated)} · ${esc(h.how)} · ${(g.moves||[]).length} moves</small></span><span title="Replay">🎬</span></button>`}).join('');
 return`<div class="card prog ch-rec"><h3>📊 ${esc(n)}'s chess</h3>
 ${S.L.length?`<div class="ch-stats"><div><small>Family games</small>${r(S.fam)}</div><div><small>vs Computer</small>${['easy','medium','hard'].filter(l=>S.cpu[l].w+S.cpu[l].l+S.cpu[l].d).map(l=>`${{easy:'🐣',medium:'🦊',hard:'🦁'}[l]} ${r(S.cpu[l])}`).join('<br>')||'none yet'}</div></div>
 <p class="gr" style="margin:10px 0 4px">✅ <b>${S.L.length}</b> game${S.L.length>1?'s':''} finished${S.open?`, ${S.open} in progress`:''} · ♚ <b>${S.mates}</b> checkmate${S.mates===1?'':'s'} delivered</p>
 ${S.best?`<p class="gr" style="margin:4px 0">⭐ Best win: vs ${esc(nameOf(S.best,S.best.white===pid?S.best.black:S.best.white))} on ${fmtD(S.best.ended||S.best.updated)}</p>`:''}
 ${S.longest?`<p class="gr" style="margin:4px 0">⏱️ Longest game: ${(S.longest.moves||[]).length} moves</p>`:''}
 <p class="gr" style="margin:4px 0">Last games: ${S.last5.join(' ')} <small class="note">(newest first)</small></p>
 <h3 style="margin-top:12px">Games</h3>${rows}${S.L.length>8?`<button class="linkb" id="rshow">${SHOWALL?'Show fewer':'Show all '+S.L.length}</button>`:''}<p class="note">Tap a game to replay it move by move.</p>`
 :`<p class="note">${esc(n)} hasn't finished a chess game yet.${S.open?` ${S.open} game${S.open>1?'s are':' is'} in progress.`:''}</p>`}</div>`}
function trophyHtml(){const S=statsFor(C.me);if(!S.wins.length)return'';return`<div class="card prog ch-rec"><h3>🏆 My trophies</h3><p class="gr" style="margin:0 0 6px">You've won <b>${S.wins.length}</b> game${S.wins.length>1?'s':''}!${S.mates?` ${S.mates} by checkmate ♚`:''}</p><div class="ch-trophies">${S.wins.slice(0,12).map(g=>`<button class="ch-tro" data-rp="${g.id}" title="Replay"><span>🏆</span><small>vs ${esc(nameOf(g,g.white===C.me?g.black:g.white))}<br>${fmtD(g.ended||g.updated)}</small></button>`).join('')}</div></div>`}
/* ---------- replay a game move by move ---------- */
function replayView(id,back){const g=C.get(id);if(!g){back();return}const R=replay(g.moves);const N=R.hist.length-1;let i=N,timer=null;const fl=g.black===(C.recordFor||C.me)&&g.white!==(C.recordFor||C.me);C.setView(null);
 const draw=()=>{const st=R.hist[i],u=i?g.moves[i-1]:null;const lf=u?sqIdx(u.slice(0,2)):-1,lt=u?sqIdx(u.slice(2,4)):-1;const chk=inCheck(st,st.turn)?kingSq(st,st.turn):-1;
  let cells='';for(let vi=0;vi<64;vi++){const k=fl?63-vi:vi,r=k>>3,f=k&7,p=st.b[k];cells+=`<div class="ch-sq ${(r+f)%2?'dk':'lt'} ${k===lf||k===lt?'last':''} ${k===chk?'chk':''}">${p?`<span class="pc ${isW(p)?'w':'b'}">${GLYPH[p.toLowerCase()]}</span>`:''}</div>`}
  const top=fl?g.white:g.black,bot=fl?g.black:g.white;
  root.innerHTML=`<div class="top"><button class="btn ghost" id="rb">← Back</button><span class="sp"></span><span class="pill">🎬 Replay</span></div>
  <p class="sub" style="text-align:center;margin:4px 0">${fmtD(g.ended||g.updated||g.created)} · ${esc(nameOf(g,g.white))} (White) vs ${esc(nameOf(g,g.black))} (Black)</p>
  <div class="ch-pl"><b>${top===g.white?'♔':'♚'} ${esc(nameOf(g,top))}</b></div><div class="ch-board ch-demo">${cells}</div><div class="ch-pl"><b>${bot===g.white?'♔':'♚'} ${esc(nameOf(g,bot))}</b></div>
  <p class="ch-msg">${i===0?'Starting position':`Move ${i} of ${N}: ${i%2?'White':'Black'} played <b>${esc(R.sans[i-1])}</b>`}${i===N&&g.result?` · ${esc(g.result==='1/2'?'Draw':nameOf(g,g.result==='1-0'?g.white:g.black)+' won')} (${esc(g.reason||'')})`:''}</p>
  <input type="range" id="rsl" min="0" max="${N}" value="${i}" class="ch-slider" aria-label="Move">
  <div class="row bkc"><button class="btn ghost" id="r0" aria-label="Start">⏮</button><button class="btn ghost" id="rp" aria-label="Back one move">◀</button><button class="btn" id="rplay">${timer?'⏸ Pause':'▶ Play'}</button><button class="btn ghost" id="rn" aria-label="Forward one move">▶</button><button class="btn ghost" id="re" aria-label="End">⏭</button></div>
  <p class="note ch-moves">${R.sans.map((s,j)=>`${j%2===0?`<b>${j/2+1}.</b> `:''}<span class="ch-mv ${j===i-1?'on':''}" data-mv="${j+1}">${esc(s)}</span>`).join(' ')}</p>`;
  const go=n=>{i=Math.max(0,Math.min(N,n));draw()};const stop=()=>{clearInterval(timer);timer=null};
  q('#rb').onclick=()=>{stop();back()};q('#r0').onclick=()=>{stop();go(0)};q('#re').onclick=()=>{stop();go(N)};q('#rp').onclick=()=>{stop();go(i-1)};q('#rn').onclick=()=>{stop();go(i+1)};
  q('#rsl').oninput=e=>{stop();go(+e.target.value)};root.querySelectorAll('[data-mv]').forEach(x=>x.onclick=()=>{stop();go(+x.dataset.mv)});
  q('#rplay').onclick=()=>{if(timer){stop();draw();return}if(i>=N)i=0;timer=setInterval(()=>{if(!document.body.contains(root)||!q('#rplay')){stop();return}if(i>=N){stop();draw();return}i++;draw()},1100);draw()}};
 i=0;draw()}
function tap(i){const g=G;if(g.result||toMove(g)!==C.me||thinking)return;const st=replay(g.moves).st;const lm=legal(st);const p=st.b[i];
 if(sel!=null){const ms=lm.filter(m=>m.from===sel&&m.to===i);if(ms.length){if(ms.length>1)return promo(ms);return play(ms[0])}}
 if(p&&colorOf(p)===st.turn){sel=i;const n=lm.filter(m=>m.from===i).length;board(n?'':`That ${PNAME[p.toLowerCase()]} can't move right now.`)}else{sel=null;board()}}
function promo(ms){const ov=document.createElement('div');ov.className='ov';const c=G.moves.length%2===0?'w':'b';ov.innerHTML=`<div class="card"><h3>Your pawn made it! Pick a new piece:</h3><div class="ch-promo">${['q','r','b','n'].map(t=>`<button data-p="${t}"><span class="pc ${c}">${GLYPH[t]}</span><small>${PNAME[t]}</small></button>`).join('')}</div></div>`;document.body.appendChild(ov);
 ov.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{ov.remove();play(ms.find(m=>m.promo===b.dataset.p))})}
function play(m){const g=C.get(G.id)||G;const R0=replay(g.moves);if(toMove(g)!==C.me){G=g;board('The board changed. Have another look!');return}
 const s=san(R0.st,m);g.moves=[...(g.moves||[]),uci(m)];g.updated=Date.now();g.lastSan=s;sel=null;
 const R=replay(g.moves),o=outcome(R);if(o){g.result=o.result;g.reason=o.reason;g.ended=Date.now()}C.save(g);G=g;C.sfx(o?'win':'move');
 if(o)finish(g);else if(!g.ai){const opp=toMove(g);C.notify(`♟️ Your move, ${nameOf(g,opp)}!`,`${C.myName} played ${s}.`,'chess-'+g.id)}
 board(o?resultText(g):'');maybeAI()}
function finish(g){const iWon=(g.result==='1-0'&&g.white===C.me)||(g.result==='0-1'&&g.black===C.me);
 if(iWon){C.say('Checkmate! You won!');if(!g.ai||g.ai!=='easy')C.award(g.id)}else if(g.result==='1/2')C.say('It is a draw. Good game!');
 if(!g.ai)C.notify(`♟️ Game over`,`${C.myName} vs ${nameOf(g,g.white===C.me?g.black:g.white)}: ${g.result==='1/2'?'draw':(iWon?C.myName+' won':'you won')} (${g.reason}).`,'chess-'+g.id)}
function maybeAI(){const g=G;if(!g||!g.ai||g.result||toMove(g)!=='ai'||thinking)return;thinking=true;board();
 setTimeout(()=>{const R=replay(g.moves);const m=bestMove(R.st,g.ai);thinking=false;if(!m){board();return}const s=san(R.st,m);g.moves=[...g.moves,uci(m)];g.updated=Date.now();g.lastSan=s;const o=outcome(replay(g.moves));if(o){g.result=o.result;g.reason=o.reason;g.ended=Date.now()}C.save(g);C.sfx('move');if(o)finish(g);if(G&&G.id===g.id)board(o?resultText(g):'Computer played '+s+'.')},350)}
/* lessons */
const LESSONS={p:'Pawns move forward one square. On their very first move they can jump two. They capture one square diagonally forward. Reach the other side and it becomes a new piece!',
 n:'Knights jump in an L shape: two squares one way, then one square to the side. They are the only piece that can jump over others.',
 b:'Bishops slide diagonally as far as they like. Each bishop stays on its own colour for the whole game.',
 r:'Rooks slide in straight lines, up, down, left or right, as far as they like.',
 q:'The Queen is the strongest piece. She slides in any straight line or diagonal, as far as she likes.',
 k:'The King moves one square in any direction. Keep him safe! If he is attacked and can\u2019t escape, that\u2019s checkmate and the game is over.'};
function learn(t){C.setView(null);const st={b:Array(64).fill(''),turn:'w',cast:'',ep:-1,half:0,full:1};const at=t==='p'?52:27;st.b[at]=t.toUpperCase();if(t!=='k'){st.b[4]='k';st.b[60]='K';if(at===60)st.b[60]=t.toUpperCase()}
 if(t==='p'){st.b[43]='p'}const ms=pseudo(st).filter(m=>m.from===at).map(m=>m.to);
 let cells='';for(let i=0;i<64;i++){const r=i>>3,f=i&7,p=st.b[i];cells+=`<div class="ch-sq ${(r+f)%2?'dk':'lt'} ${ms.includes(i)?(p?'cap':'tg'):''} ${i===at?'sel':''}">${p?`<span class="pc ${isW(p)?'w':'b'}">${GLYPH[p.toLowerCase()]}</span>`:''}</div>`}
 root.innerHTML=`<div class="top"><button class="btn ghost" id="cb">← Games</button></div><h2>📘 Learn the pieces</h2>
 <div class="seg sm" style="flex-wrap:wrap">${'pnbrqk'.split('').map(x=>`<button data-t="${x}" class="${x===t?'on':''}">${GLYPH[x]} ${PNAME[x]}</button>`).join('')}</div>
 <div class="ch-board ch-demo">${cells}</div><p class="gr" style="margin-top:12px">${LESSONS[t]}</p><p class="note">The dots show every square the ${PNAME[t]} can move to.${t==='p'?' The black pawn can be captured.':''}</p>`;
 q('#cb').onclick=lobby;root.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>learn(b.dataset.t));C.say(PNAME[t]+'. '+LESSONS[t])}
window.QNChess={start(ctx){C=ctx;SHOWALL=false;root=(ctx.root&&document.querySelector(ctx.root))||document.getElementById('app');thinking=false;sel=null;if(ctx.open)openGame(ctx.open);else lobby()},
 _engine:{initial,legal,make,san,uci,replay,outcome,bestMove,inCheck,sqIdx,sqName}};
})();
