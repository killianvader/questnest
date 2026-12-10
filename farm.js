/* The Farm — 2D growing & selling game for After-School Quest */
(function(){
const NP=12;
const C={
 carrot:{e:'🥕',n:'Carrot',seed:4,days:2,sell:8},
 strawberry:{e:'🍓',n:'Strawberry',seed:6,days:2,sell:11},
 corn:{e:'🌽',n:'Corn',seed:8,days:3,sell:17,min:2},
 tomato:{e:'🍅',n:'Tomato',seed:10,days:3,sell:21,min:2},
 sunflower:{e:'🌻',n:'Sunflower',seed:12,days:4,sell:28,min:3},
 pumpkin:{e:'🎃',n:'Pumpkin',seed:20,days:5,sell:50,min:4}
};
const A={chicken:{e:'🐔',n:'Chicken',cost:50,feed:1,makes:'egg',pe:'🥚',pn:'egg',price:3,min:2},cow:{e:'🐄',n:'Cow',cost:120,feed:3,makes:'milk',pe:'🥛',pn:'milk',price:9,min:4}};
const TIPS=['Plants make their own food from sunlight, water and air. That is called photosynthesis.','Roots drink water from the soil and hold the plant in place.','Bees carry pollen from flower to flower, which helps plants make fruit and seeds.','A seed has a tiny baby plant and a packed lunch of food inside it.','Pumpkins are really fruits, because they have seeds inside!','Sunflowers turn to face the sun when they are young.','Worms help farms by making tunnels that let air and water into the soil.','Leaves are green because of something called chlorophyll.','Corn is a kind of grass. Each strand of corn silk becomes one kernel.','Chickens lay about one egg a day.','Strawberries wear their seeds on the outside — about 200 of them!','Farmers rotate crops, planting different ones each year, to keep the soil healthy.'];
const GOALS=[
 {id:'plant',t:'Plant your first seed',f:F=>F.planted>=1},
 {id:'h1',t:'Harvest your first crop',f:F=>F.harvested>=1},
 {id:'sell',t:'Sell at the market',f:F=>F.sold>=1},
 {id:'full',t:'Plant all 12 plots at once',f:F=>F.plots.every(p=>p.c)},
 {id:'h10',t:'Harvest 10 crops',f:F=>F.harvested>=10},
 {id:'chick',t:'Buy a chicken',f:F=>F.animals.chicken>=1},
 {id:'kinds',t:'Grow 4 different kinds of crops',f:F=>Object.keys(F.kinds||{}).length>=4},
 {id:'c150',t:'Save 150 coins',f:F=>F.coins>=150},
 {id:'h30',t:'Harvest 30 crops',f:F=>F.harvested>=30},
 {id:'pump',t:'Grow a pumpkin',f:F=>(F.kinds||{}).pumpkin},
 {id:'cow',t:'Buy a cow',f:F=>F.animals.cow>=1},
 {id:'c500',t:'Save 500 coins — a top farmer!',f:F=>F.coins>=500}
];
let ctx,F,tool=null,root;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=n=>Math.floor(Math.random()*n);
function fresh(){return{plots:Array.from({length:NP},()=>({c:null,g:0,w:false})),coins:60,day:1,barn:{},animals:{chicken:0,cow:0},goals:[],log:[],harvested:0,planted:0,sold:0,kinds:{},rain:false}}
function level(){const h=F.harvested;return h>=25?4:h>=10?3:h>=3?2:1}
function save(){ctx.save(F)}
function ready(p){return p.c&&p.g>=C[p.c].days}
function plotHtml(p,i){if(!p.c)return`<button class="fm-p ${tool&&C[tool]?'can':''}" data-i="${i}"><span class="fm-soil"></span></button>`;
 const c=C[p.c],r=ready(p),stage=r?c.e:p.g===0?'🌰':p.g<c.days-1||c.days<=2?'🌱':'🌿';
 return`<button class="fm-p ${r?'rd':''} ${p.w?'wet':''}" data-i="${i}"><span class="fm-e">${stage}</span>${r?'<span class="fm-tag">Ready!</span>':`<span class="fm-tag">${p.w?'💧':'🥵'} ${p.g}/${c.days}</span>`}</button>`}
function barnCount(){return Object.values(F.barn).reduce((a,b)=>a+b,0)}
function barnValue(){return Object.entries(F.barn).reduce((t,[k,n])=>t+n*(C[k]?C[k].sell:A[k==='egg'?'chicken':'cow'].price),0)}
function draw(){const lv=level(),bc=barnCount();
 root.innerHTML=`<div class="top"><button class="btn ghost" id="fx">← Game Zone</button><span class="sp"></span><span class="pill">🪙 ${F.coins}</span></div>
 <div class="tw-head card"><div><b>${esc(ctx.name)}'s Farm</b><span class="note"> · Day ${F.day}${F.rain?' · 🌧️ It rained!':''}</span></div><div class="tw-st"><span>🌾 ${F.harvested} harvested</span><span>🧺 ${bc} in barn</span></div></div>
 <div class="fm-field">${F.plots.map(plotHtml).join('')}</div>
 ${F.animals.chicken||F.animals.cow?`<div class="fm-pen">${'🐔'.repeat(F.animals.chicken)}${'🐄'.repeat(F.animals.cow)}</div>`:''}
 <p class="note tw-tip" id="ftip">${tool==='water'?'Tap a plant to water it. Dry plants 🥵 don\'t grow!':tool==='pick'?'Tap a ready crop to pick it.':tool?`Tap an empty plot to plant ${C[tool].n} (🪙 ${C[tool].seed}).`:'Pick seeds, the watering can or the basket below.'}</p>
 <div class="tw-bar">
  <button class="tw-b ${tool==='water'?'on':''}" data-t="water"><span>💧</span><small>Water</small><small>free</small></button>
  <button class="tw-b ${tool==='pick'?'on':''}" data-t="pick"><span>🧺</span><small>Pick</small><small>ready crops</small></button>
  ${Object.entries(C).map(([k,c])=>{const lk=c.min&&lv<c.min;return`<button class="tw-b ${tool===k?'on':''} ${lk?'lk':''}" data-t="${k}" ${lk?'disabled':''}><span>${lk?'🔒':c.e}</span><small>${lk?'Farm level '+c.min:c.n+' · '+c.days+' days'}</small><small>🪙 ${c.seed} → ${c.sell}</small></button>`}).join('')}
 </div>
 <div class="row"><button class="btn ghost" id="fall">💧 Water all</button><button class="btn" id="fend">🌙 End the day</button></div>
 <div class="card prog"><h3>🏪 Barn & market</h3>${bc?`<p class="gr">${Object.entries(F.barn).filter(([,n])=>n).map(([k,n])=>`${C[k]?C[k].e:A[k==='egg'?'chicken':'cow'].pe} ${n}`).join(' &nbsp; ')}</p><div class="row" style="justify-content:flex-start"><button class="btn" id="fsell">Sell everything</button></div>`:'<p class="note">Your barn is empty. Pick ready crops to fill it!</p>'}
  <p class="note" style="margin-top:10px">Animals (fed automatically each night):</p><div class="row" style="justify-content:flex-start">${Object.entries(A).map(([k,a])=>{const lk=lv<a.min;return`<button class="btn ghost" data-a="${k}" ${lk||F.coins<a.cost?'disabled':''}>${lk?'🔒':a.e} ${a.n} · 🪙 ${a.cost}${lk?' (level '+a.min+')':''}</button>`}).join('')}</div>
  <p class="note">A chicken eats 1 coin of feed a night and lays an egg (🪙 3). A cow eats 3 and gives milk (🪙 9).</p></div>
 <div class="card prog"><h3>🧑‍🌾 Farm goals</h3>${goalHtml()}</div>
 ${F.log.length?`<div class="card prog"><h3>📒 Farm diary</h3>${F.log.slice(-4).reverse().map(l=>`<p class="note" style="margin:4px 0">${esc(l)}</p>`).join('')}</div>`:''}`;
 root.querySelector('#fx').onclick=()=>ctx.exit();
 root.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tool=b.dataset.t;if(C[tool])ctx.say(`${C[tool].n}. Takes ${C[tool].days} days to grow. Seeds cost ${C[tool].seed}, and it sells for ${C[tool].sell}.`);draw()});
 root.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>tap(+b.dataset.i));
 root.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>buyAnimal(b.dataset.a));
 root.querySelector('#fall').onclick=()=>{let n=0;F.plots.forEach(p=>{if(p.c&&!ready(p)&&!p.w){p.w=true;n++}});ctx.sfx(n?'ok':'no');save();draw();tip(n?`Watered ${n} plant${n>1?'s':''}.`:'Nothing needs water right now.')};
 root.querySelector('#fend').onclick=endDay;
 const sb=root.querySelector('#fsell');if(sb)sb.onclick=sell}
function goalHtml(){const open=GOALS.filter(g=>!F.goals.includes(g.id)).slice(0,3);
 return`<p class="note">${F.goals.length} of ${GOALS.length} done · finishing a goal can earn stars (up to 3 a day)</p>${open.map(g=>`<p class="gr" style="margin:6px 0">⬜ ${esc(g.t)}</p>`).join('')}${!open.length?'<p class="gr">🏆 Every goal done — you are a super farmer!</p>':''}`}
function tip(t){const e=root.querySelector('#ftip');if(e)e.textContent=t}
function tap(i){const p=F.plots[i];
 if(p.c&&ready(p)){harvest(i);return}
 if(p.c){if(p.w){tip('This plant already has water today.');return}p.w=true;ctx.sfx('ok');save();draw();return}
 if(!tool||!C[tool]){tip('Pick some seeds first.');return}
 const c=C[tool];if(F.coins<c.seed){ctx.sfx('no');tip(`Not enough coins. You need ${c.seed-F.coins} more.`);return}
 F.coins-=c.seed;F.plots[i]={c:tool,g:0,w:false};F.planted++;ctx.sfx('ok');checkGoals();save();draw()}
function harvest(i){const p=F.plots[i];F.barn[p.c]=(F.barn[p.c]||0)+1;F.harvested++;F.kinds[p.c]=true;F.plots[i]={c:null,g:0,w:false};ctx.sfx('win');checkGoals();save();draw();tip(`Picked a ${C[p.c]?C[p.c].n:'crop'}! It's in the barn.`)}
function sell(){const parts=Object.entries(F.barn).filter(([,n])=>n).map(([k,n])=>{const pr=C[k]?C[k].sell:A[k==='egg'?'chicken':'cow'].price;return{k,n,pr,e:C[k]?C[k].e:A[k==='egg'?'chicken':'cow'].pe,nm:C[k]?C[k].n:k}});
 const total=parts.reduce((t,x)=>t+x.n*x.pr,0);
 const ov=document.createElement('div');ov.className='ov gq';
 ov.innerHTML=`<div class="card" role="dialog"><h3>🏪 Market day</h3>${parts.map(x=>`<div class="tw-r"><span>${x.e} ${x.n} × 🪙 ${x.pr}</span><b>${x.n*x.pr}</b></div>`).join('')}<div class="tw-r tot"><span>Total</span><b>🪙 ${total}</b></div><div class="row"><button class="btn" id="fok">Sell! ▶</button></div></div>`;
 document.body.appendChild(ov);ctx.say(`You get ${total} coins.`);
 ov.querySelector('#fok').onclick=()=>{F.coins+=total;F.barn={};F.sold++;F.log.push(`Day ${F.day}: sold at market for ${total} coins.`);ov.remove();checkGoals();save();draw()}}
function buyAnimal(k){const a=A[k];if(F.coins<a.cost)return;F.coins-=a.cost;F.animals[k]++;F.log.push(`Day ${F.day}: bought a ${a.n} for ${a.cost} coins.`);ctx.sfx('win');ctx.say('You bought a '+a.n+'!');checkGoals();save();draw()}
function question(){const g1=ctx.grade<=1,grow=F.plots.filter(p=>p.c),r=rnd(4);
 if(g1){
  if(r===0){const a=1+rnd(6),b=1+rnd(6);return ctx.mc({prompt:`You picked ${a} carrots 🥕 and ${b} strawberries 🍓. How many in all?`,answer:a+b,wrong:[a+b+1,a+b-1,a+b+2],explain:`${a} + ${b} = ${a+b}.`})}
  if(r===1){const n=grow.length||3,e=Math.max(0,NP-n);return ctx.mc({prompt:`Your field has 12 plots. ${n} have plants. How many plots are empty?`,answer:e,wrong:[e+1,Math.abs(e-1),e+2,n].filter(x=>x!==e),explain:`12 − ${n} = ${e}.`})}
  if(r===2){const q=[['What do plants need to grow?','Water and sun',['Candy','Toys','Shoes']],['Which part of the plant drinks water from the soil?','Roots',['Flowers','Leaves','Seeds']],['What grows from a seed?','A plant',['A rock','A cloud','A fish']],['Which animal lays eggs?','Chicken',['Cow','Dog','Pig']],['What color are most leaves?','Green',['Blue','Purple','Black']]][rnd(5)];return ctx.mc({prompt:q[0],answer:q[1],wrong:q[2],explain:''})}
  const d=C[grow.length?grow[0].c:'carrot'],g=grow.length?grow[0].g:0,left=Math.max(1,d.days-g);return ctx.mc({prompt:`A ${d.n.toLowerCase()} needs ${d.days} days to grow. It has grown for ${d.days-left} day${d.days-left===1?'':'s'}. How many more days?`,answer:left,wrong:[left+1,left+2,Math.max(0,left-1)].filter(x=>x!==left),explain:`${d.days} − ${d.days-left} = ${left}.`})}
 if(r===0){const rows=2+rnd(5),cols=3+rnd(5);return ctx.mc({prompt:`You plant ${rows} rows of corn with ${cols} plants in each row. How many corn plants is that?`,answer:rows*cols,wrong:[rows*cols+rows,rows*cols-cols,rows+cols,rows*cols+1],explain:`${rows} × ${cols} = ${rows*cols}.`})}
 if(r===1){const kinds=Object.keys(C),k=kinds[rnd(kinds.length)],c=C[k],n=2+rnd(8);return ctx.mc({prompt:`You sell ${n} ${c.n.toLowerCase()}${n>1?'s':''} for ${c.sell} coins each. Seeds cost ${c.seed} each. What is your profit?`,answer:n*(c.sell-c.seed),wrong:[n*c.sell,n*(c.sell-c.seed)+c.seed,n*c.seed,n*(c.sell-c.seed)-n],explain:`Each one earns ${c.sell} − ${c.seed} = ${c.sell-c.seed}. ${n} × ${c.sell-c.seed} = ${n*(c.sell-c.seed)}.`})}
 if(r===2){const den=[4,6,8,12][rnd(4)],num=1+rnd(den-1),cs=['corn','tomatoes','carrots'][rnd(3)];
  const g=(a,b)=>b?g(b,a%b):a,gg=g(num,den),simp=`${num/gg}/${den/gg}`;return ctx.mc({prompt:`${num} out of ${den} plots have ${cs}. What fraction of the plots is that?`,answer:simp===`${num}/${den}`?`${num}/${den}`:simp,wrong:[`${den}/${num}`,`${num}/${den+1}`,`${Math.max(1,num-1)}/${den}`,`1/${num+1}`],explain:`${num}/${den}${gg>1?` = ${simp}`:''}.`})}
 const q=[['What do plants make their food from?','Sunlight, water and air',['Soil only','Rain only','Moonlight']],['What is it called when plants make food from sunlight?','Photosynthesis',['Evaporation','Erosion','Hibernation']],['Why do farmers rotate their crops?','To keep the soil healthy',['To confuse birds','To make rain','To grow faster in winter']],['Which insect helps flowers make fruit by carrying pollen?','Bee',['Ant','Beetle','Fly']],['What makes leaves green?','Chlorophyll',['Sugar','Water','Sand']]][rnd(5)];
 return ctx.mc({prompt:q[0],answer:q[1],wrong:q[2],explain:'',long:true})}
function endDay(){if(!F.planted&&!F.animals.chicken){tip('Plant some seeds first!');ctx.say('Plant some seeds first!');return}
 ctx.question(question(),'🧑‍🌾 Farmer quiz',ok=>{
  const dry=F.plots.filter(p=>p.c&&!ready(p)&&!p.w).length;let grew=0;
  F.plots.forEach(p=>{if(p.c&&!ready(p)&&p.w){p.g++;grew++}p.w=false});
  let made=[],feed=0;
  for(const [k,a] of Object.entries(A)){const n=F.animals[k];if(!n)continue;const cost=n*a.feed;if(F.coins>=cost){F.coins-=cost;feed+=cost;F.barn[a.makes]=(F.barn[a.makes]||0)+n;made.push(`${a.pe} ${n}`)}else made.push(`${a.e} hungry (not enough coins for feed)`)}
  const bonus=ok?3+rnd(4):0;F.coins+=bonus;
  F.rain=Math.random()<.2;if(F.rain)F.plots.forEach(p=>{if(p.c)p.w=true});
  F.log.push(`Day ${F.day}: ${grew} plant${grew===1?'':'s'} grew${dry?`, ${dry} dry`:''}${feed?`, feed −${feed}`:''}${bonus?`, quiz bonus +${bonus}`:''}.`);if(F.log.length>30)F.log=F.log.slice(-30);
  F.day++;checkGoals();save();draw();
  const ov=document.createElement('div');ov.className='ov gq';
  ov.innerHTML=`<div class="card" role="dialog"><h3>☀️ Good morning, farmer!</h3>
   <div class="tw-r"><span>🌱 Plants that grew</span><b>${grew}</b></div>${dry?`<div class="tw-r"><span>🥵 Too dry to grow</span><b>${dry}</b></div>`:''}${made.length?`<div class="tw-r"><span>🐾 Animals</span><b>${made.join(' ')}</b></div>`:''}${feed?`<div class="tw-r"><span>🌾 Animal feed</span><b>−${feed}</b></div>`:''}${bonus?`<div class="tw-r"><span>⭐ Quiz bonus</span><b>+${bonus}</b></div>`:''}
   ${F.rain?'<p class="gr">🌧️ It rained last night — every plant is watered today!</p>':''}
   <p class="gr" style="background:#fff7e0;border-radius:12px;padding:10px;color:#2a2340">💡 ${esc(TIPS[(F.day+rnd(3))%TIPS.length])}</p>
   <div class="row"><button class="btn" id="fok">Back to the farm ▶</button></div></div>`;
  document.body.appendChild(ov);ov.querySelector('#fok').onclick=()=>ov.remove()})}
function checkGoals(){for(const g of GOALS){if(F.goals.includes(g.id))continue;if(g.f(F)){F.goals.push(g.id);const got=ctx.award(g.t);
 let box=document.querySelector('.tw-toasts');if(!box){box=document.createElement('div');box.className='tw-toasts';document.body.appendChild(box)}const t=document.createElement('div');t.className='tw-toast';t.textContent=`🏆 Goal done: ${g.t}${got?' · +1 ★':''}`;box.appendChild(t);setTimeout(()=>{t.remove();if(!box.children.length)box.remove()},3500);ctx.say('Goal done! '+g.t)}}}
window.FarmGame={start(c){ctx=c;F=ctx.load()||fresh();tool=null;root=document.getElementById('app');ctx.started();draw();checkGoals();save()},stop(){document.querySelectorAll('.ov.gq,.tw-toasts').forEach(o=>o.remove())},_state:()=>F};
})();
