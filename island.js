/* Quest Island — a small blocky 3D world for After-School Quest.
   Loaded on demand by index.html; uses three.js r128 (global THREE). */
(function(){
'use strict';
const QI={};window.QuestIsland=QI;
let T,ctx,root,ren,scene,cam,raf=0,last=0,alive=false;
let player,av,pos,vel,onGround=false,safe,yaw=0.6,pitch=0.38,dist=10,keys={},paused=false,walkT=0,held=null;
let terrain=[],platforms=[],stones=[],ports=[],gems=[],chest,captain,arrow,sun,waterMesh,blockers=[],ray;
const G=2,HALF=60,WATER=0.2;

/* ---------- world shape ---------- */
const M={x:26,z:-24};            // Math Mountain centre
const H={x:-30,z:22};            // Harbor
function islandR(a){return 50+6*Math.sin(3*a)+4*Math.cos(5*a+1)}
function colH(cx,cz){ // height of the block column at grid centre (cx,cz); -9 = water
 const d=Math.hypot(cx,cz),a=Math.atan2(cz,cx);if(d>islandR(a))return-9;
 let h=1;const dm=Math.hypot(cx-M.x,cz-M.z);if(dm<22)h=Math.max(h,1+Math.floor((22-dm)/1.6));
 const dh=Math.hypot(cx+12,cz-30);if(dh<9)h=Math.max(h,1+Math.floor((9-dh)/3)); // a little hill
 return h}
const gi=v=>Math.round((v+HALF)/G);
function terrainTop(x,z){const i=gi(x),j=gi(z);if(i<0||j<0||i>2*HALF/G||j>2*HALF/G)return-9;return terrain[i*(2*HALF/G+1)+j]}
function groundAt(x,z,py){let g=terrainTop(x,z);for(const p of platforms){if(Math.abs(x-p.x)<=p.w/2+.15&&Math.abs(z-p.z)<=p.d/2+.15&&py>=p.top-1.05)g=Math.max(g,p.top)}return g}

/* ---------- helpers ---------- */
const mat=c=>new T.MeshLambertMaterial({color:c});
function box(w,h,d,c,x,y,z,parent){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);(parent||scene).add(m);return m}
function label(text,{size=64,w=512,h=128,bg='rgba(255,255,255,.92)',fg='#2a2340',scale=6}={}){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 g.fillStyle=bg;const r=36;g.beginPath();g.moveTo(r,0);g.arcTo(w,0,w,h,r);g.arcTo(w,h,0,h,r);g.arcTo(0,h,0,0,r);g.arcTo(0,0,w,0,r);g.fill();
 g.fillStyle=fg;g.font=`bold ${size}px Fredoka, Nunito, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2+4);
 const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:true}));s.scale.set(scale,scale*h/w,1);return s}
function emojiSprite(e,scale=2.4){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.font='96px serif';g.textAlign='center';g.textBaseline='middle';g.fillText(e,64,70);
 const s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c)}));s.scale.set(scale,scale,1);return s}

/* ---------- avatar ---------- */
function buildAvatar(a){const g=new T.Group();const P={};
 const legM=mat(a.pants),shirt=mat(a.shirt),skin=mat(a.skin);
 const leg=(x)=>{const p=new T.Group();p.position.set(x,1.0,0);const m=new T.Mesh(new T.BoxGeometry(.42,1,.45),legM);m.position.y=-.5;p.add(m);g.add(p);return p};
 P.lL=leg(-.23);P.lR=leg(.23);
 const body=new T.Mesh(new T.BoxGeometry(1,1.1,.55),shirt);body.position.y=1.55;g.add(body);
 const arm=(x)=>{const p=new T.Group();p.position.set(x,2.05,0);const m=new T.Mesh(new T.BoxGeometry(.32,1,.38),shirt);m.position.y=-.45;p.add(m);const h=new T.Mesh(new T.BoxGeometry(.3,.25,.36),skin);h.position.y=-1.05;p.add(h);g.add(p);return p};
 P.aL=arm(-.67);P.aR=arm(.67);
 const head=new T.Mesh(new T.BoxGeometry(.8,.8,.8),skin);head.position.y=2.5;g.add(head);
 const eye=mat(0x1b1733);[-.18,.18].forEach(x=>{const e=new T.Mesh(new T.BoxGeometry(.12,.16,.04),eye);e.position.set(x,2.56,.41);g.add(e)});
 const sm=new T.Mesh(new T.BoxGeometry(.3,.06,.04),mat(0x8a3b3b));sm.position.set(0,2.32,.41);g.add(sm);
 const hair=new T.Mesh(new T.BoxGeometry(.84,.2,.84),mat(a.hair));hair.position.y=2.92;g.add(hair);
 if(a.hat==='cap'){box(.86,.22,.86,a.hatColor,0,3.02,0,g);box(.86,.08,.4,a.hatColor,0,2.94,.55,g)}
 if(a.hat==='crown'){box(.84,.25,.84,0xffc83d,0,3.12,0,g);[-.3,0,.3].forEach(x=>box(.14,.22,.14,0xffc83d,x,3.33,.35,g))}
 if(a.hat==='top'){box(.9,.08,.9,0x222222,0,3.02,0,g);box(.6,.6,.6,0x222222,0,3.36,0,g)}
 if(a.hat==='bow'){box(.5,.25,.12,0xff5f9e,.25,3.0,.3,g)}
 if(a.cape){const c=new T.Mesh(new T.BoxGeometry(.95,1.3,.06),mat(a.cape));c.position.set(0,1.45,-.32);g.add(c)}
 g.userData=P;return g}

/* ---------- world build ---------- */
function build(){scene=new T.Scene();scene.background=new T.Color(0xaee3ff);scene.fog=new T.Fog(0xaee3ff,70,170);
 scene.add(new T.HemisphereLight(0xffffff,0x88aa77,.75));sun=new T.DirectionalLight(0xffffff,.75);sun.position.set(30,60,20);scene.add(sun);
 // water
 waterMesh=new T.Mesh(new T.PlaneGeometry(600,600),new T.MeshLambertMaterial({color:0x3fa9f5,transparent:true,opacity:.92}));waterMesh.rotation.x=-Math.PI/2;waterMesh.position.y=WATER;scene.add(waterMesh);
 // terrain (instanced columns)
 const n=2*HALF/G+1;terrain=new Array(n*n);let count=0;
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const h=colH(-HALF+i*G,-HALF+j*G);terrain[i*n+j]=h;if(h>-9)count++}
 const im=new T.InstancedMesh(new T.BoxGeometry(G,1,G),new T.MeshLambertMaterial({color:0xffffff}),count);const m4=new T.Matrix4(),col=new T.Color();let k=0;
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const h=terrain[i*n+j];if(h<=-9)continue;const x=-HALF+i*G,z=-HALF+j*G,d=Math.hypot(x,z),a=Math.atan2(z,x);
  const hgt=h+3;m4.makeScale(1,hgt,1);m4.setPosition(x,h-hgt/2,z);im.setMatrixAt(k,m4);
  const edge=d>islandR(a)-5;col.set(h>=12?0xf4f7fb:h>=8?0x9aa3ad:edge&&h<=1?0xf1d99a:((i+j)%2?0x6fcf5a:0x66c452));im.setColorAt(k,col);k++}
 im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;scene.add(im);
 // trees
 const rng=mulberry(7);for(let t=0;t<70;t++){const a=rng()*Math.PI*2,r=8+rng()*38,x=Math.cos(a)*r,z=Math.sin(a)*r;const h=terrainTop(x,z);
  if(h<1||h>6||Math.hypot(x-H.x,z-H.z)<14||Math.hypot(x,z)<14)continue;const tr=new T.Group();box(.7,2.2,.7,0x8b5a2b,0,1.1,0,tr);blockers.push(box(2.6,2,2.6,rng()<.5?0x3fa34d:0x58b947,0,2.9,0,tr));box(1.6,1,1.6,0x6cc25b,0,4.3,0,tr);tr.position.set(x,h,z);scene.add(tr)}
 // hub: spawn pad + signs
 box(6,.3,6,0xffd166,0,1.15,0);const s1=label('🏝️ Quest Island',{scale:5});s1.position.set(0,6,-5);scene.add(s1);
 const toM=label('⛰️ Math Mountain →',{scale:4.5,bg:'rgba(255,214,102,.95)'});toM.position.set(7,3.6,-6);scene.add(toM);
 const toH=label('← ⚓ Harbor',{scale:4,bg:'rgba(155,208,255,.95)'});toH.position.set(-7,3.6,4);scene.add(toH);
 // Math Mountain: 3 stones on the slopes + chest on the summit
 stones=[];[[0,7],[2.2,10],[4.2,13]].forEach(([ang,r],i)=>{const x=M.x+Math.cos(ang)*r,z=M.z+Math.sin(ang)*r,h=terrainTop(x,z);const g=new T.Group();
  const st=box(1.3,2.4,1.3,0x8e7dff,0,1.2,0,g);const glow=emojiSprite('✨',1.6);glow.position.y=3.2;g.add(glow);g.position.set(x,h,z);scene.add(g);stones.push({g,st,id:'s'+i,x,z,y:h})});
 const top=terrainTop(M.x,M.z);chest=new T.Group();box(2,1.2,1.4,0xa0612b,0,.6,0,chest);box(2.1,.5,1.5,0xc27a3a,0,1.4,0,chest);box(.4,.5,.1,0xffd34d,0,1,.75,chest);chest.position.set(M.x,top,M.z);scene.add(chest);
 const cl=label('🗝️ Treasure',{scale:4});cl.position.set(M.x,top+3.2,M.z);scene.add(cl);
 // sky obby: floating platforms from the mountain to a sky island
 platforms=[];const sx=M.x-16,sz=M.z+2;let px=M.x-6,pz=M.z+4,py=top-3;
 [[-3,0,0],[-3,1,1.2],[-2.5,0,1.2],[-3,1.2,1],[-2.8,-.5,1.2],[-3,0,1.3]].forEach(([dx,dz,dy],i)=>{px+=dx;pz+=dz;py+=dy;const w=i===5?7:2.6;const c=[0xff8a7a,0xffd166,0x9ad0ff,0xb8e6a0,0xd9ccff,0xffffff][i];box(w,.6,w,c,px,py-.3,pz);platforms.push({x:px,z:pz,w,d:w,top:py})});
 const sky=platforms[platforms.length-1];
 // harbor: dock + 5 ports + captain
 const hx=H.x,hz=H.z;const dock=[];for(let i=0;i<7;i++){const x=hx-6-i*2.2,z=hz+6+i*1.6;box(3,.4,2.6,0xb07b45,x,1.0,z);platforms.push({x,z,w:3,d:2.6,top:1.2});dock.push([x,z])}
 const boat=new T.Group();box(4,1,1.8,0xd9534f,0,.5,0,boat);box(.2,3,.2,0x7a5230,0,2,0,boat);box(1.8,1.6,.1,0xffffff,.6,2.4,0,boat);boat.position.set(dock[6][0]-3,WATER,dock[6][1]+2);scene.add(boat);
 captain=new T.Group();captain.add(buildAvatar({skin:0xf1c27d,shirt:0x1f4e9a,pants:0x2a2340,hair:0x777777,hat:'cap',hatColor:0x1f4e9a}));captain.position.set(hx+2,terrainTop(hx+2,hz),hz);scene.add(captain);
 const cpl=label('🧑‍✈️ Captain',{scale:3.5});cpl.position.set(hx+2,captain.position.y+4.2,hz);scene.add(cpl);
 ports=[];const cards=ctx.geoCards();cards.slice(0,5).forEach((c,i)=>{const [x,z]=dock[Math.min(6,i+1)],post=new T.Group();box(.4,2.2,.4,0x7a5230,0,1.1,0,post);const sp=emojiSprite(c.e,1.8);sp.position.y=3;post.add(sp);
  const lb=label(c.t,{scale:3.2,size:56});lb.position.y=4.4;post.add(lb);post.position.set(x+1.6,1.2,z);scene.add(post);ports.push({g:post,card:c,i,x:x+1.6,z,y:1.2})});
 // gems
 gems=[];const gr=mulberry(19);const gemGeo=new T.OctahedronGeometry(.45);const gemCols=[0x48d1ff,0xff5fa2,0xffd34d,0x7cff8a];
 const addGem=(x,z,y,id)=>{const m=new T.Mesh(gemGeo,mat(gemCols[gems.length%4]));m.position.set(x,y+1,z);scene.add(m);gems.push({m,id,x,z,y:y+1})};
 for(let t=0;gems.length<18&&t<200;t++){const a=gr()*Math.PI*2,r=6+gr()*40,x=Math.cos(a)*r,z=Math.sin(a)*r,h=terrainTop(x,z);if(h<1)continue;addGem(x,z,h,'g'+gems.length)}
 platforms.slice(0,6).forEach((p,i)=>addGem(p.x,p.z,p.top,'p'+i));[[-1.5,-1.5],[1.5,1.5],[1.5,-1.5],[-1.5,1.5]].forEach(([a,b],i)=>addGem(sky.x+a,sky.z+b,sky.top,'k'+i));
 // objective arrow
 arrow=new T.Mesh(new T.ConeGeometry(.35,.9,4),mat(0xff5f6d));arrow.rotation.x=Math.PI/2;scene.add(arrow);
 // player
 player=new T.Group();av=buildAvatar(ctx.avatar());player.add(av);scene.add(player);pos=new T.Vector3(0,1.3,1.5);vel=new T.Vector3();safe=pos.clone();
 // hide already-collected things for today
 const pr=ctx.progress();gems.forEach(g=>{if(pr.gems.includes(g.id))g.m.visible=false});stones.forEach(s=>{if(pr.keys.includes(s.id))s.st.material.color.set(0x6fcf5a)});ports.forEach(p=>{if(pr.stamps.includes(p.i))p.g.children[0].material.color.set(0x48b66e)});
}
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- HUD & controls ---------- */
function hud(){root.innerHTML=`<div class="qi-top"><button class="qi-b" id="qiX" aria-label="Leave the island">✕</button><span class="qi-pill" id="qiGems"></span><span class="qi-pill" id="qiKeys"></span><span class="qi-pill" id="qiStamps"></span></div>
 <div class="qi-tip" id="qiTip"></div>
 <div class="qi-joy" id="qiJoy"><div class="qi-knob" id="qiKnob"></div></div><button class="qi-jump" id="qiJump" aria-label="Jump">⤒</button>
 <div class="qi-help" id="qiHelp">${matchMedia('(pointer:coarse)').matches?'Left stick: walk · ⤒: jump · Drag the screen: look around':'WASD / arrows: walk · Space: jump · Drag the mouse or Q/E: look around'}</div>`;
 root.prepend(ren.domElement);
 root.querySelector('#qiX').onclick=()=>{ctx.exit()};
 setTimeout(()=>{const h=root.querySelector('#qiHelp');if(h)h.style.opacity=0},6000);
 // keyboard
 window.addEventListener('keydown',kd);window.addEventListener('keyup',ku);
 // look around: drag
 let drag=null;const el=ren.domElement;el.style.touchAction='none';
 el.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,id:e.pointerId};el.setPointerCapture(e.pointerId)});
 el.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.008;pitch=Math.min(1.2,Math.max(.08,pitch+(e.clientY-drag.y)*.006));drag.x=e.clientX;drag.y=e.clientY});
 el.addEventListener('pointerup',()=>drag=null);el.addEventListener('pointercancel',()=>drag=null);
 el.addEventListener('wheel',e=>{dist=Math.min(16,Math.max(5,dist+e.deltaY*.01));e.preventDefault()},{passive:false});
 // joystick
 const J=root.querySelector('#qiJoy'),K=root.querySelector('#qiKnob');let jid=null,jc=null;J.style.touchAction='none';
 J.addEventListener('pointerdown',e=>{jid=e.pointerId;const r=J.getBoundingClientRect();jc={x:r.left+r.width/2,y:r.top+r.height/2};J.setPointerCapture(e.pointerId);jm(e)});
 const jm=e=>{if(e.pointerId!==jid)return;let dx=e.clientX-jc.x,dy=e.clientY-jc.y;const l=Math.hypot(dx,dy),mx=45;if(l>mx){dx*=mx/l;dy*=mx/l}K.style.transform=`translate(${dx}px,${dy}px)`;keys.jx=dx/mx;keys.jy=dy/mx};
 J.addEventListener('pointermove',jm);const je=()=>{jid=null;keys.jx=keys.jy=0;K.style.transform=''};J.addEventListener('pointerup',je);J.addEventListener('pointercancel',je);
 const jb=root.querySelector('#qiJump');jb.addEventListener('pointerdown',e=>{e.preventDefault();keys.jump=true});jb.addEventListener('pointerup',()=>keys.jump=false);
 window.addEventListener('resize',resize);updateHud()}
function kd(e){if(paused)return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys[k]=true}
function ku(e){keys[e.key.toLowerCase()]=false}
function resize(){if(!ren)return;const w=root.clientWidth,h=root.clientHeight;ren.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
function updateHud(){const pr=ctx.progress();const s=(id,t)=>{const e=root.querySelector(id);if(e)e.textContent=t};
 s('#qiGems',`💎 ${pr.gems.length}/${gems.length}`);s('#qiKeys',`🗝️ ${pr.keys.length}/3${pr.mm?' ✓':''}`);s('#qiStamps',`📮 ${pr.stamps.length}/${ports.length}${pr.hb?' ✓':''}`)}
let tipT=0;function tip(t,ms=3500){const e=root.querySelector('#qiTip');if(!e)return;e.textContent=t;e.classList.add('on');clearTimeout(tipT);tipT=setTimeout(()=>e.classList.remove('on'),ms)}

/* ---------- interactions ---------- */
let near=null,cool=0;
function nextTarget(){const pr=ctx.progress();const s=stones.find(x=>!pr.keys.includes(x.id));if(s&&!pr.mm)return s;if(!pr.mm)return{x:M.x,z:M.z};const p=ports.find(x=>!pr.stamps.includes(x.i));if(p)return p;if(!pr.hb)return{x:captain.position.x,z:captain.position.z};return null}
function check(dt){cool-=dt;const pr=ctx.progress();
 // gems
 for(const g of gems){if(!g.m.visible)continue;g.m.rotation.y+=dt*2;g.m.position.y=g.y+Math.sin(performance.now()/400+g.x)*.15;if(Math.hypot(pos.x-g.x,pos.z-g.z)<1.3&&Math.abs(pos.y+1-g.m.position.y)<2.2){g.m.visible=false;ctx.gem(g.id);updateHud();ctx.sfx('gem')}}
 if(cool>0||paused)return;
 if(held){if(Math.hypot(pos.x-held.x,pos.z-held.z)<3.2)return;held=null}
 for(const s of stones){if(pr.keys.includes(s.id))continue;if(Math.hypot(pos.x-s.x,pos.z-s.z)<2.4){cool=1.5;held=s;ask('math',s);return}}
 if(!pr.mm&&Math.hypot(pos.x-M.x,pos.z-M.z)<2.8){cool=2;if(pr.keys.length>=3){ctx.finish('mm');chest.children[1].rotation.x=-.9;chest.children[1].position.z=-.5;updateHud();tip('🎉 You opened the treasure! +3 stars',4500)}else tip(`The chest needs 3 keys. Find the glowing math stones! (${pr.keys.length}/3)`);return}
 for(const p of ports){if(pr.stamps.includes(p.i))continue;if(Math.hypot(pos.x-p.x,pos.z-p.z)<2.2){cool=1.5;held=p;ask('geo',p);return}}
 if(Math.hypot(pos.x-captain.position.x,pos.z-captain.position.z)<2.6){cool=2;if(pr.hb){tip('Captain: "Ahoy, explorer! Come back tomorrow for new ports."');return}
  if(pr.stamps.length>=ports.length){ctx.finish('hb');updateHud();tip('🧑‍✈️ "A full passport! Well done!" +3 stars',4500)}else tip(`🧑‍✈️ "Visit each port on the dock, learn about the place and answer my question to get a stamp." (${pr.stamps.length}/${ports.length})`,5000)}}
function ask(kind,obj){paused=true;keys={};
 if(kind==='math'){ctx.question(ctx.mathQ(),'⛰️ Math stone',ok=>{paused=false;if(ok){ctx.key(obj.id);obj.st.material.color.set(0x6fcf5a);updateHud();tip(`🗝️ You got a key! (${ctx.progress().keys.length}/3)`)}else tip('Not this time — walk away and come back to try another question.')})}
 else{const c=obj.card,q=c.q[0];ctx.learnThenAsk(c,{prompt:q[0],answer:q[1],wrong:q[2]},ok=>{paused=false;if(ok){ctx.stamp(obj.i);obj.g.children[0].material.color.set(0x48b66e);updateHud();tip(`📮 Stamp for ${c.t}!`)}else tip('Read the card again and come back to try once more.')})}}

/* ---------- loop ---------- */
const v3=()=>new T.Vector3();
function step(dt){const fwd=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)-(keys.jy||0),side=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0)+(keys.jx||0);
 if(keys.q)yaw+=dt*1.8;if(keys.e)yaw-=dt*1.8;
 const sp=6.5;let mx=0,mz=0;if(!paused&&(Math.abs(fwd)>.08||Math.abs(side)>.08)){const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=-fz,rz=fx;mx=(fx*fwd+rx*side);mz=(fz*fwd+rz*side);const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
  av.rotation.y=Math.atan2(mx,mz);walkT+=dt*9}else walkT=0;
 const tryMove=(nx,nz)=>{const g=groundAt(nx,nz,pos.y);return g<=pos.y+(onGround?1.05:.4)};
 const nx=pos.x+mx*sp*dt,nz=pos.z+mz*sp*dt;if(tryMove(nx,pos.z))pos.x=nx;if(tryMove(pos.x,nz))pos.z=nz;
 if(!paused&&(keys[' ']||keys.jump)&&onGround){vel.y=10.5;onGround=false}
 vel.y-=26*dt;pos.y+=vel.y*dt;const g=groundAt(pos.x,pos.z,pos.y);
 if(pos.y<=g){if(g>-9&&g-pos.y<=1.1){pos.y=g;vel.y=0;onGround=true;if(terrainTop(pos.x,pos.z)>=1||g>1)safe.copy(pos)}}else onGround=pos.y-g<.05;
 if(pos.y<WATER-1.5){pos.copy(safe);pos.y+=.5;vel.set(0,0,0);tip('Splash! 💦 Back to dry land.');ctx.sfx('splash')}
 player.position.copy(pos);const P=av.userData,sw=Math.sin(walkT)*.7;P.lL.rotation.x=sw;P.lR.rotation.x=-sw;P.aL.rotation.x=-sw*.8;P.aR.rotation.x=sw*.8;
 // camera
 let dd=dist;const head=new T.Vector3(pos.x,pos.y+2,pos.z),dir=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
 ray=ray||new T.Raycaster();ray.set(head,dir);ray.far=dist;const hit=ray.intersectObjects(blockers,false)[0];if(hit)dd=Math.max(2.5,hit.distance-.6);
 for(let t=1;t<=dd;t+=.5){const px=head.x+dir.x*t,pz=head.z+dir.z*t;if(terrainTop(px,pz)>head.y+dir.y*t-.4){dd=Math.max(2.5,t-.6);break}}
 const cx=head.x+dir.x*dd,cz=head.z+dir.z*dd,cy=head.y+dir.y*dd;cam.position.lerp(new T.Vector3(cx,Math.max(cy,terrainTop(cx,cz)+1),cz),Math.min(1,dt*8));cam.lookAt(pos.x,pos.y+1.8,pos.z);
 // objective arrow
 const t=nextTarget();arrow.visible=!!t&&!paused;if(t){arrow.position.set(pos.x,pos.y+3.8,pos.z);arrow.lookAt(t.x,pos.y+3.8,t.z);arrow.rotateX(Math.PI/2)}
 captain.rotation.y=Math.atan2(pos.x-captain.position.x,pos.z-captain.position.z);
 waterMesh.position.y=WATER+Math.sin(performance.now()/900)*.05}
function loop(ts){if(!alive)return;raf=requestAnimationFrame(loop);const dt=Math.min(.05,(ts-last)/1000||0);last=ts;step(dt);check(dt);ren.render(scene,cam)}

/* ---------- avatar maker ---------- */
const SKIN=[0xffe0bd,0xf1c27d,0xe0ac69,0xc68642,0x8d5524,0x5c3a1e],SHIRT=[0x3d6bff,0xff5f6d,0x2ec27e,0xffc83d,0x9b59ff,0xff8c42,0x1fb5c9,0x2a2340],PANTS=[0x2a2340,0x3b5998,0x6b4f2a,0x555555,0x1f7a4d,0xb03060],HAIR=[0x1b1b1b,0x5a3825,0xa86b32,0xe8c15a,0xc0392b,0x8e44ad];
const HATS=[['none','No hat'],['cap','Cap'],['crown','Crown'],['top','Top hat'],['bow','Bow']],CAPES=[[0,'No cape'],[0xff3b3b,'Red cape'],[0x3d6bff,'Blue cape'],[0x9b59ff,'Purple cape']];
function hex(c){return'#'+c.toString(16).padStart(6,'0')}
function maker(done){const a=Object.assign({skin:SKIN[2],shirt:SHIRT[0],pants:PANTS[0],hair:HAIR[0],hat:'none',hatColor:0xff5f6d,cape:0},ctx.avatar()||{});
 const draw=()=>{root.innerHTML=`<div class="qi-maker"><h2>Make your explorer</h2>
 <div class="qi-prev"><div class="pv-hat" style="${a.hat==='none'?'display:none':''};background:${a.hat==='crown'?'#ffc83d':a.hat==='top'?'#222':a.hat==='bow'?'#ff5f9e':hex(a.hatColor)}"></div><div class="pv-hair" style="background:${hex(a.hair)}"></div><div class="pv-head" style="background:${hex(a.skin)}"><i></i><i></i></div><div class="pv-body" style="background:${hex(a.shirt)};box-shadow:${a.cape?`-10px 6px 0 ${hex(a.cape)}`:'none'}"></div><div class="pv-legs"><span style="background:${hex(a.pants)}"></span><span style="background:${hex(a.pants)}"></span></div></div>
 ${row('Skin','skin',SKIN)}${row('Hair','hair',HAIR)}${row('Shirt','shirt',SHIRT)}${row('Pants','pants',PANTS)}
 <div class="qi-row"><b>Hat</b><div>${HATS.map(([v,l])=>`<button class="qi-opt ${a.hat===v?'on':''}" data-hat="${v}">${l}</button>`).join('')}</div></div>
 <div class="qi-row"><b>Cape</b><div>${CAPES.map(([v,l])=>`<button class="qi-opt ${a.cape===v?'on':''}" data-cape="${v}">${l}</button>`).join('')}</div></div>
 <div class="qi-go"><button class="qi-btn ghost" id="mkX">Back</button><button class="qi-btn" id="mkGo">Start exploring ▶</button></div></div>`;
  root.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{a[b.dataset.k]=+b.dataset.v;draw()});
  root.querySelectorAll('[data-hat]').forEach(b=>b.onclick=()=>{a.hat=b.dataset.hat;draw()});root.querySelectorAll('[data-cape]').forEach(b=>b.onclick=()=>{a.cape=+b.dataset.cape;draw()});
  root.querySelector('#mkX').onclick=()=>ctx.exit();root.querySelector('#mkGo').onclick=()=>{ctx.saveAvatar(a);done()}};
 const row=(l,k,arr)=>`<div class="qi-row"><b>${l}</b><div>${arr.map(c=>`<button class="qi-sw ${a[k]===c?'on':''}" data-k="${k}" data-v="${c}" style="background:${hex(c)}" aria-label="${l} colour"></button>`).join('')}</div></div>`;
 draw()}

/* ---------- start / stop ---------- */
QI.start=function(c){T=window.THREE;ctx=c;root=document.createElement('div');root.className='qi-root';document.body.appendChild(root);document.body.classList.add('qi-on');
 const begin=()=>{root.innerHTML='';ren=new T.WebGLRenderer({antialias:window.devicePixelRatio<2});ren.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  cam=new T.PerspectiveCamera(60,1,.1,400);build();hud();resize();alive=true;last=performance.now();raf=requestAnimationFrame(loop);ctx.started();
  const pr=ctx.progress();tip(pr.mm&&pr.hb?'You finished everything today! Explore and collect gems. 💎':'Follow the red arrow to your next adventure!',5000)};
 if(!ctx.avatar()||c.edit)maker(begin);else begin()};
QI.stop=function(){alive=false;cancelAnimationFrame(raf);window.removeEventListener('keydown',kd);window.removeEventListener('keyup',ku);window.removeEventListener('resize',resize);
 try{if(ren){ren.dispose();ren.forceContextLoss&&ren.forceContextLoss()}}catch(e){}
 if(scene)scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const m=o.material;if(m.map)m.map.dispose();m.dispose()}});
 if(root)root.remove();document.body.classList.remove('qi-on');ren=scene=null;keys={};paused=false};
QI.pause=v=>{paused=v};
QI._tp=(what)=>{const pr=ctx.progress();let t=what==='stone'?stones.find(x=>!pr.keys.includes(x.id)):what==='port'?ports.find(x=>!pr.stamps.includes(x.i)):what==='chest'?{x:M.x,z:M.z}:what==='captain'?{x:captain.position.x+1,z:captain.position.z}:{x:platforms[0].x,z:platforms[0].z};if(!t)return false;pos.set(t.x+.5,groundAt(t.x+.5,t.z,99)+.1,t.z);vel.set(0,0,0);cool=0;held=null;return true};
QI.debug=()=>({pos:pos&&pos.toArray(),cam:cam&&cam.position.toArray(),player:player&&player.position.toArray(),onGround,g:pos&&groundAt(pos.x,pos.z,pos.y)});
})();
