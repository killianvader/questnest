/* My Little Town — 2D money & planning game for After-School Quest */
(function(){
const N=7;
const B={
 house:{e:'🏠',n:'House',cost:20,up:0,info:'4 people move in. Each person pays 1 coin of tax a day.'},
 shop:{e:'🏪',n:'Shop',cost:40,up:0,info:'Earns 2 coins a day, plus 2 more for every house touching it.'},
 park:{e:'🌳',n:'Park',cost:15,up:1,info:'Makes the town happier. Costs 1 coin a day to look after.'},
 icecream:{e:'🍦',n:'Ice cream stand',cost:30,up:0,info:'Earns 1 coin for every 4 people in town. People love it (+happiness).',min:2},
 school:{e:'🏫',n:'School',cost:60,up:3,info:'Big happiness boost. Teachers cost 3 coins a day.',min:3},
 fire:{e:'🚒',n:'Fire station',cost:50,up:2,info:'Keeps the town safe (+happiness). Costs 2 coins a day.',min:4},
 bank:{e:'🏦',n:'Bank',cost:80,up:0,info:'Pays you 1 coin for every 20 coins you save, each day.',min:5}
};
const GOALS=[
 {id:'h1',t:'Build your first house',f:s=>s.cnt.house>=1},
 {id:'s1',t:'Open a shop',f:s=>s.cnt.shop>=1},
 {id:'p12',t:'Reach 12 people',f:s=>s.people>=12},
 {id:'park',t:'Build a park',f:s=>s.cnt.park>=1},
 {id:'d5',t:'Run your town for 5 days',f:(s,t)=>t.day>=6},
 {id:'p24',t:'Reach 24 people',f:s=>s.people>=24},
 {id:'happy',t:'Get happiness to 80 or more',f:s=>s.happy>=80},
 {id:'save',t:'Save 200 coins',f:(s,t)=>t.coins>=200},
 {id:'school',t:'Build a school',f:s=>s.cnt.school>=1},
 {id:'p40',t:'Reach 40 people',f:s=>s.people>=40},
 {id:'bank',t:'Open a bank',f:s=>s.cnt.bank>=1},
 {id:'p60',t:'Reach 60 people — a real town!',f:s=>s.people>=60}
];
let ctx,T,sel=null,root;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=n=>Math.floor(Math.random()*n);
function fresh(){return{grid:Array(N*N).fill(null),coins:100,day:1,goals:[],log:[],best:0}}
function nb(i){const r=Math.floor(i/N),c=i%N,o=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const R=r+dr,C=c+dc;if(R>=0&&R<N&&C>=0&&C<N)o.push(R*N+C)}return o}
function stats(){const cnt={};Object.keys(B).forEach(k=>cnt[k]=0);T.grid.forEach(b=>{if(b)cnt[b]++});
 const people=cnt.house*4;
 let happy=50+cnt.park*8+cnt.icecream*5+cnt.school*15+cnt.fire*10-Math.floor(people/8)*4;
 if(!cnt.park&&people>8)happy-=10;happy=Math.max(0,Math.min(100,happy));
 const shops=[];T.grid.forEach((b,i)=>{if(b==='shop'){const h=nb(i).filter(j=>T.grid[j]==='house').length;shops.push(2+h*2)}});
 const tax=happy<40?Math.floor(people/2):people;
 const ice=cnt.icecream*Math.floor(people/4);
 const bills=Object.keys(B).reduce((t,k)=>t+cnt[k]*B[k].up,0);
 const bank=cnt.bank?Math.floor(T.coins/20):0;
 return{cnt,people,happy,shops,tax,ice,bills,bank,profit:tax+shops.reduce((a,b)=>a+b,0)+ice+bank-bills}}
function level(){const p=stats().people;return p>=40?5:p>=24?4:p>=12?3:p>=4?2:1}
function save(){ctx.save(T)}
function draw(){const s=stats(),lv=level();
 root.innerHTML=`<div class="top"><button class="btn ghost" id="tx">← Game Zone</button><span class="sp"></span><span class="pill">🪙 ${T.coins}</span></div>
 <div class="tw-head card"><div><b>${esc(ctx.name)}'s Town</b><span class="note"> · Day ${T.day}</span></div>
  <div class="tw-st"><span>👥 ${s.people}</span><span>${s.happy>=70?'😄':s.happy>=40?'🙂':'😟'} ${s.happy}</span><span>📈 ${s.profit>=0?'+':''}${s.profit}/day</span></div></div>
 <div class="tw-grid">${T.grid.map((b,i)=>`<button class="tw-c ${b?'b':''} ${sel&&!b?'can':''}" data-i="${i}">${b?B[b].e:''}</button>`).join('')}</div>
 <p class="note tw-tip" id="ttip">${sel?`Tap an empty square to build a ${B[sel].n} (🪙 ${B[sel].cost}).`:'Pick a building below, then tap empty squares to build. Tap a building to see what it does.'}</p>
 <div class="tw-bar">${Object.entries(B).map(([k,b])=>{const lock=b.min&&lv<b.min;return`<button class="tw-b ${sel===k?'on':''} ${lock?'lk':''}" data-b="${k}" ${lock?'disabled':''}><span>${lock?'🔒':b.e}</span><small>${lock?'Town level '+b.min:b.n}</small><small>🪙 ${b.cost}</small></button>`}).join('')}</div>
 <div class="row"><button class="btn" id="tend">🌙 End the day</button></div>
 <div class="card prog"><h3>🏛️ Mayor's goals</h3>${goalHtml(s)}</div>
 ${T.log.length?`<div class="card prog"><h3>📒 Town diary</h3>${T.log.slice(-4).reverse().map(l=>`<p class="note" style="margin:4px 0">${esc(l)}</p>`).join('')}</div>`:''}`;
 root.querySelector('#tx').onclick=()=>ctx.exit();
 root.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{const k=b.dataset.b;sel=k;ctx.say(B[k].n+'. '+B[k].info);draw()});
 root.querySelectorAll('[data-i]').forEach(c=>c.onclick=()=>tap(+c.dataset.i));
 root.querySelector('#tend').onclick=endDay}
function goalHtml(s){const open=GOALS.filter(g=>!T.goals.includes(g.id)).slice(0,3);const done=T.goals.length;
 return`<p class="note">${done} of ${GOALS.length} done · finishing a goal can earn stars (up to 3 a day)</p>${open.map(g=>`<p class="gr" style="margin:6px 0">⬜ ${esc(g.t)}</p>`).join('')}${!open.length?'<p class="gr">🏆 Every goal done — you are a super mayor!</p>':''}`}
function tap(i){const b=T.grid[i];
 if(b){info(i);return}
 if(!sel){tip('Pick a building first.');return}
 const c=B[sel].cost;if(T.coins<c){ctx.sfx('no');tip(`Not enough coins. You need ${c-T.coins} more. End the day to earn more!`);ctx.say(`You need ${c-T.coins} more coins.`);return}
 T.coins-=c;T.grid[i]=sel;ctx.sfx('ok');T.log.push(`Day ${T.day}: built a ${B[sel].n} for ${c} coins.`);checkGoals();save();draw()}
function info(i){const k=T.grid[i],b=B[k];let extra='';
 if(k==='shop'){const h=nb(i).filter(j=>T.grid[j]==='house').length;extra=`<p class="gr">Houses touching it: <b>${h}</b> → earns <b>${2+h*2}</b> coins a day.</p>`}
 const ov=document.createElement('div');ov.className='ov gq';
 ov.innerHTML=`<div class="card" role="dialog"><div style="font-size:56px">${b.e}</div><h3>${b.n}</h3><p class="gr">${b.info}</p>${extra}<div class="row"><button class="btn ghost" id="tsell">Sell for 🪙 ${Math.floor(b.cost/2)}</button><button class="btn" id="tok">OK</button></div></div>`;
 document.body.appendChild(ov);ctx.say(b.info);
 ov.querySelector('#tok').onclick=()=>ov.remove();
 ov.querySelector('#tsell').onclick=()=>{T.coins+=Math.floor(b.cost/2);T.grid[i]=null;T.log.push(`Day ${T.day}: sold a ${b.n}.`);save();ov.remove();draw()}}
function tip(t){const e=root.querySelector('#ttip');if(e)e.textContent=t}
function question(s){const g1=ctx.grade<=1;const sh=s.shops;
 if(g1){
  if(sh.length>=2&&Math.random()<.6){const a=sh[0],b=sh[1];return ctx.mc({prompt:`Shop 1 made ${a} coins. Shop 2 made ${b} coins. How many coins is that in all?`,answer:a+b,wrong:[a+b+1,a+b-1,a+b+2,Math.abs(a-b)],explain:`${a} + ${b} = ${a+b}.`})}
  if(s.cnt.house>=1&&Math.random()<.5){const h=Math.min(s.cnt.house,5);return ctx.mc({prompt:`You have ${h} house${h>1?'s':''}. Each house has 4 people. Count by 4s! How many people?`,answer:h*4,wrong:[h*4+1,h*4-1,h*4+4,h+4].filter(x=>x>0),explain:`4, 8, 12… ${h} fours make ${h*4}.`})}
  const a=Math.min(T.coins,20)||5,b=1+rnd(9);return ctx.mc({prompt:`You have ${a} coins. You earn ${b} more. How many coins now?`,answer:a+b,wrong:[a+b+1,a+b-1,a+b+10,a],explain:`${a} + ${b} = ${a+b}.`})}
 const r=rnd(4);
 if(r===0&&s.cnt.house>=2){const h=s.cnt.house;return ctx.mc({prompt:`Your town has ${h} houses with 4 people each. Each person pays 1 coin of tax. How much tax do you collect?`,answer:h*4,wrong:[h*4+4,h*4-4,h+4,h*5],explain:`${h} × 4 = ${h*4} people, so ${h*4} coins.`})}
 if(r===1&&sh.length>=2){const tot=sh.reduce((a,b)=>a+b,0);return ctx.mc({prompt:`Your shops earned ${sh.join(', ')} coins today. What is the total?`,answer:tot,wrong:[tot+2,tot-2,tot+10,tot-1],explain:`${sh.join(' + ')} = ${tot}.`})}
 if(r===2){const inc=s.tax+s.shops.reduce((a,b)=>a+b,0)+s.ice,b=s.bills||(3+rnd(5));return ctx.mc({prompt:`Today the town earned ${inc} coins and paid ${b} coins in bills. What is the profit?`,answer:inc-b,wrong:[inc+b,inc-b+1,inc-b-1,inc-b+10],explain:`Profit = money in − money out: ${inc} − ${b} = ${inc-b}.`})}
 const per=10+rnd(4)*10,n=2+rnd(4),have=Math.max(T.coins,per*n+rnd(30));
 return ctx.mc({prompt:`A park costs ${per} coins. You want to build ${n} parks. You have ${have} coins. How many coins will be left?`,answer:have-per*n,wrong:[have-per,have-per*n+per,have+per*n,have-per*n-10].filter(x=>x>=0),explain:`${n} × ${per} = ${per*n}. ${have} − ${per*n} = ${have-per*n}.`})}
function endDay(){const s=stats();
 if(!s.people&&!s.shops.length){tip('Build a house first — people pay taxes!');ctx.say('Build a house first. People pay taxes!');return}
 ctx.question(question(s),'🏛️ Mayor\'s math',ok=>{
  const bonus=ok?Math.max(2,Math.round(Math.max(s.profit,0)*0.2)):0;
  const before=T.coins;T.coins=Math.max(0,T.coins+s.profit+bonus);
  T.log.push(`Day ${T.day}: taxes ${s.tax}, shops ${s.shops.reduce((a,b)=>a+b,0)}${s.ice?', ice cream '+s.ice:''}${s.bank?', bank '+s.bank:''}, bills −${s.bills}${bonus?`, math bonus +${bonus}`:''}. Coins ${before} → ${T.coins}.`);
  if(T.log.length>30)T.log=T.log.slice(-30);
  T.day++;checkGoals();save();draw();
  summary(s,bonus,before)})}
function summary(s,bonus,before){const ov=document.createElement('div');ov.className='ov gq';
 const row=(l,v)=>`<div class="tw-r"><span>${l}</span><b>${v}</b></div>`;
 ov.innerHTML=`<div class="card" role="dialog"><h3>☀️ Good morning, Mayor!</h3><p class="note">Here's how yesterday went:</p>
 ${row('👥 Taxes',`+${s.tax}`)}${s.shops.length?row('🏪 Shops',`+${s.shops.reduce((a,b)=>a+b,0)}`):''}${s.ice?row('🍦 Ice cream',`+${s.ice}`):''}${s.bank?row('🏦 Bank savings',`+${s.bank}`):''}${s.bills?row('🧾 Bills',`−${s.bills}`):''}${bonus?row('⭐ Math bonus',`+${bonus}`):''}
 <div class="tw-r tot">${'<span>🪙 Coins</span>'}<b>${before} → ${T.coins}</b></div>
 ${s.happy<40?'<p class="gr">😟 People are unhappy, so only half paid taxes. Build parks or an ice cream stand!</p>':''}
 <div class="row"><button class="btn" id="tok">Keep building ▶</button></div></div>`;
 document.body.appendChild(ov);ov.querySelector('#tok').onclick=()=>ov.remove()}
function checkGoals(){const s=stats();for(const g of GOALS){if(T.goals.includes(g.id))continue;if(g.f(s,T)){T.goals.push(g.id);const got=ctx.award(g.t);ctx.sfx('win');
 let box=document.querySelector('.tw-toasts');if(!box){box=document.createElement('div');box.className='tw-toasts';document.body.appendChild(box)}const t=document.createElement('div');t.className='tw-toast';t.textContent=`🏆 Goal done: ${g.t}${got?' · +1 ★':''}`;box.appendChild(t);setTimeout(()=>{t.remove();if(!box.children.length)box.remove()},3500);ctx.say('Goal done! '+g.t)}}}
window.LittleTown={start(c){ctx=c;T=ctx.load()||fresh();sel=null;root=document.getElementById('app');ctx.started();draw();checkGoals();save()},stop(){document.querySelectorAll('.ov.gq,.tw-toasts').forEach(o=>o.remove())},_state:()=>T,_stats:()=>stats()};
})();
