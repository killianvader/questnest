/* QuestNest picture engine: draws a picture-book illustration for each story page with code (SVG).
   No image service: the scene, hero, friends and details come from the story choices and the page text. */
(function(){
const EF='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0};
const rng=seed=>()=>{seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
const e=(ch,x,y,sz,cls='',extra='')=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${sz}" text-anchor="middle" class="${cls}" ${extra}>${ch}</text>`;
const COLORS={brown:'#8b5a2b',black:'#2a2a2a',golden:'#f5c242',red:'#e5484d',purple:'#9b5de5',blue:'#3d8bfd',white:'#f4f4f4','rainbow-colored':'url(#rb)'};

/* places: sky (day, night), ground, props drawn on the ground line */
const PLACES={
 forest:{sky:['#bfe6ff','#eaf7ff'],gnd:'#7cc56a',gnd2:'#5fae54',props:[['🌲',.07,1.25,'sway'],['🌳',.93,1.25,'sway'],['🌲',.82,.95,'sway'],['🍄',.3,.45],['🌼',.62,.4]]},
 sea:{sky:['#5fc3e8','#1d5f9e'],gnd:'#f4dc9c',gnd2:'#e8c97f',water:1,props:[['🪸',.1,.9],['🐠',.8,.5,'swim'],['🐟',.25,.45,'swim2'],['🐚',.6,.35],['🫧',.4,.4,'bub'],['🫧',.72,.35,'bub2']]},
 space:{sky:['#1b1f4a','#05061a'],night:1,gnd:'#9aa3b5',gnd2:'#7d8597',crater:1,props:[['🪐',.84,.9,'float',.28],['☄️',.15,.6,'float2',.16],['🚀',.12,.95]]},
 castle:{sky:['#c9e7ff','#f3fbff'],gnd:'#8fd16a',gnd2:'#6fb84f',props:[['🏰',.82,1.7],['🚩',.62,.55,'sway'],['🌳',.08,1.1,'sway']]},
 snow:{sky:['#d6ecff','#f7fbff'],gnd:'#ffffff',gnd2:'#e6f0fa',mount:1,snow:1,props:[['🌲',.08,1.1,'sway'],['⛄',.86,.95]]},
 town:{sky:['#bfe6ff','#eaf7ff'],gnd:'#9bd27b',gnd2:'#7fbf62',road:1,props:[['🏠',.12,1.15],['🏡',.86,1.15],['🌳',.35,.9,'sway'],['🚲',.66,.55]]},
 jungle:{sky:['#c8f0d0','#eafff0'],gnd:'#3f8f46',gnd2:'#2f7a37',props:[['🌴',.07,1.4,'sway'],['🌴',.93,1.3,'sway'],['🌿',.3,.5],['🦜',.78,.55,'float'],['🍌',.55,.35]]},
 candy:{sky:['#ffd1ec','#fff0fa'],gnd:'#ff9ccf',gnd2:'#ff86c3',props:[['🍭',.08,1.1,'sway'],['🍭',.92,1.2,'sway'],['🧁',.3,.5],['🍩',.68,.45],['🍬',.5,.3]]},
 farm:{sky:['#bfe6ff','#eaf7ff'],gnd:'#a6d96a',gnd2:'#8cc653',fence:1,props:[['🏡',.86,1.3],['🌻',.08,.95,'sway'],['🐔',.32,.5],['🌾',.6,.55,'sway']]},
 meadow:{sky:['#bfe6ff','#eaf7ff'],gnd:'#8fd16a',gnd2:'#73be55',props:[['🌳',.08,1.2,'sway'],['🌼',.85,.45],['🌷',.35,.4]]}};
const PLACEWORDS=[['sea',/\b(sea|ocean|underwater|under the sea|coral|reef|mermaid|fish)\b/i],['space',/\b(space|planet|rocket|astronaut|galaxy|moon base|stars? ship)\b/i],['castle',/\b(castle|king|queen|princess|prince|knight|throne)\b/i],['snow',/\b(snow|snowy|mountain|ice|frozen|igloo)\b/i],['jungle',/\b(jungle|rainforest|vine|parrot)\b/i],['candy',/\b(candy|lollipop|sweets|chocolate land|gumdrop)\b/i],['farm',/\b(farm|barn|tractor|cow|hen|chicken|field)\b/i],['forest',/\b(forest|woods|trees|enchanted)\b/i],['town',/\b(town|street|city|school|house|home|park)\b/i]];
const PLACEMAP={'an enchanted forest':'forest','under the sea':'sea','outer space':'space','a castle':'castle','a snowy mountain':'snow','our town':'town','a jungle':'jungle','a candy land':'candy','a farm':'farm'};

const HEROES={'a girl':'👧','a boy':'👦','a puppy':'🐶','a kitten':'🐱','a friendly dragon':'🐉','a unicorn':'🦄','a robot':'🤖','a bunny':'🐰','a dinosaur':'🦖','a fairy':'🧚','a bear cub':'🐻','a fox':'🦊'};
const FRIENDS={'a wise owl':['🦉',/owl/i],'a silly monkey':['🐒',/monkey/i],'Grandma':['👵',/grandma|granny/i],'a best friend':['🧒',/friend/i],'a little brother or sister':['👶',/brother|sister|baby/i],'a talking tree':['🌳',/tree/i],'a slow turtle':['🐢',/turtle/i],'a loyal dog':['🐕',/\bdog\b/i]};
const WEAR={'a sparkly crown':['👑','head'],'round glasses':['👓','face'],'red rain boots':['🥾','feet'],'a big backpack':['🎒','side'],'a bow':['🎀','head'],'a cap':['🧢','head'],'a cozy scarf':['🧣','neck'],'a superhero cape':['cape','cape']};
/* page details: [pattern, emoji, where(sky|ground|near), animation] */
const DETAILS=[[/\b(cake|birthday)\b/i,'🎂','ground'],[/\b(party|surprise|celebrat)/i,'🎉','sky','float'],[/\bballoons?\b/i,'🎈','sky','float'],[/\b(gift|present)s?\b/i,'🎁','ground'],[/\b(treasure|gem|jewel|diamond)s?\b/i,'💎','ground','glow'],[/\bkeys?\b/i,'🗝️','near','glow'],[/\bmaps?\b/i,'🗺️','near'],[/\b(book|story|read)s?\b/i,'📚','ground'],[/\b(puppy|dog)\b/i,'🐶','ground'],[/\b(kitten|cat)\b/i,'🐱','ground'],[/\bhedgehog\b/i,'🦔','ground'],[/\b(bird|birds)\b/i,'🐦','sky','float'],[/\bbutterfl/i,'🦋','sky','float'],[/\b(bee|bees)\b/i,'🐝','sky','float'],[/\bflowers?\b/i,'🌸','ground'],[/\brainbow\b/i,'🌈','sky'],[/\b(race|finish line)\b/i,'🏁','ground'],[/\bmedal|trophy|prize\b/i,'🏆','near','glow'],[/\bboat|ship\b/i,'⛵','ground'],[/\bkite\b/i,'🪁','sky','float'],[/\bball\b/i,'⚽','ground'],[/\b(apple|apples)\b/i,'🍎','ground'],[/\b(cookie|cookies)\b/i,'🍪','near'],[/\bstone|pebble|rock\b/i,'🪨','ground'],[/\bfootprints?\b/i,'🐾','ground'],[/\bmusic|song|sing/i,'🎵','sky','float'],[/\bpaint|drawing|draw\b/i,'🎨','near'],[/\blamp|lantern|light\b/i,'🏮','near','glow'],[/\bhug|love|heart/i,'💗','sky','float'],[/\bcastle\b/i,'🏰','ground'],[/\bteddy\b/i,'🧸','ground'],[/\bbed|blanket|pillow\b/i,'🛏️','ground'],[/\bumbrella\b/i,'☂️','near']];
const MOOD=[[/\b(scared|afraid|frightened|nervous|worried)\b/i,'💦'],[/\b(sad|cried|cry|tears|lonely|upset)\b/i,'💧'],[/\b(surprise|gasp|wow|suddenly)\b/i,'❗'],[/\b(laugh|giggl|funny|silly)\b/i,'😄'],[/\b(happy|smiled|joy|cheered|proud|yay)\b/i,'✨'],[/\b(sleepy|yawn|sleep|asleep|dream)\b/i,'💤'],[/\b(love|hug|kind)\b/i,'💗']];

function infer(b){const all=(b.pages||[]).map(p=>p.text).join(' ');const a=Object.assign({},b.art||{});
 if(!a.place){a.place=(PLACEWORDS.find(([,re])=>re.test(all))||['meadow'])[0]}else a.place=PLACEMAP[a.place]||a.place;
 if(!a.hero){const h=Object.entries(HEROES).find(([,em])=>em===b.cover);a.hero=h?h[0]:''}
 a.heroEmoji=HEROES[a.hero]||(b.cover&&b.cover!=='📖'?b.cover:'🧒');
 if(!a.friends){a.friends=Object.keys(FRIENDS).filter(f=>FRIENDS[f][1].test(all)).slice(0,2)}
 a.wear=a.wear||[];return a}

function sceneSVG(b,pi,opt){opt=opt||{};const A=infer(b),pg=(b.pages||[])[pi]||{text:''},T=pg.text||'';const R=rng(hash(b.id+'|'+pi));
 const P=PLACES[A.place]||PLACES.meadow;const W=400,H=300,G=212;
 const night=!!P.night||/\b(night|moon|midnight|dark|stars|bedtime|asleep|sleep|dream)\b/i.test(T)||(b.mode==='bedtime'&&pi===b.pages.length-1);
 const rain=/\b(rain|storm|thunder|lightning|puddle)\b/i.test(T),snow=P.snow||/\b(snow|snowflake)\b/i.test(T),storm=/\b(storm|thunder|lightning)\b/i.test(T);
 const id='a'+(hash(b.id+pi)%1e6);
 let s=`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" class="bart" role="img" aria-label="Picture for this page"><defs>
 <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night&&P.water?'#1a4f86':night?'#141a44':storm?'#7d8aa3':P.sky[0]}"/><stop offset="1" stop-color="${night&&P.water?'#08203f':night?'#3b3f7a':storm?'#b8c2d3':P.sky[1]}"/></linearGradient>
 <linearGradient id="rb" x1="0" x2="1"><stop offset="0" stop-color="#ff5f6d"/><stop offset=".5" stop-color="#ffd166"/><stop offset="1" stop-color="#3d8bfd"/></linearGradient>
 <radialGradient id="${id}g"><stop offset="0" stop-color="#fff7b0" stop-opacity=".9"/><stop offset="1" stop-color="#fff7b0" stop-opacity="0"/></radialGradient></defs>
 <style>.bart text{font-family:${EF}}</style>
 <rect width="${W}" height="${H}" fill="url(#${id}s)"/>`;
 // sky
 if(night&&!P.water){for(let i=0;i<22;i++)s+=`<circle cx="${(R()*W).toFixed(0)}" cy="${(R()*G*.75).toFixed(0)}" r="${(R()*1.6+.6).toFixed(1)}" fill="#fff" class="tw" style="animation-delay:${(R()*3).toFixed(2)}s"/>`;if(!P.night||A.place==='space')s+=e('🌙',W*(.15+R()*.7),50,34,'float2')}
 else if(!P.water&&!storm){s+=`<circle cx="${W*.86}" cy="46" r="34" fill="url(#${id}g)"/>`+e('☀️',W*.86,58,34,'spin');for(let i=0;i<2;i++)s+=e('☁️',W*(.15+i*.38+R()*.1),40+R()*30,30+R()*12,'drift'+(i?'2':''))}
 if(storm)for(let i=0;i<3;i++)s+=e('☁️',W*(.15+i*.33),40+R()*20,44,'drift');
 if(P.water){for(let i=0;i<5;i++)s+=`<path d="M${(R()*W).toFixed(0)} ${(30+R()*120).toFixed(0)} q8 -6 16 0" stroke="#ffffff55" stroke-width="2" fill="none"/>`}
 // mountains / ground
 if(P.mount)s+=`<polygon points="0,${G} 80,90 160,${G}" fill="#b8c7da"/><polygon points="60,${G} 70,${G} 150,70 250,${G}" fill="#cdd8e6"/><polygon points="130,70 150,70 140,58" fill="#fff"/><polygon points="200,${G} 300,100 400,${G}" fill="#b8c7da"/><polygon points="285,112 315,112 300,100" fill="#fff"/>`;
 const gfill=night?(P.water?'#9c8a5c':'#2c3b33'):P.gnd,g2=night?(P.water?'#87764d':'#24312a'):P.gnd2;
 s+=`<path d="M0 ${G} Q ${W*.25} ${G-14} ${W*.5} ${G} T ${W} ${G} V ${H} H 0 Z" fill="${P.crater&&!night?P.gnd:gfill}"/><path d="M0 ${G+30} Q ${W*.3} ${G+18} ${W*.6} ${G+30} T ${W} ${G+26} V ${H} H 0 Z" fill="${P.crater&&!night?P.gnd2:g2}" opacity=".7"/>`;
 if(P.crater)for(let i=0;i<4;i++)s+=`<ellipse cx="${(R()*W).toFixed(0)}" cy="${(G+16+R()*60).toFixed(0)}" rx="${(10+R()*14).toFixed(0)}" ry="5" fill="#6d7486" opacity=".6"/>`;
 if(P.road)s+=`<path d="M${W*.42} ${H} L${W*.48} ${G} L${W*.52} ${G} L${W*.58} ${H} Z" fill="#8d939c"/><path d="M${W*.5} ${G+8} v8 M${W*.5} ${G+30} v10 M${W*.5} ${G+56} v12" stroke="#fff" stroke-width="2"/>`;
 if(P.fence)for(let i=0;i<9;i++)s+=`<rect x="${10+i*18}" y="${G-20}" width="5" height="24" fill="#c9935a"/>`+(i<8?`<rect x="${10+i*18}" y="${G-14}" width="18" height="4" fill="#c9935a"/>`:'');
 // place props
 for(const [ch,x,sz,an,yy] of P.props){const big=sz>1;s+=e(ch,W*x,yy!=null?H*yy:G+(big?6:18+R()*10),Math.round(40*sz),an||'')}
 // hero position varies page to page
 const layout=[.5,.36,.62,.44,.56][pi%5],hx=W*layout,hy=G+44;const hs=/tiny/.test(A.size||'')?46:/giant/.test(A.size||'')?104:74;
 const col=COLORS[A.color]||'#ffd166';
 // friends
 const fr=(A.friends||[]).filter(f=>FRIENDS[f]&&FRIENDS[f][0]!==A.heroEmoji);const showF=fr.filter((f,i)=>FRIENDS[f][1].test(T)||(pi+i)%2===0).slice(0,2);
 showF.forEach((f,i)=>{const side=layout<.5?1:-1;s+=e(FRIENDS[f][0],hx+side*(hs*.95+i*hs*.75),hy-(i?6:0),Math.round(hs*.7),'bob2')});
 // hero with shadow, colour glow, accessories
 s+=`<ellipse cx="${hx}" cy="${hy+4}" rx="${hs*.38}" ry="${hs*.08}" fill="#000" opacity=".18"/><circle cx="${hx}" cy="${hy-hs*.36}" r="${hs*.55}" fill="${col}" opacity=".22"/>`;
 const wear=(A.wear||[]).map(w=>WEAR[w]).filter(Boolean);
 let hero=``;
 if(wear.some(w=>w[1]==='cape'))hero+=`<path d="M${hx-hs*.3} ${hy-hs*.55} Q ${hx-hs*.62} ${hy-hs*.1} ${hx-hs*.48} ${hy-2} L ${hx+hs*.1} ${hy-hs*.2} Z" fill="#e5484d" opacity=".9"/>`;
 hero+=e(A.heroEmoji,hx,hy,hs);
 for(const [ch,where] of wear){if(where==='head')hero+=e(ch,hx,hy-hs*.78,hs*.38);if(where==='face')hero+=e(ch,hx,hy-hs*.38,hs*.36);if(where==='feet')hero+=e(ch,hx+hs*.18,hy+2,hs*.26);if(where==='side')hero+=e(ch,hx+hs*.45,hy-hs*.18,hs*.34);if(where==='neck')hero+=e(ch,hx,hy-hs*.12,hs*.34)}
 s+=`<g class="bob">${hero}</g>`;
 // mood bubble
 const md=MOOD.find(([re])=>re.test(T));if(md)s+=e(md[1],hx+hs*.48,hy-hs*.9,hs*.34,'pop');
 // page details
 let used=0;const spots={sky:[[.25,70],[.68,80],[.45,60]],ground:[[.2,G+46],[.8,G+52],[.66,G+70]],near:[[layout<.5?.72:.28,G+40]]};const cnt={sky:0,ground:0,near:0};
 for(const [re,ch,where,an] of DETAILS){if(used>=3)break;if(!re.test(T))continue;if(ch===A.heroEmoji)continue;if((ch==='🐶'&&(fr.includes('a loyal dog')||A.heroEmoji==='🐶'))||(ch==='🐱'&&A.heroEmoji==='🐱'))continue;const sp=spots[where][cnt[where]++%spots[where].length];s+=e(ch,W*sp[0]+(R()-.5)*20,sp[1],where==='sky'?30:34,an||'');used++}
 // weather
 if(rain){for(let i=0;i<40;i++){const x=R()*W,y=R()*H;s+=`<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x-4).toFixed(0)}" y2="${(y+12).toFixed(0)}" stroke="#9cc3ff" stroke-width="2" class="rain" style="animation-delay:${(R()).toFixed(2)}s"/>`}}
 if(storm)s+=`<polygon points="${W*.62},20 ${W*.56},80 ${W*.6},80 ${W*.54},130 ${W*.68},64 ${W*.63},64 ${W*.68},20" fill="#ffd84d" class="flash"/>`;
 if(snow)for(let i=0;i<26;i++)s+=`<circle cx="${(R()*W).toFixed(0)}" cy="${(R()*H).toFixed(0)}" r="${(1.5+R()*2.2).toFixed(1)}" fill="#fff" class="snow" style="animation-delay:${(R()*4).toFixed(2)}s"/>`;
 if(night)s+=`<rect width="${W}" height="${H}" fill="#0b1240" opacity=".18"/>`;
 return s+'</svg>'}

window.BookArt={scene:sceneSVG,infer};
})();
