/* Pocket Money — money skills for After-School Quest */
(function(){
let ctx,P,root;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=n=>Math.floor(Math.random()*n),pick=a=>a[rnd(a.length)],shuffle=a=>[...a].sort(()=>Math.random()-.5);
const $$=c=>'$'+(c/100).toFixed(2);           // cents → "$1.25"
const ALLOW=1000;                                 // weekly allowance in cents
const GOALS=[['🚲','Bike',6000],['🎮','Video game',4000],['🧱','Building set',3500],['⚽','Soccer ball',1800],['🎧','Headphones',2500],['🛹','Skateboard',4500],['📚','Book set',2000]];
const SHOP=[['🍫','Chocolate bar',125,'want'],['🧃','Juice box',85,'want'],['📒','Notebook',199,'need'],['✏️','Pencils (pack)',149,'need'],['🃏','Trading cards',350,'want'],['🪀','Yo-yo',275,'want'],['🧢','Cap',650,'want'],['🧦','School socks',399,'need'],['🍦','Ice cream',225,'want'],['🎈','Balloon',99,'want'],['🖍️','Crayons',249,'need'],['🔋','Batteries for your torch',300,'need']];
const LESSONS=[
['💵','What is money?','Money is something everyone agrees to trade for things. Instead of swapping your apple for a toy, you use money.'],
['🫙','Save, Spend, Give','Smart savers split money as soon as they get it: some to save, some to spend, some to give.'],
['🤔','Needs vs. wants','A need is something you must have (food, school things). A want is nice to have (toys, candy). Needs come first!'],
['🏦','Banks and interest','A bank keeps your money safe and pays you a little extra, called interest, for leaving it there.'],
['📈','Investing','Investing means using money to make more money, like buying lemons to sell lemonade. It can earn more, but it can also lose.'],
['🏷️','Compare prices','The same thing can cost different amounts. Checking the price per item helps you get the best deal.'],
['⏳','Patience pays','Waiting and saving for something big usually makes you happier than buying lots of small things right away.'],
['🚨','Too good to be true','If a deal sounds too good to be true ("You won $1,000! Just click here"), it is probably a trick.'],
['🎁','Giving','Giving some money to help others is part of being good with money.'],
['🧮','Budgets','A budget is a plan for your money: how much you will save, spend and give before you spend it.']];
const EVENTS=[
{t:'🛞 Your bike tire is flat! A new tube costs $4.00.',q:'Is this a need or a want?',o:[['Need — I use my bike to get around',1,'Good thinking! Fixing what you use is a need.',-400,'spend']],o2:['Want',0,'Fixing something you really use is a need, not a want.']},
{t:'🧸 A toy you saw on TV costs $8.00. The ad says "Everyone has one!"',q:'What do you do?',o:[['Wait a week and see if I still want it',1,'Great choice! Ads try to make you buy fast. Waiting helps you decide.',0]],o2:['Buy it right now',0,'Ads are made to rush you. Waiting a week usually stops impulse buys.']},
{t:'🌧️ Your neighbour asks you to rake leaves for $3.00.',q:'Do you take the job?',o:[['Yes — earning money takes work',1,'You earned $3.00! Money comes from doing work.',300,'spend']],o2:['No thanks',0,'That is okay — but earning by helping is a great way to get money.']},
{t:'🎂 Grandma gives you $20.00 for your birthday!',q:'What is the smartest plan?',o:[['Split it: save some, spend some, give some',1,'Perfect! $10 saved, $8 to spend, $2 to give.',0,'bday']],o2:['Spend it all today',0,'Splitting gift money helps you reach your big goal faster.']},
{t:'📱 A message says: "You WON $1,000! Send $5 to claim it!"',q:'What should you do?',o:[['Ignore it and tell a grown-up',1,'Yes! That is a scam. Real prizes never ask you to pay first.',0]],o2:['Send the $5',0,'That was a scam — real prizes never ask you to pay. Always tell a grown-up.']},
{t:'🍪 The school bake sale is raising money for the animal shelter.',q:'You have money in your Give jar. Do you donate?',o:[['Yes, give $1.00 from my Give jar',1,'Kind choice! Giving helps your community.',-100,'give']],o2:['Not this time',0,'That is okay. Your Give jar will be ready next time.']},
{t:'🛒 Juice: 1 box for 90¢, or a 4-pack for $3.20.',q:'Which is the better deal per box?',o:[['The 4-pack (80¢ each)',1,'Right! $3.20 ÷ 4 = 80¢ each, cheaper than 90¢.',0]],o2:['1 box for 90¢',0,'The 4-pack is 80¢ a box ($3.20 ÷ 4), so it is cheaper per box.']},
{t:'🎮 Your friend wants to borrow $5.00 and promises to pay you back next week.',q:'What is wise?',o:[['Only lend what I could live without, and ask a grown-up',1,'Smart! Only lend money you would be okay not getting back.',0]],o2:['Lend all my savings',0,'Never lend money you need. Only lend what you could manage without.']}];
function fresh(){return{week:1,save:0,spend:0,give:0,goal:null,bought:[],stand:0,given:0,earned:0,interest:0,lessons:[],log:[]}}
function save(){ctx.save(P)}
/* real-life weeks: allowance once per calendar week (Monday to Sunday) */
const wkKey=d=>{d=new Date(d||Date.now());d.setHours(12,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const paidThisWeek=()=>P.paidWk===wkKey();
/* ===================== Older kids: Pocket Money ===================== */
function home(){if(ctx.grade<=1)return coinHome();const g=P.goal;
 root.innerHTML=`<div class="top"><button class="btn ghost" id="px">← Back</button><span class="sp"></span><span class="pill">Week ${P.week}</span></div>
 <h2>💰 Pocket Money</h2><p class="sub">Every week you get ${$$(ALLOW)}. Split it, spend it wisely, and grow your savings!</p>
 <div class="pm-jars">${jar('🐷','Save',P.save,'#ffd6ec')}${jar('🛍️','Spend',P.spend,'#c9f2dc')}${jar('🎁','Give',P.give,'#d9e6ff')}</div>
 ${g?goalCard():`<div class="card prog"><h3>🎯 Pick something big to save for</h3><div class="pm-goals">${GOALS.map((x,i)=>`<button class="pm-g" data-goal="${i}"><span>${x[0]}</span><b>${x[1]}</b><small>${$$(x[2])}</small></button>`).join('')}</div></div>`}
 <div class="row">${paidThisWeek()?`<button class="btn" disabled>✅ This week's ${$$(ALLOW)} is in your jars</button>`:`<button class="btn" id="pweek">💵 Get this week's ${$$(ALLOW)}</button>`}</div>${paidThisWeek()?'<p class="note" style="text-align:center">Your next pocket money comes on Monday. Spend wisely until then!</p>':''}
 <div class="row"><button class="btn ghost" id="pshop" ${P.spend<85?'disabled':''}>🏪 Go to the shop</button><button class="btn ghost" id="pstand">🍋 Lemonade stand${P.stand?' ✓':''}</button><button class="btn ghost" id="plearn">📘 Money lessons</button></div>
 <div class="card prog"><h3>📒 My money diary</h3>${P.log.length?P.log.slice(-5).reverse().map(l=>`<p class="note" style="margin:4px 0">${esc(l)}</p>`).join(''):'<p class="note">Nothing yet. Get your first allowance!</p>'}
 <p class="note">Total earned from interest: ${$$(P.interest)} · Given to others: ${$$(P.given)}</p></div>`;
 const $=s=>root.querySelector(s);
 $('#px').onclick=()=>ctx.exit();
 root.querySelectorAll('[data-goal]').forEach(b=>b.onclick=()=>{const x=GOALS[+b.dataset.goal];P.goal={e:x[0],n:x[1],p:x[2]};ctx.say(`Great goal! ${x[1]} costs ${(x[2]/100).toFixed(2)} dollars.`);save();home()});
 if($('#pweek'))$('#pweek').onclick=payday;$('#pshop').onclick=shop;$('#pstand').onclick=stand;$('#plearn').onclick=lessons;
 const gb=$('#pbuyg');if(gb)gb.onclick=buyGoal;const gc=$('#pchg');if(gc)gc.onclick=()=>{P.goal=null;save();home()}}
function jar(e,n,c,col){return`<div class="pm-jar" style="background:${col}"><span>${e}</span><b>${$$(c)}</b><small>${n}</small></div>`}
function goalCard(){const g=P.goal,pc=Math.min(100,Math.round(P.save/g.p*100)),left=Math.max(0,g.p-P.save),per=P.lastSave||500,wk=Math.ceil(left/per);
 return`<div class="card prog"><h3>🎯 Saving for: ${g.e} ${esc(g.n)} (${$$(g.p)})</h3><div class="big"><i style="width:${pc}%"></i></div>
 <p class="gr">${left?`${$$(left)} to go. Saving ${$$(per)} a week, that's about <b>${wk} more week${wk>1?'s':''}</b>.`:'🎉 You saved enough!'}</p>
 <div class="row" style="justify-content:flex-start">${left?'':`<button class="btn" id="pbuyg">Buy my ${esc(g.n)}!</button>`}<button class="btn ghost" id="pchg">Change goal</button></div></div>`}
function buyGoal(){const g=P.goal;if(P.save<g.p)return;P.save-=g.p;P.bought.push(g.e+' '+g.n);P.log.push(`Week ${P.week}: bought my ${g.n} with savings! 🎉`);ctx.award('goal-'+g.n,`Saved up and bought: ${g.n}`);ctx.sfx('win');ctx.say(`You did it! You saved up for your ${g.n}!`);P.goal=null;save();home()}
/* ---- payday: split into jars ---- */
function payday(){if(paidThisWeek()){home();return}let s=500,sp=400,gv=100;const bd=P._bday;
 const total=ALLOW+(bd?2000:0);if(bd){s=1000;sp=800;gv=200}
 const draw=()=>{root.innerHTML=`<div class="top"><button class="btn ghost" id="pb">← Back</button></div><h2>💵 Payday! Week ${P.week}</h2>
  <p class="sub">You have <b>${$$(total)}</b>${bd?' (allowance + birthday money)':''}. Split it into your jars. Tap − and +.</p>
  ${[['s','🐷 Save','Grows with interest every 4 weeks',s],['sp','🛍️ Spend','For the shop',sp],['g','🎁 Give','To help others',gv]].map(([id,n,h,v])=>`<div class="pm-split"><div><b>${n}</b><br><small class="note">${h}</small></div><button class="btn ghost" data-m="${id}">−</button><b class="pm-amt">${$$(v)}</b><button class="btn ghost" data-p="${id}">+</button></div>`).join('')}
  <p class="gr" id="pmsg">${s+sp+gv===total?'✅ Every dollar has a job!':`You still have ${$$(total-(s+sp+gv))} to place.`}</p>
  <p class="note">Tip: many people save at least half. Saving ${$$(s)} a week${P.goal?`, your ${esc(P.goal.n)} takes about ${Math.ceil(Math.max(0,P.goal.p-P.save)/Math.max(s,1))} weeks`:''}.</p>
  <div class="row"><button class="btn" id="pok" ${s+sp+gv===total?'':'disabled'}>Put it in my jars</button></div>`;
  const $=q=>root.querySelector(q);$('#pb').onclick=home;
  root.querySelectorAll('[data-m],[data-p]').forEach(b=>b.onclick=()=>{const id=b.dataset.m||b.dataset.p,d=b.dataset.m?-100:100,left=total-(s+sp+gv);if(d>0&&left<=0)return;
   if(id==='s')s=Math.max(0,s+d);if(id==='sp')sp=Math.max(0,sp+d);if(id==='g')gv=Math.max(0,gv+d);draw()});
  $('#pok').onclick=()=>{if(paidThisWeek()){home();return}P.paidWk=wkKey();P.save+=s;P.spend+=sp;P.give+=gv;P.lastSave=s;P.log.push(`Week ${P.week}: got ${$$(total)} → saved ${$$(s)}, spend ${$$(sp)}, give ${$$(gv)}.`);P._bday=false;save();weekEvent()}};
 draw()}
/* ---- a money decision each week ---- */
function weekEvent(){const ev=pick(EVENTS),good=ev.o[0],opts=shuffle([[good[0],1],[ev.o2[0],0]]);
 root.innerHTML=`<div class="top"><button class="btn ghost" id="pb">← Back</button><span class="sp"></span><span class="pill">Week ${P.week}</span></div><h2>🤔 Money moment</h2>
 <div class="card prog"><p class="gr" style="font-size:20px">${esc(ev.t)}</p><p class="gr"><b>${esc(ev.q)}</b></p><div class="tl">${opts.map((o,i)=>`<button class="tog" data-o="${o[1]}">${esc(o[0])}</button>`).join('')}</div><p class="gr" id="pfb"></p></div>
 <div class="row"><button class="btn" id="pn" style="display:none">Next ▶</button></div>`;
 ctx.say(ev.t+' '+ev.q);root.querySelector('#pb').onclick=endWeek;
 root.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{root.querySelectorAll('[data-o]').forEach(x=>x.disabled=true);const ok=b.dataset.o==='1';let msg=ok?good[2]:ev.o2[2];
  if(ok){const amt=good[3]||0,jarK=good[4];if(jarK==='spend'){if(amt<0&&P.spend<-amt){if(P.save>=-amt){P.save+=amt;msg+=' (Your Spend jar was short, so you used savings. That is why saving matters!)'}else msg+=' (You did not have enough money yet. Saving helps for times like this!)'}else P.spend+=amt;if(amt>0)P.earned+=amt}if(jarK==='give'){if(P.give>=-amt){P.give+=amt;P.given+=-amt}else msg+=' (Your Give jar is empty. Put a little in next payday!)'}if(jarK==='bday')P._bday=true;P.log.push(`Week ${P.week}: ${ev.t.replace(/^\S+\s/,'').slice(0,60)} → good choice.`)}
  b.classList.add(ok?'on':'pm-no');root.querySelectorAll('[data-o]').forEach(x=>{if(x.dataset.o==='1')x.classList.add('on')});ctx.sfx(ok?'win':'no');root.querySelector('#pfb').textContent=(ok?'✅ ':'💡 ')+msg;ctx.say(msg);save();const n=root.querySelector('#pn');n.style.display='';n.onclick=endWeek;try{n.scrollIntoView({behavior:'smooth',block:'center'})}catch(e){}})}
function endWeek(){let lines=[];
 if(P.week%4===0&&P.save>0){const i=Math.max(10,Math.round(P.save*0.1));P.save+=i;P.interest+=i;lines.push(`🏦 The bank paid you ${$$(i)} interest (10% of your savings) for keeping it saved for 4 weeks!`)}
 if(P.stand){const w=pick([['☀️ Sunny',800],['☀️ Sunny',800],['⛅ Cloudy',300],['🌧️ Rainy',-100]]);P.save+=w[1];if(w[1]>0)P.earned+=w[1];lines.push(`🍋 Lemonade stand: ${w[0]} week → ${w[1]>=0?'+':'−'}${$$(Math.abs(w[1]))}${w[1]<0?' (you still paid for lemons and cups)':''}.`)}
 const L=LESSONS[(P.week-1)%LESSONS.length];if(!P.lessons.includes(L[1]))P.lessons.push(L[1]);
 P.week++;const got=ctx.award('week'+P.week,`Finished money week ${P.week-1}`);save();
 root.innerHTML=`<div class="top"><span class="sp"></span></div><h2>🌟 Week done!</h2>${lines.map(l=>`<p class="gr">${esc(l)}</p>`).join('')}
 <div class="card prog learn"><div class="le">${L[0]}</div><h2>${esc(L[1])}</h2><p class="factx">${esc(L[2])}</p></div>
 ${got?'<p class="gr" style="text-align:center">+1 ★ for a smart money week!</p>':''}<div class="row"><button class="btn" id="pn">Back to my jars</button></div>`;
 ctx.say(lines.join(' ')+' Money lesson: '+L[1]+'. '+L[2]);root.querySelector('#pn').onclick=home}
/* ---- shop: pay and count change ---- */
function shop(){const items=shuffle(SHOP).slice(0,6);
 root.innerHTML=`<div class="top"><button class="btn ghost" id="pb">← Back</button><span class="sp"></span><span class="pill">🛍️ ${$$(P.spend)}</span></div><h2>🏪 The shop</h2>
 <p class="sub">You can only spend what's in your Spend jar. Needs first, then wants!</p>
 <div class="pm-goals">${items.map((x,i)=>`<button class="pm-g" data-i="${i}" ${P.spend<x[2]?'disabled':''}><span>${x[0]}</span><b>${esc(x[1])}</b><small>${$$(x[2])}</small><small class="note">${x[3]==='need'?'need':'want'}</small></button>`).join('')}</div>`;
 root.querySelector('#pb').onclick=home;
 root.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>pay(items[+b.dataset.i]))}
function pay(it){const price=it[2],bills=[100,500,1000,2000].filter(v=>v>=price);const paid=bills[0]===price?bills[1]||bills[0]:bills[0];const ch=paid-price;
 const wrong=shuffle([ch+10,ch-10,ch+100,ch+25,ch-5].filter(x=>x>=0&&x!==ch)).slice(0,3),opts=shuffle([ch,...wrong]);
 root.innerHTML=`<div class="top"><button class="btn ghost" id="pb">← Back</button></div><h2>${it[0]} ${esc(it[1])}</h2>
 <div class="card prog"><p class="gr" style="font-size:20px">It costs <b>${$$(price)}</b>. You pay with a <b>${$$(paid)}</b> bill.</p><p class="gr"><b>How much change should you get?</b></p>
 <div class="opts">${opts.map(o=>`<button class="opt" data-c="${o}">${$$(o)}</button>`).join('')}</div><p class="gr" id="pfb"></p></div>
 <div class="row"><button class="btn" id="pn" style="display:none">Done</button></div>`;
 ctx.say(`It costs ${(price/100).toFixed(2)} dollars. You pay with ${(paid/100).toFixed(2)} dollars. How much change?`);
 root.querySelector('#pb').onclick=shop;
 root.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const ok=+b.dataset.c===ch;root.querySelectorAll('[data-c]').forEach(x=>{x.disabled=true;if(+x.dataset.c===ch)x.classList.add('right')});if(!ok)b.classList.add('wrong');
  P.spend-=price;P.log.push(`Week ${P.week}: bought ${it[1]} for ${$$(price)} (${it[3]}).`);save();ctx.sfx(ok?'win':'no');
  const m=`${$$(paid)} − ${$$(price)} = ${$$(ch)} change. ${ok?'Great counting!':'Always count your change!'}`;root.querySelector('#pfb').textContent=m;ctx.say(m);if(ok)ctx.right();
  const n=root.querySelector('#pn');n.style.display='';n.onclick=home})}
/* ---- lemonade stand: investing ---- */
function stand(){const cost=1500;
 root.innerHTML=`<div class="top"><button class="btn ghost" id="pb">← Back</button></div><h2>🍋 Lemonade stand</h2>
 <div class="card prog"><p class="gr">Investing means using money to try to <b>make more money</b>.</p>
 <p class="gr">A lemonade stand costs <b>${$$(cost)}</b> from your <b>Save</b> jar. After that, every week:</p>
 <div class="tw-r"><span>☀️ Sunny week (most weeks)</span><b>+$8.00</b></div><div class="tw-r"><span>⛅ Cloudy week</span><b>+$3.00</b></div><div class="tw-r"><span>🌧️ Rainy week</span><b>−$1.00</b></div>
 <p class="note">Most weeks it earns money, but not every week. That's called <b>risk</b>. It pays back the ${$$(cost)} in about 3 weeks.</p>
 ${P.stand?'<p class="gr">✅ You own a lemonade stand! Its earnings go into your Save jar each week.</p>':`<div class="row"><button class="btn" id="pbuy" ${P.save<cost?'disabled':''}>Invest ${$$(cost)}</button></div>${P.save<cost?`<p class="note">You need ${$$(cost-P.save)} more in your Save jar.</p>`:''}`}</div>`;
 root.querySelector('#pb').onclick=home;const b=root.querySelector('#pbuy');if(b)b.onclick=()=>{P.save-=cost;P.stand=1;P.log.push(`Week ${P.week}: invested ${$$(cost)} in a lemonade stand.`);ctx.sfx('win');ctx.award('stand','Invested in a lemonade stand');save();stand()}}
function lessons(){root.innerHTML=`<div class="top"><button class="btn ghost" id="pb">← Back</button></div><h2>📘 Money lessons</h2><p class="sub">A new lesson unlocks every week you finish.</p>
 ${LESSONS.map(L=>{const on=P.lessons.includes(L[1]);return`<div class="card prog" style="${on?'':'opacity:.5'}"><h3>${on?L[0]:'🔒'} ${esc(L[1])}</h3>${on?`<p class="gr">${esc(L[2])}</p>`:''}</div>`}).join('')}`;
 root.querySelector('#pb').onclick=home}
/* ===================== Younger kids: Coin Shop ===================== */
const COINS=[[1,'penny','1¢','#c47a3c',30],[5,'nickel','5¢','#b9bcc2',36],[10,'dime','10¢','#d6d9de',26],[25,'quarter','25¢','#c8ccd2',42]];
const TOYS=[['🍭','lollipop'],['🎈','balloon'],['🍪','cookie'],['🧸','teddy'],['🖍️','crayon'],['🍎','apple'],['⭐','sticker'],['🦆','rubber duck']];
const coinHtml=(c,attr='')=>`<button class="coin" ${attr} style="background:${c[3]};width:${c[4]+30}px;height:${c[4]+30}px"><b>${c[2]}</b></button>`;
function coinHome(){const n=P.coinRight||0;
 root.innerHTML=`<div class="top"><button class="btn ghost" id="px">← Back</button><span class="sp"></span><span class="pill">✅ ${n}</span></div>
 <h2>🪙 Coin Shop</h2><p class="sub">Learn your coins, then pay for toys!</p>
 <div class="card prog"><h3>Meet the coins</h3><div class="coins">${COINS.map(c=>`<div class="cn">${coinHtml(c,`data-say="${c[1]}. ${c[0]} cent${c[0]>1?'s':''}"`)}<small>${c[1]}</small></div>`).join('')}</div><p class="note">Tap a coin to hear its name.</p></div>
 <div class="row"><button class="btn" id="pq">Which coin? 🤔</button><button class="btn" id="pp">Pay for a toy 🧸</button></div>`;
 root.querySelector('#px').onclick=()=>ctx.exit();root.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>ctx.say(b.dataset.say));
 root.querySelector('#pq').onclick=whichCoin;root.querySelector('#pp').onclick=payToy}
function whichCoin(){const r=Math.random(),c=pick(COINS);let prompt,ans,opts;
 if(r<.5){prompt=`Find the ${c[1]}.`;ans=c[1];opts=shuffle(COINS)}else{const [a,b]=shuffle(COINS).slice(0,2);prompt='Which coin is worth MORE?';ans=(a[0]>b[0]?a:b)[1];opts=[a,b]}
 root.innerHTML=`<div class="top"><button class="btn ghost" id="pb">← Back</button></div><h2>${esc(prompt)}</h2><div class="coins">${opts.map(o=>`<div class="cn">${coinHtml(o,`data-a="${o[1]}"`)}</div>`).join('')}</div><p class="gr" id="pfb" style="text-align:center"></p><div class="row"><button class="btn" id="pn" style="display:none">Next ▶</button></div>`;
 ctx.say(prompt);root.querySelector('#pb').onclick=coinHome;
 root.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const ok=b.dataset.a===ans;const C=COINS.find(x=>x[1]===ans);const m=ok?`Yes! That's the ${ans}, worth ${C[0]} cent${C[0]>1?'s':''}.`:`Not quite. The ${ans} is worth ${C[0]} cent${C[0]>1?'s':''}. Try again!`;root.querySelector('#pfb').textContent=m;ctx.say(m);ctx.sfx(ok?'win':'no');
  if(ok){P.coinRight=(P.coinRight||0)+1;save();ctx.right();const n=root.querySelector('#pn');n.style.display='';n.onclick=whichCoin}})}
function payToy(){const t=pick(TOYS),L=(P.coinRight||0)<10?1:2;const price=L===1?pick([2,3,4,5,6,7,10,11,15,20]):pick([16,21,26,30,35,40,45,51]);let paid=[];
 const draw=msg=>{const sum=paid.reduce((a,b)=>a+b,0);
  root.innerHTML=`<div class="top"><button class="btn ghost" id="pb">← Back</button></div><h2>${t[0]} ${esc(t[1])} costs ${price}¢</h2>
  <p class="sub">Tap coins to pay exactly ${price}¢.</p><div class="coins">${COINS.filter(c=>L>1||c[0]<=10).map(c=>`<div class="cn">${coinHtml(c,`data-v="${c[0]}"`)}</div>`).join('')}</div>
  <div class="card prog" style="text-align:center"><p class="gr">You paid: <b style="font-size:26px">${sum}¢</b></p><div class="pm-paid">${paid.map(v=>`<span>${COINS.find(c=>c[0]===v)[2]}</span>`).join(' ')}</div><p class="gr">${msg||''}</p></div>
  <div class="row"><button class="btn ghost" id="pu" ${paid.length?'':'disabled'}>↩️ Take back</button><button class="btn" id="pd" ${sum?'':'disabled'}>Pay!</button></div>`;
  root.querySelector('#pb').onclick=coinHome;
  root.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{paid.push(+b.dataset.v);const s=paid.reduce((a,b)=>a+b,0);ctx.say(s+' cents');draw()});
  root.querySelector('#pu').onclick=()=>{paid.pop();draw()};
  root.querySelector('#pd').onclick=()=>{const s=paid.reduce((a,b)=>a+b,0);if(s===price){P.coinRight=(P.coinRight||0)+1;save();ctx.right();ctx.sfx('win');ctx.say(`Perfect! You paid exactly ${price} cents for the ${t[1]}!`);
    root.innerHTML=`<div class="done card"><div style="font-size:90px">${t[0]}</div><h2>You bought the ${esc(t[1])}!</h2><p class="gr">${paid.length} coins = ${price}¢</p><div class="row"><button class="btn" id="pn">Buy another</button><button class="btn ghost" id="ph">Coin Shop</button></div></div>`;root.querySelector('#pn').onclick=payToy;root.querySelector('#ph').onclick=coinHome}
   else{ctx.sfx('no');const m=s<price?`That's ${s}¢. You need ${price-s}¢ more.`:`That's ${s}¢ — too much! Take some back.`;ctx.say(m);draw(m)}}};
 ctx.say(`The ${t[1]} costs ${price} cents. Tap coins to pay.`);draw()}
window.PocketMoney={start(c){ctx=c;P=ctx.load()||fresh();root=document.getElementById('app');home()},stop(){}};
})();
