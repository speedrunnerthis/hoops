// ===== FIREBASE (paste your config) =====
const FB={apiKey:"AIzaSyCgIU_85HAccqFgZd1u4BQsbOEtY4r00sE",authDomain:"livegame-2212.firebaseapp.com",databaseURL:"https://livegame-2212-default-rtdb.firebaseio.com",projectId:"livegame-2212",storageBucket:"livegame-2212.firebasestorage.app",messagingSenderId:"493917811272",appId:"1:493917811272:web:ab31d9ecc9c631fdcc1e7d"};
let auth,db,rtdb,prof=null,uid=null,svOff=0;
try{firebase.initializeApp(FB);auth=firebase.auth();db=firebase.firestore()}catch(e){console.warn(e)}
try{rtdb=firebase.database();rtdb.ref('.info/serverTimeOffset').on('value',s=>{svOff=+s.val()||0},()=>{})}catch(e){console.warn(e)}

// ===== helpers =====
const $=id=>document.getElementById(id),nowS=()=>Date.now()+svOff;
const cl=(v,a,b)=>v<a?a:v>b?b:v,lp=(a,b,k)=>a+(b-a)*k,sm=x=>{x=cl(x,0,1);return x*x*(3-2*x)};
const wr=a=>{a%=Math.PI*2;return a>Math.PI?a-Math.PI*2:a<-Math.PI?a+Math.PI*2:a};
const H={x:0,z:-6.2},RIM=3.05,R3=6.75,WIN=11,DUR=.5,SR=1.75;
let R,S,CAM,P=[],ball,keys={},cy=0,cp=.25,running=false,paused=false,last=0,loose=null,flight=null,score=[0,0],t=0,ready=false,raf=0,togSpr=false,lastUnlock=0,mt;
let NET=null,JN=null,pairing=false,OPP='BOT';
let ISMOD=false,PCUR='menu',PRAW={},LASTSC=null,LASTNET=false,PQ=0,FXL=[],PRES={},NAMES={},INTRO=0,curInv=null,lastLog='',FACE=null,FLOORM=null,FT=null,chk=null,SHK=0,CUT=null,BF=null,BANIM=null,CR=null,GRASS=null,TREES=null,CITY=null,SEA=null,ARENA=null,bfT=null;
const VER=1;let DBL=false,conShown=false,SKY=null,SUN=null,HEMI=null,STARS=null,MOON=null,LAMP=null;
let GT=0,ending=false;const ADM={frzUntil:0,fly:false,acc:-1,first:0,dis:{shots:0,jump:0,steals:0,blocks:0,dribble:0}};// admin effects on the local player

// ===== UI added by this script (settings, Esc menu, queue list) =====
document.body.insertAdjacentHTML('beforeend',`
<div id="settings" class="screen hide"><div class="card wide">
<h1>Settings</h1>
<div class="tabs"><button id="tabc" class="on">Controls</button><button id="tabu">User settings</button></div>
<div id="pc"><div id="binds"></div><p class="help" id="bindnote"></p><button id="resetb" class="ghost">Reset controls</button></div>
<div id="pu" class="hide"><p class="sub" id="acct"></p>
<label class="opt">Mouse sensitivity <b id="sensv"></b><input id="sens" type="range" min="0.3" max="2.5" step="0.05"></label>
<label class="opt check"><input id="inv" type="checkbox">Invert vertical look</label>
<label class="opt check"><input id="togs" type="checkbox">Toggle sprint (tap to start and stop)</label>
<label class="opt check"><input id="fx" type="checkbox">Widen the view while sprinting</label></div>
<button id="sback">Back</button></div></div>
<div id="pause" class="screen hide"><div class="card"><h1 id="ptitle">Paused</h1><p class="sub" id="psub"></p>
<button id="rok">Continue</button><button id="rmenu" class="ghost">Main Menu</button><p class="help" id="phelp">Press Esc again to continue</p></div></div>
<div id="lockhint" class="hide">Click the game to capture your mouse</div>
<div id="xh" style="position:fixed;left:50%;top:50%;width:8px;height:8px;margin:-4px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px #0008;display:none;z-index:5;pointer-events:none"></div>`);
$('stats').insertAdjacentHTML('afterend','<button id="lbb">Leaderboard</button><button id="avb">Avatar</button><button id="pfb2">Profile</button><button id="invb">Inventory and Shop</button><button id="conb" class="hide">Admin console</button><button id="opts">Settings</button>');
$('qt').parentNode.insertAdjacentHTML('beforeend','<p class="sub" id="qs"></p><ul id="qlist"></ul><button id="qbot">Play vs bot while you wait</button><button id="qexit" class="ghost">Exit queue</button>');
const SCR=['auth','menu','statp','queue','settings'];
const show=id=>{if(id==='menu'&&!tosOk())id='tos';SCR.forEach(s=>$(s).classList.add('hide'));if(id)$(id).classList.remove('hide');setPresence(id);if(id==='tos')tosFx();if(id==='menu')maybeTut()};

// ===== SETTINGS (key binds + user settings, saved in this browser) =====
const ACTS=[['fwd','Move forward'],['back','Move back'],['left','Move left'],['right','Move right'],['sprint','Sprint'],['jump','Jump / block'],['dribble','Dribble (switches hands)'],['shoot','Shoot (hold, release)'],['steal','Steal'],['cam','Change camera'],['cancel','Cancel shot (fake)'],['ability','Badge ability'],['dunk','Dunk (near the rim)']];
const DEF={binds:{fwd:['KeyW',null],back:['KeyS',null],left:['KeyA',null],right:['KeyD',null],sprint:['ShiftLeft',null],jump:['Space',null],dribble:['KeyE',null],shoot:['KeyF',null],steal:['KeyR','Mouse0'],cam:['KeyC',null],cancel:['KeyX','Mouse2'],ability:['KeyQ',null],dunk:['KeyG',null]},sens:1,invert:false,toggleSprint:false,autoSprint:false,fovFx:true,cam:0,diff:1,fall:true,fov:70,lag:false,night:false,map:0};
const RES=/^(Escape|Control|Meta|OS)/;// reserved: Esc is the menu, Ctrl/Meta are browser shortcuts
function loadSet(){const s=JSON.parse(JSON.stringify(DEF));
  try{const r=JSON.parse(localStorage.getItem('hoops.settings')||'null');if(r&&typeof r==='object'){
    if(r.binds&&typeof r.binds==='object')for(const a in s.binds){const b=r.binds[a];if(Array.isArray(b))s.binds[a]=[0,1].map(i=>typeof b[i]==='string'&&b[i].length<24&&!RES.test(b[i])?b[i]:null)}
    if(typeof r.sens==='number'&&isFinite(r.sens))s.sens=cl(r.sens,.3,2.5);s.invert=!!r.invert;s.toggleSprint=!!r.toggleSprint;s.autoSprint=!!r.autoSprint;if(typeof r.fovFx==='boolean')s.fovFx=r.fovFx;s.cam=cl(+r.cam>=0?+r.cam|0:0,0,3);s.diff=cl(+r.diff>=0?+r.diff|0:1,0,5);s.fall=r.fall!==false;if(+r.fov>=50&&+r.fov<=110)s.fov=+r.fov;s.lag=!!r.lag;s.night=!!r.night;s.map=cl(+r.map>=0?+r.map|0:0,0,3)}}catch(e){}
  const seen={};for(const a in s.binds)s.binds[a]=s.binds[a].map(c=>{if(!c||seen[c])return null;seen[c]=1;return c});return s}
let set=loadSet(),cap=null,capEnd=0;
const save=()=>{try{localStorage.setItem('hoops.settings',JSON.stringify(set))}catch(e){}};
function keyName(c){if(!c)return '—';if(c==='Mouse0')return 'Left click';if(c==='Mouse1')return 'Middle click';if(c==='Mouse2')return 'Right click';if(/^Mouse/.test(c))return 'Mouse '+(+c.slice(5)+1);
  const m={ShiftLeft:'Left Shift',ShiftRight:'Right Shift',AltLeft:'Left Alt',AltRight:'Right Alt',ArrowUp:'Up',ArrowDown:'Down',ArrowLeft:'Left',ArrowRight:'Right'};
  return m[c]||c.replace(/^(Key|Digit)/,'').replace(/^Numpad/,'Num ').replace(/([a-z])([A-Z])/g,'$1 $2')}
const actsOf=c=>ACTS.map(a=>a[0]).filter(a=>set.binds[a].includes(c));
const anyDown=a=>set.binds[a].some(c=>c&&keys[c]);
function updHelp(){const k=a=>keyName(set.binds[a].find(Boolean)||null);
  $('menu').querySelector('.help').textContent=`${k('fwd')} ${k('left')} ${k('back')} ${k('right')} move · Mouse look · ${k('sprint')} sprint · ${k('dribble')} dribble (switches hands, 4 max) · Hold ${k('shoot')} to shoot, release at the top (close to the hoop = layup/dunk) · ${k('cancel')} fake · ${k('steal')} steal · ${k('jump')} jump/block · ${k('cam')} camera · Esc pause`}
function missing(){const m=ACTS.filter(([a])=>!set.binds[a].some(Boolean)).map(x=>x[1]);return m.length?'No key set for: '+m.join(', '):''}
function renderBinds(){const b=$('binds');b.textContent='';
  ACTS.forEach(([a,l])=>{const r=document.createElement('div');r.className='bind';const s=document.createElement('span');s.textContent=l;r.appendChild(s);
    [0,1].forEach(i=>{const on=cap&&cap.a===a&&cap.i===i,k=document.createElement('button');k.className='key'+(on?' on':'');k.dataset.a=a;k.dataset.i=i;k.textContent=on?'Press a key…':keyName(set.binds[a][i]);k.onclick=()=>startCap(a,i);r.appendChild(k)});b.appendChild(r)})}
function startCap(a,i){if(performance.now()-capEnd<300)return;cap={a,i,t:performance.now()};$('bindnote').textContent='Press a key or mouse button. Esc cancels · Delete clears.';renderBinds()}
function assign(code){// a key can only do one thing, so it is taken from any other action
  if(code){for(const a in set.binds)set.binds[a]=set.binds[a].map(c=>c===code?null:c);set.binds[cap.a][cap.i]=code}else set.binds[cap.a][cap.i]=null;
  cap=null;capEnd=performance.now();save();renderBinds();updHelp();$('bindnote').textContent=missing()}
function capKey(e){e.preventDefault();
  if(e.code==='Escape'){cap=null;renderBinds();$('bindnote').textContent=missing();return}
  if(e.code==='Delete'||e.code==='Backspace')return assign(null);
  if(RES.test(e.code)){$('bindnote').textContent='Esc, Ctrl and Meta keys are reserved. Pick another key.';return}
  assign(e.code)}
function tab(x){$('pc').classList.toggle('hide',x!=='c');$('pu').classList.toggle('hide',x!=='u');$('tabc').classList.toggle('on',x==='c');$('tabu').classList.toggle('on',x==='u')}
function syncUser(){$('acct').textContent=prof?'Signed in as '+prof.name:'Playing as a guest';$('sens').value=set.sens;$('sensv').textContent=set.sens.toFixed(2)+'x';$('inv').checked=set.invert;$('togs').checked=set.toggleSprint;$('fx').checked=set.fovFx;$('fcel').checked=set.fall;$('fov').value=set.fov;$('fovv').textContent=set.fov+'°';$('lag').checked=set.lag;$('night').checked=set.night}
$('opts').onclick=()=>{cap=null;tab('c');renderBinds();syncUser();$('bindnote').textContent=missing();show('settings')};
$('sback').onclick=()=>{cap=null;if(running)$('settings').classList.add('hide');else show('menu')};
$('tabc').onclick=()=>{cap=null;renderBinds();tab('c')};$('tabu').onclick=()=>{cap=null;syncUser();tab('u')};
$('resetb').onclick=()=>{set.binds=JSON.parse(JSON.stringify(DEF.binds));cap=null;save();renderBinds();updHelp();$('bindnote').textContent=''};
$('sens').oninput=()=>{set.sens=cl(+$('sens').value||1,.3,2.5);$('sensv').textContent=set.sens.toFixed(2)+'x';save()};
$('inv').onchange=()=>{set.invert=$('inv').checked;save()};$('togs').onchange=()=>{set.toggleSprint=$('togs').checked;togSpr=false;save()};$('fx').onchange=()=>{set.fovFx=$('fx').checked;save()};$('fx').closest('label').insertAdjacentHTML('afterend','<label class="opt check"><input id="fcel" type="checkbox">Fall to the floor on a perfect shot</label>');$('fcel').onchange=()=>{set.fall=$('fcel').checked;save()};
$('fcel').closest('label').insertAdjacentHTML('afterend','<label class="opt">Field of view <b id="fovv"></b><input id="fov" type="range" min="50" max="110" step="1"></label><label class="opt check"><input id="lag" type="checkbox">Anti-lag mode (lower quality, faster)</label><label class="opt check"><input id="night" type="checkbox">Night mode (stars and moon)</label>');
$('fov').oninput=()=>{set.fov=+$('fov').value;$('fovv').textContent=set.fov+'°';save()};
$('lag').onchange=()=>{set.lag=$('lag').checked;save();applyEnv()};$('night').onchange=()=>{set.night=$('night').checked;save();applyEnv()};
$('rok').insertAdjacentHTML('afterend','<button id="pset" class="alt">Settings</button>');
$('pset').onclick=()=>{cap=null;tab('c');renderBinds();syncUser();$('bindnote').textContent=missing();$('settings').classList.remove('hide')};
updHelp();

// ===== SHOP: celebrations, goal effects, basketball skins, coins, bot difficulty =====
const BADGES={bnone:['None',0,''],b_space:['Spacemaker',2500,'Ability key (Q): a big stepback that makes space for a fadeaway'],b_sharp:['Sharpshooter',2000,'Wider green zone on the shot bar'],b_lock:['Lockdown',2000,'Longer steal and block reach'],b_speed:['Quick Feet',1500,'+8% movement speed'],b_phantom:['Phantom',2200,'Turns translucent for a moment after you block a shot']},TITLES={tnone:['None',0],t_vip:['VIP',1000],t_goat:['GOAT',3500],t_holyhooper:['Holy Hooper',2500],t_playtester:['Playtester',0],t_owner:['Owner',0],t_777:['777 🎰',0],t_meteor:['Meteor',2800],t_922:['9•22',0,'Owner + Isla only — our day']},CELS={flex:['Flex',0],spin:['360 Spin',150],guitar:['Air Guitar',300],fall:['Faint',400],dj:['DJ',250]},EFFS={none:['None',0],sparks:['Sparks',200],confetti:['Confetti',350],fire:['Fire',500],lightning:['Lightning',700],holy:['Holy Lightning',5000,'First to unlock gets limited edition ball skin'],thunder:['Thunder God',15000,'Cutscene'],nova:['Supernova',30000,'Cutscene'],cursed:['Cursed Energy',0,'Black Flash'],hell:['Hell Rain',10000,'750+ shots · GOAT · Thunder God · Supernova'],poseidon:['Poseidon',20000,'Cutscene'],hades:['Hades',40000,'Cutscene · drags you both to the underworld'],huss:['Huss Huss Huss',0,''],cosmic:['Cosmic Singularity',0,'Wheel prize'],olympus:['Olympus',50000,'Cutscene · columns, golden lightning, laurel wreath'],gotham:['Dark Knight',35000,'Cutscene · signal in the sky, bats, rain'],love:['She’s All Mine',0,'Owner only'],love2:['He’s All Mine',0,'Just for you baby'],starfall:['Starfall',4500,'Cutscene · a meteor shower crashes around the hoop'],promise:['The Promise',0,'Only for us, my love']},
SKNS={classic:['Classic',0,'#d9611a','#111'],street:['Street',150,'#555a63','#111'],ocean:['Ocean',250,'#1f78d1','#fff'],neon:['Neon',400,'#1a1a1a','#39ff14'],gold:['Gold',700,'#d4af37','#5a3d00'],lava:['Magma',900,'#3a0d00','#ff6a00'],galaxy:['Galaxy',1200,'#0b0620','#b98cff'],ice:['Frostbite',1000,'#bfe9ff','#ffffff'],aurora:['Aurora Prime',0,'#7affc8','#9a6bff'],genesis:['Genesis',0,'#ffd23a','#ff4aff'],nebula:['Nebula',1600,'#190a33','#ff6ad5'],bloodmoon:['Blood Moon',1600,'#1a0404','#ff2222']},CATS={cel:CELS,eff:EFFS,ball:SKNS,title:TITLES,badge:BADGES},COIN={made:5,perfects:5,blocks:8,ankles:10,win:50};
const META={aurora:{lock:'Limited Edition · The first person to get Holy Lightning gets this skin',custom:1},genesis:{owner:1,lock:'Owner only'},cursed:{lock:'If you get every skin, celly and goal effect, you get this one'},hell:{req:['t_goat','thunder','nova'],shots:750},poseidon:{req:['thunder','nova']},hades:{req:['poseidon','nova']},olympus:{req:['poseidon','hades']},love:{owner:1,lock:'Owner only'},love2:{only:542,lock:'Just for you baby'},promise:{twin:1,lock:'Owner + Isla only'},huss:{lock:'DM the owner “huss huss huss” to unlock this goal effect'},cosmic:{lock:'Win it on the Daily Wheel (7 or 30 day unlock)'},t_777:{lock:'Won on the Daily Wheel'},t_owner:{owner:1,lock:'Owner'},t_playtester:{lock:'Given by the owner'},t_holyhooper:{req:['holy']},thunder:{req:['holy','lightning']},nova:{req:['thunder','fire','confetti','sparks']}};
let ECO={coins:0,own:['flex','none','classic','tnone','bnone'],eq:{cel:'flex',eff:'none',ball:'classic',title:'tnone',badge:'bnone'}},ecoT=0,itab='cel';
const ek=()=>'hoops.eco.'+(prof&&uid?uid:'g');
function ecoLoad(){let r=null;try{r=JSON.parse(localStorage.getItem(ek())||'null')}catch(e){}
  if(!r&&prof&&typeof prof.coins==='number')r={coins:prof.coins,own:prof.own,eq:prof.eq};// older saves kept in the user document
  ECO={coins:0,own:['flex','none','classic','tnone','bnone'],eq:{cel:'flex',eff:'none',ball:'classic',title:'tnone',badge:'bnone'}};
  if(r&&typeof r.coins==='number'&&Array.isArray(r.own)&&r.eq){ECO.coins=Math.max(0,Math.floor(r.coins));ECO.own=[...new Set([...ECO.own,...r.own.filter(x=>typeof x==='string')])];Object.assign(ECO.eq,r.eq);ECO.cust=r.cust;ECO.st2=r.st2;ECO.adm=r.adm;ECO.av=r.av;ECO.wh=r.wh;ECO.tmp=r.tmp;ECO.qs=r.qs;ECO.gs=r.gs;ECO.st2ts=r.st2ts;ECO.rk=r.rk;ECO.mh=r.mh;ECO.wx=r.wx;ECO.gat=r.gat;ECO.bld=r.bld;ECO.bx=r.bx;ECO.tc=r.tc;ECO.t=r.t||0}
  if(prof&&prof.id===1){ECO.coins=99999999999;ECO.own=[].concat(...Object.values(CATS).map(c=>Object.keys(c)));if(!(r&&r.eq&&r.eq.title))ECO.eq.title='t_owner'}
  autoUnlock();$('cn').textContent=ECO.coins;applySkin()}
// inventory lives in its own document (inventory/<uid>) so equips survive reloads and other devices
function ecoSave(now){ECO.t=Date.now();try{localStorage.setItem(ek(),JSON.stringify(ECO))}catch(e){}clearTimeout(ecoT);
  const go=()=>{if(!(prof&&db&&uid&&!prof.pending))return;
    const d={coins:ECO.coins,own:firebase.firestore.FieldValue.arrayUnion(...ECO.own),eq:ECO.eq,t:ECO.t};if(ECO.cust)d.cust=ECO.cust;if(ECO.av)d.av=ECO.av;if(ECO.wh)d.wh=ECO.wh;if(ECO.tmp)d.tmp=ECO.tmp;if(ECO.qs)d.qs=ECO.qs;if(ECO.gs)d.gs=ECO.gs;if(ECO.st2)d.st2=ECO.st2;if(ECO.adm)d.adm=ECO.adm;if(ECO.st2ts)d.st2ts=ECO.st2ts;if(ECO.rk)d.rk=ECO.rk;if(ECO.gat)d.gat=ECO.gat;if(ECO.bld)d.bld=ECO.bld;if(ECO.bx)d.bx=ECO.bx;if(ECO.tc)d.tc=ECO.tc;if(ECO.mh)d.mh=ECO.mh;if(ECO.wx)d.wx=ECO.wx;
    const sig=JSON.stringify([ECO.coins,ECO.own.length,ECO.eq,ECO.cust,ECO.av,ECO.wh,ECO.tmp,ECO.qs,ECO.gs,ECO.st2,ECO.adm,ECO.st2ts,ECO.rk,ECO.mh,ECO.wx,ECO.gat,ECO.bld,ECO.bx,ECO.tc]);
    if(sig!==ECO._sig){ECO._sig=sig;db.doc('inventory/'+uid).set(d,{merge:true}).catch(e=>{ECO._sig='';console.warn('inventory save failed',e);if(!ecoSave.w){ecoSave.w=1;say('Could not save your items online')}})}
    const ps=JSON.stringify([ECO.eq.title,(ECO.st2&&ECO.st2.wins)||0,(ECO.st2&&ECO.st2.losses)||0]);
    const bs=ECO.eq.badge||'bnone';if(bs!==ECO._bs&&!ECO._bsf){ECO._bs=bs;db.doc('profiles/'+uid).set({bd:bs},{merge:true}).catch(()=>{ECO._bsf=1})}
    if(ps!==ECO._ps){ECO._ps=ps;db.doc('profiles/'+uid).set({ti:ECO.eq.title,w:(ECO.st2&&ECO.st2.wins)||0,l:(ECO.st2&&ECO.st2.losses)||0,name:prof.name,id:prof.id},{merge:true}).catch(()=>{ECO._ps=''})}};
  {const w=Math.max(0,(ecoSave.last||0)+5000-Date.now()),run=()=>{ecoSave.last=Date.now();go()};if(now===2||(now&&!w))run();else ecoT=setTimeout(run,now?w:Math.max(w,10000))}}
async function ecoPull(){if(!prof||!db||!uid)return;try{const s=await db.doc('inventory/'+uid).get();
  if(s.exists){const r=s.data();
    if(Array.isArray(r.own))ECO.own=[...new Set([...ECO.own,...r.own.filter(x=>typeof x==='string')])];// gifts from the owner
    if((r.t||0)>(ECO.t||0)){if(typeof r.coins==='number')ECO.coins=r.coins;if(r.eq)Object.assign(ECO.eq,r.eq);if(r.cust)ECO.cust=r.cust;if(r.av)ECO.av=r.av;if(r.wh)ECO.wh=r.wh;if(r.tmp)ECO.tmp=r.tmp;if(r.qs)ECO.qs=r.qs;if(r.rk)ECO.rk=r.rk;if(r.mh)ECO.mh=r.mh;if(r.wx)ECO.wx=r.wx;if(r.gat)ECO.gat=Math.max(ECO.gat||0,r.gat)}
    if(r.adm&&r.adm>(ECO.adm||0)&&typeof r.coins==='number'){ECO.coins=r.coins;ECO.adm=r.adm}
    if(r.st2){ECO.st2=ECO.st2||{};for(const k in r.st2)ECO.st2[k]=Math.max(ECO.st2[k]||0,r.st2[k]||0)}
    if(r.st2set&&(r.st2ts||0)>(ECO.st2ts||0)){ECO.st2=ECO.st2||{};for(const k in r.st2set)ECO.st2[k]=r.st2set[k];ECO.st2ts=r.st2ts}
    if(Array.isArray(r.gifts)){ECO.gs=ECO.gs||[];r.gifts.forEach(g=>{if(g&&g.i&&!ECO.gs.includes(g.i)){ECO.gs.push(g.i);ECO.coins+=(+g.a)||0;if(g.s&&ST2K.includes(g.s)){ECO.st2=ECO.st2||{};ECO.st2[g.s]=Math.max(0,Math.floor(+g.v)||0)}if(ECO.gs.length>300)ECO.gs.shift()}})}}
  if(prof.id===1){ECO.coins=99999999999;ECO.own=[].concat(...Object.values(CATS).map(c=>Object.keys(c)))}
  autoUnlock();ecoSave(1);$('cn').textContent=ECO.coins;applySkin()}catch(e){console.warn('inventory load failed',e)}}
function coin(k){const n=(COIN[k]||0)*(DBL?2:1);if(!n)return;ECO.coins+=n;if(prof&&prof.id===1)ECO.coins=99999999999;$('cn').textContent=ECO.coins;const e=document.createElement('span');e.className='cgain';e.textContent='+'+n;$('coins').appendChild(e);setTimeout(()=>e.remove(),1200);ecoSave()}
function applySkin(){if(!ball)return;const id=ECO.eq.ball,s=SKNS[id]||SKNS.classic,fx=SKFX[id]||{};BANIM=null;
  if(fx.anim){const cv=document.createElement('canvas');cv.width=cv.height=256;BANIM={cv,g:cv.getContext('2d'),tx:new THREE.CanvasTexture(cv),t:0,id,n:0};ball.material.map=BANIM.tx;drawBall(0)}
  else ball.material.map=tex(256,256,(g,w,h)=>{g.fillStyle=s[2];g.fillRect(0,0,w,h);g.strokeStyle=s[3];g.lineWidth=5;g.beginPath();g.moveTo(0,h/2);g.lineTo(w,h/2);g.moveTo(w/2,0);g.lineTo(w/2,h);g.stroke();g.beginPath();g.arc(0,h/2,h/2,-1.2,1.2);g.arc(w,h/2,h/2,Math.PI-1.2,Math.PI+1.2);g.stroke()});
  ball.material.metalness=(id==='gold'||id==='genesis')?.7:0;ball.material.needsUpdate=true}
$('hud').insertAdjacentHTML('beforeend','<div id="coins">🪙 <b id="cn">0</b></div>');
document.body.insertAdjacentHTML('beforeend','<div id="invs" class="screen hide"><div class="card wide"><h1>Inventory and Shop</h1><p class="sub">🪙 <b id="ic">0</b> coins</p><div class="tabs"><button data-c="cel" class="on">Celebrations</button><button data-c="eff">Goal effects</button><button data-c="ball">Basketballs</button><button data-c="title">Titles</button><button data-c="badge">Badges</button></div><div id="items"></div><p class="help">Earn coins: shot +5 · perfect +5 · block +8 · ankle break +10 · win +50</p><button id="iback">Back</button></div></div>');
function nameOf(id){for(const c in CATS)if(CATS[c][id])return CATS[c][id][0];return id}
function autoUnlock(){const adm=prof&&prof.id===1;if(prof&&prof.id===5&&!ECO.own.includes('huss'))ECO.own.push('huss');if(prof&&prof.id===542&&!ECO.own.includes('love2'))ECO.own.push('love2');if(prof&&(prof.id===1||(ISLAID&&prof.id===ISLAID))){['promise','t_922'].forEach(id=>{if(!ECO.own.includes(id))ECO.own.push(id)})}if(!adm)ECO.own=ECO.own.filter(id=>!(META[id]&&(META[id].owner||(META[id].only&&META[id].only!==(prof&&prof.id))||(META[id].twin&&!(prof&&(prof.id===1||(ISLAID&&prof.id===ISLAID)))))));
  const all=[];for(const c in CATS)for(const id in CATS[c]){const m=META[id]||{};if(c!=='title'&&c!=='badge'&&!m.lock&&!m.owner&&CATS[c][id][1]>0)all.push(id)}
  if(all.every(i=>ECO.own.includes(i))&&!ECO.own.includes('cursed')){ECO.own.push('cursed');ecoSave(1);try{say('Cursed Energy unlocked!')}catch(e){}}
  for(const c in CATS)if(!isOwned(ECO.eq[c]))ECO.eq[c]=Object.keys(CATS[c])[0]}
function renderInv(){autoUnlock();$('ic').textContent=ECO.coins;document.querySelectorAll('#invs .tabs button').forEach(b=>b.classList.toggle('on',b.dataset.c===itab));const w=$('items'),adm=prof&&prof.id===1;w.textContent='';
  for(const id in CATS[itab]){const v=CATS[itab][id],m=META[id]||{};if((m.owner&&!adm)||(m.only&&!adm&&!(prof&&prof.id===m.only))||(m.twin&&!adm&&!(prof&&(prof.id===1||(ISLAID&&prof.id===ISLAID)))))continue;
    const own=isOwned(id),on=ECO.eq[itab]===id,d=document.createElement('div'),n=document.createElement('b'),btn=document.createElement('button'),need=(m.req||[]).filter(r=>!ECO.own.includes(r)),sn=m.shots&&((prof&&prof.made)||0)<m.shots?m.shots:0;
    d.className='item'+(on?' eq':'');n.textContent=v[0];d.append(n);
    const note=(own&&!ECO.own.includes(id)&&ECO.tmp&&ECO.tmp[id]>nowS()?'Expires in '+Math.ceil((ECO.tmp[id]-nowS())/864e5)+' day(s)':'')||(own?'':m.lock)||(need.length||sn?'Requires: '+[...need.map(nameOf),...(sn?[sn+' shots (you have '+((prof&&prof.made)||0)+')']:[])].join(', '):'')||((itab==='eff'||itab==='badge')&&v[2])||'';if(note){const nt=document.createElement('small');nt.textContent=note;d.append(nt)}
    if(itab==='ball'){const sw=document.createElement('i');sw.className='sw';sw.style.background=`radial-gradient(circle at 35% 30%,${v[3]},${v[2]} 60%)`;d.append(sw)}
    const locked=!own&&(m.lock||need.length||sn);btn.textContent=on?'Equipped':own?'Equip':locked?'Locked':(typeof swFree==='function'&&swFree(id)?'Free · 🟢 Swish':'Buy · '+v[1]+' 🪙');btn.disabled=on||!!locked;if(!own&&!locked&&!(typeof swFree==='function'&&swFree(id))&&ECO.coins<v[1])btn.classList.add('ghost');
    btn.onclick=()=>{if(!own){const pr=(typeof swFree==='function'&&swFree(id))?0:v[1];if(ECO.coins<pr)return;ECO.coins-=pr;ECO.own.push(id)}ECO.eq[itab]=id;$('cn').textContent=ECO.coins;autoUnlock();ecoSave(1);applySkin();renderInv()};d.append(btn);
    if(itab==='ball'&&on&&m.custom){const cu=ECO.cust||(ECO.cust={a:'#7affc8',b:'#9a6bff'}),row=document.createElement('div');row.className='cust';['a','b'].forEach(k=>{const inp=document.createElement('input');inp.type='color';inp.value=cu[k];inp.oninput=()=>{cu[k]=inp.value;ecoSave()};row.append(inp)});d.append(row)}
    w.appendChild(d)}}
document.querySelectorAll('#invs .tabs button').forEach(b=>b.onclick=()=>{itab=b.dataset.c;renderInv()});
$('invb').onclick=()=>{renderInv();show('invs')};$('iback').onclick=()=>show('menu');
$('bot').insertAdjacentHTML('afterend','<div class="seg" id="diff">'+['Easy','Medium','Hard','Pro','Elite','Legend'].map((n,i)=>`<button data-d="${i}">${n}</button>`).join('')+'</div>');
const syncDiff=()=>document.querySelectorAll('#diff button').forEach(b=>b.classList.toggle('on',+b.dataset.d===set.diff));
document.querySelectorAll('#diff button').forEach(b=>b.onclick=()=>{set.diff=+b.dataset.d;save();syncDiff()});syncDiff();
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`.seg{display:flex;gap:6px}.seg button{flex:1;padding:8px 0;font-size:13px;background:transparent;border:1px solid #ffffff2a;color:#ccd}.seg button.on{background:#d9611a;border-color:#d9611a;color:#fff}
#items{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-height:46vh;overflow:auto}.item{background:#0d0d12;border:1px solid #ffffff14;border-radius:12px;padding:12px 8px;display:flex;flex-direction:column;align-items:center;gap:8px}.item.eq{border-color:#ff7a2a}.item b{font-size:14px}.item button{width:100%;padding:8px 4px;font-size:13px}.item button:disabled{opacity:.6;cursor:default}.sw{width:34px;height:34px;border-radius:50%;display:block}
#coins{position:absolute;top:22px;left:22px;font-size:20px;font-weight:800;background:#000a;padding:6px 14px;border-radius:999px;color:#ffd23a}#coins b{color:#fff}.cgain{position:absolute;left:100%;margin-left:8px;color:#3dff7a;animation:cg 1.1s ease-out forwards}@keyframes cg{to{opacity:0;transform:translateY(-22px)}}
#meter::after{height:10%}`}));
SCR.push('invs');ecoLoad();
// ===== ADMIN (account #1 only) + BANS =====
// The game only SHOWS the console to account #1, but the real lock is in the database rules: only the uid stored at
// /admin (Realtime Database) and the Firestore user whose id is 1 can write commands, bans or effects.
// Effects (freeze, disabled actions, accuracy, fly) live in fx/<uid>; the rules also enforce freeze/shots/jump/steals/blocks.
let ADM2=false,ISLAID=0;const isAdmin=()=>!!prof&&(prof.id===1||ADM2||OWNRT),isOwner=()=>!!prof&&(prof.id===1||OWNRT);let conOpen=false,cmdRef=null,fxRef=null,lastCmd=0;
const isFrozen=()=>ADM.frzUntil===-1||nowS()<ADM.frzUntil;
const nameBanned=async n=>{try{return(await db.doc('bans/'+em(n)).get()).exists}catch(e){return false}};
function banScreen(){try{if(running)stopLoop();if(NET)netClose();inQ=false;cancelJoin();unwatchStats();unqueue();stopAdm()}catch(e){}
  try{if(rtdb&&uid)rtdb.ref('presence/'+uid).remove().catch(()=>{})}catch(e){}
  $('pause').classList.add('hide');
  if(!$('banned'))document.body.insertAdjacentHTML('beforeend','<div id="banned" style="position:fixed;inset:0;z-index:99999;background:#120000;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;font-family:system-ui,sans-serif;padding:24px"><div style="font-size:64px">🚫</div><h1 style="color:#ff4a4a;font-size:44px;margin:0">You are banned</h1><p style="color:#c99;max-width:420px">An admin banned this account from 54’s Hoops.</p><button id="bout" class="ghost">Log out</button></div>');
  $('banned').classList.remove('hide');$('bout').onclick=()=>{$('banned').classList.add('hide');$('out').click()}}
document.body.insertAdjacentHTML('beforeend','<div id="con" class="hide"><div id="conh"><i id="conic">🛡️</i><b>ADMIN MENU</b><button id="conx" class="ghost">✕</button></div><div id="conu"></div><div id="conlog"></div><div id="conbar"><input id="conin" placeholder="/help" autocomplete="off" spellcheck="false"><button id="conSend">➤</button></div></div>');
$('conSend').onclick=()=>$('conin').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter'}));
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'#con{position:fixed;right:12px;top:12px;bottom:12px;width:min(340px,92vw);z-index:30;display:flex;flex-direction:column;background:#0a0710ee;backdrop-filter:blur(10px);border:1px solid #ff7a2a;border-radius:14px;padding:10px;font:13px ui-monospace,monospace}#con.hide{display:none!important}#conh{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;color:#ff9a4a;letter-spacing:2px}#conx{width:34px;padding:4px;font-size:14px}#conu{max-height:34vh;overflow:auto;display:flex;flex-direction:column;gap:4px;margin-bottom:8px}#conlog{flex:1;overflow:auto;color:#9f9;white-space:pre-wrap;margin-bottom:6px}#conlog .bad{color:#ff7b7b}#conin{width:100%;background:#000;color:#fff;border:1px solid #ffffff30;font:inherit;padding:8px;border-radius:6px}.cu{display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:8px;background:#ffffff0d;cursor:pointer;font:13px system-ui}.cu:hover{background:#ffffff22}.cu span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cu em{font-style:normal;color:#99a;font-size:11px}.dot{width:9px;height:9px;border-radius:50%;background:#555}.dot.menu,.dot.queue{background:#3dff7a}.dot.ingame{background:#ff9a2a}'}));
function conLog(m,bad){lastLog=m;const d=document.createElement('div');if(bad)d.className='bad';d.textContent=m;$('conlog').appendChild(d);$('conlog').scrollTop=1e9}
// the admin menu is a side panel: it never freezes the game, closes with X / Esc / `, and lists every user
function toggleCon(on){if(on&&!(isAdmin()||ISMOD))return;conShown=!!on;$('con').classList.toggle('hide',!on);
  if(on){try{document.exitPointerLock()}catch(e){}if(!$('conlog').childNodes.length)conLog('Admin menu. Click a user, or type /help');loadUsers();setTimeout(()=>$('conin').focus(),30)}
  else{$('conin').blur();conOpen=false;if(running&&!paused)lock()}}
$('conx').onclick=()=>toggleCon(false);
$('conin').onfocus=()=>{conOpen=true;keys={}};$('conin').onblur=()=>{conOpen=false};
async function loadUsers(){const box=$('conu');if(!db||!rtdb)return;
  try{const[us,pr]=await Promise.all([db.collection(isAdmin()?'users':'profiles').limit(300).get(),rtdb.ref('presence').once('value')]),on=pr.val()||{},rows=[];
    us.forEach(d=>{const v=d.data(),s=on[d.id]?(on[d.id].s==='bot'?'in game':on[d.id].s):'offline';rows.push({n:v.name||'?',i:v.id||0,s,u:d.id});nuSet(v.name,d.id)});
    rows.sort((a,b)=>(a.s==='offline')-(b.s==='offline')||a.i-b.i);box.textContent='';
    rows.forEach(r=>{const d=document.createElement('div'),dot=document.createElement('i'),nm=document.createElement('span'),st=document.createElement('em');d.className='cu';dot.className='dot '+r.s.replace(' ','');nm.textContent='#'+r.i+'  '+r.n;st.textContent=r.s;d.append(dot,nm,st);
      d.onclick=()=>{const v=$('conin').value.trim();$('conin').value=(v&&/^\/\S+(\s+(shots|jump|steals|blocks|dribble|all|[\d.]+|off))?$/.test(v)?v+' ':'/status ')+r.n;$('conin').focus()};d.ondblclick=()=>openProfile(r.u);box.appendChild(d)})}
  catch(e){box.textContent='Could not load users (check Firestore rules)'}}
setInterval(()=>{if(conShown)loadUsers()},90000);
$('conin').onkeydown=e=>{e.stopPropagation();if(e.code==='Enter'){const v=$('conin').value;$('conin').value='';if(v.trim()){conLog('> '+v);runCmd(v).catch(err=>conLog('Error: '+err.message,1))}}else if(e.code==='Escape'||e.code==='Backquote'){e.preventDefault();toggleCon(false)}};
function adminInit(){$('conb').classList.toggle('hide',!(isAdmin()||ISMOD));{const hb=document.querySelector('#conh b');if(hb)hb.textContent=isOwner()?'👑 OWNER PANEL':(isAdmin()?'ADMIN MENU':'MOD MENU');$('con').classList.toggle('own',isOwner());$('conb').classList.toggle('own',isOwner());$('conb').textContent=isOwner()?'👑 Owner panel':(isAdmin()?'Admin console':'Mod tools')}$('conb').onclick=()=>toggleCon(true);if(!(isAdmin()||ISMOD))toggleCon(false);
  if(isAdmin()&&rtdb&&uid)rtdb.ref('admin').once('value').then(s=>{if(s.val()!==uid)conLog('SETUP NEEDED: in Firebase > Realtime Database add a node  admin  with the value  '+uid+'  . Until then the database refuses admin commands. (/whoami shows this again)',1)}).catch(()=>{})}
// find an account by name: exact name first, then any capitalisation
async function findUid(n){if(!n)throw new Error('Missing username');if(n.toLowerCase()==='me'||(prof&&n.toLowerCase()===String(prof.name).toLowerCase()))return uid;
  const cu=NAMEUID[String(n).toLowerCase()];if(cu==='?')throw new Error('More than one player is called '+n+'. Use their number instead, like #12');if(cu)return cu;
  {const dr=await dirFind(n);if(dr)return dr;if(/^#\d+$/.test(String(n).trim()))throw new Error('No player '+n+' in the player list (run /syncdir once to fill it)')}
  let q=await withTO(db.collection('profiles').where('name','==',n).limit(1).get(),10000,'Finding '+n);if(!q.empty)return q.docs[0].id;
  q=await withTO(db.collection(isAdmin()?'users':'profiles').limit(300).get(),15000,'Finding '+n);let hit=null;q.forEach(d=>{if(!hit&&em(String(d.data().name||''))===em(n))hit=d.id});
  if(!hit)throw new Error('No account named '+n);return hit}
// the online match a player is in (admins may read every match)
async function matchOf(t){const s=await rtdb.ref('matches').once('value');let r=null;
  s.forEach(c=>{const p=(c.val()||{}).players||{};if(p.host===t||p.guest===t)r={id:c.key,host:p.host,guest:p.guest}});return r}
const FXK={shot:'shots',shots:'shots',jump:'jump',jumps:'jump',steal:'steals',steals:'steals',block:'blocks',blocks:'blocks',dribble:'dribble',dribbles:'dribble'};
const ALLK=['shots','jump','steals','blocks','dribble'];
const setFx=(t,patch)=>rtdb.ref('fx/'+t).update(Object.assign({t:TS()},patch));
const fxOf=async t=>(await rtdb.ref('fx/'+t).once('value')).val()||{};
const HELP=['/freeze <user> [secs]   /unfreeze <user>','/ban <user>   /unban <user>','/win [user]   /cancelgame [user]   (ends that user\'s online match, or your bot game)','/accuracy <user> <0-100|off>   (their shots go in that % of the time)','/disable <shots|jump|steals|blocks|dribble|all> <user>   /enable <same> <user>','/fly <user>   /unfly <user>   /status <user>   /clear <user>   /whoami','/announce <text|clear>   /doublecoins <on|off>','/give <user|all> <item id>   /setcoins <user|all> <n>   /addcoins <user|all> <n>   /items','/setstat <user> <stat> <n>   /white <user> [secs]   /unwhite <user>   /logout <user>   /setpw <user> <new>','Stat names for /setstat: wins  losses  pts (points)  t3m (3PT made)  t3a (3PT attempts)  fgm (shots made)  att (shot attempts)  layups  dunks  steals  made  perfects  blocks  ankles','/diag   (tests the database connection and shows exact errors)','/frost <user|all|#id> <n>   (give Frost, negative takes it away)','/take <user|all|#id> <item id|all>   (removes a cosmetic, or all of them)','/commandlog [count]   (owner: every command anyone ran, with time, name and number)','/viewip <user|#id>   /viewiplogs   (owner only)','/testinvite <user>   /testremove <user>   /testers   /bugs   (owner: test server)','/resetwheel <user|all|#id|me>   (gives a fresh daily wheel spin)','/syncdir   (owner: copy every account into the fast player list, run once)','Tip: any <user> can also be a player number like #12','/admin <user>   /unadmin <user>   (owner only)','/setisla <user>   (owner only, links the \'owner + Isla\' content)','/bind <key> </command>   /bind </command> (then press a key)   /unbind <key>   /binds   /mod <user>   /unmod <user>   /warn <user> <text>'];
// Firebase never rejects a write it can't send (it keeps retrying), so a stuck request used to leave buttons on "Running..." forever.
// Every admin command and profile load now gives up after a while with a readable reason.
function withTO(p,ms,what){let tm;return Promise.race([Promise.resolve(p),new Promise((_,bad)=>{tm=setTimeout(()=>{const e=new Error((what||'Request')+' timed out: Firebase did not answer in '+Math.round(ms/1000)+'s. Usually the daily free Firestore quota is used up (Firebase console > Firestore > Usage) or this network blocks Firestore. It may still go through later.');e.name='TimeoutError';bad(e)},ms)})]).finally(()=>clearTimeout(tm))}
function runCmd(line){const c=String(line||'').trim().split(/\s+/)[0]||'command';return withTO(runCmd0(line),/\ball\b/i.test(line)?60000:20000,c)}
async function runCmd0(line){if(!isAdmin()){if(ISMOD)return modCmd(line);return}const w=line.trim().replace(/^\//,'').split(/\s+/),c=(w.shift()||'').toLowerCase();
  const name=a=>a.filter(x=>!['for','on','to'].includes(x.toLowerCase()))[0];
  if(await extraCmd(c,w))return;
  if(c==='addcoins'||c==='give'||c==='setcoins'||c==='frost'||c==='resetwheel'||c==='take')return giftOp(c,w);
  if(c==='items'){for(const k in CATS)conLog(k+': '+Object.keys(CATS[k]).join(', '));return}
  if(c==='give'){const n=w[0],id=(w[1]||'').toLowerCase();if(!ITEM(id))throw new Error('Unknown item. /items lists the ids');const t=await findUid(n);
    if(t===uid){if(!ECO.own.includes(id))ECO.own.push(id);ecoSave(1);return conLog('given to you')}
    await db.doc('inventory/'+t).set({own:firebase.firestore.FieldValue.arrayUnion(id)},{merge:true});return conLog('gave '+id+' to '+n+' (they get it next time the game loads)')}
  if(c==='setcoins'){const n=w[0],v=Math.max(0,Math.floor(+w[1]));if(!isFinite(v)||w[1]===undefined)throw new Error('Usage: /setcoins <user> <n>');const t=await findUid(n);if(t===uid)throw new Error('Your coins are unlimited');
    await db.doc('inventory/'+t).set({coins:v,adm:Date.now()},{merge:true});return conLog(n+' now has '+v+' coins (applies when they next load)')}
  if(c==='announce'){const tx=w.join(' ');if(!tx)throw new Error('Usage: /announce <text|clear>');await rtdb.ref('meta/announce').set(tx==='clear'?null:{text:tx.slice(0,600),t:TS()});if(tx!=='clear')await rtdb.ref('ann').push({x:tx.slice(0,600),t:TS(),n:myName().slice(0,20)}).catch(e=>conLog('⚠ Not added to the News channel: '+(e.code||e.message),1));return conLog(tx==='clear'?'Announcement cleared':'Announcement sent')}
  if(c==='doublecoins'){const on=(w[0]||'').toLowerCase()==='on';await rtdb.ref('meta/dbl').set(on?1:null);return conLog(on?'2x coins is ON for everyone':'2x coins ended')}
  if(c==='help')return HELP.forEach(h=>conLog(h));
  if(c==='whoami')return conLog('uid '+uid+'  ·  account #'+prof.id+'  ·  '+prof.name);
  if(c==='win'||c==='cancelgame'||c==='cancel'){const n=w[0],t=n?await findUid(n):uid,m=await matchOf(t),win=c==='win';
    if(m){await rtdb.ref('matches/'+m.id+'/end').set({w:win?t:'',t:TS()});return conLog(win?(n||'You')+' won the match':'Match cancelled')}
    if(t===uid&&running&&!NET){endGame(win,win?'Admin victory':'The game was cancelled by an admin',!win);return conLog(win?'Game won':'Game cancelled')}
    throw new Error(n?n+' is not in an online match':'You are not in a match')}
  if(c==='ban'||c==='unban'){const n=w[0],t=await findUid(n);if(t===uid)throw new Error("You can't ban yourself");
    if(c==='ban'){const d={name:n,t:Date.now()};await rtdb.ref('bans/'+t).set({t:TS(),n:String(n).slice(0,20)});const fsw=e=>conLog('⚠ Firestore part of the ban failed ('+(e.code||e.message)+'). The live ban still applies; run /ban again later to finish it.',1);db.doc('bans/'+t).set(d).catch(fsw);db.doc('bans/'+em(n)).set(d).catch(()=>{});try{banLn(t,d)}catch(e){}
      const m=await matchOf(t);if(m)await rtdb.ref('matches/'+m.id+'/end').set({w:m.host===t?m.guest:m.host,t:TS()}).catch(()=>{});
      await rtdb.ref('cmds/'+t).set({c:'ban',t:TS()});rtdb.ref('queue/'+t).remove().catch(()=>{});rtdb.ref('presence/'+t).remove().catch(()=>{});
      return conLog(n+' is banned (use /unban '+n+' to undo)')}
    await rtdb.ref('bans/'+t).remove();db.doc('bans/'+t).delete().catch(e=>conLog('⚠ Firestore part of the unban failed ('+(e.code||e.message)+'): run /unban again later',1));db.doc('bans/'+em(n)).delete().catch(()=>{});try{banLn(t,null)}catch(e){}return conLog(n+' is unbanned')}
  if(c==='freeze'||c==='unfreeze'){const n=w[0],t=await findUid(n),s=+w[1]||0;
    await setFx(t,{frz:c==='unfreeze'?0:(s>0?nowS()+Math.round(s*1000):-1)});return conLog(c==='freeze'?n+' frozen'+(s>0?' for '+s+'s':''):n+' unfrozen')}
  if(c==='disable'||c==='enable'){const k=(w[0]||'').toLowerCase(),keys=k==='all'?ALLK:FXK[k]?[FXK[k]]:null;if(!keys)throw new Error('Use shots, jump, steals, blocks, dribble or all');
    const n=name(w.slice(1)),t=await findUid(n),p={};keys.forEach(x=>p[x]=c==='disable'?1:0);await setFx(t,p);return conLog(c+'d '+keys.join(', ')+' for '+n)}
  if(c==='accuracy'||c==='acc'){const num=w.find(x=>/^\d+(\.\d+)?%?$/.test(x)||x.toLowerCase()==='off'),n=name(w.filter(x=>x!==num));if(num===undefined)throw new Error('Usage: /accuracy <user> <0-100|off>');
    const t=await findUid(n),v=num.toLowerCase()==='off'?-1:parseFloat(num);if(v>100)throw new Error('Accuracy is 0 to 100');await setFx(t,{acc:v});return conLog(v<0?n+' accuracy back to normal':n+' shoots '+v+'%')}
  if(c==='unfly'){const n=w[0],t=await findUid(n);await setFx(t,{fly:0});return conLog('fly off for '+n)}
  if(c==='fly'){const n=w[0],t=await findUid(n),f=await fxOf(t);await setFx(t,{fly:f.fly===1?0:1});return conLog('fly toggled for '+n)}
  if(c==='clear'){const n=w[0],t=await findUid(n);await rtdb.ref('fx/'+t).remove();return conLog('all effects cleared for '+n)}
  if(c==='status'){const n=w[0],t=await findUid(n),f=await fxOf(t),on=ALLK.filter(k=>f[k]===1);
    return conLog(n+': '+(f.frz===-1||f.frz>nowS()?'FROZEN · ':'')+(on.length?'disabled '+on.join(', ')+' · ':'')+(f.acc>=0?'accuracy '+f.acc+'% · ':'')+(f.fly===1?'flying · ':'')+(f.t?'':'no effects'))}
  throw new Error('Unknown command. Type /help')}
function applyCmd(v){const c=v.c;
  if(c==='ban')banScreen();
  else if(c==='win'||c==='lose'||c==='cancel'){ADMEND=1;try{if(!running)return;if(c==='win')endGame(true,'Admin decided this match');else if(c==='lose')endGame(false,'Admin decided this match');else endGame(false,'Game cancelled by an admin',1)}finally{ADMEND=0}}
  else if(c==='white')whiteOut(+v.a||10);
  else if(c==='unwhite')whiteOut(-1);
  else if(c==='logout'){toast('An admin logged you out');$('bout').click()}
    else if(c==='warn')showWarn(String(v.m||'').slice(0,200));
  else if(c==='gift'){let g=null;try{g=JSON.parse(v.m)}catch(e){}recvGift(g)}
  else if(c==='mfreeze'){if(+v.a>0){ADM.frzUntil=nowS()+Math.min(15,+v.a)*1000;ADM.modFrz=1;say('A moderator froze you')}else if(ADM.modFrz){ADM.frzUntil=0;ADM.modFrz=0}}}
function applyFx(v){v=v||{};const before=JSON.stringify([ADM.frzUntil,ADM.dis,ADM.acc,ADM.fly]);
  ADM.frzUntil=typeof v.frz==='number'?v.frz:0;ALLK.forEach(k=>ADM.dis[k]=v[k]===1?1:0);ADM.acc=typeof v.acc==='number'?v.acc:-1;ADM.fly=v.fly===1;
  if(!ADM.first&&JSON.stringify([ADM.frzUntil,ADM.dis,ADM.acc,ADM.fly])!==before)say('An admin changed your effects');ADM.first=0}
function stopAdm(){try{cmdRef&&cmdRef.off();fxRef&&fxRef.off()}catch(e){}cmdRef=fxRef=null;ADM.frzUntil=0;ADM.fly=false;ADM.acc=-1;ALLK.forEach(k=>ADM.dis[k]=0)}
function listenCmds(){if(!rtdb||!uid)return;stopAdm();ADM.first=1;
  cmdRef=rtdb.ref('cmds/'+uid);cmdRef.on('value',x=>{const v=x.val();if(!v||!v.t||nowS()-v.t>20000||v.t<=lastCmd)return;lastCmd=v.t;applyCmd(v)},()=>{});
  fxRef=rtdb.ref('fx/'+uid);fxRef.on('value',x=>applyFx(x.val()),()=>{});rtdb.ref('mods/'+uid).on('value',x=>{ISMOD=x.val()===true;adminInit()},()=>{});rtdb.ref('admins/'+uid).on('value',x=>{ADM2=x.val()===true;adminInit()},()=>{});rtdb.ref('meta/isla').on('value',x=>{ISLAID=+x.val()||0},()=>{});pwWatch()}
// announcements, 2x coins and forced reload after an update (Realtime Database: meta/*)
document.body.insertAdjacentHTML('beforeend','<div id="ann" class="hide"><span>ANNOUNCEMENT</span><b id="annt"></b></div><div id="reload" class="hide"><div class="card"><div class="ri">🔄</div><h1>Please reload</h1><p class="sub">The game has updated. Reload the page to keep playing.</p><button id="rl">⟳ Reload now</button></div></div>');
$('rl').onclick=()=>location.reload();
function showReload(){try{if(running)stopLoop();if(NET)netClose();inQ=false;cancelJoin();unwatchStats();unqueue()}catch(e){}$('reload').classList.remove('hide')}
function startMeta(){if(!rtdb||startMeta.on)return;startMeta.on=1;
  rtdb.ref('meta').on('value',s=>{const m=s.val()||{};DBL=!!m.dbl;
    if(m.announce&&m.announce.text){$('annt').textContent=m.announce.text;$('ann').dataset.t=String(m.announce.t||'1');$('ann').classList.toggle('hide',typeof ANNX!=='undefined'&&ANNX===$('ann').dataset.t)}else $('ann').classList.add('hide');
    if((+m.ver||0)>VER)showReload();else if(isAdmin()&&(+m.ver||0)<VER)rtdb.ref('meta/ver').set(VER).catch(()=>{})},()=>{})}
if(auth)auth.onAuthStateChanged(u=>{if(u)startMeta()});

// ===== LOGIN / MENU =====
const em=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'')+'@54hoops.app';
const msg=e=>({
  'auth/weak-password':'Password must be at least 6 characters.',
  'auth/email-already-in-use':'That username is taken.',
  'auth/invalid-email':'Enter a username with letters or numbers.',
  'auth/missing-password':'Enter a password.',
  'auth/invalid-credential':'Wrong username or password.',
  'auth/user-not-found':'Wrong username or password.',
  'auth/wrong-password':'Wrong username or password.',
  'auth/too-many-requests':'Too many tries. Wait a bit and try again.',
  'auth/network-request-failed':'Network problem. Check your connection.',
  'auth/operation-not-allowed':'Email/password sign-in is turned off in Firebase (Authentication > Sign-in method).',
  'permission-denied':'The database refused creating your profile. The Firestore rules for counters/users need updating.',
  'unavailable':'The database is unreachable right now. Try again.','resource-exhausted':'The game database hit its free daily limit. Your login still works and your profile finishes setting up on its own.'
}[e.code]||('Something went wrong ('+(e.code||e.message||'error')+'). Try again.'));
async function makeProfile(u,n){// idempotent: safe to call twice, never hands out two ids
  await db.runTransaction(async t=>{const ur=db.doc('users/'+u),us=await t.get(ur);if(us.exists)return;const r=db.doc('counters/users'),s=await t.get(r),k=(s.exists?s.data().n:0)+1;
    t.set(r,{n:k});t.set(ur,{id:k,name:n,ankles:0,made:0,perfects:0,blocks:0})})}
async function register(n,p){const email=em(n);if(!/[a-z0-9]/i.test(n))throw{code:'auth/invalid-email'};
  try{await auth.signOut()}catch(e){}// start clean: a leftover guest session must not interfere
  let cred;
  try{cred=await auth.createUserWithEmailAndPassword(email,p)}
  catch(e){if(e.code!=='auth/email-already-in-use')throw e;
    // maybe an earlier try created the login but not the profile: finish that sign-up if the password matches
    try{cred=await auth.signInWithEmailAndPassword(email,p)}catch(e2){throw e}
    const x=await db.doc('users/'+cred.user.uid).get();if(x.exists)throw e}
  try{await makeProfile(cred.user.uid,n)}catch(e){if(!['resource-exhausted','unavailable','deadline-exceeded'].includes(e.code))throw e}}
$('reg').onclick=async()=>{try{if(await nameBanned($('u').value)){banScreen();return}try{localStorage.setItem('hoops.nm',$('u').value.trim())}catch(e){}await register($('u').value.trim(),$('p').value)}catch(e){console.error(e);$('err').textContent=msg(e)}};
$('login').onclick=async()=>{try{if(await nameBanned($('u').value)){banScreen();return}await auth.signInWithEmailAndPassword(em($('u').value),$('p').value)}catch(e){console.error(e);$('err').textContent=msg(e)}};
$('guest').style.display='none';$('guest').onclick=()=>{};// guest play removed: everyone needs an account so bans and admin tools always work
$('out').onclick=()=>{prof=null;$('side').style.display='none';adminInit();stopAdm();inQ=false;cancelJoin();unwatchStats();stopHB();if(rtdb&&uid){rtdb.ref('presence/'+uid).remove().catch(()=>{});rtdb.ref('queue/'+uid).remove().catch(()=>{})}uid=null;auth&&auth.signOut();show('auth')};
if(auth)auth.onAuthStateChanged(async u=>{if(!u)return;uid=u.uid;if(u.isAnonymous){try{auth.signOut()}catch(e){}return}
  try{const bn=await db.doc('bans/'+uid).get();if(bn.exists){banScreen();return}}catch(e){}
  for(let i=0;i<6;i++){try{const s=await withTO(db.doc('users/'+uid).get(),8000,'Login');if(s.exists){prof=s.data();delete prof.cached;profSave();break}}catch(e){break}await new Promise(r=>setTimeout(r,500))}
  if(!prof){const c=profCached(uid);if(c&&c.id){prof=Object.assign(c,{cached:1});setTimeout(()=>toast('The database is over its daily limit: playing from your saved account. Admin tools still work.'),900);profRetry()}}
  if(!prof){const nm0=localStorage.getItem('hoops.nm')||(u.email||'player').split('@')[0];try{await makeProfile(uid,nm0);const s=await db.doc('users/'+uid).get();if(s.exists)prof=s.data()}catch(e){console.error(e)}
    if(!prof){prof={id:0,name:nm0,ankles:0,made:0,perfects:0,blocks:0,pending:true};setTimeout(()=>toast('The database is busy: your account is saved and finishes setting up automatically'),800);retryProfile()}}
  if(prof){$('who').textContent=`#${prof.id}  ${prof.name}`;ecoLoad();ecoPull();adminInit();listenCmds();syncLB();listenInvites();ensureProfile();ensureSocial();startPresence();show('menu')}});
function stat(k){coin(k);qprog(k);if(!prof)return;prof[k]++;const inc={[k]:firebase.firestore.FieldValue.increment(1)};db.doc('users/'+uid).update(inc).catch(()=>{});db.doc('leaderboard/'+uid).update(inc).catch(()=>{})}
$('stats').onclick=()=>{if(!prof){alert('Log in to track stats');return}
  $('grid').innerHTML=[['ankles','Ankles broken'],['made','Shots made'],['perfects','Perfect shots'],['blocks','Blocks']].map(([k,l])=>`<div><b>${prof[k]}</b><span>${l}</span></div>`).join('')+extraStats();show('statp')};
$('back').onclick=()=>show('menu');
// ===== LEADERBOARD =====
document.body.insertAdjacentHTML('beforeend','<div id="lb" class="screen hide"><div class="card wide"><h1>Leaderboard</h1><div class="tabs" id="lbt"><button data-s="made" class="on">Shots</button><button data-s="perfects">Perfects</button><button data-s="blocks">Blocks</button><button data-s="ankles">Ankles</button></div><div id="lbl"></div><button id="lbback">Back</button></div></div>');
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'#lbl{display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow:auto;text-align:left}.lbr{display:flex;gap:12px;align-items:center;background:#0d0d12;border-radius:10px;padding:10px 14px;font-size:15px;animation:rise .4s both}.lbr.me{border:1px solid #ff7a2a}.lbr i{font-style:normal;width:28px;color:#99a;font-weight:800}.lbr:nth-child(-n+3) i{color:#ffd23a}.lbr span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lbr b{color:#ff7a2a;font-size:18px}'}));
SCR.push('lb');let lbs='made';
// public copy of just the name + 4 stats, so the users collection can stay private
async function syncLB(){if(!prof||!db||!uid||prof.pending)return;const fk='hoops.lb.'+uid;if(localStorage.getItem(fk))return;try{const r=db.doc('leaderboard/'+uid);if(!(await r.get()).exists)await r.set({id:prof.id,name:prof.name,ankles:prof.ankles||0,made:prof.made||0,perfects:prof.perfects||0,blocks:prof.blocks||0});localStorage.setItem(fk,'1')}catch(e){}}
async function loadLB(){const box=$('lbl');box.textContent='Loading…';document.querySelectorAll('#lbt button').forEach(b=>b.classList.toggle('on',b.dataset.s===lbs));
  try{if(!db||!uid)throw 0;const q=await db.collection('leaderboard').orderBy(lbs,'desc').limit(20).get();box.textContent='';let r=0;
    q.forEach(d=>{const v=d.data();if(!(v[lbs]>0))return;const row=document.createElement('div'),a=document.createElement('i'),n=document.createElement('span'),c=document.createElement('b');
      row.className='lbr'+(d.id===uid?' me':'');nuSet(v.name,d.id);row.onclick=()=>openProfile(d.id);row.style.cursor='pointer';a.textContent=++r;n.textContent='#'+v.id+'  '+v.name;c.textContent=lbs==='elo'?rankOf(v.elo)[3]+' '+v.elo:v[lbs];row.append(a,n,c);box.appendChild(row)});
    if(!r)box.textContent='No scores yet. Be the first!'}catch(e){box.textContent='Leaderboard unavailable right now.'}}
document.querySelectorAll('#lbt button').forEach(b=>b.onclick=()=>{lbs=b.dataset.s;loadLB()});
$('lbb').onclick=()=>{show('lb');loadLB()};$('lbback').onclick=()=>show('menu');
$('bot').onclick=()=>startGame();

// ===== ONLINE QUEUE =====
const TS=()=>firebase.database.ServerValue.TIMESTAMP,rd=v=>Math.round(v*1e3)/1e3;
const myName=()=>(prof?String(prof.name):'Guest '+(uid||'').slice(0,3).toUpperCase()).slice(0,20)||'Player';
const BEAT=20000,LIVE=75000,DEAD=82000,dodge={};
let inQ=false,sw=[],SO=0,SG=0,QS=null,hbT=0,connected=false;
try{rtdb&&rtdb.ref('.info/connected').on('value',s=>{connected=!!s.val();if(!connected&&NET)NET.dropped=true},()=>{})}catch(e){}
function setPresence(id){if(!rtdb||!uid||id==='auth')return;const r=rtdb.ref('presence/'+uid);PCUR=id==='queue'?'queue':id===null?'bot':'menu';r.onDisconnect().remove();r.set({s:PCUR,t:TS()}).catch(()=>r.set({s:PCUR}).catch(()=>{}))}
const lastSeen=v=>v.hb||v.t||0;
function waiting(){const a=[],now=nowS();
  if(QS)QS.forEach(c=>{const v=c.val();if(v&&v.name&&typeof v.t==='number'&&!v.match&&(TESTB?(c.key===uid||v.inv==='TEST'):(!v.inv||c.key===uid))&&(c.key===uid||now-lastSeen(v)<LIVE))a.push({k:c.key,v})});
  return a.sort((x,y)=>x.v.t-y.v.t||(x.k<y.k?-1:1))}
function fetchName(k){if(NAMES[k]||NAMES['_'+k]||!db)return;NAMES['_'+k]=1;db.doc('profiles/'+k).get().then(x=>{if(x.exists&&x.data().name){NAMES[k]=x.data().name;renderQueue()}}).catch(()=>{})}
function renderQueue(){if(!QS)return;const w=waiting(),ul=$('qlist'),on=$('qon'),inq=new Set(w.map(e=>e.k)),keys=Object.keys(PRES);w.forEach(e=>{NAMES[e.k]=e.v.name;nuSet(e.v.name,e.k)});
  $('qs').textContent=keys.length+' online · '+w.length+' in queue · '+keys.filter(k=>PRES[k]==='bot').length+' playing';ul.textContent='';
  w.forEach(e=>{const li=document.createElement('li');li.textContent=e.k===uid?e.v.name+' (you)':e.v.name;if(e.k===uid)li.className='me';else{li.style.cursor='pointer';li.onclick=()=>openProfile(e.k)}ul.appendChild(li)});
  if(on){on.textContent='';keys.filter(k=>!inq.has(k)).forEach(k=>{fetchName(k);const li=document.createElement('li');li.textContent=(NAMES[k]||(k===uid?myName():'Guest '+k.slice(0,3).toUpperCase()))+(PRES[k]==='bot'?' · in game':'')+(k===uid?' (you)':'');if(k===uid)li.className='me';else{li.style.cursor='pointer';li.onclick=()=>openProfile(k)}on.appendChild(li)})}}
function sweep(){if(!QS)return;const now=nowS();QS.forEach(c=>{if(c.key!==uid&&now-lastSeen(c.val()||{})>DEAD)rtdb.ref('queue/'+c.key).remove().catch(()=>{})})}
function enqueue(inv){inv=inv||curInv;if(!rtdb||!uid)return;const r=rtdb.ref('queue/'+uid);r.onDisconnect().remove();if(!inv&&TESTB)inv='TEST';r.set(Object.assign({name:myName(),t:TS(),hb:TS()},(typeof AVQ==='function'?AVQ():{}),inv?{inv}:{},RKQ&&(!inv||inv==='TEST')?{rk:1,elo:Math.round(myRk().e)}:{})).catch(()=>{if(typeof AVQ==='function'&&AVQ().av&&!window.AVQNO){window.AVQNO=1;return enqueue(inv)}if(inv)toast('Private matches need the queue rule update');else if(RKQ){toast('Ranked was blocked by the database rules: add the queue rule from RULES.md');RKQ=false;leaveQueue()}})}
function unqueue(){if(!rtdb||!uid)return;const r=rtdb.ref('queue/'+uid);r.onDisconnect().cancel();r.remove().catch(()=>{})}
function stopHB(){clearInterval(hbT);hbT=0}
function startHB(){stopHB();hbT=setInterval(()=>{if(!inQ||!uid||!connected||!QS)return;
  if(QS.child(uid).val())rtdb.ref('queue/'+uid+'/hb').set(TS()).catch(()=>{});else if(!JN&&!NET)enqueue()},BEAT)}
function watchStats(){if(sw.length||!rtdb)return;const p=rtdb.ref('presence'),q=rtdb.ref('queue');sw=[p,q];
  p.on('value',s=>{setPraw(s);renderQueue()},()=>{});
  q.on('value',s=>{QS=s;renderQueue();sweep();pair()},()=>{});startHB()}
function unwatchStats(){sw.forEach(r=>r.off());sw=[];QS=null;stopHB()}
function leaveQueue(){curInv=null;inQ=false;cancelJoin();unwatchStats();unqueue();show('menu')}
$('online').onclick=()=>{curInv=null;inQ=true;show('queue');$('qs').textContent='';$('qlist').textContent='';
  if(rtdb&&uid){$('qt').textContent='Waiting for an opponent…';enqueue();watchStats()}
  else $('qt').textContent='Online is unavailable right now. You can still play the bot.'};
$('qexit').onclick=leaveQueue;
$('qbot').onclick=()=>startGame();
addEventListener('pagehide',()=>{if(!rtdb||!uid)return;try{rtdb.ref('queue/'+uid).remove();rtdb.ref('presence/'+uid).remove();if(NET||JN)rtdb.ref((NET||JN).base).remove()}catch(e){}});
function pair(){if(!inQ||NET||JN||pairing||!uid||!QS)return;const me=QS.child(uid).val();if(!me||typeof me.t!=='number')return;
  if(me.match){join(me.match);return}
  const now=Date.now();let best=null;
  if(me.inv&&me.inv!=='TEST'){const o=QS.child(me.inv).val();if(o&&o.inv===uid&&typeof o.t==='number'&&!o.match&&o.t<me.t)best={k:me.inv,v:o}}else best=pickOpp(me,now);
  if(!best)return;pairing=true;const m=uid+'_'+best.k+'_'+now;
  rtdb.ref('queue/'+best.k+'/match').set(m)
    .then(()=>rtdb.ref('matches/'+m+'/players').set({host:uid,guest:best.k}))
    .then(()=>{pairing=false;join(m)})
    .catch(()=>{pairing=false})}
function join(m){if(NET||JN)return;pairing=false;
  const[h,g]=String(m).split('_');rkJoin(h,g);
  const requeue=()=>{inQ=true;enqueue();watchStats()};
  if(!h||!g||(uid!==h&&uid!==g)){inQ=true;unwatchStats();requeue();return}
  inQ=false;unwatchStats();
  const J=JN={m,base:'matches/'+m,opp:uid===h?g:h,host:uid===h,e:-1,n:0,my:0,onn:0,acc:0,hold:0,rt:0,sent:-1,refs:[],go:false,on:'',timer:0,dropped:false};
  const fail=()=>{if(JN!==J||J.go)return;dodge[J.opp]=Date.now()+60000;cancelJoin();requeue()};
  J.timer=setTimeout(fail,15000);
  if(J.host)unqueue();
  let tries=0;
  const put=()=>{if(JN!==J)return;rtdb.ref(J.base+'/names/'+uid).set(myName()).then(()=>{if(JN!==J)return;
      unqueue();rtdb.ref(J.base).onDisconnect().remove();
      const r=rtdb.ref(J.base+'/names/'+J.opp);J.refs.push(r);
      r.on('value',s=>{if(JN===J&&!J.go&&s.val()){J.go=true;J.on=String(s.val());clearTimeout(J.timer);beginNet()}},fail)
    },()=>{if(JN===J&&tries++<25)setTimeout(put,300)})};
  put()}
function cancelJoin(){const J=JN;if(!J)return;clearTimeout(J.timer);J.refs.forEach(r=>r.off());JN=null;if(NET===J)NET=null;pairing=false;
  try{const b=rtdb.ref(J.base);b.onDisconnect().cancel();b.remove().catch(()=>{})}catch(e){}}

// ===== ONLINE 1v1 =====
// Everything about who has the ball is ONE shared record, matches/<m>/ball. Every change to it is a write that the
// database rules check (n must go up by exactly 1, so if both players act at once only one write wins).
//   k:'h' held by o | 'f' shot in the air by o | 'l' loose ball (seed x,y,z,vx,vy,vz) | 'd' basket made by o
//   w = why: s steal, p pickup, b block, m miss     rs:1 = check-up after a basket
function beginNet(){const N=NET=JN,B=N.base;
  N.bn=-1;N.rec=null;N.opt=null;N.live=false;N.pk=0;N.bwin=0;N.dk=0;N.rsy=0;
  const gone=()=>{if(NET===N)endGame(!N.dropped,N.dropped?`You lost connection, so ${OPP} gets the win.`:`${OPP} left the game.`)};
  const L=(p,fn)=>{if(NET!==N)return;const r=rtdb.ref(B+'/'+p);N.refs.push(r);r.on('value',s=>{if(NET===N)fn(s)},gone)};
  startGame();
  rtdb.ref(B+'/score/'+uid).set({n:0,b:0,t:TS()}).catch(()=>{});cosPush();liveSet();
  if(N.host)rtdb.ref(B+'/ball').set({n:0,k:'h',o:uid,t:TS()}).catch(()=>{});
  setTimeout(()=>{if(NET===N&&!N.live)say('Online ball sync is off: publish the new database rules')},4000);
  L('state/'+N.opp,s=>{const v=s.val(),q=P[1];if(!v||!q)return;if(q.stale&&performance.now()<q.stale.until&&v.e===q.stale.e)return;netRecv(q,v)});
  [[uid,0],[N.opp,1]].forEach(([k,i])=>L('score/'+k,s=>{const n=(s.val()||{}).n||0;$('s'+i).textContent=n;cardsUpdate();if(!i)N.my=Math.max(N.my,n);if(n>=WIN)endLater(!i)}));
  L('ball',s=>{const R=s.val();if(R)onBall(R)});
  L('act/'+N.opp,s=>onAct(s.val(),N));
  L('end',s=>{const v=s.val();if(v)onEnd(v)});
  L('cos/'+N.opp,s=>{const v=s.val();if(v)onCos(v)});L('spec',s=>showEye(s.numChildren()));
  L('players',s=>{if(!s.exists())gone()})}
function netTick(p,dt){const N=NET;N.acc+=dt;if(N.acc<.066)return;const o={x:rd(p.x),z:rd(p.z),y:rd(Math.min(1.2,p.y)),yaw:rd(wr(p.yaw)),e:N.e,d:p.dc%100000,s:p.sp?1:0,c:p.ch?1:0},l=N.ls;
  if(l&&Math.abs(o.x-l.x)<.01&&Math.abs(o.z-l.z)<.01&&Math.abs(o.y-l.y)<.01&&Math.abs(o.yaw-l.yaw)<.02&&o.e===l.e&&o.d===l.d&&o.s===l.s&&o.c===l.c&&N.acc<.45&&N.still)return;N.still=!!(l&&Math.abs(o.x-l.x)<.01&&Math.abs(o.z-l.z)<.01);
  N.acc=0;N.ls=o;N.sent=N.e;rtdb.ref(N.base+'/state/'+uid).set(Object.assign({t:TS()},o)).catch(()=>{})}
// ---- the shared ball record ----
// opt=1: I already did this locally (my own shot / my own landing), so my echo from the database is ignored.
function bwrite(rec,opt,tries){const N=NET;if(!N||!N.live)return;const n=N.bn+1;
  if(opt){N.opt={n,k:rec.k,o:rec.o};N.bn=n}
  rtdb.ref(N.base+'/ball').set(Object.assign({n,t:TS()},rec)).catch(()=>{resync();const tr=tries||0;if(tr>=3)return;
    setTimeout(()=>{const M=NET;if(M!==N||ending)return;const r=M.rec;
      if((rec.k==='d'||(rec.k==='l'&&rec.w==='m'))&&r&&r.k==='f'&&r.o===uid)bwrite(rec,opt,tr+1);
      else if(rec.k==='h'&&rec.w==='s'&&r&&r.k==='h'&&r.o===M.opp)bwrite(rec,opt,tr+1);
      else if(rec.k==='h'&&rec.rs)bwrite(rec,opt,tr+1)},450)})}
// a refused write means the game moved on without me: fetch the real state and snap to it
function resync(){const N=NET;if(!N||N.rsy>performance.now())return;N.rsy=performance.now()+400;
  rtdb.ref(N.base+'/ball').once('value').then(s=>{const R=s.val(),r=N.rec;if(NET!==N||!R)return;
    if(r&&!N.opt&&R.n===r.n&&R.k===r.k&&R.o===r.o)return;applyBall(R)}).catch(()=>{})}
function onBall(R){const N=NET;if(!N)return;const r=N.rec;
  if(r&&R.n===r.n&&R.k===r.k&&R.o===r.o)return;
  if(R.n<N.bn)return;
  if(R.n===N.bn&&N.opt&&N.opt.k===R.k&&N.opt.o===R.o){N.rec=R;N.opt=null;N.live=true;return}
  applyBall(R)}
function applyBall(R){const N=NET,me=P[0],q=P[1];if(!N||!me||!q)return;
  N.bn=R.n;N.rec=R;N.opt=null;N.live=true;
  const mine=R.o===uid,who=mine?me:q;
  if(R.k==='h'&&R.rs){clearTimeout(N.dk);if(!ending)reset(mine?0:1);return}
  if(R.k==='h'&&R.w==='s'&&!mine&&me.ball&&((HDG=0)||Math.hypot(me.x-q.x,me.z-q.z)>2.8||me.dt>.05||me.rel||q.fall>0||performance.now()-(me.dtAt||0)<DUR*1000+260||hdDodge())){if(q.fall>0)say('They’re still on the floor');else if(me.dt>.05||me.rel||performance.now()-(me.dtAt||0)<DUR*1000+260){q.fall=3;q.ch=0;stat('ankles');say('ANKLES BROKEN!');netAct('x')}else say(HDG?'Dodged the steal! 🏀':'Steal rejected');bwrite({k:'h',o:uid,w:'p'},1);return}
  me.ball=false;q.ball=false;me.rel=0;if(me.fin){me.fin=null;me.cel=null}
  if(R.k==='h'){who.ball=true;who.dl=4;who.dt=0;who.hand=0;who.ch=0;who.m=0;loose=null;flight=null;
    if(!mine){me.ch=0;me.m=0;$('meter').style.display='none'}
    if(R.w==='s')say(mine?'STEAL!':'Stolen!')}
  else if(R.k==='f'){loose=null;who.ch=0;
    if(mine){if(!flight)loose={x:R.x,y:.12,z:R.z,vx:0,vy:0,vz:0}}
    else if(nowS()-(R.t||0)>3000){loose={x:R.x,y:.12,z:R.z,vx:0,vy:0,vz:0}}// stale record (reconnect / late): never replay the shot
    else{if(!flight||flight.by!==who||flight.n!==R.n){const fl=startFlight(who,{x:R.x,y:R.y,z:R.z},R.lx,R.lz,!!R.mk);fl.dur=R.dur;fl.h=R.fh;fl.n=R.n}
      N.bwin=performance.now()+180;if(canBlock(flight))doBlock(flight)}}
  else if(R.k==='l'){flight=null;loose={x:R.x,y:R.y,z:R.z,vx:R.vx,vy:R.vy,vz:R.vz};simLoose(loose,(nowS()-R.t)/1000);
    if(R.w==='b'){if(mine){stat('blocks');say('BLOCKED!')}else say('Shot blocked')}}
  else if(R.k==='d'){const f=flight;flight=null;loose={x:R.tx,y:RIM,z:R.tz,vx:0,vy:-1,vz:0,dead:1};
    if(!(N.lm&&performance.now()-N.lm<3000))onMake(f||{by:who});N.lm=0;say(R.pts+' POINTS');schedReset(R)}}
// after a basket the player who did NOT score gets the ball at the top of the key (the scorer's side asks first)
function schedReset(R){const N=NET,mine=R.o===uid;clearTimeout(N.dk);
  N.dk=setTimeout(()=>{if(NET!==N||ending)return;const r=N.rec;if(!(r&&r.k==='d')&&!(loose&&loose.dead))return;holdThen(()=>{if(NET===N&&!ending)bwrite({k:'h',o:mine?N.opp:uid,rs:1})})},mine?900:1700+((CUTDUR[N.oc&&N.oc.e]||0)*1000)+1500)}
// watchdogs: a made basket always gets a reset, and a ball that vanished always comes back
function netWatch(dt){const N=NET;if(!N||!N.live||ending||!running)return;
  if(!CUT&&((N.rec&&N.rec.k==='d')||(loose&&loose.dead))){N.dw=(N.dw||0)+dt;if(N.dw>2.4+((N.rec&&N.rec.k==='d'&&N.rec.o!==uid)?(CUTDUR[N.oc&&N.oc.e]||0)+1.5:0)){N.dw=0;bwrite({k:'h',o:(N.rec&&N.rec.o===uid)?N.opp:uid,rs:1})}}else N.dw=0;
  if(!P.some(q=>q.ball)&&!flight&&!loose&&!chk){N.nb=(N.nb||0)+dt;if(N.nb>1.6){N.nb=0;bwrite({k:'h',o:uid,rs:1})}}else N.nb=0}
// loose ball physics (same maths for the live ball and for catching up to a seed that arrived late)
function stepLoose(l,dt){l.vy-=14*dt;l.x+=l.vx*dt;l.y+=l.vy*dt;l.z+=l.vz*dt;
  if(l.y<.12){l.y=.12;l.vy=Math.abs(l.vy)*.6;l.vx*=.9;l.vz*=.9}
  if(l.x<-7.5||l.x>7.5){l.x=cl(l.x,-7.5,7.5);l.vx*=-.5}if(l.z<-6||l.z>8){l.z=cl(l.z,-6,8);l.vz*=-.5}}
function simLoose(l,secs){const n=Math.floor(cl(secs||0,0,3)*60);for(let i=0;i<n;i++)stepLoose(l,1/60)}
// my shot left my hand (called right after startFlight, so dur and h are final)
function netShot(f){bwrite({k:'f',o:uid,x:rd(f.a.x),y:rd(f.a.y),z:rd(f.a.z),lx:rd(f.lx),lz:rd(f.lz),mk:f.make?1:0,dur:rd(f.dur),fh:rd(f.h)},1)}
// my shot reached the hoop (the loop already made the loose ball / the dead ball locally)
function netEnd(f){const N=NET;if(f.by!==P[0])return;
  if(f.make){bwrite({k:'d',o:uid,pts:f.pts,tx:rd(f.tx),tz:rd(f.tz)},1);const bn=N.bn;
    rtdb.ref(N.base+'/score/'+uid).set({n:N.my+f.pts,b:bn,t:TS()}).then(()=>{if(NET===N){say(f.pts+' POINTS');stat('made');st2('pts',f.pts);st2('fgm');if(f.pts===3)st2('t3m')}}).catch(()=>{});
    schedReset({n:bn,o:uid})}
  else if(loose)bwrite({k:'l',o:uid,w:'m',x:rd(loose.x),y:rd(loose.y),z:rd(loose.z),vx:rd(loose.vx),vy:rd(loose.vy),vz:rd(loose.vz)},1)}
function claimBall(){const N=NET,now=performance.now();if(!N.live||now<N.pk)return;N.pk=now+280;bwrite({k:'h',o:uid,w:'p'})}
function canBlock(f){const me=P[0];return!!f&&f.by!==me&&!ADM.dis.blocks&&!isFrozen()&&me.fall<=0&&me.y>.4&&Math.hypot(me.x-f.a.x,me.z-f.a.z)<(hasB('b_lock')?2.9+.15*(bLv('b_lock')-1):2.4)+attrV('df')*.06}
function doBlock(f){const me=P[0];NET.bwin=0;
  bwrite({k:'l',o:uid,w:'b',x:rd(f.a.x),y:2.4,z:rd(f.a.z),vx:rd(cl(me.x-f.a.x,-6,6)),vy:2,vz:rd(cl(me.z-f.a.z,-6,6))})}
function netClose(){const n=NET;NET=null;JN=null;if(!n)return;try{rtdb.ref('live/'+uid).remove();showEye(0)}catch(e){}clearTimeout(n.timer);clearTimeout(n.dk);n.refs.forEach(r=>r.off());
  try{const b=rtdb.ref(n.base);b.onDisconnect().cancel();b.remove().catch(()=>{})}catch(e){}}
// ankle breaks: only a cosmetic event (the defender falls, the ball handler gets the stat); ball changes go through the ball record
function netAct(k){if(!NET)return;NET.an=(NET.an||0)+1;rtdb.ref(NET.base+'/act/'+uid).set({n:NET.an,k,t:TS()}).catch(()=>{})}
function onAct(v,N){if(!v||NET!==N||v.n<=(N.aon||0))return;N.aon=v.n;const q=P[1];
  if(v.k==='a'){q.fall=3;q.ch=0;stat('ankles');say('ANKLES BROKEN!')}}
// an admin ended this match (/win or /cancelgame or a ban)
function onEnd(v){if(!running)return;const w=v.w;
  if(!w)endGame(false,'The game was cancelled by an admin',1);
  else endGame(w===uid,w===uid?'Admin victory':'The game was ended by an admin')}

// ===== WORLD =====
const PAL=[0xe03030,0x2a55d0,0x20a050,0xe0a020,0x9040d0,0x20b0c0,0xe06020,0xd040a0],hexc=c=>'#'+c.toString(16).padStart(6,'0');
function cols(a,b){const h=s=>{let x=0;for(const ch of s)x=(x*31+ch.charCodeAt(0))>>>0;return x%8};let i=h(a),j=h(b);if(i===j){if(a<b)j=(j+1)%8;else i=(i+1)%8}return[PAL[i],PAL[j]]}
function tex(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const x=new THREE.CanvasTexture(c);x.anisotropy=8;return x}
function init(){
  R=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;
  S=new THREE.Scene();S.fog=new THREE.Fog(0xcfe4f5,28,75);
  const skyT=tex(8,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#3d7fd1');gr.addColorStop(.5,'#9cc7ee');gr.addColorStop(.52,'#cfe4f5');gr.addColorStop(1,'#cfe4f5');g.fillStyle=gr;g.fillRect(0,0,w,h)});
  SKY=new THREE.Mesh(new THREE.SphereGeometry(70,24,16),new THREE.MeshBasicMaterial({map:skyT,side:THREE.BackSide,fog:false,depthWrite:false}));S.add(SKY);
  const grass=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:0x3f7a30,roughness:1}));grass.rotation.x=-Math.PI/2;grass.position.y=-.03;grass.receiveShadow=true;S.add(grass);GRASS=grass;TREES=new THREE.Group();S.add(TREES);
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2+.2,r=15+Math.random()*8,tr=new THREE.Group(),k=new THREE.Mesh(new THREE.CylinderGeometry(.2,.3,2.2,8),new THREE.MeshStandardMaterial({color:0x5b3a1e})),l=new THREE.Mesh(new THREE.SphereGeometry(1.6+Math.random(),12,10),new THREE.MeshStandardMaterial({color:0x2f6b2f,roughness:1}));k.position.y=1.1;l.position.y=3.4;l.castShadow=k.castShadow=true;tr.add(k,l);tr.position.set(Math.cos(a)*r,0,Math.sin(a)*r+.5);TREES.add(tr)}
  CAM=new THREE.PerspectiveCamera(65,1,.1,100);
  const L=new THREE.DirectionalLight(0xfff4e0,1.6);L.position.set(8,18,10);L.castShadow=true;L.shadow.mapSize.set(1024,1024);const sc=L.shadow.camera;sc.left=-12;sc.right=12;sc.top=12;sc.bottom=-12;sc.far=50;sc.updateProjectionMatrix();SUN=L;HEMI=new THREE.HemisphereLight(0xbfd9ff,0x4a6b3a,.9);S.add(L,HEMI);
  const court=tex(512,512,(g,w,h)=>{g.fillStyle='#15151c';g.fillRect(0,0,w,h);for(let j=0;j<6000;j++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.12)':'rgba(255,255,255,.07)';g.fillRect(Math.random()*w,Math.random()*h,2,2)}});
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(16,16),new THREE.MeshStandardMaterial({map:court,roughness:.9,metalness:0}));floor.rotation.x=-Math.PI/2;floor.position.z=.5;floor.receiveShadow=true;S.add(floor);FLOORM=floor;const pad=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshStandardMaterial({color:0x6a1fd0,roughness:.9}));pad.rotation.x=-Math.PI/2;pad.position.set(0,-.01,.5);pad.receiveShadow=true;S.add(pad);
  const white=new THREE.MeshBasicMaterial({color:0xffffff,side:2});
  const full=new THREE.Mesh(new THREE.RingGeometry(R3-.04,R3+.04,96),white);full.rotation.x=-Math.PI/2;full.position.set(H.x,.01,H.z);S.add(full);
  const key=new THREE.Mesh(new THREE.PlaneGeometry(4.9,5.8),new THREE.MeshBasicMaterial({color:0x7a2bff,transparent:true,opacity:.75}));key.rotation.x=-Math.PI/2;key.position.set(0,.008,H.z+2.3);S.add(key);
  const bb=new THREE.Mesh(new THREE.BoxGeometry(1.8,1.05,.05),new THREE.MeshStandardMaterial({color:0xdde8ff,transparent:true,opacity:.7}));bb.position.set(H.x,RIM+.5,H.z-.45);bb.castShadow=true;
  const rim=new THREE.Mesh(new THREE.TorusGeometry(.23,.015,12,32),new THREE.MeshStandardMaterial({color:0xff4a1a}));rim.rotation.x=Math.PI/2;rim.position.set(H.x,RIM,H.z);
  const net=new THREE.Mesh(new THREE.CylinderGeometry(.23,.13,.4,16,1,true),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true}));net.position.set(H.x,RIM-.2,H.z);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,RIM+.6),new THREE.MeshStandardMaterial({color:0x222}));pole.position.set(H.x,(RIM+.6)/2,H.z-.9);S.add(bb,rim,net,pole);
  ball=new THREE.Mesh(new THREE.SphereGeometry(.12,32,24),new THREE.MeshStandardMaterial({roughness:.8}));ball.castShadow=true;S.add(ball);applySkin();
  addEventListener('resize',rs);rs();ready=true;buildCrowd();applyEnv()}
function rs(){R.setSize(innerWidth,innerHeight);CAM.aspect=innerWidth/innerHeight;CAM.updateProjectionMatrix()}
// day / night + anti-lag mode
const MAPS=[{d:['#3d7fd1','#9cc7ee','#cfe4f5'],n:['#02030a','#0b1230','#16204a'],fog:0xcfe4f5,fogN:0x0a1024,ground:0x3f7a30,trees:1},
{d:['#07070c','#0d0d18','#14142a'],n:['#07070c','#0d0d18','#14142a'],fog:0x0d0d18,fogN:0x0d0d18,ground:0x14141c,arena:1},
{d:['#ff8a4a','#ffc58a','#ffe3c0'],n:['#02030a','#0b1230','#16204a'],fog:0xffd9b0,fogN:0x0a1024,ground:0x3a3a44,city:1},
{d:['#2a8fe0','#7fcdf5','#f2e6c8'],n:['#02030a','#0b1230','#16204a'],fog:0xeaf4f8,fogN:0x0a1024,ground:0xe0c88a,sea:1}];
function applyEnv(){if(!ready||!SKY)return;const n=!!set.night,lag=!!set.lag,M=MAPS[set.map||0],cs=n?M.n:M.d;
  R.setPixelRatio(lag?1:Math.min(devicePixelRatio,[1.5,1.25,1,.8][PQ]));R.setSize(innerWidth,innerHeight);SUN.castShadow=!lag&&PQ<2;
  if(SKY.material.map)SKY.material.map.dispose();
  SKY.material.map=tex(8,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,cs[0]);gr.addColorStop(.5,cs[1]);gr.addColorStop(.52,cs[2]);gr.addColorStop(1,cs[2]);g.fillStyle=gr;g.fillRect(0,0,w,h)});SKY.material.needsUpdate=true;SKY.material.color.setHex(0xffffff);
  S.fog.color.setHex(n?M.fogN:M.fog);SUN.color.setHex(n?0x8fa8ff:0xfff4e0);SUN.intensity=n?.5:1.6;HEMI.color.setHex(n?0x4a5a9a:0xbfd9ff);HEMI.intensity=n?.45:.9;
  GRASS.material.color.setHex(M.ground);GRASS.scale.setScalar(M.sea?.2:1);TREES.visible=!!M.trees;
  if(!CITY){CITY=new THREE.Group();const mat=new THREE.MeshStandardMaterial({color:0x232838,emissive:0xffc870,emissiveIntensity:.05,roughness:.9});CITY.mat=mat;for(let i=0;i<46;i++){const a=i/46*Math.PI*2,r=30+Math.random()*14,h=8+Math.random()*28,b=new THREE.Mesh(new THREE.BoxGeometry(3+Math.random()*4,h,3+Math.random()*4),mat);b.position.set(Math.cos(a)*r,h/2-.5,Math.sin(a)*r);CITY.add(b)}S.add(CITY)}
  if(!SEA){SEA=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:0x1f7fbf,roughness:.3,metalness:.2}));SEA.rotation.x=-Math.PI/2;SEA.position.y=-.06;S.add(SEA)}
  if(!ARENA){ARENA=new THREE.Group();const w=new THREE.Mesh(new THREE.CylinderGeometry(24,24,18,40,1,true),new THREE.MeshStandardMaterial({color:0x0c0c14,side:THREE.BackSide,roughness:1}));w.position.y=8;ARENA.add(w);for(let i=0;i<14;i++){const a=i/14*Math.PI*2,l=new THREE.Mesh(new THREE.BoxGeometry(2.4,.2,2.4),new THREE.MeshBasicMaterial({color:0xffffff}));l.position.set(Math.cos(a)*11,16,Math.sin(a)*11);ARENA.add(l)}S.add(ARENA)}
  CITY.visible=!!M.city;CITY.mat.emissiveIntensity=n?.6:.05;SEA.visible=!!M.sea;ARENA.visible=!!M.arena;SKY.visible=!M.arena;
  if(!STARS){const g=new THREE.BufferGeometry(),c=700,a=new Float32Array(c*3);for(let i=0;i<c;i++){const u=Math.random()*6.283,v=Math.random()*1.3+.12;a[i*3]=Math.cos(u)*Math.cos(v)*62;a[i*3+1]=Math.sin(v)*62;a[i*3+2]=Math.sin(u)*Math.cos(v)*62}
    g.setAttribute('position',new THREE.BufferAttribute(a,3));STARS=new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:2,sizeAttenuation:false,fog:false,transparent:true}));
    MOON=new THREE.Group();MOON.add(new THREE.Mesh(new THREE.SphereGeometry(3.2,24,16),new THREE.MeshBasicMaterial({color:0xf4f1de,fog:false})),new THREE.Mesh(new THREE.SphereGeometry(5.5,24,16),new THREE.MeshBasicMaterial({color:0xcfd8ff,transparent:true,opacity:.18,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));MOON.position.set(-30,38,-45);
    LAMP=new THREE.PointLight(0xfff0d0,0,30);LAMP.position.set(0,9,0);S.add(STARS,MOON,LAMP);FXL=[0,1,2,3,4,5].map(()=>{const l=new THREE.PointLight(0xffffff,0,20);S.add(l);return l})}
  STARS.visible=MOON.visible=n&&!M.arena;LAMP.intensity=(n||M.arena)?1.8:0}
function label(t,c,title){const cv=document.createElement('canvas');cv.width=320;cv.height=112;const g=cv.getContext('2d');g.textAlign='center';g.textBaseline='middle';
  if(title&&TSTY[title])TSTY[title](g);
  g.font='bold 34px system-ui,sans-serif';g.lineWidth=7;g.strokeStyle='rgba(0,0,0,.8)';g.fillStyle=hexc(c);g.strokeText(t,160,84);g.fillText(t,160,84);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),depthTest:false,fog:false}));s.scale.set(1.9,.665,1);s.position.set(0,2.3,0);s.renderOrder=9;return s}

// ===== INPUT, PAUSE, POINTER LOCK =====
let escAt=0;
const isLocked=()=>document.pointerLockElement===$('c');
function lockHint(){$('lockhint').classList.toggle('hide',!running||paused||isLocked())}
function lock(){try{const r=$('c').requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}setTimeout(lockHint,60)}
function ACC(m,perfect){return perfect?1:m>1?.5:m>=.8?.85:m>=.65?.62:m>=.45?.38:.15}// top 5% always goes in, then tiers below it
function act(a,down){if(!running||paused||ending||INTRO>0||(chk&&a!=='cam'))return;const p=P[0];if(!p)return;
  if(down){
    if(a==='jump'){if(!isFrozen()&&!ADM.dis.jump)jump(p)}else if(a==='dribble'){if(!isFrozen()&&!ADM.dis.dribble)dribble(p)}else if(a==='steal'){if(!isFrozen())steal(p,P[1])}else if(a==='cancel')cancelShot(p);else if(a==='ability')useAbility(p);else if(a==='cam'){set.cam=(set.cam+1)%4;save();say(CAMS[set.cam].n+' camera')}
    else if(a==='shoot'){if(ADM.dis.shots||isFrozen()){say(ADM.dis.shots?'Shots are disabled for you':'You are frozen');return}if(p.ball&&!p.fall&&!p.ch&&!p.air&&!flight){p.ch=1;p.m=0;$('meter').style.display='block'}}
    else if(a==='sprint'&&set.toggleSprint)togSpr=!togSpr}
  else if(a==='shoot'&&p.ch)release(p)}
function bindInput(){
  addEventListener('keydown',e=>{
    if(cap){capKey(e);return}
    if(admKey(e))return;
    if(e.code==='Backquote'&&(isAdmin()||ISMOD)&&!conOpen){e.preventDefault();toggleCon(!conShown);return}
    if(conOpen)return;
    if(e.code==='Escape'){if(SPEC){e.preventDefault();stopSpec();return}if(running){e.preventDefault();if(!e.repeat){escAt=performance.now();setPause(!paused)}}return}
    if(!running)return;
    if((actsOf(e.code).length||e.code==='Space')&&!e.ctrlKey&&!e.metaKey)e.preventDefault();
    if(e.repeat||paused)return;
    keys[e.code]=1;actsOf(e.code).forEach(a=>act(a,1))});
  addEventListener('keyup',e=>{if(!keys[e.code])return;keys[e.code]=0;if(running&&!paused)actsOf(e.code).forEach(a=>act(a,0))});
  $('c').addEventListener('mousedown',e=>{if(!running||paused)return;e.preventDefault();
    if(!isLocked()){lock();return}
    const c='Mouse'+e.button;keys[c]=1;actsOf(c).forEach(a=>act(a,1))});
  addEventListener('mouseup',e=>{const c='Mouse'+e.button;if(!keys[c])return;keys[c]=0;if(running&&!paused)actsOf(c).forEach(a=>act(a,0))});
  addEventListener('contextmenu',e=>{if(cap||running)e.preventDefault()});
  addEventListener('mousedown',e=>{if(!cap)return;if(e.button===0&&e.target.closest&&e.target.closest('.key'))return;e.preventDefault();assign('Mouse'+e.button)},true);
  addEventListener('mousemove',e=>{if(isLocked()&&running&&!paused){cy-=e.movementX*.003*set.sens;cp=cl(cp+e.movementY*.003*set.sens*(set.invert?-1:1),-.5,1.25)}});
  document.addEventListener('pointerlockchange',()=>{if(isLocked()){lockHint();return}lastUnlock=performance.now();
    if(running&&!paused&&performance.now()-escAt>200&&!conShown)setPause(true);else lockHint()});
  addEventListener('blur',()=>{keys={}})}
bindInput();
function setPause(on){if(!running||paused===on)return;paused=on;keys={};const p=P[0];
  if(on){if(p&&p.ch){p.ch=0;p.m=0;$('meter').style.display='none'}
    try{document.exitPointerLock()}catch(e){}
    $('ptitle').textContent='Paused';$('psub').textContent=NET?`The match keeps going while you are here. Leaving gives ${OPP} the win.`:'';
    $('rok').classList.remove('hide');$('rplay').classList.add('hide');$('rmenu').textContent='Main Menu';$('phelp').classList.remove('hide');$('phelp').textContent='Press Esc again to continue';
    $('pause').classList.remove('hide')}
  else{$('pause').classList.add('hide');last=performance.now();lock()}
  lockHint()}
function stopLoop(){if(CUT?.id==='deathnote')endCut();document.body.classList.remove('ingame');running=false;paused=false;cancelAnimationFrame(raf);try{document.exitPointerLock()}catch(e){}
  $('hud').classList.add('hide');$('xh').style.display='none';$('lockhint').classList.add('hide');$('meter').style.display='none';$('arc').style.display='none'}
function leaveGame(){$('rplay').classList.add('hide');stopLoop();if(NET)netClose();inQ=false;cancelJoin();unwatchStats();unqueue();$('pause').classList.add('hide');show('menu')}
$('rok').onclick=()=>setPause(false);
$('rmenu').onclick=()=>{if(running)leaveGame();else{$('pause').classList.add('hide');show(inQ?'queue':'menu')}};
function endGame(w,msg,neutral){if(!running)return;if(w&&!msg)coin('win');if(!neutral&&!ADMEND)st2(w?'wins':'losses');ecoSave(1);const o=OPP;LASTNET=!!NET;stopLoop();if(NET)netClose();
  $('ptitle').textContent=neutral?'Game cancelled':w?'You win!':'You lose';$('psub').textContent=(msg||(w?'':`${o} wins`))+` (${$('s0').textContent} : ${$('s1').textContent})`;
  $('rok').classList.add('hide');$('phelp').classList.add('hide');$('rplay').classList.remove('hide');$('rmenu').textContent='Main Menu';$('pause').classList.remove('hide')}

// ===== CHARACTER: jointed rig + poses =====
const A1=.28,A2=.27,T1=.43,T2=.43;
const rotX=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return[v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c]};
const rotY=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return[v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c]};
const t2w=(q,v)=>{const a=rotX(rotY(v,q.tw),q.ln),b=rotY([a[0],a[1]+q.hy,a[2]],q.yaw+(q.xy||0));return[q.x+b[0],q.y+b[1],q.z+b[2]]};
const w2t=(q,w)=>{const b=rotY([w[0]-q.x,w[1]-q.y,w[2]-q.z],-q.yaw-(q.xy||0));return rotY(rotX([b[0],b[1]-q.hy,b[2]],-q.ln),-q.tw)};
const g2w=(q,v)=>{const b=rotY(v,q.yaw+(q.xy||0));return[q.x+b[0],q.y+b[1],q.z+b[2]]};
const SHY=.57,SHX=.43;
function sqb(w,h,d,e){const g=new THREE.SphereGeometry(1,22,16),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);p.setXYZ(i,Math.sign(x)*Math.pow(Math.abs(x),e)*w/2,Math.sign(y)*Math.pow(Math.abs(y),e)*h/2,Math.sign(z)*Math.pow(Math.abs(z),e)*d/2)}g.computeVertexNormals();return g}
function mk(col,name,av,title){
  const g=new THREE.Group(),body=new THREE.Group(),hips=new THREE.Group(),torso=new THREE.Group();
  const M=c=>new THREE.MeshStandardMaterial({color:c,roughness:.55}),skin=M(0xc68642),shirt=M(col),shorts=M(0x1b1b1f),shoe=M(0xffffff),hair=M(0x1a1208);
  const part=(geo,mat,par,x,y,z)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;par.add(o);return o};
  g.rotation.order='YXZ';g.add(body);body.add(hips);hips.add(torso);
  part(sqb(.62,.64,.34,.42),shirt,torso,0,.3,0);part(sqb(.12,.12,.12,.6),skin,torso,0,.65,0);part(sqb(.38,.36,.36,.42),skin,torso,0,.83,0);
  if(!FACE){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#111';x.beginPath();x.ellipse(22,26,3,5,0,0,6.283);x.ellipse(42,26,3,5,0,0,6.283);x.fill();x.strokeStyle='#111';x.lineWidth=3.5;x.lineCap='round';x.beginPath();x.arc(32,34,13,.25,Math.PI-.25);x.stroke();FACE=new THREE.CanvasTexture(c)}
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.28,.28),new THREE.MeshBasicMaterial({map:FACE,transparent:true}));face.position.set(0,.83,.184);torso.add(face);
  const hairG=new THREE.Group();hairG.position.set(0,.83,0);torso.add(hairG);
  const nc=document.createElement('canvas');nc.width=nc.height=128;const nT=new THREE.CanvasTexture(nc),nm=new THREE.MeshBasicMaterial({map:nT,transparent:true});
  const nb=new THREE.Mesh(new THREE.PlaneGeometry(.32,.32),nm);nb.position.set(0,.34,-.172);nb.rotation.y=Math.PI;torso.add(nb);const nf=new THREE.Mesh(new THREE.PlaneGeometry(.15,.15),nm);nf.position.set(.1,.46,.172);torso.add(nf);
  part(sqb(.6,.3,.33,.45),shorts,hips,0,-.1,0);
  const legs=[-.16,.16].map(x=>{const hp=new THREE.Group(),kn=new THREE.Group(),ft=new THREE.Group();hp.position.set(x,-.02,0);hips.add(hp);
    part(sqb(.27,.5,.28,.45),skin,hp,0,-T1/2,0);kn.position.y=-T1;hp.add(kn);part(sqb(.25,.5,.26,.45),skin,kn,0,-T2/2,0);ft.position.y=-T2;kn.add(ft);part(sqb(.28,.11,.38,.45),shoe,ft,0,-.03,.06);return{hp,kn,ft}});
  const arms=[-SHX,SHX].map(x=>{const sh=new THREE.Group(),el=new THREE.Group();sh.position.set(x,SHY,0);torso.add(sh);
    part(sqb(.22,.36,.24,.45),skin,sh,0,-A1/2,0);part(sqb(.245,.2,.265,.45),shirt,sh,0,-.06,0);el.position.y=-A1;sh.add(el);part(sqb(.21,.34,.22,.45),skin,el,0,-A2/2,0);
    part(sqb(.2,.15,.18,.5),skin,el,0,-A2-.05,0);return{sh,el,a:[0,0,.3]}});
  const lab=label(name,col,title);g.add(lab);S.add(g);
  const q={g,body,hips,torso,legs,arms,mat:{skin,shirt,shorts,shoe,hair},hairG,numC:nc.getContext('2d'),numT:nT,col,lab,face,nm:name,x:0,z:0,y:0,vy:0,yaw:0,ty:0,ball:false,dl:4,dt:0,fall:0,cd:0,ch:0,m:0,mv:0,sp:false,sw:0,spw:0,ph:0,fa:0,air:false,jx:0,jz:0,dxn:0,dzn:0,
    hand:0,dh0:0,dc:0,stl:0,fol:0,hy:.935,ln:0,tw:0,cr:0,bw:null,cel:null,fin:null,warn:0};applyAv(q,avParse(av));return q}
const bounceY=u=>{const s=2*((u%1+1)%1);return .95-.83*(s<=1?s*s:(2-s)*(2-s))};
function ballPos(q){const sd=h=>h?1:-1;let w;
  if(q.fin&&!q.fin.rel){w=t2w(q,q.fin.k==='dunk'?[-.28,1.3,-.1]:[-.3,1.2,.15])}else if(q.rel){w=t2w(q,[-.3,1.22,.1])}else if(q.ch){const k=sm(Math.min(1,q.m/.2)),e2=sm(Math.max(0,(q.m-.5)/.5));w=t2w(q,[lp(lp(0,-.04,k),-.3,e2),lp(lp(.36,1.04,k),1.22,e2),lp(lp(.34,.22,k),.1,e2)])}else if(q.mvk){w=mvBall(q)}
  else if(q.dt>0){const u=1-q.dt/DUR;w=g2w(q,[lp(sd(q.dh0)*.26,sd(q.hand)*.26,sm(u)),bounceY(u),.42+.16*Math.sin(Math.PI*u)])}
  else{const hold=t2w(q,[sd(q.hand)*.22,.1,.3]);
    if(q.sw>.05){const bw=g2w(q,[sd(q.hand)*.26,bounceY(q.ph/(2*Math.PI)),.42]);w=[lp(hold[0],bw[0],q.sw),lp(hold[1],bw[1],q.sw),lp(hold[2],bw[2],q.sw)]}else w=hold}
  return w}
function ik(T){let[x,y,z]=T,D=Math.hypot(x,y,z);const mx=A1+A2-.012,mn=.2;
  if(D>mx){const f=mx/D;x*=f;y*=f;z*=f;D=mx}else if(D<mn){if(D<1e-4){x=0;y=-mn;z=0}else{const f=mn/D;x*=f;y*=f;z*=f}D=mn}
  const e=Math.acos(cl((D*D-A1*A1-A2*A2)/(2*A1*A2),-1,1)),a=A1+A2*Math.cos(e),b=A2*Math.sin(e),f=Math.asin(cl(x/Math.max(a,.05),-1,1));
  return[Math.atan2(z,y)-Math.atan2(b,-a*Math.cos(f)),f,e]}
function celArm(q,i,s){const id=q.cel.id;if(id==='dj')return i===0?[-.1,.96,.2]:[Math.sin(t*5)*.5,.62,.62];if(id==='fin')return q.fin&&q.fin.k==='dunk'?(i===0?[-.28,1.1,-.12]:[.34,.85,.15]):(i===0?[-.3,1.1,.15]:[.34,.9,.2]);if(id==='guitar')return i?[.14,.32+.14*Math.sin(t*20),.3]:[-.18,.6,.5];if(id==='spin')return[s*.32,1.15,.1];return[s*.5,.78+.06*Math.sin(t*12),.12]}
function poseBody(q,dt,o){const k=r=>Math.min(1,dt*r),walk=q.mv&&!q.air&&!q.fall;
  q.xy=(q.mvk&&q.mvk.id==='spin'?Math.PI*2*sm(q.mvk.t/q.mvk.D):0)+(q.cel&&q.cel.id==='spin'?Math.PI*2*sm(q.cel.t/q.cel.D*1.2):0)+(q.cx=(q.cx||0)+(((q.cel&&q.cel.id==='dj')?Math.PI:0)-(q.cx||0))*k(8));q.sw+=((walk?1:0)-q.sw)*k(10);q.spw+=((q.sp&&walk?1:0)-q.spw)*k(8);
  q.fa+=(((q.fall>0||(q.cel&&q.cel.id==='fall'&&q.cel.t/q.cel.D>.12&&q.cel.t/q.cel.D<.58))?1:0)-q.fa)*k(6);
  q.ph+=dt*(8+6*q.spw)*(q.ball&&q.dt>0?.8:1)*q.sw*(((q.dxn||0)*Math.sin(q.yaw)+(q.dzn||0)*Math.cos(q.yaw))<-.3?-.8:1);
  const sw=q.sw,sp=q.spw,fa=q.fa,ph=q.ph,ai=Math.min(1,q.y*4),holding=q.ball&&!q.ch,
    def=!q.ball&&o&&o.ball&&!q.air&&!q.fall&&Math.hypot(o.x-q.x,o.z-q.z)<4.5;q.def=def;
  let cr=(holding?.16:0)+(def?.3:0)+(q.dt>0?.18:0)+(q.cel&&q.cel.id==='guitar'?.3:0)+(q.mvk?.14:0);if(q.ch)cr=.12+.3*sm(q.m/.5);cr*=1-ai*.9;q.cr+=(cr-q.cr)*k(14);
  const A=(.5+.65*sp)*sw,Kn=(1.0+1.5*sp)*sw,ext=[],th=[],kn=[];
  for(let i=0;i<2;i++){const p=ph+i*Math.PI;let a=-q.cr-A*Math.sin(p),b=2*q.cr+Kn*Math.pow(Math.max(0,Math.cos(p+.35)),1.3)+.12*sw;
    a=lp(a,i?-.4:.12,ai);b=lp(b,i?.75:.4,ai);
    if(fa>.01){a=lp(a,-.5,fa);b=lp(b,.4,fa)}
    th[i]=a;kn[i]=b;ext[i]=T1*Math.cos(a)+T2*Math.cos(a+b)}
  q.hy=Math.max(ext[0],ext[1])+.075+Math.abs(Math.sin(ph))*(.02+.035*sp)*sw;
  let ln=.06*sw+.46*sp+(holding?.14*(1-sp):0)+(def?.2:0)+(q.dt>0?.2:0);if(q.ch)ln=.05-.12*sm(q.m/.2);if(q.rel)ln=-.1;ln=lp(ln,.02,ai*.6);ln=lp(ln,0,fa);
  const tw=q.ch||fa>.5?0:-Math.sin(ph)*(.12+.24*sp)*sw;
  if(q.cel&&q.cel.id==='guitar')ln=-.22+.07*Math.sin(t*9);if(q.mvk&&q.mvk.id==='stepback')ln=-.28;if(q.fin)ln=q.fin.k==='dunk'?-.2:.05;
  q.ln+=(ln-q.ln)*k(12);q.tw+=(tw-q.tw)*k(14);
  q.g.position.set(q.x,q.y,q.z);q.g.rotation.set(0,q.yaw+q.xy,0);q.body.rotation.x=-1.45*fa;q.body.position.y=.16*fa;
  q.hips.position.y=q.hy;q.rl=(q.rl||0)+((q.mvk&&q.mvk.id!=='spin'&&q.mvk.id!=='stepback'?(q.mvk.nh?1:-1)*.22*Math.sin(Math.PI*q.mvk.t/q.mvk.D):0)-(q.rl||0))*k(12);q.torso.rotation.set(q.ln,q.tw,q.rl);
  q.legs.forEach((l,i)=>{const ft=cl(-(th[i]+kn[i]),-1,.9)*(1-fa*.5),kk=k(30);l.hp.rotation.x+=(th[i]-l.hp.rotation.x)*kk;l.kn.rotation.x+=(kn[i]-l.kn.rotation.x)*kk;l.ft.rotation.x+=(ft-l.ft.rotation.x)*kk});
  q.bw=q.ball?ballPos(q):null}
function poseArms(q,dt){const k=r=>Math.min(1,dt*r),sw=q.sw,sp=q.spw,fa=q.fa,ph=q.ph;
  const u=q.dt>0?1-q.dt/DUR:0;
  q.arms.forEach((ar,i)=>{const side=i?1:-1,p=ph+i*Math.PI;
    const B=(.45+.9*sp)*sw;let fr=[B*Math.sin(p)+Math.sin(t*1.7+i*2)*.03,side*(.1+.04*sp),lp(.3,1.75,sp)*(.45+.55*sw)+(.3+.25*sp)*Math.max(0,-Math.sin(p))*sw];
    if(fa>.01)fr=[lp(fr[0],-.3,fa),lp(fr[1],side*.35,fa),lp(fr[2],.2,fa)];
    let T=null;
    if(!q.fall){
      const ballHand=()=>{const w=q.bw;return w?w2t(q,[w[0],Math.max(w[1]+.12,.62),w[2]]):null};
      if(q.cel&&q.cel.id!=='fall'){T=celArm(q,i,side)}
      else if(q.rel){T=i===0?[-.3,1.12,.1]:[.34,.62,.2]}else if(q.ch){const g=sm(Math.min(1,q.m/.2)),e2=sm(Math.max(0,(q.m-.5)/.5)),gd=sm(Math.max(0,(q.m-.55)/.3));T=i===0?[lp(lp(-.1,-.12,g),-.28,e2),lp(lp(.5,.94,g),1.1,e2),lp(lp(.3,.18,g),.14,e2)]:[lp(lp(.14,.06,g),.34,gd),lp(lp(.5,1.04,g),.7,gd),lp(lp(.3,.24,g),.2,gd)]}
      else if(q.fol>0){const u=q.fol/1.6,lw=sm(Math.max(0,(.5-u)/.5));T=i===0?[lp(-.3,-.32,lw),lp(1.14,.42,lw),lp(.2,.22,lw)]:[.34,lp(.4,.36,lw),.15]}
      else if(q.stl>0){const s=sm(1-q.stl/.3);T=i===0?[lp(-.45,.35,s),.45,.5]:[.42,.38,.3]}
      else if(q.ball){const mine=q.mvk?(i===(q.mvk.t<q.mvk.D*.5?q.mvk.h0:q.mvk.nh)):q.dt>0?((i===q.dh0&&u<.55)||(i===q.hand&&u>.35)):i===q.hand;T=mine?ballHand():[side*.42,.38,.3]}
      else if(q.def)T=[side*.62,.3,.25];
      else if(q.air)T=[side*.3,1.15,.1]}
    let des;if(T){const Tt=ar.T||(ar.T=T.slice()),kk=Math.min(1,dt*(q.dt>0||q.mvk?40:16));Tt[0]+=(T[0]-Tt[0])*kk;Tt[1]+=(T[1]-Tt[1])*kk;Tt[2]+=(T[2]-Tt[2])*kk;des=ik([Tt[0]-side*SHX,Tt[1]-SHY,Tt[2]])}else{ar.T=null;des=fr}const r=q.dt>0?34:24;
    for(let j=0;j<3;j++)ar.a[j]+=wr(des[j]-ar.a[j])*k(r);
    ar.sh.rotation.set(ar.a[0],0,ar.a[1]);ar.el.rotation.x=-ar.a[2]})}

// ===== GAME =====
const SP={car:4.4,def:2.4,min:1.5};
function spawn(who){const c=P[who],d=P[1-who];c.x=d.x=0;c.z=SP.car;d.z=SP.def;c.yaw=c.ty=Math.PI;d.yaw=d.ty=0}
function sepCheck(p,q){if(!NET||NET.host||performance.now()-NET.rt>2000||Math.hypot(p.x-q.x,p.z-q.z)>=SP.min)return;
  p.x=0;p.z=Math.abs(SP.car-q.z)>=Math.abs(SP.def-q.z)?SP.car:SP.def;if(NET.sent===NET.e)NET.e++;NET.hold=performance.now()+250}
function reset(who){
  P.forEach(p=>{p.ball=false;p.dl=4;p.dt=0;p.fall=0;p.ch=0;p.hand=0;p.sp=false;p.stl=0;p.fol=0;p.air=false;p.y=0;p.vy=0;p.m=0;p.cel=null;p.fin=null;p.rel=0;p.pre=0;p.mvk=null;if(p.warn>0){p.warn=0;tint(p,0)}});
  P[who].ball=true;spawn(who);loose=null;flight=null;if(!ending)startChk(who);$('meter').style.display='none';
  if(NET){const q=P[1];q.stale={e:q.tgt?q.tgt.e:q.re,until:performance.now()+700};q.tgt=null;q.re=-2;q.rd=undefined;
    NET.e++;NET.hold=performance.now()+250;NET.rt=performance.now()}}
function startGame(){WFX[ECO.eq.eff]?.preload?.();const was=running;show(null);$('pause').classList.add('hide');paused=false;$('hud').classList.remove('hide');if(!ready)init();applySkin();OPP=NET?NET.on:'BOT';
  const me=myName(),[c0,c1]=cols(me,OPP);P.forEach(q=>S.remove(q.g));P=[mk(c0,me,myAv(),ECO.eq.title),mk(c1,OPP,NET&&NET.oav,NET&&NET.oti)];P[1].rem=!!NET;score=[0,0];GT=0;ending=false;chk=null;flight=null;loose=null;togSpr=false;keys={};cy=0;
  $('score').innerHTML='<div class="sbt h"><em>HOME</em><small id="n0"></small><b id="s0">0</b></div><div class="sbc"><strong id="clk">0:00</strong><small>FIRST TO '+WIN+'</small></div><div class="sbt a"><em>AWAY</em><small id="n1"></small><b id="s1">0</b></div>';
  [[me,c0],[OPP,c1]].forEach(([n,c],i)=>{const e=$('n'+i);e.textContent=n;e.style.color=hexc(c)});
  reset(NET&&!NET.host?1:0);cardsUpdate();INTRO=3.4;showVS();$('xh').style.display='block';running=true;last=performance.now();
  if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
  lock();lockHint();document.body.classList.add('ingame');if(!was)raf=requestAnimationFrame(loop)}
function jump(p){if(p.y<=.01&&!p.fall&&!p.ch&&!p.fin&&(p.jc||0)<=0){p.jc=.9;p.vy=5*(p===P[0]?1+attrV('at')*.025:1);p.air=true;p.jx=((p.mvk&&p.mvk.big)?p.mvk.dx:(p.dxn||0))*4.2;p.jz=((p.mvk&&p.mvk.big)?p.mvk.dz:(p.dzn||0))*4.2}}
function dribble(p){if(p.ball&&p.dl>0&&p.dt<=0&&!p.fall&&!p.ch&&!p.air){p.dl--;p.dt=DUR;p.dtAt=performance.now();p.dh0=p.hand;p.hand=1-p.hand;p.dc++}}
function steal(d,h){if(chk||!h||d.cd>0||d.fall>0||d.ball||(d===P[0]&&(ADM.dis.steals||isFrozen())))return;d.stl=.3;
  if(h.phIm&&nowS()<h.phIm){d.cd=1.2;d.slow=.6;say(d===P[0]?'Untouchable for a moment!':'Steal attempt failed');return}
  const dd=Math.hypot(d.x-h.x,d.z-h.z),fw=(Math.sin(d.yaw)*(h.x-d.x)+Math.cos(d.yaw)*(h.z-d.z))/(dd||1);if(dd>((d===P[0]&&hasB('b_lock')?1.95+.12*(bLv('b_lock')-1):1.6)+(NET?.4:0)+(d===P[0]?attrV('df')*.04:0))||fw<(d===P[0]?(NET?-.1:.15):-.2)){d.cd=1.5;d.slow=.8;return}d.cd=1.1;if(!h.ball||h.rel){d.cd=1.5;d.slow=.8;return}
  if(h===P[0]&&!NET&&!(h.dt>0)&&attrV('hd')>0&&Math.random()<attrV('hd')*.05){d.cd=1.5;d.slow=.8;say('Dodged the steal! 🏀');return}
  if(h.dt>0){d.fall=3;d.ch=0;if(h===P[0])stat('ankles');say(h===P[0]?'ANKLES BROKEN!':'You got crossed!');if(NET&&d===P[0])netAct('a')}
  else if(NET){if(d===P[0]){bwrite({k:'h',o:uid,w:'s'});st2('steals')}}
  else{h.ball=false;h.ch=0;d.ball=true;d.dl=4;d.dt=0;d.hand=0;$('meter').style.display='none';say(d===P[0]?'STEAL!':'Stolen!');if(d===P[0])st2('steals')}}
function say(s){const m=$('msg');m.textContent=s;m.classList.remove('in');void m.offsetWidth;m.classList.add('in')}
const CAMS=[{n:'Shoulder',d:3.6,so:.7,h:1.7},{n:'Follow',d:4.3,so:0,h:1.9,fol:1},{n:'Wide',d:8.5,so:0,h:3.4},{n:'First person',fp:1}];
function crossYaw(p){const so=(CAMS[set.cam]||CAMS[0]).so||0,d=Math.hypot(p.x-H.x,p.z-H.z);return Math.atan2(Math.cos(cy)*so-Math.sin(cy)*d,-Math.sin(cy)*so-Math.cos(cy)*d)}
function startFlight(by,a,lx,lz,make){const d=Math.hypot(a.x-H.x,a.z-H.z),e=Math.hypot(lx,lz),rad=.5+.04*d;let kind='in',tx,tz,ty=RIM;
  if(make){tx=H.x+lx*.2;tz=H.z+lz*.2}
  else if(e<=rad+.5){kind='rim';const n=e>1e-3?[lx/e,lz/e]:[0,1];tx=H.x+n[0]*.24;tz=H.z+n[1]*.24}
  else{kind='air';tx=cl(H.x+lx,-7.4,7.4);tz=cl(H.z+lz,-5.9,7.9);ty=.12}
  flight={t:0,dur:.7,a,tx,ty,tz,make,kind,by,pts:d>R3?3:2,lx,lz,h:kind==='air'?1+Math.hypot(tx-a.x,tz-a.z)*.12:1.5+d*.12};return flight}
// Releasing within 3.8m of the hoop = layup (2.2-3.8m) or dunk (under 2.2m); further out = jump shot.
function release(p){const dd=Math.hypot(p.x-H.x,p.z-H.z);if(dd<3.8&&p.ball&&!p.air&&!p.fin&&!flight){startFin(p,dd,p===P[0]);return}releaseJump(p)}
function cancelShot(p){if(!p.ch)return;p.ch=0;p.m=0;p.fol=.35;if(p===P[0])$('meter').style.display='none'}
function releaseJump(p){p.ch=0;const me=p===P[0];if(me)$('meter').style.display='none';const o=P[me?1:0],m=p.m,d=Math.hypot(p.x-H.x,p.z-H.z);
  p.m=0;p.fol=1.6;p.rel=1;jump(p);// ball stays overhead while you rise, then leaves your hand; you keep your drift (fadeaway)
  const base=Math.atan2(H.x-p.x,H.z-p.z),yaw=me?p.yaw+cl(wr(crossYaw(p)-p.yaw),-.3,.3):base+(Math.random()-.5)*BD[set.diff].err,da=wr(yaw-base),lat=Math.abs(da)*d,perfect=m>=perfMin(p)&&m<=1,cont=Math.hypot(o.x-p.x,o.z-p.z)<1.8&&!perfect;
  let acc=ACC(m,perfect)*(me&&!perfect?1+attrV('sh')*.02:1);if(d>R3&&!perfect)acc-=.08;if(cont)acc-=.12;if(!perfect){if(lat>1.1)acc=0;else acc*=1-lat/2.4}
  const make=(me&&ADM.acc>=0)?Math.random()*100<ADM.acc:Math.random()<acc,ux=(H.x-p.x)/(d||1),uz=(H.z-p.z)/(d||1),lg=m>1?1:m>=.68?(Math.random()<.5?1:-1):-1,mg=m<.5?1.8+Math.random():.35+Math.random()*.5,sdn=da>=0?1:-1,
    sl=make?0:lg*mg,la=make?0:sdn*(.15+lat+Math.random()*.2),lx=ux*sl-uz*la,lz=uz*sl+ux*la;
  setTimeout(()=>{if(!running||!p.rel||!p.ball)return;p.rel=0;p.ball=false;
    if(!NET&&!(o===P[0]&&ADM.dis.blocks)&&o.y>.4&&Math.hypot(o.x-p.x,o.z-p.z)<((o===P[0]&&hasB('b_lock'))?2.9+.15*(bLv('b_lock')-1):2.4)+(o===P[0]?attrV('df')*.06:0)){if(o===P[0])stat('blocks');if(o===P[0]&&hasB('b_phantom'))o.phIm=nowS()+2.5+.5*(bLv('b_phantom')-1);say(o===P[0]?'BLOCKED!':'Shot blocked');loose={x:p.x,y:2.4,z:p.z,vx:o.x-p.x,vy:2,vz:o.z-p.z};return}
    startFlight(p,{x:p.x,y:Math.max(p.y+2.25,2.4),z:p.z},lx,lz,make);if(me){st2('att');if(d>R3)st2('t3a')}
    if(me&&perfect&&make){stat('perfects');const e=$('perfect');e.classList.remove('go');void e.offsetWidth;e.classList.add('go')}
    if(perfect&&make&&(me?set.fall:true)){p.cel={id:'fall',t:0,D:NET?1.2:1.8};p.pre=1}// you know it's good: fall to the floor before it lands
    if(NET&&me)netShot(flight)},70)}
function startFin(p,dd,me){const dunk=false,m=p.m,perfect=m>=perfMin(p)&&m<=1,make=(me&&ADM.acc>=0)?Math.random()*100<ADM.acc:(dunk||perfect||Math.random()<cl(.55+m*.35,.55,.9)),u=dd||1,tr=Math.max(0,dd-(dunk?.5:1.1));
  p.ch=0;p.m=0;if(me)$('meter').style.display='none';
  p.fin={k:dunk?'dunk':'layup',t:0,D:dunk?.62:.72,sx:p.x,sz:p.z,ex:p.x+(H.x-p.x)/u*tr,ez:p.z+(H.z-p.z)/u*tr,make,perfect};p.cel={id:'fin',t:0,D:9};p.air=true;p.jx=p.jz=0;p.ty=Math.atan2(H.x-p.x,H.z-p.z)}
function finTick(dt){if(!running||(paused&&!NET))return;for(const q of P){const f=q.fin;if(!f)continue;const me=q===P[0],dk=f.k==='dunk';f.t+=dt;const u=Math.min(1,f.t/f.D),e=sm(u);
  q.x=lp(f.sx,f.ex,e);q.z=lp(f.sz,f.ez,e);q.y=Math.sin(Math.PI*Math.min(1,u*(dk?1.12:1)))*(dk?1.1:.8);q.vy=0;q.air=true;q.jx=q.jz=0;q.ty=Math.atan2(H.x-q.x,H.z-q.z);
  if(!f.rel&&u>=.55){f.rel=1;
    if(!q.ball){q.fin=null;q.cel=null;continue}
    q.ball=false;const o=P[me?1:0];
    if(!NET&&o.y>.4&&!(o===P[0]&&ADM.dis.blocks)&&Math.hypot(o.x-q.x,o.z-q.z)<2){if(o===P[0])stat('blocks');say(o===P[0]?'BLOCKED!':'Shot blocked');loose={x:q.x,y:2.4,z:q.z,vx:o.x-q.x,vy:2,vz:o.z-q.z}}
    else{const fl=startFlight(q,{x:q.x,y:dk?RIM+.45:q.y+2.2,z:q.z},f.make?0:.45,f.make?0:.1,f.make);fl.dur=dk?.22:.4;fl.h=dk?.12:.6;if(me){st2('att');if(f.make)st2(dk?'dunks':'layups')}
      if(me&&f.perfect&&f.make&&!dk){stat('perfects');const el=$('perfect');el.classList.remove('go');void el.offsetWidth;el.classList.add('go')}
      if(NET&&me)netShot(fl)}}
  if(u>=1){q.fin=null;q.cel=null;q.y=0;q.vy=0;q.fol=.35}}}
function move(p,dx,dz,dt,sp){if(p.air){p.x+=p.jx*dt;p.z+=p.jz*dt;p.mv=0}else{const l=Math.hypot(dx,dz);if(l>0&&!p.fall){dx/=l;dz/=l;p.x+=dx*sp*dt;p.z+=dz*sp*dt;p.ty=Math.atan2(dx,dz);p.mv=1;p.dxn=dx;p.dzn=dz}else{p.mv=0;p.dxn=p.dzn=0}}p.x=cl(p.x,-7.5,7.5);p.z=cl(p.z,-6,8)}
// ----- bot: difficulty table, telegraphed steals (turns red), drives to the rim -----
const BD=[{spd:2.2,gap:2.8,st:.02,rt:7,jp:.004,mm:[.6,.9],pf:.05,osp:2.6,dr:.008,sh:2.2,err:.5},{spd:2.7,gap:2.1,st:.02,rt:5,jp:.015,mm:[.78,.98],pf:.2,osp:3.4,dr:.012,sh:1.6,err:.24},{spd:3.4,gap:1.7,st:.02,rt:4,jp:.03,mm:[.85,1],pf:.4,osp:3.9,dr:.02,sh:1.2,err:.14},{spd:4.2,gap:1.4,st:.02,rt:3,jp:.05,mm:[.9,1],pf:.6,osp:4.4,dr:.03,sh:.9,err:.07}];
function tint(q,on){q.g.traverse(o=>{if(o.isMesh&&o.material&&o.material.emissive){o.material.emissive.setHex(on?0xff0000:0);o.material.emissiveIntensity=on?.55+.45*Math.sin(t*22):0}})}
function bot(b,h,dt){if(b.fall>0||b.cel||b.rel||ending||chk||INTRO>0){if(b.warn>0){b.warn=0;tint(b,0)}return}const D=BD[set.diff],hd=Math.hypot(b.x-h.x,b.z-h.z);b.ai=(b.ai||0)+dt;
  if(b.warn>0&&(!h.ball||b.ball)){b.warn=0;tint(b,0)}if(!b.ball)b.drv=undefined;
  if(b.ball){if(b.drv===undefined)b.drv=Math.random()<[.15,.3,.4,.5][set.diff];const d=Math.hypot(b.x-H.x,b.z-H.z),goal=b.drv?2.9:R3-.6;
    if(!b.ch){if(d>goal)move(b,H.x-b.x+Math.sin(t)*(b.drv?0:2),H.z-b.z,dt,D.osp);else{move(b,0,0,dt,0);if(b.ai>D.sh&&!b.air&&Math.random()<.03){b.ch=1;b.m=0}}if(b.dl>0&&Math.random()<D.dr)dribble(b)}
    else{b.ty=Math.atan2(H.x-b.x,H.z-b.z);b.m+=dt*SR;if(b.m>=(b.tgt=b.tgt||(Math.random()<D.pf?.92+Math.random()*.08:lp(D.mm[0],D.mm[1],Math.random())))){b.tgt=0;b.ai=0;release(b)}}}
  else if(h.ball){
    if(b.warn>0){b.warn-=dt;tint(b,1);move(b,h.x-b.x,h.z-b.z,dt,D.spd*1.25);if(b.warn<=0){tint(b,0);b.react=0;if(hd<1.7)steal(b,h)}}
    else{const dd=Math.hypot(H.x-h.x,H.z-h.z)||1,gx=h.x+(H.x-h.x)/dd*D.gap,gz=h.z+(H.z-h.z)/dd*D.gap;
      if(Math.hypot(gx-b.x,gz-b.z)>.4)move(b,gx-b.x,gz-b.z,dt,D.spd);else{move(b,0,0,dt,0);b.ty=Math.atan2(h.x-b.x,h.z-b.z)}
      b.react=hd>2.6?0:(b.react||0)+dt;if(b.react>D.rt&&!h.ch&&Math.random()<D.st){b.warn=.65;b.react=0}
      if(h.ch&&hd<2.5&&b.y<=.01&&Math.random()<D.jp)jump(b)}}
  else if(loose)move(b,loose.x-b.x,loose.z-b.z,dt,D.spd+.6)}
// ----- camera modes (lower so you can see your whole body) -----
function camUpdate(p,dt){if(CUT&&CUT.camFn){CUT.camFn(dt,p);return}const V=CAMS[set.cam]||CAMS[0];p.g.visible=!V.fp;
  if(V.fol&&p.mv&&!p.ch&&!paused)cy+=wr(p.yaw+Math.PI-cy)*Math.min(1,dt*1.4);
  const s=Math.sin(cy),c=Math.cos(cy),pc=Math.cos(cp);
  if(V.fp){const e=new THREE.Vector3(p.x-s*.12,1.62+p.y*.6,p.z-c*.12);CAM.position.copy(e);CAM.lookAt(e.x-s*pc*3,e.y-Math.sin(cp)*3,e.z-c*pc*3);return}
  const d=V.d+(V.so?.5*p.spw:0),so=V.so,tp=new THREE.Vector3(p.x+s*d*pc+c*so,Math.max(.3,V.h-.4+Math.sin(cp)*d),p.z+c*d*pc-s*so);
  CAM.position.lerp(tp,1-Math.exp(-dt*14));if(SHK>.002){CAM.position.add(V3((Math.random()-.5)*SHK,(Math.random()-.5)*SHK,(Math.random()-.5)*SHK));SHK*=.9}CAM.lookAt(p.x+c*so-s*3,1.1,p.z-s*so-c*3)}
// ----- made-shot celebrations + goal effects -----
function onMake(f){crowdCheer(1.6);const me=f.by===P[0],oc=(NET&&!me&&NET.oc)||null,eff=me?ECO.eq.eff:(oc?oc.e:null),ks=Object.keys(CELS);
  if(f.by.pre){f.by.pre=0;if(eff)burst(eff);return}
  f.by.cel={id:me?ECO.eq.cel:(oc&&CELS[oc.c]?oc.c:ks[(Math.random()*ks.length)|0]),t:0,D:NET?1:1.7};if(eff)burst(eff)}
const FXS={sparks:{c:[0xffd23a,0xff7a1a,0xffffff],s:5,up:3,g:9,life:1.1,sz:.1},confetti:{c:[0xff4a4a,0x4aff7a,0x4a8cff,0xffd23a,0xff4aff],s:4,up:5,g:5,life:2.2,sz:.14},fire:{c:[0xff3a00,0xff9a00,0xffd23a],s:1.6,up:5,g:-3,life:1.4,sz:.2},lightning:{c:[0xffffff,0x66b3ff,0xb98cff],s:1.5,up:16,g:0,life:.6,sz:.18},holy:{c:[0xffd23a,0xfff4b0,0xffae00],s:3.5,up:6,g:-1,life:1.4,sz:.17},cursed:{c:[0x000000,0x1a0000,0xff1030],s:4,up:5,g:6,life:1.3,sz:.2},thunder:{c:[0xffffff,0x9ad0ff,0xffe680],s:5,up:8,g:5,life:1.5,sz:.16},nova:{c:[0xffffff,0xffe9a0,0xff9ae0,0x9ae0ff],s:8,up:10,g:-1,life:2.2,sz:.2},hell:{c:[0xff2200,0xff7a00,0xffcc00,0x330000],s:6,up:9,g:-2,life:2.2,sz:.2},poseidon:{c:[0xffffff,0x7fdcff,0x2aa8e0,0x0a4a8a],s:5,up:8,g:7,life:1.8,sz:.16},huss:{c:[0x2a55ff,0x7fb0ff,0xffffff,0xffd23a],s:6,up:9,g:6,life:1.8,sz:.18},hades:{c:[0x4aa8ff,0xff3a00,0x000000],s:4,up:6,g:3,life:1.2,sz:.15},cosmic:{c:[0xffffff,0xff7ad0,0x7ad0ff,0xffe07a],s:7,up:9,g:-1,life:2.4,sz:.2},starfall:{c:[0xff8a3a,0xffd23a,0xffffff],s:5,up:4,g:6,life:1.8,sz:.17},promise:{c:[0xffd0e0,0xff6ad5,0xffffff,0xffc83a],s:5,up:7,g:1,life:2.2,sz:.18},olympus:{c:[0xffd23a,0xffffff,0xfff0a0],s:6,up:10,g:2,life:2,sz:.18},gotham:{c:[0x111118,0x333344,0xffe85a],s:5,up:6,g:3,life:1.6,sz:.16},love:{c:[0xff2d55,0xff6b8a,0xffd0dc,0x9a0018],s:6,up:9,g:1.5,life:2.4,sz:.2},love2:{c:[0xff2d55,0xffb300,0xffd0dc,0x9a0018],s:6,up:9,g:1.5,life:2.4,sz:.2}};
let PT=null;
function burst(id){const E=FXS[id];if(!E||!ready)return;if(id==='holy')holyFx();if(id==='hell')cutscene('hell');if(id==='poseidon')cutscene('poseidon');if(id==='huss')cutscene('huss');if(id==='hades')cutscene('hades');if(id==='cosmic')cutscene('cosmic');if(id==='olympus'||id==='gotham'||id==='love'||id==='love2'||id==='starfall'||id==='promise')cutscene(id);if(WFX[id])cutscene(id);if(id==='cursed')blackFlash();if(id==='thunder')cutscene('thunder');if(id==='nova')cutscene('nova');const n=240;
  if(!PT){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3).fill(-99),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));
    PT={o:new THREE.Points(g,new THREE.PointsMaterial({size:.14,vertexColors:true,transparent:true,depthWrite:false,fog:false})),v:new Float32Array(n*3),l:new Float32Array(n),g:0};PT.o.frustumCulled=false;S.add(PT.o)}
  PT.g=E.g;PT.o.material.size=E.sz;const A=PT.o.geometry.attributes,X=A.position.array,C=A.color.array,col=new THREE.Color();
  for(let i=0;i<n;i++){const a=Math.random()*6.283,r=Math.random()*E.s;X[i*3]=H.x;X[i*3+1]=RIM;X[i*3+2]=H.z;PT.v[i*3]=Math.cos(a)*r;PT.v[i*3+1]=E.up*(.4+Math.random()*.8);PT.v[i*3+2]=Math.sin(a)*r;PT.l[i]=E.life*(.5+Math.random()*.7);col.setHex(E.c[(Math.random()*E.c.length)|0]);C[i*3]=col.r;C[i*3+1]=col.g;C[i*3+2]=col.b}
  A.color.needsUpdate=true}
function fxTick(dt){finTick(dt);holyTick(dt);chkTick(dt);netWatch(dt);dribbleBar(P[0],dt);cutTick(dt);bfTick(dt);ballFx(dt);crowdTick(dt);if(!PT)return;const A=PT.o.geometry.attributes.position,X=A.array;for(let i=0;i<PT.l.length;i++){if(PT.l[i]<=0){X[i*3+1]=-99;continue}PT.l[i]-=dt;PT.v[i*3+1]-=PT.g*dt;X[i*3]+=PT.v[i*3]*dt;X[i*3+1]+=PT.v[i*3+1]*dt;X[i*3+2]+=PT.v[i*3+2]*dt}A.needsUpdate=true}

function loop(n){if(!running)return;raf=requestAnimationFrame(loop);const raw=(n-last)/1e3,dt=Math.min(raw,.05);last=n;perfTick(raw);const[p,b]=P,frozen=paused&&!NET;
 if(!frozen){t+=dt;GT+=dt;if(INTRO>0)INTRO-=dt;if(Math.floor(GT)!==Math.floor(GT-dt)){const ck=$('clk');if(ck)ck.textContent=Math.floor(GT/60)+':'+String(Math.floor(GT%60)).padStart(2,'0')}
  let dx=0,dz=0;const s=Math.sin(cy),c=Math.cos(cy),live=!paused;
  if(live){if(anyDown('fwd')){dx-=s;dz-=c}if(anyDown('back')){dx+=s;dz+=c}if(anyDown('right')){dx+=c;dz-=s}if(anyDown('left')){dx-=c;dz+=s}}
  const hold=NET&&performance.now()<NET.hold,still=hold||p.fall||celLock(p)||chk||INTRO>0||isFrozen()||ending||(p.mvk&&p.mvk.id==='stepback'),want=live&&(set.autoSprint?!anyDown('sprint'):(set.toggleSprint?togSpr:anyDown('sprint')));
  if(set.toggleSprint&&!((dx||dz)&&!still))togSpr=false;
  p.sp=!!(want&&(dx||dz)&&!still&&!p.air&&!p.ch);
  move(p,still?0:dx,still?0:dz,dt,(p.ch?.4:1)*(p.slow>0?.5:1)*(hasB('b_speed')?1.08+.02*(bLv('b_speed')-1):1)*(1+attrV('sp')*.016)*(p.sp?(p.ball?(p.dt>0?4.6:5.6):6.3):(p.ball&&p.dt>0?3.4:4.4)));
  moveTrick(p,live?dx:0,live?dz:0,dt);if(p.ch&&!paused)p.ty=crossYaw(p);else if(p.ball&&!p.sp&&!p.air&&!p.fin&&!p.mvk&&!p.rel&&!ending&&!chk)p.ty=Math.atan2(H.x-p.x,H.z-p.z);
  NET?netTick(p,dt):bot(b,p,dt);
  P.forEach(q=>{if(q.phIm){const ph=q.phIm>nowS();if(q.mat&&q.mat.torso)q.mat.torso.transparent=true;const op=ph?(.35+.25*Math.sin(nowS()*16)):1;['torso','hips','hair','shirt','shorts','shoe','skin'].forEach(k=>{if(q.mat&&q.mat[k])q.mat[k].opacity=op,q.mat[k].transparent=op<1||q.mat[k].transparent});if(!ph)q.phIm=0}q.dt=Math.max(0,q.dt-dt);q.fall=Math.max(0,q.fall-dt);q.cd=Math.max(0,q.cd-dt);q.jc=Math.max(0,(q.jc||0)-dt);q.abc=Math.max(0,(q.abc||0)-dt);q.slow=Math.max(0,(q.slow||0)-dt);q.stl=Math.max(0,q.stl-dt);q.fol=Math.max(0,q.fol-dt);if(q.cel){q.cel.t+=dt;if(q.cel.t>=q.cel.D)q.cel=null}if(q.mvk){q.mvk.t+=dt;if(q.mvk.id==='stepback'){const sp=q.mvk.big?6.4:3.4;q.x+=q.mvk.dx*sp*dt;q.z+=q.mvk.dz*sp*dt}if(q.mvk.t>=q.mvk.D){q.hand=q.mvk.nh;q.mvk=null}}
    if(q===p&&ADM.fly&&!q.fin){q.vy=((live&&anyDown('jump'))?5:0)-((live&&anyDown('sprint'))?5:0);q.y=cl(q.y+q.vy*dt,0,9);q.air=false}else{q.vy-=14*dt;q.y=Math.max(0,q.y+q.vy*dt);if(q.y===0&&q.vy<0){q.vy=0;q.air=false}}
    if(q.rem&&q.tgt){const r=q.tgt;
      if(r.e!==q.re){q.re=r.e;q.x=r.x;q.z=r.z;q.rd=r.d;sepCheck(p,q)}
      const pr=netPred(q,r),k2=Math.min(1,dt*15),mx=pr.x-q.x,mz=pr.z-q.z;q.x+=mx*k2;q.z+=mz*k2;q.y=r.y;q.mv=Math.hypot(r.x-q.x,r.z-q.z)>.06||Math.hypot(q._vx||0,q._vz||0)>.4?1:0;q.air=r.y>.05;q.ty=r.yaw;q.sp=!!r.s;
      if(q.rd!==undefined&&r.d!==q.rd){q.rd=r.d;if(q.ball){q.dh0=q.hand;q.hand=1-q.hand;q.dt=DUR}}else if(q.rd===undefined)q.rd=r.d;
      const c2=r.c?1:0;if(c2&&!q.ch)q.m=0;q.ch=c2&&q.ball?1:0}
    if(q.ch){q.m+=(q===p||q.rem?dt*SR:0);if(q===p&&q.m>1.12)release(q)}
    q.yaw+=wr(q.ty-q.yaw)*Math.min(1,dt*14)});
  P.forEach((q,i)=>{poseBody(q,dt,P[1-i]);poseArms(q,dt)});
  if(NET&&NET.bwin&&flight&&performance.now()<NET.bwin&&canBlock(flight))doBlock(flight);
  const o=P.find(q=>q.ball);
  if(o){ball.position.set(o.bw[0],o.bw[1],o.bw[2])}
  else if(flight){const f=flight,a=f.a;f.t+=dt/f.dur;const k=Math.min(1,f.t);
    ball.position.set(a.x+(f.tx-a.x)*k,a.y+(f.ty-a.y)*k+4*f.h*k*(1-k),a.z+(f.tz-a.z)*k);
    if(f.t>=1&&NET&&f.by!==p&&(f.wait=(f.wait||0)+dt)<.7)f.t=1;else if(f.t>=1){flight=null;
      if(f.make){loose={x:f.tx,y:RIM,z:f.tz,vx:0,vy:-1,vz:0,dead:1};onMake(f);if(NET&&f.by!==p){NET.lm=performance.now();const N0=NET,bn=N0.bn;setTimeout(()=>{if(NET===N0&&N0.bn===bn&&!ending)holdThen(()=>{if(NET===N0&&!ending)bwrite({k:'h',o:uid,rs:1})})},2600+((CUTDUR[NET&&NET.oc&&NET.oc.e]||0)*1000))}}
      else if(f.kind==='rim'){const e=Math.hypot(f.lx,f.lz)||1,sp=1.4+Math.random()*1.2;loose={x:f.tx,y:RIM,z:f.tz,vx:f.lx/e*sp+(Math.random()-.5),vy:2.4+Math.random()*1.2,vz:f.lz/e*sp+(Math.random()-.5)}}
      else loose={x:f.tx,y:.12,z:f.tz,vx:(f.tx-a.x)*.3,vy:1.6,vz:(f.tz-a.z)*.3};
      if(NET)netEnd(f);
      else if(f.make){const i=f.by===p?0:1;score[i]+=f.pts;$('s'+i).textContent=score[i];pop($('s'+i));cardsUpdate();if(i===0){stat('made');st2('pts',f.pts);st2('fgm');if(f.pts===3)st2('t3m')}say(f.pts+' POINTS');
        if(score[i]>=WIN)endLater(i===0);else setTimeout(()=>{if(running&&!NET)holdThen(()=>{if(running&&!NET&&!ending)reset(1-i)})},1900)}}}
  else if(loose){const l=loose;stepLoose(l,dt);
    ball.position.set(l.x,l.y,l.z);
    if(!l.dead)for(const q of P)if(!q.fall&&Math.hypot(q.x-l.x,q.z-l.z)<.9&&l.y<1.8){if(NET){if(q===p)claimBall();continue}q.ball=true;q.dl=4;q.dt=0;q.hand=0;loose=null;break}}
 }
  fxTick(dt);
  const tf=(set.fov||65)+(set.fovFx?9*p.spw:0);if(Math.abs(CAM.fov-tf)>.05){CAM.fov+=(tf-CAM.fov)*Math.min(1,dt*6);CAM.updateProjectionMatrix()}
  camUpdate(p,dt);
  const sm2=$('smt');if(p.ch&&!paused){const v=new THREE.Vector3(p.x,0,p.z).project(CAM),m=Math.min(p.m,1);const pm=perfMin(p),fe=$('fill');fe.style.height=m*100+'%';fe.style.background=m>=pm?'linear-gradient(to top,#fff '+Math.max(0,pm/m*100-10)+'%,#3ddc6a '+Math.min(100,pm/m*100+6)+'%)':'#fff';sm2.style.display='none';const mt=$('meter');mt.style.setProperty('--gz',((1-pm)*100)+'%');const tx=$('mtxt'),px=(v.x*.5+.5)*innerWidth,py=(-v.y*.5+.5)*innerHeight,dd=Math.hypot(P[1].x-p.x,P[1].z-p.z),ct=Math.round(cl(1-dd/3.2,0,1)*100);mt.style.right='auto';mt.style.transform='none';mt.style.left=(px-110)+'px';mt.style.top=(py-200)+'px';tx.style.display='block';tx.style.left=(px-210)+'px';tx.style.top=(py-130)+'px';tx.innerHTML=(m>=perfMin(p)?'Perfect Release':m>=.8?'Good Release':m>=.5?'Early':'Too Early')+'<br>'+ct+'% Contested';sm2.style.left=(v.x*.5+.5)*innerWidth+'px';sm2.style.top=((-v.y*.5+.5)*innerHeight+6)+'px';$('sf').style.strokeDasharray=m*100+' 100';$('sf').style.stroke=m>=.82?'#3dff7a':'hsl('+(m/.82*55)+',95%,52%)'}else{sm2.style.display='none';$('mtxt').style.display='none'}
  $('arc').style.display='none';
  R.render(S,CAM)}

// ===== DRIBBLE MOVES, SHOT METER, UI THEME =====
// Change direction sharply with the ball and you throw a move (free, doesn't use a dribble): crossover, behind the back, spin, shamgod, stepback.
function moveTrick(p,dx,dz,dt){p.mvc=Math.max(0,(p.mvc||0)-dt);const l=Math.hypot(dx,dz);if(l<.1){p.pd=null;return}
  if(!p.ball||p.dt>0||p.ch||p.air||p.rel||p.mvk||p.fall||p.cel||p.fin)return;const ux=dx/l,uz=dz/l;if(!p.pd){p.pd=[ux,uz];return}
  const dot=p.pd[0]*ux+p.pd[1]*uz;
  if(dot<.3&&p.mv&&p.mvc<=0){const ang=Math.acos(cl(dot,-1,1)),pk=ang>2.5?['spin','stepback']:ang>1.8?['btb','spin','cross']:['cross'],id=pk[(Math.random()*pk.length)|0],D={cross:.38,btb:.5,spin:.62,shamgod:.46,stepback:.4}[id];
    p.mvk={id,t:0,D,h0:p.hand,nh:(id==='spin'||id==='stepback')?p.hand:1-p.hand,dx:ux,dz:uz};p.mvc=.7;if(id==='stepback')p.ty=Math.atan2(p.pd[0],p.pd[1]);p.pd=[ux,uz];return}
  const k=Math.min(1,dt*6);p.pd=[lp(p.pd[0],ux,k),lp(p.pd[1],uz,k)];const n=Math.hypot(p.pd[0],p.pd[1])||1;p.pd[0]/=n;p.pd[1]/=n}
function mvBall(q){const k=q.mvk,u=k.t/k.D,s=h=>h?1:-1,a=s(k.h0)*.26,b=s(k.nh)*.26,x=lp(a,b,sm(u));
  if(k.id==='btb')return g2w(q,[x,.7-.3*Math.sin(Math.PI*u),.42-.95*Math.sin(Math.PI*u)]);
  if(k.id==='spin')return g2w(q,[s(k.h0)*.3,.9-.15*Math.sin(Math.PI*u),.16]);
  if(k.id==='shamgod')return g2w(q,[x,.15+.8*Math.abs(Math.cos(Math.PI*u*1.5)),.5-.28*Math.sin(Math.PI*u)]);
  if(k.id==='stepback')return g2w(q,[s(k.h0)*.26,bounceY(u*2),.42]);
  return g2w(q,[x,.12+.83*Math.abs(Math.cos(Math.PI*u)),.5])}
const pop=e=>{if(!e)return;e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')};
$('hud').insertAdjacentHTML('beforeend','<svg id="smt" viewBox="0 0 100 40"><path class="sb" d="M8 6 Q50 46 92 6" pathLength="100"/><path class="sz" d="M8 6 Q50 46 92 6" pathLength="100"/><path id="sf" d="M8 6 Q50 46 92 6" pathLength="100"/></svg>');
document.head.appendChild(Object.assign(document.createElement('link'),{rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Oswald:wght@500;700&display=swap'}));
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
body{font-family:'Oswald',system-ui,sans-serif}
.screen{background:radial-gradient(ellipse at 50% 0%,#4a1fa8 0%,#150b2e 45%,#07070d 100%)}
.screen::before{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(90deg,#ffffff07 0 2px,transparent 2px 90px),radial-gradient(circle at 50% 120%,#ff7a2a33,transparent 60%);animation:drift 14s linear infinite}@keyframes drift{to{background-position:90px 0,0 0}}
.card{position:relative;background:linear-gradient(160deg,#1d1633d9,#0d0a1ad9);border:1px solid #ffffff22;box-shadow:0 30px 80px #000a,0 0 0 1px #7a2bff33,inset 0 1px #ffffff18;backdrop-filter:blur(14px)}
.card,.card>*{animation:rise .6s cubic-bezier(.2,.9,.3,1.1) both}.card>:nth-child(2){animation-delay:.06s}.card>:nth-child(3){animation-delay:.12s}.card>:nth-child(4){animation-delay:.18s}.card>:nth-child(5){animation-delay:.24s}.card>:nth-child(6){animation-delay:.3s}.card>:nth-child(7){animation-delay:.36s}.card>:nth-child(8){animation-delay:.42s}
@keyframes rise{from{opacity:0;transform:translateY(22px) scale(.97)}to{opacity:1;transform:none}}
h1{font-family:'Bebas Neue',Impact,sans-serif;font-size:54px;letter-spacing:6px;line-height:1;background:linear-gradient(90deg,#fff,#c9a6ff,#ff7a2a,#fff);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 5s linear infinite}@keyframes shine{to{background-position:-300% 0}}
button{font-family:'Oswald',sans-serif;text-transform:uppercase;letter-spacing:2px;position:relative;overflow:hidden;background:linear-gradient(#ff8a2a,#e0580a);box-shadow:0 4px 0 #8a3504}
button::after{content:'';position:absolute;top:0;left:-80%;width:50%;height:100%;background:linear-gradient(100deg,transparent,#fff5,transparent);transform:skewX(-20deg);transition:.6s}button:hover::after{left:140%}
button.ghost,.tabs button,.seg button{box-shadow:none}#who{font-family:'Bebas Neue',sans-serif;font-size:24px;letter-spacing:3px;color:#c9a6ff}
#hud #score{position:fixed;left:50%;bottom:0;top:auto;transform:translateX(-50%);display:flex;align-items:stretch;width:min(96vw,680px);padding:0;border-radius:14px 14px 0 0;background:linear-gradient(#14101fee,#08060f);border:1px solid #ffffff1f;border-bottom:0;font-family:'Bebas Neue',sans-serif;letter-spacing:2px;box-shadow:0 -10px 40px #000a}
.sbt{flex:1;display:grid;grid-template-columns:1fr auto;align-items:center;padding:6px 18px;gap:0 12px;min-width:0}.sbt em{font-style:normal;font-size:28px;grid-column:1/3;text-align:center}.sbt.h em{color:#4dff88}.sbt.a em{color:#ff4a4a}
.sbt small{font:600 12px 'Oswald',sans-serif;letter-spacing:1px;color:#aab;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.sbt b{font-size:36px;color:#fff;text-align:right;font-weight:400;display:inline-block}
.sbc{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 16px;border-left:1px solid #ffffff1f;border-right:1px solid #ffffff1f;min-width:110px}.sbc strong{font-size:30px;color:#ff4a4a;font-weight:400}.sbc small{font:600 11px 'Oswald',sans-serif;color:#99a;letter-spacing:2px}
.pop{animation:spop .55s cubic-bezier(.2,2,.4,1)}@keyframes spop{0%{transform:scale(1)}40%{transform:scale(1.8);color:#ff9a2a;text-shadow:0 0 20px #ff7a1a}100%{transform:scale(1)}}
#hud #msg{top:16%;font-family:'Bebas Neue',sans-serif;font-size:60px;letter-spacing:6px;color:#fff;opacity:0;text-shadow:0 0 22px #7a2bff,0 4px 0 #2a0a6a}#msg.in{animation:msgin 1.5s cubic-bezier(.2,1.4,.4,1) both}
@keyframes msgin{0%{opacity:0;transform:translate(-50%,40px) scale(.5);letter-spacing:30px}20%{opacity:1;transform:translate(-50%,0) scale(1);letter-spacing:6px}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-20px)}}
#perfect{font-family:'Bebas Neue',Impact,sans-serif;font-size:clamp(70px,14vw,160px);letter-spacing:8px;background:linear-gradient(#eaffef,#2dff5a 55%,#0f9a35);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 0 26px #2dff5a) drop-shadow(0 8px 0 #0a5a1a)}
#perfect.go{animation:p2 1.5s cubic-bezier(.2,1.6,.4,1)}@keyframes p2{0%{opacity:0;transform:translateX(-50%) scale(.2) rotate(-8deg)}15%{opacity:1;transform:translateX(-50%) scale(1.25) rotate(2deg)}35%{transform:translateX(-50%) scale(1.05)}70%{opacity:1;transform:translateX(-50%) scale(1)}100%{opacity:0;transform:translateX(-50%) scale(1.2) translateY(-30px)}}
#smt{position:absolute;width:250px;display:none;transform:translate(-50%,0);overflow:visible;filter:drop-shadow(0 4px 10px #000a)}#smt path{fill:none;stroke-linecap:round}#smt .sb{stroke:#000c;stroke-width:12}#smt .sz{stroke:#3dff7a66;stroke-width:8;stroke-dasharray:0 82 18}#sf{stroke-width:8;stroke:#ff3a3a;stroke-dasharray:0 100}
#coins{font-family:'Bebas Neue',sans-serif;letter-spacing:2px}#lockhint{font-family:'Oswald',sans-serif;letter-spacing:1px}
#settings{z-index:13}#arc{width:92px;height:92px}
#ann{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:9000;width:min(92vw,720px);display:flex;gap:12px;align-items:center;padding:10px 16px;border:1px solid #1f7a45;border-radius:12px;background:linear-gradient(#0d2a1f,#0a1a16);font:14px ui-monospace,monospace}#ann.hide{display:none!important}#ann span{color:#2dff7a;font-size:11px;letter-spacing:2px;white-space:nowrap}#ann b{color:#fff;font-weight:500}
#reload{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:#07070dee}#reload.hide{display:none!important}#reload .ri{font-size:64px;animation:spin 2s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}`}));

// ===== HOLY LIGHTNING: golden arcs + zigzag bands + glowing orb at the rim =====
let HB=null;
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
function jag(a,b,seg,jit){const p=[],d=b.clone().sub(a);for(let i=0;i<=seg;i++){const q=a.clone().addScaledVector(d,i/seg);if(i>0&&i<seg){q.x+=(Math.random()-.5)*jit;q.y+=(Math.random()-.5)*jit;q.z+=(Math.random()-.5)*jit}p.push(q)}return p}
function holyTube(g,pts,r,col,op){const cp=new THREE.CurvePath();for(let i=0;i<pts.length-1;i++)cp.add(new THREE.LineCurve3(pts[i],pts[i+1]));
  const m=new THREE.Mesh(new THREE.TubeGeometry(cp,pts.length*2,r,5,false),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op*HB.op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.userData={bolt:1,op};g.add(m)}
function holyBuild(){const g=HB.g;for(let i=g.children.length-1;i>=0;i--){const c=g.children[i];if(c.userData.bolt){g.remove(c);c.geometry.dispose();c.material.dispose()}}
  const o=V3(0,0,0),bolt=(pts,r)=>{holyTube(g,pts,r*2.8,0xff8c00,.35);holyTube(g,pts,r*1.6,0xffd23a,.75);holyTube(g,pts,r*.7,0xfff8d0,1)};
  bolt(jag(V3((Math.random()-.5)*.8,8,(Math.random()-.5)*.8),o,12,.9),.055);// Zeus bolt from the sky
  for(let i=0;i<14;i++){const a=Math.random()*6.283,b=(Math.random()-.5)*1.6;bolt(jag(o,V3(Math.cos(a),b,Math.sin(a)).normalize().multiplyScalar(.9+Math.random()*1.6),7,.45),.024)}
  for(const s of[-1,1])for(let k=0;k<2;k++){const p=[];for(let i=0;i<=14;i++)p.push(V3(s*i*.27,(i%2?1:-1)*(.15+Math.random()*.35)+k*.25-.1,(Math.random()-.5)*.3));bolt(p,.05)}// thick zigzag bands
  for(let k=0;k<5;k++){const ax=V3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize(),u=ax.clone().cross(V3(0,1,.3)).normalize(),w=ax.clone().cross(u),p=[];
    for(let i=0;i<=22;i++){const a=i/22*6.283,r=.8+(Math.random()-.5)*.25;p.push(u.clone().multiplyScalar(Math.cos(a)*r).addScaledVector(w,Math.sin(a)*r))}bolt(p,.02)}}// loops forming the orb
function holyFx(){if(!ready)return;if(HB)S.remove(HB.g);const g=new THREE.Group();g.position.set(H.x,RIM,H.z);
  const orb=new THREE.Mesh(new THREE.SphereGeometry(.9,16,12),new THREE.MeshBasicMaterial({color:0xffd23a,transparent:true,opacity:.4,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})),L=fxLight(0);L.color.setHex(0xffc83a);L.position.set(H.x,RIM,H.z);g.add(orb);S.add(g);
  HB={g,orb,L,t:0,acc:1,op:1,dur:1.7};holyBuild()}
function holyTick(dt){if(!HB)return;HB.t+=dt;HB.acc+=dt;const k=HB.t/HB.dur;if(k>=1){S.remove(HB.g);HB.L.intensity=0;HB=null;return}
  HB.op=1-k*k;if(HB.acc>.07){HB.acc=0;holyBuild()}HB.g.children.forEach(c=>{if(c.userData.bolt)c.material.opacity=c.userData.op*HB.op});
  HB.orb.scale.setScalar(.6+k*1.5);HB.orb.material.opacity=.45*(1-k);HB.L.intensity=9*(1-k)}
// after the winning shot, effects and celebrations keep playing for 3 seconds before the result screen
function endLater(w,msg){if(ending)return;ending=true;setTimeout(()=>{if(ending)holdThen(()=>{if(ending)endGame(w,msg)})},3000)}
function holdThen(fn){const w=()=>{if(CUT)setTimeout(w,120);else setTimeout(fn,350)};w()}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'.item small{color:#ffd23a;font-size:11px;text-align:center;line-height:1.3}'}));

// ===== BATCH 2: check-up, ball skins + VFX, cursed energy, cutscene effects, crowd, maps =====
const CELMOVE={guitar:1,dj:1,flex:1};
function celLock(q){return !!q.cel&&!CELMOVE[q.cel.id]&&!(q.cel.id==='fall'&&q.cel.t/q.cel.D>.68)}
// check-up at the start of every round (bot games): the ball holder passes to the opponent, who passes it back, then play is live
function startChk(who){chk={ph:0,t:0,h:who,fly:false};try{say('CHECK UP')}catch(e){}}
function chkTick(dt){if(!chk||!running||paused||INTRO>0)return;const c=chk,a=P[c.h],b=P[1-c.h];if(!a||!b){chk=null;return}c.t+=dt;a.ty=Math.atan2(b.x-a.x,b.z-a.z);b.ty=Math.atan2(a.x-b.x,a.z-b.z);
  if(!c.fly){if(c.t>(c.ph===0?.9:.7)){c.fly=true;c.t=0;a.ball=false;a.stl=.3}}
  else{const k=Math.min(1,c.t/.45);ball.position.set(lp(a.x,b.x,k),1.1+Math.sin(Math.PI*k)*.35,lp(a.z,b.z,k));
    if(k>=1){b.ball=true;b.dl=4;b.dt=0;b.hand=0;c.fly=false;c.t=0;if(c.ph===0){c.ph=1;c.h=1-c.h}else{chk=null;try{say('LIVE')}catch(e){}}}}}
// ----- animated ball skins + trails / aura / orbiting sparks / arcs -----
const SKFX={lava:{anim:'lava',trail:[0xff6a00,0xffcc00]},galaxy:{anim:'galaxy',trail:[0xb98cff,0x66ccff]},ice:{anim:'ice',trail:[0xbfe9ff,0xffffff]},neon:{trail:[0x39ff14]},gold:{trail:[0xffd23a]},
  aurora:{anim:'aurora',trail:'cust',aura:1,orbit:1,light:1},genesis:{anim:'genesis',trail:[0xffd23a,0xff4aff,0x4affff],aura:1,orbit:1,light:1,arcs:1},nebula:{anim:'nebula',trail:[0xff6ad5,0x7a2bff,0xffffff],aura:1},bloodmoon:{anim:'bloodmoon',trail:[0xff2222,0x8a0000],light:1}};
function drawBall(dt){const B=BANIM;if(!B)return;B.t+=dt;if((B.n++)%3)return;const g=B.g,t=B.t,id=B.id,w=256,cu=ECO.cust||{a:'#7affc8',b:'#9a6bff'};
  if(id==='lava'){g.fillStyle='#240800';g.fillRect(0,0,w,w);for(let i=0;i<14;i++){const y=(i*19+t*30)%w;g.strokeStyle='hsl('+(20+i*3)+',100%,'+(45+20*Math.sin(t*3+i))+'%)';g.lineWidth=5;g.beginPath();for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x*.05+t*2+i)*10);g.stroke()}}
  else if(id==='galaxy'){const gr=g.createRadialGradient(128+Math.sin(t)*40,128+Math.cos(t*.8)*40,10,128,128,200);gr.addColorStop(0,'#7a3cff');gr.addColorStop(.5,'#1b0b4a');gr.addColorStop(1,'#04020f');g.fillStyle=gr;g.fillRect(0,0,w,w);for(let i=0;i<40;i++){const a=i*2.4+t*.3,r=(i*7)%120;g.fillStyle='rgba(255,255,255,'+(.4+.6*Math.abs(Math.sin(t*2+i)))+')';g.fillRect(128+Math.cos(a)*r,128+Math.sin(a)*r,2,2)}}
  else if(id==='ice'){g.fillStyle='#a9dcf7';g.fillRect(0,0,w,w);for(let i=0;i<6;i++){const x=((t*60+i*60)%(w+80))-40,gr=g.createLinearGradient(x,0,x+40,w);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.8)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)}}
  else if(id==='nebula'){const gr=g.createRadialGradient(128+Math.sin(t*.6)*40,128+Math.cos(t*.5)*30,10,128,128,200);gr.addColorStop(0,'#2a0a4a');gr.addColorStop(.4,'#6a1aa0');gr.addColorStop(.7,'#ff6ad5');gr.addColorStop(1,'#08030f');g.fillStyle=gr;g.fillRect(0,0,w,w);
    for(let i=0;i<10;i++){const a=i*1.3+t*.2,r=30+i*14;g.fillStyle='rgba(255,140,220,'+(.08+.08*Math.sin(t+i))+')';g.beginPath();g.ellipse(128+Math.cos(a)*r,128+Math.sin(a)*r*.7,46,26,a,0,6.283);g.fill()}
    for(let i=0;i<60;i++){const tw=.3+.7*Math.abs(Math.sin(t*3+i*7));g.fillStyle='rgba(255,255,255,'+tw+')';g.fillRect((i*53+7)%w,(i*91+t*8)%w,1.6,1.6)}}
  else if(id==='bloodmoon'){const gr=g.createRadialGradient(128,128,10,128,128,180);gr.addColorStop(0,'#ff3a3a');gr.addColorStop(.45,'#7a0a0a');gr.addColorStop(1,'#140202');g.fillStyle=gr;g.fillRect(0,0,w,w);
    for(let i=0;i<16;i++){const cx=(i*61+t*4)%w,cy=(i*97)%w,r=8+((i*13)%14);g.fillStyle='rgba(30,0,0,'+(.3+.2*Math.sin(t+i))+')';g.beginPath();g.arc(cx,cy,r,0,6.283);g.fill()}
    g.fillStyle='rgba(255,40,40,'+(.12+.1*Math.sin(t*2.2))+')';g.fillRect(0,0,w,w)}
  else{const A=new THREE.Color(cu.a),Bc=new THREE.Color(cu.b);for(let y=0;y<w;y+=8){const k=y/w;g.fillStyle=id==='genesis'?'hsl('+((t*60+y*1.4)%360)+',95%,'+(50+10*Math.sin(t*3+k*8))+'%)':A.clone().lerp(Bc,.5+.5*Math.sin(t*2+k*9)).getStyle();g.fillRect(0,y,w,8)}
    for(let i=0;i<24;i++){g.fillStyle='rgba(255,255,255,'+(.3+.5*Math.sin(t*4+i))+')';g.fillRect((i*37+t*20)%w,(i*53)%w,3,3)}}
  g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=5;g.beginPath();g.moveTo(0,128);g.lineTo(w,128);g.moveTo(128,0);g.lineTo(128,w);g.stroke();g.beginPath();g.arc(0,128,128,-1.2,1.2);g.arc(w,128,128,Math.PI-1.2,Math.PI+1.2);g.stroke();B.tx.needsUpdate=true}
function ballFx(dt){if(!ready||!ball)return;if(BANIM)drawBall(dt);const fx=SKFX[ECO.eq.ball]||{},on=!set.lag&&!!(fx.trail||fx.aura);
  if(!BF){const n=70,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3).fill(-99),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));
    const pts=new THREE.Points(g,new THREE.PointsMaterial({size:.16,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));pts.frustumCulled=false;
    const cv=document.createElement('canvas');cv.width=cv.height=64;const c2=cv.getContext('2d'),gr=c2.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');c2.fillStyle=gr;c2.fillRect(0,0,64,64);
    const aura=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false})),light=new THREE.PointLight(0xffffff,0,6),
      arcs=[0,1,2].map(()=>{const l=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,blending:THREE.AdditiveBlending}));l.frustumCulled=false;return l});
    S.add(pts,aura,light,...arcs);BF={pts,aura,light,arcs,hist:[],t:0,at:0}}
  const B=BF;B.pts.visible=B.aura.visible=on&&!!fx.aura;B.pts.visible=on;B.light.visible=true;B.arcs.forEach(l=>l.visible=on&&!!fx.arcs);
  if(!on){B.hist.length=0;B.light.intensity=0;return}
  B.t+=dt;const p=ball.position;B.hist.unshift([p.x,p.y,p.z]);if(B.hist.length>46)B.hist.pop();
  const cu=ECO.cust||{a:'#7affc8',b:'#9a6bff'},tc=fx.trail==='cust'?[new THREE.Color(cu.a),new THREE.Color(cu.b)]:(fx.trail||[0xffffff]).map(c=>new THREE.Color(c)),X=B.pts.geometry.attributes.position.array,C=B.pts.geometry.attributes.color.array;
  for(let i=0;i<46;i++){const h=B.hist[i];if(!h){X[i*3+1]=-99;continue}const f=1-i/46,c=tc[i%tc.length],j=.04*i/10;X[i*3]=h[0]+(Math.random()-.5)*j;X[i*3+1]=h[1]+(Math.random()-.5)*j;X[i*3+2]=h[2]+(Math.random()-.5)*j;C[i*3]=c.r*f;C[i*3+1]=c.g*f;C[i*3+2]=c.b*f}
  for(let j=0;j<8;j++){const i=46+j;if(!fx.orbit){X[i*3+1]=-99;continue}const a=B.t*6+j*.785,r=.22+.05*Math.sin(B.t*3+j),c=tc[j%tc.length];X[i*3]=p.x+Math.cos(a)*r;X[i*3+1]=p.y+Math.sin(a*1.3)*r;X[i*3+2]=p.z+Math.sin(a)*r;C[i*3]=c.r;C[i*3+1]=c.g;C[i*3+2]=c.b}
  B.pts.geometry.attributes.position.needsUpdate=true;B.pts.geometry.attributes.color.needsUpdate=true;
  if(fx.aura){B.aura.position.copy(p);const s=.55+.12*Math.sin(B.t*6);B.aura.scale.set(s,s,s);B.aura.material.color.copy(tc[0])}
  if(fx.light){B.light.position.copy(p);B.light.color.copy(tc[0]);B.light.intensity=1.2+.5*Math.sin(B.t*8)}
  if(fx.arcs){B.at+=dt;if(B.at>.06){B.at=0;B.arcs.forEach((l,k)=>{const pts=[];let q=V3(p.x,p.y,p.z);const d=V3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();for(let s=0;s<=5;s++){pts.push(q.clone());q=q.clone().addScaledVector(d,.1).add(V3((Math.random()-.5)*.1,(Math.random()-.5)*.1,(Math.random()-.5)*.1))}l.geometry.setFromPoints(pts);l.material.color.setHSL((B.t*.5+k*.3)%1,1,.6)})}}}
// ----- tubes (thick bolts) + screen flash -----
function tube(g,pts,r,col,op,add,tag){const cp=new THREE.CurvePath();for(let i=0;i<pts.length-1;i++)cp.add(new THREE.LineCurve3(pts[i],pts[i+1]));
  const m=new THREE.Mesh(new THREE.TubeGeometry(cp,pts.length*2,r,5,false),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,depthWrite:false,fog:false}));m.userData={tag:tag||1,op};g.add(m);return m}
function clearTubes(g){for(let i=g.children.length-1;i>=0;i--){const c=g.children[i];if(c.userData.tag){g.remove(c);c.geometry.dispose();c.material.dispose()}}}
document.body.insertAdjacentHTML('beforeend','<div id="flash"></div>');
function flashScreen(c){const e=$('flash');e.className='';void e.offsetWidth;e.className=c}
// ----- Cursed Energy: Black Flash -----
function blackFlash(){if(!ready)return;if(bfT){clearTubes(bfT.g);S.remove(bfT.g)}const g=new THREE.Group();g.position.set(H.x,RIM,H.z);S.add(g);
  const core=new THREE.Mesh(new THREE.SphereGeometry(.5,20,16),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:1,fog:false})),
    glow=new THREE.Mesh(new THREE.SphereGeometry(.9,20,16),new THREE.MeshBasicMaterial({color:0xff0a0a,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})),
    halo=new THREE.Sprite(new THREE.SpriteMaterial({map:flameTex(),color:0xff1010,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false})),
    ring=new THREE.Mesh(new THREE.RingGeometry(.4,.7,48),new THREE.MeshBasicMaterial({color:0xff1a1a,transparent:true,opacity:.95,side:2,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
  ring.rotation.x=-Math.PI/2;halo.scale.set(7,7,1);g.add(halo,glow,core,ring);
  const n=140,pg=new THREE.BufferGeometry(),X=new Float32Array(n*3),V=new Float32Array(n*3),Cc=new Float32Array(n*3),col=new THREE.Color();
  for(let i=0;i<n;i++){const a=Math.random()*6.283,b=(Math.random()-.5)*1.5,sp=3+Math.random()*6;V[i*3]=Math.cos(a)*sp;V[i*3+1]=b*sp*.7;V[i*3+2]=Math.sin(a)*sp;col.setHex([0x7a1a0c,0xb03018,0x3a0a05,0xd04a20][i%4]);Cc[i*3]=col.r;Cc[i*3+1]=col.g;Cc[i*3+2]=col.b}
  pg.setAttribute('position',new THREE.BufferAttribute(X,3));pg.setAttribute('color',new THREE.BufferAttribute(Cc,3));const dust=new THREE.Points(pg,new THREE.PointsMaterial({size:.45,vertexColors:true,transparent:true,opacity:.8,depthWrite:false,fog:false}));dust.frustumCulled=false;g.add(dust);
  bfT={g,core,glow,halo,ring,dust,V,t:0,acc:1};SHK=.8;flashScreen('bf')}
function bfTick(dt){const B=bfT;if(!B)return;B.t+=dt;const k=B.t/1.25;if(k>=1){clearTubes(B.g);S.remove(B.g);bfT=null;applyEnv();return}
  B.core.scale.setScalar(k<.12?.4+k/.12*1.7:Math.max(.05,2.1-(k-.12)*2.4));B.core.material.opacity=1-Math.max(0,k-.75)/.25;B.glow.scale.setScalar(1+k*2.8);B.glow.material.opacity=.7*(1-k);B.halo.material.opacity=1-k;B.ring.scale.setScalar(1+k*18);B.ring.material.opacity=.95*(1-k);
  const X=B.dust.geometry.attributes.position.array,d=Math.exp(-B.t*2.2);for(let i=0;i<B.V.length/3;i++){X[i*3]+=B.V[i*3]*dt*d;X[i*3+1]+=B.V[i*3+1]*dt*d-dt*.4;X[i*3+2]+=B.V[i*3+2]*dt*d}B.dust.geometry.attributes.position.needsUpdate=true;B.dust.material.opacity=.8*(1-k);
  SKY.material.color.setRGB(1,.5+.5*k,.45+.55*k);S.fog.color.setHex(0x3a1008);HEMI.color.setHex(0xff3a20);
  B.acc+=dt;if(B.acc>.045&&k<.8){B.acc=0;clearTubes(B.g);const o=V3(0,0,0),bolt=(pts,r)=>{tube(B.g,pts,r*4,0xff0a0a,.95*(1-k),true,1);tube(B.g,pts,r*1.5,0x000000,1-k*.5,false,1)};
    for(let i=0;i<8;i++){const a=Math.random()*6.283,b=(Math.random()-.4)*1.2;bolt(jag(o,V3(Math.cos(a),b,Math.sin(a)).normalize().multiplyScalar(4+Math.random()*3),5,1.6),.085)}
    for(let i=0;i<22;i++){const a=Math.random()*6.283,b=(Math.random()-.5)*1.6;bolt(jag(o,V3(Math.cos(a),b,Math.sin(a)).normalize().multiplyScalar(1.4+Math.random()*2.2),4,1.0),.045)}bolt(jag(V3(0,10,0),o,10,1.5),.1)}}
// ----- rare cutscene goal effects (they take over the whole court) -----
function cutscene(id){if(CUT)endCut();const g=new THREE.Group();S.add(g);CUT={id,g,t:0,dur:2.9,st:[],ev:0,T:[.25,.55,.85,1.15,1.45,1.8,2.15]};
  if(id==='thunder'){for(let i=0;i<14;i++){const c=new THREE.Mesh(new THREE.SphereGeometry(3+Math.random()*3,10,8),new THREE.MeshBasicMaterial({color:0x14141e,transparent:true,opacity:.9,fog:false}));c.scale.set(2.2,.5,1.6);c.position.set((Math.random()-.5)*34,19+Math.random()*3,(Math.random()-.5)*28);g.add(c)}}
  else if(id==='cosmic'){cosmicSetup(CUT)}
  else if(id==='hades'){hadesSetup(CUT)}
  else if(id==='huss'){hussSetup(CUT)}
  else if(id==='poseidon'){poseSetup(CUT)}
  else if(id==='hell'){hellSetup(CUT)}
  else if(id==='love'||id==='love2'){loveSetup(CUT)}
  else if(id==='starfall'){starSetup(CUT)}
  else if(id==='promise'){promSetup(CUT)}
  else if(id==='olympus'){olySetup(CUT)}
  else if(id==='gotham'){gothSetup(CUT)}
  else if(WFX[id]){WFX[id].setup(CUT)}
  else{const sp=new THREE.Mesh(new THREE.SphereGeometry(1,32,24),new THREE.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:.9,side:2,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));sp.position.set(H.x,RIM,H.z);sp.scale.setScalar(.1);g.add(sp);CUT.sp=sp;CUT.rg=[]}}
function endCut(){if(!CUT)return;const C0=CUT;try{if(C0.onEnd)C0.onEnd()}catch(e){console.warn('cut end',e)}try{S.remove(C0.g);C0.g.traverse(o=>{try{if(o.geometry)o.geometry.dispose();if(o.material)[].concat(o.material).forEach(m=>m&&m.dispose&&m.dispose())}catch(e){}})}catch(e){}CUT=null;if(SKY)SKY.material.color.setHex(0xffffff);if(FLOORM){FLOORM.material.color.setHex(0xffffff);FLOORM.material.emissive.setHex(0);if(FLOORM.userData.map0){FLOORM.material.map=FLOORM.userData.map0;FLOORM.material.emissiveMap=null;FLOORM.material.emissiveIntensity=1;FLOORM.material.needsUpdate=true}}FXL.forEach(l=>l.intensity=0);applyEnv()}
function strike(x,z,big){const g=CUT.g,pts=jag(V3(x+(Math.random()-.5)*2,22,z+(Math.random()-.5)*2),V3(x,big?RIM:0,z),14,big?1.6:1.2),r=big?.16:.09,m=[tube(g,pts,r*3,0x6aa8ff,.5,true,2),tube(g,pts,r*1.7,0xffe680,.8,true,2),tube(g,pts,r*.7,0xffffff,1,true,2)],
  ring=new THREE.Mesh(new THREE.RingGeometry(.3,.5,40),new THREE.MeshBasicMaterial({color:0xcfe4ff,transparent:true,opacity:.9,side:2,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})),L=fxLight(CUT.st.length);L.color.setHex(0xaad0ff);
  ring.rotation.x=-Math.PI/2;ring.position.set(x,.05,z);L.position.set(x,big?RIM+1:2,z);g.add(ring);CUT.st.push({m,ring,L,t:0,big});SHK=big?.8:.4;flashScreen('th')}
function cutTick(dt){if(!CUT)return;const C=CUT;C.t+=dt;const k=C.t/C.dur;
  if(C.id==='thunder'){const dim=k<.85?.28:lp(.28,1,(k-.85)/.15);HEMI.intensity=(set.night?.45:.9)*dim;SUN.intensity=(set.night?.5:1.6)*dim;SKY.material.color.setScalar(.2+.8*(dim-.28)/.72);
    while(C.ev<C.T.length&&C.t>=C.T[C.ev]){const big=C.ev===C.T.length-1;strike(big?H.x:(Math.random()-.5)*14,big?H.z:(Math.random()-.5)*12,big);C.ev++}
    C.st.forEach(s=>{s.t+=dt;const f=Math.max(0,1-s.t/.4);s.m.forEach(o=>o.material.opacity=o.userData.op*f);s.ring.scale.setScalar(1+s.t*30);s.ring.material.opacity=.9*f;s.L.intensity=(s.big?30:16)*f})}
  else if(C.id==='cosmic'){cosmicTick(C,dt)}
  else if(C.id==='hades'){hadesTick(C,dt)}
  else if(C.id==='huss'){hussTick(C,dt)}
  else if(C.id==='poseidon'){poseTick(C,dt)}
  else if(C.id==='hell'){hellTick(C,dt)}
  else if(C.id==='love'||C.id==='love2'){loveTick(C,dt)}
  else if(C.id==='starfall'){starTick(C,dt)}
  else if(C.id==='promise'){promTick(C,dt)}
  else if(C.id==='olympus'){olyTick(C,dt)}
  else if(C.id==='gotham'){gothTick(C,dt)}
  else if(WFX[C.id]){WFX[C.id].tick(C,dt)}
  else{const e=sm(Math.min(1,C.t/1.6));C.sp.scale.setScalar(.1+e*34);C.sp.material.opacity=C.t<1.6?.9:Math.max(0,.9*(1-(C.t-1.6)/.8));SKY.material.color.setRGB(1,.9+.1*Math.sin(C.t*8),.7);
    if(C.t>.2*(C.rg.length+1)&&C.rg.length<5){const r=new THREE.Mesh(new THREE.RingGeometry(.5,.8,48),new THREE.MeshBasicMaterial({color:[0xffe9a0,0xff9ae0,0x9ae0ff][C.rg.length%3],transparent:true,opacity:.9,side:2,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));r.rotation.x=-Math.PI/2;r.position.set(H.x,.05,H.z);C.g.add(r);C.rg.push({r,t:0})}
    C.rg.forEach(o=>{o.t+=dt;o.r.scale.setScalar(1+o.t*14);o.r.material.opacity=Math.max(0,.9-o.t*.5)});if(!C.fl&&C.t>1.5){C.fl=1;flashScreen('nv');SHK=.7}}
  if(C.t>=C.dur)endCut()}
// ----- crowd, cards with the winner's name, cheerleaders -----
function buildCrowd(){if(CR)return;const g=new THREE.Group(),pos=[],pal=[0xe03030,0x2a55d0,0x20a050,0xe0a020,0x9040d0,0xeeeeee,0x222222,0xe06020];
  const stand=(cx,cz,len,alongX,yaw)=>{for(let r=0;r<4;r++){const st=new THREE.Mesh(new THREE.BoxGeometry(alongX?len:1.1,.5,alongX?1.1:len),new THREE.MeshStandardMaterial({color:0x2a2a36,roughness:.9})),off=r*1.1;
    st.position.set(cx+(alongX?0:Math.sign(cx)*off),.25+r*.5,cz+(alongX?Math.sign(cz)*off:0));g.add(st);
    for(let i=0;i<len/.85;i++){const u=-len/2+.4+i*.85+(Math.random()-.5)*.1;pos.push({x:st.position.x+(alongX?u:0),y:.5+r*.5,z:st.position.z+(alongX?0:u),yaw,ph:Math.random()*6.28,r})}}};
  stand(0,-10.2,16,true,0);stand(-11,0,16,false,Math.PI/2);stand(11,0,16,false,-Math.PI/2);
  const n=pos.length,bod=new THREE.InstancedMesh(new THREE.BoxGeometry(.38,.5,.24),new THREE.MeshStandardMaterial({roughness:.8}),n),head=new THREE.InstancedMesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshStandardMaterial({color:0xc68642,roughness:.8}),n),col=new THREE.Color();
  for(let i=0;i<n;i++){col.setHex(pal[(Math.random()*pal.length)|0]);bod.setColorAt(i,col)}g.add(bod,head);
  const cv=document.createElement('canvas');cv.width=256;cv.height=160;const tx=new THREE.CanvasTexture(cv),cards=[];
  for(let i=0;i<10;i++){const p=pos[(Math.random()*n)|0],m=new THREE.Mesh(new THREE.PlaneGeometry(.9,.56),new THREE.MeshBasicMaterial({map:tx,side:2}));m.position.set(p.x,p.y+1.15,p.z);m.rotation.y=p.yaw;g.add(m);cards.push({m,y:p.y+1.15,ph:Math.random()*6})}
  const cl=[];for(let i=0;i<6;i++){const side=i<3?-1:1,q=new THREE.Group(),sk=new THREE.MeshStandardMaterial({color:i%2?0xff7a2a:0x8a45ff}),skin=new THREE.MeshStandardMaterial({color:0xc68642}),pom=new THREE.MeshStandardMaterial({color:0xffffff,emissive:i%2?0xff7a2a:0x8a45ff,emissiveIntensity:.5});
    const body=new THREE.Mesh(new THREE.CylinderGeometry(.14,.22,.5,12),sk);body.position.y=.85;const hd=new THREE.Mesh(new THREE.SphereGeometry(.13,12,10),skin);hd.position.y=1.28;q.add(body,hd);
    for(const sx of[-1,1]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.6,8),skin);l.position.set(sx*.08,.3,0);q.add(l)}
    const mkArm=sx=>{const a=new THREE.Group();a.position.set(sx*.17,1.08,0);const u=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.42,8),skin);u.position.y=.21;const p=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),pom);p.position.y=.46;a.add(u,p);q.add(a);return a};
    const aL=mkArm(-1),aR=mkArm(1);q.position.set(side*8.8,0,-3+(i%3)*3.5);q.rotation.y=side>0?-Math.PI/2:Math.PI/2;g.add(q);cl.push({g:q,aL,aR})}
  S.add(g);CR={g,pos,bod,head,cards,cl,tx,cv,t:0,cheer:0,d:new THREE.Object3D()}}
function cardsUpdate(){if(!CR)return;const a=+$('s0').textContent||0,b=+$('s1').textContent||0,nm=a>b?$('n0').textContent:b>a?$('n1').textContent:'GO HOOPS',c=a>b?$('n0').style.color:b>a?$('n1').style.color:'#ff7a2a',g=CR.cv.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,256,160);g.fillStyle=c||'#222';g.fillRect(0,0,256,14);g.fillRect(0,146,256,14);g.font='bold 38px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#111';g.fillText(String(nm).toUpperCase().slice(0,12),128,80);CR.tx.needsUpdate=true}
function crowdCheer(k){if(CR)CR.cheer=Math.max(CR.cheer,k)}
function crowdTick(dt){if(!CR||CUT?.id==='deathnote')return;CR.g.visible=!set.lag&&PQ<3;if(set.lag||PQ>=3)return;CR.t+=dt;CR.cheer=Math.max(0,CR.cheer-dt*.55);if((CR.f=(CR.f||0)+1)%(PQ>=2?6:3))return;const t=CR.t,c=Math.min(1,CR.cheer),d=CR.d;
  for(let i=0;i<CR.pos.length;i++){const p=CR.pos[i],j=(c>0?Math.abs(Math.sin(t*9+p.ph))*.3*c:0)+Math.sin(t*2+p.ph)*.02;d.position.set(p.x,p.y+.3+j,p.z);d.rotation.set(0,p.yaw,0);d.updateMatrix();CR.bod.setMatrixAt(i,d.matrix);d.position.y+=.42;d.updateMatrix();CR.head.setMatrixAt(i,d.matrix)}
  CR.bod.instanceMatrix.needsUpdate=true;CR.head.instanceMatrix.needsUpdate=true;
  CR.cards.forEach(cd=>{cd.m.position.y=cd.y+.25*c+Math.sin(t*3+cd.ph)*.03});
  CR.cl.forEach((q,i)=>{const sp=c>0?8:4;q.g.position.y=Math.abs(Math.sin(t*sp+i))*(c>0?.35:.12);q.aL.rotation.z=2.5+Math.sin(t*(c>0?10:5)+i)*.5;q.aR.rotation.z=-2.5-Math.sin(t*(c>0?10:5)+i+1)*.5})}
// ----- map selector (bot games; online uses your own map) -----
$('diff').insertAdjacentHTML('afterend','<div class="seg" id="mapsel">'+['Park','Arena','Rooftop','Beach'].map((n,i)=>'<button data-m="'+i+'">'+n+'</button>').join('')+'</div>');
const syncMap=()=>document.querySelectorAll('#mapsel button').forEach(b=>b.classList.toggle('on',+b.dataset.m===(set.map||0)));
document.querySelectorAll('#mapsel button').forEach(b=>b.onclick=()=>{set.map=+b.dataset.m;save();syncMap();applyEnv()});syncMap();
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`#flash{position:fixed;inset:0;z-index:4;pointer-events:none;opacity:0}
#flash.bf{animation:fbf 1.1s ease-out}@keyframes fbf{0%{opacity:1;background:#fff}6%{opacity:.95;background:#180000}30%{opacity:.85;background:radial-gradient(circle,#0000 10%,#8a0000 70%,#2a0000 100%)}100%{opacity:0}}
#flash.th{animation:fth .35s ease-out}@keyframes fth{0%{opacity:.95;background:#eaf3ff}100%{opacity:0}}
#flash.nv{animation:fnv 1.2s ease-out}@keyframes fnv{0%{opacity:0;background:#fff}30%{opacity:1;background:#fff}100%{opacity:0;background:#fff}}
.cust{display:flex;gap:8px;justify-content:center}.cust input{width:44px;height:30px;padding:0;border:1px solid #ffffff30;border-radius:6px;background:none}`}));

// ===== BATCH 3: titles, extra stats, Hell Rain, shot info text =====
const ITEM=id=>Object.values(CATS).some(c=>c[id]);
function st2(k,n){qprog(k,n==null?1:n);if(k==='wins'||k==='losses')qprog('games');const s=ECO.st2||(ECO.st2={});s[k]=(s[k]||0)+(n==null?1:n);ecoSave()}
function extraStats(){const s=ECO.st2||{},pc=(a,b)=>b?Math.round(a/b*100)+'%':'—',w=s.wins||0,l=s.losses||0;
  return [['Wins',w],['Losses',l],['Win rate',pc(w,w+l)],['Points scored',s.pts||0],['3PT %',pc(s.t3m||0,s.t3a||0)],['FG %',pc(s.fgm||0,s.att||0)],['Dunks',s.dunks||0],['Layups',s.layups||0],['Steals',s.steals||0]].map(([a,v])=>'<div><b>'+v+'</b><span>'+a+'</span></div>').join('')}
// title text drawn above a player's head (yours; other players' titles need online sync that isn't built yet)
const TSTY={
  t_owner:g=>{g.save();g.font='900 40px Impact,system-ui,sans-serif';const gr=g.createLinearGradient(0,12,0,56);gr.addColorStop(0,'#fff6b0');gr.addColorStop(.5,'#ffb000');gr.addColorStop(1,'#ff3000');
    for(const b of[44,26,10]){g.shadowColor='#ff2a00';g.shadowBlur=b;g.fillStyle=gr;g.fillText('♛ OWNER ♛',160,34)}g.shadowBlur=0;g.lineWidth=5;g.strokeStyle='#4a0000';g.strokeText('♛ OWNER ♛',160,34);g.fillStyle=gr;g.fillText('♛ OWNER ♛',160,34);g.restore()},
  t_goat:g=>{g.save();g.font='900 38px Impact,system-ui,sans-serif';const gr=g.createLinearGradient(0,12,0,56);gr.addColorStop(0,'#fff3b0');gr.addColorStop(.5,'#ffd23a');gr.addColorStop(1,'#b07a00');g.shadowColor='#ffd23a';g.shadowBlur=22;g.fillStyle=gr;g.fillText('✦ G.O.A.T ✦',160,34);g.shadowBlur=0;g.lineWidth=4;g.strokeStyle='#3a2600';g.strokeText('✦ G.O.A.T ✦',160,34);g.fillText('✦ G.O.A.T ✦',160,34);g.restore()},
  t_vip:g=>{g.save();g.font='900 38px Impact,system-ui,sans-serif';const gr=g.createLinearGradient(0,12,0,56);gr.addColorStop(0,'#b6ffd2');gr.addColorStop(1,'#1fbf6a');g.shadowColor='#2dff7a';g.shadowBlur=18;g.fillStyle=gr;g.fillText('◆ VIP ◆',160,34);g.shadowBlur=0;g.lineWidth=4;g.strokeStyle='#04301a';g.strokeText('◆ VIP ◆',160,34);g.fillText('◆ VIP ◆',160,34);g.restore()},
  t_playtester:g=>{g.save();g.font='700 30px ui-monospace,monospace';g.shadowColor='#00e5ff';g.shadowBlur=16;g.fillStyle='#8ff3ff';g.fillText('[ PLAYTESTER ]',160,34);g.restore()},
  t_holyhooper:g=>{g.save();g.strokeStyle='rgba(255,236,150,.95)';g.shadowColor='#fff2a0';g.shadowBlur=18;g.lineWidth=4;g.beginPath();g.ellipse(160,8,48,8,0,0,6.283);g.stroke();
    g.font='900 34px Impact,system-ui,sans-serif';const gr=g.createLinearGradient(0,14,0,54);gr.addColorStop(0,'#ffffff');gr.addColorStop(1,'#ffe27a');g.shadowBlur=24;g.fillStyle=gr;g.fillText('✦ HOLY HOOPER ✦',160,36);g.shadowBlur=0;g.lineWidth=3;g.strokeStyle='#7a6a20';g.strokeText('✦ HOLY HOOPER ✦',160,36);g.fillText('✦ HOLY HOOPER ✦',160,36);g.restore()}};
// ----- Hell Rain: bloody fiery pit, burning skull above the net, giant screaming skulls tearing up through the court -----
function flameTex(){if(FT)return FT;const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d'),g=c.createRadialGradient(32,40,2,32,32,30);g.addColorStop(0,'rgba(255,240,150,1)');g.addColorStop(.4,'rgba(255,110,0,.8)');g.addColorStop(1,'rgba(120,0,0,0)');c.fillStyle=g;c.fillRect(0,0,64,64);return FT=new THREE.CanvasTexture(cv)}
let BONE=null;
function boneTex(){if(BONE)return BONE;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#e8dec6');gr.addColorStop(1,'#b9a583');g.fillStyle=gr;g.fillRect(0,0,256,256);
  for(let i=0;i<2200;i++){g.fillStyle='rgba('+(90+Math.random()*60|0)+','+(70+Math.random()*40|0)+',40,'+Math.random()*.12+')';g.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*3,1+Math.random()*3)}
  g.strokeStyle='rgba(40,25,15,.7)';g.lineWidth=1.4;for(let k=0;k<9;k++){let x=Math.random()*256,y=Math.random()*256;g.beginPath();g.moveTo(x,y);for(let q=0;q<9;q++){x+=(Math.random()-.5)*28;y+=Math.random()*18;g.lineTo(x,y)}g.stroke()}
  BONE=new THREE.CanvasTexture(c);BONE.wrapS=BONE.wrapT=THREE.RepeatWrapping;return BONE}
function lavaTex(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#120403';g.fillRect(0,0,512,512);
  for(let i=0;i<2500;i++){g.fillStyle='rgba(60,20,10,'+Math.random()*.5+')';g.fillRect(Math.random()*512,Math.random()*512,2+Math.random()*6,2+Math.random()*6)}
  g.lineCap='round';g.lineJoin='round';for(let k=0;k<34;k++){let x=Math.random()*512,y=Math.random()*512;const pts=[[x,y]];for(let q=0;q<10;q++){x+=(Math.random()-.5)*90;y+=(Math.random()-.5)*90;pts.push([x,y])}
    for(const[w,col]of[[10,'rgba(255,70,0,.35)'],[5,'rgba(255,140,20,.9)'],[2,'rgba(255,230,140,1)']]){g.strokeStyle=col;g.lineWidth=w;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()}}
  return new THREE.CanvasTexture(c)}
function mkSkull(sc,pal){const g=new THREE.Group(),bone=new THREE.MeshStandardMaterial({map:boneTex(),bumpMap:boneTex(),bumpScale:.05,roughness:.85,emissive:(pal&&pal.em)||0xff3a00,emissiveIntensity:.4,color:(pal&&pal.col)||0xffffff}),tm=new THREE.MeshStandardMaterial({color:0xf2e9cf,roughness:.6}),dark=new THREE.MeshBasicMaterial({color:0x030000}),ember=new THREE.MeshBasicMaterial({color:(pal&&pal.eye)||0xff7a00});
  const add=(geo,mat,x,y,z,par)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);(par||g).add(m);return m};
  const pr=[[0,.62],[.16,.6],[.3,.54],[.4,.44],[.46,.3],[.47,.14],[.44,0],[.38,-.1],[.3,-.16],[0,-.18]].map(p=>new THREE.Vector2(p[0],p[1]));
  add(new THREE.LatheGeometry(pr,32),bone,0,.1,-.02).scale.set(1,1,1.08);
  add(new THREE.SphereGeometry(.2,14,10),bone,-.3,-.02,.3).scale.set(1,.7,.7);add(new THREE.SphereGeometry(.2,14,10),bone,.3,-.02,.3).scale.set(1,.7,.7);
  add(new THREE.SphereGeometry(.42,16,10),bone,0,.3,.14).scale.set(1,.28,.8);
  for(const sx of[-1,1]){add(new THREE.SphereGeometry(.15,14,12),dark,sx*.19,.2,.36);add(new THREE.TorusGeometry(.16,.04,8,20),bone,sx*.19,.2,.4);add(new THREE.SphereGeometry(.07,10,8),ember,sx*.19,.2,.43)}
  const nose=add(new THREE.ConeGeometry(.07,.17,3),dark,0,.02,.47);nose.rotation.x=Math.PI;
  for(let i=-4;i<=4;i++){const a=i*.17,t=add(new THREE.BoxGeometry(.065,.11+(Math.abs(i)<2?.02:0),.05),tm,Math.sin(a)*.27,-.16,Math.cos(a)*.3+.02);t.rotation.y=a}
  const jaw=new THREE.Group();jaw.position.set(0,-.18,0);g.add(jaw);add(new THREE.SphereGeometry(.34,18,12),bone,0,-.12,.08,jaw).scale.set(1,.55,.85);
  for(let i=-4;i<=4;i++){const a=i*.17,t=add(new THREE.BoxGeometry(.06,.1,.05),tm,Math.sin(a)*.25,-.02,Math.cos(a)*.27+.03,jaw);t.rotation.y=a}
  add(new THREE.SphereGeometry(.26,14,10),dark,0,-.1,0,jaw).scale.set(1,.6,.9);
  const fl=[];for(let i=0;i<26;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:flameTex(),color:pal?(i%3?pal.f1:pal.f2):(i%3?0xff5a00:0xffc400),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));sp.userData={ph:Math.random()*6,a:Math.random()*6.28,r:.25+Math.random()*.35};g.add(sp);fl.push(sp)}
  g.userData={jaw,fl};g.scale.setScalar(sc);return g}
function skullAnim(g,t,scream){const u=g.userData;u.jaw.rotation.x=.1+Math.abs(Math.sin(t*(scream?15:8)))*(scream?.85:.35);g.rotation.z=Math.sin(t*(scream?23:11))*(scream?.05:.02);
  u.fl.forEach(s=>{const k=(t*1.5+s.userData.ph)%1,r=s.userData.r;s.position.set(Math.cos(s.userData.a)*r,.4+k*1.6,Math.sin(s.userData.a)*r-.15);const z=(1.2-k*.7)*2.8;s.scale.set(z,z,1);s.material.opacity=1-k})}
function hellSetup(C){const g=C.g;C.dur=2.95;C.sk=[];
  const main=mkSkull(1.5);main.position.set(H.x,RIM+3,H.z);g.add(main);C.main=main;
  [[-9,-3],[-9,3.5],[9,-3],[9,3.5],[0,-9.5]].forEach(([x,z],i)=>{const k=mkSkull(3.6);k.position.set(x,-6,z);k.rotation.y=Math.atan2(-x,-z);g.add(k);C.sk.push({g:k,d:.15+i*.18,y0:-6,y1:2.3})});
  const m=FLOORM.material;FLOORM.userData.map0=m.map;C.lt=lavaTex();m.map=C.lt;m.emissiveMap=C.lt;m.emissive.setRGB(1,.35,.05);m.emissiveIntensity=.8;m.needsUpdate=true;
  C.L=fxLight(0);C.L.color.setHex(0xff3a10);C.L.position.set(0,4,-1);C.L.intensity=8;
  const np=360,gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(np*3),3));gg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(np*3),3));
  const X=gg.attributes.position.array,Cc=gg.attributes.color.array,col=new THREE.Color();C.pv=new Float32Array(np);
  for(let i=0;i<np;i++){X[i*3]=(Math.random()-.5)*18;X[i*3+1]=Math.random()*5;X[i*3+2]=(Math.random()-.5)*16;C.pv[i]=i<200?2+Math.random()*3:-(14+Math.random()*8);col.setHex(i<200?[0xff3a00,0xff8a00,0xffd23a][i%3]:0xff1010);Cc[i*3]=col.r;Cc[i*3+1]=col.g;Cc[i*3+2]=col.b}
  C.pt=new THREE.Points(gg,new THREE.PointsMaterial({size:.22,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));C.pt.frustumCulled=false;g.add(C.pt);flashScreen('hl')}
function hellTick(C,dt){const t=C.t,e=sm(Math.min(1,t/.6));HEMI.color.setHex(0xff2200);HEMI.intensity=.55;SUN.intensity=.5*(1-e)+.15;SKY.material.color.setRGB(1-.5*e,1-.92*e,1-.96*e);S.fog.color.setHex(0x3a0600);
  FLOORM.material.emissiveIntensity=(.6+.4*Math.sin(t*9))*e;C.L.intensity=(6+3*Math.sin(t*13))*e;
  C.sk.forEach((s,i)=>{const up=sm(Math.max(0,Math.min(1,(t-s.d)/.7)));s.g.position.y=lp(s.y0,s.y1,up);skullAnim(s.g,t*1.3+i,true)});
  C.main.position.y=RIM+3+Math.sin(t*3)*.15;skullAnim(C.main,t,true);
  const X=C.pt.geometry.attributes.position.array;for(let i=0;i<C.pv.length;i++){X[i*3+1]+=C.pv[i]*dt;if(X[i*3+1]>6||X[i*3+1]<0){X[i*3+1]=C.pv[i]>0?0:12;X[i*3]=(Math.random()-.5)*18;X[i*3+2]=(Math.random()-.5)*16}}C.pt.geometry.attributes.position.needsUpdate=true;
  SHK=Math.max(SHK,.1+.12*Math.pow(Math.sin(t*30),2));if(Math.floor(t*4)!==Math.floor((t-dt)*4)&&!set.lag)flashScreen('hl')}
$('hud').insertAdjacentHTML('beforeend','<div id="mtxt"></div>');
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`#mtxt{position:absolute;display:none;width:90px;text-align:center;font:600 11px 'Oswald',sans-serif;color:#7dffb0;line-height:1.35;text-shadow:0 1px 4px #000}
#flash.hl{animation:fhl .4s}@keyframes fhl{0%{opacity:.5;background:#ff2200}100%{opacity:0}}`}));

// ===== BATCH 4: avatars, cosmetics sync, profiles + friends + private 1v1 =====
const HEX=/^#[0-9a-f]{6}$/i,HAIRN=['Bald','Short','Afro','Dreads','Buzz','Long','Bun','Ponytail','Pigtails','Long straight','Box braids','Bob','Bun + bangs','Space buns','Long curly'];
const avDefault=()=>({skin:'#c68642',hair:1,hc:'#1a1208',jersey:'',short:'#1b1b1f',shoe:'#ffffff',num:'23',acc:0,ac:'#ff4f9a'});
function avParse(s){let o=null;try{o=typeof s==='string'?JSON.parse(s):s}catch(e){}const d=avDefault();if(!o||typeof o!=='object')return d;
  for(const k of['skin','hc','short','shoe'])if(HEX.test(o[k]))d[k]=o[k];if(HEX.test(o.jersey))d.jersey=o.jersey;d.hair=cl(+o.hair>=0?+o.hair|0:1,0,HAIRN.length-1);d.acc=cl(+o.acc>=0?+o.acc|0:0,0,7);if(HEX.test(o.ac))d.ac=o.ac;d.num=String(o.num==null?'23':o.num).replace(/[^0-9]/g,'').slice(0,2)||'0';return d}
const myAv=()=>avParse(ECO.av||{}),avStr=()=>JSON.stringify(myAv());
function applyAv(q,av){const m=q.mat;m.skin.color.set(av.skin);m.shirt.color.set(av.jersey||q.col);m.shorts.color.set(av.short);m.shoe.color.set(av.shoe);m.hair.color.set(av.hc);
  const h=q.hairG;while(h.children.length){const c=h.children[0];h.remove(c);if(c.geometry)c.geometry.dispose()}
  const add=(geo,x,y,z)=>{const o=new THREE.Mesh(geo,m.hair);o.position.set(x,y,z);o.castShadow=true;h.add(o);return o},st=av.hair;
  if(st===1||st===3||st===5||st===6)add(sqb(.41,.11,.39,.45),0,.165,-.005);
  if(st===1)add(sqb(.4,.22,.1,.45),0,.06,-.16);
  if(st===4)add(sqb(.4,.05,.38,.45),0,.185,-.005);
  if(st===2)add(new THREE.SphereGeometry(.33,18,14),0,.12,-.02).scale.y=.85;
  if(st===3)for(let i=0;i<12;i++){const a=i/12*6.283,c=add(new THREE.CylinderGeometry(.022,.018,.28,6),Math.cos(a)*.19,-.06,Math.sin(a)*.19-.02);c.rotation.set(Math.sin(a)*.2,0,-Math.cos(a)*.2)}
  if(st===5)add(sqb(.42,.46,.1,.45),0,-.05,-.18);
  if(st===6)add(new THREE.SphereGeometry(.1,12,10),0,.27,-.05);
  avExtra(q,av,add);
  const g=q.numC,lum=new THREE.Color(av.jersey||q.col);g.clearRect(0,0,128,128);g.font='900 78px Impact,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='rgba(0,0,0,.55)';g.fillStyle=(lum.r+lum.g+lum.b)/3<.5?'#fff':'#111';g.strokeText(av.num,64,70);g.fillText(av.num,64,70);q.numT.needsUpdate=true;q.av=av}
function cosPush(){if(!NET||!rtdb)return;rtdb.ref(NET.base+'/cos/'+uid).set({c:ECO.eq.cel,e:ECO.eq.eff,ti:ECO.eq.title,bd:ECO.eq.badge||'bnone',av:avStr(),t:TS()}).catch(()=>{rtdb.ref(NET.base+'/cos/'+uid).set({c:ECO.eq.cel,e:ECO.eq.eff,ti:ECO.eq.title,av:avStr(),t:TS()}).catch(()=>{})})}
function onCos(v){const N=NET;if(!N||!P[1])return;N.oc={c:String(v.c||''),e:String(v.e||'')};WFX[N.oc.e]?.preload?.();N.oav=v.av;N.oti=v.ti;N.obd=v.bd;const q=P[1];
  if(typeof v.av==='string'&&v.av.length<400)applyAv(q,avParse(v.av));
  q.g.remove(q.lab);q.lab=label(q.nm,q.col,TSTY[v.ti]?v.ti:null);q.g.add(q.lab)}
// ----- Avatar screen -----
document.body.insertAdjacentHTML('beforeend','<div id="avs" class="screen hide"><div class="card wide"><h1>Avatar</h1><div id="avp"></div><div id="avo"></div><button id="avback">Back</button></div></div>');
const AVO={skin:['#f5d0b0','#e0ac84','#c68642','#8d5524','#5a3a22','#3b2418'],hc:['#0d0d0d','#3b2414','#7a4a22','#d9a441','#c0392b','#e8e8e8','#8e44ad','#2a6bd1'],jersey:['','#e03030','#2a55d0','#20a050','#e0a020','#9040d0','#ffffff','#111111','#e06020','#20b0c0','#d040a0'],short:['#1b1b1f','#ffffff','#e03030','#2a55d0','#e0a020','#20a050'],shoe:['#ffffff','#111111','#e03030','#2a55d0','#e0a020','#39ff14']};
function prevAv(){const a=myAv();$('avp').innerHTML='<div class="pv"><i class="pr" style="background:'+(a.hair?a.hc:'transparent')+'"></i><i class="ph" style="background:'+a.skin+'"></i><i class="pb" style="background:'+(a.jersey||'#e03030')+'"><b>'+a.num+'</b></i><i class="ps" style="background:'+a.short+'"></i><i class="pl" style="background:'+a.skin+'"></i><i class="pk" style="background:'+a.shoe+'"></i></div>'}
function renderAv(){const a=myAv(),box=$('avo');box.textContent='';
  const row=(lab,key,list,isHair)=>{const d=document.createElement('div');d.className='avr';const l=document.createElement('span');l.textContent=lab;d.append(l);const w=document.createElement('div');w.className='avw';
    list.forEach((v,i)=>{const b=document.createElement('button');b.className='avc'+((isHair?a.hair===i:a[key]===v)?' on':'');if(isHair)b.textContent=HAIRN[i];else{b.style.background=v||'linear-gradient(135deg,#e03030,#2a55d0)';b.title=v||'team color'}
      b.onclick=()=>{ECO.av=Object.assign({},myAv(),isHair?{hair:i}:{[key]:v});ecoSave();renderAv()};w.append(b)});d.append(w);box.append(d)};
  row('Skin tone','skin',AVO.skin);row('Hair','hair',HAIRN,true);row('Hair color','hc',AVO.hc);row('Jersey','jersey',AVO.jersey);row('Shorts','short',AVO.short);row('Shoes','shoe',AVO.shoe);
  const n=document.createElement('div');n.className='avr';n.innerHTML='<span>Number</span>';const i=document.createElement('input');i.maxLength=2;i.value=a.num;i.oninput=()=>{ECO.av=Object.assign({},myAv(),{num:i.value});ecoSave();prevAv()};n.append(i);box.append(n);prevAv()}
$('avb').onclick=()=>{renderAv();show('avs')};$('avback').onclick=()=>show('menu');
// ----- Profiles, friends, private 1v1 invites -----
document.body.insertAdjacentHTML('beforeend','<div id="pf" class="screen hide"><div class="card pfc"><div id="pfhead"><div id="pfa"></div><div id="pfb"></div></div><div id="pfmain"><div id="pfstat"><h3>STATS</h3><table id="pft"></table></div><div id="pfside"><h2 id="pfn"></h2><p class="sub" id="pfs"></p><div id="pfbtn"></div><div class="row" id="pfsr"><input id="pfq" placeholder="Find a player (name or #id)"><button id="pfg">Find</button></div><div id="pfadm"></div><button id="pfback">BACK</button></div></div><div id="pfl"></div></div></div><div id="toast" class="hide"></div><div id="invbox" class="hide"></div>');
SCR.push('avs','pf');
function toast(s){const t=$('toast');t.textContent=s;t.classList.remove('hide');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.add('hide'),2800)}
const okImg=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(s)&&s.length<400000,SOC=u=>db.doc('social/'+u),FV=()=>firebase.firestore.FieldValue;
async function ensureProfile(){if(!db||!uid||!prof||prof.pending)return;const fk='hoops.ep.'+uid;if(localStorage.getItem(fk))return;try{const r=db.doc('profiles/'+uid);if(!(await r.get()).exists)await r.set({name:prof.name,id:prof.id});localStorage.setItem(fk,'1')}catch(e){}}
async function ensureSocial(){if(!db||!uid)return;const fk='hoops.es.'+uid;if(localStorage.getItem(fk))return;try{const r=SOC(uid);if(!(await r.get()).exists)await r.set({friends:[],inReq:[],outReq:[]});localStorage.setItem(fk,'1')}catch(e){}}
async function addFriend(to){await SOC(uid).update({outReq:FV().arrayUnion(to)});await SOC(to).update({inReq:FV().arrayUnion(uid)})}
async function acceptFriend(f){await SOC(uid).update({inReq:FV().arrayRemove(f),friends:FV().arrayUnion(f)});await SOC(f).update({outReq:FV().arrayRemove(uid),friends:FV().arrayUnion(uid)})}
async function declineFriend(f){await SOC(uid).update({inReq:FV().arrayRemove(f)});SOC(f).update({outReq:FV().arrayRemove(uid)}).catch(()=>{})}
async function removeFriend(o){await SOC(uid).update({friends:FV().arrayRemove(o)});SOC(o).update({friends:FV().arrayRemove(uid)}).catch(()=>{})}
function readImg(f,w,h,cb){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{let cw=w,ch=h,q=.9,out='';const mk=()=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d');g.fillStyle='#1b1530';g.fillRect(0,0,cw,ch);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';const k=Math.max(cw/im.width,ch/im.height),dw=im.width*k,dh=im.height*k;g.drawImage(im,(cw-dw)/2,(ch-dh)/2,dw,dh);return c.toDataURL('image/jpeg',q)};
  for(let i=0;i<12;i++){out=mk();if(out.length<=140000)break;q-=.1;if(q<.5){cw=Math.round(cw*.85);ch=Math.round(ch*.85);q=.85}}cb(out)};im.src=r.result};r.readAsDataURL(f)}
let PFTOK=0;
async function openProfile(u){if(!db||!uid||!prof){toast('Log in to view profiles');return}show('pf');const tk=++PFTOK;$('pfn').textContent='Loading…';$('pfs').textContent='';
  try{const[p,so,lb]=await Promise.all([withTO(db.doc('profiles/'+u).get(),12000,'Loading the profile'),withTO(SOC(uid).get(),12000,'Loading friends').catch(e=>{console.warn(e);return null}),withTO(db.doc('leaderboard/'+u).get(),12000,'Loading stats').catch(e=>{console.warn(e);return null})]);if(tk!==PFTOK)return;
    renderProfile(u,p.exists?p.data():{name:'Player'},so&&so.exists?so.data():{friends:[],inReq:[],outReq:[]},lb&&lb.exists?lb.data():null);addSpecBtn(u);if(!so||!lb)toast('Part of this profile did not load')}
  catch(e){if(tk!==PFTOK)return;console.warn(e);const cc=UL.find(x=>x.u===u)||(u===uid&&prof?{name:prof.name,id:prof.id}:null);if(cc){renderProfile(u,cc,{friends:[],inReq:[],outReq:[]},null);$('pfs').textContent='⚠ Showing a saved copy: '+(e&&e.message||'database did not answer');return}$('pfn').textContent='Profile didn’t load';$('pfs').textContent=e&&e.message||'';const bx=$('pfbtn');bx.textContent='';const b=document.createElement('button');b.className='pfab prim';b.innerHTML='<span>Retry</span>';b.onclick=()=>openProfile(u);bx.append(b)}}
async function listNames(box,ids,mk){box.textContent='';for(const id of ids.slice(0,30)){let d={name:'Player'};try{const s=await db.doc('profiles/'+id).get();if(s.exists)d=s.data()}catch(e){}const row=document.createElement('div');row.className='lbr';const n=document.createElement('span');n.textContent=(d.id?'#'+d.id+'  ':'')+(d.name||'Player');n.style.cursor='pointer';n.onclick=()=>openProfile(id);row.append(n);mk(row,id,d);box.append(row)}}
function renderProfile(u,d,me,st){const own=u===uid,name=d.name||'Player';nuSet(name,u);$('pfb').style.backgroundImage=okImg(d.banner)?'url('+d.banner+')':'';$('pfa').style.backgroundImage=okImg(d.pfp)?'url('+d.pfp+')':'';
  $('pfn').textContent=(d.id?'#'+d.id+' ':'')+name+(BDI[d.bd]?'  '+BDI[d.bd]:'');$('pfs').innerHTML=st&&+st.elo?rkChip(+st.elo,st.rw,st.rl):'';fillStats(st,d);
  $('pfsr').style.display=own?'flex':'none';const bx=$('pfbtn'),lst=$('pfl'),adm=$('pfadm');bx.textContent='';adm.textContent='';lst.textContent='';
  const mkb=(par,t,fn,ghost)=>{const b=document.createElement('button');b.className='pfab'+(ghost?' ghost':' prim');b.innerHTML='<span>'+t+'</span>';b.onclick=async()=>{try{await fn()}catch(e){toast(e.message||'Failed')}};par.append(b);return b};
  if(own){const pick=(t,w,h,key)=>{const inp=document.createElement('input');inp.type='file';inp.accept='image/*';inp.hidden=true;inp.onchange=()=>{if(inp.files[0])readImg(inp.files[0],w,h,async url=>{try{toast('Saving…');await withTO(db.doc('profiles/'+uid).set({[key]:url,name:prof.name,id:prof.id},{merge:true}),15000,'Saving');toast('Saved');openProfile(uid)}catch(e){toast('Could not save: '+(e.code||e.message||'unknown error'));console.warn('profile image save failed',e)}})};bx.append(inp);mkb(bx,t,()=>inp.click())};
    pick('Change picture',320,320,'pfp');pick('Change banner',1200,380,'banner');
    const box=document.createElement('div');lst.append(box);const ids=[...(me.inReq||[]).map(i=>[i,1]),...(me.friends||[]).map(i=>[i,0])];
    listNames(box,ids.map(x=>x[0]),(row,id)=>{if((me.inReq||[]).includes(id)){mkb(row,'Accept',async()=>{await acceptFriend(id);openProfile(uid)});mkb(row,'Decline',async()=>{await declineFriend(id);openProfile(uid)},1)}else{mkb(row,'1v1',()=>sendInvite(id,name),0)}});
    if(!ids.length)box.textContent='No friends yet. Find a player above and add them.'}
  else{const f=(me.friends||[]).includes(u);
    if(f){mkb(bx,'Invite to 1v1',()=>sendInvite(u,name));mkb(bx,'Remove friend',async()=>{await removeFriend(u);openProfile(u)},1)}
    else if((me.inReq||[]).includes(u)){mkb(bx,'Accept request',async()=>{await acceptFriend(u);openProfile(u)});mkb(bx,'Decline',async()=>{await declineFriend(u);openProfile(u)},1)}
    else if((me.outReq||[]).includes(u))mkb(bx,'Request sent ✓',()=>{},1);
    else mkb(bx,'ADD USER',async()=>{await addFriend(u);toast('Request sent');openProfile(u)});
    if(isAdmin())adminPanel(adm,name);else if(ISMOD)modPanel(adm,name);}}
$('pfback').onclick=()=>show('menu');$('pfb2').onclick=()=>openProfile(uid);
$('pfg').onclick=async()=>{const q=$('pfq').value.trim();if(!q)return;try{let s;if(/^#?\d+$/.test(q))s=await db.collection('profiles').where('id','==',+q.replace('#','')).limit(1).get();else s=await db.collection('profiles').where('name','==',q).limit(1).get();
  if(s.empty)toast('No player found (exact name or #id)');else openProfile(s.docs[0].id)}catch(e){toast('Search unavailable')}};
function sendInvite(to,name){if(!rtdb)return;rtdb.ref('invites/'+to).set({f:uid,n:myName(),t:TS()}).then(()=>{toast('Invite sent to '+name);startPrivate(to,name)}).catch(()=>toast('Could not send the invite (rules?)'))}
function startPrivate(o,name){curInv=o;inQ=true;show('queue');$('qs').textContent='';$('qlist').textContent='';$('qt').textContent='Waiting for '+(name||'your friend')+'…';enqueue(o);watchStats()}
let invRef=null;
function listenInvites(){if(!rtdb||!uid)return;if(invRef)invRef.off();invRef=rtdb.ref('invites/'+uid);
  invRef.on('value',s=>{const v=s.val(),b=$('invbox');if(!v||nowS()-v.t>60000||running){b.classList.add('hide');return}
    b.textContent='';const t=document.createElement('p');t.textContent=String(v.n||'Someone')+' invited you to a 1v1';b.append(t);
    const a=document.createElement('button');a.textContent='Accept';a.onclick=()=>{rtdb.ref('invites/'+uid).remove();b.classList.add('hide');startPrivate(v.f,v.n)};
    const d=document.createElement('button');d.textContent='Decline';d.className='ghost';d.onclick=()=>{rtdb.ref('invites/'+uid).remove();b.classList.add('hide')};b.append(a,d);b.classList.remove('hide')},()=>{})}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#pfb{height:120px;margin:-28px -28px 0;border-radius:16px 16px 0 0;background:linear-gradient(120deg,#4a1fa8,#ff7a2a) center/cover}
#pfa{width:96px;height:96px;border-radius:50%;border:4px solid #150b2e;margin:-48px auto 0;background:#2a2144 center/cover;position:relative}
#pfs{font-size:13px}#pfbtn,#pfadm{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}#pfbtn button,#pfadm button{flex:0 1 auto;padding:8px 14px;font-size:13px}#pfadm select,#pfadm input{padding:8px;border-radius:8px;background:#0d0d12;color:#fff;border:1px solid #ffffff22;max-width:150px}
#pfl{display:flex;flex-direction:column;gap:6px;max-height:26vh;overflow:auto;text-align:left}#pfl .lbr button{padding:6px 10px;font-size:12px}
#toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:100001;background:#000d;border:1px solid #ff7a2a;border-radius:10px;padding:10px 18px;font:600 14px 'Oswald',sans-serif}
#invbox{position:fixed;top:60px;left:50%;transform:translateX(-50%);z-index:9500;background:#16102c;border:1px solid #7a2bff;border-radius:12px;padding:12px 18px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;font:600 15px 'Oswald',sans-serif}#invbox p{margin:0}#invbox button{padding:8px 14px}
.avr{display:flex;align-items:center;gap:10px;text-align:left;margin:6px 0}.avr>span{width:84px;color:#ccd;font-size:13px}.avw{display:flex;flex-wrap:wrap;gap:6px}.avr input{width:64px;padding:8px;border-radius:8px;background:#0d0d12;color:#fff;border:1px solid #ffffff22}
.avc{min-width:30px;height:30px;padding:0 8px;border-radius:8px;border:2px solid #ffffff22;font-size:12px;box-shadow:none;background:#1b1530}.avc.on{border-color:#ff7a2a;box-shadow:0 0 10px #ff7a2a88}
.pv{display:flex;flex-direction:column;align-items:center;margin:4px auto 10px;height:150px}.pv i{display:block}.pr{width:34px;height:10px;border-radius:12px 12px 0 0;margin-bottom:-6px;z-index:1}.ph{width:30px;height:30px;border-radius:50%}.pb{width:54px;height:50px;border-radius:14px 14px 6px 6px;margin-top:2px;display:flex;align-items:center;justify-content:center}.pb b{color:#fff;font-size:18px;text-shadow:0 1px 3px #000}.ps{width:46px;height:16px;border-radius:4px}.pl{width:30px;height:20px;border-radius:0 0 8px 8px}.pk{width:44px;height:8px;border-radius:6px}`}));

// ===== BATCH 5: versus intro (banners, records, win odds) + real online names =====
$('qlist').insertAdjacentHTML('afterend','<p class="sub">Online now</p><ul id="qon"></ul>');
document.body.insertAdjacentHTML('beforeend','<div id="vs" class="hide"></div>');
const winOdds=(a,b)=>{const pa=((a.w||0)+1)/((a.w||0)+(a.l||0)+2),pb=((b.w||0)+1)/((b.w||0)+(b.l||0)+2);return Math.round(pa*(1-pb)/(pa*(1-pb)+pb*(1-pa))*100)};
async function vsData(u){if(!db||!u)return{};try{const x=await db.doc('profiles/'+u).get();return x.exists?x.data():{}}catch(e){return{}}}
function vsSide(side,d,odds,lab){const b=document.createElement('div');b.className='vb '+side;
  const ban=document.createElement('div');ban.className='vbn';if(okImg(d.banner))ban.style.backgroundImage='url('+d.banner+')';
  const pf=document.createElement('div');pf.className='vpf';if(okImg(d.pfp))pf.style.backgroundImage='url('+d.pfp+')';else pf.textContent=d.bot?'🤖':'🏀';
  const h=document.createElement('h2');h.textContent=d.name+(BDI[d.bd]?'  '+BDI[d.bd]:'');const ti=document.createElement('div');if(d.ti==='t_922'&&d.id!==1&&d.id!==542)d.ti='tnone';if(d.ti&&d.ti!=='tnone'&&TITLES[d.ti]){ti.className='tt '+d.ti;ti.textContent=TITLES[d.ti][0]}
  const rec=document.createElement('div');rec.className='vrec';rec.innerHTML=d.bot?'<span>RECORD</span><b>— / —</b>':'<span>W / L</span><b>'+(d.w||0)+' / '+(d.l||0)+'</b>';
  b.append(ban,pf,h,ti,rec);if(odds!==null){const od=document.createElement('div');od.className='vod';od.innerHTML='<span>'+(lab||'WIN ODDS')+'</span><b style="color:'+(odds>=50?'#4dff88':'#ff6a6a')+'">'+odds+'%</b>';b.append(od)}return b}
async function showVS(){const box=$('vs'),w=ECO.st2||{},me={name:myName(),id:prof&&prof.id,w:w.wins||0,l:w.losses||0,ti:ECO.eq.title,bd:ECO.eq.badge};let opp,odds;
  box.className='';box.textContent='';
  if(NET){const[mp,od]=await Promise.all([vsData(uid),vsData(NET.opp)]);Object.assign(me,{pfp:mp.pfp,banner:mp.banner});opp={name:OPP,id:od.id,w:od.w||0,l:od.l||0,ti:od.ti||NET.oti,bd:od.bd||NET.obd,pfp:od.pfp,banner:od.banner};odds=winOdds(me,opp)}
  else{const mp=await vsData(uid);Object.assign(me,{pfp:mp.pfp,banner:mp.banner});opp={name:'BOT · '+['Easy','Medium','Hard','Pro','Elite','Legend'][set.diff],bot:1,ti:null};
    const g=me.w+me.l;odds=Math.round(cl([80,60,38,18,11,6][set.diff]+(g?(me.w-me.l)/g*12:0),3,97))}
  if(!running)return;box.append(vsSide('l',me,null),(()=>{const v=document.createElement('div');v.className='vvs';v.textContent='VS';return v})(),vsSide('r',opp,odds,'YOUR CHANCE OF WINNING'));
  box.className='go';setTimeout(()=>{box.className='hide'},3500)}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#vs{position:fixed;inset:0;z-index:9400;display:flex;align-items:center;justify-content:center;gap:0;pointer-events:none;background:linear-gradient(#0000,#000a 30%,#000a 70%,#0000)}
.vb{position:relative;width:min(42vw,360px);padding:0 0 14px;background:#120d24ee;border:1px solid #ffffff22;border-radius:14px;overflow:hidden;text-align:center;color:#fff;font-family:'Oswald',sans-serif;box-shadow:0 20px 60px #000a}
.vbn{height:110px;background:linear-gradient(120deg,#4a1fa8,#ff7a2a) center/cover}.vb.r .vbn{background-image:linear-gradient(240deg,#a81f1f,#2a55d0)}
.vpf{width:84px;height:84px;margin:-42px auto 0;border-radius:50%;border:4px solid #120d24;background:#2a2144 center/cover;display:flex;align-items:center;justify-content:center;font-size:38px;position:relative}
.vb h2{margin:6px 0 2px;font:400 30px 'Bebas Neue',sans-serif;letter-spacing:3px}.vrec,.vod{display:flex;justify-content:space-between;padding:4px 22px;font-size:14px;color:#aab}.vrec b{color:#fff;font-size:20px}.vod b{color:#4dff88;font-size:22px}.vb.r .vod b{color:#ff6a6a}
.tt{display:inline-block;font:900 15px 'Bebas Neue',sans-serif;letter-spacing:3px;padding:1px 10px;border-radius:6px}.tt.t_owner{color:#ffd23a;text-shadow:0 0 12px #ff2a00,0 0 24px #ff2a00;background:#2a0500}.tt.t_goat{color:#ffd23a;text-shadow:0 0 10px #ffd23a;background:#2a1f00}.tt.t_vip{color:#6dffb0;text-shadow:0 0 10px #2dff7a;background:#04200f}.tt.t_playtester{color:#8ff3ff;text-shadow:0 0 10px #00e5ff;background:#021c22}.tt.t_holyhooper{color:#fff;text-shadow:0 0 12px #ffe27a,0 0 24px #fff2a0;background:#2a2410}
.vvs{font:400 70px 'Bebas Neue',sans-serif;color:#ff7a2a;text-shadow:0 0 24px #ff7a2a;margin:0 -14px;z-index:2;animation:vpop 3.5s both}
#vs.go .vb.l{animation:vsl 3.5s cubic-bezier(.2,.9,.3,1) both}#vs.go .vb.r{animation:vsr 3.5s cubic-bezier(.2,.9,.3,1) both}
@keyframes vsl{0%{transform:translateX(-130%)}14%{transform:none}86%{transform:none}100%{transform:translateX(-130%)}}@keyframes vsr{0%{transform:translateX(130%)}14%{transform:none}86%{transform:none}100%{transform:translateX(130%)}}
@keyframes vpop{0%,10%{transform:scale(0)}20%{transform:scale(1.4)}28%,86%{transform:scale(1)}100%{transform:scale(0)}}
#qon{list-style:none;margin:0;padding:0;max-height:140px;overflow:auto;display:flex;flex-direction:column;gap:4px}#qon li{background:#0d0d12;border-radius:8px;padding:8px 12px;font-size:14px;text-align:left}#qon li.me{border:1px solid #ff7a2a66;color:#ffb27a}`}));

// ===== BATCH 6: performance, maroon dribble bar, spectating, player sidebar, UI =====
const fxLight=i=>FXL[i%FXL.length]||{color:{setHex(){}},position:{set(){}},intensity:0};
let pfm={a:0,n:0,t:0,good:0};
function perfTick(raw){if(!(raw>0)||raw>.5)return;pfm.a+=raw;pfm.n++;pfm.t+=raw;if(pfm.t<2)return;const avg=pfm.a/pfm.n;pfm.a=pfm.n=pfm.t=0;
  if(avg>1/26&&PQ<3){PQ++;pfm.good=0;applyEnv();toast('Lowering graphics to keep the game smooth')}
  else if(avg<1/58&&PQ>0){if(++pfm.good>=5){PQ--;pfm.good=0;applyEnv()}}else pfm.good=0}
// ----- maroon curved dribble bar under your player (fills with the dribbles you have left) -----
let DB=null;
function ringArc(r1,r2,s,len){const g=new THREE.RingGeometry(r1,r2,32,1,s,len),p=g.attributes.position,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getY(i)),k=cl((r-r1)/(r2-r1),0,1),b=1-Math.abs(k-.5)*1.7;c[i*3]=.28+.62*b;c[i*3+1]=.02+.05*b;c[i*3+2]=.06+.1*b}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
function emptyGeo(){const e=new THREE.BufferGeometry();e.setAttribute('position',new THREE.BufferAttribute(new Float32Array(0),3));return e}
function dribbleBar(p,dt){if(SPEC||!ready||!p)return;
  if(!DB){const mt=o=>new THREE.MeshBasicMaterial(Object.assign({transparent:true,side:2,depthWrite:false,fog:false},o));
    DB={g:new THREE.Group(),base:new THREE.Mesh(emptyGeo(),mt({color:0x1a0408,opacity:.6})),fill:new THREE.Mesh(emptyGeo(),mt({vertexColors:true})),glow:new THREE.Mesh(emptyGeo(),mt({color:0xff1e3c,opacity:.3,blending:THREE.AdditiveBlending})),f:-1,t:0};
    DB.g.add(DB.base,DB.glow,DB.fill);S.add(DB.g)}
  const show=!!(p.ball&&running&&!paused&&!ending);DB.g.visible=show;if(!show)return;
  const f=cl(p.dl/4,0,1),L=Math.PI*1.05;DB.t+=dt;
  if(DB.f!==f){DB.f=f;[DB.base,DB.fill,DB.glow].forEach(m=>m.geometry.dispose());DB.base.geometry=ringArc(.78,1.0,-L/2,L);DB.fill.geometry=f>0?ringArc(.81,.97,-L/2,L*f):emptyGeo();DB.glow.geometry=f>0?ringArc(.7,1.08,-L/2,L*f):emptyGeo()}
  const pl=.8+.2*Math.sin(DB.t*5);DB.fill.material.color.setScalar(pl);DB.glow.material.opacity=.38*pl;
  DB.g.position.set(p.x,.04,p.z);DB.g.rotation.set(-Math.PI/2,0,Math.atan2(-Math.cos(cy),Math.sin(cy)))}
// ----- spectating -----
let SPEC=null;
function showEye(n){const e=$('eye');if(e){e.textContent='👁 '+n;e.classList.toggle('hide',!n)}}
function liveSet(){if(!NET||!rtdb)return;const r=rtdb.ref('live/'+uid);r.onDisconnect().remove();r.set({m:NET.base,o:NET.opp,t:TS()}).catch(()=>{})}
function addSpecBtn(u){if(!rtdb||u===uid)return;rtdb.ref('live/'+u).once('value').then(x=>{const v=x.val();if(v&&v.m){const b=document.createElement('button');b.textContent='👁 Spectate';b.onclick=()=>startSpec(u);$('pfbtn').prepend(b)}}).catch(()=>{})}
async function startSpec(u){if(!rtdb||!uid||running||SPEC)return;let v=null;try{v=(await rtdb.ref('live/'+u).once('value')).val()}catch(e){}
  if(!v||!v.m){toast('That match is not live');return}
  show(null);$('pause').classList.add('hide');$('hud').classList.remove('hide');document.body.classList.add('ingame');if(!ready)init();applySkin();
  const base=String(v.m),a=u,b=String(v.o);P.forEach(q=>S.remove(q.g));P=[mk(0xe03030,'…',null,null),mk(0x2a55d0,'…',null,null)];P.forEach(q=>q.rem=true);
  SPEC={base,a,b,refs:[],last:performance.now(),cos:[null,null],raf:0};flight=null;loose=null;
  $('score').innerHTML='<div class="sbt h"><em>HOME</em><small id="n0"></small><b id="s0">0</b></div><div class="sbc"><strong id="clk">LIVE</strong><small>SPECTATING</small></div><div class="sbt a"><em>AWAY</em><small id="n1"></small><b id="s1">0</b></div>';
  $('xh').style.display='none';
  const L=(p,fn)=>{const r=rtdb.ref(base+'/'+p);SPEC.refs.push(r);r.on('value',x=>{if(SPEC)fn(x)},()=>stopSpec('rules'))};
  [[a,0],[b,1]].forEach(([k,i])=>{L('state/'+k,x=>{const o=x.val();if(o)P[i].tgt=o});L('score/'+k,x=>{$('s'+i).textContent=(x.val()||{}).n||0;cardsUpdate()});
    L('names/'+k,x=>{const nm=x.val();if(nm){$('n'+i).textContent=nm;const q=P[i];q.nm=nm;q.g.remove(q.lab);q.lab=label(nm,q.col,null);q.g.add(q.lab)}});
    L('cos/'+k,x=>{const c=x.val();if(c){SPEC.cos[i]=c;const q=P[i];applyAv(q,avParse(c.av));q.g.remove(q.lab);q.lab=label(q.nm,q.col,TSTY[c.ti]?c.ti:null);q.g.add(q.lab)}})});
  L('ball',x=>{const R0=x.val();if(R0)specBall(R0)});L('players',x=>{if(!x.exists())stopSpec('ended')});
  const sr=rtdb.ref(base+'/spec/'+uid);sr.onDisconnect().remove();sr.set(true).catch(()=>{});SPEC.sr=sr;
  toast('Spectating · press Esc to leave');SPEC.raf=requestAnimationFrame(specLoop)}
function stopSpec(why){const S0=SPEC;if(!S0)return;if(CUT?.id==='deathnote')endCut();SPEC=null;cancelAnimationFrame(S0.raf);S0.refs.forEach(r=>r.off());try{S0.sr.onDisconnect().cancel();S0.sr.remove()}catch(e){}
  P.forEach(q=>S.remove(q.g));P=[];flight=null;loose=null;$('hud').classList.add('hide');document.body.classList.remove('ingame');show('menu');
  if(why==='ended')toast('The match ended');else if(why==='rules')toast('Spectating needs the database rule update')}
function specBall(R0){if(!SPEC)return;const[a,b]=P,who=R0.o===SPEC.a?a:b;a.ball=b.ball=false;
  if(R0.k==='h'){who.ball=true;who.dl=4;who.dt=0;flight=null;loose=null}
  else if(R0.k==='f'){loose=null;if(nowS()-(R0.t||0)>3000)loose={x:R0.x,y:.12,z:R0.z,vx:0,vy:0,vz:0};else if(!flight||flight.n!==R0.n){const fl=startFlight(who,{x:R0.x,y:R0.y,z:R0.z},R0.lx,R0.lz,!!R0.mk);fl.dur=R0.dur;fl.h=R0.fh;fl.n=R0.n}}
  else if(R0.k==='l'){flight=null;loose={x:R0.x,y:R0.y,z:R0.z,vx:R0.vx,vy:R0.vy,vz:R0.vz};simLoose(loose,(nowS()-R0.t)/1000)}
  else if(R0.k==='d'){const f=flight;flight=null;loose={x:R0.tx,y:RIM,z:R0.tz,vx:0,vy:-1,vz:0,dead:1};onMake(f||{by:who})}}
function specLoop(n){if(!SPEC)return;SPEC.raf=requestAnimationFrame(specLoop);const raw=(n-SPEC.last)/1e3,dt=Math.min(raw,.05);SPEC.last=n;perfTick(raw);t+=dt;
  P.forEach(q=>{const r=q.tgt;if(r){const k2=Math.min(1,dt*12),mx=r.x-q.x,mz=r.z-q.z;q.x+=mx*k2;q.z+=mz*k2;q.y=r.y;q.mv=Math.hypot(mx,mz)>.06?1:0;q.air=r.y>.05;q.ty=r.yaw;q.sp=!!r.s;
      if(q.rd!==undefined&&r.d!==q.rd){q.rd=r.d;if(q.ball){q.dh0=q.hand;q.hand=1-q.hand;q.dt=DUR}}else if(q.rd===undefined)q.rd=r.d;q.ch=r.c&&q.ball?1:0;q.m=q.ch?Math.min(1.1,q.m+dt*SR):0}
    q.dt=Math.max(0,q.dt-dt);q.fall=Math.max(0,q.fall-dt);q.fol=Math.max(0,q.fol-dt);q.stl=Math.max(0,q.stl-dt);if(q.cel){q.cel.t+=dt;if(q.cel.t>=q.cel.D)q.cel=null}q.yaw+=wr(q.ty-q.yaw)*Math.min(1,dt*14)});
  P.forEach((q,i)=>{poseBody(q,dt,P[1-i]);poseArms(q,dt)});
  const o=P.find(q=>q.ball);
  if(o)ball.position.set(o.bw[0],o.bw[1],o.bw[2]);
  else if(flight){const f=flight,a=f.a;f.t+=dt/f.dur;const k=Math.min(1,f.t);ball.position.set(a.x+(f.tx-a.x)*k,a.y+(f.ty-a.y)*k+4*f.h*k*(1-k),a.z+(f.tz-a.z)*k);
    if(f.t>=1&&(f.wait=(f.wait||0)+dt)>=.7){flight=null;if(f.make){loose={x:f.tx,y:RIM,z:f.tz,vx:0,vy:-1,vz:0,dead:1};onMake(f)}else loose={x:f.tx,y:f.kind==='rim'?RIM:.12,z:f.tz,vx:(Math.random()-.5)*2,vy:2,vz:(Math.random()-.5)*2}}}
  else if(loose){stepLoose(loose,dt);ball.position.set(loose.x,loose.y,loose.z)}
  fxTick(dt);if(CUT?.id==='deathnote'){CUT.camFn(dt,null);R.render(S,CAM);return}const mx=(P[0].x+P[1].x)/2,mz=(P[0].z+P[1].z)/2;CAM.position.lerp(V3(mx*.6,5.2,mz+9.5),1-Math.exp(-dt*2));CAM.lookAt(mx*.7,1.2,mz*.8-1);if(CAM.fov!==70){CAM.fov=70;CAM.updateProjectionMatrix()}R.render(S,CAM)}
function onMake(f){crowdCheer(1.6);LASTSC=f.by;const me=f.by===P[0],oc=SPEC?SPEC.cos[me?0:1]:((NET&&!me&&NET.oc)||null),eff=SPEC?(oc?oc.e:null):(me?ECO.eq.eff:(oc?oc.e:null)),ks=Object.keys(CELS);
  if(f.by.pre){f.by.pre=0;if(eff)burst(eff);return}
  const cid=(SPEC||!me)?(oc&&CELS[oc.c]?oc.c:ks[(Math.random()*ks.length)|0]):ECO.eq.cel;f.by.cel={id:cid,t:0,D:(NET||SPEC)?1:1.7};if(eff)burst(eff)}
// ----- player sidebar: everyone online + offline, tap to open a profile -----
document.body.insertAdjacentHTML('beforeend','<div id="side" class="closed" style="display:none"><button id="sidet">👥</button><div id="sidep"><h3>Players</h3><input id="sideq" placeholder="Search players"><div id="sidel"></div></div></div>');
$('hud').insertAdjacentHTML('beforeend','<div id="eye" class="hide"></div>');
let UL=[];
async function loadUL(){if(!db)return;try{const c=JSON.parse(localStorage.getItem('hoops.ul')||'null');if(c&&Date.now()-c.t<120000){UL=c.l;renderSide();return}const q=await db.collection('profiles').limit(2000).get();UL=q.docs.map(d=>Object.assign({u:d.id},d.data()));renderSide();localStorage.setItem('hoops.ul',JSON.stringify({t:Date.now(),l:UL.map(p=>({u:p.u,name:p.name,id:p.id,bd:p.bd,ti:p.ti}))}))}catch(e){}}
function startPresence(){if(!rtdb||startPresence.on)return;startPresence.on=1;$('side').style.display='flex';
  rtdb.ref('presence').on('value',x=>{setPraw(x);renderSide();if(QS)renderQueue()},()=>{})}
const PMISS=new Set();
function fetchMissing(){if(!db)return;const miss=Object.keys(PRES).filter(k=>!UL.some(p=>p.u===k)&&!PMISS.has(k)).slice(0,12);miss.forEach(k=>PMISS.add(k));miss.forEach(async k=>{try{const d=await db.doc('profiles/'+k).get();if(d.exists){UL.push(Object.assign({u:k},d.data()));renderSide()}}catch(e){}})}
function renderSide(){const box=$('sidel');if(!box)return;const q=($('sideq').value||'').toLowerCase(),on=[],off=[],seen=new Set();
  UL.forEach(p=>{seen.add(p.u);nuSet(p.name,p.u);(PRES[p.u]?on:off).push(p)});Object.keys(PRES).forEach(k=>{if(!seen.has(k))on.push({u:k,name:k===uid?myName():'Player'})});fetchMissing();
  const sec=(title,arr,isOn)=>{const h=document.createElement('div');h.className='sh';h.textContent=title+' ('+arr.length+')';box.append(h);
    arr.sort((a,b)=>(a.id||1e9)-(b.id||1e9)).forEach(p=>{if(q&&!String(p.name||'').toLowerCase().includes(q))return;const r=document.createElement('div'),av=document.createElement('i'),n=document.createElement('span'),st=document.createElement('em');r.className='su'+(isOn?' on':'');
      if(okImg(p.pfp))av.style.backgroundImage='url('+p.pfp+')';n.textContent=(p.id?'#'+p.id+'  ':'')+(p.name||'Player')+(BDI[p.bd]?'  '+BDI[p.bd]:'');st.textContent=isOn?(PRES[p.u]==='bot'?'in game':PRES[p.u]==='queue'?'in queue':'online'):'offline';
      r.append(av,n,st);r._u=p.u;r.onclick=()=>openProfile(p.u);box.append(r)})};
  box.textContent='';sec('Online',on,true);sec('Offline',off,false)}
$('sidet').onclick=()=>{$('side').classList.toggle('closed');if(!UL.length)loadUL()};$('sideq').oninput=renderSide;
// ----- UI: scrollable, wider, less cramped (no fullscreen needed) -----
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
html,body{height:100%}.screen{overflow-y:auto;align-items:flex-start;padding:max(12px,3vh) 12px}.screen>.card{margin:auto;max-height:none}
.card{width:min(96vw,540px);gap:14px}.card.wide{width:min(96vw,860px)}.card button{padding:13px 16px;font-size:15px}
#menu .card{width:min(96vw,760px);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}#menu .card>h1,#menu .card>.sub,#menu .card>.help,#menu .card>.seg,#menu .card>#who{grid-column:1/-1}
#items{grid-template-columns:repeat(auto-fill,minmax(170px,1fr))!important;max-height:58vh!important}#binds{max-height:52vh!important}#lbl{max-height:56vh!important}
h1{font-size:clamp(34px,7vh,58px)}
#side{position:fixed;top:0;right:0;bottom:0;z-index:11}#side.closed #sidep{display:none}body.ingame #side{display:none!important}
#sidet{position:absolute;left:-46px;top:90px;width:46px;height:46px;padding:0;border-radius:12px 0 0 12px;font-size:20px}
#sidep{width:280px;height:100%;background:#0d0a1af2;border-left:1px solid #ffffff22;padding:14px 12px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;font-family:'Oswald',sans-serif}
#sidep h3{margin:0;letter-spacing:3px;color:#c9a6ff}#sideq{padding:9px 12px;border-radius:10px;background:#16102c;border:1px solid #ffffff22;color:#fff}#sidel{display:flex;flex-direction:column;gap:5px}
.sh{margin-top:8px;font-size:12px;letter-spacing:2px;color:#99a}.su{display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:10px;background:#ffffff0a;cursor:pointer;font-size:14px}.su:hover{background:#ffffff1c}.su i{width:30px;height:30px;border-radius:50%;background:#2a2144 center/cover;flex:none}.su span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.su em{font-style:normal;font-size:11px;color:#888}.su.on em{color:#4dff88}
#eye{position:absolute;top:18px;right:20px;background:#000a;padding:6px 14px;border-radius:999px;font:600 16px 'Oswald',sans-serif;color:#fff}#eye.hide{display:none}`}));

// ===== POSEIDON: giant Poseidon rises behind the goal, throws his trident, waves + torrential rain + aqua tornado =====
let SOFT=null;
function mkPts(n,size,color){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3).fill(-99),3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({size,color,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));p.frustumCulled=false;return p}
function swirlTex(){const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d');g.clearRect(0,0,128,256);
  for(let i=0;i<26;i++){const y=i*10,gr=g.createLinearGradient(0,y,128,y+40);gr.addColorStop(0,'rgba(180,240,255,0)');gr.addColorStop(.5,'rgba(220,250,255,'+(.35+Math.random()*.5)+')');gr.addColorStop(1,'rgba(120,220,255,0)');g.fillStyle=gr;g.fillRect(0,y,128,14)}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function waterTex(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,256,256);gr.addColorStop(0,'#1c8fd0');gr.addColorStop(1,'#0a4a8a');g.fillStyle=gr;g.fillRect(0,0,256,256);
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;for(let k=0;k<40;k++){const y=Math.random()*256;g.beginPath();g.moveTo(0,y);for(let x=0;x<=256;x+=16)g.lineTo(x,y+Math.sin(x*.05+k)*5);g.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return t}
function softTex(){if(SOFT)return SOFT;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return SOFT=new THREE.CanvasTexture(c)}
let TG=null;
function toonMat(color,em){if(!TG){TG=new THREE.DataTexture(new Uint8Array([70,170,255]),3,1,THREE.LuminanceFormat);TG.minFilter=TG.magFilter=THREE.NearestFilter;TG.needsUpdate=true}return new THREE.MeshToonMaterial({color,gradientMap:TG,emissive:em||0,emissiveIntensity:.5})}
function mkTrident(m){const t=new THREE.Group(),add=(geo,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);t.add(o);return o};
  add(new THREE.CylinderGeometry(.1,.1,6.2,10),0,1.7,0);add(new THREE.ConeGeometry(.24,.8,10),0,5.2,0);
  for(const sx of[-1,1]){add(new THREE.CylinderGeometry(.09,.09,1.3,8),sx*.6,4.8,0);add(new THREE.ConeGeometry(.18,.7,8),sx*.6,5.65,0);const c=add(new THREE.CylinderGeometry(.09,.09,.8,8),sx*.3,4.1,0);c.rotation.z=sx*1.05}
  return t}
function mkPoseidon(){const g=new THREE.Group(),ol=new THREE.MeshBasicMaterial({color:0x04123a,side:THREE.BackSide}),skin=toonMat(0x2f80ea,0x0a2e7a),cloth=toonMat(0x0b2a8a,0x041a5a),gold=toonMat(0xffcf3a,0x8a5a00),white=toonMat(0xeaf8ff,0x4a7aaa),eyeW=new THREE.MeshBasicMaterial({color:0xffffff}),dark=new THREE.MeshBasicMaterial({color:0x04102a});
  const add=(geo,mat,x,y,z,par,line)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);(par||g).add(m);if(line){const o=new THREE.Mesh(geo,ol);o.scale.setScalar(1.07);m.add(o)}return m};
  add(new THREE.CylinderGeometry(1.5,2.4,2.4,28,1,true),new THREE.MeshBasicMaterial({color:0x2fb4ff,transparent:true,opacity:.5,side:2,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),0,.5,0);
  add(sqb(2.8,3.2,.15,.5),cloth,0,2.2,-.85,g,1);add(sqb(1.9,.8,1.15,.5),cloth,0,1.2,0,g,1);add(sqb(2,1.5,1.2,.5),skin,0,2.1,0,g,1);
  const hd=new THREE.Group();hd.position.y=3.45;g.add(hd);add(sqb(1.65,1.5,1.35,.5),skin,0,0,0,hd,1);
  const pup=[];for(const sx of[-1,1]){add(new THREE.SphereGeometry(.3,14,12),eyeW,sx*.4,.15,.6,hd).scale.set(1,1.1,.55);pup.push(add(new THREE.SphereGeometry(.14,10,8),dark,sx*.4,.15,.82,hd));const b=add(sqb(.7,.17,.2,.6),white,sx*.42,.52,.7,hd,1);b.rotation.z=-sx*.28}
  add(sqb(.3,.28,.3,.6),skin,0,-.1,.75,hd,1);for(const sx of[-1,1])add(new THREE.SphereGeometry(.3,10,8),white,sx*.3,-.35,.7,hd).scale.set(1.3,.5,.6);
  const mouth=add(new THREE.SphereGeometry(.34,12,10),dark,0,-.58,.64,hd);mouth.scale.set(1.2,.35,.5);
  add(new THREE.ConeGeometry(.8,1.5,16),white,0,-1.05,.35,hd,1).rotation.x=Math.PI;
  const hair=add(new THREE.SphereGeometry(.95,16,12,0,6.283,0,1.6),white,0,.2,-.05,hd,1);hair.scale.set(1,.85,1);for(const sx of[-1,1])add(sqb(.4,1.4,.5,.5),white,sx*.9,-.3,-.1,hd,1);
  for(let i=0;i<5;i++){const a=(i-2)*.5;add(new THREE.ConeGeometry(.17,.8,6),gold,Math.sin(a)*.55,.95,Math.cos(a)*.1,hd,1).rotation.z=-a*.5}
  const arm=sx=>{const sh=new THREE.Group();sh.position.set(sx*1.3,2.6,0);g.add(sh);add(new THREE.SphereGeometry(.55,14,10),skin,0,0,0,sh,1);add(sqb(.72,1.5,.72,.55),skin,0,-.75,0,sh,1);
    const el=new THREE.Group();el.position.y=-1.5;sh.add(el);add(sqb(.64,1.4,.64,.55),skin,0,-.7,0,el,1);const hand=new THREE.Group();hand.position.y=-1.5;el.add(hand);add(new THREE.SphereGeometry(.5,12,10),skin,0,0,0,hand,1);return{sh,el,hand}};
  const R=arm(1),L=arm(-1);L.sh.rotation.z=.8;const tri=mkTrident(gold);R.hand.add(tri);tri.rotation.x=Math.PI/2;tri.scale.setScalar(1.15);
  const aura=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex(),color:0x2a8cff,blending:THREE.AdditiveBlending,transparent:true,opacity:.45,depthWrite:false,fog:false}));aura.scale.set(14,14,1);aura.position.set(0,2.8,-1.5);g.add(aura);
  return{g,R,L,tri,hd,mouth,pup,aura}}
function mkFish(){const g=new THREE.Group(),c=[0xff8a2a,0xffd23a,0x2fd0ff,0xff5a8a][Math.random()*4|0],m=toonMat(c,c);const b=new THREE.Mesh(new THREE.SphereGeometry(.5,10,8),m);b.scale.set(1.7,.85,.6);g.add(b);const t=new THREE.Mesh(new THREE.ConeGeometry(.32,.6,6),m);t.rotation.z=Math.PI/2;t.position.x=-.95;g.add(t);
  const e=new THREE.Mesh(new THREE.SphereGeometry(.09,6,6),new THREE.MeshBasicMaterial({color:0x000000}));e.position.set(.55,.12,.28);g.add(e);return g}
function poseSetup(C){const g=C.g;C.dur=4.6;C.Z=mkPoseidon();C.Z.g.scale.setScalar(3);C.Z.g.position.set(H.x,-18,H.z-9.5);g.add(C.Z.g);
  C.rn=mkPts(700,.1,0x9fd0ff);g.add(C.rn);C.tp=mkPts(750,.18,0x9fe9ff);g.add(C.tp);C.sp=mkPts(260,.16,0xffffff);g.add(C.sp);C.tr=mkPts(40,.35,0x7fdcff);g.add(C.tr);C.bb=mkPts(180,.22,0xcfeaff);g.add(C.bb);
  const rp=C.rn.geometry.attributes.position.array;for(let i=0;i<700;i++){rp[i*3]=(Math.random()-.5)*26;rp[i*3+1]=Math.random()*24;rp[i*3+2]=(Math.random()-.5)*24}
  C.ta=new Float32Array(750).map(()=>Math.random()*6.283);C.th=new Float32Array(750).map(()=>Math.random());C.sv=new Float32Array(780);C.th2=[];C.wv=[];C.bl=[];C.bt=[.45,.95,1.55,2.2,2.9,3.5];C.bi=0;
  const sw=swirlTex();C.tc=[0,1,2].map(i=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(3.6-i*.9,.35,14,28,1,true).translate(0,7,0),new THREE.MeshBasicMaterial({map:sw,color:i?0xbfeaff:0x4aa8ff,transparent:true,opacity:0,side:2,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.visible=false;g.add(m);return m});
  C.ws=new THREE.Mesh(new THREE.PlaneGeometry(26,24),new THREE.MeshStandardMaterial({map:waterTex(),color:0x3a7aff,transparent:true,opacity:0,roughness:.15,metalness:.3}));C.ws.rotation.x=-Math.PI/2;C.ws.position.set(0,.08,.5);g.add(C.ws);
  C.rays=[0,1,2,3,4,5].map(i=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.1,3.2,28,16,1,true).translate(0,-14,0),new THREE.MeshBasicMaterial({color:0x7fc8ff,transparent:true,opacity:.1,side:2,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.position.set((i-2.5)*4.5,26,-4+(i%2)*6);m.rotation.z=(i-2.5)*.08;g.add(m);return m});
  C.fh=[];for(let i=0;i<14;i++){const f=mkFish();f.visible=false;g.add(f);C.fh.push({m:f,d:2.2+i*.12,x:(Math.random()-.5)*12,z:(Math.random()-.5)*10,vx:(Math.random()-.5)*7,vz:(Math.random()-.5)*5,vy:9+Math.random()*7})}
  C.wave=new THREE.Mesh(new THREE.CylinderGeometry(2.8,2.8,26,24,1,true,0,Math.PI),new THREE.MeshToonMaterial({color:0x1368e8,gradientMap:(toonMat(0),TG),transparent:true,opacity:.86,side:2}));C.wave.rotation.z=Math.PI/2;C.wave.visible=false;g.add(C.wave);
  C.foam=mkPts(160,.3,0xffffff);g.add(C.foam);
  C.p0=V3(0,0,0);C.tg=V3(H.x,.2,H.z+3.5);C.L=fxLight(1);C.L.color.setHex(0x2a8cff);flashScreen('po');popText('POSEIDON!',.2)}
function poseTick(C,dt){const t=C.t,Z=C.Z,e=sm(Math.min(1,t/.8)),sink=sm(cl((t-3.95)/.55,0,1));Z.g.position.y=lp(-18,0,e)*(1-sink)-18*sink;
  HEMI.color.setHex(0x3a7ae0);HEMI.intensity=.7;SUN.intensity=.3;SKY.material.color.setRGB(.12,.24,.55);S.fog.color.setHex(0x081a3e);FLOORM.material.color.setRGB(.45,.65,1);
  const wind=sm(cl((t-.8)/.4,0,1)),thr=sm(cl((t-1.2)/.2,0,1)),roar=t>1.2&&t<1.7?1:0;Z.R.sh.rotation.x=lp(-.3,1.6,wind)-4*thr;Z.R.el.rotation.x=-.4*wind;Z.L.sh.rotation.x=Math.sin(t*3)*.15;Z.g.rotation.y=Math.sin(t*2)*.06;
  Z.hd.rotation.x=roar?-.18:Math.sin(t*3)*.04;Z.mouth.scale.y=roar?1.5:.35+Math.abs(Math.sin(t*5))*.3;Z.pup.forEach(p=>{p.position.x=(p.position.x>0?.4:-.4)+Math.sin(t*2)*.05});Z.aura.material.opacity=(.4+.15*Math.sin(t*6))*(1-sink);
  C.L.position.set(H.x,7,H.z-6);C.L.intensity=(6+3*Math.sin(t*12))*Math.min(1,t/.4)*(1-sink);
  if(t>=1.32&&!C.rel){C.rel=1;Z.g.updateMatrixWorld(true);Z.R.hand.getWorldPosition(C.p0);C.g.attach(Z.tri);Z.tri.scale.setScalar(1.8)}
  if(C.rel&&!C.hit){const u=cl((t-1.32)/.63,0,1),a=1-u,p1=V3(H.x,26,H.z+2),p0=C.p0,p2=C.tg,
      px=a*a*p0.x+2*a*u*p1.x+u*u*p2.x,py=a*a*p0.y+2*a*u*p1.y+u*u*p2.y,pz=a*a*p0.z+2*a*u*p1.z+u*u*p2.z,dx=2*a*(p1.x-p0.x)+2*u*(p2.x-p1.x),dy=2*a*(p1.y-p0.y)+2*u*(p2.y-p1.y),dz=2*a*(p1.z-p0.z)+2*u*(p2.z-p1.z);
    Z.tri.position.set(px,py,pz);Z.tri.quaternion.setFromUnitVectors(V3(0,1,0),V3(dx,dy,dz).normalize());C.th2.unshift([px,py,pz]);if(C.th2.length>40)C.th2.pop();
    const X=C.tr.geometry.attributes.position.array;for(let i=0;i<40;i++){const h=C.th2[i];if(h){X[i*3]=h[0];X[i*3+1]=h[1];X[i*3+2]=h[2]}else X[i*3+1]=-99}C.tr.geometry.attributes.position.needsUpdate=true;
    if(u>=1){C.hit=1;C.t0=t;SHK=1;flashScreen('th');for(let i=0;i<5;i++){const w=new THREE.Mesh(new THREE.TorusGeometry(1,.22,10,56),new THREE.MeshBasicMaterial({color:i%2?0xffffff:0x2f8cff,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));w.rotation.x=Math.PI/2;w.position.set(H.x,.15,H.z+3.5);w.visible=false;C.g.add(w);C.wv.push({m:w,d:i*.2})}
      C.tc.forEach(m=>{m.visible=true;m.position.set(H.x,0,H.z+3.5)});C.ws.material.opacity=.01;const sp=C.sp.geometry.attributes.position.array;for(let i=0;i<260;i++){sp[i*3]=H.x;sp[i*3+1]=.3;sp[i*3+2]=H.z+3.5;const a2=Math.random()*6.283,r=2+Math.random()*6;C.sv[i*3]=Math.cos(a2)*r;C.sv[i*3+1]=7+Math.random()*10;C.sv[i*3+2]=Math.sin(a2)*r}}}
  if(C.hit){const k=sm(cl((t-C.t0)/.7,0,1)),cx=H.x+Math.sin(t*1.5)*1.6,cz=H.z+3.5+Math.cos(t*1.3)*1.6,fade=1-sink;
    C.tc.forEach((m,i)=>{m.position.set(cx,0,cz);m.scale.set(.2+k*.9,.3+k*1.1,.2+k*.9);m.rotation.y+=dt*(4+i*2);m.material.map.offset.y-=dt*(1.6+i);m.material.opacity=.4*k*fade});
    const tp=C.tp.geometry.attributes.position.array;for(let i=0;i<750;i++){C.ta[i]+=dt*(7-4*C.th[i]);const h=C.th[i],r=(.5+h*3.4)*k+Math.random()*.15;tp[i*3]=cx+Math.cos(C.ta[i])*r;tp[i*3+1]=h*14*k;tp[i*3+2]=cz+Math.sin(C.ta[i])*r}C.tp.geometry.attributes.position.needsUpdate=true;C.tp.material.opacity=.9*fade;
    C.wv.forEach(w=>{const u=cl((t-C.t0-w.d)/1.2,0,1);w.m.visible=u>0&&u<1;w.m.scale.setScalar(1+u*17);w.m.material.opacity=.85*(1-u)});
    C.ws.material.opacity=.6*Math.min(1,(t-C.t0)/.5)*fade;C.ws.material.map.offset.set(t*.15,t*.1);C.ws.position.y=.08+.14*Math.sin(t*5);
    const sp=C.sp.geometry.attributes.position.array;for(let i=0;i<260;i++){C.sv[i*3+1]-=24*dt;sp[i*3]+=C.sv[i*3]*dt;sp[i*3+1]+=C.sv[i*3+1]*dt;sp[i*3+2]+=C.sv[i*3+2]*dt;if(sp[i*3+1]<0){sp[i*3+1]=-99;C.sv[i*3+1]=0}}C.sp.geometry.attributes.position.needsUpdate=true;SHK=Math.max(SHK,.16*fade);
    C.rays.forEach((m,i)=>{m.material.opacity=.13*Math.min(1,(t-C.t0)/.6)*fade;m.rotation.z=(i-2.5)*.08+Math.sin(t*.8+i)*.05});
    // bubbles drift up from the water
    const bp=C.bb.geometry.attributes.position.array;for(let i=0;i<180;i++){if(bp[i*3+1]<-50||bp[i*3+1]>12){bp[i*3]=(Math.random()-.5)*20;bp[i*3+1]=Math.random()*.5;bp[i*3+2]=(Math.random()-.5)*18}bp[i*3+1]+=(2+i%5)*dt;bp[i*3]+=Math.sin(t*3+i)*.01}C.bb.geometry.attributes.position.needsUpdate=true;
    // leaping cartoon fish
    C.fh.forEach(f=>{const u=t-f.d;if(u<0||u>2.3){f.m.visible=false;return}f.m.visible=true;const y=Math.max(0,f.vy*u-12*u*u);f.m.position.set(f.x+f.vx*u,y,f.z+f.vz*u);const vy=f.vy-24*u;f.m.rotation.set(0,Math.atan2(-f.vz,f.vx),Math.atan2(vy,Math.hypot(f.vx,f.vz))*.6)});
    // the big crashing wave
    if(t>2.3&&t<3.9){const u=cl((t-2.3)/1.6,0,1);C.wave.visible=true;C.wave.position.set(0,0,lp(H.z-11,H.z+19,sm(u)));C.wave.scale.set(1,.5+Math.sin(u*Math.PI)*1.1,1);C.wave.material.opacity=.86*(1-u*.4);
      if(!C.crash&&u>.18){C.crash=1;popText('SPLASH!',0);flashScreen('po');SHK=1.2}
      const fp=C.foam.geometry.attributes.position.array;for(let i=0;i<160;i++){fp[i*3]=(Math.random()-.5)*22;fp[i*3+1]=2.6*(.5+Math.sin(u*Math.PI)*1.1)+Math.random()*.9;fp[i*3+2]=C.wave.position.z+(Math.random()-.5)*1.4}C.foam.geometry.attributes.position.needsUpdate=true}
    else{C.wave.visible=false;C.foam.visible=false}}
  C.rn.visible=t>.3;const rp=C.rn.geometry.attributes.position.array;for(let i=0;i<700;i++){rp[i*3+1]-=32*dt;if(rp[i*3+1]<0){rp[i*3+1]+=24;rp[i*3]=(Math.random()-.5)*26;rp[i*3+2]=(Math.random()-.5)*24}}C.rn.geometry.attributes.position.needsUpdate=true;C.rn.material.opacity=Math.min(.9,(t-.3)*2)*(1-sink*.8);
  while(C.bi<C.bt.length&&t>=C.bt[C.bi]){const x=(Math.random()-.5)*16,z=(Math.random()-.5)*14,pts=jag(V3(x+(Math.random()-.5)*3,24,z),V3(x,0,z),12,1.4);C.bl.push({m:[tube(C.g,pts,.2,0x6fb8ff,.5,true,2),tube(C.g,pts,.07,0xffffff,1,true,2)],t:0});flashScreen('th');SHK=Math.max(SHK,.5);C.bi++}
  C.bl.forEach(b=>{b.t+=dt;const f=Math.max(0,1-b.t/.3);b.m.forEach(o=>o.material.opacity=o.userData.op*f)})}
function popText(w,delay,size){setTimeout(()=>{const d=document.createElement('div');d.className='pt';if(size)d.style.fontSize=size;const s=document.createElement('span');s.textContent=w;d.append(s);document.body.append(d);setTimeout(()=>d.remove(),2800)},delay*1000)}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`.pt{position:fixed;left:0;right:0;top:12%;z-index:6;display:flex;justify-content:center;pointer-events:none;font-family:'Bebas Neue',Impact,sans-serif;font-size:clamp(60px,12vw,180px);line-height:1}
.pt span{background:linear-gradient(#b8dcff,#1f6bff 55%,#06208a);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:4px #fff;filter:drop-shadow(0 0 20px #1f6bff) drop-shadow(0 9px 0 #04185e);animation:hh 2.7s both}
#flash.po{animation:fpo 1.2s ease-out}@keyframes fpo{0%{opacity:.9;background:#0a3acc}100%{opacity:0}}`}));
// ===== PLAY AGAIN + HUSS HUSS HUSS =====
$('rok').insertAdjacentHTML('afterend','<button id="rplay" class="hide">Play again</button>');
$('rplay').onclick=()=>{$('pause').classList.add('hide');$('rplay').classList.add('hide');
  if(LASTNET&&rtdb&&uid){curInv=null;inQ=true;show('queue');$('qs').textContent='';$('qlist').textContent='';$('qt').textContent='Waiting for an opponent…';enqueue();watchStats()}else startGame()};
document.body.insertAdjacentHTML('beforeend','<div id="hussb" class="hide"></div>');
function starTex(col){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle=col;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?12:28;g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r)}g.closePath();g.fill();return new THREE.CanvasTexture(c)}
function hoodTex(){const c=document.createElement('canvas');c.width=256;c.height=160;const g=c.getContext('2d');g.clearRect(0,0,256,160);g.textAlign='center';g.fillStyle='#e0b828';g.font='italic 900 34px system-ui,sans-serif';g.fillText('in this town!',128,70);g.font='600 13px system-ui,sans-serif';g.fillStyle='#c8d4ff';g.fillText('beyond the rules',128,98);g.fillStyle='rgba(8,25,120,.55)';g.fillRect(70,112,116,40);return new THREE.CanvasTexture(c)}
function legTex(){const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d');g.clearRect(0,0,64,256);g.translate(32,128);g.rotate(Math.PI/2);g.textAlign='center';g.fillStyle='#e0b828';g.font='italic 900 34px system-ui,sans-serif';g.fillText('in this town!',0,12);return new THREE.CanvasTexture(c)}
function mkHuss(){const g=new THREE.Group(),B=(c,e)=>new THREE.MeshStandardMaterial({color:c,roughness:.7,emissive:c,emissiveIntensity:e||.2}),blue=B(0x1c3fd0),pale=new THREE.MeshStandardMaterial({color:0xe9e4de,roughness:.8,emissive:0x666666,emissiveIntensity:.25}),gold=new THREE.MeshBasicMaterial({color:0xd8b020});
  const add=(geo,mat,x,y,z,par)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);(par||g).add(m);return m},pl=(w,h,tx,x,y,z,par)=>add(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tx,transparent:true}),x,y,z,par);
  add(sqb(.56,.66,.32,.5),blue,0,1.35,0);add(sqb(.4,.14,.2,.6),blue,0,1.72,-.1);pl(.5,.31,hoodTex(),0,1.36,.166);
  add(new THREE.CylinderGeometry(.015,.015,.2,6),gold,-.07,1.56,.17);add(new THREE.CylinderGeometry(.015,.015,.2,6),gold,.07,1.56,.17);
  add(sqb(.34,.34,.32,.5),pale,0,1.97,0);if(FACE)pl(.24,.24,FACE,0,1.97,.165);
  add(sqb(.38,.18,.36,.5),blue,0,2.19,0);add(sqb(.39,.07,.37,.5),B(0x2a5af0,.3),0,2.1,0);pl(.1,.1,starTex('#e0b828'),0,2.2,.185);
  const arm=sx=>{const sh=new THREE.Group();sh.position.set(sx*.4,1.6,0);g.add(sh);add(sqb(.2,.36,.22,.55),blue,0,-.17,0,sh);const el=new THREE.Group();el.position.y=-.34;sh.add(el);add(sqb(.16,.36,.18,.55),pale,0,-.18,0,el);add(new THREE.SphereGeometry(.09,10,8),pale,0,-.38,0,el);return{sh,el}};
  const R=arm(1),L=arm(-1);
  add(sqb(.24,.64,.26,.55),blue,-.14,.7,0);add(sqb(.24,.64,.26,.55),blue,.14,.7,0);pl(.1,.5,legTex(),.14,.7,.14);add(sqb(.27,.12,.36,.55),B(0x1a35b8),-.14,.34,.03);add(sqb(.27,.12,.36,.55),B(0x1a35b8),.14,.34,.03);
  return{g,R,L}}
function hussText(){const b=$('hussb');b.textContent='';b.classList.remove('hide');
  [0,1,2].forEach(i=>{const s=document.createElement('span');s.textContent='HUSS';s.style.animationDelay=(i*.5)+'s';b.append(s);
    setTimeout(()=>{for(let k=0;k<9;k++){const d=document.createElement('i');d.className='hsp';const a=Math.random()*6.283,r=60+Math.random()*160,sz=40+Math.random()*90;d.style.cssText='left:calc(50% + '+(Math.cos(a)*r*1.6+(i-1)*260)+'px);top:'+(40+Math.sin(a)*r*.5+60)+'px;width:'+sz+'px;height:'+sz+'px';b.append(d)}},i*500+200)});
  setTimeout(()=>{b.classList.add('hide');b.textContent=''},3300)}
function hussSetup(C){const g=C.g;C.dur=2.95;C.G=mkHuss();C.G.g.scale.setScalar(.01);C.G.g.position.set(H.x,RIM+1.15,H.z-.3);g.add(C.G.g);
  C.stt=[0,1,2,3,4,5].map(i=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:starTex(i%2?'#ffd23a':'#7fb0ff'),transparent:true,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));m.userData={a:i*1.05,r:1.9+i*.12};g.add(m);return m});
  C.rg=[];C.sp2=[];for(let i=0;i<16;i++){const m=new THREE.Mesh(new THREE.CircleGeometry(.4+Math.random()*.7,20),new THREE.MeshBasicMaterial({color:i%3?0x2a55ff:0x8fbaff,transparent:true,opacity:.85,depthWrite:false,fog:false}));m.rotation.x=-Math.PI/2;m.position.set((Math.random()-.5)*12,.05+i*.001,(Math.random()-.5)*12-1);m.scale.setScalar(.001);g.add(m);C.sp2.push({m,d:.2+i*.09})}
  C.L=fxLight(2);C.L.color.setHex(0x3a6bff);hussText();flashScreen('th');SHK=.5}
function hussTick(C,dt){const t=C.t,G=C.G,k=cl(t/.45,0,1),c1=1.70158,out=1+(c1+1)*Math.pow(k-1,3)+c1*Math.pow(k-1,2),shrink=sm(cl((t-2.5)/.4,0,1)),s=1.6*out*(1-shrink);
  G.g.scale.setScalar(Math.max(.001,s));G.g.position.y=RIM+1.15+Math.sin(t*6)*.12;G.g.rotation.y=Math.sin(t*3)*.18;G.R.sh.rotation.z=-1.9+Math.sin(t*9)*.35;G.L.sh.rotation.z=1.9-Math.sin(t*9+1)*.35;G.R.el.rotation.z=-.4;G.L.el.rotation.z=.4;
  C.L.position.set(H.x,RIM+2.5,H.z);C.L.intensity=(6+3*Math.sin(t*14))*(1-shrink);
  C.stt.forEach((m,i)=>{const u=m.userData,a=u.a+t*3.2;m.position.set(H.x+Math.cos(a)*u.r*1.6,RIM+2.4+Math.sin(a*1.4+i)*.8,H.z-.3+Math.sin(a)*u.r);m.scale.setScalar(.45*(1-shrink));m.material.opacity=1-shrink});
  C.sp2.forEach(p=>{const u=cl((t-p.d)/.25,0,1),e=1+2.2*Math.pow(u-1,3)+1.2*Math.pow(u-1,2);p.m.scale.setScalar(Math.max(.001,u>0?e:.001));p.m.material.opacity=.85*(1-shrink)});
  if(!C.rr&&t>.25){C.rr=1;for(let i=0;i<3;i++){const w=new THREE.Mesh(new THREE.TorusGeometry(1,.15,10,56),new THREE.MeshBasicMaterial({color:i%2?0xffffff:0x3a6bff,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));w.rotation.x=Math.PI/2;w.position.set(H.x,RIM+1.1,H.z-.3);C.g.add(w);C.rg.push({m:w,d:i*.22})}}
  C.rg.forEach(w=>{const u=cl((t-.25-w.d)/1.1,0,1);w.m.scale.setScalar(1+u*9);w.m.material.opacity=.85*(1-u)});
  if(C.sh!==1&&t>.5&&t<.55){SHK=Math.max(SHK,.35)}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#hussb{position:fixed;left:0;right:0;top:10%;z-index:6;display:flex;justify-content:center;gap:2vw;pointer-events:none;font-family:'Bebas Neue',Impact,sans-serif;font-size:clamp(60px,13vw,190px);line-height:1}#hussb.hide{display:none!important}
#hussb span{opacity:0;background:linear-gradient(#b8dcff,#2a6bff 55%,#0a2fa8);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:3px #fff;filter:drop-shadow(0 0 18px #2a6bff) drop-shadow(0 8px 0 #07227a);animation:hh 2.7s both;position:relative;z-index:1}
@keyframes hh{0%{opacity:0;transform:scale(.2) rotate(-12deg) translateY(40px)}10%{opacity:1;transform:scale(1.35) rotate(4deg)}18%{transform:scale(.95)}26%,85%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.15) translateY(-30px)}}
.hsp{position:absolute;border-radius:50%;background:radial-gradient(circle,#6aa4ff 0%,#2a55ff 55%,#0a2fa8 70%,transparent 72%);animation:hsp .9s ease-out both}@keyframes hsp{0%{transform:scale(0);opacity:1}60%{opacity:.95}100%{transform:scale(1.5);opacity:0}}`}));

// ===== LOOK PASS: dribble arc + shot bar like Practical Basketball, smoother player menu =====
function ringArc(r1,r2,s,len,col){const g=new THREE.RingGeometry(r1,r2,48,1,s,len),p=g.attributes.position,c=new Float32Array(p.count*3),k=new THREE.Color(col);for(let i=0;i<p.count;i++){c[i*3]=k.r;c[i*3+1]=k.g;c[i*3+2]=k.b}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
function dribbleBar(p,dt){if(SPEC||!ready||!p)return;
  if(!DB){const mt=()=>new THREE.MeshBasicMaterial({vertexColors:true,side:2,depthWrite:false,fog:false,transparent:true});DB={g:new THREE.Group(),base:new THREE.Mesh(emptyGeo(),mt()),fill:new THREE.Mesh(emptyGeo(),mt()),f:-1};DB.fill.position.z=.004;DB.g.add(DB.base,DB.fill);S.add(DB.g)}
  const show=!!(p.ball&&running&&!paused&&!ending&&CUT?.id!=='deathnote');DB.g.visible=show;if(!show)return;
  const f=cl(p.dl/4,0,1),L=Math.PI*1.12;
  if(DB.f!==f){DB.f=f;DB.base.geometry.dispose();DB.fill.geometry.dispose();DB.base.geometry=ringArc(.85,1.2,-L/2,L,0x050505);DB.fill.geometry=f>0?ringArc(.85,1.2,-L/2,L*f,0xf0706e):emptyGeo()}
  DB.g.position.set(p.x,.04,p.z);DB.g.rotation.set(-Math.PI/2,0,Math.atan2(-Math.cos(cy),Math.sin(cy)))}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#meter{width:30px!important;height:200px!important;border:none!important;border-radius:0!important;background:rgba(255,255,255,.16)!important;overflow:hidden!important;filter:drop-shadow(0 2px 6px #000b);
  clip-path:polygon(18% 0,82% 0,100% 5%,100% 52%,64% 80%,60% 90%,76% 94%,76% 100%,24% 100%,24% 94%,40% 90%,36% 80%,0 52%,0 5%)}
#meter::after{background:#3ddc6a66!important;border-bottom:none!important;height:var(--gz,16%)!important;z-index:0}#fill{z-index:2;background:#fff}
#side{transition:transform .38s cubic-bezier(.22,1,.36,1);will-change:transform}#side.closed{transform:translateX(280px)}#side.closed #sidep{display:flex!important}
#sidet{transition:transform .25s cubic-bezier(.22,1,.36,1),background .2s}#sidet:active{transform:scale(.9)}
#side.closed .su,#side.closed #sideq,#side.closed #sidep h3{opacity:0;transform:translateX(16px)}.su,#sideq,#sidep h3{transition:opacity .3s ease .08s,transform .35s cubic-bezier(.22,1,.36,1) .05s,background .15s}`}));

// ===== BADGES (equipped buffs) =====
const perfMin=p=>p===P[0]?Math.max(.7,(hasB('b_sharp')?.8-.015*(bLv('b_sharp')-1):.84)-attrV('sh')*.008):.84;
function useAbility(p){if(hasB('b_space'))spaceMove(p)}
// Spacemaker: a big hop-back stepback away from the defender; you can shoot straight out of it (fadeaway)
function spaceMove(p){const o=P[1];if(!p.ball||p.air||p.ch||p.mvk||p.fall||p.rel||p.fin||chk||INTRO>0||(p.abc||0)>0)return;
  let dx=p.x-o.x,dz=p.z-o.z,l=Math.hypot(dx,dz);if(l<.3){dx=p.x-H.x;dz=p.z-H.z;l=Math.hypot(dx,dz)||1}dx/=l;dz/=l;
  p.mvk={id:'stepback',t:0,D:.5,h0:p.hand,nh:p.hand,dx,dz,big:1};p.ty=Math.atan2(-dx,-dz);p.abc=6-(bLv('b_space')-1);if(!NET&&o)o.cd=Math.max(o.cd,1.4);say('SPACE!')}

// ===== HADES: both players are dragged into the underworld; cinematic cutscene =====
function noiseTex(base,speck,cracks,rep){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,256,256);
  for(let i=0;i<3500;i++){g.fillStyle=speck+(Math.random()*.3)+')';g.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*3,1+Math.random()*3)}
  g.strokeStyle='rgba(0,0,0,.55)';g.lineWidth=1.5;for(let k=0;k<cracks;k++){let x=Math.random()*256,y=Math.random()*256;g.beginPath();g.moveTo(x,y);for(let q=0;q<8;q++){x+=(Math.random()-.5)*40;y+=(Math.random()-.5)*40;g.lineTo(x,y)}g.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);return t}
function runeTex(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.strokeStyle='rgba(120,210,255,.95)';g.fillStyle='rgba(120,210,255,.95)';g.lineWidth=5;
  for(const r of[236,200,120]){g.beginPath();g.arc(256,256,r,0,6.283);g.stroke()}
  for(let i=0;i<24;i++){const a=i/24*6.283;g.save();g.translate(256+Math.cos(a)*218,256+Math.sin(a)*218);g.rotate(a+Math.PI/2);g.fillRect(-4,-14,8,28);g.beginPath();g.moveTo(-12,6);g.lineTo(0,-8);g.lineTo(12,6);g.stroke();g.restore()}
  g.beginPath();for(let i=0;i<6;i++){const a=i/6*6.283-Math.PI/2;g.lineTo(256+Math.cos(a)*118,256+Math.sin(a)*118)}g.closePath();g.stroke();return new THREE.CanvasTexture(c)}
function hollowFace(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#e8f6ff';g.shadowColor='#bfe8ff';g.shadowBlur=10;g.beginPath();g.ellipse(22,27,5,7,0,0,6.283);g.ellipse(42,27,5,7,0,0,6.283);g.fill();g.shadowBlur=0;g.strokeStyle='#222';g.lineWidth=3;g.beginPath();g.moveTo(24,46);g.lineTo(40,46);g.stroke();return new THREE.CanvasTexture(c)}
function mkHadesHand(){const g=new THREE.Group(),m=new THREE.MeshStandardMaterial({color:0xcfc6ae,roughness:.8,emissive:0x331100,emissiveIntensity:.3});
  const a=new THREE.Mesh(new THREE.CylinderGeometry(.06,.09,1.8,8),m);a.position.y=-.9;g.add(a);g.add(new THREE.Mesh(sqb(.2,.07,.22,.5),m));
  for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.CylinderGeometry(.018,.022,.26,6),m);f.position.set(-.075+i*.05,.14,.02);f.rotation.x=-.5;g.add(f)}return g}
function mkClawArm(m,dk){const g=new THREE.Group(),add=(geo,mat,x,y,z,par)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);(par||g).add(o);return o};
  const up=new THREE.Group();g.add(up);add(new THREE.CylinderGeometry(.5,.42,3.4,12),m,0,-1.7,0,up);add(new THREE.SphereGeometry(.55,12,10),m,0,0,0,up);
  const fo=new THREE.Group();fo.position.y=-3.4;up.add(fo);add(new THREE.SphereGeometry(.45,12,10),m,0,0,0,fo);add(new THREE.CylinderGeometry(.42,.3,3.1,12),m,0,-1.55,0,fo);
  const hd=new THREE.Group();hd.position.y=-3.1;fo.add(hd);add(new THREE.SphereGeometry(.6,12,10),m,0,0,0,hd);
  for(let i=0;i<4;i++){const a=(i-1.5)*.5,c=add(new THREE.ConeGeometry(.17,1.5,8),dk,Math.sin(a)*.5,-.9,Math.cos(a)*.25,hd);c.rotation.x=-.5;c.rotation.z=-a*.6}
  g.userData={up,fo,hd};return g}
function limb(par,a,b,r,mat){const d=V3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length(),m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.85,l,12),mat);m.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);m.quaternion.setFromUnitVectors(V3(0,1,0),d.normalize());par.add(m);return m}
function mkHades(){const g=new THREE.Group(),rt=noiseTex('#1a1022','rgba(110,80,170,',3,2),st=noiseTex('#8fb0d8','rgba(50,80,150,',8,1),
  robe=new THREE.MeshStandardMaterial({map:rt,bumpMap:rt,bumpScale:.6,roughness:.85,color:0xb89ae0}),skin=new THREE.MeshStandardMaterial({map:st,bumpMap:st,bumpScale:.25,roughness:.55,emissive:0x0a1a3a,emissiveIntensity:.45}),
  obs=new THREE.MeshStandardMaterial({color:0x0a0710,metalness:.75,roughness:.28,emissive:0x1a0a3a,emissiveIntensity:.5}),gold=new THREE.MeshStandardMaterial({color:0xb8943a,metalness:.9,roughness:.35}),eye=new THREE.MeshBasicMaterial({color:0x9ffcff}),
  add=(geo,mat,x,y,z,par)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);(par||g).add(m);return m};
  add(new THREE.LatheGeometry([[0,0],[2.1,0],[2,.5],[1.7,1.9],[1.35,3.1],[1.2,3.7],[0,3.7]].map(p=>new THREE.Vector2(p[0],p[1])),28),robe,0,0,0);
  add(sqb(1.7,1.7,1,.4),robe,0,4,0);add(sqb(1.25,1,.25,.5),obs,0,4.1,.55);add(new THREE.TorusGeometry(.5,.07,8,20),gold,0,4.35,.68);
  for(const sx of[-1,1]){add(new THREE.SphereGeometry(.62,16,12),obs,sx*1.1,4.75,0);for(let i=0;i<3;i++)add(new THREE.ConeGeometry(.14,.6+i*.1,6),obs,sx*(1.1+i*.12),5.2+i*.1,(i-1)*.3).rotation.z=-sx*(.5+i*.2)}
  add(sqb(.5,.5,.5,.6),skin,0,5.05,0);const hd=new THREE.Group();hd.position.y=5.7;g.add(hd);add(sqb(1,1.15,.95,.4),skin,0,0,0,hd);add(sqb(.85,.14,.32,.5),skin,0,.3,.42,hd);add(new THREE.ConeGeometry(.1,.3,4),skin,0,-.05,.5,hd);
  for(const sx of[-1,1]){add(new THREE.SphereGeometry(.12,10,8),eye,sx*.25,.15,.46,hd);const eg=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex(),color:0x6ff0ff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));eg.scale.set(.7,.7,1);eg.position.set(sx*.25,.15,.5);hd.add(eg);add(new THREE.ConeGeometry(.12,.45,5),skin,sx*.55,.1,0,hd).rotation.z=-sx*1.3}
  add(new THREE.BoxGeometry(.4,.04,.05),new THREE.MeshBasicMaterial({color:0x02060f}),0,-.32,.47,hd);
  for(let i=0;i<7;i++){const a=(i-3)*.38;add(new THREE.ConeGeometry(.12,.8,6),obs,Math.sin(a)*.55,.78,Math.cos(a)*.15-.05,hd).rotation.z=-a*.5}add(new THREE.TorusGeometry(.55,.05,8,24),gold,0,.5,0,hd).rotation.x=Math.PI/2;
  const fl=[];for(let i=0;i<44;i++){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex(),color:i%2?0x3aa0ff:0xbfe8ff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));sp.userData={ph:Math.random()*6,a:Math.random()*6.28,r:.3+Math.random()*.55};g.add(sp);fl.push(sp)}
  for(const sx of[-1,1]){limb(g,[sx*1.25,4.6,0],[sx*1.55,3.6,.8],.3,robe);limb(g,[sx*1.55,3.6,.8],[sx*1.35,3.4,1.8],.24,skin);add(sqb(.4,.2,.42,.5),skin,sx*1.35,3.35,1.95);for(let i=0;i<4;i++)add(new THREE.CylinderGeometry(.04,.03,.4,6),skin,sx*1.35+(i-1.5)*.1,3.3,2.25).rotation.x=1.2}
  limb(g,[1.35,.8,1.95],[1.35,7.4,1.95],.07,gold);for(const x of[-.35,0,.35])add(new THREE.ConeGeometry(.1,.7,6),obs,1.35+x,7.6+(x?0:.3),1.95);
  const bf=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex(),color:0x4aa8ff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));bf.scale.set(1.8,2.6,1);bf.position.set(1.35,8,1.95);g.add(bf);
  const orb=add(new THREE.SphereGeometry(.4,14,12),new THREE.MeshBasicMaterial({color:0x4aa8ff}),-1.35,3.9,2.2);const og=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex(),color:0x4aa8ff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));og.scale.set(2.6,2.6,1);orb.add(og);
  g.userData={fl,orb,hd,bf};return g}
function mkSword(){const g=new THREE.Group(),bl=new THREE.MeshStandardMaterial({color:0x14080a,metalness:.9,roughness:.25,emissive:0x8a0a0a,emissiveIntensity:.8}),gd=new THREE.MeshStandardMaterial({color:0xcaa24a,metalness:.8,roughness:.3});
  const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m};
  add(new THREE.BoxGeometry(.09,1.3,.025),bl,0,-.75,0);add(new THREE.ConeGeometry(.045,.2,4),bl,0,-1.5,0).rotation.x=Math.PI;add(new THREE.BoxGeometry(.42,.05,.07),gd,0,-.1,0);add(new THREE.CylinderGeometry(.03,.03,.22,8),gd,0,.03,0);add(new THREE.SphereGeometry(.05,8,8),gd,0,.16,0);
  g.userData.gl=add(new THREE.BoxGeometry(.2,1.3,.1),new THREE.MeshBasicMaterial({color:0xff2a1a,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}),0,-.75,0);return g}
function buildUW(){const g=new THREE.Group(),lt=lavaTex();lt.wrapS=lt.wrapT=THREE.RepeatWrapping;lt.repeat.set(6,6);
  const rk=noiseTex('#3a3340','rgba(18,14,24,',16,3),rock=new THREE.MeshStandardMaterial({map:rk,bumpMap:rk,bumpScale:.8,roughness:.95,color:0xbbaacc}),bone=new THREE.MeshStandardMaterial({map:boneTex(),bumpMap:boneTex(),bumpScale:.04,roughness:.85}),metal=new THREE.MeshStandardMaterial({color:0x1a1620,metalness:.8,roughness:.4}),
    add=(geo,mat,x,y,z,par)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);(par||g).add(m);return m},PB={em:0x2a6aff,eye:0x6fe0ff,f1:0x3aa0ff,f2:0xbfe8ff};
  add(new THREE.CircleGeometry(45,48),new THREE.MeshStandardMaterial({map:lt,emissiveMap:lt,emissive:new THREE.Color(1,.35,.05),emissiveIntensity:.9,color:0x888888,roughness:1}),0,0,0).rotation.x=-Math.PI/2;
  const wr2=noiseTex('#2a2230','rgba(10,8,16,',22,12);add(new THREE.CylinderGeometry(46,46,46,48,1,true),new THREE.MeshStandardMaterial({map:wr2,bumpMap:wr2,bumpScale:1,roughness:1,side:THREE.BackSide,color:0x887799}),0,20,0);
  const dais=add(new THREE.CylinderGeometry(7,7.4,.6,40),rock,0,.3,0);const rn=add(new THREE.CircleGeometry(6.6,48),new THREE.MeshBasicMaterial({map:runeTex(),transparent:true,opacity:.75,blending:THREE.AdditiveBlending,depthWrite:false}),0,.63,0);rn.rotation.x=-Math.PI/2;g.userData.rune=rn;
  add(new THREE.BoxGeometry(22,.5,4),rock,-13.5,.25,.8);for(const z of[-1.1,2.7])add(new THREE.BoxGeometry(22,.9,.3),rock,-13.5,.7,z);
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2+.3,x=Math.cos(a)*17,z=Math.sin(a)*17-4;add(new THREE.CylinderGeometry(.7,.95,7,14),rock,x,3.5,z);add(new THREE.CylinderGeometry(1.1,.7,.5,14),rock,x,7.2,z);const sk=mkSkull(.9,PB);sk.position.set(x,8,z);sk.rotation.y=Math.atan2(-x,-z-4);g.add(sk);
    add(new THREE.CylinderGeometry(.9,.5,.5,12),metal,x,7.6,z);for(let k=0;k<3;k++){const f=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex(),color:0x3aa0ff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));f.scale.set(1.6,2.6,1);f.position.set(x,9.6+k*.4,z);f.userData={ph:Math.random()*6};g.add(f);(g.userData.fire=g.userData.fire||[]).push(f)}}
  add(new THREE.BoxGeometry(11,9,2.8),rock,0,4.5,-15.5);add(new THREE.BoxGeometry(8.5,1.4,6),rock,0,.9,-12);add(new THREE.BoxGeometry(5.5,3,.8),rock,0,3.2,-13.9);for(let i=-4;i<=4;i++)add(new THREE.ConeGeometry(.4,2.6,6),bone,i*1.15,9.6,-15.6);
  const H2=mkHades();H2.position.set(0,1.6,-12.4);H2.scale.setScalar(1.35);g.add(H2);g.userData.H=H2;
  for(let i=0;i<28;i++){const a=Math.random()*6.283,r=14+Math.random()*28,c=add(new THREE.ConeGeometry(.9+Math.random()*1.2,5+Math.random()*8,8),rock,Math.cos(a)*r,24,Math.sin(a)*r);c.rotation.x=Math.PI}
  for(let i=0;i<14;i++){const a=Math.random()*6.283,r=10+Math.random()*30;add(new THREE.DodecahedronGeometry(.5+Math.random()*1.4,0),rock,Math.cos(a)*r,.4,Math.sin(a)*r)}
  const so=mkPts(320,.22,0x9fe0ff),sp=so.geometry.attributes.position.array;for(let i=0;i<320;i++){sp[i*3]=(Math.random()-.5)*60;sp[i*3+1]=Math.random()*20;sp[i*3+2]=(Math.random()-.5)*60}g.add(so);g.userData.so=so;
  const em=mkPts(160,.14,0xff7a2a),ep=em.geometry.attributes.position.array;for(let i=0;i<160;i++){ep[i*3]=(Math.random()-.5)*50;ep[i*3+1]=Math.random()*10;ep[i*3+2]=(Math.random()-.5)*50}g.add(em);g.userData.em=em;
  g.position.y=-100;return g}
function hadesSetup(C){const g=C.g,sc=(LASTSC&&P.includes(LASTSC))?LASTSC:P[0],op=P.find(q=>q!==sc)||P[1];C.dur=21.2;C.sc=sc;C.op=op;
  const mkc=q=>{const c=mk(q.col,q.nm,q.av,null);c.lab.visible=false;c.x=q.x;c.z=q.z;c.yaw=c.ty=q.yaw;c.g.visible=false;return c};C.c1=mkc(sc);C.c2=mkc(op);C.c2.g.visible=true;
  C.col0={};for(const k in C.c2.mat)C.col0[k]=C.c2.mat[k].color.clone();C.hf=hollowFace();
  C.pits=[sc,op].map(q=>{const gr=new THREE.Group();gr.position.set(q.x,.03,q.z);const pit=new THREE.Mesh(new THREE.CircleGeometry(1.7,32),new THREE.MeshBasicMaterial({color:0x050000,transparent:true,opacity:0}));pit.rotation.x=-Math.PI/2;gr.add(pit);
    const rg=new THREE.Mesh(new THREE.RingGeometry(1.6,2.2,32),new THREE.MeshBasicMaterial({color:0xff4a10,transparent:true,opacity:0,blending:THREE.AdditiveBlending,side:2,depthWrite:false}));rg.rotation.x=-Math.PI/2;gr.add(rg);
    const hs=[-.2,.2].map(x=>{const h=mkHadesHand();h.position.set(x,-2,0);gr.add(h);return h});g.add(gr);return{gr,pit,rg,hs,q}});
  C.uw=buildUW();C.uw.visible=false;g.add(C.uw);C.sw=mkSword();C.sw.visible=false;C.c1.arms[1].el.add(C.sw);C.sw.position.y=-A2-.04;
  const gf=()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex(),color:0x3aff6a,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));s.scale.set(.001,.001,1);return s};
  C.ef=[gf(),gf()];C.ef[0].position.set(-.1,.86,.2);C.ef[1].position.set(.1,.86,.2);C.ef.forEach(s=>C.c1.torso.add(s));
  C.sf=[gf(),gf()];C.sf.forEach((s,i)=>{s.material.color.setHex(0xdff8ff);s.position.set(i?.1:-.1,.86,.2);C.c2.torso.add(s)});
  C.fl=[];for(let j=0;j<16;j++){const s=gf();s.material.color.setHex(0x5aff7a);C.c1.torso.add(s);C.fl.push(s)}
  const GP={em:0x1aff5a,col:0xb8ffc8,eye:0x7aff9a,f1:0x1aff4a,f2:0xc8ffd0},gm=new THREE.MeshStandardMaterial({map:boneTex(),bumpMap:boneTex(),bumpScale:.05,roughness:.8,color:0xa8ffb8,emissive:0x0a5a1a,emissiveIntensity:.5}),dk=new THREE.MeshStandardMaterial({color:0x0c2a14,roughness:.5,emissive:0x0a5a1a,emissiveIntensity:.4});
  C.gs=new THREE.Group();C.gs.visible=false;C.sk=mkSkull(5,GP);C.gs.add(C.sk);C.arms=[-1,1].map(sx=>{const a=mkClawArm(gm,dk);a.position.set(sx*3.4,-1.8,.6);C.gs.add(a);return a});g.add(C.gs);
  for(let i=0;i<7;i++){const v=new THREE.Mesh(new THREE.SphereGeometry(.9-i*.07,10,8),gm);v.position.set(0,-2.6-i*1.1,-.6-i*.4);C.gs.add(v)}
  C.tp=mkPts(140,.2,0x5aff8a);g.add(C.tp);C.sl=mkPts(150,.17,0x5aff8a);g.add(C.sl);C.gp=mkPts(160,.2,0x4aff7a);g.add(C.gp);C.gv=new Float32Array(480);
  const np=180,gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(np*3).fill(-999),3));C.ep=new THREE.Points(gg,new THREE.PointsMaterial({size:.16,color:0xff5a20,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));C.ep.frustumCulled=false;g.add(C.ep);C.ev=new Float32Array(np*3);
  C.fog0=[S.fog.color.getHex(),S.fog.near,S.fog.far];C.hl=[0,1,2,3,4,5].map(i=>fxLight(i));C.hl[0].color.setHex(0x4aa8ff);C.hl[1].color.setHex(0xff5a1a);C.hl[2].color.setHex(0x3a8aff);C.hl[3].color.setHex(0x9a5aff);C.hl[4].color.setHex(0x3aff6a);C.hl[5].color.setHex(0x2aff5a);
  C.onEnd=()=>{P.forEach(q=>q.g.visible=true);[C.c1,C.c2].forEach(c=>S.remove(c.g));S.fog.color.setHex(C.fog0[0]);S.fog.near=C.fog0[1];S.fog.far=C.fog0[2];document.body.classList.remove('cine');$('fade').style.opacity=0;CUT&&(CUT.camFn=null)};
  C.camFn=dt=>hadesCam(C,dt);flashScreen('hl')}
function hadesCam(C,dt){const t=C.t,U=-100,c1=C.c1,c2=C.c2,OX=1.5;let px,py,pz,lx,ly,lz;
  if(t<2){const p=t/2;px=C.sc.x+lp(2.4,3.4,p);py=lp(2.2,3,p);pz=C.sc.z+lp(3.2,4.2,p);lx=C.op.x;ly=lp(.8,.3,p);lz=C.op.z}
  else if(t<3.45){const p=(t-2)/1.45;px=C.sc.x+lp(2,1,p);py=lp(4,7,p);pz=C.sc.z+lp(4,3,p);lx=C.sc.x;ly=lp(.8,-1.4,p);lz=C.sc.z}
  else if(t<5.2){const p=sm((t-3.45)/1.75);px=lp(-9,-4,p);py=U+lp(2.2,4.8,p);pz=lp(9,6,p);lx=0;ly=U+4;lz=-10}
  else if(t<6.6){px=OX-2+Math.sin(t)*.2;py=U+.9;pz=c1.z+2.6;lx=OX;ly=U+1.3;lz=c1.z-1.5}
  else if(t<8){px=OX+2.9;py=U+1.25;pz=c1.z+.2;lx=OX;ly=U+1.25;lz=c1.z-.4}
  else if(t<8.9){const p=(t-8)/.9;px=OX+lp(2.2,1.5,p);py=U+lp(1,1.35,p);pz=-1.6;lx=OX;ly=U+1.45;lz=-1.9}
  else if(t<9.9){const p=sm(cl((t-8.9)/1,0,1));px=OX+lp(.95,.28,p);py=U+1.68;pz=c1.z-lp(.95,.5,p);lx=OX;ly=U+1.7;lz=c1.z}
  else if(t<11.4){px=OX+3.2;py=U+1.45;pz=-2.1;lx=OX;ly=U+1.45;lz=-2.1}
  else if(t<13.1){px=5.2;py=U+1.5;pz=-2.2;lx=OX;ly=U+1.2;lz=-2.5}
  else if(t<14.4){const p=(t-13.1)/1.3;px=OX+lp(3,1.8,p);py=U+lp(1,.7,p);pz=-1.8;lx=OX;ly=U+.3;lz=-2.6}
  else if(t<15.6){px=OX+.6;py=U+1.4;pz=-.1;lx=OX;ly=U+1.6;lz=-2.5}
  else if(t<17){px=OX+.9;py=U+1.55;pz=1.7;lx=OX;ly=U+1.35;lz=-1}
  else if(t<18.9){const sp=C.skp||V3(OX,U+4,-9);px=OX+1.8;py=U+1.7;pz=2.9;lx=sp.x;ly=sp.y;lz=sp.z}
  else if(t<19.6){px=7;py=U+2.3;pz=-2.8;lx=OX;ly=U+1.6;lz=-2.8}
  else{const sp=C.skp||V3(OX,U+2,-3.5);px=4.6;py=U+2.8;pz=-.4;lx=sp.x;ly=sp.y;lz=sp.z}
  CAM.position.set(px,py,pz);if(SHK>.002){CAM.position.add(V3((Math.random()-.5)*SHK,(Math.random()-.5)*SHK,(Math.random()-.5)*SHK));SHK*=.9}CAM.lookAt(lx,ly,lz);if(CAM.fov!==58){CAM.fov=58;CAM.updateProjectionMatrix()}}
function hadesTick(C,dt){const t=C.t,U=-100,TOP=U+.6,c1=C.c1,c2=C.c2,uw=t>=3.45&&t<20.75,OX=1.5,OZ=-2.5,sc=C.sc,vv=V3(0,0,0);
  if(!C.init){C.init=1;P.forEach(q=>q.g.visible=false);sc.g.visible=true;document.body.classList.add('cine');popText('HADES',.2,'clamp(60px,12vw,180px)')}
  C.uw.visible=uw;if(uw&&!C.fc){C.fc=1;c1.yaw=c1.ty=Math.PI;c2.yaw=c2.ty=0}$('fade').style.opacity=((t>3&&t<3.45)||(t>20.3&&t<20.8))?1:0;
  if(t>=20.75&&C.camFn){C.camFn=null;P.forEach(q=>q.g.visible=true);c1.g.visible=c2.g.visible=false;C.gs.visible=false}
  if(t<3.45){// the opponent is dragged down first, then suddenly you are
    const A=C.pits[1],B=C.pits[0],e1=sm(cl((t-.15)/.5,0,1)),d1=sm(cl((t-.8)/1.3,0,1)),e2=sm(cl((t-1.95)/.3,0,1)),d2=sm(cl((t-2.05)/.85,0,1));
    A.pit.material.opacity=e1;A.rg.material.opacity=.9*e1;A.rg.scale.setScalar(.6+e1*.6+Math.sin(t*9)*.04);A.hs.forEach((h,i)=>{h.position.y=lp(-2,.35,sm(cl((t-.3-i*.12)/.45,0,1)))-d1*3.4});
    B.pit.material.opacity=e2;B.rg.material.opacity=.9*e2;B.rg.scale.setScalar(.6+e2*.6+Math.sin(t*9)*.04);B.hs.forEach((h,i)=>{h.position.y=lp(-2,.35,sm(cl((t-1.95-i*.05)/.2,0,1)))-d2*3.4});
    c2.air=true;c2.y=0;c2.mv=0;poseBody(c2,dt,c1);poseArms(c2,dt);c2.g.position.y=-d1*3.4-.18*Math.abs(Math.sin(t*13))*(1-d1);c2.g.rotation.z=Math.sin(t*22)*.09*(1-d1);c2.g.visible=d1<1;
    if(t>=1.95){sc.g.visible=false;c1.g.visible=d2<1;c1.air=true;c1.y=0;c1.mv=0;poseBody(c1,dt,c2);poseArms(c1,dt);c1.g.position.y=-d2*3.4;c1.g.rotation.z=Math.sin(t*26)*.07*(1-d2)}
    SHK=Math.max(SHK,.2*Math.max(e1,e2))}
  if(uw){const H2=C.uw.userData.H,hu=H2.userData,hl=C.hl;
    S.fog.color.setHex(0x0b0410);S.fog.near=16;S.fog.far=80;SKY.visible=false;HEMI.color.setHex(0x6a4aa8);HEMI.intensity=.45;SUN.intensity=.1;
    hl[0].position.set(0,U+7,-8.5);hl[0].intensity=9+2*Math.sin(t*7);hl[1].position.set(-4,U+3,5);hl[1].intensity=6+2*Math.sin(t*11);hl[2].position.set(7,U+4,-5);hl[2].intensity=4;hl[3].position.set(OX,U+3.5,7);hl[3].intensity=3;
    hu.fl.forEach(s=>{const k=(t*1.3+s.userData.ph)%1;s.position.set(Math.cos(s.userData.a)*s.userData.r,6.2+k*1.9,Math.sin(s.userData.a)*s.userData.r*.6-.15);const z=(1.1-k*.6)*1.9;s.scale.set(z,z*1.5,1);s.material.opacity=1-k});
    hu.orb.position.y=3.9+Math.sin(t*3)*.15;hu.bf.scale.set(1.8+Math.sin(t*9)*.2,2.6+Math.sin(t*7)*.4,1);H2.rotation.y=Math.sin(t*.7)*.06;hu.hd.rotation.y=Math.sin(t*.9)*.12;
    C.uw.userData.rune.rotation.z=t*.15;(C.uw.userData.fire||[]).forEach(f=>{f.scale.set(1.5+Math.sin(t*9+f.userData.ph)*.3,2.6+Math.sin(t*7+f.userData.ph)*.5,1)});
    const sp=C.uw.userData.so.geometry.attributes.position.array;for(let i=0;i<320;i++){sp[i*3+1]+=(1.2+i%4*.5)*dt;if(sp[i*3+1]>22)sp[i*3+1]=0}C.uw.userData.so.geometry.attributes.position.needsUpdate=true;
    const em=C.uw.userData.em.geometry.attributes.position.array;for(let i=0;i<160;i++){em[i*3+1]+=(1.5+i%3)*dt;if(em[i*3+1]>12)em[i*3+1]=0}C.uw.userData.em.geometry.attributes.position.needsUpdate=true;
    // --- actors ---
    const lin=cl((t-5.4)/2.6,0,1),wk=lin*lin*(3-2*lin),lunge=.35*sm(cl((t-12.65)/.18,0,1))*(1-sm(cl((t-13.2)/.8,0,1)));
    const gb=sm(cl((t-10)/.4,0,1)),thr=cl((t-10.9)/.4,0,1),stg=sm(cl((t-12)/.6,0,1));let c2z=OZ,c2y=0;if(t>=12)c2z=lp(-3.7,-2.7,stg);else if(t>=10.9)c2z=lp(OZ,-3.5,thr)-.2*cl((t-11.3)/.7,0,1);if(t>=10.9&&t<11.3)c2y=.45*(1-thr)+Math.sin(thr*Math.PI);else if(t>=10&&t<10.9)c2y=.45*gb;
    c2.x=OX;c2.z=c2z;c2.y=0;c2.air=(t>=10&&t<11.3);c2.mv=(t>=12&&t<12.72)?1:0;c2.dxn=0;c2.dzn=1;c2.ty=0;
    c2.fall=((t>=11.3&&t<12)||(t>=12.72&&t<14.4))?1:0;c2.g.visible=t<19.4;c2.g.rotation.z=0;
    c1.x=OX;c1.y=0;c1.air=false;c1.fall=0;c1.sp=false;c1.g.visible=t>=5.2;c1.mv=(lin>0&&lin<1)?1:0;c1.z=3.4-5.15*wk-lunge;c1.dxn=0;c1.dzn=-1;
    c1.ty=t<15.6?Math.PI:lp(Math.PI,0,sm(cl((t-15.6)/.7,0,1)));if(t>=15.6){c1.mv=0}
    poseBody(c1,dt,c2);poseArms(c1,dt);poseBody(c2,dt,c1);poseArms(c2,dt);idleSway(c1,t,0,(c1.mv||c1.fall)?0:1);idleSway(c2,t,2.1,(c2.fall||c2.air||c2.mv)?0:1);c1.g.position.set(c1.x,TOP,c1.z);c2.g.position.set(c2.x,TOP,c2.z);c2.g.position.y=TOP+c2y;
    if(t>=10.9&&t<11.3){c2.g.rotation.x=-.9*sm(thr);C.tl=1}else if(C.tl){C.tl=0;c2.g.rotation.x=0}
    const gr0=sm(cl((t-9.7)/.4,0,1))*(1-sm(cl((t-10.95)/.25,0,1)));if(gr0>.01){const hv=sm(cl((t-10.8)/.15,0,1))*.45;c1.arms.forEach((a,i)=>{a.sh.rotation.x=lp(a.sh.rotation.x,-1.5-hv,gr0);a.sh.rotation.z=lp(a.sh.rotation.z,i?-.12:.12,gr0);a.el.rotation.x=lp(a.el.rotation.x,-.2,gr0)})}
    // opponent: soul drained -> pale, hollow eyes, stands back up soulless
    const dr=sm(cl((t-10)/1.4,0,1)),gr=new THREE.Color(0x8a9096);for(const k in c2.mat)c2.mat[k].color.copy(C.col0[k]).lerp(gr,dr*.75);
    if(t>11&&!C.hf0){C.hf0=1;c2.face.material=new THREE.MeshBasicMaterial({map:C.hf,transparent:true})}
    if(t>=14.4){const k=sm(cl((t-14.4)/.8,0,1));c2.torso.rotation.z=.08*k;c2.torso.rotation.x+=.06*k;c2.arms.forEach((a,i)=>{a.sh.rotation.z+=(i?1:-1)*.05*k;a.sh.rotation.x*=1-.6*k})}
    C.sf.forEach(s=>{const e=sm(cl((t-15)/.8,0,1));s.scale.set(.001+e*.22,.001+e*.22,1)});
    if(t<8)c2.torso.rotation.x+=0;
    // scorer's eyes ignite green, soul is pulled out
    const ig=sm(cl((t-8.9)/.5,0,1));C.fl.forEach((s,j)=>{const k=(t*1.8+j*.137)%1,z=(1-k)*.55*ig*(t<15.9?1:1-sm(cl((t-15.9)/.6,0,1)));s.position.set((j%2?.1:-.1)+Math.sin(t*9+j)*.03,.86+k*.6,.2);s.scale.set(z,z*1.7,1);s.material.opacity=ig*(1-k)*.95});C.ef.forEach((s,i)=>{const f=ig*(.55+.12*Math.sin(t*20+i*2))*(t<15.9?1:1-sm(cl((t-15.9)/.6,0,1)));s.scale.set(f*.6,f*.9,1)});
    c1.torso.getWorldPosition(vv);hl[4].position.set(vv.x,vv.y+.9,vv.z+.3);hl[4].intensity=7*ig*(t<16?1:0);
    const sl=C.sl.geometry.attributes.position.array;for(let i=0;i<150;i++){const u=cl((t-10-i/150*1.1)/.8,0,1);if(u<=0||u>=1){sl[i*3+1]=-999;continue}
      const a=1-u,sw=Math.sin(u*9+i)*.18*a,x0=OX,y0=U+1.35,z0=OZ,x1=OX+Math.sin(i)*.7,y1=U+2.4,z1=-1.8,x2=OX,y2=U+1.75,z2=-1.55;
      sl[i*3]=a*a*x0+2*a*u*x1+u*u*x2+sw;sl[i*3+1]=a*a*y0+2*a*u*y1+u*u*y2;sl[i*3+2]=a*a*z0+2*a*u*z1+u*u*z2+sw}C.sl.geometry.attributes.position.needsUpdate=true;
    if(t>10&&!C.t1){C.t1=1;popText('YOUR SOUL IS MINE',0,'clamp(40px,8vw,120px)')}
    // sword draw, slice
    const dd=sm(cl((t-11.4)/.6,0,1)),wi=sm(cl((t-12.2)/.45,0,1)),sli=sm(cl((t-12.65)/.18,0,1)),ret=sm(cl((t-13.2)/.8,0,1)),ar=c1.arms[1];C.sw.visible=t>11.4&&t<15.5;C.sw.scale.setScalar(.2+.8*dd);C.sw.userData.gl.material.opacity=.3+.2*Math.sin(t*14);
    if(t>11.4&&t<15.6){let ang=lp(lp(0,-.6,dd),-2.9,wi);ang=lp(ang,.6,sli);ang=lp(ang,0,ret);ar.sh.rotation.x=ang;ar.sh.rotation.z=0;ar.el.rotation.x=-.3*wi*(1-ret)}
    if(t>=12.65&&!C.sl2){C.sl2=1;SHK=1.4;flashScreen('hl');const s2=new THREE.Mesh(new THREE.RingGeometry(1,1.2,36,1,0,2.4),new THREE.MeshBasicMaterial({color:0xff2a1a,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,side:2,depthWrite:false,fog:false}));s2.position.set(OX,U+1.3,-1.8);s2.rotation.y=Math.PI/2;s2.rotation.x=.5;C.g.add(s2);C.slash=s2;
      const ep=C.ep.geometry.attributes.position.array;for(let i=0;i<180;i++){ep[i*3]=OX;ep[i*3+1]=U+1.2;ep[i*3+2]=OZ;C.ev[i*3]=(Math.random()-.5)*3;C.ev[i*3+1]=Math.random()*4;C.ev[i*3+2]=-Math.random()*4}C.ep.userData.on=1}
    if(C.slash){const u=cl((t-12.65)/.35,0,1);C.slash.scale.setScalar(1+u*2.2);C.slash.material.opacity=.95*(1-u)}
    // turn away + snap
    if(t>=15.6){const sn=sm(cl((t-16.05)/.35,0,1)),fl=t>16.6?Math.sin(clamp01((t-16.6)/.12)*Math.PI):0;ar.sh.rotation.x=-1.7*sn;ar.sh.rotation.z=-.15*sn;ar.el.rotation.x=-1.9*sn+.55*fl}
    if(t>=16.7&&!C.snap){C.snap=1;flashScreen('gr');SHK=.7;const gp=C.gp.geometry.attributes.position.array;ar.el.getWorldPosition(vv);for(let i=0;i<160;i++){gp[i*3]=vv.x;gp[i*3+1]=vv.y;gp[i*3+2]=vv.z;C.gv[i*3]=(Math.random()-.5)*4;C.gv[i*3+1]=Math.random()*4;C.gv[i*3+2]=(Math.random()-.5)*4}C.gpOn=1}
    if(C.gpOn){const gp=C.gp.geometry.attributes.position.array;for(let i=0;i<160;i++){C.gv[i*3+1]-=5*dt;gp[i*3]+=C.gv[i*3]*dt;gp[i*3+1]+=C.gv[i*3+1]*dt;gp[i*3+2]+=C.gv[i*3+2]*dt}C.gp.geometry.attributes.position.needsUpdate=true}
    // teleport swirl behind the opponent
    const tp=C.tp.geometry.attributes.position.array,te=cl((t-5)/.9,0,1);for(let i=0;i<140;i++){if(te<=0||te>=1){tp[i*3+1]=-999;continue}const a=i*2.4+t*9,r=(1.1-te)*1.4;tp[i*3]=OX+Math.cos(a)*r;tp[i*3+1]=U+.6+((i*37)%100)/100*2*te;tp[i*3+2]=3.4+Math.sin(a)*r}C.tp.geometry.attributes.position.needsUpdate=true;
    // green clawed skull: rises, launches, comes down and eats the soulless opponent
    if(t>=17&&t<20.6){C.gs.visible=true;const rise=sm(cl((t-17)/.9,0,1)),u=cl((t-17.9)/1.5,0,1),a=1-u,P0=V3(OX,U+3.2,-9.2),P1=V3(OX,U+34,-4.5),P2=V3(OX,U+2.4,-3.7);let x,y,z;
      if(t<17.9){x=OX;y=lp(U-7,U+3.2,rise);z=-9.2}else{x=a*a*P0.x+2*a*u*P1.x+u*u*P2.x;y=a*a*P0.y+2*a*u*P1.y+u*u*P2.y;z=a*a*P0.z+2*a*u*P1.z+u*u*P2.z}
      const sink=sm(cl((t-20)/.6,0,1));y-=sink*9;C.gs.position.set(x,y,z);C.skp=V3(x,y,z);
      if(t<17.9)C.gs.lookAt(OX,U+2,-3);else if(u<1){const u2=Math.min(1,u+.05),b=1-u2;C.gs.lookAt(b*b*P0.x+2*b*u2*P1.x+u2*u2*P2.x,b*b*P0.y+2*b*u2*P1.y+u2*u2*P2.y,b*b*P0.z+2*b*u2*P1.z+u2*u2*P2.z)}else C.gs.lookAt(OX,U+.9,-2.5);
      let jw=.12+.05*Math.sin(t*6);if(t>=18.4&&t<19.4)jw=lp(.2,1.15,sm(cl((t-18.4)/.8,0,1)));if(t>=19.4)jw=t<19.55?lp(1.15,.05,(t-19.4)/.15):.1+Math.abs(Math.sin((t-19.55)*9))*.4*(1-sink);C.sk.userData.jaw.rotation.x=jw;
      const open=sm(cl((t-17.9)/.5,0,1));C.arms.forEach((a2,i)=>{const sx=i?1:-1,d=a2.userData;d.up.rotation.x=lp(-1.3,.6,open);d.up.rotation.z=sx*lp(.15,1.1,open);d.fo.rotation.x=lp(-.7,.3,open);a2.position.set(sx*3.4,-1.8,.6)});
      C.sk.userData.fl.forEach(s=>{const k=(t*1.5+s.userData.ph)%1,r=s.userData.r;s.position.set(Math.cos(s.userData.a)*r,.4+k*1.6,Math.sin(s.userData.a)*r-.15);const z=(1.2-k*.7)*2.8;s.scale.set(z,z,1);s.material.opacity=1-k});
      hl[5].position.set(x,y+2,z+1);hl[5].intensity=9*(1-sink);
      if(t>=19.4&&!C.eat){C.eat=1;SHK=1.8;flashScreen('gr');popText('DEVOURED',0,'clamp(40px,8vw,120px)');const gp=C.gp.geometry.attributes.position.array;for(let i=0;i<160;i++){gp[i*3]=OX;gp[i*3+1]=U+1.2;gp[i*3+2]=OZ;C.gv[i*3]=(Math.random()-.5)*7;C.gv[i*3+1]=Math.random()*7;C.gv[i*3+2]=(Math.random()-.5)*7}C.gpOn=1}}
    else C.gs.visible=false}
  if(C.ep.userData.on){const ep=C.ep.geometry.attributes.position.array;for(let i=0;i<180;i++){C.ev[i*3+1]-=9*dt;ep[i*3]+=C.ev[i*3]*dt;ep[i*3+1]+=C.ev[i*3+1]*dt;ep[i*3+2]+=C.ev[i*3+2]*dt}C.ep.geometry.attributes.position.needsUpdate=true}}
const clamp01=x=>x<0?0:x>1?1:x;

document.body.insertAdjacentHTML('beforeend','<div id="fade"></div><div id="cine"></div>');
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`#fade{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:7;transition:opacity .35s}
#cine{position:fixed;inset:0;pointer-events:none;z-index:6;opacity:0;transition:opacity .4s;background:linear-gradient(#000 0 11%,transparent 11% 89%,#000 89% 100%)}body.cine #cine{opacity:1}body.cine #hud,body.cine #xh{opacity:0!important}#flash.gr{animation:fgr .5s ease-out}@keyframes fgr{0%{opacity:.8;background:#2aff6a}100%{opacity:0}}`}));

// ===== BATCH 7: daily wheel, quests, Cosmic Singularity, admin panel, menu revamp =====
const CUTDUR={thunder:3,nova:3,hell:3,huss:3,poseidon:4.7,hades:21.4,cosmic:7,olympus:8.6,gotham:11,love:38,love2:38,starfall:3.6,promise:24};
function isOwned(id){return ECO.own.includes(id)||!!(ECO.tmp&&ECO.tmp[id]>nowS())}
TSTY.t_777=g=>{g.save();g.font='900 40px Impact,system-ui,sans-serif';g.shadowColor='#ff2a2a';g.shadowBlur=22;const gr=g.createLinearGradient(0,12,0,56);gr.addColorStop(0,'#fff3a0');gr.addColorStop(1,'#ff9a1a');g.fillStyle=gr;g.fillText('777 🎰',160,34);g.shadowBlur=0;g.lineWidth=4;g.strokeStyle='#5a0a0a';g.strokeText('777 🎰',160,34);g.fillText('777 🎰',160,34);g.restore()};
// ----- admin: one compact panel on a profile -----
function adminPanel(adm,name){const w=document.createElement('details');w.className='adp';const sm0=document.createElement('summary');sm0.textContent='Admin tools';w.append(sm0);
  const row=document.createElement('div'),act=document.createElement('select'),arg=document.createElement('select'),num=document.createElement('input'),txt=document.createElement('input'),go=document.createElement('button');row.className='adr';num.type='number';
  const STATS=['wins','losses','pts','t3m','t3a','fgm','att','layups','dunks','steals','made','perfects','blocks','ankles'];
  const A=[['Freeze','freeze'],['Unfreeze','unfreeze'],['Fly','fly'],['Unfly','unfly'],['Disable…','disable'],['Enable…','enable'],['Give item…','give'],['Take item…','take'],['🧪 Invite to test server','testinvite'],['🧪 Remove from test server','testremove'],['Set coins…','setcoins'],['Add coins…','addcoins'],['Give Frost…','frost'],['Reset daily wheel','resetwheel'],['Set stat…','setstat'],['White screen…','white'],['Remove white','unwhite'],['Log out','logout'],['Warn…','warn'],['Win match','win'],['Cancel match','cancelgame'],['Set password…','setpw'],['Make mod','mod'],['Remove mod','unmod']];
  if(isOwner())A.push(['Make admin','admin'],['Remove admin','unadmin']);A.push(['Status','status'],['Clear effects','clear'],['Ban','ban'],['Unban','unban']);
  A.forEach(([t,c])=>{const o=document.createElement('option');o.value=c;o.textContent=t;act.append(o)});
  const fill=()=>{arg.textContent='';const c=act.value;arg.style.display=(c==='disable'||c==='enable'||c==='give'||c==='take'||c==='setstat')?'':'none';num.style.display=(c==='setcoins'||c==='addcoins'||c==='frost'||c==='setstat'||c==='white')?'':'none';txt.style.display=(c==='warn'||c==='setpw')?'':'none';
    num.placeholder=c==='white'?'seconds':c==='setstat'?'value':c==='frost'?'frost':'coins';txt.placeholder=c==='setpw'?'new password':'message';
    if(c==='disable'||c==='enable')['shots','jump','steals','blocks','dribble','all'].forEach(x=>{const o=document.createElement('option');o.textContent=x;arg.append(o)});
    if(c==='setstat')STATS.forEach(x=>{const o=document.createElement('option');o.textContent=x;arg.append(o)});
    if(c==='take'){const o=document.createElement('option');o.value='all';o.textContent='⚠ ALL cosmetics';arg.append(o)}if(c==='give'||c==='take')for(const k in CATS)for(const id in CATS[k]){const o=document.createElement('option');o.value=id;o.textContent=k+': '+CATS[k][id][0];arg.append(o)}};
  act.onchange=fill;fill();go.textContent='Run';
  go.onclick=async()=>{const c=act.value;if(c==='ban'&&!confirm('Ban '+name+'?'))return;let cmd='/'+c+' ';if(c==='disable'||c==='enable')cmd+=arg.value+' '+name;else if(c==='give'||c==='take')cmd+=name+' '+arg.value;else if(c==='setcoins'||c==='addcoins'||c==='frost')cmd+=name+' '+num.value;else if(c==='setstat')cmd+=name+' '+arg.value+' '+num.value;else if(c==='white')cmd+=name+' '+(num.value||10);else if(c==='warn'||c==='setpw')cmd+=name+' '+txt.value;else cmd+=name;
    go.disabled=true;go.textContent='Running...';out.textContent='Running '+cmd+' ...';out.className='adout';
    try{await runCmd(cmd);out.textContent='✓ '+(lastLog||'Done');out.className='adout ok';toast(lastLog||'Done')}
    catch(e){const m=e&&(e.code||e.message)||'Failed';out.textContent='✗ '+m;out.className='adout bad';toast(m)}
    finally{go.disabled=false;go.textContent='Run'}};
  const out=document.createElement('div');out.className='adout';row.append(act,arg,num,txt,go);w.append(row,out);adm.append(w)}
// ----- Daily Wheel -----
const WPR=[{l:'50',t:'c',v:50,w:28,c:'#3a5a8a'},{l:'+1 SPIN',t:'s',v:1,w:8,c:'#8a4ad0'},{l:'100',t:'c',v:100,w:22,c:'#2f7ab8'},{l:'777 🎰',t:'t',v:'t_777',w:.8,c:'#c89a1a'},{l:'250',t:'c',v:250,w:16,c:'#2fa88a'},{l:'WEEKLY FX',t:'f',v:7,w:.7,c:'#2ab0c8'},{l:'500',t:'c',v:500,w:10,c:'#5aa84a'},{l:'1000',t:'c',v:1000,w:6,c:'#b8982a'},{l:'MONTHLY FX',t:'f',v:30,w:.3,c:'#d03aa8'},{l:'2500',t:'c',v:2500,w:3,c:'#e07a2a'},{l:'5000',t:'c',v:5000,w:1.2,c:'#e03a3a'}];
document.body.insertAdjacentHTML('beforeend','<div id="whl" class="screen hide"><div class="card wide"><h1>🎰 Daily Wheel</h1><div id="wwrap"><canvas id="wc" width="520" height="520"></canvas></div><p class="sub" id="wt"></p><button id="wspin">SPIN</button><button id="wback" class="ghost">Back</button></div></div><div id="qst" class="screen hide"><div class="card wide"><h1>📜 Quests</h1><div id="qsum"></div><div id="ql"></div><button id="qback" class="ghost">Back</button></div></div>');
SCR.push('whl','qst');let WR=0,wspinning=false;
const wheelReady=()=>{const w=ECO.wh||{last:0,spins:0};return isOwner()||(w.spins||0)>0||nowS()-(w.last||0)>=864e5};
const WIC={c:'🪙',s:'🎟️',t:'🎰',f:'✨'};
function shadeC(h,a){const n=parseInt(h.slice(1),16),c=v=>Math.max(0,Math.min(255,v));return'rgb('+c((n>>16)+a)+','+c(((n>>8)&255)+a)+','+c((n&255)+a)+')'}
function drawWheel(rot){const cv=$('wc'),g=cv.getContext('2d'),W=cv.width,cx=W/2,R=cx-36,n=WPR.length,sg=Math.PI*2/n,tm=performance.now()/1000;g.clearRect(0,0,W,W);g.save();g.translate(cx,cx);
  let rg=g.createRadialGradient(0,0,R,0,0,cx);rg.addColorStop(0,'#2a1c52');rg.addColorStop(1,'#0c0820');g.fillStyle=rg;g.beginPath();g.arc(0,0,cx-2,0,6.283);g.fill();
  g.strokeStyle='#ffcf3a';g.lineWidth=6;g.shadowColor='#ffb300';g.shadowBlur=22;g.beginPath();g.arc(0,0,cx-5,0,6.283);g.stroke();g.shadowBlur=0;
  const nb=24;for(let i=0;i<nb;i++){const a=i/nb*6.283,on=((i+Math.floor(tm*(wspinning?14:4)))%2===0);g.fillStyle=on?'#fff6c0':'#7a5a18';g.shadowColor=on?'#ffd23a':'transparent';g.shadowBlur=on?16:0;g.beginPath();g.arc(Math.cos(a)*(cx-20),Math.sin(a)*(cx-20),on?6.5:5,0,6.283);g.fill()}g.shadowBlur=0;
  g.rotate(rot);
  WPR.forEach((p,i)=>{const a0=i*sg,a1=(i+1)*sg,gr=g.createRadialGradient(0,0,R*.2,0,0,R);gr.addColorStop(0,shadeC(p.c,-45));gr.addColorStop(.6,p.c);gr.addColorStop(1,shadeC(p.c,45));g.beginPath();g.moveTo(0,0);g.arc(0,0,R,a0,a1);g.closePath();g.fillStyle=gr;g.fill();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;g.stroke();
    g.save();g.beginPath();g.moveTo(0,0);g.arc(0,0,R,a0,a1);g.closePath();g.clip();const gl=g.createLinearGradient(0,-R,0,R);gl.addColorStop(0,'rgba(255,255,255,.18)');gl.addColorStop(.5,'rgba(255,255,255,0)');g.fillStyle=gl;g.fillRect(-R,-R,R*2,R*2);g.restore();
    g.save();g.rotate(a0+sg/2);g.textAlign='right';g.fillStyle='#fff';g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=6;g.font='900 '+(p.l.length>7?17:22)+'px Oswald,system-ui,sans-serif';g.fillText(p.l,R-46,8);g.font='24px system-ui';g.fillText(WIC[p.t],R-12,9);g.restore()});
  g.restore();
  let hg=g.createRadialGradient(cx-10,cx-10,4,cx,cx,50);hg.addColorStop(0,'#fff2b0');hg.addColorStop(.5,'#e0a21a');hg.addColorStop(1,'#7a4a08');g.fillStyle=hg;g.shadowColor='#ffb300';g.shadowBlur=18;g.beginPath();g.arc(cx,cx,46,0,6.283);g.fill();g.shadowBlur=0;g.strokeStyle='#3a2204';g.lineWidth=4;g.stroke();g.fillStyle='#3a2204';g.font='900 26px system-ui';g.textAlign='center';g.fillText('★',cx,cx+9);
  g.fillStyle='#ffd23a';g.shadowColor='#ffb300';g.shadowBlur=16;g.strokeStyle='#5a3a06';g.lineWidth=3;g.beginPath();g.moveTo(cx-22,2);g.lineTo(cx+22,2);g.lineTo(cx,58);g.closePath();g.fill();g.stroke();g.shadowBlur=0}
let wlOn=0;function wheelLoop(){if($('whl').classList.contains('hide')){wlOn=0;return}if(!wspinning)drawWheel(WR);requestAnimationFrame(wheelLoop)}
function winPop(p,msg){let o=$('wres');if(o)o.remove();o=document.createElement('div');o.id='wres';o.innerHTML='<div><span></span><b></b><small></small><button>NICE!</button></div>';o.querySelector('span').textContent=WIC[p.t];o.querySelector('b').textContent=p.t==='c'?'+'+p.v+' COINS':p.t==='s'?'EXTRA SPIN':p.t==='t'?'JACKPOT!':'COSMIC FX';o.querySelector('small').textContent=msg;o.querySelector('button').onclick=()=>o.remove();document.body.append(o);tosBurst();setTimeout(tosBurst,350)}
function wheelInfo(){const w=ECO.wh||{last:0,spins:0},free=nowS()-(w.last||0)>=864e5,left=864e5-(nowS()-(w.last||0)),ex=w.spins||0;
  $('wt').textContent=free?('Free spin ready'+(ex?' · +'+ex+' extra':'')):(ex?ex+' extra spin'+(ex>1?'s':'')+' · next free in ':'Next free spin in ')+(free?'':Math.floor(left/36e5)+'h '+Math.floor(left%36e5/6e4)+'m');
  $('wspin').disabled=wspinning||!wheelReady();$('wdot').classList.toggle('hide',!wheelReady())}
$('wspin').onclick=()=>{if(wspinning||!wheelReady())return;const w=ECO.wh||(ECO.wh={last:0,spins:0});
  if(nowS()-(w.last||0)>=864e5)w.last=nowS();else w.spins=Math.max(0,(w.spins||0)-1);
  let r=Math.random()*WPR.reduce((a,p)=>a+p.w,0),pi=0;for(let i=0;i<WPR.length;i++){r-=WPR[i].w;if(r<=0){pi=i;break}}
  const sg=Math.PI*2/WPR.length,center=pi*sg+sg/2,TAU=Math.PI*2,cur=WR,want=((-Math.PI/2-center)%TAU+TAU)%TAU,fin=cur+TAU*6+(((want-(cur%TAU))%TAU)+TAU)%TAU,t0=performance.now(),D=5200;wspinning=true;$('wspin').disabled=true;
  const step=n=>{const u=cl((n-t0)/D,0,1),e=1-Math.pow(1-u,4);WR=lp(cur,fin,e);drawWheel(WR);if(u<1)requestAnimationFrame(step);else{wspinning=false;wheelPrize(WPR[pi])}};requestAnimationFrame(step)};
function wheelPrize(p){let msg='';
  if(p.t==='c'){ECO.coins+=p.v;if(prof&&prof.id===1)ECO.coins=99999999999;$('cn').textContent=ECO.coins;msg='You won '+p.v+' coins!'}
  else if(p.t==='s'){const w=ECO.wh||(ECO.wh={last:0,spins:0});w.spins=(w.spins||0)+1;msg='You won an extra spin!'}
  else if(p.t==='t'){if(!ECO.own.includes('t_777'))ECO.own.push('t_777');msg='JACKPOT! You won the 777 🎰 title!'}
  else{ECO.tmp=ECO.tmp||{};ECO.tmp.cosmic=Math.max(nowS(),ECO.tmp.cosmic||0)+p.v*864e5;msg='You unlocked the Cosmic Singularity goal effect for '+p.v+' days!'}
  ecoSave(1);toast(msg);wheelInfo();refreshDots();winPop(p,msg)}
$('wback').onclick=()=>show('menu');
// ----- Quests -----
const QD=[{k:'made',t:'Make {n} shots',n:[5,8,12],r:[80,120,180]},{k:'perfects',t:'Hit {n} perfect shots',n:[1,2,3],r:[100,150,220]},{k:'blocks',t:'Get {n} blocks',n:[1,2,3],r:[100,150,220]},{k:'games',t:'Play {n} games',n:[1,2,3],r:[80,130,200]},{k:'wins',t:'Win {n} game(s)',n:[1,2],r:[150,300]},{k:'ankles',t:'Break {n} ankle(s)',n:[1,2,3],r:[120,180,260]},{k:'steals',t:'Steal the ball {n} time(s)',n:[1,2,4],r:[100,150,250]},{k:'dunks',t:'Score {n} dunk(s)',n:[1,2],r:[120,220]}];
const QW=[{k:'made',t:'Make {n} shots',n:[40,60,90],r:[600,900,1300]},{k:'perfects',t:'Hit {n} perfect shots',n:[10,15,25],r:[600,900,1400]},{k:'wins',t:'Win {n} games',n:[4,6,9],r:[700,1000,1500]},{k:'blocks',t:'Get {n} blocks',n:[8,12,20],r:[600,900,1400]},{k:'steals',t:'Steal the ball {n} times',n:[10,16,25],r:[600,900,1400]},{k:'pts',t:'Score {n} points',n:[80,120,200],r:[700,1000,1500]},{k:'games',t:'Play {n} games',n:[8,12,18],r:[500,800,1200]}];
function seedRand(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return((h>>>0)%10000)/10000}}
const dayKey=()=>{const d=new Date(nowS());return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()},weekKey=()=>{const d=new Date(nowS()),j=new Date(d.getFullYear(),0,1);return d.getFullYear()+'-W'+Math.floor((d-j)/864e5/7)};
function genQ(tbl,key,cnt){const rnd=seedRand(key+(uid||'g')),pool=tbl.slice(),out=[];while(out.length<cnt&&pool.length){const q=pool.splice((rnd()*pool.length)|0,1)[0],lv=(rnd()*q.n.length)|0;out.push({k:q.k,t:q.t.replace('{n}',q.n[lv]),n:q.n[lv],r:q.r[lv],c:0,claimed:0})}return out}
function qsync(){const q=ECO.qs||(ECO.qs={}),dk=dayKey(),wk=weekKey();if(!q.d||q.d.key!==dk)q.d={key:dk,list:genQ(QD,dk,3)};if(!q.w||q.w.key!==wk)q.w={key:wk,list:genQ(QW,wk,3)};return q}
function qprog(k,n){const q=qsync();let ch=0;[q.d,q.w].forEach(b=>b.list.forEach(x=>{if(x.k===k&&!x.claimed&&x.c<x.n){x.c=Math.min(x.n,x.c+(n||1));ch=1}}));if(ch){ecoSave();refreshDots()}}
const QIC={made:'🏀',perfects:'🎯',blocks:'🛡️',games:'🎮',wins:'🏆',ankles:'🌀',steals:'🖐️',dunks:'💥',pts:'⭐'},QAC={made:'#ff7a2a',perfects:'#3ddc84',blocks:'#4ab0ff',games:'#c9a6ff',wins:'#ffd23a',ankles:'#ff5aa8',steals:'#2ee6c8',dunks:'#ff4a3a',pts:'#ffb300'};
function qEnd(wk){const d=new Date(nowS());if(!wk)return new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)-d;const j=new Date(d.getFullYear(),0,1),idx=Math.floor((d-j)/864e5/7);return j.getTime()+(idx+1)*7*864e5-d}
const fmtL=ms=>{const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return h>=24?Math.floor(h/24)+'d '+(h%24)+'h':h+'h '+m+'m'};
function qTimers(){document.querySelectorAll('.qtm').forEach(e=>{e.textContent='resets in '+fmtL(qEnd(e.dataset.w==='1'))})}
function renderQuests(){const q=qsync(),box=$('ql');box.textContent='';let done=0,tot=0,claimable=0;[q.d,q.w].forEach(b=>b.list.forEach(x=>{tot++;if(x.claimed)done++;else if(x.c>=x.n)claimable+=x.r}));
  const sm0=$('qsum');sm0.textContent='';['✅ '+done+'/'+tot+' claimed','🪙 '+claimable+' ready'].forEach(t=>{const s=document.createElement('span');s.textContent=t;sm0.append(s)});
  if(claimable){const b=document.createElement('button');b.className='qall';b.textContent='CLAIM ALL 🪙 '+claimable;b.onclick=()=>{[q.d,q.w].forEach(bb=>bb.list.forEach(x=>{if(!x.claimed&&x.c>=x.n){x.claimed=1;ECO.coins+=x.r}}));if(prof&&prof.id===1)ECO.coins=99999999999;$('cn').textContent=ECO.coins;ecoSave(1);renderQuests();refreshDots();tosBurst()};box.append(b)}
  [['☀️ Daily quests',q.d,0],['📅 Weekly quests',q.w,1]].forEach(([title,b,wk])=>{const h=document.createElement('div');h.className='qh';const a=document.createElement('span');a.textContent=title;const tm=document.createElement('em');tm.className='qtm';tm.dataset.w=wk;h.append(a,tm);box.append(h);
    b.list.forEach(x=>{const r=document.createElement('div'),ready=x.c>=x.n&&!x.claimed;r.className='qcard'+(ready?' done':'')+(x.claimed?' cl':'');r.style.setProperty('--ac',QAC[x.k]||'#7a2bff');
      const ic=document.createElement('div');ic.className='qic';ic.textContent=QIC[x.k]||'⭐';const mn=document.createElement('div');mn.className='qmain';const tx=document.createElement('div');tx.className='qt2';tx.textContent=x.t;const trk=document.createElement('div');trk.className='qtrk';const f=document.createElement('i');f.style.width=Math.min(100,x.c/x.n*100)+'%';trk.append(f);const pr=document.createElement('small');pr.textContent=x.c+' / '+x.n;mn.append(tx,trk,pr);
      const b2=document.createElement('button');b2.className='qrw';b2.textContent=x.claimed?'✔ Claimed':(ready?'CLAIM 🪙 '+x.r:'🪙 '+x.r);b2.disabled=x.claimed||!ready;
      b2.onclick=()=>{x.claimed=1;ECO.coins+=x.r;if(prof&&prof.id===1)ECO.coins=99999999999;$('cn').textContent=ECO.coins;ecoSave(1);renderQuests();refreshDots();tosBurst()};r.append(ic,mn,b2);box.append(r)})});qTimers()}
$('qback').onclick=()=>show('menu');
// ----- menu revamp: fewer, tidier buttons -----
$('invb').insertAdjacentHTML('afterend','<button id="wb">Daily Wheel<i id="wdot" class="nd hide"></i></button><button id="qb">Quests<i id="qdot" class="nd hide"></i></button>');
$('who').insertAdjacentHTML('afterend','<div id="mcoin">🪙 <b id="mcoins">0</b></div>');
if(typeof MutationObserver!=='undefined')new MutationObserver(()=>{$('mcoins').textContent=$('cn').textContent}).observe($('cn'),{childList:true,characterData:true,subtree:true});
$('wb').onclick=()=>{drawWheel(WR);wheelInfo();show('whl');if(!wlOn){wlOn=1;wheelLoop()}};$('qb').onclick=()=>{renderQuests();show('qst')};
function refreshDots(){try{const q=qsync();$('wdot').classList.toggle('hide',!wheelReady());$('qdot').classList.toggle('hide',![...q.d.list,...q.w.list].some(x=>x.c>=x.n&&!x.claimed))}catch(e){}}
setInterval(()=>{refreshDots();if(!$('whl').classList.contains('hide'))wheelInfo();if(!$('qst').classList.contains('hide'))qTimers()},1000);
// ----- COSMIC SINGULARITY: black hole, galaxy, planets, comets, aurora, supernova -----
function gradTex(stops,size){size=size||256;const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),r=g.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);stops.forEach(([p,col])=>r.addColorStop(p,col));g.fillStyle=r;g.fillRect(0,0,size,size);return new THREE.CanvasTexture(c)}
function bandTex(cols){const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');cols.forEach((col,i)=>{g.fillStyle=col;g.fillRect(0,i*64/cols.length,128,64/cols.length+1)});return new THREE.CanvasTexture(c)}
function auroraTex(){const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'rgba(80,255,200,0)');gr.addColorStop(.4,'rgba(80,255,200,.8)');gr.addColorStop(.7,'rgba(160,100,255,.6)');gr.addColorStop(1,'rgba(160,100,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,256);return new THREE.CanvasTexture(c)}
function cosmicSetup(C){const g=C.g,R0=new THREE.Group();C.R0=R0;g.add(R0);C.bh=new THREE.Group();C.bh.position.set(H.x,RIM+2.4,H.z);R0.add(C.bh);
  C.bh.add(new THREE.Mesh(new THREE.SphereGeometry(.95,24,18),new THREE.MeshBasicMaterial({color:0x000000})));
  const at=gradTex([[0,'rgba(0,0,0,0)'],[.3,'rgba(0,0,0,0)'],[.42,'rgba(255,170,60,.95)'],[.62,'rgba(255,70,170,.8)'],[.82,'rgba(70,170,255,.6)'],[1,'rgba(0,0,0,0)']]);
  C.ad=[0,1].map(i=>{const m=new THREE.Mesh(new THREE.RingGeometry(.2,3.8+i*1.8,64),new THREE.MeshBasicMaterial({map:at,transparent:true,opacity:i?.45:1,side:2,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.rotation.x=1.25-i*.15;C.bh.add(m);return m});
  C.lens=new THREE.Mesh(new THREE.TorusGeometry(1.25,.05,8,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));C.bh.add(C.lens);
  for(const sy of[-1,1]){const j=new THREE.Mesh(new THREE.ConeGeometry(.5,9,16,1,true),new THREE.MeshBasicMaterial({color:0x7ad0ff,transparent:true,opacity:.4,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:2}));j.position.y=sy*4.8;j.rotation.x=sy>0?0:Math.PI;C.bh.add(j)}
  const n=1800,gg=new THREE.BufferGeometry(),pos=new Float32Array(n*3),col=new Float32Array(n*3),c3=new THREE.Color();C.gr=new Float32Array(n);C.ga=new Float32Array(n);
  for(let i=0;i<n;i++){const r=1+Math.pow(Math.random(),.6)*15;C.gr[i]=r;C.ga[i]=r*.55+(i%3)*2.094+(Math.random()-.5)*.5;c3.setHSL(.55+.35*(r/16),.9,.55+.3*Math.random());col[i*3]=c3.r;col[i*3+1]=c3.g;col[i*3+2]=c3.b}
  gg.setAttribute('position',new THREE.BufferAttribute(pos,3));gg.setAttribute('color',new THREE.BufferAttribute(col,3));C.gal=new THREE.Points(gg,new THREE.PointsMaterial({size:.16,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));C.gal.frustumCulled=false;C.gal.position.set(H.x,14,H.z+2);R0.add(C.gal);
  const nt=[gradTex([[0,'rgba(170,80,255,.55)'],[1,'rgba(170,80,255,0)']]),gradTex([[0,'rgba(255,90,190,.5)'],[1,'rgba(255,90,190,0)']]),gradTex([[0,'rgba(80,200,255,.5)'],[1,'rgba(80,200,255,0)']])];
  C.neb=[];for(let i=0;i<8;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:nt[i%3],blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,fog:false}));s.scale.set(30,30,1);s.position.set((Math.random()-.5)*40,6+Math.random()*14,-8+(Math.random()-.5)*26);R0.add(s);C.neb.push(s)}
  C.pl=[[1.1,9,.7,['#d8a060','#b87a40','#e8c080','#a86a30']],[.8,12.5,.5,['#5a9ad8','#3a7ac8','#8ac0f0']],[1.5,16,.35,['#e0d0a0','#c0a070','#e8e0c0','#a08050']]].map(([r,or,sp,cols],i)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,18),new THREE.MeshBasicMaterial({map:bandTex(cols)}));R0.add(m);if(i===2){const rg=new THREE.Mesh(new THREE.RingGeometry(r*1.5,r*2.3,48),new THREE.MeshBasicMaterial({color:0xe8d8b0,transparent:true,opacity:.7,side:2}));rg.rotation.x=1.2;m.add(rg)}return{m,or,sp,ph:i*2}});
  const at2=auroraTex();C.au=[0,1,2,3].map(i=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(16,10),new THREE.MeshBasicMaterial({map:at2,transparent:true,opacity:0,side:2,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));const a=i/4*Math.PI*2;m.position.set(Math.cos(a)*14,9,Math.sin(a)*14-2);m.lookAt(0,9,-2);R0.add(m);return m});
  const cp=[];for(let i=0;i<24;i++)cp.push([(Math.random()-.5)*15,.07,(Math.random()-.5)*14-1]);const lp2=[];cp.forEach((a,i)=>{const b=cp[(i+1+((Math.random()*3)|0))%24];lp2.push(...a,...b)});
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(lp2),3));C.cn=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x9ad0ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));R0.add(C.cn);
  C.cm=mkPts(180,.28,0xffffff);R0.add(C.cm);C.cmd=[0,1,2,3,4,5].map(i=>({x:-18+Math.random()*6,y:6+Math.random()*12,z:-14+Math.random()*24,vx:12+Math.random()*7,vy:-3-Math.random()*3,vz:(Math.random()-.5)*3,h:[]}));
  C.L1=fxLight(0);C.L2=fxLight(1);C.L1.color.setHex(0xa86aff);C.L2.color.setHex(0x4ac8ff);C.dur=7;flashScreen('th')}
function cosmicTick(C,dt){const t=C.t,g=sm(cl(t,0,1)),col=sm(cl((t-4.7)/.7,0,1)),out=sm(cl((t-6.1)/.8,0,1));C.R0.scale.setScalar(Math.max(.001,1-out*.999));
  SKY.material.color.setRGB(.3,.18,.55);S.fog.color.setHex(0x150a30);HEMI.color.setHex(0x8a5aff);HEMI.intensity=.7;SUN.intensity=.3;if(STARS)STARS.visible=true;FLOORM.material.color.setRGB(.6,.5,1);
  C.bh.scale.setScalar(Math.max(.001,g*(1-col*.8)));C.ad.forEach((m,i)=>m.rotation.z+=dt*(2.2-i));C.lens.lookAt(CAM.position);
  const gp=C.gal.geometry.attributes.position.array,a0=t*.5;for(let i=0;i<1800;i++){const r=C.gr[i]*(1-col*.9),a=C.ga[i]+a0*(3/(1+C.gr[i]*.25));gp[i*3]=Math.cos(a)*r;gp[i*3+1]=Math.sin(a*3+i)*.35*(1-col);gp[i*3+2]=Math.sin(a)*r}C.gal.geometry.attributes.position.needsUpdate=true;
  C.neb.forEach((s,i)=>{s.material.opacity=g*(1-col)*(.6+.2*Math.sin(t*.8+i))});
  C.pl.forEach(p=>{const a=t*p.sp+p.ph,r=p.or*(1-col*.85);p.m.position.set(H.x+Math.cos(a)*r,RIM+2.4+Math.sin(a*1.3)*1.5,H.z+Math.sin(a)*r*.7);p.m.rotation.y+=dt*.8});
  C.au.forEach((m,i)=>{m.material.opacity=.5*g*(1-col)*(.7+.3*Math.sin(t*1.5+i));m.position.y=9+Math.sin(t*.9+i)*.6});C.cn.material.opacity=sm(cl((t-1)/1,0,1))*(1-col)*.8;
  const cm=C.cm.geometry.attributes.position.array;C.cmd.forEach((c,i)=>{c.x+=c.vx*dt;c.y+=c.vy*dt;c.z+=c.vz*dt;if(c.x>20){c.x=-18;c.y=6+Math.random()*12;c.z=-14+Math.random()*24}c.h.unshift([c.x,c.y,c.z]);if(c.h.length>30)c.h.pop();for(let j=0;j<30;j++){const h=c.h[j],k=(i*30+j)*3;if(h&&t>1.2&&col<1){cm[k]=h[0];cm[k+1]=h[1];cm[k+2]=h[2]}else cm[k+1]=-999}});C.cm.geometry.attributes.position.needsUpdate=true;
  C.L1.position.set(H.x,RIM+4,H.z);C.L1.intensity=9*g*(1-out);C.L2.position.set(0,10,0);C.L2.intensity=5*g*(1-out);
  if(t>=2.5&&t<4.7)SHK=Math.max(SHK,.12*sm(cl((t-2.5)/1,0,1)));
  if(t>=5.4&&!C.sn){C.sn=1;SHK=1.7;flashScreen('nv');C.rg=[0,1,2].map(i=>{const w=new THREE.Mesh(new THREE.TorusGeometry(1,.18,10,64),new THREE.MeshBasicMaterial({color:[0xffffff,0xff7ad0,0x7ad0ff][i],transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));w.position.set(H.x,RIM+2.4,H.z);w.rotation.x=Math.PI/2*(i?1:0)+(i===2?.6:0);C.g.add(w);return{m:w,d:i*.15}});
    C.sb=mkPts(420,.24,0xffffff);C.g.add(C.sb);C.sv=new Float32Array(1260);const sp=C.sb.geometry.attributes.position.array;for(let i=0;i<420;i++){sp[i*3]=H.x;sp[i*3+1]=RIM+2.4;sp[i*3+2]=H.z;const a=Math.random()*6.283,b=(Math.random()-.5)*2.4,s=5+Math.random()*10;C.sv[i*3]=Math.cos(a)*s;C.sv[i*3+1]=b*s*.7+3;C.sv[i*3+2]=Math.sin(a)*s}}
  if(C.sn){C.rg.forEach(w=>{const u=cl((t-5.4-w.d)/1.1,0,1);w.m.scale.setScalar(1+u*18);w.m.material.opacity=.9*(1-u)});const sp=C.sb.geometry.attributes.position.array;for(let i=0;i<420;i++){C.sv[i*3+1]-=6*dt;sp[i*3]+=C.sv[i*3]*dt;sp[i*3+1]+=C.sv[i*3+1]*dt;sp[i*3+2]+=C.sv[i*3+2]*dt}C.sb.geometry.attributes.position.needsUpdate=true;C.sb.material.opacity=Math.max(0,1-(t-5.4)/1.5)}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.tt.t_777{color:#ffd23a;text-shadow:0 0 12px #ff2a2a;background:#2a0808}
#menu .card{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;width:min(96vw,780px)}#menu .help{display:none}
#menu .card>h1,#menu .card>#who,#menu .card>#mcoin,#menu .card>.seg{grid-column:1/-1}#mcoin{text-align:center;font:600 18px 'Oswald',sans-serif;color:#ffd23a;margin-top:-6px}#mcoin b{color:#fff}
#online,#bot{grid-column:span 2;padding:26px 14px!important;font-size:20px!important;letter-spacing:3px}#online{order:1}#bot{order:2}#diff{order:3}#mapsel{order:4}
#menu .card>#wb,#menu .card>#qb,#menu .card>#invb,#menu .card>#avb,#menu .card>#lbb,#menu .card>#stats,#menu .card>#pfb2,#menu .card>#opts,#menu .card>#conb,#menu .card>#out{grid-column:span 1;padding:14px 4px!important;font-size:12px!important;letter-spacing:1px;background:#1b1530;box-shadow:none;border:1px solid #ffffff1f;display:flex;flex-direction:column;align-items:center;gap:4px;position:relative;line-height:1.2}
#menu .card>#wb:hover,#menu .card>#qb:hover,#menu .card>#invb:hover,#menu .card>#avb:hover,#menu .card>#lbb:hover,#menu .card>#stats:hover,#menu .card>#pfb2:hover,#menu .card>#opts:hover,#menu .card>#conb:hover,#menu .card>#out:hover{background:#2a2050}
#wb{order:5}#qb{order:6}#invb{order:7}#avb{order:8}#lbb{order:9}#stats{order:10}#pfb2{order:11}#opts{order:12}#conb{order:13}#out{order:14}
#wb::before{content:'🎡';font-size:24px}#qb::before{content:'📋';font-size:24px}#invb::before{content:'🛒';font-size:24px}#avb::before{content:'🧍';font-size:24px}#lbb::before{content:'🏆';font-size:24px}#stats::before{content:'📊';font-size:24px}#pfb2::before{content:'👤';font-size:24px}#opts::before{content:'⚙️';font-size:24px}#conb::before{content:'🛡️';font-size:24px}#out::before{content:'🚪';font-size:24px}
.nd{position:absolute;top:6px;right:10px;width:10px;height:10px;border-radius:50%;background:#ff3a3a;box-shadow:0 0 8px #ff3a3a}.nd.hide{display:none}
#wwrap{display:flex;justify-content:center}#wc{max-width:100%;filter:drop-shadow(0 10px 30px #000a)}#wspin{font-size:22px;letter-spacing:4px;padding:16px}
.qh{margin:10px 0 4px;font:400 26px 'Bebas Neue',sans-serif;letter-spacing:3px;color:#c9a6ff;text-align:left}.qr{display:grid;grid-template-columns:1fr auto;gap:4px 12px;align-items:center;background:#ffffff0a;border-radius:12px;padding:10px 14px;margin-bottom:6px;text-align:left}
.qt{font-size:15px}.qbar{grid-column:1;height:8px;border-radius:6px;background:#0d0d12;overflow:hidden}.qbar i{display:block;height:100%;background:linear-gradient(90deg,#ff7a2a,#ffd23a)}.qr small{grid-column:1;color:#99a}.qr button{grid-row:1/4;grid-column:2;padding:10px 14px;font-size:13px}
.adp{width:100%;background:#0d0a1a;border:1px solid #ffffff1f;border-radius:12px;padding:8px 12px;text-align:left}.adp summary{cursor:pointer;color:#ff9a4a;letter-spacing:2px;font-size:13px}.adr{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.adr select,.adr input{flex:1 1 130px;padding:8px;border-radius:8px;background:#16102c;color:#fff;border:1px solid #ffffff22}.adr button{flex:0 0 auto;padding:8px 18px}`}));

// ===== BATCH 8: profile layout, accurate online count, gifts to everyone =====
function fillStats(st,d){const t=$('pft');t.textContent='';const rows=[['Shots',st?st.made:0],['Perfects',st?st.perfects:0],['Blocks',st?st.blocks:0],['Ankle breaks',st?st.ankles:0],['Wins',(d&&d.w)||0],['Losses',(d&&d.l)||0]];
  rows.forEach(([a,b])=>{const tr=document.createElement('tr'),x=document.createElement('td'),y=document.createElement('td');x.textContent=a;y.textContent=b;tr.append(x,y);t.append(tr)})}
// presence: entries older than ~2.5 minutes (closed tabs, dead guest sessions) are ignored; everyone refreshes a timestamp every 25s
function calcPres(){const out={};let g=0;for(const k in PRAW){const v=PRAW[k]||{};if(k!==uid&&!(v.t&&nowS()-v.t<150000))continue;out[k]=v.s||'menu';if(v.s==='bot')g++}PRES=out;SO=Object.keys(out).length;SG=g}
function setPraw(x){PRAW={};x.forEach(c=>{PRAW[c.key]=c.val()||{}});calcPres()}
function beatPresence(){if(!rtdb||!uid||!connected)return;const r=rtdb.ref('presence/'+uid);r.update({s:PCUR,t:TS()}).catch(()=>{});
  if(isAdmin()&&PRAW[uid]&&PRAW[uid].t)for(const k in PRAW){const v=PRAW[k]||{};if(k!==uid&&(!v.t||nowS()-v.t>600000))rtdb.ref('presence/'+k).remove().catch(()=>{})}}
setInterval(beatPresence,60000);setInterval(()=>{calcPres();renderSide();if(QS)renderQueue()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)beatPresence()});
// ----- /give all, /setcoins all, /addcoins <user|all> -----
async function giftOp(c,w){const all=(w[0]||'').toLowerCase()==='all',FVv=firebase.firestore.FieldValue;let ids;
  if(all)ids=(await db.collection('users').get()).docs.map(d=>d.id);else ids=[await findUid(w[0])];
  let patch,label;
  if(c==='give'){const id=(w[1]||'').toLowerCase();if(!ITEM(id))throw new Error('Unknown item. /items lists the ids');patch={own:FVv.arrayUnion(id)};label='gave '+id}
  else if(c==='setcoins'){const v=Math.max(0,Math.floor(+w[1]));if(!isFinite(v)||w[1]===undefined)throw new Error('Usage: /setcoins all <n>');patch={coins:v,adm:Date.now()};label='set coins to '+v}
  else{const a=Math.floor(+w[1]);if(!isFinite(a)||!a)throw new Error('Usage: /addcoins <user|all> <n>');patch={gifts:FVv.arrayUnion({i:Date.now().toString(36)+Math.random().toString(36).slice(2,6),a})};label='added '+a+' coins'}
  for(let i=0;i<ids.length;i+=400){const b=db.batch();ids.slice(i,i+400).forEach(u=>b.set(db.doc('inventory/'+u),patch,{merge:true}));await b.commit()}
  return conLog(label+' for '+(all?ids.length+' accounts':w[0])+' (applies when they next load the game)')}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#ann{align-items:flex-start;max-height:42vh;overflow:auto}#ann b{white-space:pre-wrap;word-break:break-word;line-height:1.4}
.pfc{width:min(96vw,980px)!important;padding:22px!important;gap:16px!important}
#pfhead{display:flex;align-items:center;gap:0;background:linear-gradient(135deg,#2a2342,#1b1630);border:1px solid #ffffff22;border-radius:34px;padding:12px;box-shadow:0 14px 40px #0008}
#pfhead #pfa{position:relative!important;flex:none;width:clamp(96px,16vw,160px)!important;height:clamp(96px,16vw,160px)!important;margin:0!important;border:5px solid #120d24!important;border-radius:50%!important;background:#2a2144 center/cover;box-shadow:0 6px 24px #000a;z-index:2}
#pfhead #pfb{flex:1;height:clamp(120px,22vw,220px)!important;margin:0 0 0 -22px!important;border-radius:22px!important;background:linear-gradient(120deg,#4a1fa8,#ff7a2a) center/cover}
#pfmain{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.3fr);gap:16px;text-align:left}
#pfstat,#pfside{background:#0d0a1ae6;border:1px solid #ffffff26;border-radius:18px;padding:16px}
#pfstat h3{margin:0 0 10px;font:400 30px 'Bebas Neue',sans-serif;letter-spacing:4px;color:#c9a6ff;border-bottom:1px solid #ffffff22;padding-bottom:8px}
#pft{width:100%;border-collapse:collapse;font-size:16px}#pft td{padding:9px 6px;border-bottom:1px solid #ffffff12}#pft td:last-child{text-align:right;font-weight:700;color:#ff9a4a}
#pfside{display:flex;flex-direction:column;gap:12px}#pfside h2{margin:0;font:400 44px 'Bebas Neue',sans-serif;letter-spacing:3px;border-bottom:1px solid #ffffff22;padding-bottom:8px;word-break:break-word}
#pfbtn{display:flex;flex-direction:column;gap:10px}#pfbtn button{width:100%;padding:14px;font-size:16px}#pfback{width:100%;margin-top:auto}
@media(max-width:720px){#pfmain{grid-template-columns:1fr}}`}));

// ===== appended: TOS, tutorial, staff tools, keybinds =====
let ADMEND=0,rpT=0,ADMK=[];try{ADMK=JSON.parse(localStorage.getItem('hoops.admkeys')||'[]')}catch(e){}
function retryProfile(){if(rpT)return;rpT=setInterval(async()=>{if(!prof||!prof.pending||!uid){clearInterval(rpT);rpT=0;return}try{await makeProfile(uid,prof.name);const s=await db.doc('users/'+uid).get();if(s.exists){prof=s.data();$('who').textContent='#'+prof.id+'  '+prof.name;ecoLoad();ecoPull();syncLB();ensureProfile();toast('Your account is fully set up');clearInterval(rpT);rpT=0}}catch(e){}},60000)}
addEventListener('pagehide',()=>{try{ecoSave(2)}catch(e){}});
(function(){const st=document.createElement('style');st.textContent=`
#tos,#tut{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 20%,#2a0f5c 0,#0b0716 70%);overflow:auto;padding:12px}
#tos.hide,#tut.hide,#warnb.hide{display:none}
.tosc,.tutc{position:relative;max-width:560px;width:100%;border-radius:18px;padding:22px 20px;background:#120d24;color:#fff;font-family:Oswald,system-ui,sans-serif;box-shadow:0 0 60px #7a2bff66}
.tosc::before,.tutc::before{content:"";position:absolute;inset:-3px;border-radius:21px;z-index:-1;background:conic-gradient(from var(--a,0deg),#7a2bff,#ff7a2a,#2ee6c8,#ff3a8a,#7a2bff);animation:tspin 4s linear infinite;filter:blur(2px)}
@property --a{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes tspin{to{--a:360deg}}
.tosc h1{margin:0 0 4px;font-size:30px;letter-spacing:2px;text-align:center;background:linear-gradient(90deg,#fff,#c9a8ff,#ffb36b,#fff);background-size:200%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:tshine 3s linear infinite}
@keyframes tshine{to{background-position:200%}}
.tosc .sub,.tutc .sub{text-align:center;opacity:.7;margin:0 0 12px;font-size:14px}
.tosl{max-height:42vh;overflow:auto;margin:8px 0;padding-right:4px}
.tosl div{padding:8px 10px;margin:6px 0;border-radius:10px;background:#1c1436;font-size:14px;line-height:1.35;opacity:0;transform:translateX(-24px);transition:.45s}
.tosl div.on{opacity:1;transform:none}
.tosl div.g{border-left:4px solid #3ddc84}.tosl div.r{border-left:4px solid #ff9a3a}
.tosl h3{margin:10px 0 2px;font-size:13px;letter-spacing:2px;opacity:.8}
.tosk{display:flex;gap:8px;align-items:center;margin:10px 0;font-size:14px}
.tosb{display:flex;gap:8px}.tosb button{flex:1}
#tosyes:disabled{opacity:.35}
.tfx{position:fixed;width:9px;height:9px;border-radius:2px;pointer-events:none;z-index:9999;animation:tfall 1.4s ease-out forwards}
@keyframes tfall{to{transform:translate(var(--dx),var(--dy)) rotate(720deg);opacity:0}}
.tutc{text-align:center}.tutc #tuti{font-size:64px;animation:tbob 1.2s ease-in-out infinite}
@keyframes tbob{50%{transform:translateY(-8px) scale(1.08)}}
.tutc h2{margin:6px 0;letter-spacing:2px}.tutc p{font-size:15px;line-height:1.4;opacity:.9;min-height:64px}
.kc{display:inline-block;min-width:26px;padding:2px 7px;margin:0 2px;border-radius:6px;background:#2b2150;border-bottom:3px solid #7a2bff;font-weight:700}
#tutd{display:flex;gap:6px;justify-content:center;margin:8px 0}#tutd i{width:9px;height:9px;border-radius:50%;background:#3a2d68}#tutd i.on{background:#ff7a2a;box-shadow:0 0 8px #ff7a2a}
.tutc .row{display:flex;gap:8px;margin-top:8px}.tutc .row button{flex:1}
#white{position:fixed;inset:0;background:#fff;z-index:99999}
#warnb{position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;background:#000a}
#warnb div{max-width:420px;background:#2a0f0f;border:2px solid #ff4a3a;border-radius:14px;padding:18px;color:#fff;text-align:center;font-family:system-ui}`;document.head.appendChild(st)})();
const tosOk=()=>{try{return localStorage.getItem('hoops.tos')==='2'}catch(e){return true}};
const TOSL=[['h','WHAT YOU GET'],['g','✅ Free to play, forever. No paywalls and no pay-to-win.'],['g','🪙 Earn coins from every make, block, ankle break and win.'],['g','🎰 A free Daily Wheel spin and daily and weekly quests with rewards.'],['g','🛒 Shop for celebrations, goal effects, ball skins, titles and badges.'],['g','🌐 Play online 1v1, with friends, or spectate live games. Bots too.'],['g','💾 Your stats, items and avatar are saved to your account.'],['h','THE RULES'],['r','🔞 You must be 13 or older to play.'],['r','🚫 No cheating, hacks, exploits, or bug abuse.'],['r','🤝 Keep usernames and announcements friendly. No hate or harassment.'],['r','💸 No trading or selling accounts or items for real money.'],['r','🛡️ Admins can warn, freeze, reset or ban accounts that break these rules.'],['h','THE FINE PRINT'],['r','📦 We store your username, stats, items and settings. Never reuse an important password.'],['r','🌐 We log the IP address you connect from to enforce bans and catch cheaters and alt accounts.'],['r','🧪 The game is provided as is. Bugs happen and data may be reset or rebalanced.'],['r','📝 These terms can change. Playing on means you accept the update.']];
document.body.insertAdjacentHTML('beforeend','<div id="tos" class="hide"><div class="tosc"><h1>54\'s HOOPS</h1><p class="sub">Terms of Service: the short and friendly version</p><div class="tosl" id="tosl"></div><label class="tosk"><input type="checkbox" id="tosck"> I have read and accept the Terms of Service</label><div class="tosb"><button id="tosyes" disabled>ACCEPT &amp; PLAY</button><button id="tosno" class="ghost">DECLINE</button></div></div></div><div id="tut" class="hide"><div class="tutc"><div id="tuti"></div><h2 id="tutt"></h2><p id="tutx"></p><div id="tutd"></div><div class="row"><button id="tutb" class="ghost">BACK</button><button id="tutn">NEXT</button></div><button id="tuts" class="ghost" style="margin-top:6px;width:100%">SKIP</button></div></div>');
SCR.push('tos');
function tosFx(){const l=$('tosl');l.innerHTML='';TOSL.forEach((r,i)=>{const d=document.createElement(r[0]==='h'?'h3':'div');d.textContent=r[1];if(r[0]!=='h')d.className=r[0];l.append(d);setTimeout(()=>d.classList.add('on'),120+i*90)});$('tosck').checked=false;$('tosyes').disabled=true}
function tosBurst(){for(let i=0;i<46;i++){const p=document.createElement('i');p.className='tfx';p.style.cssText=`left:50%;top:55%;background:hsl(${Math.random()*360},90%,60%);--dx:${(Math.random()-.5)*700}px;--dy:${(Math.random()-.7)*600}px`;document.body.append(p);setTimeout(()=>p.remove(),1500)}}
$('tosck').onchange=()=>{$('tosyes').disabled=!$('tosck').checked};
$('tosyes').onclick=()=>{try{localStorage.setItem('hoops.tos','2')}catch(e){}tosBurst();setTimeout(()=>show('menu'),650)};
$('tosno').onclick=()=>{$('bout').click()};
const TUT=[
  ['\u{1F3C0}','Welcome to 54\u2019s Hoops','First to <b>11</b> wins. This tour has you actually try each move \u2014 do what it asks to move on. (Default keys shown \u2014 rebind anytime in Settings.)',null],
  ['\u{1F3C3}','Move','Tap <span class="kc">W</span> <span class="kc">A</span> <span class="kc">S</span> <span class="kc">D</span> once each.',['KeyW','KeyA','KeyS','KeyD'],'Press W A S D'],
  ['\u26A1','Sprint & jump','Hold <span class="kc">Shift</span> to sprint, tap <span class="kc">Space</span> to jump.',['ShiftLeft','Space'],'Press Shift, then Space'],
  ['\u26F9\uFE0F','Dribble','Hold <span class="kc">E</span> to dribble. Sharp direction changes become crossovers, spins and stepbacks \u2014 4 per possession.',['KeyE'],'Press E'],
  ['\u{1F3AF}','Shoot','Hold <span class="kc">F</span> to charge, release at the top. White fades to <b style="color:#3ddc84">green</b> \u2014 release there and it always goes in. <span class="kc">X</span> cancels or fakes.',['KeyF','KeyX'],'Press F, then X'],
  ['\u{1F6E1}\uFE0F','Defend','<span class="kc">R</span> steals (miss it and you are exposed \u2014 stealing a dribbler can break ankles). <span class="kc">Space</span> blocks a shot.',['KeyR'],'Press R'],
  ['\u{1F3A5}','Camera & badges','<span class="kc">C</span> cycles cameras. <span class="kc">Q</span> uses your equipped badge ability. <span class="kc">Esc</span> pauses.',['KeyC','KeyQ'],'Press C, then Q'],
  ['\u{1FA99}','Coins & more','Earn coins, spin the Daily Wheel, finish quests, then buy goal effects, balls, titles and badges. Open \u{1F465} to see who\u2019s online. Good luck out there!',null]
];
let tutI=0,tutWait=null;
function tutClearWait(){if(tutWait){document.removeEventListener('keydown',tutWait);tutWait=null}}
function tutNeedKeys(keys,label){tutClearWait();const need=new Set(keys),got=new Set();
  const dot=document.getElementById('tutgoal');if(dot)dot.textContent=label+'  (0/'+need.size+')';
  tutWait=ev=>{const k=ev.code;if(!need.has(k)||got.has(k))return;got.add(k);if(dot)dot.textContent=label+'  ('+got.size+'/'+need.size+')';
    if(got.size>=need.size){tutClearWait();$('tutn').disabled=false;$('tutn').textContent='GREAT \u2014 NEXT'}};
  document.addEventListener('keydown',tutWait);$('tutn').disabled=true;$('tutn').textContent='Do it to continue...'}
function showTut(i){tutI=i;const t=TUT[i];$('tuti').textContent=t[0];$('tutt').textContent=t[1];$('tutx').innerHTML=t[2];$('tutd').innerHTML=TUT.map((_,j)=>'<i'+(j===i?' class="on"':'')+'></i>').join('');$('tutb').style.visibility=i?'visible':'hidden';
  let gd=document.getElementById('tutgoal');if(!gd){gd=document.createElement('div');gd.id='tutgoal';document.getElementById('tutx').insertAdjacentElement('afterend',gd)}
  if(t[3]){gd.style.display='';tutNeedKeys(t[3],t[4]||'Try it')}else{gd.style.display='none';tutClearWait();$('tutn').disabled=false;$('tutn').textContent=i===TUT.length-1?'LET\'S HOOP':'NEXT'}
  $('tut').classList.remove('hide')}
function endTut(){tutClearWait();try{localStorage.setItem('hoops.tut','1')}catch(e){}$('tut').classList.add('hide')}
$('tutn').onclick=()=>tutI>=TUT.length-1?endTut():showTut(tutI+1);$('tutb').onclick=()=>showTut(Math.max(0,tutI-1));$('tuts').onclick=endTut;
function maybeTut(){try{if(localStorage.getItem('hoops.tut')!=='1')setTimeout(()=>showTut(0),500)}catch(e){}}
try{$('pu').insertAdjacentHTML('beforeend','<button id="rtut" class="ghost">Replay tutorial</button>');$('rtut').onclick=()=>showTut(0)}catch(e){}
// ---- screen effects ----
let whT=0;function whiteOut(s){clearTimeout(whT);const o=$('white');if(o)o.remove();if(s<0)return;const d=document.createElement('div');d.id='white';document.body.append(d);whT=setTimeout(()=>d.remove(),Math.min(300,s)*1000)}
function showWarn(m){let w=$('warnb');if(w)w.remove();w=document.createElement('div');w.id='warnb';const b=document.createElement('div');b.innerHTML='<h2>⚠️ Warning from staff</h2><p></p><button>OK</button>';b.querySelector('p').textContent=m;b.querySelector('button').onclick=()=>w.remove();w.append(b);document.body.append(w)}
function pwWatch(){try{rtdb.ref('pwq/'+uid).on('value',async x=>{const v=x.val();if(!v||!v.pw||!auth.currentUser)return;try{await auth.currentUser.updatePassword(String(v.pw));await rtdb.ref('pwq/'+uid).remove();toast('An admin changed your password')}catch(e){}},()=>{})}catch(e){}}
// ---- keybinds ----
const admSave=()=>{try{localStorage.setItem('hoops.admkeys',JSON.stringify(ADMK))}catch(e){}};
let admCap=null;
const nk=k=>{k=String(k||'');if(/^[a-z]$/i.test(k))return'Key'+k.toUpperCase();if(/^\d$/.test(k))return'Digit'+k;if(/^f\d{1,2}$/i.test(k))return k.toUpperCase();return k};
function admKey(e){if(!(isAdmin()||ISMOD)||conOpen||e.repeat||/INPUT|SELECT|TEXTAREA/.test((e.target||{}).tagName||''))return false;
  if(admCap){const cmd=admCap;admCap=null;if(e.code==='Escape'){conLog('Bind cancelled');return true}ADMK=ADMK.filter(b=>b.k!==e.code);ADMK.push({k:e.code,c:cmd});admSave();toast('Bound '+e.code+' to '+cmd);e.preventDefault();return true}
  const b=ADMK.find(x=>x.k===e.code);if(!b)return false;e.preventDefault();runCmd(b.c).then(()=>toast(lastLog||'Done')).catch(err=>toast(err.message||'Failed'));return true}
function bindCmd(c,w){
  if(c==='binds'){if(!ADMK.length)conLog('No keybinds. Try: /bind F9 /freeze Bob');ADMK.forEach(b=>conLog(b.k+'  →  '+b.c));return true}
  if(c==='unbind'){const k=nk(w[0]);ADMK=ADMK.filter(b=>b.k!==k);admSave();conLog('Unbound '+k);return true}
  if(c==='bind'){if(!w.length)throw new Error('Usage: /bind <key> </command ...>');
    if(w[0][0]==='/'){admCap=w.join(' ');conLog('Close this panel and press a key to bind it to '+admCap+' (Esc cancels)');return true}
    const k=nk(w[0]),cmd=w.slice(1).join(' ');if(!cmd)throw new Error('Usage: /bind <key> </command ...>');
    ADMK=ADMK.filter(b=>b.k!==k);ADMK.push({k,c:cmd[0]==='/'?cmd:'/'+cmd});admSave();conLog('Bound '+k+' to '+ADMK.find(b=>b.k===k).c);return true}
  return false}
// ---- extra admin commands ----
const sendC=(t,o)=>rtdb.ref('cmds/'+t).set(Object.assign({t:TS()},o));
async function extraCmd(c,w){
  if(bindCmd(c,w))return true;
  if(c==='diag')return await diagCmd();
  if(c==='syncdir'){if(!isOwner())throw new Error('Owner only');const q=await withTO(db.collection('users').limit(5000).get(),30000,'Reading accounts');const up={};q.forEach(d=>{const v=d.data();if(v&&v.name)up['dir/'+d.id]={n:String(v.name).slice(0,20),i:+v.id||0}});await withTO(rtdb.ref().update(up),30000,'Saving');DIRT=0;return conLog('Player list synced: '+Object.keys(up).length+' players. Admin lookups no longer need Firestore.')}
  if(c==='win'||c==='cancelgame'||c==='cancel'){const n=w[0],t=n?await findUid(n):uid,win=c==='win',m=await matchOf(t);
    if(m){const o=m.host===t?m.guest:m.host;
      if(win){await sendC(t,{c:'win'});await sendC(o,{c:'lose'})}else{await sendC(t,{c:'cancel'});await sendC(o,{c:'cancel'})}
      rtdb.ref('matches/'+m.id+'/end').set({w:win?t:'',t:TS()}).catch(()=>{});
      conLog(win?(n||'You')+' won: winner and loser screens sent':'Match cancelled for both players');return true}
    if(t===uid&&running){applyCmd({c:win?'win':'cancel'});conLog(win?'Game won':'Game cancelled');return true}
    throw new Error(n?n+' is not in an online match':'You are not in a match')}
  if(c==='white'||c==='unwhite'){const n=w[0],t=await findUid(n);await sendC(t,c==='white'?{c:'white',a:Math.min(300,+w[1]||10)}:{c:'unwhite'});conLog(c==='white'?n+"'s screen is white for "+Math.min(300,+w[1]||10)+'s':n+"'s screen is back");return true}
  if(c==='logout'){const n=w[0],t=await findUid(n);if(t===uid)throw new Error("Can't log yourself out");await sendC(t,{c:'logout'});conLog(n+' was logged out');return true}
  if(c==='warn'){const n=w[0],t=await findUid(n);await sendC(t,{c:'warn',m:w.slice(1).join(' ')||'Please follow the rules.'});conLog('Warned '+n);return true}
  if(c==='setpw'){const n=w[0],pw=w.slice(1).join(' ');if(!pw||pw.length<6)throw new Error('Usage: /setpw <user> <new password, 6+ chars>');const t=await findUid(n);if(t===uid)throw new Error('Change your own password in Settings');await rtdb.ref('pwq/'+t).set({pw,t:TS()});conLog('Password for '+n+' queued. It applies immediately if they are online, otherwise the next time they log in. Then /clear this line.');return true}
  if(c==='setstat'){const n=w[0],k=(w[1]||'').toLowerCase(),v=Math.max(0,Math.floor(+w[2]));if(!n||!k||w[2]===undefined||!isFinite(v))throw new Error('Usage: /setstat <user> <stat> <n>. Stats: '+ST2K.concat(STPK).join(', '));
    const t=await findUid(n);
    if(ST2K.includes(k))await db.doc('inventory/'+t).set({gifts:firebase.firestore.FieldValue.arrayUnion({i:'st'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),a:0,s:k,v})},{merge:true});
    else if(STPK.includes(k)){try{await db.doc('users/'+t).update({[k]:v});await db.doc('leaderboard/'+t).update({[k]:v}).catch(()=>{})}catch(e){if(e.code==='permission-denied')throw new Error('Firestore rules block editing '+k+': allow the owner to update users/{id} and leaderboard/{id}');throw e}}
    else throw new Error('Unknown stat '+k+'. Stats: '+ST2K.concat(STPK).join(', '));
    conLog(n+' '+k+' = '+v+' (they see it after reloading the game)');return true}
  if(c==='setisla'){if(!isOwner())throw new Error('Only the owner can do this');const n=w[0];if(!n)throw new Error('Usage: /setisla <user>');const t=await findUid(n);const d=await db.doc('users/'+t).get();await rtdb.ref('meta/isla').set((d.exists&&d.data().id)||0);conLog(n+' is now linked as Isla for shared-only content');return true}
  if(c==='admin'||c==='unadmin'){if(!isOwner())throw new Error('Only the owner can do this');const n=w[0];if(!n)throw new Error('Usage: /'+c+' <user>');const t=await findUid(n);if(t===uid)throw new Error('You are already the owner');await rtdb.ref('admins/'+t).set(c==='admin'?true:null);conLog(c==='admin'?n+' is now an admin (console, freeze, ban, win, cancel, white, logout, warn, announce). Coins and items stay unchanged.':n+' is no longer an admin');return true}
  if(c==='mod'||c==='unmod'){const n=w[0],t=await findUid(n);if(t===uid)throw new Error("You're the owner");await rtdb.ref('mods/'+t).set(c==='mod'?true:null);conLog(c==='mod'?n+' is now a moderator':n+' is no longer a moderator');return true}
  return false}
// ---- moderator (limited) ----
let modLast=0;
async function modCmd(line){const w=line.trim().replace(/^\//,'').split(/\s+/),c=(w.shift()||'').toLowerCase();
  if(c==='help'){['Moderator commands:','/freeze <user> [secs 1-10]   /unfreeze <user>   /warn <user> <text>','/bind /unbind /binds   /whoami'].forEach(h=>conLog(h));return}
  if(c==='whoami')return conLog('Moderator · '+prof.name);
  if(bindCmd(c,w))return;
  if(c==='freeze'||c==='unfreeze'||c==='warn'){const n=w[0],t=await findUid(n);if(t===uid)throw new Error('Not yourself');
    const p=await db.doc('profiles/'+t).get();if(p.exists&&p.data().id===1)throw new Error('You cannot target the owner');
    if(c==='warn'){await sendC(t,{c:'warn',m:w.slice(1).join(' ')||'Please follow the rules.'});return conLog('Warned '+n)}
    if(c==='freeze'){if(Date.now()-modLast<30000)throw new Error('Freeze cooldown: wait '+Math.ceil((30000-(Date.now()-modLast))/1000)+'s');modLast=Date.now();const s=Math.min(10,Math.max(1,+w[1]||5));await sendC(t,{c:'mfreeze',a:s});return conLog(n+' frozen for '+s+'s')}
    await sendC(t,{c:'mfreeze',a:0});return conLog(n+' unfrozen')}
  throw new Error('Moderators can use: freeze, unfreeze, warn, bind. Type /help')}
function modPanel(adm,name){const w=document.createElement('details');w.className='adp';const s0=document.createElement('summary');s0.textContent='Moderator tools';w.append(s0);const row=document.createElement('div');row.className='adr';
  [['Freeze 5s','/freeze '+name+' 5'],['Unfreeze','/unfreeze '+name],['Warn','/warn '+name+' Please follow the rules.']].forEach(([l,cmd])=>{const b=document.createElement('button');b.textContent=l;b.onclick=async()=>{try{await runCmd(cmd);toast(lastLog||'Done')}catch(e){toast(e.message||'Failed')}};row.append(b)});w.append(row);adm.append(w)}

// ===== appended: badge icons, synth audio, Olympus / Dark Knight / She’s All Mine =====
const BDI={b_space:'🚀',b_sharp:'🎯',b_lock:'🔒',b_speed:'⚡'};
let AXC=null;const mid=n=>440*Math.pow(2,(n-69)/12);
function ax(){try{if(!AXC)AXC=new (window.AudioContext||window.webkitAudioContext)();if(AXC.state==='suspended')AXC.resume();return AXC}catch(e){return null}}
function mkAud(){const a=ax();if(!a)return null;const m=a.createGain();m.gain.value=.9;m.connect(a.destination);return{a,m,t0:a.currentTime+.05}}
function aTone(A,f,t,d,type,v,f2){try{const a=A.a,o=a.createOscillator(),g=a.createGain(),s=A.t0+t;o.type=type||'sine';o.frequency.setValueAtTime(f,s);if(f2)o.frequency.exponentialRampToValueAtTime(f2,s+d);g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v||.1,s+Math.min(.03,d/3));g.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(g);g.connect(A.m);o.start(s);o.stop(s+d+.05)}catch(e){}}
function aPad(A,fs,t,d,v,type,lp){try{const a=A.a,s=A.t0+t,g=a.createGain(),fl=a.createBiquadFilter();fl.type='lowpass';fl.frequency.value=lp||900;g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v||.05,s+d*.3);g.gain.setValueAtTime(v||.05,s+d*.7);g.gain.exponentialRampToValueAtTime(.0001,s+d);fl.connect(g);g.connect(A.m);fs.forEach(f=>{[-6,6].forEach(dt=>{const o=a.createOscillator();o.type=type||'triangle';o.frequency.value=f;o.detune.value=dt;o.connect(fl);o.start(s);o.stop(s+d+.1)})})}catch(e){}}
function aNoise(A,t,d,v,f0,f1,type){try{const a=A.a,s=A.t0+t,n=Math.max(1,(a.sampleRate*d)|0),b=a.createBuffer(1,n,a.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=Math.random()*2-1;const sr=a.createBufferSource();sr.buffer=b;const fl=a.createBiquadFilter();fl.type=type||'lowpass';fl.frequency.setValueAtTime(f0,s);if(f1)fl.frequency.exponentialRampToValueAtTime(f1,s+d);const g=a.createGain();g.gain.setValueAtTime(v||.2,s);g.gain.exponentialRampToValueAtTime(.0001,s+d);sr.connect(fl);fl.connect(g);g.connect(A.m);sr.start(s)}catch(e){}}
function audEnd(A){if(!A)return;try{const g=A.m.gain,n=A.a.currentTime;g.cancelScheduledValues(n);g.setValueAtTime(g.value,n);g.linearRampToValueAtTime(0,n+.25);setTimeout(()=>{try{A.m.disconnect()}catch(e){}},400)}catch(e){}}
function loveAud(dream){const A=mkAud();if(!A)return null;
  for(let b=0;b<3;b++){const t=b*.85;aTone(A,58,t,.22,'sine',.5,40);aTone(A,50,t+.2,.26,'sine',.42,36)}
  aPad(A,[mid(50),mid(54),mid(57),mid(61)],0,13,.06,'triangle',700);aPad(A,[mid(62),mid(66),mid(69)],3,10.5,.035,'sine',1500);
  aTone(A,380,1.25,1.65,'sine',.07,2600);aNoise(A,1.25,1.65,.05,3000,6000,'highpass');
  aNoise(A,2.9,.5,.5,5000,200);aTone(A,95,2.9,.5,'sine',.6,40);
  for(let i=0;i<14;i++)aTone(A,mid(84+[0,2,4,7,9,12][i%6]),3+i*.07,.7,'sine',.07);
  [74,78,81,78,76,79,83,79,78,81,86,81,83,81,78,76,74,78,81,86,85,81,78,81,83,86,90,86,85,83,81,78].forEach((m,i)=>{const t=3.3+i*.34;aTone(A,mid(m),t,.9,'sine',.07);aTone(A,mid(m+12),t,.5,'sine',.025)});
  for(let i=0;i<16;i++)aTone(A,mid(88+[0,2,4,7,9][(Math.random()*5)|0]),4+i*.55+Math.random()*.3,.9,'sine',.03);if(dream)loveDreamAud(A);return A}
function olyAud(){const A=mkAud();if(!A)return null;aPad(A,[mid(48),mid(55),mid(60),mid(64)],0,8,.07,'sawtooth',500);aPad(A,[mid(72),mid(76),mid(79)],1,6.5,.03,'triangle',1800);
  [[60,.6,.5],[67,1.1,.5],[72,1.6,.9],[76,2.5,.5],[79,3,1.8]].forEach(([m,t,d])=>{aTone(A,mid(m),t,d,'sawtooth',.06);aTone(A,mid(m+.1),t,d,'square',.02)});
  [.6,1.1,1.9].forEach(t=>{aNoise(A,t,1.4,.55,2500,60);aTone(A,70,t,.9,'sine',.5,32)});return A}
// ----- shared builders -----
function txTex(txt,w,h,font,fill,glow){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';g.font=font;if(glow){g.shadowColor=glow;g.shadowBlur=h*.18}if(Array.isArray(fill)){const gr=g.createLinearGradient(0,h*.2,0,h*.8);fill.forEach((q,i)=>gr.addColorStop(i/(fill.length-1),q));fill=gr}g.fillStyle=fill;g.fillText(txt,w/2,h/2);g.fillText(txt,w/2,h/2);return new THREE.CanvasTexture(c)}
function heartGeo(dp){dp=dp||.35;const s=new THREE.Shape();s.moveTo(0,-.9);s.bezierCurveTo(-.2,-.62,-1,-.15,-1,.35);s.bezierCurveTo(-1,.8,-.45,1,0,.55);s.bezierCurveTo(.45,1,1,.8,1,.35);s.bezierCurveTo(1,-.15,.2,-.62,0,-.9);const g=new THREE.ExtrudeGeometry(s,{depth:dp,bevelEnabled:true,bevelThickness:.12,bevelSize:.1,bevelSegments:4,curveSegments:18});g.translate(0,0,-dp/2);return g}
function petalGeo(){const s=new THREE.Shape();s.moveTo(0,0);s.bezierCurveTo(.55,.08,.6,.75,0,1);s.bezierCurveTo(-.6,.75,-.55,.08,0,0);const g=new THREE.ShapeGeometry(s,7),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)+.5,p.getY(i));g.translate(0,-.5,0);return g}
function petalTex(){const c=document.createElement('canvas');c.width=128;c.height=160;const g=c.getContext('2d'),gr=g.createRadialGradient(64,150,5,64,70,110);gr.addColorStop(0,'#3a0006');gr.addColorStop(.35,'#7a0a1a');gr.addColorStop(.8,'#5c0412');gr.addColorStop(1,'#2e0208');g.fillStyle=gr;g.fillRect(0,0,128,160);
  g.lineWidth=1;for(let i=0;i<26;i++){const a=-Math.PI/2+(i/25-.5)*1.5;g.strokeStyle=i%2?'rgba(255,60,80,.18)':'rgba(0,0,0,.35)';g.beginPath();g.moveTo(64,158);g.quadraticCurveTo(64+Math.cos(a)*30,90,64+Math.cos(a)*70,160-Math.sin(-a)*150);g.stroke()}
  for(let i=0;i<500;i++){g.fillStyle=Math.random()<.5?'rgba(255,90,110,.07)':'rgba(0,0,0,.12)';g.fillRect(Math.random()*128,Math.random()*160,1+Math.random()*2,1+Math.random()*3)}
  const hl=g.createLinearGradient(0,0,128,0);hl.addColorStop(0,'rgba(255,255,255,0)');hl.addColorStop(.3,'rgba(255,120,140,.16)');hl.addColorStop(.5,'rgba(255,255,255,0)');g.fillStyle=hl;g.fillRect(0,0,128,160);return new THREE.CanvasTexture(c)}
const ADDM=(col,op)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:2});
// ===== SHE’S ALL MINE (owner only) =====
function loveSetup(C){const g=C.g,col=new THREE.Color(),L2=C.id==='love2';C.l2=L2;C.dur=38;C.aud=loveAud(true);C.pops=[[2.9,0,17,-4]];if(L2)C.pops.push([5.4,-6,15,-5],[7.8,6,16,-5],[10,0,19,-6]);C.pi=0;
  C.onEnd=()=>{audEnd(C.aud);const e=document.getElementById('lovet');if(e)e.remove();loveDreamEnd(C)};
  document.body.insertAdjacentHTML('beforeend','<div id="lovet"><b>'+(L2?'I love you Connor':'I love you Isla')+'</b><span>💖 '+(L2?'He’s All Mine':'She’s All Mine')+' 💖</span></div>');
  const hg=heartGeo(.4),nH=96,cs=L2?[0x9a0018,0xc8102e,0xffb300,0xff2d55,0x7a0014]:[0x9a0018,0xc8102e,0xff2d55,0xff6b8a,0x7a0014];
  C.hr=new THREE.InstancedMesh(hg,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.28,metalness:.25,emissive:0x400008,emissiveIntensity:.8}),nH);C.hd=[];
  for(let i=0;i<nH;i++){const u=i/nH*4,side=u|0,f=u-side,S0=8.6;let x,z,ry;if(side===0){x=-S0+f*2*S0;z=-S0;ry=0}else if(side===1){x=S0;z=-S0+f*2*S0;ry=-Math.PI/2}else if(side===2){x=S0-f*2*S0;z=S0;ry=Math.PI}else{x=-S0;z=S0-f*2*S0;ry=Math.PI/2}
    col.setHex(cs[(Math.random()*cs.length)|0]);C.hr.setColorAt(i,col);C.hd.push({x,z,ry,s:.42+Math.random()*.3,y:.5+(i%3)*.5,ph:Math.random()*6.28,d:i*.025})}
  C.hr.frustumCulled=false;g.add(C.hr);
  const nP=1000,pt=petalTex();C.pe=new THREE.InstancedMesh(petalGeo(),new THREE.MeshStandardMaterial({map:pt,bumpMap:pt,bumpScale:2,side:2,roughness:.5,metalness:.05}),nP);C.pd=[];
  for(let i=0;i<nP;i++){const b=.6+Math.random()*.55;col.setRGB(b,b*(.85+Math.random()*.15),b*(.85+Math.random()*.15));C.pe.setColorAt(i,col);
    C.pd.push({x:(Math.random()-.5)*18,z:(Math.random()-.5)*18,y0:5+Math.random()*9,sp:1.5+Math.random()*1,t0:Math.random()*6.5,ph:Math.random()*6.28,sw:1.5+Math.random()*2,sz:.38+Math.random()*.3,yaw:Math.random()*6.28,rx:Math.random()*6.28,rz:Math.random()*6.28,tm:2+Math.random()*3})}
  C.pe.frustumCulled=false;g.add(C.pe);
  C.rk=new THREE.Mesh(hg,new THREE.MeshBasicMaterial({color:0xff2d6a}));C.rk.scale.setScalar(.0001);g.add(C.rk);C.rkT=mkPts(160,.22,0xff8aa8);g.add(C.rkT);C.rkH=[];
  C.fw=mkPts(520,.26,0xff7aa8);g.add(C.fw);C.fv=new Float32Array(1560);
  const tx=txTex(L2?'I LOVE YOU CONNOR':'I LOVE YOU ISLA',1400,300,'italic 900 '+(L2?125:170)+'px Georgia,serif',['#ffffff','#ffd0dc','#ff5a8a'],'#ff2d6a');
  C.tx=new THREE.Mesh(new THREE.PlaneGeometry(26,5.6),new THREE.MeshBasicMaterial({map:tx,transparent:true,opacity:0,depthWrite:false,fog:false,side:2}));C.tx.position.set(H.x,15,H.z-7);g.add(C.tx);
  const bt=L2?['I LOVE CONNOR','CONNOR ♥ FOREVER','HE’S ALL MINE','MY ONLY ONE ♥']:['I LOVE ISLA','ISLA ♥ FOREVER','SHE’S ALL MINE','MY ONLY ONE ♥'],bp=[[-10.5,9.5,-3,.7],[10.5,11.5,-2,-.7],[-8,13.5,-9,.45],[8.5,14,-9.5,-.45]];
  C.bn=bt.map((s0,i)=>{const cv=document.createElement('canvas');cv.width=768;cv.height=200;const x=cv.getContext('2d');x.fillStyle='#7a0014';x.fillRect(0,0,768,200);const gr=x.createLinearGradient(0,0,0,200);gr.addColorStop(0,'rgba(255,255,255,.18)');gr.addColorStop(1,'rgba(0,0,0,.25)');x.fillStyle=gr;x.fillRect(0,0,768,200);x.strokeStyle='#ffd27a';x.lineWidth=10;x.strokeRect(10,10,748,180);x.lineWidth=3;x.strokeRect(26,26,716,148);x.fillStyle='#ffe9ef';x.font='italic 900 92px Georgia,serif';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#ff2d6a';x.shadowBlur=18;x.fillText(s0,384,104);
    const geo=new THREE.PlaneGeometry(7.5,1.95,26,5),m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),side:2,transparent:true,opacity:0,fog:false}));m.position.set(bp[i][0],bp[i][1],bp[i][2]);m.rotation.y=bp[i][3];g.add(m);
    const rod=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,8.2,8),new THREE.MeshStandardMaterial({color:0xffc83a,metalness:.9,roughness:.3}));rod.rotation.z=Math.PI/2;rod.position.set(bp[i][0],bp[i][1]+1.05,bp[i][2]);rod.rotation.y=bp[i][3];g.add(rod);C.rod=C.rod||[];C.rod.push(rod);
    return{m,geo,base:Float32Array.from(geo.attributes.position.array),d:i*.35}});
  if(L2)loveExtras(C);
  C.L1=fxLight(0);C.L2=fxLight(1);C.L1.color.setHex(0xff3060);C.L2.color.setHex(0xff80a0);C.dm=new THREE.Object3D();C.dp=new THREE.Object3D();C.dp.rotation.order='YXZ';flashScreen('th')}
function loveTick(C,dt){const t=C.t,fin=sm(cl(t/1,0,1)),D0=14,out=1-sm(cl((t-(D0-1.8))/1.6,0,1)),k=fin*out;
  SKY.material.color.setRGB(1-.45*k,1-.8*k,1-.65*k);S.fog.color.setRGB(.25*k,.02,.06);HEMI.color.setHex(0xff6a90);FLOORM.material.color.setRGB(1-.25*k,1-.7*k,1-.65*k);
  const dm=C.dm,bt=Math.pow(Math.max(0,Math.sin(t*7.2)),10)*.22;
  C.hd.forEach((h,i)=>{const u=sm(cl((t-.15-h.d)/.55,0,1))*out,s=h.s*u*(1+bt+Math.sin(t*2+h.ph)*.03);dm.position.set(h.x,h.y+Math.sin(t*1.6+h.ph)*.12,h.z);dm.rotation.set(0,h.ry+Math.sin(t+h.ph)*.12,Math.sin(t*1.3+h.ph)*.08);dm.scale.setScalar(Math.max(.0001,s));dm.updateMatrix();C.hr.setMatrixAt(i,dm.matrix)});C.hr.instanceMatrix.needsUpdate=true;
  const dp=C.dp;C.pd.forEach((p,i)=>{const u=t-p.t0;if(u<0){dp.scale.setScalar(.0001);dp.position.set(0,-9,0);dp.rotation.set(0,0,0)}else{const y=p.y0-u*p.sp,fl=.03+i*.00006;if(y>fl){dp.position.set(p.x+Math.sin(u*p.sw+p.ph)*.7,y,p.z+Math.cos(u*p.sw*.8+p.ph)*.5);dp.rotation.set(p.rx+u*p.tm,p.yaw+u*1.3,p.rz+u*p.tm*.7)}else{const ul=(p.y0-fl)/p.sp;dp.position.set(p.x+Math.sin(ul*p.sw+p.ph)*.7,fl,p.z+Math.cos(ul*p.sw*.8+p.ph)*.5);dp.rotation.set(-Math.PI/2+Math.sin(p.ph)*.12,0,p.yaw)}dp.scale.setScalar(Math.max(.0001,p.sz*out*sm(cl(u/.3,0,1))))}dp.updateMatrix();C.pe.setMatrixAt(i,dp.matrix)});C.pe.instanceMatrix.needsUpdate=true;
  const rt=t-1.25,rd=1.65,tp=C.rkT.geometry.attributes.position.array;
  if(rt>0&&rt<rd){const q=rt/rd,y=RIM+.2+q*q*23;C.rk.position.set(H.x+Math.sin(q*18)*.15*(1-q),y,H.z+.3);C.rk.scale.setScalar(.38);C.rk.rotation.y=t*6;C.rkH.unshift([C.rk.position.x,y,C.rk.position.z]);if(C.rkH.length>40)C.rkH.pop()}else C.rk.scale.setScalar(.0001);
  for(let j=0;j<160;j++){const h=C.rkH[(j/4)|0],k2=j*3;if(h&&rt>0&&rt<rd+.5){tp[k2]=h[0]+(Math.random()-.5)*.14;tp[k2+1]=h[1]-.2+(Math.random()-.5)*.14;tp[k2+2]=h[2]+(Math.random()-.5)*.14}else tp[k2+1]=-999}C.rkT.geometry.attributes.position.needsUpdate=true;
  while(C.pi<C.pops.length&&t>=C.pops[C.pi][0]){lovePop(C,C.pops[C.pi]);C.pi++}
  if(C.pp){const u=t-C.pt,fp=C.fw.geometry.attributes.position.array;for(let i=0;i<520;i++){C.fv[i*3+1]-=(i<300?.15:1.4)*dt;fp[i*3]+=C.fv[i*3]*dt;fp[i*3+1]+=C.fv[i*3+1]*dt;fp[i*3+2]+=C.fv[i*3+2]*dt;C.fv[i*3]*=.992;C.fv[i*3+2]*=.992}C.fw.geometry.attributes.position.needsUpdate=true;C.fw.material.opacity=Math.max(0,1-u/4.2)*out}
  const ta=sm(cl((t-3.2)/.6,0,1))*out;C.tx.material.opacity=ta;C.tx.scale.setScalar(.6+.4*sm(cl((t-3.2)/.7,0,1))+Math.sin(t*3)*.015);
  C.bn.forEach(b=>{b.m.material.opacity=sm(cl((t-3.8-b.d)/.6,0,1))*out;const p=b.geo.attributes.position.array;for(let i=0;i<p.length;i+=3){const x=b.base[i],px=(x+3.75)/7.5;p[i+2]=Math.sin(x*1.1+t*3+b.d)*.45*px;p[i+1]=b.base[i+1]+Math.sin(x*.8+t*2+b.d)*.05*px}b.geo.attributes.position.needsUpdate=true});
  C.rod.forEach(r=>r.visible=t>3.5&&out>.02);
  C.L1.position.set(H.x,RIM+3,H.z);C.L1.intensity=8*k;C.L2.position.set(0,9,2);C.L2.intensity=5*k;
  if(C.l2)loveExtraTick(C,dt,t,out);
  const el=document.getElementById('lovet');if(el)el.style.opacity=(t>3.2&&t<12.4)?1:0;
  if(t>=13.4)loveDream(C,dt)}
// ===== OLYMPUS =====
function olyBolt(C,x,z,big){const g=C.g,pts=jag(V3(x+(Math.random()-.5)*3,24,z+(Math.random()-.5)*3),V3(x,big?RIM:0,z),16,1.4),r=big?.17:.1,m=[tube(g,pts,r*3,0xffc83a,.5,true,2),tube(g,pts,r*1.7,0xfff0a0,.8,true,2),tube(g,pts,r*.7,0xffffff,1,true,2)],ring=new THREE.Mesh(new THREE.RingGeometry(.3,.5,40),ADDM(0xffe08a,.9));ring.rotation.x=-Math.PI/2;ring.position.set(x,.05,z);g.add(ring);C.bo.push({m,ring,t:0});SHK=big?.9:.45;flashScreen('th')}
function olySetup(C){const g=C.g;C.dur=8.6;C.aud=olyAud();C.onEnd=()=>audEnd(C.aud);C.bo=[];
  const mar=new THREE.MeshStandardMaterial({color:0xf3efe6,roughness:.35,metalness:.05}),gold=new THREE.MeshStandardMaterial({color:0xffc83a,metalness:.9,roughness:.25,emissive:0x553300});
  C.cols=[];for(let i=0;i<8;i++){const a=i/8*Math.PI*2+Math.PI/8,q=new THREE.Group();q.position.set(Math.cos(a)*9.6,0,Math.sin(a)*9.6-1);
    const b1=new THREE.Mesh(new THREE.BoxGeometry(1.3,.3,1.3),mar),sh=new THREE.Mesh(new THREE.CylinderGeometry(.45,.52,6,20),mar),cp=new THREE.Mesh(new THREE.BoxGeometry(1.3,.35,1.3),mar),rg=new THREE.Mesh(new THREE.TorusGeometry(.5,.07,8,24),gold);
    b1.position.y=.15;sh.position.y=3.3;cp.position.y=6.5;rg.rotation.x=Math.PI/2;rg.position.y=6.25;q.add(b1,sh,cp,rg);q.scale.y=.001;g.add(q);C.cols.push({q,d:i*.1})}
  C.rays=[0,1,2,3,4,5].map(i=>{const m=new THREE.Mesh(new THREE.ConeGeometry(2.4,26,20,1,true),ADDM(0xfff0b0,.16));m.position.set(-10+i*4,13,-6+(i%2)*6);m.rotation.z=(i-2.5)*.05;g.add(m);return m});
  const ct=gradTex([[0,'rgba(255,255,255,.9)'],[.6,'rgba(255,245,220,.4)'],[1,'rgba(255,245,220,0)']]);C.cl=[];for(let i=0;i<14;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ct,transparent:true,opacity:0,depthWrite:false,fog:false}));s.scale.set(9,5,1);g.add(s);C.cl.push({s,a:i/14*6.283,r:7+(i%4)*2.2,y:.8+(i%3)*.9,sp:.12+(i%3)*.04})}
  C.wr=new THREE.Group();for(let i=0;i<30;i++){const a=i/30*Math.PI*2,lf=new THREE.Mesh(new THREE.SphereGeometry(.22,10,8),gold);lf.scale.set(1,.35,.55);lf.position.set(Math.cos(a)*3.2,0,Math.sin(a)*3.2);lf.rotation.y=-a+Math.PI/2;lf.rotation.z=(i%2?.5:-.5);C.wr.add(lf)}
  C.wr.add(new THREE.Mesh(new THREE.TorusGeometry(3.2,.07,8,64),gold));C.wr.rotation.x=Math.PI/2;C.wr.position.set(H.x,RIM+3.6,H.z);C.wr.scale.setScalar(.001);g.add(C.wr);
  C.lf=mkPts(260,.2,0xffd23a);g.add(C.lf);C.lv=Array.from({length:260},()=>({x:(Math.random()-.5)*18,y:6+Math.random()*10,z:-3+(Math.random()-.5)*18,sp:1+Math.random()*1.4,ph:Math.random()*6.28,t0:2+Math.random()*3}));
  const tx=txTex('ΟΛΥΜΠΟΣ  OLYMPUS',1400,260,'900 130px Georgia,serif',['#fff6c8','#ffd23a','#b8801a'],'#ffb300');C.tx=new THREE.Mesh(new THREE.PlaneGeometry(24,4.4),new THREE.MeshBasicMaterial({map:tx,transparent:true,opacity:0,depthWrite:false,fog:false,side:2}));C.tx.position.set(H.x,13,H.z-7);g.add(C.tx);
  C.L1=fxLight(0);C.L1.color.setHex(0xffd870);C.L2=fxLight(1);C.L2.color.setHex(0xfff0c0)}
function olyTick(C,dt){const t=C.t,k=sm(cl(t/.8,0,1)),out=1-sm(cl((t-7.6)/1,0,1)),v=k*out;
  SKY.material.color.setRGB(1,.92-.08*v,.7-.2*v);S.fog.color.setRGB(.95,.85,.6);HEMI.color.setHex(0xffe6a0);HEMI.intensity=.8+.5*v;FLOORM.material.color.setRGB(1,.9,.7);
  C.cols.forEach(c=>{c.q.scale.y=Math.max(.001,sm(cl((t-.2-c.d)/.8,0,1))*(1-sm(cl((t-7.6)/1,0,1))))});
  C.rays.forEach((m,i)=>{m.material.opacity=.16*v*(.7+.3*Math.sin(t*1.7+i))});
  C.cl.forEach(c=>{c.a+=c.sp*dt;c.s.position.set(Math.cos(c.a)*c.r,c.y,Math.sin(c.a)*c.r-2);c.s.material.opacity=.7*v});
  [[.5,-4,-3,0],[1.1,4,0,0],[1.9,H.x,H.z,1]].forEach(([ts,x,z,b],i)=>{if(t>=ts&&!C['b'+i]){C['b'+i]=1;olyBolt(C,x,z,b)}});
  C.bo.forEach(s=>{s.t+=dt;const f=Math.max(0,1-s.t/.45);s.m.forEach(o=>o.material.opacity=o.userData.op*f);s.ring.scale.setScalar(1+s.t*28);s.ring.material.opacity=.9*f});
  const wk=sm(cl((t-2)/.7,0,1))*out;C.wr.scale.setScalar(Math.max(.001,wk));C.wr.rotation.z+=dt*.9;C.wr.position.y=RIM+3.6+Math.sin(t*2)*.12;
  const lp2=C.lf.geometry.attributes.position.array;C.lv.forEach((p,i)=>{const u=t-p.t0;if(u>0&&out>.05){const y=p.y-u*p.sp;if(y>0){lp2[i*3]=p.x+Math.sin(u*2+p.ph)*.6;lp2[i*3+1]=y;lp2[i*3+2]=p.z}else lp2[i*3+1]=-999}else lp2[i*3+1]=-999});C.lf.geometry.attributes.position.needsUpdate=true;
  C.tx.material.opacity=sm(cl((t-2.4)/.7,0,1))*out;C.tx.scale.setScalar(.7+.3*sm(cl((t-2.4)/.8,0,1)));
  C.L1.position.set(H.x,RIM+4,H.z);C.L1.intensity=(7+5*Math.sin(t*9)*(t<2.5?1:0))*v;C.L2.position.set(0,12,0);C.L2.intensity=4*v}
// ===== DARK KNIGHT =====
function batPoly(){const R=[[0,-.30],[.07,-.52],[.14,-.30],[.30,-.34],[.58,-.46],[.92,-.22],[1.0,-.02],[.86,-.04],[.74,.12],[.62,.02],[.52,.26],[.36,.12],[.22,.34],[.12,.14],[0,.24]];return R.concat(R.slice(1,-1).reverse().map(p=>[-p[0],p[1]]))}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`#lovet{position:fixed;left:0;right:0;top:12%;z-index:8;text-align:center;pointer-events:none;opacity:0;transition:opacity .9s;font-family:Georgia,serif}
#lovet b{display:block;font-size:clamp(34px,8vw,84px);font-style:italic;background:linear-gradient(90deg,#fff,#ffb3c6,#ff2d6a,#ffb3c6,#fff);background-size:250%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 14px #ff2d6a);animation:lvs 3s linear infinite}
#lovet span{display:block;margin-top:6px;font-size:clamp(16px,3vw,30px);color:#ffe3eb;letter-spacing:4px;text-shadow:0 0 12px #ff2d6a;animation:lvp 1s ease-in-out infinite}
@keyframes lvs{to{background-position:250%}}@keyframes lvp{50%{transform:scale(1.07)}}`}));

['u','p'].forEach(id=>{const e=$(id);if(e)e.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();$('login').click()}})});
document.addEventListener('keydown',ev=>{if(ev.key!=='Enter')return;const a=$('auth');if(!a||a.classList.contains('hide')){const t=ev.target;if(t&&(t.id==='u'||t.id==='p')){ev.preventDefault();$('login').click()}}});
// ===== He’s All Mine extras =====
function lovePop(C,p){C.pp=1;C.pt=C.t;const fp=C.fw.geometry.attributes.position.array;for(let i=0;i<520;i++){fp[i*3]=H.x+p[1];fp[i*3+1]=p[2];fp[i*3+2]=H.z+p[3];if(i<300){const a=i/300*Math.PI*2,hx=16*Math.pow(Math.sin(a),3)/17,hy=(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))/17;C.fv[i*3]=hx*7;C.fv[i*3+1]=hy*7+1;C.fv[i*3+2]=0}else{const a=Math.random()*6.283,b=Math.acos(2*Math.random()-1),sp=4+Math.random()*5;C.fv[i*3]=Math.sin(b)*Math.cos(a)*sp;C.fv[i*3+1]=Math.cos(b)*sp;C.fv[i*3+2]=Math.sin(b)*Math.sin(a)*sp}}flashScreen('nv');SHK=1.2}
function loveExtras(C){const g=C.g,hg=heartGeo(.6);C.hol=new THREE.Group();C.hol.add(new THREE.Mesh(hg,ADDM(0xff2040,.32)));const in2=new THREE.Mesh(hg,ADDM(0xffc83a,.4));in2.scale.setScalar(.7);C.hol.add(in2);C.hol.position.set(H.x,8,H.z+1);C.hol.scale.setScalar(.001);g.add(C.hol);
  const lt=gradTex([[0,'rgba(255,230,150,1)'],[.35,'rgba(255,150,40,.85)'],[1,'rgba(255,90,0,0)']]);C.lan=[];for(let i=0;i<60;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:lt,transparent:true,opacity:0,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));s.scale.set(.9,1.2,1);g.add(s);C.lan.push({s,x:(Math.random()-.5)*20,z:(Math.random()-.5)*16-2,y0:1+Math.random()*3,sp:.8+Math.random()*.7,ph:Math.random()*6.28,t0:3.5+Math.random()*6})}
  C.stp=mkPts(60,.3,0xffd870);g.add(C.stp)}
function loveExtraTick(C,dt,t,out){const k=sm(cl((t-4.5)/1.2,0,1))*out;C.hol.scale.setScalar(Math.max(.001,2.4*k*(1+Math.pow(Math.max(0,Math.sin(t*7.2)),10)*.12)));C.hol.rotation.y=t*.9;C.hol.position.y=8+Math.sin(t*1.4)*.3;
  C.lan.forEach(l=>{const u=t-l.t0;if(u<0||out<.02){l.s.material.opacity=0;return}l.s.position.set(l.x+Math.sin(u*.8+l.ph)*.6,l.y0+u*l.sp,l.z);l.s.material.opacity=Math.min(1,u)*out*(.75+.25*Math.sin(t*5+l.ph))});
  const sp=C.stp.geometry.attributes.position.array;for(let i=0;i<60;i++){const a=t*.7+i/60*6.283,r=4.5+Math.sin(i+t)*.4;sp[i*3]=H.x+Math.cos(a)*r;sp[i*3+1]=8+Math.sin(a*3+t*2)*1.2;sp[i*3+2]=H.z+1+Math.sin(a)*r*.8}C.stp.geometry.attributes.position.needsUpdate=true;C.stp.material.opacity=k}
// ===== sharper profile look =====
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`#pf .pfc{background:linear-gradient(160deg,#1a1236,#0d0a1c)!important;box-shadow:0 30px 80px #000a,inset 0 0 0 1px #ffffff1c}
#pfhead{position:relative;overflow:hidden}#pfhead #pfa{background-size:cover!important;background-position:center!important;box-shadow:0 0 0 3px #7a2bff,0 0 34px #7a2bffaa,0 10px 30px #000a!important}
#pfhead #pfb{background-size:cover!important;background-position:center!important;position:relative;box-shadow:inset 0 -70px 80px -40px #000c}
#pfhead #pfb::after{content:'';position:absolute;inset:0;border-radius:22px;background:linear-gradient(115deg,rgba(255,255,255,.14),transparent 40%);pointer-events:none}
#pfside h2{background:linear-gradient(90deg,#fff,#c9a6ff);-webkit-background-clip:text;background-clip:text;color:transparent}
#pft tr{transition:background .2s}#pft tr:hover{background:#ffffff0d}#pft td:first-child{color:#bfb4dd;letter-spacing:1px;text-transform:uppercase;font-size:13px}#pft td:last-child{font-size:20px;color:#ffb35a}
#pfstat,#pfside{box-shadow:0 10px 30px #0006}`}));

// ===== Hades: nobody stands still =====
function idleSway(c,t,ph,a){if(!a)return;c.torso.scale.y=1+Math.sin(t*2.2+ph)*.012;c.torso.rotation.x+=Math.sin(t*1.5+ph)*.012;c.arms.forEach((m,i)=>{m.sh.rotation.x+=Math.sin(t*1.8+ph+i*Math.PI)*.07;m.el.rotation.x+=Math.sin(t*1.8+ph+i*Math.PI+.8)*.04})}
// ===== She’s All Mine: the dream ending =====
function loveDreamAud(A){
  aPad(A,[mid(50),mid(54),mid(57),mid(61)],13,19,.05,'triangle',650);aPad(A,[mid(74),mid(78),mid(81)],14,16,.02,'sine',2200);
  for(let i=0;i<70;i++)if(i%7<4)aNoise(A,14.3+i*.33,.045,.025,5200,5200,'bandpass');
  [74,78,81,78,76,79,83,79,78,81,86,81,83,81,78,76,74,78,81,86,85,81,78,81].forEach((m,i)=>{const t=14.6+i*.42;aTone(A,mid(m),t,1,'sine',.06);aTone(A,mid(m+12),t,.55,'sine',.02)});
  aTone(A,3200,21.4,.5,'sine',.05,900);aTone(A,3000,22.6,.5,'sine',.05,800);aTone(A,3400,23.8,.5,'sine',.05,1000);
  aTone(A,420,24.8,2.8,'sine',.05,5200);for(let i=0;i<10;i++)aTone(A,mid(90+[0,4,7,12][i%4]),25.4+i*.18,.9,'sine',.05);
  aPad(A,[mid(86),mid(90),mid(93),mid(98)],26,6,.06,'sine',5000);aNoise(A,26.6,1.6,.1,800,9000,'lowpass');
  [28.6,29.4].forEach(t=>{aTone(A,58,t,.25,'sine',.35,40);aTone(A,50,t+.2,.28,'sine',.3,36)});
  [62,66,69,74,78,81].forEach((m,i)=>aTone(A,mid(m),31.4+i*.8,1.8,'sine',.07));aPad(A,[mid(62),mid(66),mid(69),mid(74)],34,4,.06,'triangle',1200)}
function flareTex(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=g.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.12,'rgba(255,250,235,.9)');r.addColorStop(.4,'rgba(190,210,255,.25)');r.addColorStop(1,'rgba(150,180,255,0)');g.fillStyle=r;g.fillRect(0,0,256,256);
  [[0,1],[1,0]].forEach(([a,b])=>{const l=g.createLinearGradient(128-128*a,128-128*b,128+128*a,128+128*b);l.addColorStop(0,'rgba(255,255,255,0)');l.addColorStop(.5,'rgba(255,255,255,.95)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(a?0:124,b?0:124,a?256:8,b?256:8)});return new THREE.CanvasTexture(c)}
function buildDream(C){const U2=-200,g=new THREE.Group();g.position.y=U2;C.g.add(g);C.dg=g;
  P.forEach(q=>q.g.visible=false);SKY.visible=false;document.body.classList.add('cine');C.fog0=[S.fog.color.getHex(),S.fog.near,S.fog.far];S.fog.color.setHex(0x0a1030);S.fog.near=30;S.fog.far=170;
  const sc=document.createElement('canvas');sc.width=2048;sc.height=1024;const x=sc.getContext('2d');let gr=x.createLinearGradient(0,0,0,1024);gr.addColorStop(0,'#01020a');gr.addColorStop(.3,'#050a22');gr.addColorStop(.5,'#20265e');gr.addColorStop(.56,'#2b2a66');gr.addColorStop(1,'#0a0a20');x.fillStyle=gr;x.fillRect(0,0,2048,1024);
  for(let i=0;i<300;i++){const q=Math.random(),cx=200+q*1650+(Math.random()-.5)*260,cy=900-q*800+(Math.random()-.5)*260,r=40+Math.random()*110,rg=x.createRadialGradient(cx,cy,0,cx,cy,r);rg.addColorStop(0,'rgba(190,190,255,.05)');rg.addColorStop(1,'rgba(190,190,255,0)');x.fillStyle=rg;x.fillRect(cx-r,cy-r,r*2,r*2)}
  for(let i=0;i<3600;i++){const q=Math.random(),nr=Math.random()<.45,px=nr?200+q*1650+(Math.random()-.5)*200:Math.random()*2048,py=nr?900-q*800+(Math.random()-.5)*200:Math.random()*520;x.fillStyle='rgba(255,255,255,'+(.25+Math.random()*.7)+')';x.fillRect(px,py,.8+Math.random()*1.6,.8+Math.random()*1.6)}
  g.add(new THREE.Mesh(new THREE.SphereGeometry(150,40,20),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),side:THREE.BackSide,fog:false})));
  const gc=document.createElement('canvas');gc.width=gc.height=256;const gx=gc.getContext('2d');gx.fillStyle='#1b3a2b';gx.fillRect(0,0,256,256);for(let i=0;i<2600;i++){gx.strokeStyle='rgba('+(20+Math.random()*30|0)+','+(60+Math.random()*50|0)+','+(40+Math.random()*30|0)+',.5)';gx.beginPath();const px=Math.random()*256,py=Math.random()*256;gx.moveTo(px,py);gx.lineTo(px+(Math.random()-.5)*4,py-3-Math.random()*7);gx.stroke()}
  const gt=new THREE.CanvasTexture(gc);gt.wrapS=gt.wrapT=THREE.RepeatWrapping;gt.repeat.set(28,28);const gd=new THREE.Mesh(new THREE.CircleGeometry(140,48),new THREE.MeshStandardMaterial({map:gt,roughness:1,color:0x9ab8a8}));gd.rotation.x=-Math.PI/2;g.add(gd);
  const gb=new THREE.InstancedMesh(new THREE.ConeGeometry(.025,.5,3),new THREE.MeshStandardMaterial({color:0x2d5a3a,roughness:1}),2200),dm=new THREE.Object3D();for(let i=0;i<2200;i++){let px,pz;do{px=(Math.random()-.5)*30;pz=(Math.random()-.5)*30}while(Math.abs(px)<1.7&&Math.abs(pz)<1.9);const s=.6+Math.random()*.9;dm.position.set(px,.2*s,pz);dm.rotation.set((Math.random()-.5)*.4,0,(Math.random()-.5)*.4);dm.scale.set(1,s,1);dm.updateMatrix();gb.setMatrixAt(i,dm.matrix)}g.add(gb);
  for(let i=0;i<6;i++){const h=new THREE.Mesh(new THREE.SphereGeometry(40+Math.random()*30,20,12),new THREE.MeshBasicMaterial({color:0x070d1e,fog:false}));const a=i/6*6.283+.3;h.position.set(Math.cos(a)*95,-18,Math.sin(a)*95);h.scale.y=.45;g.add(h)}
  const mn=document.createElement('canvas');mn.width=mn.height=256;const mx=mn.getContext('2d'),mr=mx.createRadialGradient(128,128,20,128,128,128);mr.addColorStop(0,'rgba(255,250,225,1)');mr.addColorStop(.3,'rgba(235,240,255,.6)');mr.addColorStop(1,'rgba(150,170,255,0)');mx.fillStyle=mr;mx.fillRect(0,0,256,256);const moon=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(mn),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));moon.scale.set(34,34,1);moon.position.set(-70,62,-30);g.add(moon);
  const sp=(n,sz,col)=>{const p=mkPts(n,sz,col),a=p.geometry.attributes.position.array;for(let i=0;i<n;i++){const u=Math.random()*6.283,v=.08+Math.random()*1.2,r=140;a[i*3]=Math.cos(u)*Math.cos(v)*r;a[i*3+1]=Math.sin(v)*r;a[i*3+2]=Math.sin(u)*Math.cos(v)*r}p.geometry.attributes.position.needsUpdate=true;g.add(p);return p};C.st=sp(700,1.1,0xffffff);C.st2=sp(500,1.5,0xbfd8ff);
  C.ff=mkPts(70,.14,0xd8ff70);g.add(C.ff);C.fp=Array.from({length:70},()=>({a:Math.random()*6.283,r:2+Math.random()*7,y:.3+Math.random()*2.2,sp:.2+Math.random()*.4,ph:Math.random()*6.28}));
  C.ss=[[21.4,[-9,38,52],[6,29,56]],[22.7,[8,41,50],[-6,31,55]],[23.9,[-4,44,48],[9,32,54]]].map(([t0,a,b])=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(12,.25),ADDM(0xffffff,0));m.position.set(a[0],a[1],a[2]);m.lookAt(0,.65,-2.3);m.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0]);g.add(m);return{m,a,b,t0}});
  C.bs=new THREE.Sprite(new THREE.SpriteMaterial({map:flareTex(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));C.bs.position.set(8,40.65,64.7);C.bs.scale.set(1.6,1.6,1);g.add(C.bs);
  C.cI=mk(0x2a2a33,'Isla',{skin:'#dcab8f',hair:5,hc:'#2a1a14',jersey:'#26262e',short:'#1c1c22',shoe:'#ffffff',num:'0'},null);{const sg=new THREE.MeshStandardMaterial({color:0xc8a27c,roughness:.6});[-1,1].forEach(sx=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.05,.42,.07),sg);m.position.set(sx*.21,-.12,.14);C.cI.hairG.add(m)})}C.cC=mk(0x4a7bd0,'Connor',{skin:'#d9a37c',hair:1,hc:'#2a1a10',jersey:'#5b86d8',short:'#27304a',shoe:'#ffffff',num:'0'},null);
  [[C.cI,-.62,-.37,-.45],[C.cC,.62,.45,.37]].forEach(([c,px,oa,ia])=>{c.lab.visible=false;g.add(c.g);c.g.position.set(px,.2,0);c.g.rotation.set(-Math.PI/2,0,0);c.g.visible=true;
    const out=px<0?0:1,inn=px<0?1:0;c.arms[out].sh.rotation.set(2.7,0,oa);c.arms[inn].sh.rotation.set(0,0,ia);c.arms[0].el.rotation.x=c.arms[1].el.rotation.x=0});
  C.lb=[['Isla ♥',-.62,['#ffffff','#ffc2d9'],'#ff5a9a'],['Connor',.62,['#ffffff','#bcd8ff'],'#5a8aff']].map(([n,px,f,gl])=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:txTex(n,512,160,'italic 700 96px Georgia,serif',f,gl),transparent:true,opacity:0,depthWrite:false,fog:false}));s.scale.set(2.6,.82,1);s.position.set(px,1.5,-.6);g.add(s);return s});
  C.dl=[fxLight(2),fxLight(3)];C.dl[0].color.setHex(0x9ab4ff);C.dl[1].color.setHex(0xff8ab0);
  document.body.insertAdjacentHTML('beforeend','<div id="lvw"></div><div id="lvt">I love you so much '+(C.l2?'Connor':'Isla')+'</div>')}
function eyeCanvas(cn){const k=1.5,c=document.createElement('canvas');c.width=2048*k;c.height=1024*k;const g=c.getContext('2d');g.scale(k,k);const W=2048,Hh=1024;
  const cub=(P,t)=>{const a=1-t;return[a*a*a*P[0][0]+3*a*a*t*P[1][0]+3*a*t*t*P[2][0]+t*t*t*P[3][0],a*a*a*P[0][1]+3*a*a*t*P[1][1]+3*a*t*t*P[2][1]+t*t*t*P[3][1]]},UP=[[430,545],[650,250],[1250,200],[1630,495]],LO=[[1630,495],[1350,760],[760,800],[430,545]],bz=t=>cub(UP,t),bl=t=>cub(LO,t);
  let gr=g.createLinearGradient(0,0,0,Hh);if(cn){gr.addColorStop(0,'#b98262');gr.addColorStop(.5,'#c99472');gr.addColorStop(1,'#bb8767')}else{gr.addColorStop(0,'#d19c80');gr.addColorStop(.5,'#e0b296');gr.addColorStop(1,'#d49f84')}g.fillStyle=gr;g.fillRect(0,0,W,Hh);
  for(let i=0;i<9000;i++){g.fillStyle=Math.random()<.5?'rgba(120,60,40,.05)':'rgba(255,230,215,.06)';g.fillRect(Math.random()*W,Math.random()*Hh,1+Math.random()*2,1+Math.random()*2)}
  gr=g.createRadialGradient(1024,520,200,1024,520,900);gr.addColorStop(0,'rgba(150,80,70,0)');gr.addColorStop(1,'rgba(120,60,55,.4)');g.fillStyle=gr;g.fillRect(0,0,W,Hh);
  for(let i=0;i<(cn?1500:1100);i++){const u=Math.random(),px=360+u*1340,py=170-Math.sin(u*Math.PI)*70+u*30+(Math.random()-.5)*50,len=30+Math.random()*30,a=-.35+u*.5+(Math.random()-.5)*.4;g.strokeStyle='rgba('+(50+Math.random()*25|0)+','+(30+Math.random()*15|0)+',20,'+(.35+Math.random()*.4)+')';g.lineWidth=(1.2+Math.random()*1.8)*(cn?1.5:1);g.beginPath();g.moveTo(px,py);g.quadraticCurveTo(px+Math.cos(a)*len*.5,py+Math.sin(a)*len*.5-4,px+Math.cos(a)*len,py+Math.sin(a)*len);g.stroke()}
  try{g.filter='blur(8px)'}catch(e){}g.strokeStyle='rgba(120,65,55,.3)';g.lineWidth=18;g.beginPath();for(let i=0;i<=40;i++){const p=bz(i/40),yy=p[1]-85-Math.sin(i/40*Math.PI)*40;i?g.lineTo(p[0],yy):g.moveTo(p[0],yy)}g.stroke();try{g.filter='none'}catch(e){}
  if(!cn){try{g.filter='blur(34px)'}catch(e){}g.fillStyle='rgba(55,28,24,.38)';g.beginPath();g.ellipse(1030,500,720,270,0,0,6.283);g.fill();try{g.filter='none'}catch(e){}}
  g.save();g.beginPath();for(let i=0;i<=60;i++){const p=bz(i/60);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.bezierCurveTo(1350,760,760,800,430,545);g.closePath();g.clip();
  gr=g.createRadialGradient(1030,520,60,1030,520,700);gr.addColorStop(0,'#fbf7f2');gr.addColorStop(.6,'#ece2da');gr.addColorStop(1,'#b8a49d');g.fillStyle=gr;g.fillRect(300,150,1500,700);
  for(let i=0;i<26;i++){const sd=i%2,x0=sd?1620:440,y0=sd?500:545,dx=(sd?-1:1)*(100+Math.random()*180);g.strokeStyle='rgba(210,80,80,'+(.1+Math.random()*.2)+')';g.lineWidth=1+Math.random()*1.5;g.beginPath();g.moveTo(x0,y0+(Math.random()-.5)*40);g.bezierCurveTo(x0+dx*.4,y0+(Math.random()-.5)*60,x0+dx*.7,y0+(Math.random()-.5)*70,x0+dx,y0+(Math.random()-.5)*80);g.stroke()}
  g.fillStyle='rgba(228,140,140,.85)';g.beginPath();g.ellipse(475,548,42,30,0,0,6.283);g.fill();
  const ix=1040,iy=508,ir=240;gr=g.createRadialGradient(ix,iy,ir*.3,ix,iy,ir);if(cn){gr.addColorStop(0,'#b07a3a');gr.addColorStop(.28,'#7a5226');gr.addColorStop(.55,'#4e2f14');gr.addColorStop(.85,'#2e1a0a');gr.addColorStop(1,'#0d0704')}else{gr.addColorStop(0,'#8a5a30');gr.addColorStop(.28,'#5e3a1c');gr.addColorStop(.55,'#3f2512');gr.addColorStop(.85,'#26150a');gr.addColorStop(1,'#0c0603')}g.fillStyle=gr;g.beginPath();g.arc(ix,iy,ir,0,6.283);g.fill();
  for(let i=0;i<900;i++){const a=Math.random()*6.283,r0=ir*(.32+Math.random()*.1),r1=ir*(.7+Math.random()*.3),a2=a+(Math.random()-.5)*.08;g.strokeStyle=Math.random()<.5?'rgba(205,150,90,'+(.08+Math.random()*.2)+')':'rgba(15,6,2,'+(.14+Math.random()*.25)+')';g.lineWidth=.8+Math.random()*1.8;g.beginPath();g.moveTo(ix+Math.cos(a)*r0,iy+Math.sin(a)*r0);g.lineTo(ix+Math.cos(a2)*r1,iy+Math.sin(a2)*r1);g.stroke()}
  g.strokeStyle='rgba(8,4,2,.85)';g.lineWidth=16;g.beginPath();g.arc(ix,iy,ir-4,0,6.283);g.stroke();g.fillStyle='#030403';g.beginPath();g.arc(ix,iy,84,0,6.283);g.fill();
  for(let i=0;i<70;i++){const a=Math.random()*6.283,r=Math.random()*ir*.92;g.fillStyle='rgba(255,255,255,'+(.25+Math.random()*.6)+')';g.beginPath();g.arc(ix+Math.cos(a)*r,iy+Math.sin(a)*r+30,.8+Math.random()*2.6,0,6.283);g.fill()}
  g.fillStyle='rgba(255,170,200,.85)';g.save();g.translate(1112,566);g.scale(1.1,1.1);g.beginPath();g.moveTo(0,10);g.bezierCurveTo(-18,-4,-16,-20,0,-10);g.bezierCurveTo(16,-20,18,-4,0,10);g.fill();g.restore();
  gr=g.createRadialGradient(972,440,4,972,440,70);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.ellipse(972,440,72,50,-.4,0,6.283);g.fill();g.fillStyle='rgba(255,255,255,.55)';g.beginPath();g.ellipse(1108,578,22,14,-.4,0,6.283);g.fill();
  gr=g.createLinearGradient(0,230,0,470);gr.addColorStop(0,'rgba(30,12,10,.7)');gr.addColorStop(1,'rgba(30,12,10,0)');g.fillStyle=gr;g.fillRect(300,200,1500,300);g.restore();
  g.strokeStyle='rgba(255,225,215,.55)';g.lineWidth=7;g.beginPath();g.moveTo(560,640);g.bezierCurveTo(800,745,1250,730,1500,610);g.stroke();
  g.strokeStyle='rgba(60,25,25,.55)';g.lineWidth=4;g.beginPath();g.moveTo(430,545);g.bezierCurveTo(760,800,1350,760,1630,495);g.stroke();
  g.strokeStyle='rgba(12,6,4,.92)';g.lineWidth=cn?5:11;g.lineCap='round';g.beginPath();for(let i=0;i<=60;i++){const p=bz(i/60);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])}g.stroke();
  g.lineCap='round';for(let i=0;i<(cn?70:130);i++){const u=i/(cn?69:129),p=bz(u),q=bz(Math.min(1,u+.01)),tx=q[0]-p[0],ty=q[1]-p[1],l=Math.hypot(tx,ty)||1,nx=ty/l,ny=-tx/l,len=(45+u*95*(.6+Math.random()*.6))*(cn?.55:1),cv=(u>.5?1:-1)*(8+Math.random()*30);g.strokeStyle='rgba(15,8,6,'+(.7+Math.random()*.3)+')';g.lineWidth=3.2-u*.9+Math.random()*1.5;g.beginPath();g.moveTo(p[0],p[1]);g.quadraticCurveTo(p[0]+nx*len*.6+cv,p[1]+ny*len*.6,p[0]+nx*len+cv*1.8,p[1]+ny*len+10);g.stroke()}
  for(let i=0;i<46;i++){const u=.1+i/46*.8,p=bl(u);g.strokeStyle='rgba(40,22,16,.55)';g.lineWidth=1.8;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0]+(Math.random()-.5)*10,p[1]+16+Math.random()*26);g.stroke()}
  return c}
function eyeBlink(base){const k=1.5,c=document.createElement('canvas');c.width=base.width;c.height=base.height;const g=c.getContext('2d');g.drawImage(base,0,0);g.scale(k,k);const gr=g.createLinearGradient(0,270,0,700);gr.addColorStop(0,'#d9a68b');gr.addColorStop(1,'#e6b89e');g.fillStyle=gr;g.beginPath();g.moveTo(330,270);g.lineTo(1700,270);g.lineTo(1700,495);g.bezierCurveTo(1450,680,650,700,360,545);g.lineTo(330,545);g.closePath();g.fill();
  g.strokeStyle='rgba(60,28,24,.6)';g.lineWidth=5;g.beginPath();g.moveTo(430,545);g.bezierCurveTo(700,690,1400,680,1630,495);g.stroke();g.lineCap='round';for(let i=0;i<110;i++){const u=i/109,x=430+u*1200,y=560+Math.sin(u*Math.PI)*105-u*60,l=45+Math.random()*50;g.strokeStyle='rgba(15,8,6,.9)';g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(u-.5)*40,y+l*.6,x+(u-.5)*70,y+l);g.stroke()}return c}
function eyeInit(C){const lt=cv=>{const t=new THREE.CanvasTexture(cv);t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;return t},base=eyeCanvas(C.l2);C.ecv=base;C.eo=lt(base);C.eMk=lt;const m=new THREE.Mesh(new THREE.PlaneGeometry(16,8),new THREE.MeshBasicMaterial({map:C.eo,fog:false}));m.position.y=-420;C.g.add(m);C.em=m;
  const tc=document.createElement('canvas');tc.width=64;tc.height=512;const tg=tc.getContext('2d'),ga=tg.createLinearGradient(0,0,0,512);ga.addColorStop(0,'rgba(235,245,255,0)');ga.addColorStop(.06,'rgba(235,245,255,.5)');ga.addColorStop(.92,'rgba(235,245,255,.62)');ga.addColorStop(1,'rgba(235,245,255,.2)');tg.fillStyle=ga;tg.fillRect(20,0,24,512);tg.fillStyle='rgba(70,30,25,.3)';tg.fillRect(17,10,4,490);tg.fillStyle='rgba(255,255,255,.9)';tg.fillRect(37,20,4,440);
  const sg=new THREE.PlaneGeometry(.5,4);sg.translate(0,-2,0);C.tr=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(tc),transparent:true,opacity:0,depthWrite:false,fog:false}));C.tr.position.set(1.77,-420-1.58,.02);C.tr.rotation.z=.06;C.tr.scale.y=.001;C.g.add(C.tr);
  const bc=document.createElement('canvas');bc.width=64;bc.height=96;const bg=bc.getContext('2d'),br=bg.createRadialGradient(30,60,2,32,58,30);br.addColorStop(0,'rgba(255,255,255,.95)');br.addColorStop(.5,'rgba(215,235,255,.6)');br.addColorStop(1,'rgba(215,235,255,0)');bg.fillStyle=br;bg.beginPath();bg.moveTo(32,6);bg.bezierCurveTo(60,50,56,88,32,90);bg.bezierCurveTo(8,88,4,50,32,6);bg.fill();bg.fillStyle='rgba(255,255,255,.9)';bg.beginPath();bg.ellipse(24,60,4,10,.3,0,6.283);bg.fill();
  C.tb=new THREE.Mesh(new THREE.PlaneGeometry(.3,.45),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(bc),transparent:true,opacity:0,depthWrite:false,fog:false}));C.tb.position.set(1.77,-421.6,.03);C.g.add(C.tb)}
function loveCam(C,dt){const t=C.t,U2=-200;let px,py,pz,lx,ly,lz,fov=52;
  if(t<19.8){const p=sm(cl((t-14.4)/5.4,0,1));px=lp(1.5,3.4,p);py=U2+lp(7.5,1.35,p);pz=lp(1.2,3.6,p);lx=0;ly=U2+lp(.2,.45,p);lz=-.2}
  else if(t<31){const pt=(lp(14,30,sm(cl((t-24.8)/2.6,0,1))))*Math.PI/180,sw=Math.sin(t*.5)*.25;px=0;py=U2+.65;pz=-2.3;lx=Math.sin(sw*.2+.09*sm(cl((t-24.8)/2.6,0,1)))*10;ly=U2+.65+Math.tan(pt)*10;lz=-2.3+10;fov=64}
  else{const p=sm(cl((t-31)/6.2,0,1)),U3=-420;px=Math.sin(t*.9)*.03;py=U3+lp(0,.15,p)+Math.sin(t*1.3)*.02;pz=lp(2.1,9.2,p);lx=0;ly=U3+lp(0,.1,p);lz=0;fov=40}
  CAM.position.set(px,py,pz);CAM.lookAt(lx,ly,lz);if(CAM.fov!==fov){CAM.fov=fov;CAM.updateProjectionMatrix()}}
function loveDream(C,dt){const t=C.t;
  if(!C.d0){C.d0=1;buildDream(C)}
  if(t>=14&&!C.hid){C.hid=1;[C.hr,C.pe,C.tx,C.fw,C.rkT,C.rk].forEach(o=>o.visible=false);C.bn.forEach(b=>b.m.visible=false);C.rod.forEach(r=>r.visible=false);C.camFn=d2=>loveCam(C,d2)}
  const fd=$('fade');if(fd)fd.style.opacity=((t>13.2&&t<14.4)||t>=37.2)?1:0;
  if(t<14)return;const U2=-200,Is=C.cI,Co=C.cC;
  HEMI.color.setHex(0x5a6aa8);HEMI.intensity=.95;SUN.intensity=.12;S.fog.color.setHex(0x0a1030);
  C.dl[0].position.set(-3,U2+3,-1);C.dl[0].intensity=4;C.dl[1].position.set(0,U2+1.2,1.2);C.dl[1].intensity=1.8;
  [Is,Co].forEach((c,i)=>c.torso.scale.set(1,1,1+.018*Math.sin(t*1.7+i)));Is.torso.rotation.z=.06+Math.sin(t*.8)*.02;Co.torso.rotation.z=-.06+Math.sin(t*.8+1)*.02;
  const pt=sm(cl((t-21.3)/.8,0,1))*(1-sm(cl((t-24.2)/.7,0,1))),ar=Co.arms[1];ar.sh.rotation.x=lp(2.7,-1.55,pt);ar.sh.rotation.z=lp(.37,.12,pt);
  C.st.material.opacity=.55+.4*Math.sin(t*2.7);C.st2.material.opacity=.55+.4*Math.sin(t*2.7+3.1);
  const fp=C.ff.geometry.attributes.position.array;C.fp.forEach((f,i)=>{const a=f.a+t*f.sp;fp[i*3]=Math.cos(a)*f.r;fp[i*3+1]=f.y+Math.sin(t*1.3+f.ph)*.4;fp[i*3+2]=Math.sin(a)*f.r});C.ff.geometry.attributes.position.needsUpdate=true;C.ff.material.opacity=.5+.4*Math.sin(t*3);
  C.ss.forEach(s=>{const u=(t-s.t0)/.9;if(u<0||u>1){s.m.material.opacity=0;return}s.m.position.set(lp(s.a[0],s.b[0],u),lp(s.a[1],s.b[1],u),lp(s.a[2],s.b[2],u));s.m.material.opacity=Math.sin(u*Math.PI)});
  const bu=cl((t-24.8)/2.7,0,1),bsz=1.6*(1+.15*Math.sin(t*5))*Math.pow(130,bu*bu*bu);C.bs.scale.set(bsz,bsz,1);
  C.lb.forEach(l=>l.material.opacity=sm(cl((t-14.8)/.8,0,1))*(1-sm(cl((t-19.2)/.6,0,1))));
  const w=$('lvw'),tx=$('lvt');if(w)w.style.opacity=t<31?sm(cl((t-26.6)/.9,0,1)):1-sm(cl((t-31)/1.4,0,1));if(tx)tx.style.opacity=sm(cl((t-28.4)/1.2,0,1))*(1-sm(cl((t-30.6)/.8,0,1)));
  if(t>=29.5&&!C.ey){C.ey=1;eyeInit(C)}
  if(C.em){const tu=sm(cl((t-33.3)/3.4,0,1)),bu=sm(cl((t-32.6)/.8,0,1)),L=2.3*tu;C.tr.scale.y=Math.max(.001,L/4);C.tr.material.opacity=bu*.85;C.tb.material.opacity=bu;C.tb.scale.setScalar(.5+.5*bu+.06*Math.sin(t*6));C.tb.position.set(1.77+L*.06,-420-1.58-L*.998-.2*bu,.03);
    if(t>=33&&!C.ec)C.ec=C.eMk(eyeBlink(C.ecv));C.em.material.map=(C.ec&&t>34.3&&t<34.5)?C.ec:C.eo}}
function loveDreamEnd(C){['lvw','lvt'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});if(!C.d0)return;[C.cI,C.cC].forEach(c=>{if(c&&c.g.parent)c.g.parent.remove(c.g)});P.forEach(q=>q.g.visible=true);SKY.visible=true;document.body.classList.remove('cine');const f=document.getElementById('fade');if(f)f.style.opacity=0;C.camFn=null;if(C.fog0){S.fog.color.setHex(C.fog0[0]);S.fog.near=C.fog0[1];S.fog.far=C.fog0[2]}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`#lvw{position:fixed;inset:0;background:#fff;z-index:9;opacity:0;pointer-events:none}#lvt{position:fixed;left:0;right:0;top:40%;z-index:10;text-align:center;font:italic 700 clamp(30px,7vw,80px) Georgia,serif;color:#c2185b;opacity:0;pointer-events:none;text-shadow:0 0 24px #ffb3cf;padding:0 16px}`}));

const ST2K=['wins','losses','pts','t3m','t3a','fgm','att','layups','dunks','steals'],STPK=['made','perfects','blocks','ankles'];

document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#conb.own{background:linear-gradient(135deg,#ffd23a,#ff9a2a)!important;color:#1b1200!important;box-shadow:0 0 18px #ffb30088;font-weight:700}
#con.own #conh{background:linear-gradient(90deg,#3a2a05,#1a1205);border-bottom:1px solid #ffd23a}#con.own #conh b{color:#ffd23a;text-shadow:0 0 12px #ffb300;letter-spacing:3px}
#whl .card,#qst .card{background:linear-gradient(160deg,#1b1238,#0c0a1c)!important;border:1px solid #7a2bff55;box-shadow:0 0 60px #7a2bff33,0 30px 80px #000a}
#whl h1,#qst h1{background:linear-gradient(90deg,#fff,#ffd23a,#ff7a2a);-webkit-background-clip:text;background-clip:text;color:transparent;letter-spacing:4px}
#wc{filter:drop-shadow(0 0 26px #ffb30055) drop-shadow(0 10px 30px #000a)!important}
#wt{display:inline-block;padding:6px 16px;border-radius:999px;background:#ffffff12;border:1px solid #ffffff22;margin:8px 0}
#wspin:not(:disabled){background:linear-gradient(90deg,#ff7a2a,#ffd23a)!important;color:#1b1200!important;font-weight:800;animation:wpulse 1.4s ease-in-out infinite;box-shadow:0 0 26px #ffb30088}
@keyframes wpulse{50%{transform:scale(1.04)}}
#wres{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;background:#000a;backdrop-filter:blur(4px)}
#wres div{text-align:center;padding:28px 34px;border-radius:20px;background:linear-gradient(160deg,#2a1c52,#120d24);border:2px solid #ffd23a;box-shadow:0 0 60px #ffb30066;animation:wpop .5s cubic-bezier(.2,1.6,.4,1);max-width:90vw}
#wres span{display:block;font-size:64px;animation:tbob 1.2s ease-in-out infinite}#wres b{display:block;font:900 38px Oswald,system-ui,sans-serif;letter-spacing:3px;color:#ffd23a;text-shadow:0 0 20px #ffb300}#wres small{display:block;margin:8px 0 14px;color:#cdbfee}
@keyframes wpop{from{transform:scale(.3);opacity:0}}
#qsum{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:4px 0 8px}#qsum span{background:#ffffff10;padding:4px 14px;border-radius:999px;border:1px solid #ffffff1c;font-size:13px;color:#d6c8f5}
.qall{width:100%;margin-bottom:6px;background:linear-gradient(90deg,#ff7a2a,#ffd23a)!important;color:#1b1200!important;font-weight:800;letter-spacing:2px;animation:wpulse 1.4s ease-in-out infinite}
.qh{display:flex!important;justify-content:space-between;align-items:baseline;margin:14px 0 6px!important}.qh em{font:400 12px system-ui;color:#9a8cc0;letter-spacing:1px;font-style:normal}
.qcard{display:grid;grid-template-columns:52px 1fr auto;gap:12px;align-items:center;padding:12px 14px;margin-bottom:8px;border-radius:14px;background:linear-gradient(135deg,#ffffff10,#ffffff05);border:1px solid #ffffff18;position:relative;overflow:hidden;text-align:left}
.qcard::before{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--ac,#7a2bff);box-shadow:0 0 12px var(--ac,#7a2bff)}
.qcard.done{border-color:#ffd23a;box-shadow:0 0 24px #ffd23a33;animation:qglow 1.8s ease-in-out infinite}.qcard.cl{opacity:.5}
@keyframes qglow{50%{box-shadow:0 0 36px #ffd23a66}}
.qic{width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;font-size:28px;background:radial-gradient(circle at 30% 30%,#ffffff30,#ffffff08);border:1px solid #ffffff22}
.qt2{font-weight:600;font-size:16px;margin-bottom:6px}.qmain small{color:#a99ccd;font-size:12px;display:block;margin-top:4px}
.qtrk{height:10px;border-radius:8px;background:#0b0916;overflow:hidden;position:relative}
.qtrk i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,var(--ac,#ff7a2a),#ffd23a);box-shadow:0 0 12px var(--ac,#ffb300);transition:width .5s}
.qtrk::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,#ffffff55,transparent);transform:translateX(-100%);animation:qsh 2.4s infinite}
@keyframes qsh{to{transform:translateX(100%)}}
.qrw{min-width:96px;font-weight:700}.qcard.done .qrw{background:linear-gradient(90deg,#ff7a2a,#ffd23a)!important;color:#1b1200!important}
`}));

// ===== DARK KNIGHT (cinematic rewrite) =====
function gothAud(){const A=mkAud();if(!A)return null;aPad(A,[mid(33),mid(40)],0,10.5,.09,'sawtooth',220);aPad(A,[mid(45),mid(48)],.5,5,.05,'sawtooth',420);
  for(let i=0;i<30;i++)aNoise(A,.5+Math.random()*4,.16,.1,1600+Math.random()*1200,500,'bandpass');
  aNoise(A,1.2,1.6,.25,700,60);aNoise(A,2.3,2.2,.6,900,50);aTone(A,52,2.3,1.5,'sine',.7,28);aNoise(A,2.3,.12,.6,8000,2000,'highpass');
  [0,.5,1,1.5].forEach((t,i)=>aTone(A,mid(40+(i%2)),2.5+t,.5,'sawtooth',.05));
  aTone(A,200,4.9,1,'sawtooth',.05,1800);aNoise(A,4.9,1,.12,500,6000,'bandpass');
  aTone(A,80,5.4,.7,'sawtooth',.06,500);aNoise(A,5.4,.7,.2,400,3000,'bandpass');aTone(A,400,5.7,.4,'sawtooth',.05,900);
  aNoise(A,6.1,2.4,.9,1400,40);aTone(A,40,6.1,2.6,'sine',.9,25);aTone(A,mid(28),6.1,3,'sawtooth',.1);aNoise(A,6.1,.2,.7,9000,1000,'highpass');
  aTone(A,500,8.6,.9,'sine',.12,30);aNoise(A,9.4,1.2,.7,1000,40);aTone(A,60,9.4,1.2,'sine',.8,30);return A}
function buildBatman(){const M={suit:new THREE.MeshStandardMaterial({color:0x14171d,roughness:.5,metalness:.4}),arm:new THREE.MeshStandardMaterial({color:0x262c36,roughness:.35,metalness:.6}),cape:new THREE.MeshStandardMaterial({color:0x08090c,roughness:.85,metalness:.1,side:2}),gold:new THREE.MeshStandardMaterial({color:0x9a7a30,roughness:.3,metalness:.9}),skin:new THREE.MeshStandardMaterial({color:0xb48a72,roughness:.7})};
  const F=new THREE.Group(),B=new THREE.Group();F.add(B);
  const cyl=(a,b,h,m,sg)=>new THREE.Mesh(new THREE.CylinderGeometry(a,b,h,sg||16),m),sph=(r,m,x,y,z)=>{const q=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),m);q.scale.set(x||1,y||1,z||1);return q},add=(o,x,y,z,rx,ry,rz)=>{o.position.set(x,y,z);if(rx||ry||rz)o.rotation.set(rx||0,ry||0,rz||0);B.add(o);return o};
  add(sph(.36,M.suit,1.28,1,.72),0,.5,0);add(cyl(.27,.22,.5,M.suit,20),0,.08,0);
  for(let r=0;r<3;r++)[-1,1].forEach(sx=>add(new THREE.Mesh(new THREE.BoxGeometry(.17,.1,.06),M.arm),sx*.1,.2-r*.13,.2));
  [-1,1].forEach(sx=>add(sph(.2,M.arm,1.1,.9,.5),sx*.2,.56,.2));
  const ec=document.createElement('canvas');ec.width=128;ec.height=64;const ex=ec.getContext('2d');ex.fillStyle='#e8c21a';ex.beginPath();ex.ellipse(64,32,60,28,0,0,6.283);ex.fill();ex.fillStyle='#08080a';ex.beginPath();batPoly().forEach((p,i)=>{const px=64+p[0]*48,py=34+p[1]*44;i?ex.lineTo(px,py):ex.moveTo(px,py)});ex.closePath();ex.fill();
  add(new THREE.Mesh(new THREE.PlaneGeometry(.3,.15),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(ec),transparent:true})),0,.55,.27);
  add(cyl(.3,.3,.1,M.gold,24),0,-.2,0);[-.2,0,.2].forEach(x=>add(new THREE.Mesh(new THREE.BoxGeometry(.1,.12,.08),M.gold),x,-.2,.28));
  [-1,1].forEach(sx=>{add(cyl(.17,.13,.55,M.suit),sx*.17,-.45,.12,-.9);add(sph(.14,M.arm),sx*.17,-.62,.38);add(cyl(.13,.1,.55,M.suit),sx*.17,-.88,.25,.7);add(new THREE.Mesh(new THREE.BoxGeometry(.2,.14,.4),M.arm),sx*.17,-1.12,.42)});
  [-1,1].forEach(sx=>{add(sph(.17,M.suit),sx*.5,.64,0);add(cyl(.12,.1,.45,M.suit),sx*.55,.4,.1,-.5,0,sx*.15);add(sph(.1,M.arm),sx*.58,.2,.22);add(cyl(.1,.085,.42,M.arm),sx*.55,.05,.42,-1.2);for(let k=0;k<3;k++)add(new THREE.Mesh(new THREE.ConeGeometry(.04,.24,3),M.arm),sx*.66,.08+k*.05,.34+k*.04,1.2,0,sx*(-1.2-k*.1));add(sph(.09,M.suit),sx*.55,-.12,.62)});
  const HD=new THREE.Group();HD.position.set(0,.98,.15);B.add(HD);const hp=(o,x,y,z,rx,ry,rz)=>{o.position.set(x,y,z);if(rx||ry||rz)o.rotation.set(rx||0,ry||0,rz||0);HD.add(o);return o};
  hp(cyl(.1,.12,.16,M.suit),0,-.1,0);hp(sph(.2,M.suit,.95,1.12,1),0,.12,0);hp(sph(.15,M.skin,.9,.7,.85),0,-.02,.07);hp(new THREE.Mesh(new THREE.BoxGeometry(.38,.13,.05),M.suit),0,.14,.17);
  [-1,1].forEach(sx=>{hp(new THREE.Mesh(new THREE.PlaneGeometry(.11,.04),new THREE.MeshBasicMaterial({color:0xffffff,fog:false})),sx*.075,.15,.205,0,0,-sx*.35);hp(new THREE.Mesh(new THREE.BoxGeometry(.15,.035,.05),M.suit),sx*.08,.2,.19,0,0,sx*.4);hp(new THREE.Mesh(new THREE.ConeGeometry(.05,.34,4),M.suit),sx*.115,.42,-.02,-.15,0,-sx*.12)});
  const cg=new THREE.PlaneGeometry(1.7,2.6,14,20);cg.translate(0,-1.3,0);const cp=cg.attributes.position,cb=Float32Array.from(cp.array);for(let i=0;i<cp.count;i++){const v=-cp.getY(i)/2.6;cp.setX(i,cp.getX(i)*(.45+.65*v));if(v>.99&&(i%2))cp.setY(i,cp.getY(i)+.22)}cg.computeVertexNormals();
  const cape=new THREE.Mesh(cg,M.cape);cape.position.set(0,.82,-.22);B.add(cape);return{F,B,HD,cg,cb:Float32Array.from(cg.attributes.position.array)}}
function buildBatmobile(){const G=new THREE.Group(),bm=new THREE.MeshStandardMaterial({color:0x0e1014,roughness:.3,metalness:.85}),pl=new THREE.MeshStandardMaterial({color:0x1a1d24,roughness:.35,metalness:.8});
  const sh=new THREE.Shape();sh.moveTo(-2.4,.25);sh.lineTo(-2.5,.75);sh.lineTo(-1.6,1.15);sh.lineTo(-.6,1.18);sh.lineTo(.2,1);sh.lineTo(1.2,.62);sh.lineTo(2.6,.4);sh.lineTo(2.7,.22);sh.lineTo(2.2,.18);sh.lineTo(-2,.18);sh.closePath();
  const body=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:1.5,bevelEnabled:true,bevelThickness:.1,bevelSize:.1,bevelSegments:3}),bm);body.position.z=-.75;G.add(body);
  const cp=new THREE.Mesh(new THREE.BoxGeometry(1.1,.3,.8),new THREE.MeshStandardMaterial({color:0x0a1220,roughness:.1,metalness:.9,emissive:0x0a1a30}));cp.position.set(.1,1.12,0);cp.rotation.z=-.3;G.add(cp);
  const wheel=(r,w)=>{const w0=new THREE.Group(),t=new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,24),new THREE.MeshStandardMaterial({color:0x060606,roughness:.9}));t.rotation.x=Math.PI/2;w0.add(t);const rm=new THREE.Mesh(new THREE.CylinderGeometry(r*.6,r*.6,w+.02,16),pl);rm.rotation.x=Math.PI/2;w0.add(rm);for(let k=0;k<5;k++){const sp=new THREE.Mesh(new THREE.BoxGeometry(r*1.1,.06,w+.04),bm);sp.rotation.z=k/5*Math.PI;w0.add(sp)}return w0};
  G.wh=[];[[-1.6,.62,.95,.62,.5],[-1.6,.62,-.95,.62,.5],[1.7,.42,.88,.42,.36],[1.7,.42,-.88,.42,.36]].forEach(([x,y,z,r,w])=>{const wl=wheel(r,w);wl.position.set(x,y,z);G.add(wl);G.wh.push(wl)});
  const nz=new THREE.Mesh(new THREE.CylinderGeometry(.35,.5,.6,16,1,true),pl);nz.rotation.z=Math.PI/2;nz.position.set(-2.7,.6,0);G.add(nz);
  [-1,1].forEach(sx=>{const fn=new THREE.Mesh(new THREE.BoxGeometry(1.2,.04,.6),pl);fn.position.set(-1.8,1.1,sx*.8);fn.rotation.set(sx*.5,0,.2);G.add(fn)});
  const gt=gradTex([[0,'rgba(255,255,255,1)'],[.3,'rgba(255,240,200,.5)'],[1,'rgba(255,200,100,0)']]);G.glow=gt;
  [-1,1].forEach(sx=>{const hl=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));hl.scale.set(1.3,1.3,1);hl.position.set(2.65,.36,sx*.5);G.add(hl)});
  G.fl=[0,1].map(i=>{const f=new THREE.Sprite(new THREE.SpriteMaterial({map:gt,color:i?0x6aa8ff:0xff8a2a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));f.position.set(-3.1,.6,0);G.add(f);return f});return G}
function gothSetup(C){const g=C.g;C.dur=11;C.aud=gothAud();C.fog0=[S.fog.color.getHex(),S.fog.near,S.fog.far];C.bvis=ball.visible;C.sk=0;C.cv=[0,0,0];
  C.onEnd=()=>{audEnd(C.aud);S.fog.color.setHex(C.fog0[0]);S.fog.near=C.fog0[1];S.fog.far=C.fog0[2];ball.visible=C.bvis};C.camFn=d=>gothCam(C,d);
  const bp=batPoly(),sg=document.createElement('canvas');sg.width=sg.height=512;const x=sg.getContext('2d'),gr=x.createRadialGradient(256,256,20,256,256,250);gr.addColorStop(0,'rgba(255,240,130,1)');gr.addColorStop(.7,'rgba(255,225,90,.9)');gr.addColorStop(1,'rgba(255,220,80,0)');x.fillStyle=gr;x.beginPath();x.ellipse(256,256,250,200,0,0,6.283);x.fill();x.fillStyle='#050508';x.beginPath();bp.forEach((p,i)=>{const px=256+p[0]*150,py=262+p[1]*150;i?x.lineTo(px,py):x.moveTo(px,py)});x.closePath();x.fill();
  C.sig=new THREE.Mesh(new THREE.PlaneGeometry(20,20),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sg),transparent:true,opacity:0,depthWrite:false,fog:false,side:2}));C.sig.position.set(H.x,26,H.z-22);g.add(C.sig);
  C.beam=new THREE.Mesh(new THREE.ConeGeometry(5.2,46,32,1,true),ADDM(0xfff0a0,.18));C.beam.rotation.x=Math.PI;C.beam.position.set(H.x,22,H.z-21);g.add(C.beam);
  const wc=document.createElement('canvas');wc.width=64;wc.height=128;const wx=wc.getContext('2d');wx.fillStyle='#07080c';wx.fillRect(0,0,64,128);for(let i=0;i<64;i++){wx.fillStyle=Math.random()<.35?'rgba(255,215,120,'+(.4+Math.random()*.5)+')':'rgba(40,50,70,.6)';wx.fillRect((i%8)*8+1,((i/8)|0)*16+3,5,8)}
  const wt=new THREE.CanvasTexture(wc);wt.wrapS=wt.wrapT=THREE.RepeatWrapping;for(let i=0;i<34;i++){const a=i/34*6.283+Math.random()*.1,r=42+Math.random()*30,w=4+Math.random()*7,h=18+Math.random()*48,t2=wt.clone();t2.needsUpdate=true;t2.repeat.set(Math.ceil(w/4),Math.ceil(h/8));const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,w),new THREE.MeshBasicMaterial({map:t2}));m.position.set(H.x+Math.cos(a)*r,h/2-1,H.z+Math.sin(a)*r);g.add(m);if(i%4===0){const sp=new THREE.Mesh(new THREE.ConeGeometry(w*.25,h*.3,4),new THREE.MeshBasicMaterial({color:0x06070a}));sp.position.set(m.position.x,h+h*.13,m.position.z);g.add(sp)}}
  const bs=new THREE.Shape();bp.forEach((p,i)=>i?bs.lineTo(p[0],p[1]):bs.moveTo(p[0],p[1]));C.bats=new THREE.InstancedMesh(new THREE.ShapeGeometry(bs),new THREE.MeshBasicMaterial({color:0x030305,side:2,fog:false}),90);C.bd=[];for(let i=0;i<90;i++){const th=Math.random()*6.283,ph=.15+Math.random()*1.1,sp=5+Math.random()*7;C.bd.push({t0:i<45?2.3:4.6,v:[Math.cos(th)*Math.cos(ph)*sp,Math.sin(ph)*sp*.8+1,Math.sin(th)*Math.cos(ph)*sp*.6+3],s:.45+Math.random()*.35,ph:Math.random()*6.28})}C.bats.frustumCulled=false;g.add(C.bats);C.dm=new THREE.Object3D();C.dm.rotation.order='YXZ';
  const mkRain=(n,len,op,sp,spread)=>{const geo=new THREE.BufferGeometry(),arr=new Float32Array(n*6);for(let i=0;i<n;i++){const x0=H.x+(Math.random()-.5)*spread,y0=Math.random()*20,z0=H.z+(Math.random()-.5)*spread+4;arr.set([x0,y0,z0,x0-.1*len,y0-len,z0],i*6)}geo.setAttribute('position',new THREE.BufferAttribute(arr,3));const l=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0x9ab0d0,transparent:true,opacity:0,fog:false}));l.frustumCulled=false;l.userData={n,len,op,sp,arr};g.add(l);return l};C.rain=[mkRain(260,1.6,.5,30,18),mkRain(380,.8,.25,20,50)];
  const sm2=gradTex([[0,'rgba(60,66,90,.6)'],[1,'rgba(60,66,90,0)']]);C.sm=[];for(let i=0;i<24;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:sm2,transparent:true,opacity:0,depthWrite:false,fog:false}));s.scale.set(9,3.2,1);g.add(s);C.sm.push({s,a:i/24*6.283,r:3+(i%6)*2.4,y:.6+(i%3)*.9,sp:.08+(i%3)*.04})}
  C.bm=buildBatman();C.bm.F.scale.setScalar(1.15);C.bm.F.position.set(H.x,RIM+.9+1.12*1.15,H.z-.55);C.bm.F.visible=false;g.add(C.bm.F);
  C.car=buildBatmobile();C.car.visible=false;g.add(C.car);C.carH=[];C.ct=mkPts(200,.3,0xff9a3a);g.add(C.ct);
  const bl=new THREE.Mesh(new THREE.SphereGeometry(.3,24,16),new THREE.MeshStandardMaterial({color:0xe0742a,roughness:.7}));[0,1,2].forEach(i=>{const r=new THREE.Mesh(new THREE.TorusGeometry(.301,.012,6,28),new THREE.MeshBasicMaterial({color:0x111111}));r.rotation.set(i===0?0:Math.PI/2,i===2?Math.PI/2:0,0);bl.add(r)});bl.visible=false;g.add(bl);C.bl=bl;C.btr=mkPts(120,.22,0xffb060);g.add(C.btr);C.bh=[];
  C.ex=new THREE.Group();C.ex.visible=false;g.add(C.ex);C.exc=new THREE.Mesh(new THREE.SphereGeometry(1,40,28),new THREE.MeshBasicMaterial({color:0x000000,fog:false}));C.ex.add(C.exc);C.exs=new THREE.Mesh(new THREE.SphereGeometry(1.04,32,20),new THREE.MeshBasicMaterial({color:0x4a1a8a,transparent:true,opacity:.45,blending:THREE.AdditiveBlending,side:THREE.BackSide,depthWrite:false,fog:false}));C.ex.add(C.exs);
  C.exr=[0,1,2].map(i=>{const m=new THREE.Mesh(new THREE.RingGeometry(.95,1,64),ADDM(i?0xc08aff:0xffffff,.8));m.rotation.set(i*1.1,i*.7,0);C.ex.add(m);return m});
  const dk=gradTex([[0,'rgba(8,6,14,.9)'],[1,'rgba(8,6,14,0)']]);C.exm=[];for(let i=0;i<30;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dk,transparent:true,opacity:0,depthWrite:false,fog:false}));s.scale.set(5,5,1);C.ex.add(s);C.exm.push({s,a:Math.random()*6.283,b:Math.acos(2*Math.random()-1),sp:.4+Math.random()*.5})}
  C.exp=mkPts(300,.3,0xb98aff);g.add(C.exp);C.epv=new Float32Array(900);C.ag=new THREE.Group();g.add(C.ag);
  C.L1=fxLight(0);C.L1.color.setHex(0xcfe0ff);C.L2=fxLight(1);C.L2.color.setHex(0xffe85a);C.L3=fxLight(2);C.L3.color.setHex(0xb070ff)}
function gothCam(C,dt){const t=C.t,bx=H.x,bz=H.z,sh=C.sk>0?(Math.random()-.5)*C.sk*.12:0;C.sk=Math.max(0,C.sk-dt*2.5);let px,py,pz,lx,ly,lz,fov=54;
  if(t<2.3){const p=t/2.3;px=bx+lp(9,7,p);py=lp(3.2,3.6,p);pz=bz+lp(13,11,p);lx=bx;ly=RIM+lp(2.5,1.8,p);lz=bz-1}
  else if(t<4.9){const p=(t-2.3)/2.6;px=bx+lp(5.5,3.5,p);py=lp(3.6,3,p);pz=bz+lp(8.5,6,p);lx=bx;ly=RIM+1.6;lz=bz-.5;fov=lp(54,46,p)}
  else if(t<6.4){const p=cl((t-4.9)/1.5,0,1),by=C.cv[1]||RIM+2;px=bx+lp(4,6,p);py=lp(3,4,p);pz=bz+lp(7,12,p);lx=bx;ly=lp(RIM+2,by,sm(p));lz=bz-1;fov=lp(48,58,p)}
  else{const p=sm(cl((t-6.4)/3,0,1));px=bx+lp(9,14,p);py=lp(6,9,p);pz=bz+lp(18,26,p);lx=bx;ly=lp(13,16,p);lz=bz-1.5;fov=62}
  CAM.position.set(px+sh,py+sh,pz);CAM.lookAt(lx,ly,lz);if(CAM.fov!==fov){CAM.fov=fov;CAM.updateProjectionMatrix()}}
function gothTick(C,dt){const t=C.t,k=sm(cl(t/.6,0,1)),calm=1-sm(cl((t-9.6)/1.2,0,1)),v=k*calm,bx=H.x,bz=H.z,P0=[bx,17,bz-1.5];
  const flash=(ts,i)=>{if(t>=ts&&!C['f'+i]){C['f'+i]=1;flashScreen('th');C.sk=Math.max(C.sk,i===1?1.2:.5)}};flash(1.2,0);flash(2.3,1);flash(6.1,2);
  const bk=1-.9*v*(t>=6.1&&t<9.3?.5:1);SKY.material.color.setRGB(1-.92*v,1-.92*v,1-.86*v);S.fog.color.setRGB(.02,.03,.05);S.fog.near=18;S.fog.far=110;HEMI.color.setHex(0x6a7aa0);HEMI.intensity=.2+.8*(1-v);SUN.intensity=.1+1.4*(1-v);FLOORM.material.color.setRGB(1-.6*v,1-.6*v,1-.5*v);
  C.sig.material.opacity=sm(cl((t-.5)/.8,0,1))*calm*(.9+.1*Math.sin(t*20));C.beam.material.opacity=.18*sm(cl((t-.4)/.7,0,1))*calm;
  C.rain.forEach(l=>{const u=l.userData,a=u.arr;l.material.opacity=u.op*v;for(let i=0;i<u.n;i++){a[i*6+1]-=u.sp*dt;a[i*6+4]-=u.sp*dt;if(a[i*6+1]<0){a[i*6+1]=20;a[i*6+4]=20-u.len}}l.geometry.attributes.position.needsUpdate=true});
  C.sm.forEach(c=>{c.a+=c.sp*dt;c.s.position.set(bx+Math.cos(c.a)*c.r,c.y,bz+Math.sin(c.a)*c.r-1);c.s.material.opacity=.5*v});
  // Batman: appears INSTANTLY with the lightning
  const bm=C.bm,here=t>=2.3&&t<4.75;bm.F.visible=here;
  if(here){const u=t-2.3,br=Math.sin(t*2)*.01;bm.B.position.y=br;bm.B.rotation.x=.12+Math.sin(t*1.3)*.01;bm.HD.rotation.y=Math.sin(u*.9)*.18;bm.HD.rotation.x=.1;
    const cp=bm.cg.attributes.position.array;for(let i=0;i<cp.length;i+=3){const vv=-bm.cb[i+1]/2.6,x0=bm.cb[i];cp[i+2]=Math.sin(x0*1.6+t*3.4+vv*4)*.22*vv+vv*.7+Math.sin(t*1.7)*.08*vv;cp[i+1]=bm.cb[i+1]+Math.sin(x0*1.2+t*2.5)*.05*vv}bm.cg.attributes.position.needsUpdate=true;bm.cg.computeVertexNormals();
    if(t>4.4){const w=(t-4.4)/.35;bm.F.position.set(bx,RIM+.9+1.12*1.15+w*1.2,bz-.55+w*1.5);bm.F.scale.setScalar(1.15*(1-sm(cl(w,0,1))*.9))}}
  const dm=C.dm;C.bd.forEach((b,i)=>{const u=t-b.t0;if(u<0||u>4){dm.scale.setScalar(.0001);dm.position.set(0,-9,0)}else{const fl=.45+.55*Math.abs(Math.sin(t*14+b.ph));dm.position.set(bx+b.v[0]*u*.5,RIM+1.6+b.v[1]*u,bz-.5+b.v[2]*u*.9);dm.rotation.set(-1.15,Math.atan2(b.v[0],b.v[2]),0);const sc=b.s*(u<.15?u/.15:1)*(1-sm(cl((u-3)/1,0,1)));dm.scale.set(sc*fl,sc,1)}dm.updateMatrix();C.bats.setMatrixAt(i,dm.matrix)});C.bats.instanceMatrix.needsUpdate=true;
  // ball shoots up, Batmobile drops in
  ball.visible=t<2.3?C.bvis:false;const bu=cl((t-4.9)/1.2,0,1);C.bl.visible=t>=4.9&&t<6.1;if(C.bl.visible){const y=RIM+bu*bu*(P0[1]-RIM);C.bl.position.set(bx,y,bz-bu*1.5);C.bl.rotation.x=t*9;C.cv=[bx,y,bz]}else if(t>=6.1)C.cv=[P0[0],P0[1],P0[2]];
  const bt=C.btr.geometry.attributes.position.array;if(C.bl.visible){C.bh.unshift([C.bl.position.x,C.bl.position.y,C.bl.position.z]);if(C.bh.length>30)C.bh.pop()}for(let j=0;j<120;j++){const h=C.bh[(j/4)|0];if(h&&t<6.4){bt[j*3]=h[0]+(Math.random()-.5)*.15;bt[j*3+1]=h[1]-.2+(Math.random()-.5)*.15;bt[j*3+2]=h[2]+(Math.random()-.5)*.15}else bt[j*3+1]=-999}C.btr.geometry.attributes.position.needsUpdate=true;
  const cu=cl((t-5.3)/.8,0,1),car=C.car;car.visible=t>=5.3&&t<6.1;if(car.visible){const e=cu*cu,sx=bx+16,sy=48,sz=bz-12;car.position.set(lp(sx,P0[0],e),lp(sy,P0[1],e),lp(sz,P0[2],e));const vx=P0[0]-sx,vy=P0[1]-sy,vz=P0[2]-sz;car.rotation.order='YZX';car.rotation.set(0,-Math.atan2(vz,vx),Math.atan2(vy,Math.hypot(vx,vz)));car.scale.setScalar(1.6);car.wh.forEach(w=>w.rotation.z+=dt*30);car.fl.forEach((f,i)=>{const s=(2.2+Math.random()*.8)*(i?.7:1);f.scale.set(s,s*.6,1)});C.carH.unshift([car.position.x,car.position.y,car.position.z]);if(C.carH.length>50)C.carH.pop()}
  const ct=C.ct.geometry.attributes.position.array;for(let j=0;j<200;j++){const h=C.carH[(j/4)|0];if(h&&t<6.5){ct[j*3]=h[0]+(Math.random()-.5)*.4;ct[j*3+1]=h[1]+(Math.random()-.5)*.4;ct[j*3+2]=h[2]+(Math.random()-.5)*.4}else ct[j*3+1]=-999}C.ct.geometry.attributes.position.needsUpdate=true;
  // impact: one big black sphere filled with black
  const ex=C.ex;ex.visible=t>=6.1&&t<10.2;if(ex.visible){const u=t-6.1;let R=u<.5?11*(1-Math.pow(1-u/.5,3)):(t<8.8?11*(1+Math.sin(t*9)*.03):11*(1-sm(cl((t-8.8)/.9,0,1))));ex.position.set(P0[0],P0[1],P0[2]);ex.scale.setScalar(Math.max(.01,R));C.exr.forEach((r,i)=>{const q=cl(u/(1.2+i*.3),0,1);r.scale.setScalar(Math.max(.01,1+q*1.6));r.material.opacity=.8*(1-q)});
    C.exm.forEach(m=>{m.a+=m.sp*dt;const rr=1.02+.12*Math.sin(t*3+m.b);m.s.position.set(Math.cos(m.a)*Math.sin(m.b)*rr,Math.cos(m.b)*rr,Math.sin(m.a)*Math.sin(m.b)*rr);m.s.scale.set(.5,.5,1);m.s.material.opacity=.6*sm(cl(u/.5,0,1))});
    if(((t*8)|0)!==C.ac){C.ac=(t*8)|0;clearTubes(C.ag);for(let q=0;q<3;q++){const a=Math.random()*6.283,b=Math.acos(2*Math.random()-1),r=R,p1=V3(P0[0]+Math.cos(a)*Math.sin(b)*r,P0[1]+Math.cos(b)*r,P0[2]+Math.sin(a)*Math.sin(b)*r),p2=V3(p1.x+(Math.random()-.5)*8,p1.y+(Math.random()-.5)*8,p1.z+(Math.random()-.5)*8);tube(C.ag,jag(p1,p2,8,1.2),.05,0xc08aff,.9,true,3)}}}
  if(t>=6.1&&!C.xp){C.xp=1;const p=C.exp.geometry.attributes.position.array;for(let i=0;i<300;i++){p[i*3]=P0[0];p[i*3+1]=P0[1];p[i*3+2]=P0[2];const a=Math.random()*6.283,b=Math.acos(2*Math.random()-1),sp=8+Math.random()*14;C.epv[i*3]=Math.sin(b)*Math.cos(a)*sp;C.epv[i*3+1]=Math.cos(b)*sp;C.epv[i*3+2]=Math.sin(b)*Math.sin(a)*sp}}
  if(C.xp){const p=C.exp.geometry.attributes.position.array;for(let i=0;i<300;i++){C.epv[i*3+1]-=6*dt;p[i*3]+=C.epv[i*3]*dt;p[i*3+1]+=C.epv[i*3+1]*dt;p[i*3+2]+=C.epv[i*3+2]*dt}C.exp.geometry.attributes.position.needsUpdate=true;C.exp.material.opacity=Math.max(0,1-(t-6.1)/2.5)}
  C.L1.position.set(bx-3,RIM+4,bz-6);C.L1.intensity=(t>=2.3&&t<2.6?30:t>=1.2&&t<1.4?12:2.5)*v*(t<6.1?1:.3);C.L2.position.set(bx,10,bz-12);C.L2.intensity=6*v*sm(cl((t-.4)/.8,0,1))*(t<6.1?1:0);C.L3.position.set(P0[0],P0[1],P0[2]);C.L3.intensity=(t>=6.1&&t<9?16:0)}

// ===== STARFALL (everyone) =====
function starAud(){const A=mkAud();if(!A)return null;
  [0,.55,1.05].forEach((t,i)=>{aNoise(A,t,.5,.3,4000,300,'bandpass');aTone(A,900-i*120,t,.45,'sawtooth',.05,80)});
  [.7,1.3,1.9].forEach(t=>{aNoise(A,t,.3,.55,2000,60);aTone(A,80,t,.4,'sine',.5,30)});
  aPad(A,[mid(50),mid(57),mid(62)],0,3.6,.05,'triangle',1200);return A}
function starSetup(C){const g=C.g;C.dur=3.6;C.aud=starAud();C.onEnd=()=>audEnd(C.aud);
  C.mt=[[-5,2.2,-3],[4,1.5,-5.5],[0,1.9,2],[-3,1.3,5],[6,1.7,-1]].map(([ox,sc,oz],i)=>{
    const p1=V3(H.x+ox+(Math.random()-.5)*2,22,H.z+oz-6),p2=V3(H.x+ox*.3,0,H.z+oz*.3);
    return{p1,p2,t0:i*.32,dur:.55,sc,hit:false,trail:mkPts(40,.16,i%2?0xffd23a:0xff8a3a),g}});
  C.mt.forEach(m=>g.add(m.trail));
  C.rings=C.mt.map(()=>{const r=new THREE.Mesh(new THREE.RingGeometry(.3,.5,40),ADDM(0xffb347,.9));r.rotation.x=-Math.PI/2;g.add(r);return r});
  C.ember=mkPts(220,.15,0xffb347);g.add(C.ember);C.ev=Array.from({length:220},()=>({x:(Math.random()-.5)*16,z:(Math.random()-.5)*16,y0:-1,sp:1+Math.random()*2,t0:.4+Math.random()*2.6,ph:Math.random()*6.28}));
  C.L1=fxLight(0);C.L1.color.setHex(0xffb347);C.L2=fxLight(1);C.L2.color.setHex(0xff8a3a)}
function starTick(C,dt){const t=C.t,out=1-sm(cl((t-2.9)/.7,0,1));
  HEMI.intensity=Math.max(.3,.9-.3*Math.sin(t*3));
  C.mt.forEach((m,i)=>{const u=cl((t-m.t0)/m.dur,0,1),u2=u*u;const x=lp(m.p1.x,m.p2.x,u2),y=lp(m.p1.y,m.p2.y,u2),z=lp(m.p1.z,m.p2.z,u2);
    const tp=m.trail.geometry.attributes.position.array;for(let j=0;j<40;j++){const uu=Math.max(0,u-j*.012);if(uu<=0){tp[j*3+1]=-999;continue}const xx=lp(m.p1.x,m.p2.x,uu*uu),yy=lp(m.p1.y,m.p2.y,uu*uu),zz=lp(m.p1.z,m.p2.z,uu*uu);tp[j*3]=xx+(Math.random()-.5)*.08;tp[j*3+1]=yy;tp[j*3+2]=zz+(Math.random()-.5)*.08}m.trail.geometry.attributes.position.needsUpdate=true;m.trail.material.opacity=u<1?1:0;
    if(u>=1&&!m.hit){m.hit=1;SHK=Math.max(SHK,.5);flashScreen('th')}
    if(m.hit){const rt=(t-m.t0-m.dur);C.rings[i].position.set(m.p2.x,.05,m.p2.z);const rs=1+rt*14;C.rings[i].scale.setScalar(Math.max(.01,rs));C.rings[i].material.opacity=Math.max(0,.9-rt*2.2)}});
  const ep=C.ember.geometry.attributes.position.array;C.ev.forEach((p,i)=>{const u=t-p.t0;if(u<0||out<.02){ep[i*3+1]=-999;return}ep[i*3]=H.x+p.x+Math.sin(u*1.4+p.ph)*.4;ep[i*3+1]=p.y0+u*p.sp;ep[i*3+2]=H.z+p.z});C.ember.geometry.attributes.position.needsUpdate=true;C.ember.material.opacity=out;
  C.L1.position.set(H.x,10,H.z);C.L1.intensity=6*(1-out)+2*out;C.L2.position.set(H.x,RIM+2,H.z);C.L2.intensity=3}

// ===== THE PROMISE (owner + Isla only -- "Only for us, my love") =====
const PROM_MONTHS=['SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER','JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST'];
// ONE shared timeline: the visuals and the sound both read PROM_FLIPS, so the ticking stops the instant the infinity appears
const PROM={F0:7.6,INF:16.2,DUR:24};
const PROM_FLIPS=(()=>{const a=[];let t=PROM.F0,s=.62;while(t<PROM.INF-.03){a.push(t);t+=s;s=Math.max(.04,s*.9)}return a})();
function promAud(){const A=mkAud();if(!A)return null;const I=PROM.INF,F=PROM_FLIPS;
  // heartbeat that quickens with the calendar and stops right before the infinity
  let hb=0;while(hb<I-.5){aTone(A,56,hb,.2,'sine',.42,38);aTone(A,48,hb+.18,.24,'sine',.34,34);hb+=hb<PROM.F0?1.05:Math.max(.42,1.05-(hb-PROM.F0)*.085)}
  aPad(A,[mid(62),mid(66),mid(69)],0,7.6,.045,'sine',1300);
  [64,68,71,76].forEach((m,i)=>aTone(A,mid(m),2.2+i*.5,1,'sine',.06));
  // the calendar pops out of the heart
  aTone(A,mid(76),6.95,.5,'triangle',.07,mid(88));aNoise(A,6.9,.35,.07,700,5000,'bandpass');
  // one paper flick (+ a chime) per page, rising as they accelerate -- nothing is scheduled after the last page
  F.forEach((ft,i)=>{const u=i/Math.max(1,F.length-1),gap=(F[i+1]||I)-ft;
    aNoise(A,ft,Math.max(.02,Math.min(.07,gap*.8)),.045+u*.035,2200,5600,'bandpass');
    if(gap>.1||i%2===0)aTone(A,mid(72+u*19),ft,Math.max(.05,Math.min(.5,gap*.9)),'sine',.04+u*.03,0)});
  // riser into the infinity
  aNoise(A,I-3,3,.1,300,9000,'bandpass');aTone(A,110,I-3,3,'sawtooth',.025,880);
  // impact + shimmering resolve
  aTone(A,70,I,1.4,'sine',.5,30);aNoise(A,I,1.8,.15,6000,200,'lowpass');
  aTone(A,3200,I+.25,.7,'sine',.05,1400);aTone(A,3000,I+.95,.7,'sine',.05,1200);
  aPad(A,[mid(74),mid(78),mid(81),mid(86)],I,PROM.DUR-I,.07,'sine',4000);
  [86,90,93,98,93,90,86].forEach((m,i)=>aTone(A,mid(m),I+1.2+i*.4,1.3,'sine',.03));
  return A}
function promHeart(g,x,y,s){g.beginPath();g.moveTo(x,y+s*.95);g.bezierCurveTo(x-s*1.7,y-s*.15,x-s*.7,y-s*1.35,x,y-s*.45);g.bezierCurveTo(x+s*.7,y-s*1.35,x+s*1.7,y-s*.15,x,y+s*.95);g.fill()}
function promPageTex(mo){const c=document.createElement('canvas');c.width=256;c.height=300;const g=c.getContext('2d');
  const bg=g.createLinearGradient(0,0,0,300);bg.addColorStop(0,'#fffafc');bg.addColorStop(1,'#ffe0ec');g.fillStyle=bg;g.fillRect(0,0,256,300);
  const hd=g.createLinearGradient(0,0,256,0);hd.addColorStop(0,'#b0144f');hd.addColorStop(1,'#ff4f8b');g.fillStyle=hd;g.fillRect(0,0,256,62);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.font='700 27px Georgia,serif';g.fillText(mo,128,33);
  g.fillStyle='rgba(176,20,79,.22)';for(let i=0;i<7;i++){g.beginPath();g.arc(28+i*33.3,274,4,0,6.283);g.fill()}
  g.shadowColor='rgba(255,70,140,.55)';g.shadowBlur=16;g.fillStyle='#a3124a';g.font='900 148px Georgia,serif';g.fillText('22',128,166);g.shadowBlur=0;
  g.fillStyle='#ff3a7a';promHeart(g,128,240,13);
  g.strokeStyle='rgba(176,20,79,.35)';g.lineWidth=4;g.strokeRect(2,2,252,296);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}
function promRayTex(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.translate(256,256);
  for(let i=0;i<70;i++){const a=i/70*6.283+Math.random()*.06,w=.01+Math.random()*.03,l=140+Math.random()*112,gr=g.createLinearGradient(0,0,Math.cos(a)*l,Math.sin(a)*l);
    gr.addColorStop(0,'rgba(255,255,255,'+(.3+Math.random()*.55).toFixed(2)+')');gr.addColorStop(1,'rgba(255,190,225,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a-w)*l,Math.sin(a-w)*l);g.lineTo(Math.cos(a+w)*l,Math.sin(a+w)*l);g.closePath();g.fill()}
  return new THREE.CanvasTexture(c)}
// floor ring texture: a soft band, or (comet) three bright streaks chasing each other around it
function promRingTex(comet){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.translate(256,256);const r0=8.3/9.7*256;
  const band=al=>{const gr=g.createRadialGradient(0,0,r0,0,0,256);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,'+al+')');gr.addColorStop(1,'rgba(255,255,255,0)');return gr};
  if(!comet){g.fillStyle=band(1);g.fillRect(-256,-256,512,512)}
  else for(let i=0;i<360;i++){const u=(i/360*3)%1,al=Math.pow(u,3);if(al<.01)continue;g.fillStyle=band(al.toFixed(3));const a=i*Math.PI/180;g.beginPath();g.moveTo(0,0);g.arc(0,0,256,a,a+.02);g.closePath();g.fill()}
  return new THREE.CanvasTexture(c)}
function promBeamTex(){const c=document.createElement('canvas');c.width=8;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.6,'rgba(255,255,255,.45)');gr.addColorStop(1,'rgba(255,255,255,1)');g.fillStyle=gr;g.fillRect(0,0,8,128);return new THREE.CanvasTexture(c)}
function promSetup(C){const g=C.g;C.dur=PROM.DUR;C.aud=promAud();C.tx=[];const T=x=>{C.tx.push(x);return x};
  C.onEnd=()=>{audEnd(C.aud);if(C.cap)C.cap.remove();C.tx.forEach(x=>x.dispose())};
  const F=C.F=V3(H.x,RIM+3.3,H.z+1.2),dot=T(gradTex([[0,'rgba(255,255,255,1)'],[.22,'rgba(255,255,255,.55)'],[1,'rgba(255,255,255,0)']],64));
  const pts=(n,size,par)=>{const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3).fill(-99),3));ge.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));
    const p=new THREE.Points(ge,new THREE.PointsMaterial({size,map:dot,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));p.frustumCulled=false;(par||g).add(p);return p};
  const spr=(tex,s,par)=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,opacity:0,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));m.scale.set(s,s,1);(par||g).add(m);return m};
  C.col=new THREE.Color();C.PK=new THREE.Color(0xff4fa0);C.GD=new THREE.Color(0xffc23a);C.v=V3(0,0,0);C.WH=new THREE.Color(1,1,1);
  // ---- the ring of hearts around the court: bobbing, spinning, colour-waving, glowing
  const nH=40;C.hr=new THREE.InstancedMesh(heartGeo(.3),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.25,metalness:.3,emissive:0xff2d6a,emissiveIntensity:.55}),nH);C.hd=[];C.dm=new THREE.Object3D();
  for(let i=0;i<nH;i++){const a=i/nH*6.283;C.hd.push({a,x:H.x+Math.cos(a)*9,z:H.z+Math.sin(a)*9*.85,s:.32+Math.random()*.1,ph:Math.random()*6.28,d:i*.03});C.hr.setColorAt(i,C.col.setHex(0xffffff))}
  C.hr.frustumCulled=false;g.add(C.hr);
  C.hg=pts(nH,2.4);                                   // halo behind every heart
  C.rs=pts(280,.26);C.rsv=Array.from({length:280},()=>({a:Math.random()*6.283,t0:Math.random()*3,sp:.5+Math.random()*.7,dr:(Math.random()-.5)*.7,c:Math.random()}));// sparkles rising off the ring
  C.rgG=new THREE.Group();C.rgG.position.set(H.x,.03,H.z);C.rgG.scale.set(1,1,.85);g.add(C.rgG);const rgeo=new THREE.RingGeometry(8.3,9.7,160,1);
  C.rgB=new THREE.Mesh(rgeo,ADDM(0xff4f9a,0));C.rgB.material.map=T(promRingTex(0));C.rgB.rotation.x=-Math.PI/2;
  C.rgC=new THREE.Mesh(rgeo,ADDM(0xffd9a0,0));C.rgC.material.map=T(promRingTex(1));C.rgC.rotation.x=-Math.PI/2;C.rgC.position.y=.01;C.rgG.add(C.rgB,C.rgC);
  const bt=T(promBeamTex());C.pil=[];for(let j=0;j<10;j++){const a=j/10*6.283+.31,m=new THREE.Mesh(new THREE.CylinderGeometry(.16,.42,4.5,18,1,true),ADDM(j%2?0xffc83a:0xff6ad5,0));m.material.map=bt;m.position.set(H.x+Math.cos(a)*9,2.25,H.z+Math.sin(a)*9*.85);g.add(m);C.pil.push(m)}
  // ---- light rose-petal fall
  const pt=petalTex();C.tx.push(pt);C.pe=new THREE.InstancedMesh(petalGeo(),new THREE.MeshStandardMaterial({map:pt,side:2,roughness:.5,metalness:.05}),160);C.pd=[];
  for(let i=0;i<160;i++)C.pd.push({x:(Math.random()-.5)*17,z:(Math.random()-.5)*17,y0:4+Math.random()*7,sp:1+Math.random()*.8,t0:Math.random()*6,ph:Math.random()*6.28,sw:1.2+Math.random()*1.6,sz:.3+Math.random()*.22,yaw:Math.random()*6.28,rz:Math.random()*6.28,tm:1.5+Math.random()*2});
  C.pe.frustumCulled=false;g.add(C.pe);
  // ---- two orbs that orbit and merge into a heart
  C.o1=new THREE.Mesh(new THREE.SphereGeometry(.26,20,16),ADDM(0xff6ad5,.9));C.o2=new THREE.Mesh(new THREE.SphereGeometry(.26,20,16),ADDM(0xffc83a,.9));g.add(C.o1,C.o2);
  C.gl1=spr(T(gradTex([[0,'rgba(255,140,220,.9)'],[1,'rgba(255,140,220,0)']])),3);C.gl2=spr(T(gradTex([[0,'rgba(255,215,120,.9)'],[1,'rgba(255,215,120,0)']])),3);
  C.sp=mkPts(220,.14,0xffd0e8);g.add(C.sp);C.sv=Array.from({length:220},()=>({a:Math.random()*6.28,r:.3+Math.random()*.6,sp:.6+Math.random()*.8,ph:Math.random()*6.28,side:Math.random()<.5?0:1}));
  C.hrt=new THREE.Mesh(heartGeo(.3),new THREE.MeshStandardMaterial({color:0xff6ad5,emissive:0xff2d6a,emissiveIntensity:.7,roughness:.3,metalness:.2}));C.hrt.scale.setScalar(.001);C.hrt.position.copy(F);g.add(C.hrt);
  // ---- the 3D wall calendar (pages flip up and over the rings, faster and faster)
  C.pt=PROM_MONTHS.map(m=>T(promPageTex(m)));const PW=3.1,PH=3.6;C.top=PH/2-.06;
  const cal=C.cal=new THREE.Group();cal.position.copy(F);cal.scale.setScalar(.001);g.add(cal);
  C.bm=new THREE.MeshStandardMaterial({color:0x4a0c26,roughness:.35,metalness:.5,emissive:0xff2d6a,emissiveIntensity:.3});
  const bd=new THREE.Mesh(new THREE.BoxGeometry(PW+.4,PH+.55,.14),C.bm);bd.position.set(0,.05,-.12);cal.add(bd);
  const gm=new THREE.MeshStandardMaterial({color:0xffd27a,roughness:.2,metalness:.95,emissive:0xffb300,emissiveIntensity:.35});
  for(let i=0;i<7;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(.13,.035,8,20),gm);r.position.set(-1.2+i*.4,PH/2+.02,0);r.rotation.y=Math.PI/2;cal.add(r)}
  const pg=new THREE.PlaneGeometry(PW,PH);pg.translate(0,-PH/2,0);
  C.under=new THREE.Mesh(pg,new THREE.MeshBasicMaterial({map:C.pt[0],toneMapped:false}));C.under.position.set(0,C.top,0);cal.add(C.under);
  C.fp=[];for(let k=0;k<14;k++){const pv=new THREE.Group();pv.position.set(0,C.top,.03+k*.004);const fm=new THREE.MeshBasicMaterial({map:C.pt[0],transparent:true,toneMapped:false}),bm=new THREE.MeshBasicMaterial({color:0xf4b3cb,side:THREE.BackSide,transparent:true,toneMapped:false});
    pv.add(new THREE.Mesh(pg,fm),new THREE.Mesh(pg,bm));pv.visible=false;cal.add(pv);C.fp.push({pv,fm,bm,t0:-9,d:.5})}
  C.fi=0;C.spd=0;C.kick=0;C.PW=PW;C.PH=PH;
  C.bl=spr(T(gradTex([[0,'rgba(255,130,195,1)'],[.35,'rgba(255,80,160,.4)'],[1,'rgba(255,80,160,0)']])),8);C.bl.position.set(F.x,F.y,F.z-.5);
  const rt=T(promRayTex());C.ry1=spr(rt,14);C.ry2=spr(rt,10);C.ry1.position.set(F.x,F.y,F.z-.7);C.ry2.position.set(F.x,F.y,F.z-.65);C.ry2.material.color.setHex(0xffc0e0);
  // sparks thrown off the calendar, burst pages, shockwaves
  C.sk=pts(320,.2);C.skv=Array.from({length:320},()=>({l:0,ml:1,x:0,y:-99,z:0,vx:0,vy:0,vz:0,c:0}));C.skI=0;C.skA=0;
  C.bp=new THREE.InstancedMesh(new THREE.PlaneGeometry(.5,.58),new THREE.MeshBasicMaterial({map:C.pt[0],side:2,toneMapped:false}),80);C.bp.frustumCulled=false;C.bp.visible=false;g.add(C.bp);
  C.bpv=Array.from({length:80},()=>{const th=Math.random()*6.283,ph=Math.acos(2*Math.random()-1),v=4+Math.random()*7;return{vx:Math.sin(ph)*Math.cos(th)*v,vy:Math.cos(ph)*v*.8+1.5,vz:Math.abs(Math.sin(ph)*Math.sin(th))*v*.6+1,rx:(Math.random()-.5)*14,ry:(Math.random()-.5)*14,rz:(Math.random()-.5)*14,s:.6+Math.random()*.7}});
  C.sh=[0xffffff,0xff6ad5,0xffc83a].map(c=>{const m=new THREE.Mesh(new THREE.RingGeometry(.955,1,96),ADDM(c,0));m.position.copy(F);m.visible=false;g.add(m);return m});
  C.fsh=new THREE.Mesh(new THREE.RingGeometry(.85,1,96),ADDM(0xff8ac8,0));C.fsh.rotation.x=-Math.PI/2;C.fsh.position.set(H.x,.06,H.z);C.fsh.visible=false;g.add(C.fsh);
  // ---- the glowing infinity: layered neon tubes drawn on by a comet, with light flowing through it
  const lp0=[];for(let i=0;i<200;i++){const u=i/200*6.283,s=Math.sin(u),c=Math.cos(u),d=1+s*s;lp0.push(V3(3.7*c/d,3.7*s*c/d*1.05,.3*s))}
  const curve=new THREE.CatmullRomCurve3(lp0,true);C.LUT=Array.from({length:512},(_,i)=>curve.getPointAt(i/512));
  C.inf=new THREE.Group();C.inf.position.copy(F);C.inf.visible=false;g.add(C.inf);
  C.tubes=[[.13,0xff2f86,1,1],[.045,0xffffff,1],[.26,0xff4fa8,.3],[.55,0xff7ac0,.08]].map(([r,col,op,solid])=>{const m=new THREE.Mesh(new THREE.TubeGeometry(curve,320,r,12,true),solid?new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,toneMapped:false,fog:false}):ADDM(col,0));m.renderOrder=solid?0:1;m.userData.op=op;m.geometry.setDrawRange(0,0);C.inf.add(m);return m});
  C.halo=spr(T(gradTex([[0,'rgba(255,150,210,.9)'],[.4,'rgba(255,90,170,.3)'],[1,'rgba(255,90,170,0)']])),10,C.inf);C.halo.position.z=-.5;
  C.head=spr(dot,1.6,C.inf);C.trail=pts(140,.34,C.inf);C.flow=pts(520,.2,C.inf);C.flv=Array.from({length:520},()=>({u:Math.random(),sp:.06+Math.random()*.1,ox:(Math.random()-.5)*.5,oy:(Math.random()-.5)*.5,oz:(Math.random()-.5)*.5,tw:Math.random()*6.28,c:Math.random()}));
  C.oh=new THREE.InstancedMesh(heartGeo(.3),new THREE.MeshStandardMaterial({color:0xffc0dd,emissive:0xff2d6a,emissiveIntensity:.9,roughness:.3,metalness:.3}),8);C.oh.frustumCulled=false;C.inf.add(C.oh);
  C.cap=document.createElement('div');C.cap.id='lvt';C.cap.textContent='Only for us, my love';C.cap.style.top='72%';C.cap.style.transition='opacity .9s';document.body.append(C.cap);
  C.L1=fxLight(0);C.L1.color.setHex(0xff6ad5);C.L2=fxLight(1);C.L2.color.setHex(0xffc83a);C.L3=fxLight(2);C.L3.color.setHex(0xffffff);
  C.camFn=(d,p)=>promCam(C,d,p)}
// cinematic camera: glides from the player's view to the calendar and back, so the calendar is always big and centred
function promCam(C,dt,p){const t=C.t,F=C.F,I=PROM.INF,f=C.camFn;
  C.camFn=null;if(p)camUpdate(p,dt);C.camFn=f;              // where the normal camera would be this frame
  C.p0=C.p0||V3(0,0,0);C.q0=C.q0||new THREE.Quaternion();C.p0.copy(CAM.position);C.q0.copy(CAM.quaternion);
  const push=sm(cl((t-5.2)/(I-5.2),0,1)),aft=sm(cl((t-I)/2.4,0,1)),dist=lp(lp(11.5,8.3,push),11,aft),sw=Math.sin(t*.35)*lp(.1,.3,aft);
  C.dc=C.dc||new THREE.PerspectiveCamera();C.dc.position.set(F.x+Math.sin(sw)*dist,F.y+lp(.35,.8,aft)+Math.sin(t*.6)*.08,F.z+Math.cos(sw)*dist);C.dc.lookAt(F.x,F.y-.1,F.z);
  const w=sm(cl((t-4.6)/1.4,0,1))*(1-sm(cl((t-22.2)/1.6,0,1)));
  CAM.position.lerpVectors(C.p0,C.dc.position,w);CAM.quaternion.copy(C.q0).slerp(C.dc.quaternion,w);
  if(SHK>.002&&w>0){CAM.position.add(V3((Math.random()-.5)*SHK*w,(Math.random()-.5)*SHK*w,(Math.random()-.5)*SHK*w));SHK*=.92}
  const fv=lp(CAM.fov,50,w);if(Math.abs(fv-CAM.fov)>.01){CAM.fov=fv;CAM.updateProjectionMatrix()}
  if(p&&w>.5)p.g.visible=true}
function promLut(C,u,v){u=(((u%1)+1)%1)*512;const i=u|0,f=u-i,a=C.LUT[i],b=C.LUT[(i+1)&511];return v.set(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,a.z+(b.z-a.z)*f)}
function promTick(C,dt){const t=C.t,I=PROM.INF,F=C.F,out=1-sm(cl((t-22.6)/1.4,0,1)),k=sm(cl(t/.8,0,1))*out,beat=Math.pow(.5+.5*Math.sin(t*5.98),8),col=C.col,v=C.v,dm=C.dm;
  // ambient tint
  SKY.material.color.setRGB(1-.18*k,1-.1*k,1-.14*k);HEMI.color.setHex(0xffc0d8);FLOORM.material.color.setRGB(1,1-.12*k,1-.1*k);
  // ---- heart ring: a wave travels round it, hearts bob/spin/glow, colours shift pink <-> gold
  const ring=sm(cl((t-.2)/1,0,1))*out,hp=C.hg.geometry.attributes.position.array,hc=C.hg.geometry.attributes.color.array;
  C.hr.material.emissiveIntensity=.45+.7*beat;
  C.hd.forEach((h,i)=>{const u=sm(cl((t-.1-h.d)/.5,0,1))*out,wv=Math.sin(t*2.4-h.a*3),y=.75+.3*wv+.08*beat,s=h.s*u*(1+.14*beat+.07*wv);
    dm.position.set(h.x,y,h.z);dm.rotation.set(0,-h.a+t*1.6+h.ph,Math.sin(t*1.3+h.ph)*.18);dm.scale.setScalar(Math.max(.0001,s));dm.updateMatrix();C.hr.setMatrixAt(i,dm.matrix);
    col.copy(C.PK).lerp(C.GD,.5+.5*Math.sin(t*1.5-h.a*2));C.hr.setColorAt(i,col);
    const b=u*(.3+.45*beat+.3*Math.max(0,wv));hp[i*3]=h.x;hp[i*3+1]=y;hp[i*3+2]=h.z;hc[i*3]=col.r*b;hc[i*3+1]=col.g*b;hc[i*3+2]=col.b*b});
  C.hr.instanceMatrix.needsUpdate=true;if(C.hr.instanceColor)C.hr.instanceColor.needsUpdate=true;C.hg.geometry.attributes.position.needsUpdate=true;C.hg.geometry.attributes.color.needsUpdate=true;
  const rp=C.rs.geometry.attributes.position.array,rc=C.rs.geometry.attributes.color.array;
  C.rsv.forEach((q,i)=>{const ph=((t*q.sp+q.t0)%3)/3,a=q.a+ph*.5,r=9+q.dr+Math.sin(ph*9+q.a)*.12,b=Math.sin(ph*Math.PI)*ring*(.6+.4*Math.sin(t*9+q.a*7));
    rp[i*3]=H.x+Math.cos(a)*r;rp[i*3+1]=.1+ph*3.4;rp[i*3+2]=H.z+Math.sin(a)*r*.85;col.copy(C.PK).lerp(C.GD,q.c);rc[i*3]=col.r*b;rc[i*3+1]=col.g*b;rc[i*3+2]=col.b*b});
  C.rs.geometry.attributes.position.needsUpdate=true;C.rs.geometry.attributes.color.needsUpdate=true;
  C.rgB.material.opacity=ring*(.25+.35*beat);C.rgC.material.opacity=ring*.95;C.rgC.rotation.z-=dt*1.3;
  C.pil.forEach((m,j)=>{const pu=.5+.5*Math.sin(t*2.6-j*1.3);m.material.opacity=ring*(.08+.28*pu+.12*beat);m.scale.set(1+.25*beat,.75+.35*pu,1+.25*beat);m.position.y=2.25*m.scale.y;m.rotation.y+=dt*.8});
  // ---- petal fall
  C.pd.forEach((p,i)=>{const u=t-p.t0;if(u<0){dm.scale.setScalar(.0001);dm.position.set(0,-9,0)}else{const y=p.y0-u*p.sp,fl=.03+i*.0001;if(y>fl){dm.position.set(p.x+Math.sin(u*p.sw+p.ph)*.6,y,p.z+Math.cos(u*p.sw*.8+p.ph)*.4);dm.rotation.set(p.rz*.3,p.yaw+u*1.1,p.rz+u*p.tm*.6)}else{dm.position.set(p.x,fl,p.z);dm.rotation.set(-Math.PI/2,0,p.yaw)}dm.scale.setScalar(Math.max(.0001,p.sz*out*sm(cl(u/.3,0,1))))}dm.updateMatrix();C.pe.setMatrixAt(i,dm.matrix)});C.pe.instanceMatrix.needsUpdate=true;
  // ---- two orbs orbit and merge into the heart, the heart becomes the calendar
  const orb=cl((t-4.8)/1.2,0,1),ang=t*1.6,r=lp(1.8,0,sm(orb)),ov=k*(1-sm(cl((t-6.7)/.35,0,1)));
  C.o1.position.set(F.x+Math.cos(ang)*r,F.y-.2+Math.sin(t*2)*.1,F.z+Math.sin(ang)*r*.7);C.o2.position.set(F.x+Math.cos(ang+Math.PI)*r,F.y-.2+Math.sin(t*2+1)*.1,F.z+Math.sin(ang+Math.PI)*r*.7);
  C.o1.scale.setScalar(Math.max(.001,ov));C.o2.scale.setScalar(Math.max(.001,ov));C.gl1.position.copy(C.o1.position);C.gl2.position.copy(C.o2.position);C.gl1.material.opacity=C.gl2.material.opacity=ov;C.gl1.scale.setScalar(3*ov+.001);C.gl2.scale.setScalar(3*ov+.001);
  const sp=C.sp.geometry.attributes.position.array;C.sv.forEach((p,i)=>{const src=p.side?C.o2.position:C.o1.position,a=p.a+t*p.sp;sp[i*3]=src.x+Math.cos(a)*p.r;sp[i*3+1]=src.y+Math.sin(t*2+p.ph)*.3;sp[i*3+2]=src.z+Math.sin(a)*p.r*.7});C.sp.geometry.attributes.position.needsUpdate=true;C.sp.material.opacity=ov;
  const hk=sm(cl((t-5.6)/.8,0,1))*(1-sm(cl((t-6.85)/.25,0,1))),hb=1+Math.pow(Math.max(0,Math.sin(t*5)),8)*.15;C.hrt.scale.setScalar(Math.max(.001,1.2*hk*hb));C.hrt.rotation.y=t*.8;
  // ---- the calendar flips: one page per scheduled time
  while(C.fi<PROM_FLIPS.length&&t>=PROM_FLIPS[C.fi]){const i=C.fi,gap=(PROM_FLIPS[i+1]||I)-PROM_FLIPS[i],s=C.fp[i%C.fp.length];
    s.fm.map=C.pt[i%12];s.t0=PROM_FLIPS[i];s.d=cl(gap*2.4,.2,.6);s.pv.visible=true;C.under.material.map=C.pt[(i+1)%12];C.fi++;C.kick=1}
  const gi=Math.max(0,C.fi-1),gap=C.fi?((PROM_FLIPS[gi+1]||I)-PROM_FLIPS[gi]):.62;C.spd=lp(C.spd,t<I?cl((.62/gap-1)/14,0,1):0,1-Math.exp(-dt*4));const spd=C.spd;
  C.fp.forEach(s=>{if(!s.pv.visible)return;const p=(t-s.t0)/s.d;if(p>=1||t>=I){s.pv.visible=false;return}const e=p*p*(3-2*p);
    s.pv.rotation.x=-e*Math.PI*1.15;s.pv.position.y=C.top+Math.sin(e*Math.PI)*.35;const fo=1-sm(cl((p-.35)/.45,0,1));s.fm.opacity=fo;s.bm.opacity=fo});
  const pop=cl((t-6.95)/.6,0,1),bo=pop<1?1+2.70158*Math.pow(pop-1,3)+1.70158*Math.pow(pop-1,2):1,gone=sm(cl((t-I)/.16,0,1)),wh=sm(cl((t-(I-.5))/.5,0,1));
  C.kick=Math.max(0,C.kick-dt*7);const jit=.06*spd*spd;
  C.cal.scale.setScalar(Math.max(.001,bo*(1+.05*spd+.04*C.kick)*(1-gone)));C.cal.visible=gone<1;
  C.cal.position.set(F.x+(Math.random()-.5)*jit,F.y+Math.sin(t*1.2)*.05+(Math.random()-.5)*jit,F.z);C.cal.rotation.set(Math.sin(t*.9)*.04,Math.sin(t*.7)*.07,Math.sin(t*1.1)*.025);
  C.bm.emissiveIntensity=.3+spd*1.3+wh*3+.3*beat;C.bm.emissive.setHex(wh>.5?0xffffff:0xff2d6a);C.under.material.color.setScalar(1+wh*1.4);
  C.bl.material.opacity=pop*(.35+.55*spd+.25*beat)*(1-gone);C.bl.scale.setScalar(6+5*spd+wh*6);
  const ra=sm(cl((t-I)/.3,0,1))*out;C.ry1.material.opacity=Math.max(spd*.45*pop*(1-gone),ra*(.22+.16*beat));C.ry2.material.opacity=Math.max(spd*.32*pop*(1-gone),ra*(.16+.14*beat));C.ry1.material.color.setHex(t<I?0xffffff:0xffa8d4);
  C.ry1.material.rotation+=dt*(.15+spd*1.6);C.ry2.material.rotation-=dt*(.22+spd*2);C.ry1.scale.setScalar(12+4*spd+5*ra);C.ry2.scale.setScalar(9+3*spd+4*ra);
  // ---- sparks: a trickle off the calendar edges that becomes a storm, then one big burst at the infinity
  const spawn=(x,y,z,vx,vy,vz,ml)=>{const q=C.skv[C.skI];C.skI=(C.skI+1)%C.skv.length;Object.assign(q,{x,y,z,vx,vy,vz,l:1,ml,c:Math.random()})};
  if(t<I&&pop>.5){C.skA+=dt*(15+spd*280);while(C.skA>=1){C.skA--;const e=Math.random()*4,hx=C.PW/2+.2,hy=C.PH/2+.3;let x,y;if(e<1){x=-hx+e*2*hx;y=hy}else if(e<2){x=hx;y=hy-(e-1)*2*hy}else if(e<3){x=hx-(e-2)*2*hx;y=-hy}else{x=-hx;y=-hy+(e-3)*2*hy}
    const n=Math.hypot(x,y)||1,s=1.5+spd*5+Math.random()*1.5;spawn(F.x+x,F.y+y,F.z+.1,x/n*s+(Math.random()-.5),y/n*s+(Math.random()-.5),(Math.random()-.2)*2,.5+Math.random()*.6)}}
  if(!C.boom&&t>=I){C.boom=1;flashScreen('pm');SHK=Math.max(SHK,.5);C.bp.visible=true;C.inf.visible=true;
    for(let i=0;i<220;i++){const th=Math.random()*6.283,ph=Math.acos(2*Math.random()-1),s=5+Math.random()*9;spawn(F.x,F.y,F.z,Math.sin(ph)*Math.cos(th)*s,Math.cos(ph)*s,Math.sin(ph)*Math.sin(th)*s*.6,.8+Math.random()*1)}}
  const kp=C.sk.geometry.attributes.position.array,kc=C.sk.geometry.attributes.color.array;
  C.skv.forEach((q,i)=>{if(q.l>0){q.l-=dt/q.ml;q.vy-=3*dt;const dg=Math.exp(-dt*1.6);q.vx*=dg;q.vy*=dg;q.vz*=dg;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt}
    const b=Math.max(0,q.l)*out;kp[i*3]=q.x;kp[i*3+1]=q.l>0?q.y:-99;kp[i*3+2]=q.z;col.copy(C.PK).lerp(C.GD,q.c).lerp(C.WH,q.l*.4);kc[i*3]=col.r*b;kc[i*3+1]=col.g*b;kc[i*3+2]=col.b*b});
  C.sk.geometry.attributes.position.needsUpdate=true;C.sk.geometry.attributes.color.needsUpdate=true;
  if(C.bp.visible){const a=t-I,e=(1-Math.exp(-1.3*a))/1.3;C.bpv.forEach((q,i)=>{dm.position.set(F.x+q.vx*e,F.y+q.vy*e-1.4*a*a,F.z+q.vz*e);dm.rotation.set(q.rx*a,q.ry*a,q.rz*a);dm.scale.setScalar(Math.max(.0001,q.s*(1-sm(cl((a-.9)/1.6,0,1)))));dm.updateMatrix();C.bp.setMatrixAt(i,dm.matrix)});C.bp.instanceMatrix.needsUpdate=true;if(a>2.6)C.bp.visible=false}
  C.sh.forEach((m,i)=>{const a=t-I-i*.13;if(a<0||a>1.5){m.visible=false;return}m.visible=true;const e=1-Math.pow(1-a/1.5,3);m.scale.setScalar(.5+e*(13+i*3));m.material.opacity=Math.pow(1-a/1.5,1.5)*.9;m.quaternion.copy(CAM.quaternion)});
  {const a=t-I-.1;C.fsh.visible=a>0&&a<1.8;if(C.fsh.visible){C.fsh.scale.setScalar(.5+(1-Math.pow(1-a/1.8,3))*16);C.fsh.material.opacity=Math.pow(1-a/1.8,1.5)*.85}}
  // ---- the infinity
  if(C.inf.visible){const dr=sm(cl((t-I-.05)/1.3,0,1)),ia=sm(cl((t-I)/.3,0,1))*out,fl=sm(cl((t-I-.9)/.9,0,1))*out,segs=Math.floor(dr*320);
    C.tubes.forEach((m,j)=>{m.geometry.setDrawRange(0,segs*72);m.material.opacity=m.userData.op*ia*(j>1?(.7+.45*beat):1)});
    C.inf.scale.setScalar(Math.max(.001,(.85+.15*sm(cl((t-I)/.6,0,1)))*(1+.05*beat)*(1+.2*(1-out))));
    C.inf.rotation.set(Math.sin(t*.8)*.08,Math.sin(t*.5)*.25,Math.sin(t*.6)*.03);C.inf.position.set(F.x,F.y+Math.sin(t*1.1)*.08,F.z);
    C.halo.material.opacity=ia*(.18+.14*beat);C.halo.scale.setScalar(8+2*beat);
    const hd=dr<1?1:Math.max(0,1-(t-I-1.35)/.4);promLut(C,dr,v);C.head.position.copy(v);C.head.material.opacity=hd*ia;C.head.scale.setScalar(1.3+.4*Math.sin(t*30));
    const tp=C.trail.geometry.attributes.position.array,tc=C.trail.geometry.attributes.color.array;
    for(let j=0;j<140;j++){const u=dr-j*.0035,b=u<0?0:(1-j/140)*hd*ia;promLut(C,u,v);const sc=j*.004;tp[j*3]=v.x+(Math.random()-.5)*sc;tp[j*3+1]=v.y+(Math.random()-.5)*sc;tp[j*3+2]=v.z+(Math.random()-.5)*sc;col.copy(C.GD).lerp(C.PK,j/140);tc[j*3]=(col.r+.3)*b;tc[j*3+1]=(col.g+.3)*b;tc[j*3+2]=(col.b+.3)*b}
    C.trail.geometry.attributes.position.needsUpdate=true;C.trail.geometry.attributes.color.needsUpdate=true;
    const fp=C.flow.geometry.attributes.position.array,fc=C.flow.geometry.attributes.color.array;
    C.flv.forEach((q,i)=>{promLut(C,q.u+t*q.sp,v);const a=t*2+q.tw,b=fl*(.45+.55*Math.max(0,Math.sin(t*6+q.tw)));fp[i*3]=v.x+q.ox*Math.cos(a);fp[i*3+1]=v.y+q.oy*Math.sin(a);fp[i*3+2]=v.z+q.oz;col.copy(C.PK).lerp(C.GD,q.c);fc[i*3]=col.r*b;fc[i*3+1]=col.g*b;fc[i*3+2]=col.b*b});
    C.flow.geometry.attributes.position.needsUpdate=true;C.flow.geometry.attributes.color.needsUpdate=true;
    for(let i=0;i<8;i++){const a=t*1.1+i*.785;dm.position.set(Math.cos(a)*5.2,Math.sin(a)*2.1,Math.sin(a+1)*.9);dm.rotation.set(0,t*2+i,Math.sin(t*2+i)*.2);dm.scale.setScalar(Math.max(.0001,.22*fl*(1+.25*beat)));dm.updateMatrix();C.oh.setMatrixAt(i,dm.matrix)}C.oh.instanceMatrix.needsUpdate=true}
  const cap=C.cap;if(cap)cap.style.opacity=(t>I+1.8&&t<22.3)?1:0;
  // lights
  if(t<I){C.L1.position.copy(C.o1.position);C.L1.intensity=5*ov+3*spd*pop;C.L2.position.copy(C.o2.position);C.L2.intensity=5*ov;C.L3.position.set(F.x,F.y,F.z+2);C.L3.intensity=(2+6*spd)*pop}
  else{const ia=sm(cl((t-I)/.3,0,1))*out;C.L1.position.set(F.x-2,F.y,F.z+1.5);C.L1.intensity=6*ia*(1+.5*beat);C.L2.position.set(F.x+2,F.y,F.z+1.5);C.L2.intensity=5*ia*(1+.5*beat);C.L3.position.set(F.x,F.y,F.z+2);C.L3.intensity=30*Math.exp(-(t-I)*3)*out}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`#flash.pm{animation:fpm 1.4s ease-out}@keyframes fpm{0%{opacity:0;background:radial-gradient(circle,#fff 20%,#ffc2e0 55%,#ff4a9a)}12%{opacity:.95;background:radial-gradient(circle,#fff 20%,#ffc2e0 55%,#ff4a9a)}100%{opacity:0;background:radial-gradient(circle,#fff 20%,#ffc2e0 55%,#ff4a9a)}}`}));
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
/* ----- console / owner-admin-mod panel ----- */
#con{background:linear-gradient(180deg,#140c28,#0a0712)!important;border:1px solid #ff7a2a66!important;box-shadow:0 20px 60px #000a,0 0 40px #ff7a2a22}
#conh{display:flex;align-items:center;gap:8px;padding:6px 4px 10px;border-bottom:1px solid #ffffff14;margin-bottom:6px}
#conh b{flex:1;letter-spacing:2px;font-size:13px;color:#ff9a4a}#conic{font-size:18px}
#con.own{border-color:#ffd23a99!important;box-shadow:0 20px 60px #000a,0 0 50px #ffb30033}
#con.own #conic{filter:drop-shadow(0 0 6px #ffb300)}
#conu{display:flex;flex-wrap:wrap;gap:4px;max-height:92px;overflow-y:auto;padding:2px 0 8px}
#conu span,#conu div{background:#ffffff0f;padding:3px 9px;border-radius:999px;font-size:11px;cursor:pointer;border:1px solid #ffffff14}
#conu span:hover,#conu div:hover{background:#ff7a2a33;border-color:#ff7a2a}
#con.own #conu span:hover,#con.own #conu div:hover{background:#ffd23a33;border-color:#ffd23a}
#conlog{flex:1;overflow-y:auto;font-size:12px;line-height:1.5;color:#c9bbe8;padding:4px 2px;border-radius:8px;background:#00000030}
#conbar{display:flex;gap:6px;margin-top:6px}#conbar input{flex:1}
#conSend{padding:0 14px;background:#ff7a2a}#con.own #conSend{background:linear-gradient(135deg,#ffd23a,#ff9a2a);color:#1b1200}
#conb.own{animation:crownglow 2.2s ease-in-out infinite}
@keyframes crownglow{50%{box-shadow:0 0 28px #ffb300cc}}
/* ----- admin tools dropdown on a profile ----- */
.adp{background:linear-gradient(135deg,#19122e,#0d0a1c)!important;border:1px solid #ffffff20!important;box-shadow:0 10px 30px #0007}
.adp summary{display:flex;align-items:center;gap:6px;font-size:12px}
.adp summary::before{content:'🛡️';font-size:14px}
#pf:has(#pfadm .adp summary:first-child)  {}
.adr select,.adr input{background:#120e24!important;border-color:#ffffff28!important}
.adr button{background:linear-gradient(135deg,#7a2bff,#ff2bd6)!important;font-weight:700;letter-spacing:.5px}
/* ----- profile action buttons ----- */
.pfab{position:relative;padding:10px 20px;border-radius:12px;border:1px solid #ffffff22;font-weight:700;letter-spacing:.5px;overflow:hidden;cursor:pointer;transition:transform .15s}
.pfab:hover{transform:translateY(-1px)}
.pfab.prim{background:linear-gradient(135deg,#7a2bff,#ff2bd6);color:#fff;box-shadow:0 8px 22px #7a2bff44}
.pfab.ghost{background:#ffffff0c;color:#e8defa}
.pfab span{position:relative;z-index:1}
.pfab.prim::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent,#ffffff35,transparent);transform:translateX(-120%);transition:transform .6s}
.pfab.prim:hover::after{transform:translateX(120%)}
/* ----- tutorial goal line ----- */
#tutgoal{margin-top:10px;padding:8px 14px;border-radius:999px;background:#ffffff10;border:1px solid #ffffff22;font-weight:700;letter-spacing:1px;color:#ffd23a;display:inline-block}
#tutn:disabled{opacity:.45;cursor:default;animation:none!important}
`}));

// ===== DEC 2026 UPDATE: reliability fixes, avatars v2, RANKED, match history =====
// ---------- reliability: admin actions reach other players through the Realtime Database ----------
const NAMEUID={};function nuSet(n,u){if(n&&u&&typeof n==='string'){const k=n.toLowerCase(),o=NAMEUID[k];NAMEUID[k]=o&&o!==u?'?':u}}
// stats used to cost 2 Firestore writes per make/block/ankle; now they are batched (big saving on the daily write quota)
let STQ={},STT=0;
function stat(k){coin(k);qprog(k);if(!prof)return;prof[k]=(prof[k]||0)+1;STQ[k]=(STQ[k]||0)+1;clearTimeout(STT);STT=setTimeout(stFlush,30000)}
function stFlush(){clearTimeout(STT);const q=STQ;STQ={};const ks=Object.keys(q);if(!ks.length||!db||!uid||!prof||prof.pending)return;const inc={};ks.forEach(k=>inc[k]=firebase.firestore.FieldValue.increment(q[k]));
  db.doc('users/'+uid).update(inc).catch(()=>{});db.doc('leaderboard/'+uid).update(inc).catch(()=>{})}
addEventListener('pagehide',()=>{try{stFlush()}catch(e){}});
function recvGift(g){if(!g||typeof g!=='object')return;ECO.gs=ECO.gs||[];if(g.i&&ECO.gs.includes(g.i))return;if(g.i){ECO.gs.push(g.i);if(ECO.gs.length>300)ECO.gs.shift()}
  let m='';if(typeof g.set==='number'){ECO.coins=Math.max(0,g.set|0);ECO.adm=g.adm||Date.now();m='An admin set your coins to '+ECO.coins}
  if(+g.a){ECO.coins+=Math.floor(+g.a);m='🎁 An admin sent you '+Math.floor(+g.a)+' coins'}
  if(g.own&&ITEM(g.own)){if(!ECO.own.includes(g.own))ECO.own.push(g.own);m='🎁 An admin gave you '+nameOf(g.own)}
  if(prof&&prof.id===1)ECO.coins=99999999999;$('cn').textContent=ECO.coins;autoUnlock();ecoSave(1);if(m)toast(m)}
async function giftOp(c,w){const all=(w[0]||'').toLowerCase()==='all',FVv=firebase.firestore.FieldValue,gid=Date.now().toString(36)+Math.random().toString(36).slice(2,6);let patch,label,live;
  if(c==='give'){const id=(w[1]||'').toLowerCase();if(!ITEM(id))throw new Error('Unknown item. /items lists the ids');patch={own:FVv.arrayUnion(id)};label='gave '+nameOf(id);live={i:gid,own:id}}
  else if(c==='setcoins'){const v=Math.max(0,Math.floor(+w[1]));if(!isFinite(v)||w[1]===undefined)throw new Error('Usage: /setcoins <user|all> <n>');const adm=Date.now();patch={coins:v,adm};label='set coins to '+v;live={i:gid,set:v,adm}}
  else{const a=Math.floor(+w[1]);if(!isFinite(a)||!a)throw new Error('Usage: /addcoins <user|all> <n>');patch={gifts:FVv.arrayUnion({i:gid,a})};label='added '+a+' coins';live={i:gid,a}}
  if(all){const ids=(await withTO(db.collection('users').get(),20000,'Listing accounts')).docs.map(d=>d.id);
    for(let i=0;i<ids.length;i+=400){const b=db.batch();ids.slice(i,i+400).forEach(u=>b.set(db.doc('inventory/'+u),patch,{merge:true}));await withTO(b.commit(),30000,'Saving')}
    return conLog(label+' for '+ids.length+' accounts (applies when they next load the game)')}
  const n=w[0],t=await findUid(n);if(t===uid){recvGift(live);return conLog(label+' for you')}
  let ok1=false,ok2=false,err=null;
  await Promise.all([withTO(sendC(t,{c:'gift',m:JSON.stringify(live)}),8000,'Live delivery').then(()=>{ok1=true},e=>{err=err||e}),
    withTO(db.doc('inventory/'+t).set(patch,{merge:true}),12000,'Database save').then(()=>{ok2=true},e=>{err=e})]);
  if(!ok1&&!ok2)throw err;
  return conLog(label+' for '+n+(ok1?' · delivered live (instant if they are online)':'')+(ok2?' · saved to their account':' · ⚠ the database save failed, so it only reaches them if they are online right now'))}
async function diagCmd(){const T=async(l,fn)=>{const t0=performance.now();try{await withTO(fn(),12000,l);conLog('✓ '+l+' · '+Math.round(performance.now()-t0)+' ms')}catch(e){conLog('✗ '+l+' · '+(e.code||e.name||'')+' · '+(e.message||e),1)}};
  conLog('Running connection checks…');
  await T('Realtime DB write',()=>rtdb.ref('presence/'+uid).update({t:TS()}));
  await T('Firestore read: your profile (server)',()=>db.doc('profiles/'+uid).get({source:'server'}));
  await T('Firestore read: leaderboard (server)',()=>db.collection('leaderboard').limit(1).get({source:'server'}));
  await T('Firestore write: your inventory',()=>db.doc('inventory/'+uid).set({diag:Date.now()},{merge:true}));
  conLog('timeout / resource-exhausted on the Firestore lines = the free daily Firestore quota is used up (Firebase console › Firestore › Usage). permission-denied = the rules block it. Send this to whoever fixes the game.');return true}

// ---------- avatars v2 ----------
const ACCN=['None','Headband','Bow','Earrings','Shades','Beanie','Flower clip','Sweatband'];
Object.assign(AVO,{skin:['#fde0c5','#f5d0b0','#e0ac84','#d4a373','#c68642','#a0662d','#8d5524','#6b3e1f','#5a3a22','#3b2418'],
  hc:['#0d0d0d','#3b2414','#7a4a22','#a0522d','#e8743b','#d9a441','#f3d36b','#f6e7b0','#e8e8e8','#c0392b','#ff6fae','#8e44ad','#7a2bff','#2a6bd1','#20c0b0'],
  jersey:['','#e03030','#2a55d0','#20a050','#e0a020','#9040d0','#ffffff','#111111','#e06020','#20b0c0','#d040a0','#ff8ac0','#6cc6ff','#1f3d7a','#7a1f2b','#b8f04a'],
  short:['#1b1b1f','#ffffff','#e03030','#2a55d0','#e0a020','#20a050','#9040d0','#ff8ac0','#6cc6ff'],shoe:['#ffffff','#111111','#e03030','#2a55d0','#e0a020','#39ff14','#ff8ac0','#9040d0','#20c0b0'],
  ac:['#ff4f9a','#ffffff','#111111','#e03030','#2a55d0','#ffd23a','#20c0b0','#9040d0','#39ff14','#ff8a2a']});
function avExtra(q,av,add){const st=av.hair,cap=()=>add(sqb(.41,.12,.4,.45),0,.165,-.005),cyl=(r1,r2,h,x,y,z,rx,rz)=>{const o=add(new THREE.CylinderGeometry(r1,r2,h,10),x,y,z);o.rotation.set(rx||0,0,rz||0);return o};
  if(st>=7)cap();
  if(st===7){add(sqb(.4,.28,.12,.45),0,.04,-.16);add(new THREE.SphereGeometry(.075,12,10),0,.13,-.23);cyl(.075,.025,.46,0,-.07,-.3,-.35)}
  if(st===8){add(sqb(.4,.26,.12,.45),0,.04,-.16);[-1,1].forEach(s=>{add(new THREE.SphereGeometry(.06,10,8),s*.21,.05,-.05);cyl(.065,.025,.4,s*.25,-.13,-.06,0,s*.28)})}
  if(st===9){add(sqb(.43,.62,.12,.45),0,-.14,-.16);[-1,1].forEach(s=>add(sqb(.08,.5,.24,.45),s*.2,-.1,-.05))}
  if(st===10){add(sqb(.4,.2,.12,.45),0,.08,-.16);for(let i=0;i<14;i++){const a=.12*Math.PI+i/13*.76*Math.PI;cyl(.022,.018,.62,Math.cos(a)*.2,-.2,-Math.sin(a)*.19-.01,-.12*Math.sin(a),-.1*Math.cos(a))}}
  if(st===11){add(sqb(.44,.3,.12,.45),0,-.02,-.15);[-1,1].forEach(s=>add(sqb(.09,.3,.32,.45),s*.2,-.03,-.03))}
  if(st===12){add(new THREE.SphereGeometry(.12,14,12),0,.28,-.08);add(sqb(.37,.08,.08,.5),0,.14,.165);add(sqb(.4,.2,.12,.45),0,.06,-.16)}
  if(st===13)[-1,1].forEach(s=>add(new THREE.SphereGeometry(.095,12,10),s*.15,.25,-.03));
  if(st===14){for(let i=0;i<24;i++){const a=.05*Math.PI+(i%8)/7*.9*Math.PI,y=.12-Math.floor(i/8)*.19;add(new THREE.SphereGeometry(.085,10,8),Math.cos(a)*.2,y,-Math.sin(a)*.17-.02)}}
  // accessories
  const A=av.acc;if(!A)return;if(!q.mat.acc)q.mat.acc=new THREE.MeshStandardMaterial({roughness:.4});q.mat.acc.color.set(av.ac);if(!q.mat.gold)q.mat.gold=new THREE.MeshStandardMaterial({color:0xffd27a,metalness:.9,roughness:.2});
  const h=q.hairG,addA=(geo,x,y,z,mat)=>{const o=new THREE.Mesh(geo,mat||q.mat.acc);o.position.set(x,y,z);o.castShadow=true;h.add(o);return o};
  if(A===1)addA(sqb(.415,.055,.395,.45),0,.1,0);
  if(A===2){[-1,1].forEach(s=>{const c=addA(new THREE.ConeGeometry(.07,.14,10),.12+s*.08,.24,-.02);c.rotation.z=s*Math.PI/2});addA(new THREE.SphereGeometry(.04,10,8),.12,.24,-.02)}
  if(A===3)[-1,1].forEach(s=>{addA(new THREE.SphereGeometry(.025,8,6),s*.195,-.06,0,q.mat.gold);const t=addA(new THREE.TorusGeometry(.04,.008,6,16),s*.2,-.11,0,q.mat.gold);t.rotation.y=Math.PI/2});
  if(A===4){addA(new THREE.BoxGeometry(.36,.07,.03),0,.02,.19,q.mat.gold.clone());const l=new THREE.MeshStandardMaterial({color:av.ac,metalness:.6,roughness:.1});[-1,1].forEach(s=>addA(new THREE.BoxGeometry(.14,.075,.02),s*.08,.02,.205,l))}
  if(A===5){addA(sqb(.43,.2,.41,.45),0,.15,0);addA(sqb(.44,.06,.42,.45),0,.07,0,q.mat.gold.clone());addA(new THREE.SphereGeometry(.07,12,10),0,.28,0)}
  if(A===6)for(let i=0;i<5;i++){const a=i/5*6.283;addA(new THREE.SphereGeometry(.035,8,6),.17+Math.cos(a)*.04,.13+Math.sin(a)*.04,.08)}
  if(A===7)addA(sqb(.415,.05,.395,.45),0,.12,0)}
function avPrevSVG(a){const hc=a.hc,sk=a.skin,st=a.hair,acc=a.acc,ac=a.ac,j=a.jersey||'#e03030';let back='',front='';
  const cap='<ellipse cx="60" cy="34" rx="25" ry="17" fill="'+hc+'"/>';
  if([1,3,5,6].includes(st))front+=cap;if(st===2)front+='<circle cx="60" cy="34" r="30" fill="'+hc+'"/>';if(st===4)front+='<ellipse cx="60" cy="30" rx="23" ry="10" fill="'+hc+'"/>';
  if(st===3)for(let i=0;i<9;i++)back+='<rect x="'+(37+i*5.5)+'" y="40" width="4" height="34" rx="2" fill="'+hc+'"/>';
  if(st===5)back+='<rect x="38" y="34" width="44" height="34" rx="10" fill="'+hc+'"/>';if(st===6)front+='<circle cx="60" cy="18" r="8" fill="'+hc+'"/>';
  if(st>=7)front+=cap;
  if(st===7)back+='<path d="M76 34 Q98 50 90 82 Q84 60 70 44Z" fill="'+hc+'"/>';
  if(st===8)back+='<path d="M34 44 Q20 64 28 86 Q36 66 40 48Z M86 44 Q100 64 92 86 Q84 66 80 48Z" fill="'+hc+'"/>';
  if(st===9)back+='<rect x="34" y="34" width="52" height="58" rx="14" fill="'+hc+'"/>';
  if(st===10)for(let i=0;i<11;i++)back+='<rect x="'+(34+i*4.9)+'" y="38" width="3.6" height="56" rx="1.8" fill="'+hc+'"/>';
  if(st===11)back+='<rect x="34" y="34" width="52" height="34" rx="12" fill="'+hc+'"/>';
  if(st===12)front+='<circle cx="60" cy="14" r="10" fill="'+hc+'"/><rect x="40" y="30" width="40" height="7" rx="3" fill="'+hc+'"/>';
  if(st===13)front+='<circle cx="45" cy="20" r="8" fill="'+hc+'"/><circle cx="75" cy="20" r="8" fill="'+hc+'"/>';
  if(st===14)for(let i=0;i<14;i++)back+='<circle cx="'+(36+(i%7)*8)+'" cy="'+(44+Math.floor(i/7)*16)+'" r="7" fill="'+hc+'"/>';
  let ax='';if(acc===1||acc===7)ax+='<rect x="35" y="'+(acc===1?36:32)+'" width="50" height="6" rx="3" fill="'+ac+'"/>';if(acc===2)ax+='<path d="M66 22 L80 14 L80 30Z M66 22 L52 14 L52 30Z" fill="'+ac+'"/><circle cx="66" cy="22" r="3" fill="'+ac+'"/>';
  if(acc===3)ax+='<circle cx="36" cy="58" r="3.5" fill="#ffd27a"/><circle cx="84" cy="58" r="3.5" fill="#ffd27a"/>';if(acc===4)ax+='<rect x="42" y="45" width="15" height="7" rx="2" fill="'+ac+'"/><rect x="63" y="45" width="15" height="7" rx="2" fill="'+ac+'"/><rect x="56" y="47" width="8" height="2" fill="#ffd27a"/>';
  if(acc===5)ax+='<path d="M35 40 Q60 0 85 40Z" fill="'+ac+'"/><rect x="34" y="36" width="52" height="8" rx="4" fill="#ffd27a"/><circle cx="60" cy="10" r="6" fill="'+ac+'"/>';if(acc===6)ax+='<circle cx="78" cy="34" r="6" fill="'+ac+'"/><circle cx="78" cy="34" r="2.5" fill="#ffd23a"/>';
  return '<svg viewBox="0 0 120 190" width="120" height="190">'+back+'<rect x="53" y="64" width="14" height="10" fill="'+sk+'"/><ellipse cx="60" cy="50" rx="23" ry="22" fill="'+sk+'"/>'+front+
    '<circle cx="52" cy="50" r="2.2" fill="#111"/><circle cx="68" cy="50" r="2.2" fill="#111"/><path d="M53 58 Q60 64 67 58" stroke="#111" stroke-width="2" fill="none" stroke-linecap="round"/>'+ax+
    '<rect x="34" y="72" width="52" height="50" rx="12" fill="'+j+'"/><text x="60" y="106" text-anchor="middle" font-size="20" font-weight="900" fill="#fff" stroke="#0007" stroke-width="1" font-family="Impact,sans-serif">'+a.num+'</text>'+
    '<rect x="24" y="76" width="11" height="40" rx="5" fill="'+sk+'"/><rect x="85" y="76" width="11" height="40" rx="5" fill="'+sk+'"/><rect x="36" y="120" width="48" height="22" rx="6" fill="'+a.short+'"/>'+
    '<rect x="40" y="140" width="13" height="34" rx="5" fill="'+sk+'"/><rect x="67" y="140" width="13" height="34" rx="5" fill="'+sk+'"/><rect x="36" y="172" width="20" height="9" rx="4" fill="'+a.shoe+'"/><rect x="64" y="172" width="20" height="9" rx="4" fill="'+a.shoe+'"/></svg>'}
prevAv=function(){$('avp').innerHTML='<div class="avsvg">'+avPrevSVG(myAv())+'</div>'};
renderAv=function(){const a=myAv(),box=$('avo');box.textContent='';
  const set2=o=>{ECO.av=Object.assign({},myAv(),o);ecoSave();renderAv()};
  const row=(lab,list,isOn,pick,isText)=>{const d=document.createElement('div');d.className='avr';const l=document.createElement('span');l.textContent=lab;d.append(l);const w=document.createElement('div');w.className='avw';
    list.forEach((v,i)=>{const b=document.createElement('button');b.className='avc'+(isText?' txt':' swc')+(isOn(v,i)?' on':'');if(isText)b.textContent=v;else{b.style.background=v||'linear-gradient(135deg,#e03030,#2a55d0)';b.title=v||'team color'}b.onclick=()=>pick(v,i);w.append(b)});d.append(w);box.append(d)};
  row('Skin tone',AVO.skin,v=>a.skin===v,v=>set2({skin:v}));
  row('Hair',HAIRN,(v,i)=>a.hair===i,(v,i)=>set2({hair:i}),1);
  row('Hair color',AVO.hc,v=>a.hc===v,v=>set2({hc:v}));
  row('Accessory',ACCN,(v,i)=>a.acc===i,(v,i)=>set2({acc:i}),1);
  if(a.acc)row('Accessory color',AVO.ac,v=>a.ac===v,v=>set2({ac:v}));
  row('Jersey',AVO.jersey,v=>a.jersey===v,v=>set2({jersey:v}));row('Shorts',AVO.short,v=>a.short===v,v=>set2({short:v}));row('Shoes',AVO.shoe,v=>a.shoe===v,v=>set2({shoe:v}));
  const n=document.createElement('div');n.className='avr';n.innerHTML='<span>Number</span>';const i=document.createElement('input');i.maxLength=2;i.value=a.num;i.oninput=()=>{ECO.av=Object.assign({},myAv(),{num:i.value});ecoSave();prevAv()};n.append(i);box.append(n);prevAv();
  try{P.forEach((q,k)=>{if(q&&k===0&&q.mat)applyAv(q,myAv())})}catch(e){}};
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#avs .card{width:min(96vw,980px)}#avs .card>div#avp{float:none}
#avs #avp{display:flex;justify-content:center}.avsvg{width:150px;height:200px;border-radius:20px;background:radial-gradient(circle at 50% 35%,#3a2a66,#140e26);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px #ffffff1a,0 10px 30px #0008}
#avo .avr{align-items:flex-start}#avo .avr>span{padding-top:8px;flex:none}
#avo .avc{height:auto!important;min-height:34px;box-sizing:border-box;margin:0!important;line-height:1.15!important;white-space:nowrap;cursor:pointer;transition:transform .12s}
#avo .avc.swc{width:34px;min-width:34px;padding:0!important;border-radius:9px}
#avo .avc.txt{padding:8px 13px!important;font-size:12px!important;letter-spacing:.6px!important;width:auto!important;max-width:none!important;overflow:visible!important}
#avo .avc:hover{transform:translateY(-2px)}`}));

// ---------- RANKED ----------
const RANKS=[[0,'Bronze','#d08a4a','🥉'],[900,'Silver','#c9d2e3','🥈'],[1100,'Gold','#ffd23a','🥇'],[1300,'Platinum','#5ee0d0','💠'],[1500,'Diamond','#7ab8ff','💎'],[1700,'Champion','#ff5a7a','🏆'],[1900,'Legend','#ff9a2a','👑']];
function rankOf(e){e=+e||0;let r=RANKS[0];RANKS.forEach(x=>{if(e>=x[0])r=x});return r}
function myRk(){if(!ECO.rk||typeof ECO.rk.e!=='number')ECO.rk={e:1000,w:0,l:0,pk:1000,n:0};return ECO.rk}
function rkChip(e,w,l){const r=rankOf(e);return '<span class="rkchip" style="--rc:'+r[2]+'">'+r[3]+' '+r[1]+' · '+(e|0)+' ELO'+(w!=null?' · '+(w|0)+'W '+(l|0)+'L':'')+'</span>'}
let RKQ=false,RKM=null;
function pickOpp(me,now){const cand=waiting().filter(e=>e.k!==uid&&!(dodge[e.k]>now)&&e.v.t<me.t&&(TESTB?e.v.inv==='TEST':!e.v.inv)&&!!e.v.rk===!!me.rk);if(!me.rk)return cand[0]||null;
  const win=v=>Math.min(900,120+Math.max(0,nowS()-v.t)/1000*25);let best=null,bd=1e9;
  cand.forEach(e=>{const d=Math.abs((+e.v.elo||1000)-(+me.elo||1000));if(d<=Math.max(win(me),win(e.v))&&d<bd){bd=d;best=e}});return best}
function rkJoin(h,g){if(!RKQ||curInv||!uid)return;const opp=uid===h?g:h,ov=QS&&QS.child(opp).val();RKM={opp,oe:ov&&+ov.elo||0,me:myRk().e};
  if(!RKM.oe&&db)db.doc('leaderboard/'+opp).get().then(s=>{if(RKM&&RKM.opp===opp)RKM.oe=(s.exists&&+s.data().elo)||1000}).catch(()=>{if(RKM&&RKM.opp===opp)RKM.oe=1000})}
function rkDelta(me,oe,won,n){const ex=1/(1+Math.pow(10,((oe||1000)-me)/400)),K=n<5?48:me>=1800?24:32;let d=Math.round(K*((won?1:0)-ex));if(won)d=Math.max(5,d);else d=Math.min(-5,d);return d}
function rkPush(){const R0=myRk();if(!db||!uid||!prof||prof.pending)return;db.doc('leaderboard/'+uid).set({elo:R0.e,rw:R0.w,rl:R0.l,id:prof.id,name:prof.name},{merge:true}).catch(e=>console.warn('ranked save',e))}
function rkApply(d,won){const R0=myRk(),before=rankOf(R0.e);R0.e=Math.max(100,R0.e+d);R0.n++;if(won)R0.w++;else R0.l++;R0.pk=Math.max(R0.pk||0,R0.e);delete R0.pend;const after=rankOf(R0.e);ecoSave(1);rkPush();
  if(after[0]!==before[0])setTimeout(()=>rankPop(after,after[0]>before[0]),900);return R0}
function rankPop(r,up){const d=document.createElement('div');d.className='rkpop'+(up?'':' down');d.style.setProperty('--rc',r[2]);d.innerHTML='<div><small>'+(up?'RANK UP':'RANK DOWN')+'</small><i>'+r[3]+'</i><b>'+r[1]+'</b></div>';document.body.append(d);
  try{const A=mkAud();if(A){(up?[72,76,79,84]:[72,68,65]).forEach((m,i)=>aTone(A,mid(m),i*.12,.5,'triangle',.08))}}catch(e){}setTimeout(()=>d.remove(),3200)}
// quitting a ranked match mid-game counts as a loss (stored before the game starts, cleared when it ends normally)
setInterval(()=>{try{const R0=ECO.rk;if(prof&&R0&&R0.pend&&!running&&!NET&&!JN){const d=R0.pend.d;rkApply(d,false);toast('You left a ranked game: '+d+' ELO')}}catch(e){}},5000);
// match history (last 20 games)
function mhAdd(o){ECO.mh=Array.isArray(ECO.mh)?ECO.mh:[];ECO.mh.unshift(o);if(ECO.mh.length>20)ECO.mh.length=20}
function mhHTML(){const L=Array.isArray(ECO.mh)?ECO.mh:[];if(!L.length)return '<p class="help">No games yet. Play a match and it shows up here.</p>';
  return L.map(m=>'<div class="mhr '+(m.w?'w':'l')+'"><b>'+(m.w?'W':'L')+'</b><span>'+(m.rk?'🏆 ':m.on?'🌐 ':'🤖 ')+String(m.o||'?').replace(/[<>&]/g,'')+'</span><em>'+String(m.s||'').replace(/[<>&]/g,'')+'</em>'+(m.rk?'<i class="'+(m.d>=0?'up':'dn')+'">'+(m.d>=0?'+':'')+m.d+'</i>':'<i></i>')+'<small>'+new Date(m.t).toLocaleDateString(undefined,{month:'short',day:'numeric'})+'</small></div>').join('')}
// hook the end of every game: ranked ELO, history, winter frost
const _endGame0=endGame;
endGame=function(w,msg,neutral){if(!running)return _endGame0(w,msg,neutral);
  const net=!!NET,rk=(RKM&&NET&&NET.opp===RKM.opp)?RKM:null,o=OPP,sc=$('s0').textContent+' : '+$('s1').textContent;
  _endGame0(w,msg,neutral);try{stFlush()}catch(e){}
  if(neutral){if(rk){const R0=myRk();delete R0.pend;ecoSave(1)}RKM=null;return}
  let d=0;if(rk){const R0=myRk();d=rkDelta(R0.e,rk.oe,!!w,R0.n);rkApply(d,!!w);const r=rankOf(R0.e);$('psub').innerHTML+='<br><span class="rkres '+(d>=0?'up':'dn')+'">'+(d>=0?'+':'')+d+' ELO</span> '+rkChip(R0.e)}
  mhAdd({o,w:!!w,s:sc,rk:!!rk,on:net,d,t:Date.now()});RKM=null;
  try{if(typeof frostGame==='function')frostGame(!!w,net,!!rk)}catch(e){}ecoSave(1)};
const _beginNet0=beginNet;
beginNet=function(){_beginNet0();if(RKM&&NET&&NET.opp===RKM.opp){const R0=myRk();R0.pend={d:rkDelta(R0.e,RKM.oe,false,R0.n),opp:RKM.opp,t:Date.now()};ecoSave(1);setTimeout(()=>say('🏆 Ranked match · '+rankOf(R0.e)[1]+' '+R0.e+' vs '+(RKM?RKM.oe||'?':'?')),1200)}};
// menu: ranked button, leaderboard tab, rank on the menu
$('online').insertAdjacentHTML('afterend','<button id="rankb">🏆 Play ranked</button>');
const _onlineClick=$('online').onclick;
$('online').onclick=()=>{RKQ=false;_onlineClick()};
$('rankb').onclick=()=>{if(!prof||prof.pending){toast('Log in to play ranked');return}RKQ=true;_onlineClick();rkQText()};
function rkQText(){if(!RKQ||!inQ)return;const R0=myRk(),me=QS&&QS.child(uid).val(),wt=me&&typeof me.t==='number'?Math.max(0,nowS()-me.t)/1000:0,r=rankOf(R0.e);
  $('qt').innerHTML='🏆 <b>Ranked</b> · '+r[3]+' '+r[1]+' '+R0.e+' ELO · searching ±'+Math.round(Math.min(900,120+wt*25))}
setInterval(rkQText,1000);
$('lbt').insertAdjacentHTML('afterbegin','<button data-s="elo">🏆 Ranked</button>');
document.querySelectorAll('#lbt button').forEach(b=>b.onclick=()=>{lbs=b.dataset.s;loadLB()});
function whoLine(){if(!prof)return;const R0=myRk();$('who').innerHTML='#'+prof.id+'  '+String(prof.name).replace(/[<>&]/g,'')+'  '+rkChip(R0.e,R0.w,R0.l)}
setInterval(()=>{if(prof&&!$('menu').classList.contains('hide'))whoLine()},1500);
// stats screen: match history
$('statp').querySelector('.card').insertBefore(Object.assign(document.createElement('div'),{id:'mhw',innerHTML:'<h3>Recent games</h3><div id="mhl"></div>'}),$('back'));
{const _st=$('stats').onclick;$('stats').onclick=()=>{_st();const R0=myRk();$('mhl').innerHTML='<div class="mhrk">'+rkChip(R0.e,R0.w,R0.l)+' <small>peak '+(R0.pk||R0.e)+'</small></div>'+mhHTML()}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.rkchip{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:.5px;color:var(--rc);background:color-mix(in srgb,var(--rc) 14%,#0000);border:1px solid color-mix(in srgb,var(--rc) 55%,#0000);white-space:nowrap;vertical-align:middle}
#rankb{background:linear-gradient(90deg,#ffb300,#ff5a2a)!important;color:#1b0f00!important;font-weight:900!important;box-shadow:0 0 22px #ff8a0055}
#menu .card>#rankb{grid-column:span 2;order:1;padding:26px 14px!important;font-size:20px!important;letter-spacing:3px}#menu .card>#wintb{grid-column:span 2;order:2;padding:16px 14px!important;font-size:19px!important;letter-spacing:2px}#menu .card>#bot{order:2}
.rkres{font-weight:900;font-size:18px}.rkres.up{color:#3dff7a}.rkres.dn{color:#ff5a5a}
.rkpop{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;pointer-events:none;background:radial-gradient(circle,color-mix(in srgb,var(--rc) 30%,#0000),#000a 70%);animation:rkf 3.2s ease forwards}
.rkpop div{text-align:center;animation:rkz .6s cubic-bezier(.2,1.6,.4,1) both}.rkpop small{display:block;letter-spacing:8px;color:#fff;font-weight:900}.rkpop i{display:block;font-style:normal;font-size:120px;filter:drop-shadow(0 0 30px var(--rc))}.rkpop b{font:900 64px Oswald,Impact,sans-serif;color:var(--rc);text-shadow:0 0 30px var(--rc);letter-spacing:4px}
.rkpop.down{filter:saturate(.5)}@keyframes rkz{from{transform:scale(.2) rotate(-12deg);opacity:0}}@keyframes rkf{0%,80%{opacity:1}100%{opacity:0}}
#mhw{text-align:left}#mhw h3{margin:6px 0}#mhl{display:flex;flex-direction:column;gap:5px;max-height:34vh;overflow:auto}.mhrk{margin-bottom:6px}.mhrk small{color:#99a}
.mhr{display:grid;grid-template-columns:28px 1fr auto 52px 54px;gap:8px;align-items:center;background:#0d0d12;border-radius:9px;padding:7px 10px;font-size:13px;border-left:3px solid #ff5a5a}.mhr.w{border-left-color:#3dff7a}
.mhr b{font-weight:900}.mhr.w b{color:#3dff7a}.mhr.l b{color:#ff5a5a}.mhr span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mhr em{font-style:normal;color:#ccd}.mhr i{font-style:normal;font-weight:800;text-align:right}.mhr i.up{color:#3dff7a}.mhr i.dn{color:#ff5a5a}.mhr small{color:#778;text-align:right}`}));

// ===== ❄ WINTER 2026: THE GLACIER =====
// Not a pass: a frozen cave wall. Earn Frost by playing, chip blocks of ice open, break through toward the Heart of the Glacier.
const WEND=new Date(2027,0,8).getTime(),WON=()=>Date.now()<WEND;
function scareOn(){try{return localStorage.getItem('hoops.scare')!=='0'}catch(e){return true}}
Object.assign(EFFS,{snowmen:['Snowman Uprising',0,'❄ Winter · Cutscene · they look friendly…'],avalanche:['Avalanche',0,'❄ Winter · Cutscene · something lives in the snow'],krampus:['Krampus Night',0,'❄ Winter · Cutscene · lights out'],borealis:['Aurora Borealis',0,'❄ Winter · Cutscene · northern lights and a surprise']});
Object.assign(TITLES,{t_snowday:['Snow Day ’26',0],t_frostborn:['Frostborn',0],t_yeti:['Yeti Survivor',0],t_krampus:['On Krampus’ List',0],t_glacier:['Heart of the Glacier',0]});
Object.assign(SKNS,{candycane:['Candy Cane',0,'#fff6f6','#e0202a'],snowglobe:['Snow Globe',0,'#dff4ff','#5aa8ff'],coal:['Lump of Coal',0,'#1a1614','#ff6a1a']});
const WLOCK='❄ Winter 2026 exclusive · crack it out of The Glacier';
['snowmen','avalanche','krampus','borealis','t_snowday','t_frostborn','t_yeti','t_krampus','t_glacier','candycane','snowglobe','coal'].forEach(id=>META[id]={lock:WLOCK,winter:1});
Object.assign(FXS,{snowmen:{c:[0xffffff,0xcfe8ff,0xff3030],s:5,up:6,g:3,life:1.8,sz:.18},avalanche:{c:[0xffffff,0xdff0ff,0x9ac8ff],s:7,up:8,g:4,life:2,sz:.22},krampus:{c:[0x220000,0xff1a1a,0xffd23a],s:5,up:6,g:3,life:1.8,sz:.17},borealis:{c:[0x6affc8,0x7ab8ff,0xc89aff,0xffffff],s:6,up:9,g:-1,life:2.4,sz:.18}});
Object.assign(CUTDUR,{snowmen:8.5,avalanche:10,krampus:10.5,borealis:11});
function wTitle(txt,stops,glow,stroke,font){return g=>{g.save();g.font=font||'900 34px Impact,system-ui,sans-serif';const gr=g.createLinearGradient(0,12,0,56);stops.forEach((c,i)=>gr.addColorStop(i/(stops.length-1),c));
  for(const b of[30,12]){g.shadowColor=glow;g.shadowBlur=b;g.fillStyle=gr;g.fillText(txt,160,34)}g.shadowBlur=0;g.lineWidth=4;g.strokeStyle=stroke;g.strokeText(txt,160,34);g.fillStyle=gr;g.fillText(txt,160,34);g.restore()}}
Object.assign(TSTY,{t_snowday:wTitle('❄ SNOW DAY ’26 ❄',['#ffffff','#bfe8ff','#6ab8ff'],'#7fd0ff','#0a2a4a'),t_frostborn:wTitle('✧ FROSTBORN ✧',['#f0fbff','#8fe0ff','#3a7aff'],'#5ad0ff','#04203a'),
  t_yeti:wTitle('YETI SURVIVOR',['#ffffff','#d8e4ee','#7a8ea8'],'#bfe8ff','#1a2430'),t_krampus:wTitle('☠ KRAMPUS’ LIST ☠',['#ffb0a0','#ff2a2a','#5a0000'],'#ff0000','#120000'),
  t_glacier:wTitle('💠 HEART OF THE GLACIER 💠',['#ffffff','#9ff0ff','#4a8cff','#b070ff'],'#6ae0ff','#06183a','900 26px Impact,system-ui,sans-serif')});
// ---------- Frost ----------
function wx(){if(!ECO.wx||typeof ECO.wx!=='object')ECO.wx={f:0,sp:{},done:[],d:''};const w=ECO.wx;if(typeof w.f!=='number')w.f=0;w.sp=w.sp||{};w.done=Array.isArray(w.done)?w.done:[];return w}
const FROSTK={made:2,perfects:3,blocks:3,ankles:4};
const _coin1=coin;coin=function(k){_coin1(k);if(WON()&&FROSTK[k])frostAdd(FROSTK[k])};
$('hud').insertAdjacentHTML('beforeend','<div id="frostc">❄ <b>0</b></div>');
function frostAdd(n){const w=wx();w.f+=n;const e=$('frostc');if(!e)return;e.style.display=WON()?'':'none';e.querySelector('b').textContent=w.f;const s=document.createElement('span');s.className='fgain';s.textContent='+'+n;e.append(s);setTimeout(()=>s.remove(),1100);glDot()}
function frostGame(win,net,rk){if(!WON()||!prof)return;let n=win?(rk?35:net?25:15):(net?6:3);const w=wx(),today=new Date().toDateString();if(w.d!==today){w.d=today;n+=30;setTimeout(()=>toast('❄ First game today: +30 Frost'),1600)}frostAdd(n)}
setInterval(()=>{const e=$('frostc');if(e){e.style.display=WON()&&prof?'':'none';e.querySelector('b').textContent=wx().f}},2000);
// ---------- jumpscares ----------
function wFur(g,cx,cy,rx,ry,n,col){for(let i=0;i<n;i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random()),x=cx+Math.cos(a)*r*rx,y=cy+Math.sin(a)*r*ry,l=14+Math.random()*30,an=a+(Math.random()-.5)*.9+.4;g.strokeStyle=col(Math.random());g.lineWidth=1.5+Math.random()*3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(an)*l,y+Math.sin(an)*l);g.stroke()}}
function wTeeth(g,cx,cy,rx,ry,n,top,len,col){for(let i=0;i<n;i++){const u=(i+.5)/n,a=Math.PI*(top?1+u:u),x=cx+Math.cos(a)*rx*.92,y=cy+Math.sin(a)*ry*.92,L=len*(.6+.5*Math.sin(u*Math.PI))*(i===1||i===n-2?1.6:1),w=rx*2/n*.42,dir=top?1:-1;
  const gr=g.createLinearGradient(x,y,x,y+dir*L);gr.addColorStop(0,col[0]);gr.addColorStop(1,col[1]);g.fillStyle=gr;g.beginPath();g.moveTo(x-w,y-dir*4);g.lineTo(x+w,y-dir*4);g.lineTo(x+(Math.random()-.5)*4,y+dir*L);g.closePath();g.fill()}}
function wEye(g,x,y,rx,ry,rot,c1,c2,pupil){g.save();g.shadowColor=c2;g.shadowBlur=70;g.fillStyle=c1;g.beginPath();g.ellipse(x,y,rx,ry,rot,0,6.283);g.fill();g.shadowBlur=25;g.fill();g.restore();g.fillStyle=pupil||'#000';g.beginPath();g.ellipse(x,y,rx*.22,ry*.85,0,0,6.283);g.fill()}
const FACEF={
  yeti(g){g.fillStyle='#000';g.fillRect(0,0,640,640);const cx=320,cy=320;wFur(g,cx,cy,320,330,2600,r=>{const s=170+r*80|0;return'rgba('+(s-12)+','+s+','+(s+10)+','+(.55+r*.45)+')'});
    const fp=g.createRadialGradient(cx,cy+30,30,cx,cy+30,230);fp.addColorStop(0,'#4a5464');fp.addColorStop(.7,'#2c333e');fp.addColorStop(1,'rgba(40,46,58,0)');g.fillStyle=fp;g.beginPath();g.ellipse(cx,cy+40,190,220,0,0,6.283);g.fill();
    g.fillStyle='#e8edf2';[-1,1].forEach(s=>{g.beginPath();g.moveTo(cx+s*20,cy-60);g.quadraticCurveTo(cx+s*110,cy-140,cx+s*190,cy-90);g.lineTo(cx+s*170,cy-62);g.quadraticCurveTo(cx+s*100,cy-90,cx+s*30,cy-30);g.fill()});
    wEye(g,cx-92,cy-40,36,22,.3,'#c8fbff','#3ae0ff','#001018');wEye(g,cx+92,cy-40,36,22,-.3,'#c8fbff','#3ae0ff','#001018');
    g.fillStyle='#1a1c22';g.beginPath();g.ellipse(cx-18,cy+30,12,8,.3,0,6.283);g.ellipse(cx+18,cy+30,12,8,-.3,0,6.283);g.fill();
    const mg=g.createRadialGradient(cx,cy+170,10,cx,cy+170,170);mg.addColorStop(0,'#000');mg.addColorStop(.6,'#3a0008');mg.addColorStop(1,'#7a1020');g.fillStyle=mg;g.beginPath();g.ellipse(cx,cy+165,165,115,0,0,6.283);g.fill();
    wTeeth(g,cx,cy+165,165,115,11,1,70,['#fffdf0','#d8d0b0']);wTeeth(g,cx,cy+165,165,115,10,0,60,['#fffdf0','#cfc6a2']);
    g.strokeStyle='rgba(220,240,255,.5)';g.lineWidth=3;for(let i=0;i<5;i++){const x=cx-110+i*55;g.beginPath();g.moveTo(x,cy+200);g.quadraticCurveTo(x+6,cy+260,x-4,cy+310+Math.random()*40);g.stroke()}},
  krampus(g){g.fillStyle='#000';g.fillRect(0,0,640,640);const cx=320,cy=350;
    [-1,1].forEach(s=>{const gr=g.createLinearGradient(cx,cy-120,cx+s*300,cy-300);gr.addColorStop(0,'#2a1e14');gr.addColorStop(1,'#a8946c');g.fillStyle=gr;g.beginPath();g.moveTo(cx+s*60,cy-150);g.bezierCurveTo(cx+s*200,cy-260,cx+s*330,cy-210,cx+s*300,cy-40);g.bezierCurveTo(cx+s*285,cy-170,cx+s*190,cy-190,cx+s*110,cy-110);g.closePath();g.fill();
      g.strokeStyle='rgba(20,12,6,.7)';g.lineWidth=4;for(let i=1;i<9;i++){const u=i/9;g.beginPath();const x=cx+s*(80+u*220),y=cy-150-Math.sin(u*Math.PI)*110+u*40;g.moveTo(x-s*14,y-18);g.lineTo(x+s*10,y+22);g.stroke()}});
    wFur(g,cx,cy,250,290,2400,r=>{const s=12+r*40|0;return'rgba('+(s+14)+','+(s+4)+','+s+','+(.6+r*.4)+')'});
    g.fillStyle='#1a0f0a';g.beginPath();g.ellipse(cx,cy+40,120,170,0,0,6.283);g.fill();
    wEye(g,cx-80,cy-60,40,13,.35,'#ffdd55','#ff2200','#300');wEye(g,cx+80,cy-60,40,13,-.35,'#ffdd55','#ff2200','#300');
    g.fillStyle='#000';g.beginPath();g.ellipse(cx-22,cy+60,11,16,.2,0,6.283);g.ellipse(cx+22,cy+60,11,16,-.2,0,6.283);g.fill();
    g.fillStyle='#200004';g.beginPath();g.ellipse(cx,cy+165,140,70,0,0,6.283);g.fill();wTeeth(g,cx,cy+165,140,70,9,1,45,['#d8cfa0','#6a5a30']);wTeeth(g,cx,cy+165,140,70,8,0,40,['#d8cfa0','#6a5a30']);
    const tg=g.createLinearGradient(cx,cy+180,cx,640);tg.addColorStop(0,'#d0103a');tg.addColorStop(1,'#5a0010');g.fillStyle=tg;g.beginPath();g.moveTo(cx-38,cy+175);g.bezierCurveTo(cx-60,cy+260,cx+50,cy+300,cx+10,640);g.lineTo(cx+70,640);g.bezierCurveTo(cx+90,cy+290,cx+10,cy+250,cx+38,cy+175);g.fill()},
  snow(g){g.fillStyle='#000';g.fillRect(0,0,640,640);const cx=320,cy=330,hg=g.createRadialGradient(cx-80,cy-100,40,cx,cy,330);hg.addColorStop(0,'#ffffff');hg.addColorStop(.7,'#c9d6e6');hg.addColorStop(1,'#5a6a80');g.fillStyle=hg;g.beginPath();g.arc(cx,cy,300,0,6.283);g.fill();
    g.strokeStyle='rgba(60,70,90,.55)';g.lineWidth=3;for(let i=0;i<7;i++){let x=cx+(Math.random()-.5)*400,y=cy+(Math.random()-.5)*400;g.beginPath();g.moveTo(x,y);for(let k=0;k<6;k++){x+=(Math.random()-.5)*70;y+=(Math.random()-.5)*70;g.lineTo(x,y)}g.stroke()}
    [-1,1].forEach(s=>{g.fillStyle='#050505';g.beginPath();g.ellipse(cx+s*100,cy-70,52,58,0,0,6.283);g.fill();wEye(g,cx+s*100,cy-70,16,16,0,'#ff5040','#ff0000','#200');g.strokeStyle='rgba(10,10,10,.8)';g.lineWidth=5;g.beginPath();g.moveTo(cx+s*100,cy-12);g.quadraticCurveTo(cx+s*106,cy+40,cx+s*96,cy+80);g.stroke()});
    const cg=g.createLinearGradient(cx-40,cy,cx+40,cy+20);cg.addColorStop(0,'#ff8a1a');cg.addColorStop(1,'#c04a00');g.fillStyle=cg;g.beginPath();g.moveTo(cx-48,cy-6);g.lineTo(cx+48,cy-6);g.lineTo(cx+6,cy+170);g.closePath();g.fill();
    g.strokeStyle='rgba(90,40,0,.5)';g.lineWidth=3;for(let i=1;i<6;i++){const y=cy+i*36;g.beginPath();g.moveTo(cx-40+i*8,y);g.lineTo(cx+30-i*6,y+6);g.stroke()}
    for(let i=0;i<13;i++){const u=i/12,x=cx-210+u*420,y=cy+95+Math.sin(u*Math.PI)*75;g.fillStyle='#0a0a0a';g.beginPath();g.ellipse(x,y,20,24,Math.random(),0,6.283);g.fill();g.fillStyle='rgba(255,40,20,.8)';g.beginPath();g.arc(x+3,y-3,4,0,6.283);g.fill()}}};
function wScream(A,kind){const lo=kind==='yeti'?.55:kind==='krampus'?.8:1;aTone(A,60,0,.7,'sine',.7,28);aNoise(A,0,1.1,.5,3000*lo,500,'bandpass');
  [[900,300,'sawtooth',.22],[1260,520,'square',.1],[640,1600,'sawtooth',.18],[420,180,'sawtooth',.2]].forEach(([a,b,ty,v])=>aTone(A,a*lo,0,1,ty,v,b*lo))}
function wScare(kind){if(!scareOn()){flashScreen('th');SHK=Math.max(SHK,.5);return}
  const d=document.createElement('div');d.className='jscare';const c=document.createElement('canvas');c.width=c.height=640;(FACEF[kind]||FACEF.yeti)(c.getContext('2d'));d.append(c);document.body.append(d);
  SHK=Math.max(SHK,1.3);try{const A=mkAud();if(A)wScream(A,kind)}catch(e){}setTimeout(()=>d.classList.add('out'),900);setTimeout(()=>d.remove(),1400)}
// ---------- shared cutscene helpers ----------
let WDOT=null,WCLOUD=null;
function wDot(){return WDOT||(WDOT=gradTex([[0,'rgba(255,255,255,1)'],[.3,'rgba(255,255,255,.6)'],[1,'rgba(255,255,255,0)']],64))}
function wCloud(){if(WCLOUD)return WCLOUD;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');for(let i=0;i<14;i++){const x=34+Math.random()*60,y=34+Math.random()*60,r=18+Math.random()*26,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128)}return WCLOUD=new THREE.CanvasTexture(c)}
function wInit(C,dur){C.dur=dur;C.tx=[];C.dom=[];C.fog0=[S.fog.color.getHex(),S.fog.near,S.fog.far];[ARENA,CITY].forEach(o=>{if(o)o.visible=false});if(SKY)SKY.visible=true;
  C.onEnd=()=>{audEnd(C.aud);S.fog.color.setHex(C.fog0[0]);S.fog.near=C.fog0[1];S.fog.far=C.fog0[2];C.tx.forEach(x=>{try{x.dispose()}catch(e){}});C.dom.forEach(e=>e.remove());P.forEach(q=>{if(q&&q.g)q.g.visible=true});if(C.extra)try{C.extra()}catch(e){}}}
function wCam(C,pose){C.camFn=(dt,p)=>{const f=C.camFn;C.camFn=null;if(p)camUpdate(p,dt);C.camFn=f;C.p0=C.p0||V3(0,0,0);C.q0=C.q0||new THREE.Quaternion();C.p0.copy(CAM.position);C.q0.copy(CAM.quaternion);
  const o=pose(C.t);C.dc=C.dc||new THREE.PerspectiveCamera();C.dc.position.set(o[0],o[1],o[2]);C.dc.lookAt(o[3],o[4],o[5]);const w=o[7];
  CAM.position.lerpVectors(C.p0,C.dc.position,w);CAM.quaternion.copy(C.q0).slerp(C.dc.quaternion,w);
  if(SHK>.002&&w>0){CAM.position.add(V3((Math.random()-.5)*SHK*w,(Math.random()-.5)*SHK*w,(Math.random()-.5)*SHK*w));SHK*=.93}
  const fv=lp(CAM.fov,o[6],w);if(Math.abs(fv-CAM.fov)>.01){CAM.fov=fv;CAM.updateProjectionMatrix()}P.forEach(q=>{if(q&&q.g)q.g.visible=w<.5})}}
const wBl=(t,a,b,ia,ob)=>sm(cl((t-a)/(ia||.9),0,1))*(1-sm(cl((t-b)/(ob||1.1),0,1)));
const easeB=u=>{u=cl(u,0,1);const c=1.70158;return 1+(c+1)*Math.pow(u-1,3)+c*Math.pow(u-1,2)};
function wSnow(C,n,R,H0,size){const g=new THREE.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=(Math.random()-.5)*R*2;a[i*3+1]=Math.random()*H0;a[i*3+2]=H.z+(Math.random()-.5)*R*2+R*.3}
  g.setAttribute('position',new THREE.BufferAttribute(a,3));const p=new THREE.Points(g,new THREE.PointsMaterial({size:size||.13,map:wDot(),transparent:true,opacity:0,depthWrite:false}));p.frustumCulled=false;C.g.add(p);
  p.userData={H0,R,ph:Array.from({length:n},()=>Math.random()*6.28),sp:Array.from({length:n},()=>.8+Math.random()*1.4)};return p}
function wSnowTick(p,dt,t,wind,speed){const a=p.geometry.attributes.position.array,u=p.userData,k=speed||1;for(let i=0;i<u.sp.length;i++){a[i*3+1]-=u.sp[i]*dt*k;a[i*3]+=(Math.sin(t*1.3+u.ph[i])*.4+(wind||0))*dt;if(a[i*3+1]<0){a[i*3+1]=u.H0;a[i*3]=(Math.random()-.5)*u.R*2}}p.geometry.attributes.position.needsUpdate=true}
const WC=new THREE.Color();
function wPool(C,n,size,add,map){const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3).fill(-99),3));ge.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3),3));
  const p=new THREE.Points(ge,new THREE.PointsMaterial({size,map:map||wDot(),vertexColors:true,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending}));p.frustumCulled=false;C.g.add(p);
  const v=Array.from({length:n},()=>({l:0,x:0,y:-99,z:0}));let I=0;
  return{p,emit(x,y,z,vx,vy,vz,life,hex){const q=v[I];I=(I+1)%n;WC.setHex(hex);Object.assign(q,{x,y,z,vx,vy,vz,l:1,ml:life,r:WC.r,g:WC.g,b:WC.b})},
    burst(x,y,z,cnt,spd,up,life,cols,spread){for(let k=0;k<cnt;k++){const a=Math.random()*6.283,e=spd*(.3+Math.random()*.7);this.emit(x+(Math.random()-.5)*(spread||0),y+(Math.random()-.5)*(spread||0)*.5,z+(Math.random()-.5)*(spread||0),Math.cos(a)*e,up*(.4+Math.random()*.9),Math.sin(a)*e,life*(.6+Math.random()*.6),cols[k%cols.length])}},
    tick(dt,gr,drag){const pa=ge.attributes.position.array,ca=ge.attributes.color.array,d=Math.exp(-dt*(drag||0));for(let i=0;i<n;i++){const q=v[i];if(q.l>0){q.l-=dt/q.ml;q.vy-=(gr||0)*dt;q.vx*=d;q.vy*=d;q.vz*=d;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt}
      const b=add?Math.max(0,q.l):1;pa[i*3]=q.x;pa[i*3+1]=q.l>0?q.y:-99;pa[i*3+2]=q.z;ca[i*3]=(q.r||0)*b;ca[i*3+1]=(q.g||0)*b;ca[i*3+2]=(q.b||0)*b}ge.attributes.position.needsUpdate=true;ge.attributes.color.needsUpdate=true}}}
function wOverlay(C,css){const d=document.createElement('div');d.className='wov';if(css)d.style.cssText+=css;document.body.append(d);C.dom.push(d);return d}
const WFX={};

// ---------- ⛄ SNOWMAN UPRISING ----------
function mkSnowman(){const g=new THREE.Group(),sn=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.95,emissive:0x2a3a55,emissiveIntensity:.18}),coal=new THREE.MeshStandardMaterial({color:0x111111,roughness:.6,emissive:0xff1010,emissiveIntensity:0}),
    car=new THREE.MeshStandardMaterial({color:0xff7a1a,roughness:.6}),stick=new THREE.MeshStandardMaterial({color:0x5a3a1a,roughness:.9}),scarf=new THREE.MeshStandardMaterial({color:[0xe02a2a,0x2a7ae0,0x2ac07a,0xffc23a][Math.random()*4|0],roughness:.8}),hat=new THREE.MeshStandardMaterial({color:0x151515,roughness:.5});
  const add=(geo,mat,par,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;par.add(m);return m};
  add(new THREE.SphereGeometry(.6,20,16),sn,g,0,.6,0);const mid2=add(new THREE.SphereGeometry(.45,20,16),sn,g,0,1.42,0);
  const head=new THREE.Group();head.position.y=2.08;g.add(head);add(new THREE.SphereGeometry(.33,20,16),sn,head,0,0,0);
  [-.12,.12].forEach(x=>add(new THREE.SphereGeometry(.05,10,8),coal,head,x,.08,.29));const n=add(new THREE.ConeGeometry(.06,.36,10),car,head,0,0,.46);n.rotation.x=Math.PI/2;
  for(let i=0;i<6;i++){const x=(i-2.5)*.07,y=-.14+Math.pow((i-2.5)/2.5,2)*.05;add(new THREE.SphereGeometry(.026,8,6),coal,head,x,y,Math.sqrt(Math.max(0,.105-x*x-y*y)))}
  for(let i=0;i<3;i++)add(new THREE.SphereGeometry(.045,8,6),coal,g,0,1.62-i*.2,.42-Math.abs(i-1)*.02);
  add(new THREE.CylinderGeometry(.32,.32,.03,20),hat,head,0,.27,0);add(new THREE.CylinderGeometry(.2,.21,.32,20),hat,head,0,.43,0);
  const sc=add(new THREE.TorusGeometry(.33,.07,8,20),scarf,g,0,1.82,0);sc.rotation.x=Math.PI/2;add(new THREE.BoxGeometry(.12,.4,.05),scarf,g,.18,1.62,.38).rotation.z=.2;
  const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.38,1.55,0);g.add(a);const c=add(new THREE.CylinderGeometry(.025,.035,.95,6),stick,a,s*.42,.18,0);c.rotation.z=-s*1.15;
    const f=add(new THREE.CylinderGeometry(.015,.02,.25,5),stick,a,s*.82,.42,0);f.rotation.z=-s*.4;return a});
  g.userData={head,arms,coal};return g}
WFX.snowmen={setup(C){wInit(C,8.5);const g=C.g;C.sm=[];
  for(let i=0;i<9;i++){const a=(i-4)/4*1.15,m=mkSnowman();m.userData.x=Math.sin(a)*5.2;m.userData.z=H.z+1+Math.cos(a)*4.6;m.position.set(m.userData.x,-3,m.userData.z);g.add(m);C.sm.push(m)}
  C.lead=C.sm[4];C.snow=wSnow(C,700,16,14);C.puff=wPool(C,260,.6,false,wCloud());C.L=fxLight(0);C.L.color.setHex(0xff1a1a);C.L2=fxLight(1);C.L2.color.setHex(0xbfd8ff);
  const A=C.aud=mkAud();if(A){for(let i=0;i<9;i++){aNoise(A,.4+i*.13+.45,.25,.12,300,1200,'lowpass');aTone(A,mid(60+i),.4+i*.13+.45,.18,'triangle',.05)}
    const mel=[76,76,79,76,72,74,76,74,72,71,72,74,76,79,81,79,76,74,72,74];mel.forEach((m,i)=>{const t=1.8+i*.17;aTone(A,mid(m),t,.16,'triangle',.07);aTone(A,mid(m+12),t,.1,'sine',.03);if(i%2===0)aNoise(A,t,.06,.06,7000,9000,'bandpass')});
    [48,55,60].forEach((m,i)=>aTone(A,mid(m),1.8+i*1.13,1.1,'sine',.07));aTone(A,55,5.3,1.4,'sawtooth',.06,85);aTone(A,58,5.3,1.4,'sawtooth',.05,92);aNoise(A,5.3,1.3,.06,200,900,'lowpass');
    aTone(A,120,7.35,.8,'sine',.4,40);aNoise(A,7.35,1,.25,3000,200,'lowpass')}
  wCam(C,t=>{const d=t<5.2?0:sm(cl((t-5.2)/1.3,0,1)),lz=C.lead.position.z;return[Math.sin(t*.2)*.6*(1-d),lp(2.7,2.15,d),lp(H.z+12.5,lz+4.2,d),0,lp(1.3,2.0,d),lp(H.z+2,lz,d),lp(56,44,d),wBl(t,0,7.4,.8)]})},
 tick(C,dt){const t=C.t,k=wBl(t,0,7.4,1),cr=sm(cl((t-5.2)/.25,0,1))*(1-sm(cl((t-7.3)/.3,0,1)));
  SKY.material.color.setRGB(lp(1,lp(.6,.16,cr),k),lp(1,lp(.7,.14,cr),k),lp(1,lp(.88,.26,cr),k));HEMI.color.setHex(0xbfd8ff);S.fog.color.setRGB(lp(.75,.08,cr),lp(.82,.06,cr),lp(.92,.1,cr));S.fog.near=lp(C.fog0[1],6,k);S.fog.far=lp(C.fog0[2],46,k);
  C.snow.material.opacity=k*.95;wSnowTick(C.snow,dt,t,.3,cr?.3:1);C.puff.tick(dt,-.6,1.5);
  C.sm.forEach((m,i)=>{const u=m.userData,tr=.4+i*.13,ri=cl((t-tr)/.75,0,1);if(ri>0&&!u.up){u.up=1;C.puff.burst(u.x,.2,u.z,18,2.5,1.2,1.2,[0xffffff,0xe8f2ff],1)}
    let y=lp(-3,0,easeB(ri)),rz=0,hy=0;const face=Math.atan2(CAM.position.x-u.x,CAM.position.z-u.z);
    if(t>1.8&&t<5.2){const b=(t-1.8)*6+i*.7;y+=Math.abs(Math.sin(b))*.28;rz=Math.sin(b)*.13;hy=Math.sin(b*.5)*.5;u.arms.forEach((a,j)=>a.rotation.z=Math.sin(b+j*Math.PI)*.6)}
    if(t>=5.2){hy=0;u.head.rotation.z=lp(0,(i%2?.35:-.3),cr);u.arms.forEach((a,j)=>a.rotation.z=lp(a.rotation.z,(j?-1:1)*.9,Math.min(1,dt*8)))}
    m.rotation.set(0,face,rz);u.head.rotation.y=hy;
    if(m===C.lead&&t>6.35&&t<7.3){const l=sm(cl((t-6.35)/.25,0,1));y+=l*.8;m.position.z=lp(u.z,CAM.position.z-1.6,l)}else if(t<7.3)m.position.z=u.z;
    const pop=1-sm(cl((t-7.3)/.25,0,1));if(t>=7.3&&!u.pop){u.pop=1;C.puff.burst(m.position.x,1.2,m.position.z,26,4,3,1.4,[0xffffff,0xdfeeff],1.2)}
    m.position.y=y;m.position.x=u.x;m.scale.setScalar(Math.max(.001,pop));u.coal.emissiveIntensity=cr*2.6});
  if(!C.js&&t>=6.55){C.js=1;wScare('snow')}
  C.L.position.set(0,2.5,H.z+3);C.L.intensity=cr*9;C.L2.position.set(0,6,H.z+6);C.L2.intensity=k*(1-cr)*3}};

// ---------- 🏔 AVALANCHE ----------
function mkMountain(R,Hh,seed,snowLine){const g=new THREE.ConeGeometry(R,Hh,72,16),p=g.attributes.position,col=[],c=new THREE.Color();
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),h=(y+Hh/2)/Hh,n=1+.13*Math.sin(a*5+seed+h*3)+.07*Math.sin(a*13+seed*2)+.05*Math.sin(a*29+h*9);
    if(h<.99){p.setX(i,x*n);p.setZ(i,z*n);p.setY(i,y+Math.sin(a*7+seed)*.6*(1-h))}const rock=.5+.5*Math.sin(a*17+h*21+seed),sn=h>snowLine-.18*rock;
    c.setHex(sn?(h>.85?0xffffff:0xeaf4ff):(rock>.6?0x5a6a80:0x8a9ab0));col.push(c.r,c.g,c.b)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();return new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.9,fog:true}))}
WFX.avalanche={setup(C){wInit(C,10);const g=C.g;C.mt=new THREE.Group();g.add(C.mt);
  const m1=mkMountain(27,40,1,.45);m1.position.set(0,20,H.z-42);const m2=mkMountain(22,26,4,.5);m2.position.set(-32,13,H.z-62);const m3=mkMountain(20,24,7,.5);m3.position.set(30,12,H.z-58);C.mt.add(m1,m2,m3);C.mt.position.y=-46;
  C.snow=wSnow(C,600,18,16);C.spray=wPool(C,700,.35,false,wCloud());C.dust=wPool(C,300,.16,true);
  C.pf=[];for(let i=0;i<120;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:wCloud(),color:[0xffffff,0xeaf3fb,0xd2e2f2][i%3],transparent:true,opacity:0,depthWrite:false}));g.add(s);C.pf.push({s,lane:(Math.random()-.5),lag:Math.random()*.16,ly:i%4,sz:6+Math.random()*6,ph:Math.random()*6.28,rs:(Math.random()-.5)*2})}
  C.L=fxLight(0);C.L.color.setHex(0xcfe6ff);
  C.ov=wOverlay(C,'opacity:0;background:radial-gradient(circle at 50% 45%,#fff,#e8f2ff 55%,#bcd4ee)');C.eyes=document.createElement('div');C.eyes.className='weyes';C.eyes.innerHTML='<i></i><i></i>';C.ov.append(C.eyes);
  const A=C.aud=mkAud();if(A){aTone(A,40,0,2,'sine',.25,55);for(let i=0;i<5;i++)aNoise(A,1+i*.9,1.2,.06+i*.035,80,260,'lowpass');aTone(A,48,2.6,1.6,'sine',.6,26);aNoise(A,2.6,1.2,.3,2000,120,'lowpass');
    aNoise(A,2.9,2.7,.32,200,2400,'lowpass');aNoise(A,3.8,1.8,.25,400,3000,'bandpass');aTone(A,55,3,2.6,'sawtooth',.06,90);aNoise(A,5.5,.2,.6,6000,800,'lowpass');
    for(let i=0;i<4;i++){aTone(A,52,6.1+i*.75,.18,'sine',.3,36);aTone(A,44,6.1+i*.75+.17,.2,'sine',.24,30)}aTone(A,240,6.5,.5,'sine',.05,130);aTone(A,180,7.05,.6,'sine',.05,100);
    aNoise(A,8.35,.6,.3,4000,9000,'highpass');[88,93,96].forEach((m,i)=>aTone(A,mid(m),8.4+i*.07,.8,'sine',.05))}
  wCam(C,t=>{const f=sm(cl((t-3.6)/1.9,0,1));return[Math.sin(t*.3)*.5,3.2+f*.6,H.z+15.5,0,lp(12,5,f),lp(H.z-30,H.z,f),lp(62,72,f),wBl(t,0,8.6,.9)]})},
 tick(C,dt){const t=C.t,k=wBl(t,0,8.6,.9),rise=sm(cl(t/1.6,0,1)),buried=t>=5.55&&t<8.5;
  C.mt.position.y=lp(-46,0,rise);C.mt.visible=t<5.6;SKY.material.color.setRGB(lp(1,.8,k),lp(1,.86,k),lp(1,.95,k));S.fog.color.setHex(0xdfe9f5);S.fog.near=lp(C.fog0[1],18,k);S.fog.far=lp(C.fog0[2],140,k);
  C.snow.material.opacity=k*.9;wSnowTick(C.snow,dt,t,t>2.6&&t<5.6?2.5:.4,t>5.6?.6:1.4);
  if(t>1&&t<5.6)SHK=Math.max(SHK,lp(.02,.55,sm(cl((t-1)/4.5,0,1))));if(!C.boom&&t>=2.6){C.boom=1;SHK=.8;for(let i=0;i<40;i++)C.spray.emit((Math.random()-.5)*30,26+Math.random()*4,H.z-40+Math.random()*4,(Math.random()-.5)*6,2+Math.random()*3,4+Math.random()*3,2.5,0xffffff)}
  const f=Math.pow(cl((t-2.6)/2.95,0,1),1.35),zT=H.z-42,yT=36,zM=H.z-16,zE=H.z+15.5;
  C.pf.forEach((q,i)=>{const u=cl(f-q.lag*(1-f*.5),0,1),on=t>2.6&&t<5.8&&u>0;q.s.visible=on;if(!on)return;const sl=u<.4,s1=sl?u/.4:(u-.4)/.6,z=sl?lp(zT,zM,s1):lp(zM,zE,s1),sz0=q.sz*lp(1,2.3,u),y=(sl?lp(yT,1,s1):1)+q.ly*sz0*lp(.28,.5,u)+sz0*.3+Math.abs(Math.sin(t*3+q.ph))*1.2,x=q.lane*lp(10,36,u)+Math.sin(t*2+q.ph)*1.5;
    q.s.position.set(x,y,z);const s=sz0*(1+.1*Math.sin(t*5+q.ph));q.s.scale.set(s,s*.8,1);q.s.material.rotation+=dt*q.rs;q.s.material.opacity=Math.min(1,u*6)*.95;
    if(Math.random()<dt*6)C.spray.emit(x+(Math.random()-.5)*4,y,z+2,(Math.random()-.5)*4,1+Math.random()*3,6+Math.random()*6,1.4,0xffffff)});
  C.spray.tick(dt,2,.8);C.dust.tick(dt,-.2,.5);
  const ov=C.ov;if(t>=5.55&&t<5.75)ov.style.opacity=1;
  if(buried){ov.style.opacity=t<8.35?1:Math.max(0,1-(t-8.35)/.4);const dk=sm(cl((t-5.9)/1,0,1));ov.style.background=dk<1?'radial-gradient(circle at 50% 45%,rgb('+lp(255,10,dk)+','+lp(255,18,dk)+','+lp(255,34,dk)+'),rgb('+lp(220,2,dk)+','+lp(232,6,dk)+','+lp(245,14,dk)+') 70%)':'radial-gradient(circle at 50% 45%,#0a1222,#01030a 70%)';
    C.eyes.style.opacity=t>7&&t<7.7?(Math.sin((t-7)*40)>-.8||t>7.25?1:0):0;if(t>=8.35&&!C.cr){C.cr=1;ov.classList.add('wshat')}}
  else if(t>=8.5)ov.style.opacity=0;
  if(!C.js&&t>=7.7){C.js=1;wScare('yeti')}
  if(t>8.4){FLOORM.material.color.setRGB(1,1,1);FLOORM.material.emissive.setRGB(.25,.3,.36);if(!C.sp2){C.sp2=1;C.dust.burst(0,1,H.z+3,160,6,4,1.6,[0xffffff,0xbfe8ff],8)}}
  C.L.position.set(0,8,H.z+4);C.L.intensity=t>8.4?4*(1-sm(cl((t-8.6)/1.2,0,1))):0}};

// ---------- 👹 KRAMPUS NIGHT ----------
function mkKrampus(){const g=new THREE.Group(),fur=new THREE.MeshStandardMaterial({color:0x120c08,roughness:1}),skin=new THREE.MeshStandardMaterial({color:0x2a1a14,roughness:.8}),horn=new THREE.MeshStandardMaterial({color:0x5a4a34,roughness:.6}),
    met=new THREE.MeshStandardMaterial({color:0x8a8a8a,metalness:.9,roughness:.35}),red=new THREE.MeshBasicMaterial({color:0xff2a1a,fog:false,toneMapped:false}),tng=new THREE.MeshStandardMaterial({color:0x9a0018,roughness:.4}),wood=new THREE.MeshStandardMaterial({color:0x3a2612,roughness:.9});
  const add=(geo,mat,par,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);m.castShadow=true;par.add(m);return m};
  add(sqb(1,1.25,.7,.5),fur,g,0,1.85,0);for(let i=0;i<46;i++){const a=Math.random()*6.283,y=1.25+Math.random()*1.3;add(new THREE.ConeGeometry(.07,.3,5),fur,g,Math.cos(a)*.47,y,Math.sin(a)*.33,Math.sin(a)*.5+Math.PI,0,-Math.cos(a)*.5)}
  [-1,1].forEach(s=>{add(new THREE.CylinderGeometry(.13,.1,.75,8),fur,g,s*.25,1.0,.12,-.5,0,0);add(new THREE.CylinderGeometry(.09,.06,.72,8),skin,g,s*.25,.42,-.05,.45,0,0);add(new THREE.BoxGeometry(.16,.12,.24),skin,g,s*.25,.06,.08);
    add(new THREE.CylinderGeometry(.1,.08,1.25,8),fur,g,s*.66,1.55,.05,0,0,s*.16);add(new THREE.ConeGeometry(.05,.22,5),skin,g,s*.78,.85,.12,.4,0,0);add(new THREE.ConeGeometry(.05,.22,5),skin,g,s*.72,.85,.18,.5,0,0)});
  const head=new THREE.Group();head.position.set(0,2.75,.1);g.add(head);add(sqb(.52,.58,.52,.5),fur,head,0,0,0);add(sqb(.26,.24,.34,.5),skin,head,0,-.12,.26);
  [-1,1].forEach(s=>{const pts=[V3(s*.16,.22,0),V3(s*.42,.5,-.08),V3(s*.7,.62,-.32),V3(s*.82,.95,-.22),V3(s*.7,1.2,-.05)];add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.075,8,false),horn,head,0,0,0);
    const tip=add(new THREE.ConeGeometry(.075,.25,8),horn,head,s*.64,1.3,0);tip.rotation.z=s*.4;add(new THREE.SphereGeometry(.05,10,8),red,head,s*.12,.08,.25);add(new THREE.ConeGeometry(.06,.2,6),fur,head,s*.27,.12,0,0,0,s*1.4)});
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0,-.2,.38),V3(.02,-.5,.45),V3(-.05,-.85,.4),V3(.04,-1.1,.3)]),24,.045,8,false),tng,head,0,0,0);
  for(let i=0;i<12;i++){const u=i/11,t=add(new THREE.TorusGeometry(.07,.018,6,12),met,g,-.5+u*1.0,1.25+u*.7,.36,0,i%2?Math.PI/2:0,.6)}
  for(let i=0;i<7;i++)add(new THREE.CylinderGeometry(.012,.02,1.3,4),wood,g,.78+(Math.random()-.5)*.08,.55,.3+(Math.random()-.5)*.08,.2+(Math.random()-.5)*.2,0,(Math.random()-.5)*.25);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:wDot(),color:0xff2010,transparent:true,opacity:.9,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));glow.scale.set(.9,.45,1);glow.position.set(0,2.83,.4);g.add(glow);
  g.userData={head,glow};return g}
function mkGift(){const g=new THREE.Group(),r=new THREE.MeshStandardMaterial({color:0xc8102e,roughness:.4}),gd=new THREE.MeshStandardMaterial({color:0xffd23a,metalness:.8,roughness:.25,emissive:0x6a4a00,emissiveIntensity:.4});
  const b=new THREE.Mesh(new THREE.BoxGeometry(1.2,1,1.2),r);b.position.y=.5;g.add(b);const lid=new THREE.Group();lid.position.y=1;g.add(lid);const l=new THREE.Mesh(new THREE.BoxGeometry(1.3,.22,1.3),r);l.position.y=.11;lid.add(l);
  [[1.32,.24,.2],[.2,.24,1.32]].forEach(s=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...s),gd);m.position.y=.11;lid.add(m)});[[1.22,1.02,.18],[.18,1.02,1.22]].forEach(s=>{const m=new THREE.Mesh(new THREE.BoxGeometry(...s),gd);m.position.y=.5;g.add(m)});
  [-1,1].forEach(s=>{const k=new THREE.Mesh(new THREE.TorusGeometry(.18,.06,8,16),gd);k.position.set(s*.18,.32,0);k.rotation.set(0,0,s*.6);lid.add(k)});g.userData={lid};return g}
WFX.krampus={setup(C){wInit(C,10.5);const g=C.g;C.k=mkKrampus();C.k.visible=false;g.add(C.k);C.gift=mkGift();C.gift.visible=false;C.gift.position.set(0,0,H.z+3.2);g.add(C.gift);
  C.cf=wPool(C,500,.16,true);C.coal=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.12,0),new THREE.MeshStandardMaterial({color:0x151210,roughness:.8,emissive:0xff4a00,emissiveIntensity:.25}),40);C.coal.frustumCulled=false;C.coal.visible=false;g.add(C.coal);
  C.cv=Array.from({length:40},()=>({x:0,y:-9,z:0,vx:(Math.random()-.5)*7,vy:4+Math.random()*6,vz:(Math.random()-.5)*7,r:Math.random()*6}));C.dm=new THREE.Object3D();
  C.L=fxLight(0);C.L.color.setHex(0xffc890);C.L2=fxLight(1);C.L2.color.setHex(0xff1a10);
  C.P=[[-.6,H.z-2.2],[3,H.z+2.5],[-.9,H.z+7.4]];C.dark=[[0,.08],[.25,.32],[.5,.6],[.8,1.2],[2,2.35],[3.6,4],[5,5.45],[6.2,8.2]];
  const A=C.aud=mkAud();if(A){const mel=[69,72,76,74,72,71,72,69,67,69,72,76,79,77,76,74];mel.forEach((m,i)=>{const sl=i/mel.length,t=.3+i*(.34+sl*.12),p=-sl*1.2;aTone(A,mid(m+p),t,.6,'triangle',.06);aTone(A,mid(m+12+p)*1.004,t,.4,'sine',.025)});
    [2.35,4,5.45].forEach((t,i)=>{for(let j=0;j<5;j++)aNoise(A,t+j*.07,.08,.08+i*.03,6000,9000,'bandpass');aTone(A,mid(45-i),t,.9,'sawtooth',.05,mid(43-i))});
    for(let i=0;i<10;i++)aNoise(A,1.4+i*.47,.05,.06,2500,6000,'bandpass');for(let i=0;i<16;i++)aNoise(A,6.5+i*.05,.09,.05,1400,3400,'bandpass');
    aTone(A,mid(84),8.3,.25,'sine',.06);aTone(A,mid(88),8.5,.25,'sine',.06);aTone(A,70,9,.6,'sine',.5,30);aNoise(A,9,.5,.3,5000,600,'lowpass');[72,76,79,84,88].forEach((m,i)=>{aTone(A,mid(m),9.05+i*.06,1.2,'triangle',.06);aNoise(A,9.05+i*.06,.05,.05,7000,9000,'bandpass')})}
  wCam(C,t=>{const cl3=t>5.45&&t<6.2?sm(cl((t-5.45)/.6,0,1)):0,gf=sm(cl((t-8.2)/.6,0,1));return[Math.sin(t*.4)*.3,1.8,H.z+11.5-cl3*1.2,0,lp(lp(1.8,2.2,cl3),1,gf),lp(H.z,H.z+3,gf),lp(55,48,cl3),wBl(t,0,9.6,.5,.9)]})},
 tick(C,dt){const t=C.t,k=wBl(t,0,9.6,.5,.9),dark=C.dark.some(([a,b])=>t>=a&&t<b),lit=t<8.2?(dark?0:1):1,night=k*(t<8.2?1:1-sm(cl((t-8.2)/1.2,0,1)));
  SKY.material.color.setRGB(lp(1,.03,night),lp(1,.02,night),lp(1,.03,night));HEMI.intensity=lp(HEMI.intensity,lp(.9,.04,night),Math.min(1,dt*10));SUN.intensity=lp(SUN.intensity,lp(1.4,0,night),Math.min(1,dt*10));
  S.fog.color.setRGB(lp(.6,.02,night),lp(.65,.008,night),lp(.7,.01,night));S.fog.near=lp(C.fog0[1],dark?.5:3,night);S.fog.far=lp(C.fog0[2],t<8.2?(dark?4:26):60,night);
  C.L.position.set(0,3.6,H.z+3.5);C.L.intensity=night>.1?lit*(2.6+Math.random()*(t<1.2?3:.6)):lp(0,4,1-night);
  const K=C.k,idx=t>=5.45&&t<6.2?2:t>=4&&t<5.45?1:t>=2.35&&t<4?0:-1;K.visible=idx>=0&&!dark;
  if(idx>=0){K.position.set(C.P[idx][0],0,C.P[idx][1]);K.rotation.y=Math.atan2(CAM.position.x-K.position.x,CAM.position.z-K.position.z);K.userData.head.rotation.z=Math.sin(t*.8)*.25+(idx===2?.35:0);K.scale.set(1,1+Math.sin(t*2)*.02,1)}
  K.userData.glow.material.opacity=.7+.3*Math.sin(t*9);C.L2.position.set(K.position.x,3.2,K.position.z+1.4);C.L2.intensity=K.visible?1.1:0;
  if(t>=6.5&&t<7.4){C.eyes=C.eyes||(()=>{const e=wOverlay(C,'background:transparent;opacity:1');e.innerHTML='<div class="weyes red"><i></i><i></i></div>';return e})();const s=lp(.4,1.8,(t-6.5)/.9);C.eyes.firstChild.style.transform='translate(-50%,-50%) scale('+s+')'}else if(C.eyes)C.eyes.style.opacity=0;
  if(!C.js&&t>=7.4){C.js=1;wScare('krampus')}
  const G=C.gift;G.visible=t>=8.2;if(G.visible){const p=easeB((t-8.2)/.5),sh=t>8.5&&t<9?Math.sin(t*60)*.08*((t-8.5)/.5):0;G.scale.setScalar(Math.max(.001,p*(t<9?1:1-sm(cl((t-9)/.15,0,1)))));G.rotation.set(sh,sh*2,sh);
    const lid=G.userData.lid;if(t>9){lid.position.y=1+(t-9)*6;lid.rotation.x=(t-9)*5}}
  if(!C.pop&&t>=9){C.pop=1;SHK=.6;C.cf.burst(0,1.2,H.z+3.2,420,7,9,2.4,[0xff2a2a,0x2aff7a,0xffd23a,0xffffff,0x3a8aff],.6);C.coal.visible=true}
  if(C.coal.visible){const a=t-9,dm=C.dm;C.cv.forEach((q,i)=>{dm.position.set(q.vx*a,Math.max(.12,1+q.vy*a-6*a*a),H.z+3.2+q.vz*a);dm.rotation.set(q.r*a,q.r,0);dm.scale.setScalar(1);dm.updateMatrix();C.coal.setMatrixAt(i,dm.matrix)});C.coal.instanceMatrix.needsUpdate=true}
  C.cf.tick(dt,5,1.2)}};

// ---------- 🌌 AURORA BOREALIS ----------
function auroraTex(){const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d');for(let x=0;x<256;x+=2){const a=.25+.75*Math.pow(Math.random(),.6),gr=g.createLinearGradient(0,128,0,0);
  gr.addColorStop(0,'rgba(120,255,170,0)');gr.addColorStop(.08,'rgba(40,255,120,'+a+')');gr.addColorStop(.45,'rgba(20,200,170,'+a*.6+')');gr.addColorStop(.8,'rgba(170,110,255,'+a*.35+')');gr.addColorStop(1,'rgba(170,110,255,0)');g.fillStyle=gr;g.fillRect(x,0,2,128)}return new THREE.CanvasTexture(c)}
function crackTex(){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.strokeStyle='rgba(190,240,255,1)';g.shadowColor='#6ae0ff';g.shadowBlur=12;g.lineCap='round';
  const br=(x,y,a,l,w,d)=>{if(d>5||l<8)return;g.lineWidth=w;g.beginPath();g.moveTo(x,y);let cx=x,cy=y;for(let i=0;i<5;i++){a+=(Math.random()-.5)*.7;cx+=Math.cos(a)*l/5;cy+=Math.sin(a)*l/5;g.lineTo(cx,cy)}g.stroke();br(cx,cy,a+(Math.random()-.5),l*.7,w*.7,d+1);if(Math.random()<.6)br(cx,cy,a+(Math.random()<.5?-1:1)*(.6+Math.random()*.6),l*.55,w*.6,d+1)};
  for(let i=0;i<9;i++)br(256,256,i/9*6.283,110,7,0);return new THREE.CanvasTexture(c)}
function mkOrca(){const g=new THREE.Group(),blk=new THREE.MeshStandardMaterial({color:0x0b0b10,roughness:.22,metalness:.15}),wht=new THREE.MeshStandardMaterial({color:0xf4f6fa,roughness:.3}),gry=new THREE.MeshStandardMaterial({color:0x8a8f9a,roughness:.4});
  const S2=(mat,sx,sy,sz,x,y,z,rx,ry,rz)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,28,20),mat);m.scale.set(sx,sy,sz);m.position.set(x,y,z);m.rotation.set(rx||0,ry||0,rz||0);m.castShadow=true;g.add(m);return m};
  S2(blk,1.05,1.1,3.6,0,0,0);S2(wht,.82,.72,2.5,0,-.42,.55);S2(wht,.82,.5,.9,0,-.55,2.5);[-1,1].forEach(s=>{S2(wht,.18,.12,.5,s*.82,.32,2.05,0,s*.25,0);S2(blk,.42,.08,.75,s*1.05,-.55,1.2,.2,s*.5,s*.5)});S2(gry,.7,.25,.6,0,.85,-1.1);
  const fin=new THREE.Mesh(new THREE.ConeGeometry(.5,2.4,4),blk);fin.scale.set(1,1,.28);fin.position.set(0,1.75,-.35);fin.rotation.x=-.32;g.add(fin);
  [-1,1].forEach(s=>S2(blk,1,.1,.45,s*.75,0,-3.65,0,s*.35,0));return g}
function mkFlake(){const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0xdff8ff,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),arms=[];
  for(let i=0;i<6;i++){const a=new THREE.Group();a.rotation.z=i*Math.PI/3;g.add(a);const bar=new THREE.Mesh(new THREE.BoxGeometry(.11,2.3,.05),m);bar.position.y=1.15;a.add(bar);const br=[];
    [[.6,.55],[1.05,.48],[1.5,.36],[1.9,.22]].forEach(([y,l])=>[-1,1].forEach(s=>{const b=new THREE.Mesh(new THREE.BoxGeometry(.07,l,.04),m);b.position.set(s*Math.sin(Math.PI/3)*l/2,y+Math.cos(Math.PI/3)*l/2,0);b.rotation.z=-s*Math.PI/3;a.add(b);br.push(b)}));arms.push({a,bar,br})}
  const hex=new THREE.Mesh(new THREE.RingGeometry(.25,.36,6),m);g.add(hex);g.userData={arms};return g}
WFX.borealis={setup(C){wInit(C,11);const g=C.g;const at=auroraTex();C.tx.push(at);
  C.au=[0,1,2,3].map(i=>{const geo=new THREE.PlaneGeometry(80,18,90,1),m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:at,transparent:true,opacity:0,side:2,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.position.set((i-1.5)*9,22+i*3.5,H.z-34-i*7);m.rotation.x=-.25;m.userData.x0=Float32Array.from(geo.attributes.position.array);g.add(m);return m});
  {const n=900,ge=new THREE.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n;i++){const u=Math.random()*6.283,v=.08+Math.random()*1.3;a[i*3]=Math.cos(u)*Math.cos(v)*70;a[i*3+1]=Math.sin(v)*70;a[i*3+2]=Math.sin(u)*Math.cos(v)*70}ge.setAttribute('position',new THREE.BufferAttribute(a,3));
    C.st=new THREE.Points(ge,new THREE.PointsMaterial({size:.35,map:wDot(),transparent:true,opacity:0,depthWrite:false,fog:false}));C.st.frustumCulled=false;g.add(C.st)}
  const cg=new THREE.CylinderGeometry(.16,.3,1,6);cg.translate(0,.5,0);C.cr=new THREE.InstancedMesh(cg,new THREE.MeshStandardMaterial({color:0x6ab8ff,transparent:true,opacity:.7,roughness:.05,metalness:.3,emissive:0x1a4aff,emissiveIntensity:.6}),30);C.cr.frustumCulled=false;g.add(C.cr);
  C.cd=Array.from({length:30},(_,i)=>{const a=i/30*6.283+Math.random()*.2,r=7.5+Math.random()*3.5;return{x:Math.cos(a)*r,z:H.z+Math.sin(a)*r*.9+1,h:.9+Math.random()*2.4,tx:(Math.random()-.5)*.5,tz:(Math.random()-.5)*.5,t0:.8+Math.random()*2.2,ry:Math.random()*6}});C.dm=new THREE.Object3D();
  C.fl=mkFlake();C.fl.position.set(0,RIM+4.4,H.z+.8);C.fl.scale.setScalar(.001);g.add(C.fl);C.flg=new THREE.Sprite(new THREE.SpriteMaterial({map:wDot(),color:0x8ae8ff,transparent:true,opacity:0,depthWrite:false,fog:false,blending:THREE.AdditiveBlending}));C.flg.position.copy(C.fl.position);g.add(C.flg);
  const ct=crackTex();C.tx.push(ct);C.ck=new THREE.Mesh(new THREE.PlaneGeometry(13,9),new THREE.MeshBasicMaterial({map:ct,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));C.ck.rotation.x=-Math.PI/2;C.ck.position.set(0,.04,H.z+3.4);g.add(C.ck);
  C.orca=mkOrca();C.orca.visible=false;C.orca.scale.setScalar(.95);g.add(C.orca);C.spl=wPool(C,700,.2,true);C.dust=wPool(C,400,.14,true);
  C.ice=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.28,0),new THREE.MeshStandardMaterial({color:0xcfefff,transparent:true,opacity:.85,roughness:.1,emissive:0x3a7aff,emissiveIntensity:.3}),50);C.ice.frustumCulled=false;g.add(C.ice);C.iv=[];
  C.L=fxLight(0);C.L.color.setHex(0x6affd0);C.L2=fxLight(1);C.L2.color.setHex(0x6ad0ff);C.L3=fxLight(2);C.L3.color.setHex(0xc89aff);
  const A=C.aud=mkAud();if(A){aPad(A,[mid(57),mid(64),mid(69),mid(71)],0,6.5,.05,'sine',1800);aPad(A,[mid(60),mid(67),mid(72),mid(76)],6,5,.05,'sine',2400);
    for(let i=0;i<16;i++)aTone(A,mid(84+[0,3,7,10,12,15][i%6]),.8+i*.2,.9,'sine',.025);for(let i=0;i<10;i++)aTone(A,mid(91+i%5*2),3.6+i*.18,.6,'sine',.03);
    aNoise(A,6.2,.9,.15,60,300,'lowpass');aTone(A,46,6.3,1,'sine',.35,30);for(let i=0;i<5;i++)aTone(A,300-i*30,6.3+i*.12,.12,'square',.03,120);
    aTone(A,380,7,1,'sine',.09,880);aTone(A,880,8,1.2,'sine',.08,520);aTone(A,385,7,1,'sine',.04,890);
    aNoise(A,7.25,1.2,.35,3000,400,'bandpass');aNoise(A,9.15,1.3,.4,3000,300,'bandpass');aTone(A,60,9.15,.7,'sine',.4,30);
    [96,100,103,108,103,100].forEach((m,i)=>aTone(A,mid(m),9.7+i*.05,1,'sine',.04));aNoise(A,9.7,.4,.15,6000,12000,'highpass')}
  wCam(C,t=>{const o=C.orca.visible?C.orca.position.y:0;return[Math.sin(t*.25)*1.2,3.2+cl(o,0,9)*.12,H.z+16.5,0,5.5+cl(o,0,9)*.25,H.z-1,58,wBl(t,0,9.9,1)]})},
 tick(C,dt){const t=C.t,k=wBl(t,0,9.9,1,1.1);SKY.material.color.setRGB(lp(1,.05,k),lp(1,.07,k),lp(1,.16,k));HEMI.color.setHex(0x6a7aff);HEMI.intensity=lp(HEMI.intensity,lp(.9,.3,k),Math.min(1,dt*4));SUN.intensity=lp(SUN.intensity,lp(1.4,.15,k),Math.min(1,dt*4));
  S.fog.color.setRGB(lp(.6,.03,k),lp(.65,.05,k),lp(.7,.14,k));S.fog.near=lp(C.fog0[1],25,k);S.fog.far=lp(C.fog0[2],110,k);C.st.material.opacity=k;
  C.au.forEach((m,i)=>{const p=m.geometry.attributes.position.array,x0=m.userData.x0;for(let j=0;j<p.length;j+=3){const x=x0[j];p[j+2]=Math.sin(x*.07+t*.55+i*1.7)*6+Math.sin(x*.19-t*.9+i)*2;p[j+1]=x0[j+1]+Math.sin(x*.11+t*.7+i)*1.2}m.geometry.attributes.position.needsUpdate=true;m.material.opacity=k*(.3+.14*Math.sin(t*1.3+i*2))});
  const dm=C.dm;C.cd.forEach((c,i)=>{const u=easeB((t-c.t0)/.9)*(1-sm(cl((t-9.6)/.8,0,1)));dm.position.set(c.x,0,c.z);dm.rotation.set(c.tx,c.ry,c.tz);dm.scale.set(Math.max(.001,u),Math.max(.001,c.h*u),Math.max(.001,u));dm.updateMatrix();C.cr.setMatrixAt(i,dm.matrix);
    if(u>.5&&Math.random()<dt*2)C.dust.emit(c.x,c.h*Math.random(),c.z,0,.3,0,1.2,0xbff4ff)});C.cr.instanceMatrix.needsUpdate=true;
  const fg=t<9.6?sm(cl((t-3.6)/1.8,0,1)):0,F=C.fl;F.scale.setScalar(Math.max(.001,1.5*fg*(1+.04*Math.sin(t*3))));F.rotation.z=t*.25;F.userData.arms.forEach(a=>{a.bar.scale.y=Math.max(.001,sm(cl((t-3.6)/1.2,0,1)));a.br.forEach((b,j)=>b.scale.y=Math.max(.001,sm(cl((t-4.2-j*.1)/.6,0,1))))});
  C.flg.material.opacity=fg*.45;C.flg.scale.setScalar(8+Math.sin(t*2));
  if(!C.shat&&t>=9.6){C.shat=1;C.dust.burst(F.position.x,F.position.y,F.position.z,380,7,3,2,[0xffffff,0xbff4ff,0x8ae8ff,0xd8b0ff],1.5)}
  const ck=sm(cl((t-6.2)/.7,0,1))*(1-sm(cl((t-9.8)/1,0,1)));C.ck.material.opacity=ck;if(t>6.2&&t<7)SHK=Math.max(SHK,.25);
  const u=(t-7)/2.3,O=C.orca;O.visible=u>0&&u<1;if(O.visible){const x=lp(-5,5,u),y=-4.2+13.5*Math.sin(Math.PI*u),z=H.z+3.4,dx=10,dy=13.5*Math.PI*Math.cos(Math.PI*u);O.position.set(x,y,z);O.lookAt(x+dx,y+dy,z);O.rotateZ(Math.sin(u*Math.PI)*.4)}
  const splash=x=>{SHK=Math.max(SHK,.45);C.spl.burst(x,.2,H.z+3.4,320,4,10,1.8,[0xffffff,0xbfe8ff,0x6ac8ff],1.2);for(let i=0;i<25;i++)C.iv.push({x,y:.2,z:H.z+3.4,vx:(Math.random()-.5)*6,vy:5+Math.random()*7,vz:(Math.random()-.5)*6,r:Math.random()*8,t:0})};
  if(!C.s1&&u>=.1){C.s1=1;splash(-4.4)}if(!C.s2&&u>=.9){C.s2=1;splash(4.4)}
  C.iv.forEach(q=>{q.t+=dt;q.vy-=12*dt;q.x+=q.vx*dt;q.y=Math.max(.1,q.y+q.vy*dt);q.z+=q.vz*dt});C.iv.slice(-50).forEach((q,i)=>{dm.position.set(q.x,q.y,q.z);dm.rotation.set(q.r*q.t,q.r,0);dm.scale.setScalar(Math.max(.001,1-sm(cl((q.t-1.6)/.8,0,1))));dm.updateMatrix();C.ice.setMatrixAt(i,dm.matrix)});
  for(let i=Math.min(50,C.iv.length);i<50;i++){dm.position.set(0,-50,0);dm.updateMatrix();C.ice.setMatrixAt(i,dm.matrix)}C.ice.instanceMatrix.needsUpdate=true;
  C.spl.tick(dt,9,.4);C.dust.tick(dt,.6,1.2);
  C.L.position.set(-8,8,H.z-6);C.L.intensity=k*4;C.L2.position.set(0,.5,H.z+3.4);C.L2.intensity=ck*8;C.L3.position.set(8,8,H.z-6);C.L3.intensity=k*3}};

// ---------- THE GLACIER screen ----------
const GL=[
 {id:1,x:15,y:79,c:40,r:{it:['t_snowday']},ic:'🏷️',nm:'Snow Day ’26',ty:'Title'},
 {id:2,x:50,y:83,c:60,r:{myst:'yeti'},ic:'❓',nm:'???',ty:'Mystery'},
 {id:3,x:85,y:79,c:70,r:{it:['candycane']},ic:'🍬',nm:'Candy Cane',ty:'Basketball'},
 {id:4,x:24,y:58,c:130,adj:[1,2],r:{it:['snowmen']},ic:'⛄',nm:'Snowman Uprising',ty:'Goal effect · cutscene'},
 {id:5,x:50,y:61,c:90,adj:[2],r:{it:['t_frostborn']},ic:'🏷️',nm:'Frostborn',ty:'Title'},
 {id:6,x:76,y:58,c:110,adj:[2,3],r:{myst:'fortune'},ic:'❓',nm:'???',ty:'Mystery'},
 {id:7,x:9,y:37,c:150,adj:[4],r:{it:['snowglobe']},ic:'🔮',nm:'Snow Globe',ty:'Basketball'},
 {id:8,x:33,y:39,c:160,adj:[4,5],r:{it:['t_yeti']},ic:'🏷️',nm:'Yeti Survivor',ty:'Title'},
 {id:9,x:67,y:39,c:230,adj:[5,6],r:{it:['avalanche']},ic:'🏔️',nm:'Avalanche',ty:'Goal effect · cutscene'},
 {id:10,x:91,y:37,c:140,adj:[6],r:{myst:'coal'},ic:'❓',nm:'???',ty:'Mystery'},
 {id:11,x:22,y:17,c:300,adj:[7,8],r:{it:['krampus','t_krampus']},ic:'👹',nm:'Krampus Night',ty:'Goal effect + title'},
 {id:12,x:78,y:17,c:300,adj:[9,10],r:{it:['borealis']},ic:'🌌',nm:'Aurora Borealis',ty:'Goal effect · cutscene'},
 {id:13,x:50,y:19,c:450,need:[11,12],r:{it:['t_glacier'],coins:3000},ic:'💠',nm:'Heart of the Glacier',ty:'Final title + 3000 coins',core:1}];
const glB=id=>GL.find(b=>b.id===id)||(typeof GL0!=='undefined'&&GL0.find(b=>b.id===id))||(typeof GLD!=='undefined'&&GLD.find(b=>b.id===id))||{id,x:-99,y:-99,c:1,r:{}};
function glOpen(b){const d=wx().done;if(d.includes(b.id))return false;if(b.need)return b.need.every(i=>d.includes(i));if(b.adj)return b.adj.some(i=>d.includes(i));return true}
function glDot(){const b=$('wintb');if(!b)return;const w=wx(),can=WON()&&GL.some(x=>glOpen(x)&&w.f>=Math.min(Math.ceil(x.c/6),x.c-(w.sp[x.id]||0)));b.classList.toggle('wdot',!!can)}
document.body.insertAdjacentHTML('beforeend',`<div id="glac" class="screen hide"><div class="card glc">
<div class="glh"><h1>❄ THE GLACIER</h1><p class="sub">Something is frozen in the ice. Earn <b>Frost</b> by playing, then click a block to chip at it. Each block you break opens the ones behind it. Break through to the Heart.</p>
<div class="glst"><span id="glf">❄ 0</span><span id="glt"></span><button id="glhow" class="ghost">How do I get Frost?</button></div><div id="glhowt" class="hide">Every make ❄2 · perfect ❄3 · block ❄3 · ankle break ❄4 · win vs bot ❄15 · online win ❄25 · ranked win ❄35 · any online loss ❄6 · first game each day ❄+30</div></div>
<div id="glw"><svg id="gll" viewBox="0 0 100 100" preserveAspectRatio="none"></svg><div id="glsn"></div></div>
<button id="glback">Back</button></div></div>
<div id="glrev" class="hide"><div class="glrc"><div id="glri"></div><small id="glrt"></small><h2 id="glrn"></h2><p id="glrd"></p><div id="glrb"></div></div></div>`);
SCR.push('glac');
{const s=$('glsn');for(let i=0;i<40;i++){const f=document.createElement('i');f.style.left=Math.random()*100+'%';f.style.animationDuration=6+Math.random()*8+'s';f.style.animationDelay=-Math.random()*14+'s';f.style.opacity=.3+Math.random()*.6;f.style.width=f.style.height=2+Math.random()*4+'px';s.append(f)}}
function glCracks(seed){let s=seed*9301+49297;const r=()=>((s=(s*9301+49297)%233280)/233280);const out=[];for(let i=0;i<7;i++){let x=50,y=50,a=r()*6.283,d='M50 50';for(let k=0;k<5;k++){a+=(r()-.5)*1.2;x+=Math.cos(a)*(8+r()*6);y+=Math.sin(a)*(8+r()*6);d+=' L'+x.toFixed(1)+' '+y.toFixed(1)}out.push(d)}return out}
function renderGlac(){const w=wx(),box=$('glw'),on=WON();$('glf').textContent='❄ '+w.f+' Frost';
  const ms=WEND-Date.now(),dd=Math.floor(ms/864e5),hh=Math.floor(ms/36e5)%24;$('glt').textContent=on?'Melts in '+dd+'d '+hh+'h':'The Glacier has frozen over. See you next winter.';
  box.querySelectorAll('.ice').forEach(e=>e.remove());let L='';
  GL.forEach(b=>(b.adj||b.need||[]).forEach(a=>{const o=glB(a),lit=w.done.includes(a);L+='<line x1="'+o.x+'" y1="'+o.y+'" x2="'+b.x+'" y2="'+b.y+'" class="'+(lit?'lit':'')+(b.need?' need':'')+'"/>'}));$('gll').innerHTML=L;
  GL.forEach(b=>{const done=w.done.includes(b.id),open=on&&glOpen(b),sp=w.sp[b.id]||0,fr=done?1:sp/b.c,d=document.createElement('div');d.className='ice'+(done?' done':open?' open':' locked')+(b.core?' core':'');d.style.left=b.x+'%';d.style.top=b.y+'%';d.style.setProperty('--f',fr);
    const cr=glCracks(b.id),nc=done?0:Math.ceil(fr*cr.length);
    d.innerHTML='<div class="ib"><span class="ri">'+(done?(b.r.myst?GLMY[b.r.myst][0]:b.ic):(b.r.myst?'❓':b.ic))+'</span><svg viewBox="0 0 100 100">'+cr.slice(0,nc).map(p=>'<path d="'+p+'"/>').join('')+'</svg></div><b>'+(done?(b.r.myst?GLMY[b.r.myst][1]:b.nm):b.r.myst?'???':b.nm)+'</b><small>'+(done?'✓ '+b.ty:open?'❄ '+(b.c-sp)+' left':b.need?'🔒 Break both sides':'🔒 Break a block below')+'</small>';
    if(open)d.onclick=()=>glHit(b,d);else if(done)d.onclick=()=>glReveal(b,1);box.append(d)});glDot()}
function glSfx(big){try{const A=mkAud();if(!A)return;aNoise(A,0,big?.5:.09,big?.45:.25,big?1500:3000,9000,'highpass');aTone(A,big?900:1600+Math.random()*900,0,big?.8:.12,'sine',big?.08:.05,big?300:700);if(big)[88,92,95,100].forEach((m,i)=>aTone(A,mid(m),.05+i*.06,.7,'sine',.04))}catch(e){}}
function glShards(d,n,big){const r=d.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height*.4;for(let i=0;i<n;i++){const s=document.createElement('i');s.className='shard';const sz=(big?14:5)+Math.random()*(big?26:8);s.style.cssText='left:'+cx+'px;top:'+cy+'px;width:'+sz+'px;height:'+sz*(.6+Math.random())+'px';document.body.append(s);
  const a=Math.random()*6.283,v=(big?160:50)+Math.random()*(big?260:90);s.animate([{transform:'translate(-50%,-50%) rotate(0)',opacity:1},{transform:'translate('+(Math.cos(a)*v-50)+'%,'+(Math.sin(a)*v+v*.6)+'px) rotate('+(Math.random()*720-360)+'deg)',opacity:0}],{duration:big?1100:550,easing:'cubic-bezier(.2,.7,.4,1)'}).onfinish=()=>s.remove()}}
function glHit(b,d){const w=wx(),left=b.c-(w.sp[b.id]||0);if(w.f<=0){d.classList.remove('nope');void d.offsetWidth;d.classList.add('nope');toast('Not enough Frost. Play some games to earn more ❄');return}
  const sp=Math.min(Math.ceil(b.c/6),left,w.f);w.f-=sp;w.sp[b.id]=(w.sp[b.id]||0)+sp;glSfx(0);glShards(d,9,0);d.classList.remove('hit');void d.offsetWidth;d.classList.add('hit');
  if(w.sp[b.id]>=b.c){w.done.push(b.id);delete w.sp[b.id];glSfx(1);glShards(d,26,1);d.classList.add('boom');ecoSave(1);setTimeout(()=>{glGrant(b);renderGlac()},380)}else{ecoSave();setTimeout(renderGlac,140)}}
function glGrant(b){const r=b.r;(r.it||[]).forEach(id=>{if(!ECO.own.includes(id))ECO.own.push(id)});if(r.coins){ECO.coins+=r.coins;$('cn').textContent=ECO.coins}
  if(r.myst==='yeti'){wScare('yeti');ECO.coins+=200;wx().f+=60;$('cn').textContent=ECO.coins;setTimeout(()=>glReveal(b),1100);ecoSave(1);return}
  if(r.myst==='fortune'){ECO.coins+=1500;$('cn').textContent=ECO.coins;glCoins()}
  if(r.myst==='coal'){if(!ECO.own.includes('coal'))ECO.own.push('coal');wx().f+=80;glReveal({ic:'🪨',nm:'A lump of coal…',ty:'Krampus says you were naughty',r:{}},0,1);setTimeout(()=>{wScare('krampus');setTimeout(()=>glReveal(b),1050)},1600);ecoSave(1);return}
  autoUnlock();ecoSave(1);glReveal(b)}
function glCoins(){for(let i=0;i<46;i++){const c=document.createElement('i');c.className='gcoin';c.textContent='🪙';c.style.left=Math.random()*100+'vw';document.body.append(c);c.animate([{transform:'translateY(-10vh) rotate(0)'},{transform:'translateY(110vh) rotate('+(Math.random()*900)+'deg)'}],{duration:1400+Math.random()*1300,delay:Math.random()*500,easing:'cubic-bezier(.4,0,.8,.6)'}).onfinish=()=>c.remove()}}
const GLMY={yeti:['🦍','Yeti attack!','You survived. +200 coins and +60 Frost back'],fortune:['💰','Frozen Fortune','+1500 coins'],coal:['🪨','Lump of Coal (ball) + 80 Frost','…then it caught fire. Krampus was only joking']};
function glReveal(b,again,noBtn){const r=b.r||{},m=r.myst&&GLMY[r.myst];$('glri').textContent=m?m[0]:b.ic;$('glrn').textContent=m?m[1]:b.nm;$('glrt').textContent=m?'Mystery block':b.ty;
  const its=(r.it||[]).concat(r.myst==='coal'?['coal']:[]);$('glrd').textContent=m?m[2]:its.length?'Winter exclusive. Yours forever.':(b.ty||'');const bx=$('glrb');bx.textContent='';
  its.forEach(id=>{for(const c in CATS)if(CATS[c][id]){const bt=document.createElement('button');const on=ECO.eq[c]===id;bt.textContent=on?'Equipped ✓':'Equip '+CATS[c][id][0];bt.disabled=on;bt.onclick=()=>{ECO.eq[c]=id;ecoSave(1);applySkin();glReveal(b,again)};bx.append(bt)}});
  if(!noBtn){const ok=document.createElement('button');ok.className='ghost';ok.textContent=again?'Close':'Awesome';ok.onclick=()=>$('glrev').classList.add('hide');bx.append(ok)}
  const e=$('glrev');e.classList.remove('hide');e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');if(noBtn)setTimeout(()=>e.classList.add('hide'),1500)}
$('glhow').onclick=()=>$('glhowt').classList.toggle('hide');$('glback').onclick=()=>show('menu');$('glrev').onclick=e=>{if(e.target.id==='glrev')$('glrev').classList.add('hide')};
$('rankb').insertAdjacentHTML('afterend','<button id="wintb">❄ The Glacier <small>Winter event</small></button>');
$('wintb').onclick=()=>{if(!prof){toast('Log in to join the winter event');return}renderGlac();show('glac')};
{const m=$('menu');const sn=document.createElement('div');sn.id='msnow';for(let i=0;i<34;i++){const f=document.createElement('i');f.style.left=Math.random()*100+'%';f.style.animationDuration=7+Math.random()*9+'s';f.style.animationDelay=-Math.random()*16+'s';f.style.width=f.style.height=2+Math.random()*4+'px';f.style.opacity=.25+Math.random()*.5;sn.append(f)}m.prepend(sn);setInterval(()=>{sn.style.display=WON()?'':'none';$('wintb').style.display=WON()||(ECO.wx&&ECO.wx.done&&ECO.wx.done.length)?'':'none'},3000)}
// settings: jumpscares toggle
$('pu').insertAdjacentHTML('beforeend','<label class="opt check"><input id="scr" type="checkbox">Jumpscares in winter goal effects (yours and your opponent’s)</label>');
$('scr').checked=scareOn();$('scr').onchange=()=>{try{localStorage.setItem('hoops.scare',$('scr').checked?'1':'0')}catch(e){}};
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#frostc{position:absolute;top:66px;left:22px;font-size:18px;font-weight:800;background:#06142acc;padding:5px 13px;border-radius:999px;color:#9fe6ff;border:1px solid #6ad0ff55;box-shadow:0 0 16px #3ab8ff33}#frostc b{color:#fff}.fgain{position:absolute;left:100%;margin-left:8px;color:#9fe6ff;animation:cg 1.1s ease-out forwards}
#wintb{position:relative;background:linear-gradient(135deg,#bfe8ff,#5aa8ff 45%,#7a5aff)!important;color:#041428!important;font-weight:900!important;letter-spacing:1px;box-shadow:0 0 24px #6ad0ff66,inset 0 0 0 1px #ffffff88;overflow:hidden}
#wintb small{display:block;font-size:10px;letter-spacing:3px;opacity:.75}#wintb::after{content:'';position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,#ffffffaa 50%,transparent 70%);transform:translateX(-100%);animation:wsh 3s ease-in-out infinite}@keyframes wsh{60%,100%{transform:translateX(100%)}}
#wintb.wdot::before{content:'';position:absolute;top:8px;right:10px;width:11px;height:11px;border-radius:50%;background:#ff3a6a;box-shadow:0 0 10px #ff3a6a;animation:wpulse 1.2s infinite}
#msnow{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0}#msnow i,#glsn i{position:absolute;top:-10px;border-radius:50%;background:#fff;box-shadow:0 0 6px #fff;animation:wfall linear infinite}@keyframes wfall{to{transform:translate(40px,105vh)}}
#glac .glc{width:min(97vw,1080px)!important;background:linear-gradient(180deg,#0b1a33,#06101f)!important;border:1px solid #6ad0ff44!important;box-shadow:0 0 60px #3ab8ff22,0 20px 60px #000a}
#glac h1{background:linear-gradient(90deg,#fff,#9fe6ff,#7a8cff,#fff)!important;background-size:300% 100%!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;filter:drop-shadow(0 0 12px #6ad0ff88)}
.glh .sub{max-width:720px;margin:0 auto}.glst{display:flex;gap:14px;justify-content:center;align-items:center;flex-wrap:wrap;margin-top:8px}#glf{font:900 22px Oswald,system-ui,sans-serif;color:#9fe6ff;text-shadow:0 0 12px #3ab8ff}#glt{color:#8aa;font-size:13px}#glhow{width:auto!important;padding:7px 14px!important;font-size:12px!important}#glhowt{font-size:12px;color:#bfe8ff;margin-top:8px}
#glw{position:relative;height:min(62vh,600px);min-height:420px;border-radius:22px;overflow:hidden;background:radial-gradient(ellipse at 50% 10%,#7ad8ff33,transparent 55%),radial-gradient(ellipse at 50% 110%,#1a3a6a,#08142a 60%),linear-gradient(180deg,#0e2444,#061224);box-shadow:inset 0 0 80px #000c,inset 0 0 0 1px #9fe6ff22}
#glw::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(115deg,#ffffff05 0 2px,transparent 2px 40px),repeating-linear-gradient(65deg,#9fe6ff06 0 1px,transparent 1px 55px);pointer-events:none}
#gll{position:absolute;inset:0;width:100%;height:100%}#gll line{stroke:#9fe6ff22;stroke-width:.5;stroke-dasharray:1.5 1.5}#gll line.lit{stroke:#9fe6ffcc;stroke-dasharray:none;filter:drop-shadow(0 0 1px #6ad0ff)}#gll line.need{stroke:#c89aff55}#gll line.need.lit{stroke:#d8b0ff}
#glsn{position:absolute;inset:0;pointer-events:none}
.ice{position:absolute;transform:translate(-50%,-50%);width:clamp(74px,11%,118px);display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center;z-index:2}
.ice .ib{position:relative;width:100%;aspect-ratio:1;border-radius:18px;background:linear-gradient(145deg,#e8f8ffdd,#8fd0f0bb 45%,#4a8ec8aa);box-shadow:inset 0 0 0 2px #ffffffaa,inset -8px -10px 18px #2a5a9a88,0 8px 22px #0008;overflow:hidden;clip-path:polygon(8% 0,92% 4%,100% 30%,96% 92%,70% 100%,6% 96%,0 60%)}
.ice .ib::after{content:'';position:absolute;inset:0;background:linear-gradient(120deg,transparent 35%,#ffffffaa 48%,transparent 60%);transform:translateX(-120%);animation:wsh 4s ease-in-out infinite}
.ice .ri{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:clamp(30px,4.4vw,48px);filter:blur(calc(6px - var(--f)*4.5px)) saturate(.5);opacity:calc(.35 + var(--f)*.5)}
.ice svg{position:absolute;inset:0;width:100%;height:100%}.ice svg path{fill:none;stroke:#fff;stroke-width:1.6;filter:drop-shadow(0 0 2px #6ad0ff)}
.ice b{font-size:11px;color:#e8f8ff;letter-spacing:.5px;text-shadow:0 1px 3px #000}.ice small{font-size:10px;color:#9fe6ff}
.ice.open{cursor:pointer}.ice.open .ib{animation:ibreath 2.4s ease-in-out infinite}.ice.open:hover .ib{filter:brightness(1.15)}@keyframes ibreath{50%{box-shadow:inset 0 0 0 2px #fff,inset -8px -10px 18px #2a5a9a88,0 0 26px #6ad0ffaa}}
.ice.locked{opacity:.55;filter:grayscale(.4) brightness(.7)}.ice.locked .ib{background:linear-gradient(145deg,#6a8aa8aa,#2a4a6aaa)}
.ice.done .ib{background:radial-gradient(circle,#ffffff22,#6ad0ff22 60%,transparent);box-shadow:0 0 0 2px #9fe6ff66,0 0 30px #6ad0ff55;clip-path:none;border-radius:50%}.ice.done .ri{filter:none;opacity:1}.ice.done .ib::after{display:none}.ice.done{cursor:pointer}
.ice.core{width:clamp(96px,14%,150px)}.ice.core .ib{background:linear-gradient(145deg,#f4e8ffee,#a890ffbb 45%,#4a3aa8bb)}.ice.core.done .ib{box-shadow:0 0 0 2px #d8b0ff,0 0 50px #b070ff}
.ice.hit .ib{animation:ihit .18s}.ice.nope .ib{animation:inope .35s}.ice.boom .ib{animation:iboom .38s forwards}
@keyframes ihit{30%{transform:translate(-4px,2px) scale(.96)}60%{transform:translate(3px,-2px)}}@keyframes inope{25%,75%{transform:translateX(-6px)}50%{transform:translateX(6px)}}@keyframes iboom{to{transform:scale(1.5);opacity:0;filter:brightness(3)}}
.shard{position:fixed;z-index:99980;pointer-events:none;background:linear-gradient(135deg,#fff,#9fe6ff);clip-path:polygon(50% 0,100% 60%,30% 100%,0 40%);box-shadow:0 0 8px #6ad0ff}
.gcoin{position:fixed;top:0;z-index:99980;pointer-events:none;font-size:28px;font-style:normal}
#glrev{position:fixed;inset:0;z-index:99985;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#3ab8ff33,#000c 65%)}#glrev.hide{display:none}
.glrc{text-align:center;padding:28px 34px;border-radius:24px;background:linear-gradient(180deg,#10284a,#081428);border:1px solid #9fe6ff66;box-shadow:0 0 70px #3ab8ff55;min-width:min(88vw,380px)}
#glrev.pop .glrc{animation:rkz .55s cubic-bezier(.2,1.6,.4,1) both}#glri{font-size:92px;filter:drop-shadow(0 0 24px #6ad0ff)}#glrt{letter-spacing:4px;color:#9fe6ff;text-transform:uppercase}#glrn{margin:6px 0;font:900 34px Oswald,Impact,sans-serif;color:#fff;letter-spacing:2px}#glrd{color:#bcd}#glrb{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.jscare{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:#000;animation:jsbg .9s steps(3) both;pointer-events:none}.jscare canvas{width:min(125vw,125vh);height:min(125vw,125vh);animation:jsin .13s cubic-bezier(.2,2,.4,1) both,jssh .05s linear .13s infinite}
.jscare.out{opacity:0;transition:opacity .45s}@keyframes jsin{from{transform:scale(.35);filter:brightness(3)}}@keyframes jssh{0%{transform:translate(-9px,6px) scale(1.04)}50%{transform:translate(8px,-7px) scale(1.06)}100%{transform:translate(-6px,-4px) scale(1.05)}}@keyframes jsbg{0%{background:#fff}20%{background:#300}40%{background:#000}60%{background:#200}100%{background:#000}}
.wov{position:fixed;inset:0;z-index:9;pointer-events:none}.wov.wshat{animation:wshat .5s ease-out forwards}@keyframes wshat{0%{filter:brightness(1)}20%{filter:brightness(4)}100%{opacity:0;transform:scale(1.3)}}
.weyes{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);display:flex;gap:9vmin;opacity:0}.weyes i{width:7vmin;height:3.4vmin;border-radius:50%;background:radial-gradient(#e8fdff,#5ae0ff 45%,#0000 72%);box-shadow:0 0 6vmin 2vmin #3ac8ff88}.weyes i:first-child{transform:rotate(14deg)}.weyes i:last-child{transform:rotate(-14deg)}
.weyes.red{opacity:1;gap:4vmin}.weyes.red i{width:4vmin;height:1.6vmin;background:radial-gradient(#ffe070,#ff2a10 50%,#0000 72%);box-shadow:0 0 5vmin 1vmin #ff200088}`}));
// hook winter cutscenes into the existing cutscene system

// ===== DEC 2026 UPDATE 2: admin never depends on Firestore, frost/wheel gifts, NEWS channel, DMs, new stats, Christmas menu =====
// ---------- profile cache: if Firestore is over its daily limit you still log in as yourself (and stay admin) ----------
function profSave(){try{if(prof&&uid&&!prof.pending&&!prof.cached)localStorage.setItem('hoops.prof.'+uid,JSON.stringify(prof))}catch(e){}}
function profCached(u){try{return JSON.parse(localStorage.getItem('hoops.prof.'+u)||'null')}catch(e){return null}}
function profRetry(){if(profRetry.t)return;profRetry.t=setInterval(async()=>{if(!prof||!prof.cached||!uid){clearInterval(profRetry.t);profRetry.t=0;return}
  try{const s=await withTO(db.doc('users/'+uid).get({source:'server'}),10000,'Profile');if(s.exists){const c=prof;prof=Object.assign(s.data(),{});['made','perfects','blocks','ankles'].forEach(k=>prof[k]=Math.max(prof[k]||0,c[k]||0));profSave();clearInterval(profRetry.t);profRetry.t=0;adminInit();toast('Database is back: your account is fully synced')}}catch(e){}},60000)}
// ---------- RTDB player directory (replaces hundreds of Firestore reads for the player list, the admin console and name lookups) ----------
let DIR={},DIRT=0;
async function dirLoad(force){if(!rtdb)return DIR;if(!force&&Date.now()-DIRT<60000&&Object.keys(DIR).length)return DIR;
  try{const s=await withTO(rtdb.ref('dir').once('value'),10000,'Loading players');DIR=s.val()||{};DIRT=Date.now();for(const k in DIR)nuSet(DIR[k].n,k)}catch(e){console.warn('dir',e)}return DIR}
function dirPublish(){if(!rtdb||!uid||!prof||!prof.id||prof.pending)return;const e={n:String(prof.name).slice(0,20),i:prof.id},k='hoops.dir.'+uid,v=JSON.stringify(e);
  try{if(localStorage.getItem(k)===v)return}catch(x){}rtdb.ref('dir/'+uid).set(e).then(()=>{try{localStorage.setItem(k,v)}catch(x){}}).catch(()=>{})}
async function dirFind(n){await dirLoad();const s=String(n).toLowerCase().trim();
  if(/^#\d+$/.test(s)){const i=+s.slice(1);for(const k in DIR)if(DIR[k].i===i)return k;return null}
  const hits=Object.keys(DIR).filter(k=>String(DIR[k].n||'').toLowerCase()===s);if(hits.length>1)throw new Error('More than one player is called '+n+'. Use their number instead, like #12');return hits[0]||null}
const _loadUL0=loadUL;
loadUL=async function(){await dirLoad();if(!Object.keys(DIR).length)return _loadUL0();const old={};UL.forEach(p=>old[p.u]=p);
  UL=Object.keys(DIR).map(k=>Object.assign({},old[k]||{},{u:k,name:DIR[k].n,id:DIR[k].i}));renderSide()};
fetchMissing=function(){if(!db)return;const miss=Object.keys(PRES).filter(k=>{const p=UL.find(x=>x.u===k);return(!p||!p._pf)&&!PMISS.has(k)}).slice(0,12);miss.forEach(k=>PMISS.add(k));
  miss.forEach(async k=>{try{const d=await withTO(db.doc('profiles/'+k).get(),10000,'p');if(d.exists){const p=UL.find(x=>x.u===k);if(p)Object.assign(p,d.data(),{_pf:1});else UL.push(Object.assign({u:k,_pf:1},d.data()));renderSide()}}catch(e){}})};
loadUsers=async function(){const box=$('conu');if(!rtdb)return;
  try{const[d,pr]=await Promise.all([dirLoad(true),rtdb.ref('presence').once('value')]),on=pr.val()||{},rows=[],st=k=>on[k]?(on[k].s==='bot'?'in game':on[k].s):'offline';
    for(const k in d)rows.push({n:d[k].n||'?',i:d[k].i||0,s:st(k),u:k});for(const k in on)if(!d[k])rows.push({n:NAMES[k]||'(not in list yet)',i:0,s:st(k),u:k});
    rows.sort((a,b)=>(a.s==='offline')-(b.s==='offline')||a.i-b.i);box.textContent='';
    if(!Object.keys(d).length){const h=document.createElement('div');h.className='cu';h.textContent='Player list is empty: run /syncdir once (owner) to fill it.';box.append(h)}
    rows.forEach(r=>{const dv=document.createElement('div'),dot=document.createElement('i'),nm=document.createElement('span'),s2=document.createElement('em');dv.className='cu';dot.className='dot '+r.s.replace(' ','');nm.textContent=(r.i?'#'+r.i+'  ':'')+r.n;s2.textContent=r.s;dv.append(dot,nm,s2);
      dv.onclick=()=>{const v=$('conin').value.trim();$('conin').value=(v&&/^\/\S+(\s+(shots|jump|steals|blocks|dribble|all|[\d.]+|off))?$/.test(v)?v+' ':'/status ')+r.n;$('conin').focus()};dv.ondblclick=()=>openProfile(r.u);box.appendChild(dv)})}
  catch(e){box.textContent='Could not load players: '+(e.message||e)}};
// ---------- owner detection that does not need Firestore: the Realtime Database "admin" node holds the owner's uid ----------
var OWNRT=false;
const _adminInit0=adminInit;
adminInit=function(){if(!prof){OWNRT=false;adminInit.chk=null}_adminInit0();
  if(prof&&uid&&rtdb&&adminInit.chk!==uid){adminInit.chk=uid;rtdb.ref('admin').once('value').then(s=>{if(s.val()===uid&&!OWNRT){OWNRT=true;_adminInit0()}}).catch(()=>{})}};
// ---------- gifts through the Realtime Database (no Firestore at all): per-player inbox + broadcast to everyone ----------
function giftListen(){if(!rtdb||!uid||giftListen.u===uid)return;giftListen.u=uid;
  rtdb.ref('gifts/'+uid).on('child_added',s=>{const v=s.val();let g=null;try{g=JSON.parse(v.m)}catch(e){}if(g)recvGift(g);s.ref.remove().catch(()=>{})},()=>{});
  if(!ECO.gat)ECO.gat=Date.now()-3*864e5;
  rtdb.ref('giftall').limitToLast(10).on('child_added',s=>{const v=s.val()||{};if(!(+v.t>(ECO.gat||0)))return;let g=null;try{g=JSON.parse(v.m)}catch(e){}if(g){g.i=g.i||s.key;recvGift(g)}ECO.gat=Math.max(ECO.gat||0,+v.t||0);ecoSave()},()=>{})}
const _recvGift0=recvGift;
recvGift=function(g){if(!g||typeof g!=='object')return;ECO.gs=ECO.gs||[];if(g.i&&ECO.gs.includes(g.i))return;
  if(g.fr||g.wr){if(g.i){ECO.gs.push(g.i);if(ECO.gs.length>300)ECO.gs.shift()}
    if(+g.fr){wx().f=Math.max(0,wx().f+Math.floor(+g.fr));toast((+g.fr>0?'❄ An admin sent you '+Math.floor(+g.fr):'❄ An admin removed '+(-Math.floor(+g.fr)))+' Frost');try{glDot()}catch(e){}}
    if(g.wr){ECO.wh=Object.assign({},ECO.wh||{},{last:0});toast('🎡 Your daily wheel spin was reset: spin again!');try{refreshDots()}catch(e){}}
    ecoSave(1);return}
  _recvGift0(g)};
async function giftOp(c,w){const all=(w[0]||'').toLowerCase()==='all',gid=Date.now().toString(36)+Math.random().toString(36).slice(2,6);let label,live;
  if(c==='give'){const id=(w[1]||'').toLowerCase();if(!ITEM(id))throw new Error('Unknown item. /items lists the ids');label='gave '+nameOf(id);live={i:gid,own:id}}
  else if(c==='setcoins'){const v=Math.max(0,Math.floor(+w[1]));if(!isFinite(v)||w[1]===undefined)throw new Error('Usage: /setcoins <user|all> <n>');label='set coins to '+v;live={i:gid,set:v,adm:Date.now()}}
  else if(c==='frost'){const a=Math.floor(+w[1]);if(!isFinite(a)||!a)throw new Error('Usage: /frost <user|all> <n>   (negative takes Frost away)');label=(a>0?'gave ':'took ')+Math.abs(a)+' Frost';live={i:gid,fr:a}}
  else if(c==='resetwheel'){label='reset the daily wheel';live={i:gid,wr:1}}
  else{const a=Math.floor(+w[1]);if(!isFinite(a)||!a)throw new Error('Usage: /addcoins <user|all> <n>');label='added '+a+' coins';live={i:gid,a}}
  if(!w[0])throw new Error('Usage: /'+c+' <user|all|#id> ...');const pay={m:JSON.stringify(live),t:TS()};
  if(all){await withTO(rtdb.ref('giftall').push(pay),10000,'Sending');return conLog(label+' for everyone (online players get it now, everyone else when they next log in)')}
  const n=w[0],t=await findUid(n);if(t===uid){recvGift(live);return conLog(label+' for you')}
  await withTO(rtdb.ref('gifts/'+t).push(pay),10000,'Sending');return conLog(label+' for '+n+' (instant if they are online, otherwise the moment they log in)')}
// login hook: runs once a profile is loaded
const _listenCmds0=listenCmds;
listenCmds=function(){_listenCmds0();try{profSave();giftListen();dirPublish();dmListen();annListen();if(rtdb&&uid)rtdb.ref('bans/'+uid).once('value').then(s=>{if(s.exists())banScreen()}).catch(()=>{})}catch(e){console.warn(e)}};
// ---------- chat filter for DMs and comments ----------
const BADW=['fuck','shit','bitch','cunt','nigger','nigga','faggot','fag','retard','whore','slut','dick','pussy','cock','asshole','bastard','kys','rape'];
function cleanTx(s){s=String(s||'').replace(/[\u0000-\u001f]/g,' ').trim();BADW.forEach(w=>{s=s.replace(new RegExp(w.split('').join('[^a-z0-9]?'),'gi'),m=>m[0]+'*'.repeat(m.length-1))});return s}
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function ago(t){const s=Math.max(0,(nowS()-t)/1000);return s<60?'now':s<3600?Math.floor(s/60)+'m':s<86400?Math.floor(s/3600)+'h':new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric'})}
const ADMQ=()=>isAdmin();

// ---------- 📢 NEWS: announcements channel with comments ----------
let ANN=[],ANNOPEN={},ANNC={},annLastSend=0;
document.body.insertAdjacentHTML('beforeend',`<div id="news" class="screen hide"><div class="card chcard"><div class="chh"><h1>📢 News</h1><p class="sub">Updates from the 54’s Hoops team. Tap a post to read and leave comments.</p></div>
<div id="annpost" class="hide"><textarea id="annin" maxlength="600" placeholder="Write a new announcement (admin)"></textarea><button id="annsend">Post</button></div><div id="annl"></div><button id="newsback">Back</button></div></div>`);
SCR.push('news');
function annListen(){if(!rtdb||annListen.on)return;annListen.on=1;rtdb.ref('ann').limitToLast(15).on('value',s=>{const v=s.val()||{};ANN=Object.keys(v).map(k=>Object.assign({k},v[k])).sort((a,b)=>b.t-a.t);if(!$('news').classList.contains('hide'))renderNews();annDot()},()=>{})}
function annSeen(){try{return+localStorage.getItem('hoops.annseen')||0}catch(e){return 0}}
function annDot(){const b=$('newsb');if(b)b.querySelector('.nd').classList.toggle('hide',!(ANN.length&&ANN[0].t>annSeen()))}
function renderNews(){const box=$('annl');$('annpost').classList.toggle('hide',!ADMQ());box.textContent='';if(!ANN.length){box.innerHTML='<p class="help">No announcements yet.</p>';return}
  ANN.forEach(a=>{const d=document.createElement('div');d.className='annp'+(ANNOPEN[a.k]?' open':'');const cs=ANNC[a.k]||[];
    d.innerHTML='<div class="annh"><span class="annav">🏀</span><div><b>54’s Hoops</b><small>'+esc(a.n?'posted by '+a.n+' · ':'')+ago(a.t)+'</small></div>'+(ADMQ()?'<button class="annx" title="Delete post">🗑</button>':'')+'</div><div class="annx2">'+esc(a.x)+'</div>'+
      '<button class="annct">💬 '+(ANNOPEN[a.k]?'Hide comments':'Comments'+(cs.length?' ('+cs.length+')':''))+'</button><div class="annc"></div>';
    d.querySelector('.annct').onclick=()=>{ANNOPEN[a.k]=!ANNOPEN[a.k];if(ANNOPEN[a.k])annWatch(a.k);renderNews()};
    const x=d.querySelector('.annx');if(x)x.onclick=()=>{if(confirm('Delete this announcement and its comments?')){rtdb.ref('ann/'+a.k).remove();rtdb.ref('annc/'+a.k).remove().catch(()=>{})}};
    if(ANNOPEN[a.k]){const c=d.querySelector('.annc');cs.forEach(m=>{const r=document.createElement('div');r.className='annm';r.innerHTML='<b>'+esc(m.n)+'</b><span>'+esc(m.m)+'</span><small>'+ago(m.t)+'</small>'+((m.u===uid||ADMQ())?'<button title="Delete">✕</button>':'');
        const del=r.querySelector('button');if(del)del.onclick=()=>rtdb.ref('annc/'+a.k+'/'+m.k).remove().catch(e=>toast('Could not delete: '+(e.code||e.message)));c.append(r)});
      const f=document.createElement('div');f.className='annf';f.innerHTML='<input maxlength="200" placeholder="Write a comment…"><button>Send</button>';const inp=f.querySelector('input');
      const send=()=>{const tx=cleanTx(inp.value);if(!tx)return;if(Date.now()-annLastSend<3000){toast('Slow down a little');return}if(!prof||prof.pending){toast('Log in to comment');return}annLastSend=Date.now();
        rtdb.ref('annc/'+a.k).push({u:uid,n:myName().slice(0,20),m:tx.slice(0,200),t:TS()}).then(()=>{inp.value=''}).catch(e=>toast('Comment blocked: '+(e.code||e.message)+' (database rules need the News update)'))};
      f.querySelector('button').onclick=send;inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')send()};c.append(f)}
    box.append(d)})}
function annWatch(k){if(ANNC['_w'+k])return;ANNC['_w'+k]=1;rtdb.ref('annc/'+k).limitToLast(100).on('value',s=>{const v=s.val()||{};ANNC[k]=Object.keys(v).map(x=>Object.assign({k:x},v[x])).sort((a,b)=>a.t-b.t);if(!$('news').classList.contains('hide'))renderNews()},()=>{})}
$('annsend').onclick=async()=>{const tx=$('annin').value.trim();if(!tx)return;try{await runCmd('/announce '+tx);$('annin').value='';toast('Posted')}catch(e){toast(e.message)}};
$('annin').onkeydown=e=>e.stopPropagation();
$('newsback').onclick=()=>show('menu');
function openNews(){annListen();renderNews();show('news');if(ANN.length)try{localStorage.setItem('hoops.annseen',String(ANN[0].t))}catch(e){}annDot()}
$('ann').style.cursor='pointer';$('ann').addEventListener('click',()=>{if(prof)openNews()});

// ---------- 💬 DIRECT MESSAGES (friends) + admin viewer ----------
const cidOf=(a,b)=>a<b?a+'_'+b:b+'_'+a;
let DMI={},DMV={who:null,other:null,spy:false,ref:null},DMFR=[],dmLastSend=0;
document.body.insertAdjacentHTML('beforeend',`<div id="dms" class="screen hide"><div class="card dmcard"><div class="dmtop"><h1>💬 Messages</h1><button id="dmsback" class="ghost">Back</button></div>
<div id="dmspy" class="hide"></div><div class="dmwrap"><div id="dml"></div><div id="dmt"><div id="dmth"></div><div id="dmmsgs"><p class="help">Pick a friend on the left to start chatting.</p></div>
<div id="dmf"><input id="dmin" maxlength="300" placeholder="Message…"><button id="dmsend">Send</button></div></div></div></div></div>`);
SCR.push('dms');
function dmListen(){if(!rtdb||!uid||dmListen.u===uid)return;dmListen.u=uid;let first=true;
  rtdb.ref('dmi/'+uid).on('value',s=>{const v=s.val()||{},prev=DMI;DMI=v;
    if(!first)for(const k in v){const o=prev[k];if(v[k].r===1&&(!o||o.t!==v[k].t)&&!(DMV.other===k&&!DMV.spy&&!$('dms').classList.contains('hide')))toast('💬 '+(v[k].n||'Someone')+': '+(v[k].l||''))}
    first=false;dmDot();if(!$('dms').classList.contains('hide')&&!DMV.spy)renderDMList()},()=>{})}
function dmDot(){const n=Object.values(DMI).filter(x=>x&&x.r===1).length,b=$('dmb');if(b)b.querySelector('.nd').classList.toggle('hide',!n)}
async function openDMs(target,targetName){if(!prof||prof.pending){toast('Log in to use messages');return}const spy=!!target&&target!==uid;DMV={who:spy?target:uid,other:null,spy,ref:null,name:targetName};
  $('dmspy').classList.toggle('hide',!spy);$('dmspy').textContent=spy?'🛡 Admin view: '+(targetName||'player')+'’s messages (read-only)':'';$('dmf').style.display='none';$('dmmsgs').innerHTML='<p class="help">'+(spy?'Pick a conversation.':'Pick a friend on the left to start chatting.')+'</p>';$('dmth').textContent='';
  show('dms');if(spy){$('dml').innerHTML='<p class="help">Loading…</p>';try{const s=await withTO(rtdb.ref('dmi/'+target).once('value'),10000,'Loading');DMV.list=s.val()||{}}catch(e){DMV.list={};$('dml').innerHTML='<p class="help">Could not load: '+esc(e.code||e.message)+'</p>';return}}
  else{DMFR=[];try{const s=await withTO(SOC(uid).get(),8000,'Friends');DMFR=(s.exists&&s.data().friends)||[]}catch(e){}}
  renderDMList()}
function dmName(k){const d=DIR[k]||{};return(DMI[k]&&DMI[k].n)||(DMV.list&&DMV.list[k]&&DMV.list[k].n)||d.n||NAMES[k]||'Player'}
function renderDMList(){const box=$('dml');box.textContent='';const L=DMV.spy?(DMV.list||{}):DMI,keys=new Set(Object.keys(L));if(!DMV.spy)DMFR.forEach(f=>keys.add(f));
  const arr=[...keys].map(k=>({k,v:L[k]||null})).sort((a,b)=>((b.v&&b.v.t)||0)-((a.v&&a.v.t)||0));
  if(!arr.length){box.innerHTML='<p class="help">'+(DMV.spy?'No conversations.':'Add friends from their profile to message them.')+'</p>';return}
  arr.forEach(({k,v})=>{const d=document.createElement('div');d.className='dmr'+(DMV.other===k?' on':'')+(v&&v.r===1&&!DMV.spy?' un':'');const on=PRES&&PRES[k];
    d.innerHTML='<span class="dmav">'+esc(dmName(k).slice(0,1).toUpperCase())+(on?'<i></i>':'')+'</span><div><b>'+esc(dmName(k))+'</b><small>'+esc(v?v.l||'':'Say hi 👋')+'</small></div><em>'+(v?ago(v.t):'')+'</em>';d.onclick=()=>openThread(k);box.append(d)})}
function openThread(k){if(DMV.ref){DMV.ref.off();DMV.ref=null}DMV.other=k;renderDMList();const cid=cidOf(DMV.who,k);$('dmth').innerHTML='<b>'+esc(dmName(k))+'</b>'+(DMV.spy?'<small> with '+esc(DMV.name||'player')+'</small>':'');
  $('dmf').style.display=DMV.spy?'none':'flex';$('dmmsgs').innerHTML='<p class="help">Loading…</p>';
  DMV.ref=rtdb.ref('dm/'+cid).limitToLast(100);DMV.ref.on('value',s=>{const v=s.val()||{},L=Object.keys(v).map(x=>Object.assign({k:x},v[x])).sort((a,b)=>a.t-b.t),box=$('dmmsgs');box.textContent='';
    if(!L.length)box.innerHTML='<p class="help">No messages yet.</p>';let lastDay='';
    L.forEach(m=>{const day=new Date(m.t).toDateString();if(day!==lastDay){lastDay=day;const dd=document.createElement('div');dd.className='dmday';dd.textContent=new Date(m.t).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});box.append(dd)}
      const b=document.createElement('div');b.className='dmm '+(m.f===DMV.who?'me':'them');b.innerHTML='<span>'+esc(m.m)+'</span><small>'+new Date(m.t).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})+'</small>'+(ADMQ()?'<button title="Delete message (admin)">✕</button>':'');
      const x=b.querySelector('button');if(x)x.onclick=()=>rtdb.ref('dm/'+cid+'/'+m.k).remove().catch(e=>toast(e.code||e.message));box.append(b)});box.scrollTop=box.scrollHeight},e=>{$('dmmsgs').innerHTML='<p class="help">Could not load: '+esc(e.code||e.message)+'</p>'});
  if(!DMV.spy&&DMI[k]&&DMI[k].r===1)rtdb.ref('dmi/'+uid+'/'+k+'/r').set(0).catch(()=>{})}
async function dmSend(){const k=DMV.other,tx=cleanTx($('dmin').value);if(!k||!tx||DMV.spy)return;if(Date.now()-dmLastSend<700)return;dmLastSend=Date.now();
  const cid=cidOf(uid,k),me=myName().slice(0,20),l=tx.slice(0,60);$('dmin').value='';
  try{await withTO(rtdb.ref('dm/'+cid).push({f:uid,m:tx.slice(0,300),t:TS()}),10000,'Sending');
    await rtdb.ref().update({['dmi/'+uid+'/'+k]:{n:dmName(k).slice(0,20),l,t:TS(),r:0},['dmi/'+k+'/'+uid]:{n:me,l,t:TS(),r:1}})}catch(e){toast('Message not sent: '+(e.code||e.message)+' (database rules need the DM update)');$('dmin').value=tx}}
$('dmsend').onclick=dmSend;$('dmin').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')dmSend()};
$('dmsback').onclick=()=>{if(DMV.ref){DMV.ref.off();DMV.ref=null}const sp=DMV.spy,w=DMV.who;DMV={who:null,other:null};if(sp&&w)openProfile(w);else show('menu')};
// profile buttons: message a friend, admin can view anyone's DMs
const _renderProfile0=renderProfile;
renderProfile=function(u,d,me,st){_renderProfile0(u,d,me,st);const bx=$('pfbtn');if(!bx||u===uid)return;const nm=d&&d.name||'Player';
  if(me&&(me.friends||[]).includes(u)){const b=document.createElement('button');b.className='pfab';b.innerHTML='<span>💬 Message</span>';b.onclick=()=>{openDMs();setTimeout(()=>openThread(u),300)};bx.prepend(b)}
  if(isAdmin()){const b=document.createElement('button');b.className='pfab';b.innerHTML='<span>🛡 View '+esc(nm)+'’s DMs</span>';b.onclick=()=>openDMs(u,nm);bx.append(b)}};
// menu buttons
$('wintb').insertAdjacentHTML('afterend','<button id="newsb">News<i class="nd hide"></i></button><button id="dmb">Messages<i class="nd hide"></i></button>');
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'#menu .card>#newsb,#menu .card>#dmb{grid-column:span 1;order:5;padding:14px 4px!important;font-size:12px!important;letter-spacing:1px;background:#1b1530;box-shadow:none;border:1px solid #ffffff1f;display:flex;flex-direction:column;align-items:center;gap:4px;position:relative;line-height:1.2}#menu .card>#newsb:hover,#menu .card>#dmb:hover{background:#2a2050}#newsb::before{content:"📢";font-size:24px}#dmb::before{content:"💬";font-size:24px}'}));
$('newsb').onclick=()=>{if(!prof){toast('Log in first');return}openNews()};$('dmb').onclick=()=>openDMs();

// ---------- 📊 new stats screen ----------
function statsView(){if(!prof){alert('Log in to track stats');return}const s=ECO.st2||{},w=s.wins||0,l=s.losses||0,R0=myRk(),r=rankOf(R0.e),nx=RANKS.find(x=>x[0]>R0.e),pv=r[0];
  const ring=(v,lab,sub,c)=>'<div class="sring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="50" class="rbg"/><circle cx="60" cy="60" r="50" class="rfg" style="--c:'+c+';--v:'+v.toFixed(3)+'"/></svg><div><b data-n="'+Math.round(v*100)+'" data-s="%">0%</b><span>'+lab+'</span><small>'+sub+'</small></div></div>';
  const tiles=[['🎯','Shots made',prof.made||0,'#ff8a2a'],['✨','Perfect shots',prof.perfects||0,'#ffd23a'],['🛡️','Blocks',prof.blocks||0,'#5ab8ff'],['🦶','Ankles broken',prof.ankles||0,'#ff5aa8'],['🏀','Points scored',s.pts||0,'#ff6a3a'],['🖐️','Steals',s.steals||0,'#3dff9a'],['💥','Dunks',s.dunks||0,'#c87aff'],['🙌','Layups',s.layups||0,'#5ee0d0']];
  const mx=Math.max(1,...tiles.map(t=>t[2]));
  const mh=(Array.isArray(ECO.mh)?ECO.mh:[]).filter(m=>m.rk),hist=[R0.e];mh.forEach(m=>hist.push(hist[hist.length-1]-(m.d||0)));hist.reverse();const H2=hist.slice(-16);
  let spark='';if(H2.length>1){const lo=Math.min(...H2),hi=Math.max(...H2),sp=Math.max(1,hi-lo),pts=H2.map((e,i)=>(i/(H2.length-1)*280+10).toFixed(1)+','+(70-(e-lo)/sp*56).toFixed(1));
    spark='<svg class="spark" viewBox="0 0 300 80" preserveAspectRatio="none"><defs><linearGradient id="spg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="'+r[2]+'" stop-opacity=".45"/><stop offset="1" stop-color="'+r[2]+'" stop-opacity="0"/></linearGradient></defs><polygon points="10,78 '+pts.join(' ')+' 290,78" fill="url(#spg)"/><polyline points="'+pts.join(' ')+'" fill="none" stroke="'+r[2]+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>'}
  const g=wx(),gd=g.done.length,card=$('statp').querySelector('.card'),back=$('back');
  const ti=ECO.eq&&ECO.eq.title&&CATS.title&&CATS.title[ECO.eq.title]?CATS.title[ECO.eq.title][0]:'';
  card.className='card stv';card.innerHTML='<div class="sthero"><div class="stav">'+avPrevSVG(myAv())+'</div><div class="stid"><small>CAREER STATS</small><h1>#'+prof.id+' '+esc(prof.name)+'</h1>'+(ti?'<em>'+esc(ti)+'</em>':'')+rkChip(R0.e,R0.w,R0.l)+'</div>'+
    '<div class="strec"><b data-n="'+w+'">0</b><span>WINS</span></div><div class="strec l"><b data-n="'+l+'">0</b><span>LOSSES</span></div></div>'+
    '<div class="strings">'+ring(w+l?w/(w+l):0,'Win rate',w+'W · '+l+'L','#3dff7a')+ring(s.att?(s.fgm||0)/s.att:0,'Field goal %',(s.fgm||0)+' / '+(s.att||0),'#ff8a2a')+ring(s.t3a?(s.t3m||0)/s.t3a:0,'3-point %',(s.t3m||0)+' / '+(s.t3a||0),'#5ab8ff')+'</div>'+
    '<div class="sttiles">'+tiles.map(t=>'<div class="stt" style="--c:'+t[3]+'"><i>'+t[0]+'</i><b data-n="'+t[2]+'">0</b><span>'+t[1]+'</span><u style="--w:'+(t[2]/mx*100).toFixed(1)+'%"></u></div>').join('')+'</div>'+
    '<div class="strow"><div class="stbox strk" style="--c:'+r[2]+'"><small>RANKED</small><div class="strk1"><i>'+r[3]+'</i><div><b>'+r[1]+'</b><span>'+R0.e+' ELO · peak '+(R0.pk||R0.e)+'</span></div></div>'+
      '<div class="stbar"><u style="--w:'+((nx?(R0.e-pv)/(nx[0]-pv):1)*100).toFixed(1)+'%"></u></div><span class="stnx">'+(nx?(nx[0]-R0.e)+' ELO to '+nx[3]+' '+nx[1]:'Top rank reached')+'</span>'+(spark||'<small class="help">Play ranked games to see your ELO graph</small>')+'</div>'+
      '<div class="stbox stwin"><small>❄ WINTER</small><b>'+g.f+' Frost</b><span>Glacier '+gd+' / '+GL.length+' blocks broken</span><div class="stbar icebar"><u style="--w:'+(gd/GL.length*100).toFixed(1)+'%"></u></div></div></div>'+
    '<div class="stbox"><small>RECENT GAMES</small><div id="mhl">'+mhHTML()+'</div></div>';
  card.append(back);show('statp');
  const t0=performance.now();card.querySelectorAll('[data-n]').forEach(e=>{const n=+e.dataset.n,su=e.dataset.s||'';const f=t=>{const u=Math.min(1,(t-t0)/900),v=Math.round(n*(1-Math.pow(1-u,3)));e.textContent=v.toLocaleString()+su;if(u<1)requestAnimationFrame(f)};requestAnimationFrame(f)})}
$('stats').onclick=statsView;

// ---------- 🎄 Christmas main screen ----------
const XMAS=()=>{const d=new Date();return WON()&&(d.getMonth()===11||d.getMonth()===0)};
{const m=$('menu'),card=m.querySelector('.card'),cols=['#ff3a3a','#ffd23a','#3dff7a','#3ab8ff','#ff7ad8'];
  let bulbs='';for(let i=0;i<22;i++){const x=10+i*(980/21),y=14+Math.sin(i/21*Math.PI)*16+(i%2?4:0);bulbs+='<g transform="translate('+x.toFixed(1)+' '+y.toFixed(1)+')"><rect x="-3" y="-4" width="6" height="5" rx="1" fill="#2a3a2a"/><ellipse cx="0" cy="7" rx="5.5" ry="8" fill="'+cols[i%5]+'" class="xb" style="animation-delay:'+(i*.23%1.6).toFixed(2)+'s;color:'+cols[i%5]+'"/></g>'}
  const gar=document.createElement('div');gar.id='xgar';gar.innerHTML='<svg viewBox="0 0 1000 44" preserveAspectRatio="none"><path d="M0 8 Q250 40 500 30 T1000 8" fill="none" stroke="#1f3a1f" stroke-width="3"/>'+bulbs+'</svg>';
  const cap=document.createElement('div');cap.id='xcap';cap.innerHTML='<svg viewBox="0 0 1000 30" preserveAspectRatio="none"><path d="M0 18 Q30 0 70 12 T150 10 T240 14 T330 8 T420 15 T520 9 T610 14 T700 8 T790 13 T880 9 T1000 16 L1000 30 L0 30Z" fill="#f4faff"/></svg>';
  card.prepend(cap,gar);const h1=card.querySelector('h1');if(h1)h1.insertAdjacentHTML('afterbegin','<span class="xhat"><svg viewBox="0 0 64 56"><path d="M6 44 Q20 6 46 4 Q58 4 60 16 Q50 12 44 22 L52 44Z" fill="#e0202a"/><circle cx="60" cy="18" r="7" fill="#fff"/><rect x="0" y="40" width="58" height="13" rx="6.5" fill="#fff"/></svg></span>');
  let orn='';for(let i=0;i<16;i++){const lv=i%4,y=60+Math.floor(i/4)*50+lv*6,x=100+(lv-1.5)*(18+Math.floor(i/4)*14);orn+='<circle cx="'+x+'" cy="'+y+'" r="6" fill="'+cols[i%5]+'" class="xb" style="animation-delay:'+(i*.31%1.8).toFixed(2)+'s;color:'+cols[i%5]+'"/>'}
  const x=document.createElement('div');x.id='xmas';x.innerHTML=
   '<svg class="xground" viewBox="0 0 1600 120" preserveAspectRatio="none"><path d="M0 60 Q200 20 420 55 T860 50 T1260 40 T1600 55 L1600 120 L0 120Z" fill="#eef6ff"/><path d="M0 80 Q300 55 600 78 T1200 70 T1600 80 L1600 120 L0 120Z" fill="#d6e6f6"/></svg>'+
   '<svg class="xtree" viewBox="0 0 200 300"><polygon points="100,24 150,110 50,110" fill="#1f7a3a"/><polygon points="100,70 166,170 34,170" fill="#1a6a32"/><polygon points="100,120 182,236 18,236" fill="#155a2a"/><rect x="88" y="236" width="24" height="36" fill="#6a3a1a"/>'+
     '<path d="M62 100 Q100 118 140 98 M48 158 Q100 182 152 156 M34 222 Q100 248 166 220" stroke="#ffd23a" stroke-width="3" fill="none" stroke-dasharray="2 6" stroke-linecap="round"/>'+orn+'<polygon class="xstar" points="100,2 107,20 126,20 111,31 117,49 100,38 83,49 89,31 74,20 93,20" fill="#ffe35a"/>'+
     '<rect x="20" y="250" width="46" height="36" rx="3" fill="#e0202a"/><rect x="40" y="250" width="7" height="36" fill="#ffd23a"/><rect x="128" y="256" width="52" height="30" rx="3" fill="#3a7aff"/><rect x="150" y="256" width="7" height="30" fill="#fff"/><rect x="72" y="262" width="40" height="24" rx="3" fill="#3dbf6a"/><rect x="88" y="262" width="6" height="24" fill="#ff7ad8"/></svg>'+
   '<svg class="xsnowman" viewBox="0 0 140 220"><circle cx="70" cy="160" r="48" fill="#f6fbff"/><circle cx="70" cy="92" r="34" fill="#f6fbff"/><circle cx="70" cy="44" r="25" fill="#f6fbff"/><rect x="44" y="16" width="52" height="8" rx="3" fill="#111"/><rect x="52" y="-12" width="36" height="30" rx="3" fill="#111"/><rect x="52" y="10" width="36" height="5" fill="#e0202a"/>'+
     '<circle cx="61" cy="40" r="3.5" fill="#111"/><circle cx="79" cy="40" r="3.5" fill="#111"/><polygon points="70,46 96,51 70,54" fill="#ff8a1a"/><path d="M58 58 Q70 66 82 58" stroke="#111" stroke-width="3" fill="none" stroke-dasharray="1 5" stroke-linecap="round"/>'+
     '<rect x="42" y="64" width="56" height="12" rx="6" fill="#e0202a"/><rect x="80" y="70" width="12" height="34" rx="5" fill="#e0202a"/><circle cx="70" cy="88" r="4" fill="#111"/><circle cx="70" cy="104" r="4" fill="#111"/>'+
     '<path d="M38 90 L4 66 M14 73 L6 58 M102 90 L136 64 M126 71 L132 56" stroke="#6a3a1a" stroke-width="4" stroke-linecap="round"/></svg>'+
   '<div class="xsleigh">🦌🦌🦌<span>🛷</span>🎅</div><div class="xbig"></div>';
  m.prepend(x);const big=x.querySelector('.xbig');for(let i=0;i<16;i++){const f=document.createElement('i');f.textContent=['❄','❅','❆'][i%3];f.style.left=Math.random()*100+'%';f.style.fontSize=12+Math.random()*16+'px';f.style.animationDuration=9+Math.random()*10+'s';f.style.animationDelay=-Math.random()*18+'s';big.append(f)}
  const upd=()=>{const on=XMAS();x.style.display=on?'':'none';gar.style.display=cap.style.display=on?'':'none';const ht=card.querySelector('.xhat');if(ht)ht.style.display=on?'':'none'};upd();setInterval(upd,60000);
  if(XMAS()){const ms=$('msnow');if(ms)for(let i=0;i<30;i++){const f=document.createElement('i');f.style.left=Math.random()*100+'%';f.style.animationDuration=5+Math.random()*7+'s';f.style.animationDelay=-Math.random()*12+'s';f.style.width=f.style.height=2+Math.random()*3+'px';f.style.opacity=.35+Math.random()*.5;ms.append(f)}}}

document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.chcard,.dmcard{width:min(96vw,860px)!important;text-align:left}.chh{text-align:center}
#annpost{display:flex;gap:8px;margin:6px 0 12px}#annpost textarea{flex:1;min-height:62px;background:#0b0816;color:#fff;border:1px solid #ffffff2a;border-radius:12px;padding:10px;font:inherit;resize:vertical}#annpost button{width:auto!important;padding:10px 18px!important}
#annl{display:flex;flex-direction:column;gap:12px;max-height:58vh;overflow:auto;padding-right:4px}
.annp{background:linear-gradient(160deg,#1c1536,#120d22);border:1px solid #ffffff1c;border-radius:16px;padding:14px 16px;box-shadow:0 8px 24px #0006}.annp.open{border-color:#ff8a2a66}
.annh{display:flex;align-items:center;gap:10px}.annav{width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;background:linear-gradient(135deg,#ff8a2a,#d9361a);flex:none}
.annh div{flex:1}.annh b{display:block;font-size:14px}.annh small{color:#99a;font-size:11px}.annx{width:auto!important;padding:4px 8px!important;background:transparent!important;box-shadow:none!important;border:1px solid #ffffff22!important}
.annx2{margin:10px 0;white-space:pre-wrap;word-break:break-word;line-height:1.5;font-size:15px;color:#eef}
.annct{width:auto!important;padding:6px 12px!important;font-size:12px!important;background:#ffffff10!important;box-shadow:none!important;letter-spacing:.5px}
.annc{display:flex;flex-direction:column;gap:6px;margin-top:8px}.annm{display:grid;grid-template-columns:auto 1fr auto auto;gap:8px;align-items:baseline;background:#0b0816;border-radius:10px;padding:7px 10px;font-size:13px}
.annm b{color:#ffb37a}.annm span{word-break:break-word}.annm small{color:#778;font-size:10px}.annm button{width:auto!important;padding:0 6px!important;background:transparent!important;box-shadow:none!important;color:#f66;font-size:12px!important}
.annf{display:flex;gap:6px}.annf input{flex:1;background:#0b0816;color:#fff;border:1px solid #ffffff2a;border-radius:10px;padding:9px;font:inherit}.annf button{width:auto!important;padding:8px 16px!important}
.dmtop{display:flex;align-items:center;justify-content:space-between}.dmtop h1{margin:0}.dmtop button{width:auto!important;padding:8px 16px!important}
#dmspy{margin:8px 0;padding:8px 12px;border-radius:10px;background:#3a1010;border:1px solid #ff5a5a66;color:#ffb0b0;font-weight:700;font-size:13px}
.dmwrap{display:grid;grid-template-columns:240px 1fr;gap:10px;height:min(62vh,560px);margin-top:10px}@media(max-width:640px){.dmwrap{grid-template-columns:1fr;grid-template-rows:150px 1fr}}
#dml{overflow:auto;background:#0b0816;border-radius:14px;padding:6px;display:flex;flex-direction:column;gap:4px}
.dmr{display:grid;grid-template-columns:36px 1fr auto;gap:8px;align-items:center;padding:8px;border-radius:10px;cursor:pointer}.dmr:hover{background:#ffffff0c}.dmr.on{background:#ff8a2a22}
.dmr .dmav{position:relative;width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#7a5aff,#3a8aff);display:flex;align-items:center;justify-content:center;font-weight:900}.dmr .dmav i{position:absolute;right:-1px;bottom:-1px;width:10px;height:10px;border-radius:50%;background:#3dff7a;border:2px solid #0b0816}
.dmr b{display:block;font-size:13px}.dmr small{display:block;font-size:11px;color:#99a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:130px}.dmr em{font-style:normal;font-size:10px;color:#778}.dmr.un b::after{content:' ●';color:#ff3a6a}
#dmt{display:flex;flex-direction:column;background:#0b0816;border-radius:14px;overflow:hidden}#dmth{padding:10px 14px;border-bottom:1px solid #ffffff14;min-height:20px}#dmth small{color:#99a}
#dmmsgs{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:6px}.dmday{align-self:center;font-size:10px;color:#778;letter-spacing:1px;margin:6px 0}
.dmm{max-width:74%;padding:8px 12px;border-radius:16px;font-size:14px;line-height:1.35;position:relative;word-break:break-word}.dmm small{display:block;font-size:9px;opacity:.6;margin-top:2px}
.dmm.me{align-self:flex-end;background:linear-gradient(135deg,#ff8a2a,#e0501a);border-bottom-right-radius:4px}.dmm.them{align-self:flex-start;background:#241c40;border-bottom-left-radius:4px}
.dmm button{position:absolute;top:-6px;right:-6px;width:18px!important;height:18px;padding:0!important;font-size:10px!important;border-radius:50%;background:#300!important;color:#f88;box-shadow:none!important;display:none}.dmm:hover button{display:block}
#dmf{display:flex;gap:6px;padding:8px;border-top:1px solid #ffffff14}#dmin{flex:1;background:#120d22;color:#fff;border:1px solid #ffffff2a;border-radius:999px;padding:10px 14px;font:inherit}#dmsend{width:auto!important;padding:8px 18px!important;border-radius:999px!important}
.dmnote{font-size:11px;color:#889;text-align:center;margin:8px 0 0}
.card.stv{width:min(97vw,980px)!important;text-align:left;max-height:94vh;overflow:auto}
.sthero{display:grid;grid-template-columns:auto 1fr auto auto;gap:16px;align-items:center;padding:14px;border-radius:20px;background:radial-gradient(circle at 15% 30%,#7a2bff44,transparent 60%),linear-gradient(135deg,#1e1640,#0f0b20);border:1px solid #ffffff1a}
.stav .avsvg{width:96px;height:128px}.stav svg{transform:scale(.62)}.stid small{letter-spacing:4px;color:#99a;font-size:11px}.stid h1{margin:2px 0 4px!important;font-size:clamp(26px,4vw,40px)!important;text-align:left}.stid em{display:block;font-style:normal;color:#ffd23a;font-size:13px;margin-bottom:6px}
.strec{text-align:center;padding:10px 18px;border-radius:16px;background:#3dff7a14;border:1px solid #3dff7a44}.strec b{display:block;font:900 38px Oswald,Impact,sans-serif;color:#3dff7a}.strec span{font-size:11px;letter-spacing:3px;color:#9fdcae}
.strec.l{background:#ff5a5a14;border-color:#ff5a5a44}.strec.l b{color:#ff6a6a}.strec.l span{color:#e9a0a0}
.strings{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:14px 0}.sring{display:flex;align-items:center;gap:12px;padding:12px;border-radius:18px;background:#120d22;border:1px solid #ffffff14}
.sring svg{width:84px;height:84px;transform:rotate(-90deg);flex:none}.sring .rbg{fill:none;stroke:#ffffff12;stroke-width:12}.sring .rfg{fill:none;stroke:var(--c);stroke-width:12;stroke-linecap:round;stroke-dasharray:314.16;stroke-dashoffset:calc(314.16 * (1 - var(--v)));filter:drop-shadow(0 0 6px var(--c));animation:rgrow 1.1s cubic-bezier(.2,.8,.3,1) both}
@keyframes rgrow{from{stroke-dashoffset:314.16}}.sring b{display:block;font:900 28px Oswald,Impact,sans-serif}.sring span{display:block;font-size:12px;letter-spacing:1px;color:#ccd}.sring small{color:#889;font-size:11px}
.sttiles{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.stt{position:relative;overflow:hidden;padding:14px 12px 16px;border-radius:16px;background:linear-gradient(160deg,color-mix(in srgb,var(--c) 18%,#120d22),#0d0a18);border:1px solid color-mix(in srgb,var(--c) 40%,#0000)}
.stt i{font-style:normal;font-size:22px}.stt b{display:block;font:900 30px Oswald,Impact,sans-serif;color:#fff;margin-top:4px}.stt span{font-size:11px;letter-spacing:1px;color:#ccd}.stt u{position:absolute;left:0;bottom:0;height:4px;width:var(--w);background:var(--c);box-shadow:0 0 10px var(--c);animation:bgrow 1s ease-out both}@keyframes bgrow{from{width:0}}
.strow{display:grid;grid-template-columns:1.4fr 1fr;gap:12px;margin:12px 0}.stbox{padding:14px;border-radius:18px;background:#120d22;border:1px solid #ffffff14}.stbox>small{letter-spacing:3px;color:#99a;font-size:11px;display:block;margin-bottom:6px}
.strk{background:linear-gradient(160deg,color-mix(in srgb,var(--c) 16%,#120d22),#0d0a18);border-color:color-mix(in srgb,var(--c) 40%,#0000)}.strk1{display:flex;align-items:center;gap:12px}.strk1 i{font-style:normal;font-size:48px;filter:drop-shadow(0 0 14px var(--c))}.strk1 b{display:block;font:900 30px Oswald,Impact,sans-serif;color:var(--c)}.strk1 span{color:#ccd;font-size:13px}
.stbar{height:9px;border-radius:9px;background:#ffffff12;margin:10px 0 6px;overflow:hidden}.stbar u{display:block;height:100%;width:var(--w);background:linear-gradient(90deg,var(--c,#ff8a2a),#fff);border-radius:9px;animation:bgrow 1.2s ease-out both}.stbar.icebar u{background:linear-gradient(90deg,#5aa8ff,#bfe8ff)}
.spark{width:100%;height:80px;margin-top:6px}.stnx{font-size:12px;color:#aab}.stwin{background:linear-gradient(160deg,#0e2444,#081428);border-color:#6ad0ff44}.stwin b{display:block;font:900 26px Oswald,Impact,sans-serif;color:#9fe6ff}.stwin span{color:#bcd;font-size:13px}
.stv #mhl{max-height:none}@media(max-width:720px){.sthero{grid-template-columns:auto 1fr}.strings{grid-template-columns:1fr}.sttiles{grid-template-columns:repeat(2,1fr)}.strow{grid-template-columns:1fr}}
#menu .card{position:relative;z-index:2}#xmas{position:absolute;inset:0;pointer-events:none;z-index:1;overflow:hidden}
.xground{position:absolute;left:0;right:0;bottom:0;width:100%;height:110px;filter:drop-shadow(0 -6px 18px #bfe0ff55)}
.xtree{position:absolute;left:3vw;bottom:40px;height:min(46vh,380px);filter:drop-shadow(0 0 22px #ffd23a33)}.xsnowman{position:absolute;right:4vw;bottom:52px;height:min(30vh,240px);overflow:visible;animation:xsway 4s ease-in-out infinite;transform-origin:50% 100%}
@keyframes xsway{50%{transform:rotate(3deg)}}.xb{animation:xtw 1.6s ease-in-out infinite;filter:drop-shadow(0 0 5px currentColor)}@keyframes xtw{50%{opacity:.35}}
.xstar{transform-origin:100px 26px;animation:xstar 2.4s ease-in-out infinite;filter:drop-shadow(0 0 10px #ffe35a)}@keyframes xstar{50%{transform:scale(1.15) rotate(8deg)}}
.xsleigh{position:absolute;top:9vh;left:-30vw;font-size:30px;white-space:nowrap;filter:drop-shadow(0 0 10px #fff8);animation:xfly 26s linear infinite}.xsleigh span{display:inline-block;transform:scaleX(-1)}
.xsleigh::after{content:'✨✨✨';position:absolute;right:100%;top:6px;font-size:16px;opacity:.8}
@keyframes xfly{0%{transform:translate(0,0)}35%{transform:translate(160vw,-4vh)}100%{transform:translate(160vw,-4vh)}}
.xbig i{position:absolute;top:-30px;color:#fff;font-style:normal;opacity:.7;text-shadow:0 0 8px #bfe8ff;animation:xfall linear infinite}@keyframes xfall{to{transform:translate(60px,110vh) rotate(360deg)}}
#xgar{position:absolute;left:8px;right:8px;top:-6px;height:44px;pointer-events:none;z-index:3}#xgar svg{width:100%;height:100%}
#xcap{position:absolute;left:-2px;right:-2px;top:-14px;height:24px;pointer-events:none;z-index:2}#xcap svg{width:100%;height:100%;filter:drop-shadow(0 2px 3px #0005)}
.xhat{display:inline-block;width:.9em;height:.8em;vertical-align:top;margin:-.42em -.42em 0 -.2em;transform:rotate(-18deg);position:relative;z-index:3}.xhat svg{width:100%;height:100%;overflow:visible}
@media(max-width:900px){.xtree,.xsnowman{display:none}}`}));

// ===== DEC 2026 UPDATE 3: showcase previews, take items, closable announcement, Players panel, new celebrations =====
// ---------- closable announcement (comes back next time the game is opened, or when a new one is posted) ----------
let ANNX=0;
$('ann').insertAdjacentHTML('beforeend','<button id="annclose" title="Hide (it stays in the News tab)">✕</button>');
$('annclose').onclick=e=>{e.stopPropagation();ANNX=$('ann').dataset.t||'1';$('ann').classList.add('hide')};
// ---------- take items away (admin) ----------
const _recvGift1=recvGift;
recvGift=function(g){if(g&&typeof g==='object'&&g.rm){ECO.gs=ECO.gs||[];if(g.i&&ECO.gs.includes(g.i))return;if(g.i){ECO.gs.push(g.i);if(ECO.gs.length>300)ECO.gs.shift()}
    const ids=g.rm==='*'?ECO.own.slice():[g.rm];let n=0;ids.forEach(id=>{const k=ECO.own.indexOf(id);if(k>=0){ECO.own.splice(k,1);n++}if(ECO.tmp&&ECO.tmp[id]){delete ECO.tmp[id];n++}
      for(const c in CATS)if(CATS[c][id]&&ECO.eq[c]===id)ECO.eq[c]=defItem(c)});
    if(n){toast(g.rm==='*'?'An admin removed your cosmetics':'An admin removed '+nameOf(g.rm));applySkin();ecoSave(1)}return}
  _recvGift1(g)};
function defItem(c){for(const id in CATS[c])if(!CATS[c][id][1]&&!(META[id]&&(META[id].lock||META[id].owner||META[id].only)))return id;return Object.keys(CATS[c])[0]}
const _giftOp1=giftOp;
giftOp=async function(c,w){if(c!=='take')return _giftOp1(c,w);const id=(w[1]||'').toLowerCase();if(!w[0]||!id)throw new Error('Usage: /take <user|all|#id> <item id|all>');if(id!=='all'&&!ITEM(id))throw new Error('Unknown item. /items lists the ids');
  const live={i:Date.now().toString(36)+Math.random().toString(36).slice(2,6),rm:id==='all'?'*':id},pay={m:JSON.stringify(live),t:TS()},lab=id==='all'?'took every cosmetic':'took '+nameOf(id);
  if(w[0].toLowerCase()==='all'){await withTO(rtdb.ref('giftall').push(pay),10000,'Sending');return conLog(lab+' from everyone')}
  const t=await findUid(w[0]);if(t===uid){recvGift(live);return conLog(lab+' from you')}await withTO(rtdb.ref('gifts/'+t).push(pay),10000,'Sending');return conLog(lab+' from '+w[0]+' (instant if online, otherwise when they log in)')};
// ---------- 👥 Players panel: a centred panel instead of a drawer on the side ----------
$('side').classList.add('closed');$('side').addEventListener('click',e=>{if(e.target.id==='side')$('side').classList.add('closed')});
$('sidet').innerHTML='👥 <span>Players</span>';
{const _op=openProfile;openProfile=function(u){$('side').classList.add('closed');return _op(u)}}
// ---------- ▶ SHOWCASE: preview any goal effect, ball skin or celebration ----------
let SHOWC=null;
function showcase(cat,id){if(running){toast('Finish your game first');return}if(!ready)init();
  SHOWC={cat,id,eq:Object.assign({},ECO.eq),from:[...document.querySelectorAll('.screen')].find(s=>!s.classList.contains('hide')),ph:0};
  ECO.eq[cat]=id;startGame();try{document.exitPointerLock()}catch(e){}INTRO=0;chk=null;$('hud').classList.add('hide');$('vs').style.display='none';$('lockhint').classList.add('hide');
  const ov=document.createElement('div');ov.id='scov';ov.innerHTML='<div class="scb"><small>'+({eff:'GOAL EFFECT',ball:'BALL SKIN',cel:'CELEBRATION'}[cat])+' PREVIEW</small><b>'+esc(CATS[cat][id][0])+'</b><div><button id="screp">↻ Replay</button><button id="scx" class="ghost">✕ Close</button></div></div>';
  document.body.append(ov);$('screp').onclick=scPlay;$('scx').onclick=scEnd;scPlay()}
function scPlay(){const s=SHOWC;if(!s||!running)return;if(CUT)endCut();s.ph=0;s.at=performance.now();const p=P[0],o=P[1];flight=null;loose=null;
  [p,o].forEach(q=>{q.ball=false;q.cel=null;q.fall=0;q.vy=0;q.y=0;q.ch=0;q.rel=0;q.fin=null;q.mvk=null});
  if(s.cat==='cel'){p.cel={id:s.id,t:0,D:CEL2D[s.id]||2.2}}
  if(s.cat==='eff'){try{crowdCheer(1.6)}catch(e){}burst(s.id)}}
function scEnd(){const s=SHOWC;if(!s)return;if(CUT)endCut();SHOWC=null;$('scov')&&$('scov').remove();stopLoop();ECO.eq=s.eq;applySkin();$('vs').style.display='';ball.visible=true;
  if(s.from&&s.from.id){show(s.from.id);if(s.from.id==='invs')renderInv()}else show('menu')}
const _bot0=bot;bot=function(b,h,dt){if(SHOWC)return;return _bot0(b,h,dt)};
const _camUpdate0=camUpdate;
camUpdate=function(p,dt){const s=SHOWC;if(!s||(CUT&&CUT.camFn))return _camUpdate0(p,dt);
  INTRO=0;chk=null;const o=P[1],t2=(performance.now()-s.at)/1000;$('xh').style.display='none';if(s.cat!=='ball')p.g.visible=o.g.visible=true;
  if(s.cat==='cel'){p.x=-.8;p.z=H.z+4.6;p.yaw=0;p.ty=0;o.x=1.3;o.z=H.z+3.6;o.yaw=-.6;o.ty=-.6;ball.visible=false;
    CAM.position.set(Math.sin(t2*.3)*1.2+.2,1.55,H.z+8.6);CAM.lookAt(.2,1.05,H.z+4.1);if(!p.cel&&t2>(CEL2D[s.id]||2.2)+.8)scPlay()}
  else if(s.cat==='ball'){p.x=-2.4;p.z=H.z+2;o.x=2.4;o.z=H.z+2;ball.visible=true;p.g.visible=o.g.visible=false;s.br=(s.br||0)+dt*1.6;if(!R._scw){const r0=R.render.bind(R);R.render=(a,b)=>{const S2=SHOWC;if(S2&&S2.cat==='ball'){const t3=(performance.now()-S2.at)/1000;ball.position.set(0,1.55+Math.sin(t3*2)*.06,H.z+7);ball.rotation.set(Math.sin(t3*.7)*.5,S2.br||0,0)}r0(a,b)};R._scw=1}
    CAM.position.set(0,1.62,H.z+7.62);CAM.lookAt(0,1.55,H.z+7)}
  else{p.x=0;p.z=H.z+3;p.yaw=Math.PI;o.x=1.8;o.z=H.z+5;ball.visible=false;CAM.position.set(Math.sin(t2*.2)*1.5,3.4,H.z+11.5);CAM.lookAt(0,2.9,H.z);if(!CUT&&t2>4.5&&!CUTDUR[s.id])scPlay();else if(!CUT&&CUTDUR[s.id]&&t2>CUTDUR[s.id]+1.2)scPlay()}
  if(CAM.fov!==60){CAM.fov=60;CAM.updateProjectionMatrix()}};
// preview button on every goal effect, ball and celebration in the shop
const _renderInv0=renderInv;
renderInv=function(){_renderInv0();if(!['eff','ball','cel'].includes(itab))return;const keys=Object.keys(CATS[itab]).filter(id=>{const m=META[id]||{},adm=prof&&prof.id===1;return!((m.owner&&!adm)||(m.only&&!adm&&!(prof&&prof.id===m.only))||(m.twin&&!adm&&!(prof&&(prof.id===1||(ISLAID&&prof.id===ISLAID)))))});
  [...$('items').children].forEach((d,i)=>{const id=keys[i];if(!id||!CATS[itab][id])return;const b=document.createElement('button');b.className='ghost pvb';b.textContent='▶ Preview';b.onclick=()=>showcase(itab,id);d.append(b)})};
// ---------- 🎉 new celebrations (some use both players) ----------
Object.assign(CELS,{shush:['Shush',350],toosmall:['Too Small (2P)',600],posterize:['Posterized (2P)',800],bow:['Take a Bow (2P)',500],danceoff:['Dance-Off (2P)',900],icecold:['Ice Cold (2P)',1000],griddy:['Griddy',450],heart:['Heart Hands',300],sleep:['Night Night',400],snowangel:['Snow Angel',650]});
// partner pose played by the other player at the same time
const C2P={toosmall:'_tiny',posterize:'fall',bow:'_clap',danceoff:'_dance',icecold:'_frozen',shush:'_sad'};
const CEL2D={posterize:2.4,danceoff:2.6,icecold:2.6,bow:2.4,toosmall:2.4,snowangel:2.6,griddy:2.2};
Object.assign(CELMOVE,{});
const _celArm0=celArm;
celArm=function(q,i,s){const id=q.cel.id,ph=t*10+i*Math.PI;
  switch(id){
    case 'shush':return i===0?[-.02,.98,.3]:[.28,.78,.62];
    case 'toosmall':case '_tiny':return id==='_tiny'?[s*.2,.35,.2]:[s*.28,.42+.09*Math.sin(t*14+i*Math.PI),.38];
    case 'posterize':return i===0?[-.42,1.05,.05]:[.18,.42,.62];
    case 'bow':return i===0?[-.02,.7,.28]:[.5,.5,-.18];
    case '_clap':return[s*(.03+.13*Math.max(0,Math.sin(t*15))),.82,.4];
    case 'danceoff':case '_dance':case 'griddy':return[s*.3,.55+.17*Math.sin(ph),.32*Math.sin(ph)+.1];
    case 'icecold':return i===0?[-.05,.92,.35]:[.32,.55,.3];
    case '_frozen':return[s*.42,.92,.22];
    case '_sad':return[s*.22,.28,.12];
    case 'heart':return[s*.07,1.2,.14];
    case 'sleep':return i===0?[-.1,.95,.15]:[-.03,.9,.2];
    case 'snowangel':return[s*(.42+.28*Math.sin(t*7)),.62,.2+.25*Math.sin(t*7)];}
  return _celArm0(q,i,s)};
const _poseBody0=poseBody;
poseBody=function(q,dt,o){_poseBody0(q,dt,o);const c=q.cel,id=c&&c.id,u=c?c.t/c.D:0,ease=c?sm(cl(u/.15,0,1))*(1-sm(cl((u-.85)/.15,0,1))):0;
  // give the partner their pose once
  if(c&&C2P[id]&&!c.pp){c.pp=1;const pt=P.find(x=>x&&x!==q);if(pt&&!pt.cel){pt.cel={id:C2P[id],t:0,D:c.D,o:q};c.o=pt}}
  const face=c&&(c.o||P.find(x=>x&&x!==q));
  if(c&&face&&/^(shush|toosmall|posterize|bow|danceoff|icecold|_clap|_dance|_sad|_frozen|_tiny)$/.test(id)){const want=Math.atan2(face.x-q.x,face.z-q.z);q._fy=q._fy==null?q.g.rotation.y:q._fy;let d=want-q._fy;d=Math.atan2(Math.sin(d),Math.cos(d));q._fy+=d*Math.min(1,dt*8);q.g.rotation.y=lp(q.g.rotation.y,q._fy,ease)}else q._fy=null;
  if(id==='bow'){q.torso.rotation.x+=1.0*sm(cl(Math.sin(u*Math.PI)*1.6,0,1))}
  if(id==='_sad'){q.torso.rotation.x+=.45*ease}
  if(id==='sleep'){q.torso.rotation.z+=.35*ease}
  if(id==='danceoff'||id==='_dance'||id==='griddy'){q.g.position.y+=Math.abs(Math.sin(t*10))*.1*ease;q.torso.rotation.z+=Math.sin(t*10)*.18*ease;q.legs.forEach((l,i)=>{l.hp.rotation.x-=Math.max(0,Math.sin(t*10+i*Math.PI))*.9*ease;l.kn.rotation.x+=Math.max(0,Math.sin(t*10+i*Math.PI))*1.2*ease})}
  if(id==='snowangel'){const f=sm(cl(u/.2,0,1))*(1-sm(cl((u-.85)/.15,0,1)));q.body.rotation.x=-1.45*f;q.body.position.y=.16*f;q.legs.forEach((l,i)=>l.hp.rotation.z=(i?1:-1)*.4*Math.abs(Math.sin(t*7))*f)}
  else if(q.legs&&q.legs[0].hp.rotation.z)q.legs.forEach(l=>l.hp.rotation.z=0);
  if(id==='heart'&&!q._hrt){const h=new THREE.Mesh(heartGeo(.3),new THREE.MeshBasicMaterial({color:0xff3a7a,transparent:true}));h.position.set(0,2.35,0);h.scale.setScalar(.6);q.g.add(h);q._hrt=h}
  if(q._hrt){if(id!=='heart'){q.g.remove(q._hrt);q._hrt.geometry.dispose();q._hrt.material.dispose();q._hrt=null}else{q._hrt.position.y=2.35+Math.sin(t*4)*.06;q._hrt.rotation.y=t*2;q._hrt.material.opacity=ease}}
  if(id==='sleep'&&!q._zz){const z=document.createElement('canvas');z.width=128;z.height=64;const g=z.getContext('2d');g.font='900 48px Impact,sans-serif';g.fillStyle='#bfe8ff';g.fillText('Z z z',4,50);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(z),transparent:true}));sp.scale.set(.9,.45,1);sp.position.set(.35,2.3,0);q.g.add(sp);q._zz=sp}
  if(q._zz){if(id!=='sleep'){q.g.remove(q._zz);q._zz.material.map.dispose();q._zz.material.dispose();q._zz=null}else{q._zz.position.y=2.25+(u*.5);q._zz.material.opacity=ease}}
  if(id==='_tiny'){q._sc=lp(q._sc||1,.62,Math.min(1,dt*6))}else if(q._sc&&q._sc!==1){q._sc=lp(q._sc,1,Math.min(1,dt*6));if(Math.abs(q._sc-1)<.01)q._sc=1}
  if(q._sc)q.g.scale.setScalar(q._sc);
  if(id==='_frozen'&&!q._ice){const m=new THREE.Mesh(new THREE.BoxGeometry(1.1,2.3,1.1),new THREE.MeshStandardMaterial({color:0xaee6ff,transparent:true,opacity:.45,roughness:.05,metalness:.2,emissive:0x3a8aff,emissiveIntensity:.35}));m.position.y=1.15;q.g.add(m);q._ice=m;try{const A=mkAud();if(A){aNoise(A,0,.3,.25,3000,9000,'highpass');aTone(A,1800,0,.4,'sine',.05,600)}}catch(e){}}
  if(q._ice){if(id!=='_frozen'){q.g.remove(q._ice);q._ice.geometry.dispose();q._ice.material.dispose();q._ice=null}else{const k=sm(cl(u/.12,0,1));q._ice.scale.set(1,k,1);q._ice.position.y=1.15*k;q._ice.material.opacity=.45*(1-sm(cl((u-.85)/.15,0,1)))}}};
// ---------- admin panel: "Take item…" ----------
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#ann{padding-right:44px}#annclose{position:absolute;top:6px;right:8px;width:28px!important;height:28px;padding:0!important;border-radius:50%;background:#ffffff14!important;box-shadow:none!important;color:#cfe;font-size:13px!important;line-height:28px}#annclose:hover{background:#ffffff2a!important}
#side{left:0!important;width:auto;pointer-events:none;transform:none!important;display:flex;align-items:center;justify-content:center;transition:background .25s}
#side:not(.closed){pointer-events:auto;background:#000a;backdrop-filter:blur(3px)}
#side #sidep{pointer-events:auto;width:min(92vw,460px);height:min(82vh,680px);border-radius:20px;border:1px solid #ffffff26;box-shadow:0 30px 80px #000c,0 0 0 1px #7a2bff33;transition:opacity .25s,transform .3s cubic-bezier(.22,1,.36,1)}
#side.closed #sidep{opacity:0;transform:scale(.92) translateY(24px);pointer-events:none}
#side #sidet{position:fixed;left:auto;right:14px;top:14px;width:auto;height:auto;padding:9px 16px!important;border-radius:999px;font-size:14px!important;pointer-events:auto;z-index:2}
#side .su,#side #sideq,#side #sidep h3{opacity:1!important;transform:none!important}
#conu{flex-direction:column!important;flex-wrap:nowrap!important;max-height:30vh!important}#conu div{border-radius:9px!important;padding:6px 10px!important;font-size:12px!important;display:flex;gap:8px;align-items:center}
.pvb{margin-top:6px;font-size:12px!important;padding:7px 10px!important}
#scov{position:fixed;left:0;right:0;bottom:0;z-index:9500;display:flex;justify-content:center;padding:18px;pointer-events:none;background:linear-gradient(#0000,#000a)}
#scov .scb{pointer-events:auto;text-align:center;padding:14px 22px;border-radius:18px;background:#120d22ee;border:1px solid #ffffff26;box-shadow:0 20px 60px #000a;min-width:min(90vw,360px)}
#scov small{letter-spacing:4px;color:#ff9a4a;font-size:11px}#scov b{display:block;font:900 30px Oswald,Impact,sans-serif;margin:2px 0 10px}#scov div{display:flex;gap:8px;justify-content:center}#scov button{width:auto!important;padding:9px 18px!important}`}));
{const _sp=setPause;setPause=function(on){if(SHOWC&&on)return;return _sp(on)};const _lk=lock;lock=function(){if(SHOWC)return;return _lk()};
  addEventListener('keydown',e=>{if(SHOWC&&e.key==='Escape'){e.preventDefault();scEnd()}},true)}

// ===== DEC 2026 UPDATE 4: Suggestions board, owner has no cooldowns, owner crown + glowing name =====
const OWNUID='hstp3XNpogSat0j9rtR9xo6SbNw2';
function isOwnUid(u){return u===OWNUID||(!!DIR[u]&&DIR[u].i===1)||(u===uid&&isOwner())}
function ownName(){if(isOwner()&&prof)return String(prof.name);for(const k in DIR)if(DIR[k].i===1)return String(DIR[k].n);return '54THEGOAT'}
const nameHTML=(n,u)=>isOwnUid(u)||String(n).toLowerCase()===ownName().toLowerCase()?'<span class="ownn">👑 '+esc(n)+'</span>':esc(n);
// ---------- 💡 SUGGESTIONS ----------
const SUGE=['👍','❤️','😂','🔥','🤔','👎'],SUGST={added:['✅','Added'],planned:['🛠','Planned'],no:['❌','Not happening']};
let SUG=[],SUGR={},SUGC={},SUGO={},sugSort='new',sugLastC=0;
document.body.insertAdjacentHTML('beforeend',`<div id="sugs" class="screen hide"><div class="card chcard"><div class="chh"><h1>💡 Suggestions</h1><p class="sub">Got an idea for the game? Post it, react to other ideas and talk about them. One suggestion per hour.</p></div>
<div id="sugpost"><textarea id="sugin" maxlength="300" placeholder="My suggestion is…"></textarea><div class="sugpr"><small id="sugcd"></small><span id="sugln">0/300</span><button id="sugsend">Post suggestion</button></div></div>
<div class="tabs" id="sugtab"><button data-s="new" class="on">🆕 New</button><button data-s="top">🔥 Top</button></div><div id="sugl"></div><button id="sugback">Back</button></div></div>`);
SCR.push('sugs');
function sugListen(){if(!rtdb||sugListen.on)return;sugListen.on=1;
  rtdb.ref('sug').limitToLast(60).on('value',s=>{const v=s.val()||{};SUG=Object.keys(v).map(k=>Object.assign({k},v[k]));if(!$('sugs').classList.contains('hide'))renderSug()},()=>{});
  rtdb.ref('sugr').on('value',s=>{SUGR=s.val()||{};if(!$('sugs').classList.contains('hide'))renderSug()},()=>{})}
function sugCD(){if(isOwner())return 0;let l=0;try{l=+localStorage.getItem('hoops.sugcd.'+uid)||0}catch(e){}return Math.max(0,l+36e5-nowS())}
function sugTick(){const c=sugCD(),b=$('sugsend');if(!b)return;b.disabled=c>0;$('sugcd').textContent=isOwner()?'👑 No cooldown for you':c?'Next suggestion in '+Math.floor(c/6e4)+'m '+Math.floor(c%6e4/1e3)+'s':'Ready to post'}
setInterval(()=>{if(!$('sugs').classList.contains('hide'))sugTick()},1000);
function renderSug(){const box=$('sugl'),me=uid;box.textContent='';sugTick();
  const cnt=k=>{const r=SUGR[k]||{},c={};for(const u in r)c[r[u]]=(c[r[u]]||0)+1;return c},score=k=>{const c=cnt(k);return Object.keys(c).reduce((a,e)=>a+(e==='👎'?-1:1)*c[e],0)};
  const L=SUG.slice().sort((a,b)=>sugSort==='top'?score(b.k)-score(a.k)||b.t-a.t:b.t-a.t);
  if(!L.length){box.innerHTML='<p class="help">No suggestions yet. Be the first!</p>';return}
  L.forEach(s=>{const c=cnt(s.k),mine=(SUGR[s.k]||{})[me],cs=SUGC[s.k]||[],st=SUGST[s.st],d=document.createElement('div');d.className='annp sugp'+(SUGO[s.k]?' open':'');
    d.innerHTML='<div class="annh"><span class="annav sga">💡</span><div><b>'+nameHTML(s.n,s.u)+'</b><small>'+ago(s.t)+'</small></div>'+(st?'<em class="sgst '+s.st+'">'+st[0]+' '+st[1]+'</em>':'')+
      (ADMQ()?'<select class="sgset"><option value="">Status…</option><option value="added">✅ Added</option><option value="planned">🛠 Planned</option><option value="no">❌ Not happening</option><option value="clear">Clear status</option></select>':'')+((ADMQ()||s.u===me)?'<button class="annx" title="Delete">🗑</button>':'')+'</div>'+
      '<div class="annx2">'+esc(s.x)+'</div><div class="sgr">'+SUGE.map(e=>'<button class="sge'+(mine===e?' on':'')+'" data-e="'+e+'">'+e+(c[e]?' <i>'+c[e]+'</i>':'')+'</button>').join('')+'<button class="annct">💬 '+(SUGO[s.k]?'Hide':'Discuss'+(cs.length?' ('+cs.length+')':''))+'</button></div><div class="annc"></div>';
    d.querySelectorAll('.sge').forEach(b=>b.onclick=()=>{if(!prof||prof.pending)return toast('Log in to react');const e=b.dataset.e,r=rtdb.ref('sugr/'+s.k+'/'+me);(mine===e?r.remove():r.set(e)).catch(x=>toast('Could not react: '+(x.code||x.message)))});
    d.querySelector('.annct').onclick=()=>{SUGO[s.k]=!SUGO[s.k];if(SUGO[s.k]&&!SUGC['_w'+s.k]){SUGC['_w'+s.k]=1;rtdb.ref('sugc/'+s.k).limitToLast(100).on('value',x=>{const v=x.val()||{};SUGC[s.k]=Object.keys(v).map(y=>Object.assign({k:y},v[y])).sort((a,b)=>a.t-b.t);if(!$('sugs').classList.contains('hide'))renderSug()},()=>{})}renderSug()};
    const del=d.querySelector('.annx');if(del)del.onclick=()=>{if(confirm('Delete this suggestion?')){rtdb.ref('sug/'+s.k).remove().catch(x=>toast(x.code||x.message));rtdb.ref('sugr/'+s.k).remove().catch(()=>{});rtdb.ref('sugc/'+s.k).remove().catch(()=>{})}};
    const ss=d.querySelector('.sgset');if(ss)ss.onchange=()=>{const v=ss.value;rtdb.ref('sug/'+s.k+'/st').set(v==='clear'?null:v).catch(x=>toast(x.code||x.message))};
    if(SUGO[s.k]){const cb=d.querySelector('.annc');cs.forEach(m=>{const r=document.createElement('div');r.className='annm';r.innerHTML='<b>'+nameHTML(m.n,m.u)+'</b><span>'+esc(m.m)+'</span><small>'+ago(m.t)+'</small>'+((m.u===me||ADMQ())?'<button title="Delete">✕</button>':'');
        const x=r.querySelector('button');if(x)x.onclick=()=>rtdb.ref('sugc/'+s.k+'/'+m.k).remove().catch(e=>toast(e.code||e.message));cb.append(r)});
      const f=document.createElement('div');f.className='annf';f.innerHTML='<input maxlength="200" placeholder="Reply…"><button>Send</button>';const inp=f.querySelector('input');
      const send=()=>{const tx=cleanTx(inp.value);if(!tx)return;if(!isOwner()&&Date.now()-sugLastC<3000){toast('Slow down a little');return}if(!prof||prof.pending)return toast('Log in to reply');sugLastC=Date.now();
        rtdb.ref('sugc/'+s.k).push({u:me,n:myName().slice(0,20),m:tx.slice(0,200),t:TS()}).then(()=>{inp.value=''}).catch(e=>toast('Reply blocked: '+(e.code||e.message)))};
      f.querySelector('button').onclick=send;inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')send()};cb.append(f)}
    box.append(d)})}
$('sugsend').onclick=async()=>{const tx=cleanTx($('sugin').value);if(!tx)return;if(!prof||prof.pending)return toast('Log in to post');if(sugCD()>0)return toast('You can post one suggestion per hour');
  const k=rtdb.ref('sug').push().key,up={['sug/'+k]:{u:uid,n:myName().slice(0,20),x:tx.slice(0,300),t:TS()}};if(!isOwner())up['sugcd/'+uid]=TS();
  try{await withTO(rtdb.ref().update(up),10000,'Posting');try{localStorage.setItem('hoops.sugcd.'+uid,String(nowS()))}catch(e){}$('sugin').value='';$('sugln').textContent='0/300';toast('Suggestion posted!');sugTick()}
  catch(e){toast(/PERMISSION/i.test(e.code||e.message)?'You can post one suggestion per hour':'Could not post: '+(e.code||e.message))}};
$('sugin').oninput=()=>$('sugln').textContent=$('sugin').value.length+'/300';$('sugin').onkeydown=e=>e.stopPropagation();
document.querySelectorAll('#sugtab button').forEach(b=>b.onclick=()=>{sugSort=b.dataset.s;document.querySelectorAll('#sugtab button').forEach(x=>x.classList.toggle('on',x===b));renderSug()});
$('sugback').onclick=()=>show('menu');
$('dmb').insertAdjacentHTML('afterend','<button id="sugb">Suggestions<i class="nd hide"></i></button>');
$('sugb').onclick=()=>{if(!prof)return toast('Log in first');sugListen();if(rtdb&&uid)rtdb.ref('sugcd/'+uid).once('value').then(s=>{if(s.val()){try{localStorage.setItem('hoops.sugcd.'+uid,String(s.val()))}catch(e){}sugTick()}}).catch(()=>{});renderSug();show('sugs')};
// ---------- 👑 owner: no cooldowns anywhere ----------
setInterval(()=>{if(isOwner()){annLastSend=0;dmLastSend=0;sugLastC=0}},250);
// ---------- 👑 owner crown, glowing name tag and gold aura ----------
function ownLabel(name){const cv=document.createElement('canvas');cv.width=512;cv.height=160;const g=cv.getContext('2d');g.textAlign='center';g.textBaseline='middle';
  g.font='900 58px Impact,system-ui,sans-serif';const gr=g.createLinearGradient(0,70,0,130);gr.addColorStop(0,'#fff6b0');gr.addColorStop(.5,'#ffc23a');gr.addColorStop(1,'#ff7a00');
  for(const b of[40,22,10]){g.shadowColor='#ffb000';g.shadowBlur=b;g.fillStyle=gr;g.fillText('👑 '+name,256,100)}g.shadowBlur=0;g.lineWidth=5;g.strokeStyle='#3a1a00';g.strokeText('👑 '+name,256,100);g.fillStyle=gr;g.fillText('👑 '+name,256,100);
  const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:false,fog:false,toneMapped:false}));s.scale.set(2.5,.78,1);s.position.set(0,2.62,0);s.renderOrder=10;return s}
function mkCrown(){const g=new THREE.Group(),gold=new THREE.MeshStandardMaterial({color:0xffc83a,metalness:1,roughness:.18,emissive:0x8a5a00,emissiveIntensity:.55}),
    gem=c=>new THREE.MeshStandardMaterial({color:c,metalness:.3,roughness:.05,emissive:c,emissiveIntensity:.7});
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.215,.2,.1,24,1,true),gold);band.material.side=2;g.add(band);
  for(let i=0;i<8;i++){const a=i/8*6.283,c=new THREE.Mesh(new THREE.ConeGeometry(.045,.14,6),gold);c.position.set(Math.cos(a)*.205,.11,Math.sin(a)*.205);g.add(c);
    const b=new THREE.Mesh(new THREE.SphereGeometry(.022,8,6),gold);b.position.set(Math.cos(a)*.205,.19,Math.sin(a)*.205);g.add(b);
    const j=new THREE.Mesh(new THREE.SphereGeometry(.024,10,8),gem([0xff2a3a,0x2a6aff,0x2aff7a,0xb04aff][i%4]));j.position.set(Math.cos(a)*.212,0,Math.sin(a)*.212);g.add(j)}
  return g}
function ownDeck(q){if(!q||q._own)return;q._own=1;
  q.g.children.filter(o=>o.isSprite&&o.renderOrder===9&&Math.abs(o.position.y-2.3)<.01).forEach(o=>o.visible=false);
  q._olab=ownLabel(q.name||ownName());q.g.add(q._olab);q._crown=mkCrown();q._crown.position.set(0,.27,0);q.hairG.add(q._crown);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.55,.85,48),new THREE.MeshBasicMaterial({color:0xffc23a,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false,side:2}));ring.rotation.x=-Math.PI/2;ring.position.y=.03;q.g.add(ring);q._ring=ring;
  const n=24,ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));const sp=new THREE.Points(ge,new THREE.PointsMaterial({size:.07,color:0xffe08a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));sp.frustumCulled=false;q.g.add(sp);q._spk=sp;q._spd=Array.from({length:n},()=>({a:Math.random()*6.283,y:Math.random()*2.4,s:.4+Math.random()*.8,r:.35+Math.random()*.3}))}
const _mk0=mk;
mk=function(col,name,av,title){const q=_mk0(col,name,av,title);q.name=name;try{if(name&&String(name).toLowerCase()===ownName().toLowerCase())ownDeck(q)}catch(e){}return q};
{const _pb=poseBody;poseBody=function(q,dt,o){_pb(q,dt,o);if(q===P[0]&&isOwner()){q.abc=0;if(!q._own)ownDeck(q)}
  if(q._own){const tt=performance.now()/1000;if(q._olab)q._olab.scale.set(2.5*(1+.04*Math.sin(tt*3)),(q._olab.userData.sy||.78)*(1+.04*Math.sin(tt*3)),1);if(q._ring){q._ring.material.opacity=.3+.25*Math.sin(tt*2.4);q._ring.rotation.z=tt*.6}
    if(q._crown)q._crown.rotation.y=Math.sin(tt*.8)*.08;if(q._spk){const a=q._spk.geometry.attributes.position.array;q._spd.forEach((p,i)=>{p.y+=dt*p.s;if(p.y>2.6)p.y=0;const ang=p.a+tt*.9;a[i*3]=Math.cos(ang)*p.r;a[i*3+1]=p.y;a[i*3+2]=Math.sin(ang)*p.r});q._spk.geometry.attributes.position.needsUpdate=true}}}}
// glowing name with a crown everywhere the owner's name shows up in menus
function decorOwner(root){if(!root)return;const on=ownName().toLowerCase();root.querySelectorAll('*').forEach(e=>{if(e.children.length||e.classList.contains('ownn')||e.closest('.ownn'))return;const tx=(e.textContent||'').trim().toLowerCase().replace(/^#1\s+/,'');if(tx===on){e.classList.add('ownn');if(!/👑/.test(e.textContent))e.textContent='👑 '+e.textContent.trim()}})}
{const ids=['sidel','lbl','conu','pfn','who','dml','n0','n1','vs','qpl','qlist'],mo=new MutationObserver(ms=>{mo.disconnect();ms.forEach(m=>decorOwner(m.target.nodeType===1?m.target:m.target.parentElement));watch()}),
  watch=()=>ids.forEach(i=>{const e=$(i);if(e)mo.observe(e,{childList:true,subtree:true,characterData:true})});watch();setTimeout(()=>ids.forEach(i=>decorOwner($(i))),3000)}
{const _rp=renderProfile;renderProfile=function(u,d,me,st){_rp(u,d,me,st);if(isOwnUid(u)){const e=$('pfn');e.classList.add('ownn');if(!/👑/.test(e.textContent))e.textContent='👑 '+e.textContent}else $('pfn').classList.remove('ownn')}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.ownn{background:linear-gradient(90deg,#fff6b0,#ffc23a,#ff8a00,#fff6b0);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 6px #ffb000aa);animation:ownsh 2.6s linear infinite;font-weight:900}
@keyframes ownsh{to{background-position:300% 0}}
#menu .card>#sugb{grid-column:span 1;order:5;padding:14px 4px!important;font-size:12px!important;letter-spacing:1px;background:#1b1530;box-shadow:none;border:1px solid #ffffff1f;display:flex;flex-direction:column;align-items:center;gap:4px;position:relative;line-height:1.2}#menu .card>#sugb:hover{background:#2a2050}#sugb::before{content:"💡";font-size:24px}
#sugpost{margin:6px 0 10px}#sugin{width:100%;box-sizing:border-box;min-height:70px;background:#0b0816;color:#fff;border:1px solid #ffffff2a;border-radius:12px;padding:10px;font:inherit;resize:vertical}
.sugpr{display:flex;align-items:center;gap:10px;margin-top:6px}.sugpr small{flex:1;color:#9ab}.sugpr span{color:#778;font-size:12px}.sugpr button{width:auto!important;padding:9px 18px!important}
#sugtab{margin-bottom:8px}#sugl{display:flex;flex-direction:column;gap:12px;max-height:52vh;overflow:auto;padding-right:4px}.sga{background:linear-gradient(135deg,#ffd23a,#ff8a2a)!important}
.sgr{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.sge{width:auto!important;padding:5px 10px!important;font-size:15px!important;background:#ffffff0c!important;border:1px solid #ffffff1a!important;box-shadow:none!important;border-radius:999px!important;letter-spacing:0}
.sge i{font-style:normal;font-size:12px;color:#ccd;margin-left:2px}.sge.on{background:#ff8a2a33!important;border-color:#ff8a2a!important}.sge:hover{transform:translateY(-2px)}.sgr .annct{margin-left:auto}
.sgst{font-style:normal;font-size:12px;padding:4px 10px;border-radius:999px;font-weight:800;white-space:nowrap}.sgst.added{background:#3dff7a22;color:#6dff9a}.sgst.planned{background:#ffd23a22;color:#ffd23a}.sgst.no{background:#ff5a5a22;color:#ff8a8a}
.sgset{background:#0b0816;color:#ccd;border:1px solid #ffffff2a;border-radius:8px;padding:4px;font-size:12px}`}));
{const _wl=whoLine;whoLine=function(){_wl();if(isOwner()&&prof){const R0=myRk();$('who').innerHTML='<span class="ownn">👑 #'+prof.id+'  '+esc(prof.name)+'</span>  '+rkChip(R0.e,R0.w,R0.l)}}}

// ===== DEC 2026 UPDATE 5: public roles (owner / admin / mod), role tags, command log =====
let ROLES={};
const ROLEI={owner:['👑','Owner','#ffc23a'],admin:['🛡️','Admin','#ff5a5a'],mod:['🔨','Moderator','#5ab8ff']};
function roleOf(u){if(isOwnUid(u))return 'owner';const r=ROLES[u];return r==='admin'||r==='mod'?r:null}
const roleRank=u=>({owner:0,admin:1,mod:2})[roleOf(u)]??3;
function roleTagEl(u){const r=roleOf(u);if(!r)return null;const i=ROLEI[r],e=document.createElement('b');e.className='rtag r-'+r;e.textContent=i[0]+' '+i[1];return e}
function rolesListen(){if(!rtdb||rolesListen.on)return;rolesListen.on=1;rtdb.ref('roles').on('value',s=>{ROLES=s.val()||{};try{renderSide()}catch(e){}},()=>{})}
// each staff member publishes their own role when they log in (the database checks it is real)
function rolePublish(){if(!rtdb||!uid||!prof)return;const r=isOwner()&&OWNRT?'owner':ADM2?'admin':ISMOD?'mod':null;
  if(r&&ROLES[uid]!==r)rtdb.ref('roles/'+uid).set(r).catch(()=>{});else if(!r&&ROLES[uid])rtdb.ref('roles/'+uid).remove().catch(()=>{})}
setInterval(()=>{if(prof&&rtdb){rolesListen();rolePublish()}},15000);
{const _lc=listenCmds;listenCmds=function(){_lc();rolesListen();setTimeout(rolePublish,4000)}}
// keep the public role list in step with /admin /unadmin /mod /unmod
async function roleSync(c,name){try{const t=await findUid(name);const v=c==='admin'?'admin':c==='mod'?'mod':null;
  if(v)await rtdb.ref('roles/'+t).set(v);else{const cur=ROLES[t];if((c==='unadmin'&&cur==='admin')||(c==='unmod'&&cur==='mod'))await rtdb.ref('roles/'+t).remove()}}catch(e){console.warn('role sync',e)}}
// ---------- command log (owner only) ----------
function cmdLogPush(line,ok,err){if(!rtdb||!uid||!prof)return;const c=String(line||'').trim();if(!c||/^\/commandlog\b/i.test(c))return;
  rtdb.ref('cmdlog').push({u:uid,n:String(prof.name).slice(0,20),i:+prof.id||0,c:c.slice(0,200),ok:ok?1:0,e:err?String(err).slice(0,80):'',t:TS()}).catch(()=>{})}
const _runCmd2=runCmd;
runCmd=async function(line){const w=String(line||'').trim().replace(/^\//,'').split(/\s+/),c=(w[0]||'').toLowerCase();
  if(c==='commandlog'){if(!isOwner())throw new Error('Only the owner can view the command log');const n=Math.min(500,Math.max(1,+w[1]||60));
    const s=await withTO(rtdb.ref('cmdlog').limitToLast(n).once('value'),10000,'Loading the command log'),v=s.val()||{},L=Object.keys(v).map(k=>v[k]).sort((a,b)=>a.t-b.t);
    if(!L.length)return conLog('Command log is empty');conLog('── Command log (last '+L.length+') ──');
    L.forEach(x=>{const d=new Date(x.t);conLog(d.toLocaleDateString(undefined,{month:'short',day:'numeric'})+' '+d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})+'  #'+(x.i||'?')+' '+x.n+'  '+x.c+(x.ok?'':'  ✗ '+(x.e||'failed')),!x.ok)});return true}
  try{const r=await _runCmd2(line);cmdLogPush(line,true);if(/^(admin|unadmin|mod|unmod)$/.test(c)&&w[1])roleSync(c,w[1]);return r}catch(e){cmdLogPush(line,false,e&&e.message);throw e}};
// ---------- Players panel: staff first, with role tags ----------
{const _rs=renderSide;renderSide=function(){_rs();const box=$('sidel');if(!box)return;const rows=[...box.children];
  // tag rows and sort each section (Online / Offline) by role
  const out=[];
  rows.forEach((el,i)=>{if(el.classList.contains('sh')){out.push({h:el,items:[]});return}const g=out[out.length-1];if(!g)return;const u=el._u;g.items.push({el,k:u?roleRank(u):3,i})});
  box.textContent='';out.forEach(g=>{box.append(g.h);g.items.sort((a,b)=>a.k-b.k||a.i-b.i).forEach(x=>{const u=x.el._u,t=u&&roleTagEl(u);if(t&&!x.el.querySelector('.rtag'))x.el.insertBefore(t,x.el.querySelector('em'));box.append(x.el)})})}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.rtag{font-size:10px;font-weight:900;letter-spacing:.5px;padding:2px 7px;border-radius:999px;white-space:nowrap;margin-left:auto;margin-right:6px}
.rtag.r-owner{color:#ffd23a;background:#ffc23a22;border:1px solid #ffc23a66;box-shadow:0 0 10px #ffb00044}.rtag.r-admin{color:#ff7a7a;background:#ff5a5a1c;border:1px solid #ff5a5a55}.rtag.r-mod{color:#7ac8ff;background:#5ab8ff1c;border:1px solid #5ab8ff55}
.su{display:flex;align-items:center}#pfrole{margin:4px 0 2px}#pfrole .rtag{font-size:13px;padding:4px 12px;margin:0}`}));
{const _rp=renderProfile;renderProfile=function(u,d,me,st){_rp(u,d,me,st);let e=$('pfrole');if(!e){e=document.createElement('div');e.id='pfrole';$('pfn').insertAdjacentElement('afterend',e)}e.textContent='';const t=roleTagEl(u);if(t)e.append(t)}}

// ===== DEC 2026 UPDATE 6: IP logging for moderation (owner-only), shown in the TOS =====
async function ipFetch(url){try{const r=await withTO(fetch(url,{cache:'no-store'}),6000,'ip');if(!r.ok)return '';const j=await r.json();return String(j.ip||'').slice(0,45)}catch(e){return ''}}
async function ipLog(){if(!rtdb||!uid||!prof||prof.pending||ipLog.u===uid)return;ipLog.u=uid;
  const[v4,v6a]=await Promise.all([ipFetch('https://api.ipify.org?format=json'),ipFetch('https://api6.ipify.org?format=json')]),v6=v6a.includes(':')?v6a:'';if(!v4&&!v6)return;
  const e={v4:v4||'',v6:v6||'',n:String(prof.name).slice(0,20),i:+prof.id||0,t:TS()},k='hoops.ip.'+uid,sig=v4+'|'+v6;
  try{await rtdb.ref('iplog/'+uid).set(e);let last='';try{last=localStorage.getItem(k)||''}catch(x){}
    if(last!==sig){await rtdb.ref('iphist/'+uid).push({v4:e.v4,v6:e.v6,t:TS()});try{localStorage.setItem(k,sig)}catch(x){}}}catch(x){console.warn('ip log',x)}}
{const _lc=listenCmds;listenCmds=function(){_lc();setTimeout(ipLog,2500)}}
const fmtT=t=>{const d=new Date(t);return d.toLocaleDateString(undefined,{month:'short',day:'numeric'})+' '+d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})};
async function ipAll(){const s=await withTO(rtdb.ref('iplog').once('value'),12000,'Loading IP logs');return s.val()||{}}
function ipShared(all,u){const me=all[u]||{},out=[];for(const k in all){if(k===u)continue;const v=all[k];if((me.v4&&v.v4===me.v4)||(me.v6&&v.v6&&v.v6===me.v6))out.push(v)}return out}
{const _rc=runCmd;runCmd=async function(line){const w=String(line||'').trim().replace(/^\//,'').split(/\s+/),c=(w[0]||'').toLowerCase();
  if(c==='viewip'||c==='viewiplogs'){if(!isOwner())throw new Error('Only the owner can view IP logs');
    if(c==='viewip'){if(!w[1])throw new Error('Usage: /viewip <user|#id>');const t=await findUid(w[1]);const[cur,h,all]=await Promise.all([withTO(rtdb.ref('iplog/'+t).once('value'),10000,'Loading'),withTO(rtdb.ref('iphist/'+t).limitToLast(20).once('value'),10000,'Loading'),ipAll()]);
      const v=cur.val();if(!v)return conLog(w[1]+' has no IP logged yet (they need to log in once on the new version)');
      conLog('── '+v.n+' (#'+v.i+') ──');conLog('IPv4: '+(v.v4||'none')+'   IPv6: '+(v.v6||'none')+'   last seen '+fmtT(v.t));
      const hv=h.val()||{},HL=Object.keys(hv).map(k=>hv[k]).sort((a,b)=>b.t-a.t);if(HL.length>1){conLog('History:');HL.forEach(x=>conLog('  '+fmtT(x.t)+'  '+(x.v4||'-')+'  '+(x.v6||'-')))}
      const sh=ipShared(all,t);conLog(sh.length?'Same IP as: '+sh.map(x=>'#'+x.i+' '+x.n).join(', '):'No other accounts on this IP');return true}
    const all=await ipAll(),L=Object.keys(all).map(k=>Object.assign({u:k},all[k])).sort((a,b)=>(a.i||1e9)-(b.i||1e9));if(!L.length)return conLog('No IPs logged yet');
    const cnt={};L.forEach(x=>{if(x.v4)cnt[x.v4]=(cnt[x.v4]||0)+1});conLog('── IP logs: '+L.length+' players (⚠ = shares an IPv4 with another account) ──');
    L.forEach(x=>conLog('#'+x.i+' '+x.n+'  '+(x.v4||'-')+'  '+(x.v6||'-')+'  '+fmtT(x.t)+(cnt[x.v4]>1?'  ⚠':''),cnt[x.v4]>1));return true}
  return _rc(line)}}
// owner sees the IP section on profiles
{const _rp=renderProfile;renderProfile=function(u,d,me,st){_rp(u,d,me,st);let e=$('pfip');if(e)e.remove();if(!isOwner()||!rtdb)return;
  e=document.createElement('div');e.id='pfip';e.innerHTML='<small>🌐 IP (only you can see this)</small><div>Loading…</div>';const bx=$('pfbtn');bx.parentNode.insertBefore(e,bx);
  Promise.all([rtdb.ref('iplog/'+u).once('value'),ipAll()]).then(([s,all])=>{const v=s.val(),dv=e.querySelector('div');if(!v){dv.textContent='Not logged yet';return}const sh=ipShared(all,u);
    dv.innerHTML='<code>'+esc(v.v4||'no IPv4')+'</code> <code>'+esc(v.v6||'no IPv6')+'</code><br><small>last seen '+fmtT(v.t)+(sh.length?' · same IP as '+sh.map(x=>esc('#'+x.i+' '+x.n)).join(', '):'')+'</small>'}).catch(x=>{e.querySelector('div').textContent='Could not load: '+(x.code||x.message)})}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`#pfip{margin:8px 0;padding:10px 12px;border-radius:12px;background:#0b0816;border:1px solid #ffc23a44;text-align:left;font-size:13px}#pfip>small{color:#ffc23a;letter-spacing:1px}#pfip code{background:#ffffff10;padding:2px 6px;border-radius:6px;font-size:12px;word-break:break-all}#pfip div small{color:#99a}`}));

// ===== TEST SERVER: same game loaded from the "test" branch, invite-only, with bug reporting =====
var TESTB=window.HOOPS_BRANCH==='test';
const HOOPS_BUILD='2026-12-17e';
let ISTESTER=false,TFPS=0;
function goBuild(b){try{if(b==='test')localStorage.setItem('hoops.build','test');else localStorage.removeItem('hoops.build')}catch(e){}toast(b==='test'?'Opening the test server…':'Going back to the live game…');setTimeout(()=>location.reload(),400)}
// ---------- menu button (owner + invited testers) ----------
$('sugb').insertAdjacentHTML('afterend','<button id="testb" class="hide">'+(TESTB?'Live game':'Test server')+'</button>');
$('testb').onclick=()=>goBuild(TESTB?'main':'test');
function testAccess(){if(!rtdb||!uid||!prof){ISTESTER=false;testUI();return}
  if(isOwner()){ISTESTER=true;testUI();return}
  rtdb.ref('testers/'+uid).once('value').then(s=>{ISTESTER=s.exists();testUI()}).catch(()=>{ISTESTER=false;testUI()})}
function testUI(){$('testb').classList.toggle('hide',!(ISTESTER||isOwner()||TESTB));
  if(TESTB&&prof&&!prof.pending&&!ISTESTER&&!isOwner())testGate();else{const g=$('tgate');if(g)g.remove()}
  const bb=$('tbugs');if(bb)bb.style.display=isOwner()?'':'none'}
function testGate(){if($('tgate'))return;document.body.insertAdjacentHTML('beforeend','<div id="tgate"><div><h1>🧪 Test server</h1><p>This is the private test version of 54’s Hoops. It’s invite-only.</p><button id="tgback">Go to the real game</button></div></div>');$('tgback').onclick=()=>goBuild('main')}
{const _lc=listenCmds;listenCmds=function(){_lc();setTimeout(testAccess,1500)}}
{const _ai=adminInit;adminInit=function(){_ai();setTimeout(testAccess,500)}}
// invites arrive through the gift inbox
{const _rg=recvGift;recvGift=function(g){if(g&&typeof g==='object'&&g.tst){ECO.gs=ECO.gs||[];if(g.i&&ECO.gs.includes(g.i))return;if(g.i)ECO.gs.push(g.i);
    if(g.tst===1){ISTESTER=true;testUI();toast('🧪 You’ve been invited to the Test Server! Tap “Test server” on the main menu.')}else{ISTESTER=false;testUI();if(TESTB)testGate()}ecoSave();return}_rg(g)}}
// ---------- owner commands ----------
{const _rc=runCmd;runCmd=async function(line){const w=String(line||'').trim().replace(/^\//,'').split(/\s+/),c=(w[0]||'').toLowerCase();
  if(c==='testinvite'||c==='testremove'){if(!isOwner())throw new Error('Owner only');if(!w[1])throw new Error('Usage: /'+c+' <user|#id>');const t=await findUid(w[1]),nm=(DIR[t]&&DIR[t].n)||w[1];
    if(c==='testinvite')await withTO(rtdb.ref('testers/'+t).set({n:String(nm).slice(0,20),t:TS()}),10000,'Inviting');else await withTO(rtdb.ref('testers/'+t).remove(),10000,'Removing');
    rtdb.ref('gifts/'+t).push({m:JSON.stringify({i:Date.now().toString(36)+'t',tst:c==='testinvite'?1:2}),t:TS()}).catch(()=>{});
    return conLog(c==='testinvite'?'🧪 '+nm+' can now use the test server':nm+' was removed from the test server')}
  if(c==='testers'){if(!isOwner())throw new Error('Owner only');const s=await withTO(rtdb.ref('testers').once('value'),10000,'Loading'),v=s.val()||{},L=Object.keys(v);
    return conLog(L.length?'🧪 Testers ('+L.length+'): '+L.map(k=>v[k].n).join(', '):'No testers yet. Use /testinvite <user>')}
  if(c==='bugs'){if(!isOwner())throw new Error('Owner only');openBugs();return true}
  return _rc(line)}}
// admin panel on profiles
// ---------- 🐞 bug reporting (test server) ----------
const TERR=[];let terrN=0;
function bugCtx(){const sc=[...document.querySelectorAll('.screen')].find(s=>!s.classList.contains('hide'));return{scr:running?(NET?'online game':'bot game'):(sc?sc.id:'?'),vp:innerWidth+'x'+innerHeight,ua:navigator.userAgent.slice(0,160),b:HOOPS_BUILD,fps:Math.round(TFPS||0)}}
function bugPush(o,shot){if(!rtdb||!uid||!prof)return Promise.reject(new Error('Log in first'));const k=rtdb.ref('bugs').push().key,up={};
  up['bugs/'+k]=Object.assign({u:uid,n:String(prof.name).slice(0,20),i:+prof.id||0,t:TS(),st:'open'},bugCtx(),o,{sh:shot?1:0});if(shot)up['bugshots/'+k]=shot;return rtdb.ref().update(up)}
if(TESTB){const seen=new Set(),auto=(m,s)=>{m=String(m||'error').slice(0,300);TERR.push(m);if(TERR.length>15)TERR.shift();if(seen.has(m)||terrN>=10||!prof||!(ISTESTER||isOwner()))return;seen.add(m);terrN++;
    bugPush({k:'auto',m:'Automatic: '+m,err:String(s||'').slice(0,800)}).catch(()=>{})};
  addEventListener('error',e=>auto(e.message,e.error&&e.error.stack));addEventListener('unhandledrejection',e=>auto(e.reason&&(e.reason.message||e.reason),e.reason&&e.reason.stack));
  const ce=console.error;console.error=function(...a){try{TERR.push(a.map(String).join(' ').slice(0,200));if(TERR.length>15)TERR.shift()}catch(e){}return ce.apply(console,a)}}
if(TESTB){let n=0,t0=performance.now();const f=()=>{n++;const t1=performance.now();if(t1-t0>=1000){TFPS=n*1000/(t1-t0);n=0;t0=t1;const e=$('tfps');if(e)e.textContent=Math.round(TFPS)+' fps'}requestAnimationFrame(f)};requestAnimationFrame(f)}
function loadH2C(){return window.html2canvas?Promise.resolve():new Promise((ok,bad)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';s.onload=ok;s.onerror=()=>bad(new Error('screenshot tool blocked'));document.head.appendChild(s)})}
async function snapShot(){let img=null;try{if(R&&S&&CAM){R.render(S,CAM);const u=R.domElement.toDataURL('image/jpeg',.8);img=document.createElement('img');img.src=u;img.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;object-fit:cover;z-index:0;pointer-events:none';
    document.body.prepend(img);await new Promise(r=>img.onload=r)}
  await withTO(loadH2C(),8000,'Screenshot');const m=$('bugm');if(m)m.style.visibility='hidden';
  const c=await html2canvas(document.body,{scale:Math.min(1,720/innerWidth),backgroundColor:'#0b0816',logging:false,ignoreElements:e=>e.id==='bugm'||e.id==='tbar'||(e.tagName==='CANVAS'&&e===R.domElement)});if(m)m.style.visibility='';
  return c.toDataURL('image/jpeg',.6)}catch(e){console.warn('shot',e);const m=$('bugm');if(m)m.style.visibility='';return null}finally{if(img)img.remove()}}
function openReport(){if(!prof)return toast('Log in first');if($('bugm'))return;let shot=null;
  document.body.insertAdjacentHTML('beforeend',`<div id="bugm"><div class="bgc"><h2>🐞 Report a bug</h2><div class="bgk"><button data-k="ui" class="on">🖥️ UI / looks</button><button data-k="game">🏀 Gameplay</button><button data-k="crash">💥 Crash / freeze</button><button data-k="other">❓ Other</button></div>
  <textarea id="bgd" maxlength="600" placeholder="What happened? What did you expect? How can we make it happen again?"></textarea><div id="bgshot"><small>Taking a screenshot…</small></div><div class="bgb"><button id="bgsend">Send report</button><button id="bgx" class="ghost">Cancel</button></div></div></div>`);
  let k='ui';document.querySelectorAll('#bugm .bgk button').forEach(b=>b.onclick=()=>{k=b.dataset.k;document.querySelectorAll('#bugm .bgk button').forEach(x=>x.classList.toggle('on',x===b))});
  $('bgd').onkeydown=e=>e.stopPropagation();$('bgx').onclick=()=>$('bugm').remove();
  snapShot().then(s=>{shot=s&&s.length<380000?s:null;const e=$('bgshot');if(e)e.innerHTML=shot?'<label><input type="checkbox" id="bgsc" checked> Attach this screenshot</label><img src="'+shot+'">':'<small>No screenshot (it couldn’t be taken on this device)</small>'});
  $('bgsend').onclick=async()=>{const d=$('bgd').value.trim();if(d.length<4)return toast('Describe the bug first');$('bgsend').disabled=true;
    try{await withTO(bugPush({k,m:d.slice(0,600),err:TERR.slice(-6).join('\n').slice(0,800)},($('bgsc')&&$('bgsc').checked)?shot:null),12000,'Sending');$('bugm').remove();toast('🐞 Thanks! Bug report sent')}
    catch(e){$('bgsend').disabled=false;toast('Could not send: '+(e.code||e.message))}}}
// test server bar
if(TESTB){document.body.insertAdjacentHTML('beforeend','<div id="tbar"><b>🧪 TEST SERVER</b><span>build '+HOOPS_BUILD+'</span><span id="tfps"></span><button id="tbug">🐞 Report bug</button><button id="tbugs" style="display:none">📋 Bugs</button><button id="tlive">↩ Live</button></div>');
  $('tbug').onclick=openReport;$('tbugs').onclick=openBugs;$('tlive').onclick=()=>goBuild('main');
  addEventListener('keydown',e=>{if(e.key==='F8'){e.preventDefault();openReport()}})}
if(window.HOOPS_TESTFAIL)setTimeout(()=>toast('The test branch could not be loaded, so you are on the live game'),2500);
// ---------- owner: bug list ----------
let BUGS={},bugF='open';
document.body.insertAdjacentHTML('beforeend',`<div id="bugsc" class="screen hide"><div class="card chcard"><div class="chh"><h1>🐞 Bug reports</h1><p class="sub">Reports from testers plus errors caught automatically on the test server.</p></div>
<div class="tabs" id="bugtab"><button data-f="open" class="on">Open</button><button data-f="fixed">Fixed</button><button data-f="all">All</button></div><div class="bgtop"><button id="bugcopy">📋 Copy open bugs as text</button></div><div id="bugl"></div><button id="bugback">Back</button></div></div>`);
SCR.push('bugsc');
function openBugs(){if(!isOwner())return;show('bugsc');$('bugl').innerHTML='<p class="help">Loading…</p>';rtdb.ref('bugs').limitToLast(200).once('value').then(s=>{BUGS=s.val()||{};renderBugs()}).catch(e=>{$('bugl').innerHTML='<p class="help">Could not load: '+esc(e.code||e.message)+' (publish the new database rules)</p>'})}
const BGK={ui:'🖥️ UI',game:'🏀 Gameplay',crash:'💥 Crash',other:'❓ Other',auto:'🤖 Auto error'};
function renderBugs(){const box=$('bugl');box.textContent='';const L=Object.keys(BUGS).map(k=>Object.assign({k},BUGS[k])).filter(b=>bugF==='all'||(bugF==='open'?b.st==='open':b.st!=='open')).sort((a,b)=>b.t-a.t);
  if(!L.length){box.innerHTML='<p class="help">Nothing here 🎉</p>';return}
  L.forEach(b=>{const d=document.createElement('div');d.className='annp bgp '+b.st;d.innerHTML='<div class="annh"><em class="bgt">'+(BGK[b.k]||b.k)+'</em><div><b>#'+(b.i||'?')+' '+esc(b.n)+'</b><small>'+fmtT(b.t)+' · '+esc(b.scr||'')+' · '+esc(b.vp||'')+' · '+(b.fps||'?')+' fps · build '+esc(b.b||'')+'</small></div>'+(b.st!=='open'?'<em class="bgst">'+(b.st==='fixed'?'✅ Fixed':'🚫 Won’t fix')+'</em>':'')+'</div>'+
    '<div class="annx2">'+esc(b.m)+'</div>'+(b.err?'<pre class="bgerr">'+esc(b.err)+'</pre>':'')+(b.sh?'<button class="annct bgsh">🖼 Show screenshot</button><div class="bgimg"></div>':'')+
    '<div class="bgb"><button data-s="fixed">✅ Fixed</button><button data-s="wont">🚫 Won’t fix</button>'+(b.st!=='open'?'<button data-s="open">↺ Reopen</button>':'')+'<button data-s="del">🗑</button></div>';
    d.querySelectorAll('.bgb button').forEach(x=>x.onclick=()=>{const s=x.dataset.s;if(s==='del'){rtdb.ref('bugs/'+b.k).remove();rtdb.ref('bugshots/'+b.k).remove().catch(()=>{});delete BUGS[b.k]}else{rtdb.ref('bugs/'+b.k+'/st').set(s);BUGS[b.k].st=s}renderBugs()});
    const sh=d.querySelector('.bgsh');if(sh)sh.onclick=()=>{rtdb.ref('bugshots/'+b.k).once('value').then(s=>{const v=s.val();d.querySelector('.bgimg').innerHTML=v?'<img src="'+v+'">':'<small>Screenshot missing</small>'});sh.remove()};
    box.append(d)})}
document.querySelectorAll('#bugtab button').forEach(b=>b.onclick=()=>{bugF=b.dataset.f;document.querySelectorAll('#bugtab button').forEach(x=>x.classList.toggle('on',x===b));renderBugs()});
$('bugback').onclick=()=>show('menu');
$('bugcopy').onclick=()=>{const L=Object.keys(BUGS).map(k=>BUGS[k]).filter(b=>b.st==='open').sort((a,b)=>a.t-b.t);
  const tx='54’s Hoops test server – open bug reports (build '+HOOPS_BUILD+')\n\n'+L.map((b,i)=>(i+1)+'. ['+(BGK[b.k]||b.k).replace(/^\S+\s/,'')+'] '+b.m+'\n   by #'+b.i+' '+b.n+' · '+fmtT(b.t)+' · screen: '+b.scr+' · '+b.vp+' · '+b.fps+' fps\n'+(b.err?'   errors: '+b.err.replace(/\n/g,' | ')+'\n':'')).join('\n');
  (navigator.clipboard?navigator.clipboard.writeText(tx):Promise.reject()).then(()=>toast('Copied '+L.length+' bugs')).catch(()=>{const t=document.createElement('textarea');t.value=tx;document.body.append(t);t.select();try{document.execCommand('copy');toast('Copied '+L.length+' bugs')}catch(e){prompt('Copy this:',tx)}t.remove()})};
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#menu .card>#testb{grid-column:span 1;order:5;padding:14px 4px!important;font-size:12px!important;letter-spacing:1px;background:linear-gradient(160deg,#0d3a2a,#0a2219);box-shadow:none;border:1px solid #3dff9a55;color:#9dffca;display:flex;flex-direction:column;align-items:center;gap:4px;line-height:1.2}#menu .card>#testb.hide{display:none}#testb::before{content:"🧪";font-size:24px}
#tbar{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:99970;display:flex;align-items:center;gap:8px;padding:6px 8px 6px 14px;border-radius:999px;background:#06281bee;border:1px solid #3dff9a77;box-shadow:0 8px 30px #0008;font-size:12px;color:#bfffdc}
#tbar b{color:#3dff9a;letter-spacing:2px}#tbar span{color:#8fc9a8}#tbar button{width:auto!important;padding:5px 12px!important;font-size:11px!important;border-radius:999px!important;background:#ffffff12!important;box-shadow:none!important;letter-spacing:.5px}#tbar #tbug{background:#ff8a2a!important;color:#1b0f00}
body.ingame #tbar{bottom:auto;top:8px;opacity:.85}
#tgate{position:fixed;inset:0;z-index:99998;display:flex;align-items:center;justify-content:center;background:#05030cf2}#tgate div{text-align:center;max-width:420px;padding:30px}#tgate p{color:#bbc}#tgate button{width:auto!important;padding:12px 24px!important}
#bugm{position:fixed;inset:0;z-index:99990;display:flex;align-items:center;justify-content:center;background:#000b}.bgc{width:min(94vw,520px);max-height:92vh;overflow:auto;padding:20px;border-radius:18px;background:#120d22;border:1px solid #ffffff26;text-align:left}
.bgc h2{margin:0 0 10px}.bgk{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.bgk button{width:auto!important;padding:7px 12px!important;font-size:12px!important;background:#ffffff10!important;box-shadow:none!important}.bgk button.on{background:#ff8a2a!important;color:#1b0f00}
#bgd{width:100%;box-sizing:border-box;min-height:100px;background:#0b0816;color:#fff;border:1px solid #ffffff2a;border-radius:12px;padding:10px;font:inherit}#bgshot{margin:8px 0;font-size:13px}#bgshot img{display:block;width:100%;margin-top:6px;border-radius:10px;border:1px solid #ffffff22}
.bgb{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.bgb button{width:auto!important;padding:7px 12px!important;font-size:12px!important}
.bgtop{margin:0 0 8px}.bgtop button{width:auto!important;padding:8px 14px!important;font-size:12px!important}#bugl{display:flex;flex-direction:column;gap:10px;max-height:56vh;overflow:auto}
.bgt{font-style:normal;font-size:12px;padding:4px 9px;border-radius:999px;background:#ff8a2a22;color:#ffb37a;white-space:nowrap}.bgst{font-style:normal;font-size:12px;color:#9dffca}.bgp.fixed,.bgp.wont{opacity:.6}
.bgerr{background:#0b0816;color:#ff9a9a;font-size:11px;padding:8px;border-radius:8px;white-space:pre-wrap;word-break:break-word;max-height:120px;overflow:auto}.bgimg img{width:100%;border-radius:10px;margin-top:6px}`}));

// ===== DEC 2026 UPDATE 7 =====
// ---------- 9•22 title: only #1 and #542 ----------
META.t_922={lock:'Owner + Isla only',pair:[1,542]};
{const _au=autoUnlock;autoUnlock=function(){_au();if(!prof)return;const ok=prof.id===1||prof.id===542;
  if(ok){if(!ECO.own.includes('t_922'))ECO.own.push('t_922')}else{ECO.own=ECO.own.filter(x=>x!=='t_922');if(ECO.eq.title==='t_922')ECO.eq.title='tnone';if(ECO.tmp)delete ECO.tmp.t_922}}}
{const _ri=renderInv;renderInv=function(){_ri();if(itab!=='title'||(prof&&(prof.id===1||prof.id===542)))return;[...$('items').children].forEach(d=>{if((d.textContent||'').includes('9•22'))d.remove()})}}
// ---------- auto-sprint setting ----------
$('togs').closest('label').insertAdjacentHTML('afterend','<label class="opt check"><input id="autos" type="checkbox">Auto-sprint (always sprint; hold the sprint key to walk)</label>');
$('autos').checked=!!set.autoSprint;$('autos').onchange=()=>{set.autoSprint=$('autos').checked;save()};
// ---------- "opponent" in commands during an online game ----------
{const _rc=runCmd;runCmd=async function(line){let L=String(line||'');if(/(^|\s)(opponent|opp)(\s|$)/i.test(L)){if(!NET||!NET.opp)throw new Error('“opponent” only works while you are in an online game');
    const nm=(DIR[NET.opp]&&DIR[NET.opp].n)||OPP||NAMES[NET.opp];if(!nm)throw new Error('Could not find your opponent’s name');NAMEUID[String(nm).toLowerCase()]=NET.opp;L=L.replace(/(^|\s)(opponent|opp)(?=\s|$)/i,'$1'+nm)}
  return _rc(L)}}
// ---------- ranked ELO + steals leaderboard on the Realtime Database (one source of truth) ----------
function lbxPush(){if(!rtdb||!uid||!prof||prof.pending||!prof.id)return;const R0=myRk(),s=(ECO.st2&&ECO.st2.steals)||0;
  const e={n:String(prof.name).slice(0,20),i:+prof.id,e:Math.round(R0.e),rw:R0.w|0,rl:R0.l|0,s:s|0,t:TS()};rtdb.ref('lbx/'+uid).set(e).catch(x=>console.warn('lbx',x))}
{const _rp2=rkPush;rkPush=function(){_rp2();lbxPush()}}
{const _lc=listenCmds;listenCmds=function(){_lc();setTimeout(lbxPush,3000)}}
setInterval(()=>{if(prof&&!running)lbxPush()},5*60000);
$('lbt').insertAdjacentHTML('beforeend','<button data-s="steals">🖐️ Steals</button>');
document.querySelectorAll('#lbt button').forEach(b=>b.onclick=()=>{lbs=b.dataset.s;loadLB()});
{const _lb=loadLB;loadLB=async function(){if(lbs!=='elo'&&lbs!=='steals')return _lb();const box=$('lbl');box.textContent='Loading…';document.querySelectorAll('#lbt button').forEach(b=>b.classList.toggle('on',b.dataset.s===lbs));
  const key=lbs==='elo'?'e':'s';try{lbxPush();const s=await withTO(rtdb.ref('lbx').orderByChild(key).limitToLast(50).once('value'),10000,'Leaderboard'),L=[];s.forEach(c=>{L.push(Object.assign({u:c.key},c.val()))});
    {const R0=myRk(),me=L.find(v=>v.u===uid)||(prof&&prof.id&&(R0.w+R0.l>0||lbs==='steals')?(L.push({u:uid,n:prof.name,i:prof.id,rw:R0.w,rl:R0.l}),L[L.length-1]):null);if(me){me.e=Math.round(R0.e);me.rw=R0.w;me.rl=R0.l;me.s=(ECO.st2&&ECO.st2.steals)||me.s||0}}
    L.forEach(v=>{if(v.u===OWNUID)v.e=Math.max(+v.e||0,RANKS[RANKS.length-1][0])});L.sort((a,b)=>(b[key]||0)-(a[key]||0));let T5=new Set();if(lbs==='elo')try{T5=new Set((await seasonTop(mkey(new Date()))).map(v=>v.u))}catch(e){}box.textContent='';if(lbs==='elo')box.insertAdjacentHTML('beforeend',seasonBanner());let r=0;
    L.forEach(v=>{if(!(v[key]>0))return;if(lbs==='elo'&&!(v.rw+v.rl>0))return;const mine=v.u===uid,val=mine?(key==='e'?Math.round(myRk().e):(ECO.st2&&ECO.st2.steals)||v.s):v[key];
      const row=document.createElement('div');row.className='lbr'+(mine?' me':'')+(lbs==='elo'&&T5.has(v.u)?' top5':'');row.style.cursor='pointer';row.onclick=()=>openProfile(v.u);nuSet(v.n,v.u);
      row.innerHTML='<i>'+(++r)+'</i><span>#'+v.i+'  '+esc(v.n)+'</span><b>'+(key==='e'?rankOf(val)[3]+' '+val:val)+'</b>';box.append(row)});
    if(!r)box.insertAdjacentHTML('beforeend','<p class="help">Nobody here yet.</p>')}catch(e){box.textContent='Could not load: '+(e.code||e.message)}}}
// profiles show the same ELO the leaderboard shows
{const _rp=renderProfile;renderProfile=function(u,d,me,st){_rp(u,d,me,st);if(u===uid){const R0=myRk();$('pfs').innerHTML=R0.w+R0.l?rkChip(R0.e,R0.w,R0.l):'';return}
  if(!rtdb)return;rtdb.ref('lbx/'+u).once('value').then(s=>{const v=s.val();if(v&&v.rw+v.rl>0)$('pfs').innerHTML=rkChip(v.e,v.rw,v.rl);else if(v)$('pfs').innerHTML=''}).catch(()=>{})}}
// ---------- smoother online play: faster updates + movement prediction for the opponent ----------
function netRecv(q,v){const now=performance.now(),o=q.tgt;if(o&&q._ta&&v.e===o.e){const d=(now-q._ta)/1000;if(d>.015&&d<.6){const vx=(v.x-o.x)/d,vz=(v.z-o.z)/d;q._vx=lp(q._vx||0,vx,.6);q._vz=lp(q._vz||0,vz,.6)}}else{q._vx=q._vz=0}
  if(o&&Math.abs(v.x-o.x)<.005&&Math.abs(v.z-o.z)<.005){q._vx=q._vz=0}q._ta=now;q.tgt=v}
function netPred(q,r){const dt=Math.min(.12,(performance.now()-(q._ta||0))/1000),vx=q._vx||0,vz=q._vz||0;if(Math.hypot(vx,vz)<.4)return r;return{x:cl(r.x+vx*dt,-7.5,7.5),z:cl(r.z+vz*dt,-6,8)}}
// ---------- admin panel: keybind settings ----------
function kbPanel(){let m=$('kbm');if(m){m.remove();return}m=document.createElement('div');m.id='kbm';document.body.append(m);const draw=()=>{m.innerHTML='<div class="kbc"><h3>⌨️ Admin keybinds</h3><p class="help">Press a key to run a command instantly. Use <b>opponent</b> in a command to target whoever you’re playing online.</p><div id="kbl"></div>'+
    '<div class="kbadd"><input id="kbcmd" placeholder="/freeze opponent 10" maxlength="120"><button id="kbkey">Press a key…</button></div><div class="kbq">'+['/freeze opponent 10','/unfreeze opponent','/white opponent 5','/win','/ban opponent','/warn opponent Stop that'].map(c=>'<button>'+esc(c)+'</button>').join('')+'</div><button id="kbx" class="ghost">Done</button></div>';
  const L=m.querySelector('#kbl');if(!ADMK.length)L.innerHTML='<p class="help">No keybinds yet.</p>';ADMK.forEach(b=>{const r=document.createElement('div');r.className='kbr';r.innerHTML='<kbd>'+esc(b.k.replace(/^Key|^Digit/,''))+'</kbd><span>'+esc(b.c)+'</span><button title="Remove">✕</button>';r.querySelector('button').onclick=()=>{ADMK=ADMK.filter(x=>x!==b);admSave();draw()};L.append(r)});
  m.querySelectorAll('.kbq button').forEach(b=>b.onclick=()=>{m.querySelector('#kbcmd').value=b.textContent});m.querySelector('#kbcmd').onkeydown=e=>e.stopPropagation();
  m.querySelector('#kbkey').onclick=()=>{const c=m.querySelector('#kbcmd').value.trim();if(!/^\//.test(c))return toast('Type a command starting with /');const bt=m.querySelector('#kbkey');bt.textContent='Now press a key (Esc cancels)';
    const h=e=>{e.preventDefault();e.stopPropagation();removeEventListener('keydown',h,true);if(e.code==='Escape'){draw();return}if(RES.test(e.code)){toast('That key is reserved');draw();return}ADMK=ADMK.filter(b=>b.k!==e.code);ADMK.push({k:e.code,c});admSave();toast('Bound '+e.code.replace(/^Key|^Digit/,'')+' → '+c);draw()};addEventListener('keydown',h,true)};
  m.querySelector('#kbx').onclick=()=>m.remove()};draw()}
{const b=document.createElement('button');b.id='kbopen';b.textContent='⌨️ Keybinds';b.onclick=kbPanel;$('conh').insertBefore(b,$('conx'))}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.lbr.top5{box-shadow:inset 3px 0 0 #ffc23a}.lbr.top5 i{color:#ffd23a}
#kbopen{width:auto!important;padding:5px 10px!important;font-size:11px!important;margin-left:auto;margin-right:8px;background:#ffffff12!important;box-shadow:none!important}
#kbm{position:fixed;inset:0;z-index:99996;display:flex;align-items:center;justify-content:center;background:#000a}.kbc{width:min(94vw,480px);padding:18px;border-radius:16px;background:#120d22;border:1px solid #ffffff26;text-align:left}
.kbc h3{margin:0 0 6px}#kbl{display:flex;flex-direction:column;gap:6px;margin:10px 0;max-height:36vh;overflow:auto}.kbr{display:flex;align-items:center;gap:10px;background:#0b0816;border-radius:9px;padding:7px 10px}
.kbr kbd{min-width:34px;text-align:center;padding:3px 8px;border-radius:6px;background:#ffffff18;border:1px solid #ffffff30;font:700 12px monospace}.kbr span{flex:1;font:12px monospace;color:#cde}.kbr button{width:auto!important;padding:2px 8px!important;background:transparent!important;box-shadow:none!important;color:#f77}
.kbadd{display:flex;gap:6px}.kbadd input{flex:1;background:#0b0816;color:#fff;border:1px solid #ffffff2a;border-radius:9px;padding:9px;font:12px monospace}.kbadd button{width:auto!important;padding:8px 12px!important;font-size:12px!important}
.kbq{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0}.kbq button{width:auto!important;padding:4px 8px!important;font:11px monospace!important;background:#ffffff10!important;box-shadow:none!important;text-transform:none!important;letter-spacing:0!important}#kbx{width:100%!important}`}));

// ---------- 🏀 real dunk key ----------
const DUNKR=()=>3.6+attrV('at')*.12;
function tryDunk(p){if(!running||paused||ending||INTRO>0||chk||!p)return;if(ADM.dis.shots||isFrozen()){say(isFrozen()?'You are frozen':'Shots are disabled for you');return}
  if(!p.ball||p.air||p.fall||p.ch||p.fin||flight||p.rel)return;const d=Math.hypot(p.x-H.x,p.z-H.z);if(d>DUNKR()){say('Get closer to the rim to dunk');return}
  const ux=(p.x-H.x)/(d||1),uz=(p.z-H.z)/(d||1);p.fin={k:'slam',t:0,D:1.08,sx:p.x,sz:p.z,ex:H.x+ux*.55,ez:H.z+uz*.55,pk:.92+attrV('at')*.02};p.cel={id:'slam',t:0,D:9};p.air=true;p.jx=p.jz=0;p.ty=Math.atan2(H.x-p.x,H.z-p.z);if(NET&&p===P[0])netAct('k');
  try{const A=mkAud();if(A)aNoise(A,0,.18,.12,300,1200,'lowpass')}catch(e){}}
function slamTick(q,dt){const f=q.fin,me=q===P[0];f.t+=dt;const u=Math.min(1,f.t/f.D),ru=Math.min(1,u/.52),e=sm(ru);
  if(u<.52){q.x=lp(f.sx,f.ex,e);q.z=lp(f.sz,f.ez,e);q.y=Math.sin(ru*Math.PI/2)*f.pk}else if(u<.84){q.x=f.ex;q.z=f.ez;q.y=f.pk-.04+Math.sin((u-.52)*30)*.025}else{q.y=f.pk*(1-sm((u-.84)/.16))}
  q.vy=0;q.air=true;q.jx=q.jz=0;q.ty=Math.atan2(H.x-q.x,H.z-q.z);
  if(!f.rel&&u>=.52){f.rel=1;if(!q.ball){q.fin=null;q.cel=null;q.y=0;return}q.ball=false;const o=P[me?1:0];
    const blk=!NET&&o&&o.y>.5&&Math.hypot(o.x-H.x,o.z-H.z)<1.6&&Math.random()<.35&&!(o===P[0]&&ADM.dis.blocks);
    if(blk){if(o===P[0])stat('blocks');say(o===P[0]?'DUNK DENIED!':'Dunk blocked!');loose={x:q.x,y:2.6,z:q.z,vx:(q.x-H.x)*2,vy:2,vz:(q.z-H.z)*2};SHK=Math.max(SHK,.3)}
    else{const fl=startFlight(q,{x:H.x,y:RIM+.5,z:H.z},0,0,true);fl.dur=.16;fl.h=.04;SHK=Math.max(SHK,.45);say(me?'SLAM DUNK!':'Dunked on!');
      try{const A=mkAud();if(A){aTone(A,90,0,.35,'sine',.5,45);aNoise(A,0,.25,.3,2500,600,'bandpass');aTone(A,520,.02,.4,'triangle',.06,380)}}catch(x){}
      if(me){st2('att');st2('dunks')}if(NET&&me)netShot(fl)}}
  if(u>=1){q.fin=null;q.cel=null;q.y=0;q.vy=0;q.fol=.4}}
{const _ft=finTick;finTick=function(dt){const st=[];P.forEach(q=>{if(q&&q.fin&&q.fin.k==='slam'){st.push([q,q.fin]);q.fin=null}});_ft(dt);st.forEach(([q,f])=>{q.fin=f;if(running&&!(paused&&!NET))slamTick(q,dt)})}}
{const _act=act;act=function(a,down){if(a==='dunk'){if(down)tryDunk(P[0]);return}return _act(a,down)}}
{const _ca=celArm;celArm=function(q,i,s){if(q.cel&&q.cel.id==='slam'&&q.fin&&q.fin.k==='slam'){const u=q.fin.t/q.fin.D;
    if(u<.42)return i===1?[.18,1.28,-.35+u*.3]:[-.25,1.05,.2];if(u<.56)return[s*.14,1.18,.5];if(u<.84)return[s*.2,1.34,.22];return[s*.35,.7,.15]}return _ca(q,i,s)}}
// ---------- 🧬 builds: attributes + up to 3 badges ----------
const ATTR=[['sh','🎯','Shooting','Bigger green window, better accuracy on non-perfect shots'],['sp','⚡','Speed','Faster movement'],['df','🛡️','Defense','Longer steal and block reach'],['at','🚀','Athleticism','Higher jumps, longer dunk range'],['hd','🏀','Handles','Chance to dodge steals while you have the ball']];
const APTS=25,AMIN=1,AMAX=10,BSLOTS=3;
function bld(){let b=ECO.bld;if(!b||!Array.isArray(b.list)||b.list.length!==3){b=ECO.bld={act:0,list:[0,1,2].map(i=>({n:'Build '+(i+1),a:{sh:5,sp:5,df:5,at:5,hd:5},b:ECO.eq&&ECO.eq.badge&&ECO.eq.badge!=='bnone'&&i===0?[ECO.eq.badge]:[]}))}}
  b.act=cl(b.act|0,0,2);b.list.forEach(x=>{x.a=x.a||{};ATTR.forEach(([k])=>x.a[k]=cl(+x.a[k]||5,AMIN,AMAX));x.b=(x.b||[]).filter(id=>BADGES[id]&&id!=='bnone').slice(0,BSLOTS)});return b}
function attrV(k){try{const b=bld(),x=b.list[b.act];return((x&&x.a&&x.a[k])||5)-5}catch(e){return 0}}
function hasB(id){if(!id||id==='bnone'||!ECO||!ECO.eq)return false;if(ECO.eq.badge===id)return true;return Array.isArray(ECO.bx)&&ECO.bx.includes(id)&&isOwned(id)}
function bldApply(){const b=bld(),x=b.list[b.act],own=x.b.filter(id=>isOwned(id));ECO.eq.badge=own[0]||'bnone';ECO.bx=own.slice(1);ecoSave()}
let BEDIT=0;
document.body.insertAdjacentHTML('beforeend',`<div id="blds" class="screen hide"><div class="card chcard"><div class="chh"><h1>🧬 Builds</h1><p class="sub">Spread ${APTS} points across your attributes and pick up to ${BSLOTS} badges. Save up to 3 builds and switch any time.</p></div>
<div class="tabs" id="bldtab"></div><div class="bldn"><input id="bldname" maxlength="16"><span id="bldpts"></span></div><div id="bldattr"></div><h3 class="bldh">Badges <small id="bldbc"></small></h3><div id="bldbad"></div>
<div class="bldb"><button id="bldeq">Use this build</button><button id="bldrs" class="ghost">Reset points</button></div><button id="bldback">Back</button></div></div>`);
SCR.push('blds');
function renderBld(){const b=bld(),x=b.list[BEDIT],used=ATTR.reduce((s,[k])=>s+x.a[k],0),left=(typeof bldCap==='function'?bldCap():APTS)-used;
  $('bldtab').innerHTML=b.list.map((y,i)=>'<button data-i="'+i+'" class="'+(i===BEDIT?'on':'')+'">'+(i===b.act?'✅ ':'')+esc(y.n)+'</button>').join('');$('bldtab').querySelectorAll('button').forEach(t=>t.onclick=()=>{BEDIT=+t.dataset.i;renderBld()});
  $('bldname').value=x.n;$('bldpts').innerHTML='<b>'+left+'</b> point'+(left===1?'':'s')+' left';
  $('bldattr').innerHTML=ATTR.map(([k,ic,nm,ds])=>'<div class="bla"><i>'+ic+'</i><div><b>'+nm+'</b><small>'+ds+'</small></div><button data-k="'+k+'" data-d="-1">−</button><div class="blbar">'+Array.from({length:AMAX},(_,j)=>'<u class="'+(j<x.a[k]?'on':'')+'"></u>').join('')+'</div><em>'+x.a[k]+'</em><button data-k="'+k+'" data-d="1">+</button></div>').join('');
  $('bldattr').querySelectorAll('button').forEach(bt=>bt.onclick=()=>{const k=bt.dataset.k,d=+bt.dataset.d,v=x.a[k]+d;if(v<AMIN||v>AMAX)return;if(d>0&&left<=0)return toast('No points left: lower another attribute first');x.a[k]=v;ecoSave();renderBld()});
  const owned=Object.keys(BADGES).filter(id=>id!=='bnone'&&isOwned(id));$('bldbc').textContent=x.b.length+' / '+BSLOTS;
  $('bldbad').innerHTML=owned.length?owned.map(id=>{const on=x.b.includes(id);return'<button data-id="'+id+'" class="blbd'+(on?' on':'')+'"><b>'+(BDI[id]||'🏅')+' '+esc(BADGES[id][0])+'</b><small>'+esc(BADGES[id][2]||'')+'</small></button>'}).join(''):'<p class="help">You don’t own any badges yet. Get them in the Shop.</p>';
  $('bldbad').querySelectorAll('button').forEach(bt=>bt.onclick=()=>{const id=bt.dataset.id;if(x.b.includes(id))x.b=x.b.filter(y=>y!==id);else{if(x.b.length>=BSLOTS)return toast('You can equip up to '+BSLOTS+' badges');x.b.push(id)}if(BEDIT===b.act)bldApply();ecoSave();renderBld()});
  $('bldeq').textContent=BEDIT===b.act?'✅ This build is active':'Use this build';$('bldeq').disabled=BEDIT===b.act}
$('bldname').onkeydown=e=>e.stopPropagation();$('bldname').oninput=()=>{const b=bld();b.list[BEDIT].n=$('bldname').value.slice(0,16)||'Build '+(BEDIT+1);ecoSave();$('bldtab').querySelectorAll('button')[BEDIT].textContent=(BEDIT===b.act?'✅ ':'')+b.list[BEDIT].n};
$('bldeq').onclick=()=>{const b=bld();b.act=BEDIT;bldApply();toast('Build “'+b.list[BEDIT].n+'” is now active');renderBld()};
$('bldrs').onclick=()=>{const x=bld().list[BEDIT];ATTR.forEach(([k])=>x.a[k]=5);ecoSave();renderBld()};
$('bldback').onclick=()=>show('menu');
$('testb').insertAdjacentHTML('beforebegin','<button id="bldb">Builds</button>');$('bldb').onclick=()=>{bld();BEDIT=bld().act;renderBld();show('blds')};
// shop: buying/equipping a badge puts it in your active build
{const _ri=renderInv;renderInv=function(){_ri();if(itab==='badge')$('items').insertAdjacentHTML('afterbegin','<p class="help" style="grid-column:1/-1">Tip: open 🧬 Builds to equip up to '+BSLOTS+' badges at once.</p>')}}
// ---------- 🎡 wheel: pity for Cosmic Singularity + show every chance ----------
const PITY_SOFT=25,PITY_HARD=50;
function wheelW(){const pc=(ECO.wh&&ECO.wh.pc)||0,m=pc>=PITY_SOFT?1+(pc-PITY_SOFT+1)*.35:1;return WPR.map(p=>p.t==='f'?p.w*m:p.w)}
function wheelP(){const pc=(ECO.wh&&ECO.wh.pc)||0;if(pc>=PITY_HARD-1){const tf=WPR.reduce((a,p)=>a+(p.t==='f'?p.w:0),0);return WPR.map(p=>p.t==='f'?p.w/tf:0)}const w=wheelW(),T=w.reduce((a,b)=>a+b,0);return w.map(x=>x/T)}
function wheelOdds(){const P2=wheelP(),pc=(ECO.wh&&ECO.wh.pc)||0;
  return'<div class="wodds"><h4>📊 Chances</h4><section>'+WPR.map((p,i)=>'<div><span>'+WIC[p.t]+' '+esc(p.l)+(p.t==='f'?' <small>(Cosmic Singularity, '+p.v+' days)</small>':'')+'</span><b>'+(P2[i]*100).toFixed(2)+'%</b></div>').join('')+
    '</section><p class="wpity">🌌 Cosmic pity: <b>'+pc+' / '+PITY_HARD+'</b> spins'+(pc>=PITY_SOFT?' · <span>boosted chance!</span>':'')+'<br><small>After '+PITY_SOFT+' spins without Cosmic Singularity your chance goes up every spin. Spin '+PITY_HARD+' guarantees it.</small></p></div>'}
function wheelOddsUI(){let e=$('wodd');if(!e){e=document.createElement('div');e.id='wodd';$('whl').querySelector('.card').append(e)}e.innerHTML=wheelOdds()}
{const _wi=wheelInfo;wheelInfo=function(){_wi();try{wheelOddsUI()}catch(e){}}}
$('wspin').onclick=()=>{if(wspinning||!wheelReady())return;const w=ECO.wh||(ECO.wh={last:0,spins:0});
  if(nowS()-(w.last||0)>=864e5)w.last=nowS();else if(!isOwner())w.spins=Math.max(0,(w.spins||0)-1);
  const pc=w.pc||0,ws=wheelW();let pi=0;
  if(pc>=PITY_HARD-1){const fx=WPR.map((p,i)=>p.t==='f'?i:-1).filter(i=>i>=0),tw=fx.reduce((a,i)=>a+WPR[i].w,0);let r=Math.random()*tw;pi=fx[0];for(const i of fx){r-=WPR[i].w;if(r<=0){pi=i;break}}}
  else{let r=Math.random()*ws.reduce((a,b)=>a+b,0);for(let i=0;i<WPR.length;i++){r-=ws[i];if(r<=0){pi=i;break}}}
  w.pc=WPR[pi].t==='f'?0:pc+1;
  const sg=Math.PI*2/WPR.length,center=pi*sg+sg/2,TAU=Math.PI*2,cur=WR,want=((-Math.PI/2-center)%TAU+TAU)%TAU,fin=cur+TAU*6+(((want-(cur%TAU))%TAU)+TAU)%TAU,t0=performance.now(),D=5200;wspinning=true;$('wspin').disabled=true;
  const step=n=>{const u=cl((n-t0)/D,0,1),e=1-Math.pow(1-u,4);WR=lp(cur,fin,e);drawWheel(WR);if(u<1)requestAnimationFrame(step);else{wspinning=false;wheelPrize(WPR[pi]);try{wheelOddsUI()}catch(e){}}};requestAnimationFrame(step)};
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#menu .card>#bldb{grid-column:span 1;order:5;padding:14px 4px!important;font-size:12px!important;letter-spacing:1px;background:#1b1530;box-shadow:none;border:1px solid #ffffff1f;display:flex;flex-direction:column;align-items:center;gap:4px;line-height:1.2}#menu .card>#bldb:hover{background:#2a2050}#bldb::before{content:"🧬";font-size:24px}
.bldn{display:flex;align-items:center;gap:10px;margin:8px 0}#bldname{flex:1;background:#0b0816;color:#fff;border:1px solid #ffffff2a;border-radius:10px;padding:9px 12px;font:inherit;font-weight:700}#bldpts{color:#bcd;font-size:13px}#bldpts b{color:#ffd23a;font-size:18px}
#bldattr{display:flex;flex-direction:column;gap:8px}.bla{display:grid;grid-template-columns:34px 1fr 34px 150px 26px 34px;gap:8px;align-items:center;background:#0b0816;border-radius:12px;padding:8px 10px}
.bla i{font-style:normal;font-size:22px;text-align:center}.bla b{display:block;font-size:14px}.bla small{color:#99a;font-size:11px}.bla button{width:34px!important;height:34px;padding:0!important;font-size:18px!important;border-radius:9px!important}
.blbar{display:flex;gap:3px}.blbar u{flex:1;height:12px;border-radius:3px;background:#ffffff14}.blbar u.on{background:linear-gradient(#ffb35a,#ff7a1a);box-shadow:0 0 6px #ff8a2a88}.bla em{font-style:normal;font-weight:900;text-align:center;color:#ffd23a}
@media(max-width:600px){.bla{grid-template-columns:30px 1fr 30px 70px 22px 30px}}
.bldh{margin:14px 0 6px}.bldh small{color:#99a;font-size:12px}#bldbad{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}.blbd{text-align:left;padding:10px!important;background:#0b0816!important;border:1px solid #ffffff1f!important;box-shadow:none!important;border-radius:12px!important;text-transform:none!important;letter-spacing:0!important}
.blbd b{display:block;font-size:13px}.blbd small{display:block;font-size:11px;color:#99a;font-weight:400;margin-top:3px;line-height:1.3}.blbd.on{border-color:#3dff7a!important;background:#3dff7a14!important}
.bldb{display:flex;gap:8px;margin:12px 0 8px}.bldb button{flex:1}
.wodds{margin-top:12px;text-align:left;background:#0b0816;border-radius:14px;padding:12px 14px}.wodds h4{margin:0 0 8px}.wodds>section{display:grid;grid-template-columns:1fr 1fr;column-gap:20px}@media(max-width:600px){.wodds>section{grid-template-columns:1fr}}.wodds div{display:flex;justify-content:space-between;font-size:13px;padding:3px 0;border-bottom:1px solid #ffffff0c}.wodds small{color:#99a}.wodds b{color:#ffd23a}
.wpity{margin:10px 0 0;font-size:13px}.wpity span{color:#c89aff;font-weight:800}.wpity small{color:#889}`}));
let HDG=0;function hdDodge(){HDG=attrV('hd')>0&&Math.random()<attrV('hd')*.05;return HDG}

// ---------- 👑 monthly ranked season: top 5 get an effect, a celebration and a title ----------
const MNAMES=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const mkey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
function prevKey(){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-1);return mkey(d)}
function monthLabel(k){const[y,m]=k.split('-');return MNAMES[+m-1]+' ’'+y.slice(2)}
function ensureSeasonTitle(k){const id='t_top5_'+k.replace('-','');if(!TITLES[id]){TITLES[id]=['Top 5 · '+monthLabel(k),0];META[id]={lock:'Finish the month in the ranked top 5',season:1};
  TSTY[id]=wTitle('👑 TOP 5 · '+monthLabel(k).toUpperCase(),['#fff6b0','#ffc23a','#c27aff'],'#ffb000','#2a1040','900 27px Impact,system-ui,sans-serif')}return id}
{const d=new Date(2026,11,1),now=new Date();while(d<=now){ensureSeasonTitle(mkey(d));d.setMonth(d.getMonth()+1)}}
Object.assign(EFFS,{royalty:['Ranked Royalty',0,'Monthly ranked top 5 · Cutscene']});Object.assign(CELS,{throne:['Royal Throne',0]});
META.royalty={lock:'Finish a month in the ranked top 5'};META.throne={lock:'Finish a month in the ranked top 5'};
FXS.royalty={c:[0xffd23a,0xc27aff,0xffffff],s:6,up:8,g:2,life:2,sz:.2};CUTDUR.royalty=6.5;CEL2D.throne=2.8;
function seasonEnds(){const d=new Date(),e=new Date(d.getFullYear(),d.getMonth()+1,1);return e-d}
function seasonBanner(){const ms=seasonEnds(),dd=Math.floor(ms/864e5),hh=Math.floor(ms/36e5)%24;return'<div class="ssb"><b>👑 '+monthLabel(mkey(new Date()))+' season · ends in '+dd+'d '+hh+'h</b><span>Finish in the top 5 to win <b>Ranked Royalty</b> (goal effect), <b>Royal Throne</b> (celebration) and a <b>Top 5</b> title. Gold rows are this month’s top 5 so far (play at least one ranked game this month to count).</span></div>'}
// my ranked progress this month
function rkMonth(){const R0=myRk(),k=mkey(new Date());if(R0.mk!==k){R0.mk=k;R0.mw=0;R0.ml=0}return R0}
{const _ra=rkApply;rkApply=function(d,won){const R0=_ra(d,won),M=rkMonth();if(won)M.mw++;else M.ml++;ecoSave(1);lbxmPush();return R0}}
function lbxmPush(){if(!rtdb||!uid||!prof||!prof.id)return;const R0=rkMonth();if(!(R0.mw+R0.ml))return;rtdb.ref('lbxm/'+R0.mk+'/'+uid).set({n:String(prof.name).slice(0,20),i:+prof.id,e:Math.round(R0.e),w:R0.mw|0,l:R0.ml|0,t:TS()}).catch(x=>console.warn('lbxm',x))}
async function seasonTop(k){const q=await withTO(rtdb.ref('lbxm/'+k).orderByChild('e').limitToLast(10).once('value'),10000,'Season'),L=[];q.forEach(c=>{L.push(Object.assign({u:c.key},c.val()))});return L.sort((a,b)=>b.e-a.e).slice(0,5)}
async function seasonClose(k,force){const s=await rtdb.ref('season/'+k).once('value');if(s.exists()&&!force)return false;const top={};(await seasonTop(k)).forEach((v,i)=>top[v.u]={r:i+1,n:v.n,e:v.e});
  if(!Object.keys(top).length)return false;await rtdb.ref('season/'+k).set({top,t:TS()});return true}
async function seasonCheck(){if(!rtdb||!uid||!prof)return;try{if(isOwner())await seasonClose(prevKey()).catch(e=>console.warn(e));
  const all=await rtdb.ref('season').limitToLast(3).once('value');all.forEach(c=>{const v=c.val()||{},me=v.top&&v.top[uid];if(!me)return;const tk=ensureSeasonTitle(c.key);let got=false;
    [tk,'royalty','throne'].forEach(id=>{if(!ECO.own.includes(id)){ECO.own.push(id);got=true}});if(got){ecoSave(1);setTimeout(()=>seasonPop(me.r,c.key),2500)}})}catch(e){console.warn('season',e)}}
function seasonPop(r,k){const d=document.createElement('div');d.className='rkpop';d.style.setProperty('--rc','#ffc23a');d.innerHTML='<div><small>'+monthLabel(k).toUpperCase()+' SEASON</small><i>👑</i><b>#'+r+' IN RANKED</b><p style="color:#fff;max-width:420px;margin:8px auto;font-size:16px;letter-spacing:0">You won <span style="color:#ffd23a;font-weight:800">Ranked Royalty</span>, <span style="color:#ffd23a;font-weight:800">Royal Throne</span> and the <span style="color:#ffd23a;font-weight:800">Top 5 · '+monthLabel(k)+'</span> title!</p></div>';document.body.append(d);try{const A=mkAud();if(A)[72,76,79,84,88].forEach((m,i)=>aTone(A,mid(m),i*.12,.6,'triangle',.08))}catch(e){}setTimeout(()=>d.remove(),4200)}
{const _lc=listenCmds;listenCmds=function(){_lc();setTimeout(seasonCheck,5000);setTimeout(lbxmPush,4000)}}
{const _rc=runCmd;runCmd=async function(line){const w=String(line||'').trim().replace(/^\//,'').split(/\s+/),c=(w[0]||'').toLowerCase();
  if(c==='season'){const k=w[1]||mkey(new Date()),L=await seasonTop(k);conLog('👑 '+monthLabel(k)+' season top 5:');if(!L.length)conLog('Nobody has played ranked this month yet');L.forEach((v,i)=>conLog((i+1)+'. #'+v.i+' '+v.n+'  '+v.e+' ELO  ('+v.w+'W '+v.l+'L)'));return true}
  if(c==='seasonend'){if(!isOwner())throw new Error('Owner only');const k=w[1]||prevKey();const ok=await seasonClose(k,true);conLog(ok?'Season '+monthLabel(k)+' closed: the top 5 get their rewards next time they log in':'Nobody played ranked in '+monthLabel(k));return true}
  return _rc(line)}}
// Ranked Royalty cutscene
WFX.royalty={setup(C){wInit(C,6.5);const g=C.g,gold=new THREE.MeshStandardMaterial({color:0xffc83a,metalness:1,roughness:.22,emissive:0x7a4a00,emissiveIntensity:.55}),pur=new THREE.MeshStandardMaterial({color:0x2a0650,roughness:.45,emissive:0x1a0638,emissiveIntensity:.6});
  C.pil=[];for(let i=0;i<10;i++){const side=i%2?1:-1,row=i>>1,p=new THREE.Group(),c=new THREE.Mesh(new THREE.CylinderGeometry(.32,.4,7,18),pur),cap=new THREE.Mesh(new THREE.CylinderGeometry(.55,.38,.4,18),gold),b=new THREE.Mesh(new THREE.CylinderGeometry(.5,.55,.35,18),gold),orb=new THREE.Mesh(new THREE.SphereGeometry(.28,16,12),new THREE.MeshBasicMaterial({color:0xffe9a0}));
    c.position.y=3.5;cap.position.y=7.1;b.position.y=.17;orb.position.y=7.55;p.add(c,cap,b,orb);p.position.set(side*5.4,-9,H.z-1+row*2.6);g.add(p);C.pil.push(p)}
  const cp=new THREE.Mesh(new THREE.PlaneGeometry(2.6,15),new THREE.MeshStandardMaterial({color:0xa0101e,roughness:.9,emissive:0x300004,emissiveIntensity:.4}));cp.rotation.x=-Math.PI/2;cp.position.set(0,.012,H.z+6.5);cp.scale.y=.001;g.add(cp);C.cp=cp;
  [-1,1].forEach(sx=>{const tr=new THREE.Mesh(new THREE.PlaneGeometry(.16,15),gold);tr.rotation.x=-Math.PI/2;tr.position.set(sx*1.36,.014,H.z+6.5);tr.scale.y=.001;g.add(tr);(C.trim=C.trim||[]).push(tr)});
  C.ring=new THREE.Mesh(new THREE.RingGeometry(.8,1.1,64),new THREE.MeshBasicMaterial({color:0xffd23a,transparent:true,opacity:0,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));C.ring.position.set(H.x,RIM+.6,H.z);g.add(C.ring);
  C.cr=mkCrown();C.cr.scale.setScalar(6);C.cr.position.set(H.x,22,H.z);g.add(C.cr);C.coins=wPool(C,700,.22,true);C.sp=wPool(C,400,.18,true);C.L=fxLight(0);C.L.color.setHex(0xffc23a);C.L2=fxLight(1);C.L2.color.setHex(0xc27aff);
  C.ov=wOverlay(C,'opacity:0;display:flex;align-items:center;justify-content:center;flex-direction:column;font:900 clamp(40px,9vw,110px) Impact,system-ui,sans-serif;letter-spacing:6px;color:#ffd23a;text-shadow:0 0 30px #ffb000,0 6px 0 #6a3a00');C.ov.innerHTML='<div>👑 TOP 5 👑</div><div style="font-size:.28em;letter-spacing:10px;color:#fff">RANKED ROYALTY</div>';
  const A=C.aud=mkAud();if(A){[60,64,67,72].forEach((m,i)=>aTone(A,mid(m),.2+i*.25,1.6,'triangle',.07));[48,55].forEach((m,i)=>aTone(A,mid(m),.2+i*.5,2.4,'sawtooth',.03));aPad(A,[mid(60),mid(67),mid(72),mid(76)],.8,5,.06,'sawtooth',1800);
    for(let i=0;i<6;i++)aNoise(A,.25+i*.22,.12,.05,200,600,'lowpass');aTone(A,70,3.3,1.2,'sine',.5,30);aNoise(A,3.3,1,.22,4000,400,'lowpass');[84,88,91,96].forEach((m,i)=>aTone(A,mid(m),3.4+i*.1,1.2,'sine',.05));[72,76,79,84].forEach((m,i)=>aTone(A,mid(m),3.5,2.2,'triangle',.05))}
  wCam(C,t=>{const d=sm(cl((t-1)/2.3,0,1));return[Math.sin(t*.25)*.8,lp(1.6,3.2,d),lp(H.z+16,H.z+12,d),0,lp(2.2,RIM+.9,d),H.z,lp(52,58,d),wBl(t,0,5.6,.7)]})},
 tick(C,dt){const t=C.t,k=wBl(t,0,5.6,.8),dn=sm(cl((t-5.5)/.6,0,1));SKY.material.color.setRGB(lp(1,.22,k),lp(1,.1,k),lp(1,.36,k));S.fog.color.setRGB(lp(.6,.12,k),lp(.6,.05,k),lp(.7,.22,k));
  C.pil.forEach((p,i)=>{p.position.y=lp(lp(-9,0,easeB((t-.15-(i>>1)*.18)/.7)),-9,dn)});
  const cu=sm(cl(t/.9,0,1))*(1-dn);C.cp.scale.y=Math.max(.001,cu);C.cp.position.z=H.z+6.5+(1-cu)*7.5;C.trim.forEach(tr=>{tr.scale.y=C.cp.scale.y;tr.position.z=C.cp.position.z});
  const cy=t<3.3?lp(22,RIM+1.1,sm(cl((t-1)/2.3,0,1))):RIM+1.1+Math.sin(t*3)*.05;C.cr.position.y=cy;C.cr.rotation.y=t*.6;C.cr.scale.setScalar(Math.max(.001,6*(1-dn)));
  if(!C.hit&&t>=3.3){C.hit=1;SHK=.6;C.sp.burst(H.x,RIM+1,H.z,320,8,6,1.6,[0xffd23a,0xffffff,0xc27aff],1)}
  if(C.hit){const r=cl((t-3.3)/1,0,1);C.ring.scale.setScalar(1+r*9);C.ring.material.opacity=(1-r)*.9;C.ring.rotation.x=Math.PI/2}
  C.ov.style.opacity=String(sm(cl((t-3.35)/.25,0,1))*(1-sm(cl((t-5)/.5,0,1))));C.ov.style.transform='scale('+(1.25-.25*sm(cl((t-3.35)/.35,0,1)))+')';
  if(t>.6&&t<5.5)for(let i=0;i<4;i++)C.coins.emit((Math.random()-.5)*12,13,H.z+(Math.random()-.5)*14,0,-2,0,2.4,Math.random()<.7?0xffd23a:0xc27aff);
  C.coins.tick(dt,4,.2);C.sp.tick(dt,2,.8);C.L.position.set(0,6,H.z+4);C.L.intensity=k*5;C.L2.position.set(0,2,H.z-2);C.L2.intensity=k*3}};
// Royal Throne celebration
{const _ca=celArm;celArm=function(q,i,s){if(q.cel&&q.cel.id==='throne')return[s*.4,.55,.12];return _ca(q,i,s)}}
{const _pb=poseBody;poseBody=function(q,dt,o){_pb(q,dt,o);const c=q.cel,on=c&&c.id==='throne';
  if(on&&!q._thr){const g=new THREE.Group(),gold=new THREE.MeshStandardMaterial({color:0xffc83a,metalness:1,roughness:.2,emissive:0x6a4000,emissiveIntensity:.45}),vel=new THREE.MeshStandardMaterial({color:0x6a1aaa,roughness:.7});
    const b=(w,h,d,m,x,y,z)=>{const k=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);k.position.set(x,y,z);k.castShadow=true;g.add(k)};b(.9,.12,.8,gold,0,.48,0);b(.8,.08,.7,vel,0,.57,0);b(.9,1.5,.12,gold,0,1.2,-.4);b(.75,1.3,.05,vel,0,1.2,-.33);[-1,1].forEach(sx=>{b(.1,.35,.75,gold,sx*.45,.72,0);[-1,1].forEach(sz=>b(.1,.48,.1,gold,sx*.4,.24,sz*.33))});
    const cr=mkCrown();cr.scale.setScalar(1.4);cr.position.set(0,2.05,-.4);g.add(cr);q.g.add(g);q._thr=g}
  if(q._thr){if(!on){q.g.remove(q._thr);q._thr.traverse(x=>{if(x.geometry)x.geometry.dispose()});q._thr=null;return}const u=c.t/c.D,k=sm(cl(u/.12,0,1))*(1-sm(cl((u-.88)/.12,0,1)));q._thr.scale.setScalar(Math.max(.001,k));
    q.body.position.y=lp(q.body.position.y,-.42,k);q.legs.forEach(l=>{l.hp.rotation.x=lp(l.hp.rotation.x,-1.45,k);l.kn.rotation.x=lp(l.kn.rotation.x,1.45,k)})}}}
// ---------- 🏆 TOURNAMENTS ----------
let TOURS={},TOURM=null;
document.body.insertAdjacentHTML('beforeend',`<div id="tours" class="screen hide"><div class="card chcard"><div class="chh"><h1>🏆 Tournaments</h1><p class="sub">Sign up, then play your bracket matches online. Win the final to take the prize and the Tournament Champion title.</p></div>
<div id="tnew" class="hide"><input id="tnn" maxlength="30" placeholder="Tournament name"><select id="tns"><option value="4">4 players</option><option value="8" selected>8 players</option><option value="16">16 players</option></select><input id="tnp" type="number" min="0" max="100000" value="2500" title="Prize coins"><button id="tnc">Create</button></div>
<div id="tlist"></div><button id="toursback">Back</button></div></div>`);
SCR.push('tours');
Object.assign(TITLES,{t_tchamp:['Tournament Champion',0]});META.t_tchamp={lock:'Win a tournament'};TSTY.t_tchamp=wTitle('🏆 TOURNAMENT CHAMPION',['#ffffff','#ffd23a','#ff8a2a'],'#ffb000','#3a1a00','900 26px Impact,system-ui,sans-serif');
function tourListen(){if(!rtdb||tourListen.on)return;tourListen.on=1;rtdb.ref('tour').limitToLast(10).on('value',s=>{TOURS=s.val()||{};if(!$('tours').classList.contains('hide'))renderTours();tourPrize();try{$('tourb').querySelector('.nd').classList.toggle('hide',!tourMine())}catch(e){}},()=>{})}
function tourMine(){for(const id in TOURS){const T=TOURS[id];if(T.st!=='live')continue;for(const R of tRounds(T))for(const k in R){const m=R[k];if(!m.w&&(m.a===uid||m.b===uid)&&m.a!=='BYE'&&m.b!=='BYE')return true}}return false}
function tPlayers(T){return Object.keys(T.p||{})}
function tRounds(T){const r=T.r||{};return Object.keys(r).map(Number).sort((a,b)=>a-b).map(k=>r[k])}
function tName(T,u){return u==='BYE'?'BYE':((T.p&&T.p[u]&&T.p[u].n)||(DIR[u]&&DIR[u].n)||'?')}
function tRName(n,ri){return n===1?'Final':n===2?'Semifinals':n===4?'Quarterfinals':'Round '+ri}
function tTBD(T){const rs=tRounds(T);let n=Object.keys(rs[rs.length-1]||{}).length,ri=rs.length,h='';if(T.st!=='live')return'';while(n>1){n=Math.ceil(n/2);ri++;h+='<div class="tcol"><small>'+tRName(n,ri)+'</small>'+Array.from({length:n},()=>'<div class="tm tbd"><div>TBD</div><div>TBD</div></div>').join('')+'</div>'}return h}
function renderTours(){const box=$('tlist');$('tnew').classList.toggle('hide',!isAdmin());box.textContent='';const ids=Object.keys(TOURS).sort((a,b)=>TOURS[b].t-TOURS[a].t);
  if(!ids.length){box.innerHTML='<p class="help">No tournaments yet.'+(isAdmin()?' Create one above.':' Check back soon!')+'</p>';return}
  ids.forEach(id=>{const T=TOURS[id],ps=tPlayers(T),inT=ps.includes(uid),d=document.createElement('div');d.className='annp tcard '+T.st;
    d.innerHTML='<div class="annh"><span class="annav tav">🏆</span><div><b>'+esc(T.n)+'</b><small>'+ps.length+' / '+T.sz+' players · prize 🪙 '+(T.pr|0)+' + 🏆 title · '+({signup:'Sign-ups open',live:'In progress',done:'Finished'}[T.st]||T.st)+'</small></div>'+(isAdmin()?'<button class="annx" title="Delete">🗑</button>':'')+'</div>';
    const act=document.createElement('div');act.className='tact';
    if(T.st==='signup'){act.innerHTML=(inT?'<button class="tleave ghost">Leave</button>':'<button class="tjoin"'+(ps.length>=T.sz?' disabled':'')+'>'+(ps.length>=T.sz?'Full':'Join')+'</button>')+(isAdmin()?'<button class="tstart"'+(ps.length<2?' disabled':'')+'>Start ('+ps.length+')</button>':'')+
      '<div class="tps">'+ps.map(u=>'<span>'+nameHTML(tName(T,u),u)+'</span>').join('')+'</div>'}
    else{act.innerHTML=(T.champ?'<p class="tchamp">🏆 Champion: <b>'+nameHTML(T.champ.n,T.champ.u)+'</b></p>':'')+'<div class="tbr">'+tRounds(T).map((R,ri,arr)=>'<div class="tcol"><small>'+tRName(Object.keys(R).length,ri+1)+'</small>'+
      Object.keys(R).sort((a,b)=>+a.slice(1)-+b.slice(1)).map(mk=>{const m=R[mk],mine=m.a===uid||m.b===uid,ready=!m.w&&m.a!=='BYE'&&m.b!=='BYE'&&T.st==='live';
        return'<div class="tm'+(mine?' mine':'')+(m.w?' done':'')+'" data-r="'+ri+'" data-m="'+mk+'"><div class="'+(m.w===m.a?'win':m.w?'lose':'')+'">'+nameHTML(tName(T,m.a),m.a)+'</div><div class="'+(m.w===m.b?'win':m.w?'lose':'')+'">'+nameHTML(tName(T,m.b),m.b)+'</div>'+
          (ready&&mine?'<button class="tplay">▶ Play match</button>':'')+(ready&&isAdmin()?'<span class="tadm"><button data-w="a">A wins</button><button data-w="b">B wins</button></span>':'')+'</div>'}).join('')+'</div>').join('')+tTBD(T)+'</div>'}
    d.append(act);box.append(d);
    const x=d.querySelector('.annx');if(x)x.onclick=()=>{if(confirm('Delete '+T.n+'?'))rtdb.ref('tour/'+id).remove()};
    const j=d.querySelector('.tjoin');if(j)j.onclick=()=>{if(!prof||prof.pending)return toast('Log in first');rtdb.ref('tour/'+id+'/p/'+uid).set({n:String(prof.name).slice(0,20),i:+prof.id,e:Math.round(myRk().e)}).catch(e=>toast('Could not join: '+(e.code||e.message)))};
    const l=d.querySelector('.tleave');if(l)l.onclick=()=>rtdb.ref('tour/'+id+'/p/'+uid).remove();
    const s=d.querySelector('.tstart');if(s)s.onclick=()=>tourStart(id);
    d.querySelectorAll('.tm').forEach(el=>{const r=+el.dataset.r,mk=el.dataset.m,m=(T.r[r]||{})[mk];const pb=el.querySelector('.tplay');if(pb)pb.onclick=()=>{const opp=m.a===uid?m.b:m.a;TOURM={id,r,m:mk,opp};startPrivate(opp,tName(T,opp));toast('Waiting for '+tName(T,opp)+'. They need to press Play match too.')};
      el.querySelectorAll('.tadm button').forEach(b=>b.onclick=()=>tourReport(id,r,mk,b.dataset.w==='a'?m.a:m.b))})})}
async function tourStart(id){const T=TOURS[id];if(!T)return;const ps=tPlayers(T).map(u=>Object.assign({u},T.p[u])).sort((a,b)=>(b.e||1000)-(a.e||1000));let S=2;while(S<ps.length)S*=2;
  const seeds=ps.map(p=>p.u);while(seeds.length<S)seeds.push('BYE');let ord=[1];while(ord.length<S){const n=ord.length*2;ord=ord.flatMap(x=>[x,n+1-x])}const r0={};for(let i=0;i<S/2;i++){const a=seeds[ord[2*i]-1],b=seeds[ord[2*i+1]-1],m={a,b};if(b==='BYE')m.w=a;else if(a==='BYE')m.w=b;r0['m'+i]=m}
  await rtdb.ref('tour/'+id).update({st:'live',r:{0:r0}});setTimeout(()=>tourAdvance(id),800)}
async function tourReport(id,r,mk,w){try{await rtdb.ref('tour/'+id+'/r/'+r+'/'+mk+'/w').set(w)}catch(e){}setTimeout(()=>tourAdvance(id),600)}
async function tourAdvance(id){const s=await rtdb.ref('tour/'+id).once('value'),T=s.val();if(!T||T.st!=='live')return;const R=tRounds(T),li=R.length-1,L=R[li],ks=Object.keys(L).sort((a,b)=>+a.slice(1)-+b.slice(1));
  if(ks.some(k=>!L[k].w))return;if(ks.length===1){const w=L[ks[0]].w;await rtdb.ref('tour/'+id).update({st:'done',champ:{u:w,n:tName(T,w)}}).catch(()=>{});return}
  const nx={};for(let i=0;i<ks.length;i+=2){const a=L[ks[i]].w,b=L[ks[i+1]].w;nx['m'+(i/2)]={a,b}}await rtdb.ref('tour/'+id+'/r/'+(li+1)).set(nx).catch(()=>{})}
function tourPrize(){if(!uid||!prof)return;ECO.tc=Array.isArray(ECO.tc)?ECO.tc:[];for(const id in TOURS){const T=TOURS[id];if(T.st==='done'&&T.champ&&T.champ.u===uid&&!ECO.tc.includes(id)){ECO.tc.push(id);ECO.coins+=T.pr|0;if(!ECO.own.includes('t_tchamp'))ECO.own.push('t_tchamp');$('cn').textContent=ECO.coins;ecoSave(1);
  const d=document.createElement('div');d.className='rkpop';d.style.setProperty('--rc','#ffd23a');d.innerHTML='<div><small>'+esc(T.n).toUpperCase()+'</small><i>🏆</i><b>CHAMPION!</b><p style="color:#fff">+'+(T.pr|0)+' coins and the Tournament Champion title</p></div>';document.body.append(d);setTimeout(()=>d.remove(),4200)}}}
{const _eg=endGame;endGame=function(w,msg,neutral){const tm=TOURM,net=NET,was=running,priv=curInv;_eg(w,msg,neutral);if(was&&tm&&net&&net.opp===tm.opp&&priv===tm.opp&&!neutral){TOURM=null;tourReport(tm.id,tm.r,tm.m,w?uid:tm.opp);setTimeout(()=>{tourListen();renderTours();show('tours')},3500)}}}
$('tnc').onclick=async()=>{const n=$('tnn').value.trim()||'Tournament',sz=+$('tns').value,pr=Math.max(0,Math.min(100000,+$('tnp').value|0));try{await rtdb.ref('tour').push({n:n.slice(0,30),sz,pr,st:'signup',t:TS(),by:uid});$('tnn').value='';toast('Tournament created')}catch(e){toast('Could not create: '+(e.code||e.message))}};
$('tnn').onkeydown=e=>e.stopPropagation();$('toursback').onclick=()=>show('menu');
$('bldb').insertAdjacentHTML('beforebegin','<button id="tourb">Tournaments<i class="nd hide"></i></button>');$('tourb').onclick=()=>{if(!prof)return toast('Log in first');tourListen();renderTours();show('tours')};
{const _lc=listenCmds;listenCmds=function(){_lc();tourListen()}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.ssb{margin:0 0 10px;padding:10px 12px;border-radius:12px;background:linear-gradient(90deg,#3a2400,#2a1040);border:1px solid #ffc23a55;font-size:12px;color:#dcc;display:flex;flex-direction:column;gap:3px}.ssb>b{color:#ffd23a;font-size:13px}
#menu .card>#tourb{grid-column:span 1;order:5;padding:14px 4px!important;font-size:12px!important;letter-spacing:1px;background:#1b1530;box-shadow:none;border:1px solid #ffffff1f;display:flex;flex-direction:column;align-items:center;gap:4px;position:relative;line-height:1.2}#menu .card>#tourb:hover{background:#2a2050}#tourb::before{content:"🥇";font-size:24px}
#tnew{display:flex;gap:6px;margin:8px 0 12px;flex-wrap:wrap}#tnew input,#tnew select{background:#0b0816;color:#fff;border:1px solid #ffffff2a;border-radius:9px;padding:8px;font:inherit}#tnn{flex:1;min-width:160px}#tnp{width:110px}#tnew button{width:auto!important;padding:8px 16px!important}
#tlist{display:flex;flex-direction:column;gap:12px;max-height:60vh;overflow:auto}.tav{background:linear-gradient(135deg,#ffd23a,#ff8a2a)!important}.tcard.done{opacity:.85}
.tact{margin-top:10px}.tact>button{width:auto!important;padding:8px 18px!important;margin-right:6px}.tps{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.tps span{background:#ffffff10;padding:4px 10px;border-radius:999px;font-size:12px}
.tchamp{margin:0 0 8px;color:#ffd23a}.tbr{display:flex;gap:12px;overflow:auto;padding-bottom:4px}.tcol{display:flex;flex-direction:column;justify-content:space-around;gap:8px;min-width:170px}.tcol{position:relative}.tbr{padding-top:20px}.tcol>small{position:absolute;top:-18px;left:2px;white-space:nowrap;color:#99a;letter-spacing:2px;text-transform:uppercase;font-size:10px}
.tm{background:#0b0816;border:1px solid #ffffff1a;border-radius:10px;padding:6px 8px;font-size:12px}.tm div{padding:3px 4px;border-radius:5px}.tm .win{background:#3dff7a1c;color:#8dffb0;font-weight:800}.tm .lose{opacity:.45;text-decoration:line-through}.tm.mine{border-color:#ff8a2a}.tm.tbd{opacity:.4;border-style:dashed}
.tplay{width:100%!important;margin-top:5px;padding:6px!important;font-size:11px!important}.tadm{display:flex;gap:4px;margin-top:4px}.tadm button{flex:1;width:auto!important;padding:3px!important;font-size:10px!important;background:#ffffff12!important;box-shadow:none!important}`}));
HELP.push('/season [YYYY-MM]   (this month’s ranked top 5)   /seasonend [YYYY-MM]   (owner: hand out the monthly top 5 rewards now)','Tip: in an online game, type opponent instead of a name, e.g. /freeze opponent 10   /ban opponent');
{const _ep=ecoPull;ecoPull=async function(){const r=await _ep.apply(this,arguments);try{autoUnlock()}catch(e){}return r}}
{const _oa=onAct;onAct=function(v,N){if(v&&v.k==='k'&&NET===N&&v.n>(N.aon||0)){N.aon=v.n;const q=P[1];if(q&&!q.fin)q.cel={id:'slamr',t:0,D:1.1};return}return _oa(v,N)}}
{const _ca=celArm;celArm=function(q,i,s){if(q.cel&&q.cel.id==='slamr'){const u=q.cel.t/q.cel.D;return u<.75?[s*.16,1.3,.3]:[s*.35,.7,.15]}return _ca(q,i,s)}}

// ---------- ❄ The Glacier, revamped look ----------
{const g=$('glac');g.insertAdjacentHTML('afterbegin',`<div id="glbg"><div class="aur a1"></div><div class="aur a2"></div><div class="aur a3"></div><div class="glstars"></div>
<svg class="mtn m1" viewBox="0 0 1000 200" preserveAspectRatio="none"><path d="M0 200 L0 120 L70 70 L120 100 L190 30 L260 95 L330 60 L410 120 L480 40 L560 110 L640 55 L720 105 L790 35 L860 90 L930 60 L1000 100 L1000 200Z"/><path class="snowcap" d="M190 30 L215 52 L200 50 L190 60 L178 48 L165 55Z M480 40 L505 62 L490 58 L478 68 L466 58 L455 64Z M790 35 L812 56 L798 53 L788 62 L777 53 L767 58Z"/></svg>
<svg class="mtn m2" viewBox="0 0 1000 200" preserveAspectRatio="none"><path d="M0 200 L0 150 L90 110 L160 140 L240 90 L320 135 L400 100 L470 150 L560 95 L650 140 L730 110 L820 150 L900 105 L1000 140 L1000 200Z"/></svg></div>`);
  const st=g.querySelector('.glstars');for(let i=0;i<70;i++){const s=document.createElement('i');s.style.left=Math.random()*100+'%';s.style.top=Math.random()*55+'%';s.style.animationDelay=-Math.random()*4+'s';s.style.opacity=.3+Math.random()*.7;const z=1+Math.random()*2;s.style.width=s.style.height=z+'px';st.append(s)}
  const c=g.querySelector('.glc');let ic='';for(let x=0;x<100;x+=2+Math.random()*2.5){const h=6+Math.random()*(Math.random()<.2?34:16),w=1.2+Math.random()*1.6;ic+='<path d="M'+x.toFixed(1)+' 0 L'+(x+w/2).toFixed(1)+' '+h.toFixed(1)+' L'+(x+w).toFixed(1)+' 0Z"/>'}
  c.insertAdjacentHTML('afterbegin','<svg class="icl" viewBox="0 0 100 40" preserveAspectRatio="none"><defs><linearGradient id="icg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#bfeaff" stop-opacity=".85"/><stop offset="1" stop-color="#7ad0ff" stop-opacity=".2"/></linearGradient></defs><g fill="url(#icg)">'+ic+'</g></svg>');
  g.querySelector('.glst').insertAdjacentHTML('afterend','<div id="glpr"><div class="glpb"><i></i><b></b></div><span></span></div>');
  $('gll').insertAdjacentHTML('beforebegin','<div class="glcaus"></div><div class="glbub"></div>');const bb=g.querySelector('.glbub');for(let i=0;i<26;i++){const b=document.createElement('i');b.style.left=Math.random()*100+'%';b.style.top=Math.random()*100+'%';const z=3+Math.random()*9;b.style.width=b.style.height=z+'px';b.style.animationDelay=-Math.random()*9+'s';bb.append(b)}}
{const _rg=renderGlac;renderGlac=function(){_rg();const w=wx(),n=w.done.length,T=GL.length,box=$('glw');
  $('glpr').querySelector('i').style.width=(n/T*100)+'%';$('glpr').querySelector('b').textContent=n+' / '+T+' blocks broken';$('glpr').querySelector('span').textContent=w.done.includes(13)?'💠 The Heart is yours':'💠 Heart of the Glacier: '+(glOpen(glB(13))?'ready to break!':'sealed');
  const L=$('gll');L.querySelectorAll('line.lit').forEach(l=>{const c=l.cloneNode();c.setAttribute('class','pulse');c.setAttribute('pathLength','10');c.style.animationDelay=-Math.random()*1.6+'s';L.append(c)});
  box.querySelectorAll('.ice').forEach(d=>{const ib=d.querySelector('.ib');if(!ib)return;ib.insertAdjacentHTML('afterbegin','<span class="fc f1"></span><span class="fc f2"></span><span class="fc f3"></span>');
    if(d.classList.contains('open')){for(let i=0;i<5;i++){const s=document.createElement('em');s.className='isp';s.style.left=10+Math.random()*80+'%';s.style.animationDelay=-Math.random()*2.4+'s';d.append(s)}}
    if(d.classList.contains('core'))d.insertAdjacentHTML('afterbegin','<span class="rays"></span><span class="halo"></span>');
    if(d.classList.contains('locked')&&!d.querySelector('.lk'))ib.insertAdjacentHTML('beforeend','<span class="lk">🔒</span>')})}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#glac{background:linear-gradient(180deg,#02040c 0%,#061531 45%,#0b2a52 75%,#123c6c 100%)!important}
#glbg{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:0}
#glbg .aur{position:absolute;left:-20%;width:140%;height:42vh;top:-6vh;filter:blur(38px);opacity:.55;mix-blend-mode:screen;border-radius:50%;animation:gaur 14s ease-in-out infinite alternate}
#glbg .a1{background:linear-gradient(90deg,transparent,#2affb0 25%,#3ad8ff 50%,#7a6aff 75%,transparent);transform:skewY(-6deg)}
#glbg .a2{top:4vh;height:30vh;background:linear-gradient(90deg,transparent 10%,#7a5aff 35%,#ff6ad8 55%,#3affc8 80%,transparent);opacity:.35;animation-duration:19s;animation-delay:-6s;transform:skewY(5deg)}
#glbg .a3{top:12vh;height:18vh;background:linear-gradient(90deg,transparent,#9fffe0 40%,#5ab8ff 60%,transparent);opacity:.3;animation-duration:11s;animation-delay:-3s}
@keyframes gaur{0%{transform:translateX(-6%) skewY(-6deg) scaleY(.8)}50%{transform:translateX(4%) skewY(3deg) scaleY(1.15)}100%{transform:translateX(8%) skewY(-2deg) scaleY(.9)}}
.glstars{position:absolute;inset:0}.glstars i{position:absolute;border-radius:50%;background:#fff;box-shadow:0 0 4px #bfeaff;animation:gtw 4s ease-in-out infinite}@keyframes gtw{50%{opacity:.15}}
#glbg .mtn{position:absolute;left:0;width:100%;bottom:0;height:26vh}#glbg .m1 path{fill:#0a2242}#glbg .m1 .snowcap{fill:#dff4ff}#glbg .m2{height:18vh}#glbg .m2 path{fill:#071a33}
#glac .glc{position:relative;z-index:1;background:linear-gradient(180deg,#0d2a4ccc,#071630e6)!important;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid #bfeaff55!important;box-shadow:0 0 0 1px #ffffff10 inset,0 0 80px #3ab8ff33,0 30px 80px #000c!important;overflow:visible!important;padding-top:34px!important}
#glac .icl{position:absolute;left:10px;right:10px;top:-2px;width:calc(100% - 20px);height:44px;pointer-events:none;filter:drop-shadow(0 2px 4px #6ad0ff66)}
#glac h1{font-size:clamp(34px,6vw,64px)!important;letter-spacing:8px!important;background:linear-gradient(90deg,#ffffff,#bff4ff 20%,#6ad0ff 40%,#ffffff 50%,#9a8cff 70%,#ffffff)!important;background-size:250% 100%!important;-webkit-background-clip:text!important;background-clip:text!important;animation:gtitle 6s linear infinite;filter:drop-shadow(0 0 18px #6ad0ffaa) drop-shadow(0 3px 0 #0a2a55)}
@keyframes gtitle{to{background-position:250% 0}}
.glh .sub{color:#bcd8ee!important}
#glf{padding:6px 16px;border-radius:999px;background:linear-gradient(135deg,#bff4ff33,#3ab8ff22);border:1px solid #9fe6ff66;box-shadow:0 0 18px #3ab8ff44 inset,0 0 14px #3ab8ff33}
#glt{padding:6px 14px;border-radius:999px;background:#ffffff0c;border:1px solid #ffffff1a;color:#cfe6f5!important}
#glpr{display:flex;align-items:center;gap:12px;justify-content:center;margin:12px auto 4px;max-width:720px;flex-wrap:wrap}
.glpb{position:relative;flex:1;min-width:240px;height:22px;border-radius:999px;background:#03101f;border:1px solid #9fe6ff44;overflow:hidden;box-shadow:inset 0 2px 6px #000a}
.glpb i{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:linear-gradient(90deg,#3ab8ff,#9fe6ff,#ffffff,#b9a0ff);box-shadow:0 0 14px #6ad0ff;transition:width .6s}
.glpb i::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(115deg,#ffffff55 0 6px,transparent 6px 14px);animation:gstripe 1.4s linear infinite;border-radius:999px}@keyframes gstripe{to{background-position:28px 0}}
.glpb b{position:relative;display:block;text-align:center;font-size:11px;line-height:22px;letter-spacing:2px;color:#fff;text-transform:uppercase;text-shadow:0 1px 3px #000}
#glpr span{font-size:12px;color:#d8c8ff;letter-spacing:1px}
#glw{background:radial-gradient(ellipse at 50% 18%,#b070ff2a,transparent 40%),radial-gradient(ellipse at 50% 0%,#9fe6ff40,transparent 60%),linear-gradient(180deg,#14406e,#0a2346 50%,#051327)!important;border:1px solid #bfeaff33;box-shadow:inset 0 0 120px #000d,inset 0 0 0 1px #9fe6ff22,0 0 40px #3ab8ff22!important}
#glw::before{background:linear-gradient(100deg,transparent 30%,#ffffff12 40%,transparent 48%),linear-gradient(80deg,transparent 55%,#bfeaff10 62%,transparent 70%),repeating-linear-gradient(115deg,#ffffff06 0 2px,transparent 2px 46px)!important;animation:gshaft 9s ease-in-out infinite alternate}
@keyframes gshaft{to{background-position:120px 0,-80px 0,0 0}}
.glcaus{position:absolute;inset:-20%;background:radial-gradient(circle at 20% 30%,#9fe6ff18 0 8%,transparent 9%),radial-gradient(circle at 70% 60%,#9fe6ff14 0 10%,transparent 11%),radial-gradient(circle at 40% 80%,#bfeaff12 0 7%,transparent 8%),radial-gradient(circle at 85% 20%,#9fe6ff12 0 6%,transparent 7%);filter:blur(12px);animation:gcaus 12s ease-in-out infinite alternate;pointer-events:none}
@keyframes gcaus{to{transform:translate(4%,-3%) scale(1.08)}}
.glbub{position:absolute;inset:0;pointer-events:none}.glbub i{position:absolute;border-radius:50%;border:1px solid #bfeaff55;background:radial-gradient(circle at 30% 30%,#ffffff66,transparent 60%);animation:gbub 9s ease-in-out infinite}@keyframes gbub{50%{transform:translateY(-10px);opacity:.5}}
#gll line{stroke:#9fe6ff30!important;stroke-width:.45!important}#gll line.lit{stroke:#9fe6ffcc!important;stroke-width:.55!important;stroke-dasharray:none!important;filter:drop-shadow(0 0 1.2px #3ab8ff)}#gll line.need.lit{stroke:#e0c8ff!important}
#gll line.pulse{stroke:#fff;stroke-width:1.3;stroke-linecap:round;stroke-dasharray:.5 9.5;animation:gflow 1.6s linear infinite;filter:drop-shadow(0 0 1.5px #9fe6ff)}@keyframes gflow{from{stroke-dashoffset:10}to{stroke-dashoffset:0}}
.ice .ib{border-radius:0!important;clip-path:polygon(50% 0,93% 18%,100% 62%,78% 100%,22% 100%,0 62%,7% 18%)!important;background:linear-gradient(160deg,#ffffffee 0%,#cdefffdd 22%,#7cc8f0cc 48%,#3a86c4cc 75%,#1c5a9acc 100%)!important;box-shadow:none!important}
.ice .ib .fc{position:absolute;pointer-events:none}
.ice .ib .f1{inset:0;background:linear-gradient(115deg,#ffffff66 0 18%,transparent 18% 100%);clip-path:polygon(50% 0,7% 18%,0 62%,50% 40%)}
.ice .ib .f2{inset:0;background:linear-gradient(200deg,#ffffff00,#0a3a7a55);clip-path:polygon(50% 40%,100% 62%,78% 100%,22% 100%,0 62%)}
.ice .ib .f3{inset:0;background:linear-gradient(90deg,transparent,#ffffff2a,transparent);clip-path:polygon(50% 0,93% 18%,100% 62%,50% 40%)}
.ice .ri{z-index:1}
.ice b{font:800 12px/1.15 system-ui,sans-serif!important;letter-spacing:.6px!important;color:#fff!important;text-shadow:0 0 8px #3ab8ff,0 1px 3px #000!important;margin-top:4px}
.ice small{padding:2px 8px;border-radius:999px;background:#03101fbb;border:1px solid #9fe6ff33;font-size:10px!important}
.ice.open .ib{animation:gopen 2.2s ease-in-out infinite!important}.ice.open{filter:drop-shadow(0 0 10px #6ad0ffaa) drop-shadow(0 0 22px #3ab8ff66)}
@keyframes gopen{50%{filter:brightness(1.18) saturate(1.2);transform:translateY(-3px)}}
.ice .isp{position:absolute;bottom:30%;width:4px;height:4px;border-radius:50%;background:#fff;box-shadow:0 0 6px #9fe6ff,0 0 12px #3ab8ff;animation:gsp 2.4s ease-out infinite;pointer-events:none;font-style:normal}
@keyframes gsp{0%{transform:translateY(0) scale(.4);opacity:0}20%{opacity:1}100%{transform:translateY(-70px) scale(1.2);opacity:0}}
.ice.locked{opacity:.75!important;filter:saturate(.5) brightness(.6)!important}.ice.locked .ib{background:linear-gradient(160deg,#6a8aa8ee,#34506ecc 50%,#14283ecc)!important}
.ice .lk{position:absolute;right:16%;bottom:12%;font-size:15px;z-index:2;filter:drop-shadow(0 1px 2px #000)}
.ice.done .ib{clip-path:none!important;border-radius:50%!important;background:radial-gradient(circle,#ffffff30,#6ad0ff26 55%,transparent 70%)!important;box-shadow:0 0 0 2px #bff4ff88,0 0 34px #3ab8ff88,inset 0 0 24px #9fe6ff55!important;animation:gdone 3s ease-in-out infinite}
.ice.done .ib .fc{display:none}@keyframes gdone{50%{box-shadow:0 0 0 2px #fff,0 0 50px #6ad0ffcc,inset 0 0 30px #bff4ff88}}
.ice.done .ri{animation:gfloat 3s ease-in-out infinite}@keyframes gfloat{50%{transform:translateY(-5px)}}
.ice.core{width:clamp(110px,16%,170px)!important}
.ice.core .ib{clip-path:polygon(50% 0,100% 45%,50% 100%,0 45%)!important;background:linear-gradient(160deg,#ffffff 0%,#e8d8ff 20%,#a890ff 45%,#5a3ad0 75%,#2a1a80 100%)!important}
.ice.core .ib .f1{clip-path:polygon(50% 0,0 45%,50% 45%)}.ice.core .ib .f2{clip-path:polygon(0 45%,100% 45%,50% 100%)}.ice.core .ib .f3{clip-path:polygon(50% 0,100% 45%,50% 45%)}
.ice.core{filter:drop-shadow(0 0 18px #b070ffaa) drop-shadow(0 0 40px #6a5aff66)}
.ice.core .rays{position:absolute;left:50%;top:38%;width:300%;aspect-ratio:1;transform:translate(-50%,-50%);background:repeating-conic-gradient(from 0deg,#d8c8ff22 0 6deg,transparent 6deg 20deg);-webkit-mask:radial-gradient(circle,#000 10%,transparent 62%);mask:radial-gradient(circle,#000 10%,transparent 62%);animation:grays 18s linear infinite;pointer-events:none;z-index:-1}
.ice.core .halo{position:absolute;left:50%;top:38%;width:170%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle,#b070ff55,transparent 65%);animation:ghalo 2.6s ease-in-out infinite;pointer-events:none;z-index:-1}
@keyframes grays{to{transform:translate(-50%,-50%) rotate(360deg)}}@keyframes ghalo{50%{transform:translate(-50%,-50%) scale(1.15);opacity:.6}}
.ice.core.locked .rays,.ice.core.locked .halo{opacity:.35}
.ice.core b{font-size:14px!important;color:#f0e6ff!important;text-shadow:0 0 10px #b070ff,0 1px 3px #000!important}
#glback{position:relative;z-index:1;background:linear-gradient(180deg,#bff4ff,#5ab8f0)!important;color:#05203f!important;box-shadow:0 6px 0 #1a5a9a,0 0 24px #3ab8ff66!important}
.glrc{background:linear-gradient(180deg,#143a66,#08182e)!important;border:1px solid #bff4ff88!important;position:relative;overflow:hidden}
.glrc::before{content:'';position:absolute;inset:-50%;background:repeating-conic-gradient(#9fe6ff14 0 8deg,transparent 8deg 22deg);animation:grays 14s linear infinite;pointer-events:none}
.glrc>*{position:relative}
`}));
// avatar colors: the swatches are sRGB but the 3D renderer works in linear light, which washed every color out. Convert so the player looks like the swatch.
{const _aa=applyAv;applyAv=function(q,av){_aa(q,av);try{['skin','shirt','shorts','shoe','hair','acc'].forEach(k=>{const m=q.mat&&q.mat[k];if(m)m.color.convertSRGBToLinear()})}catch(e){}}}
try{P.forEach(q=>{if(q&&q.mat&&q.mat.shirt)['skin','shirt','shorts','shoe','hair','acc'].forEach(k=>{const m=q.mat[k];if(m)m.color.convertSRGBToLinear()})})}catch(e){}

// ---------- 👑 owner always has the max rank (Legend) and it always shows ----------
const OWNMIN=RANKS[RANKS.length-1][0];
{const _mr=myRk;myRk=function(){const R0=_mr();if(uid&&uid===OWNUID&&R0.e<OWNMIN){R0.e=OWNMIN;R0.pk=Math.max(R0.pk||0,R0.e)}return R0}}
{const _ra=rkApply;rkApply=function(d,won){const r=_ra(d,won);if(uid===OWNUID){const R0=myRk();if(R0.e<OWNMIN){R0.e=OWNMIN;ecoSave(1);lbxPush()}}return r}}
{const _rp=renderProfile;renderProfile=function(u,d,me,st){_rp(u,d,me,st);if(u!==OWNUID)return;const show=(e,w,l)=>{$('pfs').innerHTML=rkChip(Math.max(OWNMIN,+e||0),w,l)+'<span class="ownlg">👑 MAX RANK</span>'};
  if(u===uid){const R0=myRk();show(R0.e,R0.w,R0.l)}else{show(OWNMIN,0,0);if(rtdb)rtdb.ref('lbx/'+u).once('value').then(s=>{const v=s.val()||{};setTimeout(()=>show(v.e,v.rw||0,v.rl||0),50)}).catch(()=>{})}}}
// ---------- 📢 deleting an announcement in News also takes it off the banner ----------
function annSync(){try{const b=$('ann');if(!b||b.classList.contains('hide')||!annListen.on||!Array.isArray(ANN)||!ANN.length)return;const tx=$('annt').textContent;if(!ANN.some(a=>String(a.x).slice(0,600)===tx))b.classList.add('hide')}catch(e){}}
setInterval(annSync,1500);
document.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('#news .annx');if(!x||!rtdb)return;setTimeout(()=>{const tx=$('annt').textContent;if(Array.isArray(ANN)&&!ANN.some(a=>String(a.x).slice(0,600)===tx)){$('ann').classList.add('hide');rtdb.ref('meta/announce').once('value').then(s=>{const m=s.val();if(m&&m.text===tx)return rtdb.ref('meta/announce').remove()}).catch(()=>{})}},900)},true);
// ---------- ⚠ BOSS FIGHT: facing the owner ----------
function ownerIn(){return !!uid&&(uid===OWNUID||(!!NET&&NET.opp===OWNUID))}
function bossAura(q,big){if(!q||!q.g||q._aura)return;const g=new THREE.Group();
  const cv=document.createElement('canvas');cv.width=4;cv.height=128;const x=cv.getContext('2d'),gr=x.createLinearGradient(0,0,0,128);gr.addColorStop(0,'rgba(255,170,40,0)');gr.addColorStop(.5,'rgba(255,90,10,.22)');gr.addColorStop(1,'rgba(255,30,0,.6)');x.fillStyle=gr;x.fillRect(0,0,4,128);const tx=new THREE.CanvasTexture(cv);
  const AM=o=>new THREE.MeshBasicMaterial(Object.assign({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide},o));
  const cyl=new THREE.Mesh(new THREE.CylinderGeometry(.72,.95,3.6,32,1,true),AM({map:tx}));g.add(cyl);const cyl2=new THREE.Mesh(new THREE.CylinderGeometry(.5,.7,2.6,24,1,true),AM({map:tx,color:0xffb050}));g.add(cyl2);
  const ring=new THREE.Mesh(new THREE.RingGeometry(.7,1.2,48),AM({color:0xffb020}));ring.rotation.x=-Math.PI/2;ring.position.y=.03;g.add(ring);
  const rune=new THREE.Mesh(new THREE.RingGeometry(1.3,1.38,6),AM({color:0xff3a00}));rune.rotation.x=-Math.PI/2;rune.position.y=.04;g.add(rune);
  const N=70,pos=new Float32Array(N*3),sd=[];for(let i=0;i<N;i++)sd.push(Math.random());const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:0xffc040,size:.1,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));g.add(pts);q.g.add(g);
  const A=q._aura={g,t0:performance.now()};
  const tick=()=>{if(q._aura!==A)return;if(!running||!q.g.parent){q.g.remove(g);g.traverse(o=>{try{if(o.geometry)o.geometry.dispose();if(o.material)[].concat(o.material).forEach(m=>m&&m.dispose&&m.dispose())}catch(e){}});tx.dispose();q._aura=null;return}
    const t=(performance.now()-A.t0)/1000,k=t<4.2?1:Math.max(.2,1-(t-4.2)/1.6*.8),fl=.8+.2*Math.sin(t*11)+.1*Math.sin(t*23);
    cyl.rotation.y=t*1.8;cyl2.rotation.y=-t*2.6;cyl.material.opacity=k*fl*.75;cyl2.material.opacity=k*fl*.5;const sy=.45+.55*k;cyl.scale.set(1+.06*Math.sin(t*7),sy,1+.06*Math.sin(t*7));cyl.position.y=1.8*sy;cyl2.scale.y=sy;cyl2.position.y=1.3*sy;
    ring.scale.setScalar(1+.15*Math.sin(t*5));ring.material.opacity=.35+.55*k;rune.rotation.z=t*.9;rune.material.opacity=.3+.6*k;
    for(let i=0;i<N;i++){const u=(sd[i]+t*(.3+.25*(i%5)/5))%1,a=i*2.39+t*.9,r=.35+.6*((i*7)%10)/10;pos[i*3]=Math.cos(a)*r;pos[i*3+1]=u*3.6*sy;pos[i*3+2]=Math.sin(a)*r}pg.attributes.position.needsUpdate=true;pts.material.opacity=k;
    requestAnimationFrame(tick)};requestAnimationFrame(tick)}
function bossSfx(){try{const A=mkAud();if(!A)return;aTone(A,55,0,1.6,'sawtooth',.18,30);aNoise(A,0,1.2,.35,3000,200,'lowpass');aTone(A,41,0,2.4,'sine',.4,28);
  for(let i=0;i<4;i++){aTone(A,880,.35+i*.5,.25,'square',.035,620);aTone(A,620,.6+i*.5,.25,'square',.035,880)}
  aPad(A,[mid(38),mid(45),mid(50),mid(57)],.3,3.4,.07,'sawtooth',900);[62,65,69,74].forEach((m,i)=>aTone(A,mid(m),1.4+i*.18,1.6,'triangle',.05));aNoise(A,1.4,.6,.25,6000,300,'lowpass');aTone(A,70,1.4,1,'sine',.45,30)}catch(e){}}
function bossVS(t0){const meO=uid===OWNUID,side=meO?'l':'r',box=$('vs'),oname=meO?myName():OPP;box.classList.add('boss');
  const oc=box.querySelector('.vb.'+side),cc=box.querySelector('.vb.'+(side==='l'?'r':'l'));if(oc){oc.classList.add('bossc');oc.insertAdjacentHTML('afterbegin','<span class="bflame"></span>')}if(cc)cc.classList.add('chal');
  const v=box.querySelector('.vvs');if(v)v.classList.add('bvs');
  const rk=rankOf(OWNMIN),mq=t=>Array.from({length:8},()=>'<span>'+t+'</span>').join('');
  const d=document.createElement('div');d.id='bossx';
  d.innerHTML='<div class="bvig"></div><div class="bband top"><div class="bmq">'+mq('⚠ WARNING ⚠ '+(meO?'THEY ARE FACING THE OWNER':'YOU ARE FACING THE OWNER'))+'</div></div>'+
    '<div class="btitle"><small>'+(meO?'YOU ARE':'⚠ BOSS FIGHT ⚠')+'</small><b>'+(meO?'THE FINAL BOSS':'YOU ARE FACING THE OWNER')+'</b></div>'+
    '<div class="bbar"><div class="bbn"><span>👑 '+esc(oname)+'</span><em>THE OWNER</em><span class="brk" style="--rc:'+rk[2]+'">'+rk[3]+' '+rk[1].toUpperCase()+'</span></div><div class="bhp"><i></i></div></div>'+
    '<div class="bband bot"><div class="bmq rev">'+mq('👑 THE OWNER HAS ENTERED THE COURT 👑')+'</div></div><div class="bembers"></div><svg class="bbolt" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points=""/></svg>';
  document.body.append(d);const em=d.querySelector('.bembers');for(let i=0;i<46;i++){const e=document.createElement('i');e.style.left=Math.random()*100+'%';e.style.animationDuration=1.6+Math.random()*2+'s';e.style.animationDelay=-Math.random()*2+'s';const z=2+Math.random()*5;e.style.width=e.style.height=z+'px';em.append(e)}
  const bolt=d.querySelector('.bbolt'),pl=bolt.querySelector('polyline'),zap=()=>{let x=10+Math.random()*80,y=0,s=x+','+y;while(y<100){y+=8+Math.random()*10;x+=(Math.random()-.5)*14;s+=' '+x.toFixed(1)+','+Math.min(100,y).toFixed(1)}pl.setAttribute('points',s);bolt.classList.remove('on');void bolt.offsetWidth;bolt.classList.add('on');d.classList.remove('flash');void d.offsetWidth;d.classList.add('flash')};
  [80,1400,1900,2700].forEach(ms=>setTimeout(zap,ms));bossSfx();document.body.classList.add('bshake');setTimeout(()=>document.body.classList.remove('bshake'),700);setTimeout(()=>{document.body.classList.add('bshake');setTimeout(()=>document.body.classList.remove('bshake'),500)},1400);
  bossAura(P[meO?0:1]);setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),500);box.classList.remove('boss')},Math.max(900,3500-(performance.now()-(t0||performance.now()))))}
{const _sv=showVS;showVS=function(){const r=_sv.apply(this,arguments),t0=performance.now(),go=()=>{try{if(running&&ownerIn()&&!$('vs').classList.contains('hide'))bossVS(t0)}catch(e){console.warn('boss',e)}};if(r&&r.then)r.then(go);else go();return r}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.ownlg{display:inline-block;margin-left:8px;padding:3px 10px;border-radius:999px;font:900 11px system-ui,sans-serif;letter-spacing:2px;color:#2a1600;background:linear-gradient(90deg,#ffd23a,#ff9a2a,#ffd23a);background-size:200% 100%;animation:ownlg 2s linear infinite;box-shadow:0 0 14px #ff9a2a}@keyframes ownlg{to{background-position:200% 0}}
#vs.boss{background:radial-gradient(ellipse at 50% 50%,#6a0a0066,#120000dd 60%,#000 100%)!important}
#vs.boss .vb.bossc{border:2px solid #ffd23a;animation:bossc .45s ease-in-out infinite alternate;transform-origin:center;z-index:2}
@keyframes bossc{from{box-shadow:0 0 24px #ff2a00,0 0 60px #ff5a0099,0 0 120px #ffd23a44;transform:scale(1.04)}to{box-shadow:0 0 40px #ff4a00,0 0 100px #ff7a00cc,0 0 180px #ffd23a88;transform:scale(1.08)}}
#vs.boss .vb.bossc .vbn{background:linear-gradient(120deg,#2a0000,#ff2a00,#ffd23a,#ff2a00,#2a0000)!important;background-size:300% 100%!important;animation:bfire 1.2s linear infinite}@keyframes bfire{to{background-position:300% 0}}
#vs.boss .vb.bossc .vpf{border-color:#ffd23a;box-shadow:0 0 20px #ffb000,0 0 40px #ff2a00}#vs.boss .vb.bossc .vpf::after{content:'👑';position:absolute;top:-34px;left:50%;transform:translateX(-50%) rotate(-8deg);font-size:34px;filter:drop-shadow(0 0 10px #ffb000);animation:bcrown 1s ease-in-out infinite alternate}
@keyframes bcrown{to{transform:translateX(-50%) rotate(8deg) translateY(-4px)}}
#vs.boss .vb.bossc h2{color:#ffd23a;text-shadow:0 0 14px #ff5a00,0 0 30px #ff2a00}
.bflame{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 120%,#ff5a0055,transparent 60%);animation:bfl .3s ease-in-out infinite alternate;pointer-events:none;z-index:0}@keyframes bfl{to{opacity:.5}}
#vs.boss .vb.chal{filter:saturate(.55) brightness(.8);animation:bchal .09s linear infinite}@keyframes bchal{50%{transform:translate(1px,-1px)}}
#vs.boss .vb.chal::after{content:'CHALLENGER';position:absolute;top:10px;left:50%;transform:translateX(-50%);font:900 12px system-ui,sans-serif;letter-spacing:5px;color:#fff;background:#0009;padding:3px 10px;border-radius:6px}
#vs .vvs.bvs{color:#ff2a2a!important;text-shadow:0 0 18px #ff0000,0 0 40px #ff5a00!important;animation:bvs .15s steps(2) infinite}@keyframes bvs{50%{opacity:.75;transform:scale(1.08)}}
#bossx{position:fixed;inset:0;z-index:9401;pointer-events:none;overflow:hidden;font-family:Impact,'Bebas Neue',system-ui,sans-serif}
#bossx.out{animation:bout .5s forwards}@keyframes bout{to{opacity:0}}
.bvig{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 40%,#ff000055 75%,#ff0000aa);animation:bvig .55s ease-in-out infinite alternate}@keyframes bvig{to{opacity:.45}}
#bossx.flash::after{content:'';position:absolute;inset:0;background:#fff;animation:bflash .35s forwards}@keyframes bflash{from{opacity:.75}to{opacity:0}}
.bband{position:absolute;left:0;right:0;height:52px;background:repeating-linear-gradient(45deg,#ffd23a 0 22px,#111 22px 44px);box-shadow:0 0 30px #ff2a00aa;display:flex;align-items:center;overflow:hidden;border-top:3px solid #111;border-bottom:3px solid #111}
.bband.top{top:5vh;animation:bslideL .55s cubic-bezier(.2,1.4,.4,1) both}.bband.bot{bottom:5vh;animation:bslideR .55s .15s cubic-bezier(.2,1.4,.4,1) both}
@keyframes bslideL{from{transform:translateX(-110%) skewX(-12deg)}to{transform:none}}@keyframes bslideR{from{transform:translateX(110%) skewX(12deg)}to{transform:none}}
.bmq{display:flex;gap:30px;white-space:nowrap;animation:bmq 6s linear infinite}.bmq.rev{animation-direction:reverse}.bmq span{background:#111;color:#ff3a2a;padding:4px 16px;font-size:24px;letter-spacing:4px;text-shadow:0 0 10px #ff0000;border-radius:4px}.bband.bot .bmq span{color:#ffd23a;text-shadow:0 0 10px #ff9a00}
@keyframes bmq{to{transform:translateX(-50%)}}
.btitle{position:absolute;left:0;right:0;top:calc(5vh + 64px);text-align:center;animation:btin .6s .25s cubic-bezier(.2,1.6,.4,1) both}.btitle small{display:block;color:#fff;font-size:clamp(14px,2vw,22px);letter-spacing:10px;text-shadow:0 0 10px #ff0000}
.btitle b{display:block;font-size:clamp(30px,6vw,72px);letter-spacing:4px;line-height:1;background:linear-gradient(180deg,#fff6c0,#ffd23a 45%,#ff5a00);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 16px #ff2a00) drop-shadow(0 4px 0 #3a0000)}
@keyframes btin{from{transform:scale(2.2);opacity:0;filter:blur(8px)}to{transform:none;opacity:1}}
.bbar{position:absolute;left:0;right:0;margin:0 auto;bottom:calc(5vh + 70px);width:min(86vw,720px);animation:btin .5s .6s both}
.bbn{display:flex;align-items:center;gap:12px;color:#fff;font-size:22px;letter-spacing:3px;text-shadow:0 0 10px #ff2a00;margin-bottom:6px}.bbn em{font-style:normal;color:#ffd23a;font-size:14px;letter-spacing:5px}.brk{margin-left:auto;font-size:15px;color:var(--rc);text-shadow:0 0 10px var(--rc)}
.bhp{height:20px;border:2px solid #ffd23a;border-radius:4px;background:#1a0000;box-shadow:0 0 20px #ff2a00aa;overflow:hidden;position:relative}
.bhp i{position:absolute;inset:0;background:linear-gradient(180deg,#ff8a6a,#ff1a00 50%,#a00000);transform-origin:left;animation:bhp 1.4s .9s cubic-bezier(.3,.8,.3,1) both}.bhp::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 9.5%,#000a 9.5% 10%)}
@keyframes bhp{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.bembers{position:absolute;inset:0}.bembers i{position:absolute;bottom:-10px;border-radius:50%;background:#ffb020;box-shadow:0 0 8px #ff5a00,0 0 16px #ff2a00;animation:bemb linear infinite}@keyframes bemb{to{transform:translate(30px,-105vh);opacity:0}}
.bbolt{position:absolute;inset:0;width:100%;height:100%;opacity:0}.bbolt polyline{fill:none;stroke:#fff;stroke-width:.5;filter:drop-shadow(0 0 2px #ff3a00) drop-shadow(0 0 6px #ffd23a)}.bbolt.on{animation:bbolt .4s}@keyframes bbolt{0%,40%{opacity:1}20%,60%{opacity:.2}100%{opacity:0}}
body.bshake #vs,body.bshake #bossx{animation:bshk .1s linear infinite}@keyframes bshk{25%{transform:translate(4px,-3px)}50%{transform:translate(-4px,2px)}75%{transform:translate(3px,3px)}}
`}));

// shared cutscene helpers (colour conversion, copying a player model as an actor, posing an actor)
const LC=h=>new THREE.Color(h).convertSRGBToLinear();
function grActor(src,C){const a=mk(src&&src.col||0xffffff,'',null);S.remove(a.g);a.g.remove(a.lab);C.g.add(a.g);
  if(src&&src.mat)['skin','shirt','shorts','shoe','hair'].forEach(k=>{if(src.mat[k]&&a.mat[k])a.mat[k].color.copy(src.mat[k].color)});
  if(src&&src.hairG){while(a.hairG.children.length)a.hairG.remove(a.hairG.children[0]);src.hairG.children.forEach(c=>{if(!c.geometry)return;const m=new THREE.Mesh(c.geometry.clone(),c.material===src.mat.hair?a.mat.hair:c.material.clone());m.position.copy(c.position);m.rotation.copy(c.rotation);m.scale.copy(c.scale);a.hairG.add(m)})}
  a.g.traverse(o=>{if(o.isMesh)o.castShadow=true});return a}
function grPose(a,o){const L=a.arms[0],R=a.arms[1],l=a.legs[0],r=a.legs[1];const s=(g,v)=>g.rotation.set(v?v[0]:0,v?v[1]:0,v?v[2]:0);
  s(L.sh,o.ls||[0,0,.12]);s(R.sh,o.rs||[0,0,-.12]);s(L.el,o.le);s(R.el,o.re);s(l.hp,o.lh);s(r.hp,o.rh);s(l.kn,o.lk);s(r.kn,o.rk);s(a.torso,o.to);a.body.position.y=o.y||0;a.hips.position.y=a.hy||.935}
// the Forbidden Grimoire effect was removed: take it off anyone who equipped it
try{if(ECO.eq&&ECO.eq.eff==='grimoire'){ECO.eq.eff=Object.keys(EFFS)[0];}ECO.own=ECO.own.filter(x=>x!=='grimoire')}catch(e){}
{const _el=ecoLoad;ecoLoad=function(){const r=_el.apply(this,arguments);try{if(ECO.eq&&ECO.eq.eff==='grimoire')ECO.eq.eff=Object.keys(EFFS)[0];ECO.own=ECO.own.filter(x=>x!=='grimoire')}catch(e){}return r}}
// ---------- ⚡ admin panel no longer freezes the game when it opens ----------
// The owner-name glow used to re-scan the whole player list once for every row added (hundreds of rows → hundreds of full scans).
// Now it is batched: each list is checked once per frame, and skipped entirely if the owner's name isn't in it.
function fastDecor(root,on){const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),hits=[];let n;while((n=w.nextNode())){const v=n.nodeValue;if(v&&v.toLowerCase().includes(on))hits.push(n.parentElement)}
  hits.forEach(e=>{if(!e||e.children.length||e.classList.contains('ownn')||e.closest('.ownn'))return;const tx=(e.textContent||'').trim().toLowerCase().replace(/^#1\s+/,'');if(tx===on){e.classList.add('ownn');if(!/👑/.test(e.textContent))e.textContent='👑 '+e.textContent.trim()}})}
{const PEND=new Set();let sch=0;const run=()=>{if(!sch)return;sch=0;const on=ownName().toLowerCase(),roots=[...PEND];PEND.clear();
    roots.forEach(r=>{try{if(r&&r.isConnected&&(r.textContent||'').toLowerCase().includes(on))fastDecor(r,on)}catch(e){}})};
  decorOwner=function(root){if(!root)return;PEND.add(root);if(!sch){sch=1;requestAnimationFrame(run);setTimeout(run,250)}}}
// the player list in the panel: drawn in one go (from the cached list first, so it shows instantly), refreshed in the background
function conRows(d,on){const box=$('conu'),rows=[],st=k=>on[k]?(on[k].s==='bot'?'in game':on[k].s):'offline';
  for(const k in d)rows.push({n:d[k].n||'?',i:d[k].i||0,s:st(k),u:k});for(const k in on)if(!d[k])rows.push({n:NAMES[k]||'(not in list yet)',i:0,s:st(k),u:k});
  rows.sort((a,b)=>(a.s==='offline')-(b.s==='offline')||a.i-b.i);const f=document.createDocumentFragment();
  if(!Object.keys(d).length){const h=document.createElement('div');h.className='cu';h.textContent='Player list is empty: run /syncdir once (owner) to fill it.';f.append(h)}
  rows.forEach(r=>{const dv=document.createElement('div'),dot=document.createElement('i'),nm=document.createElement('span'),s2=document.createElement('em');dv.className='cu';dv.dataset.n=r.n;dv.dataset.u=r.u;dot.className='dot '+r.s.replace(' ','');nm.textContent=(r.i?'#'+r.i+'  ':'')+r.n;s2.textContent=r.s;dv.append(dot,nm,s2);f.append(dv)});
  box.replaceChildren(f)}
{const box=$('conu');box.addEventListener('click',e=>{const dv=e.target.closest('.cu');if(!dv||!dv.dataset.n)return;const v=$('conin').value.trim();$('conin').value=(v&&/^\/\S+(\s+(shots|jump|steals|blocks|dribble|all|[\d.]+|off))?$/.test(v)?v+' ':'/status ')+dv.dataset.n;$('conin').focus()});
  box.addEventListener('dblclick',e=>{const dv=e.target.closest('.cu');if(dv&&dv.dataset.u)openProfile(dv.dataset.u)})}
loadUsers=async function(){if(!rtdb)return;if(loadUsers.busy)return;loadUsers.busy=1;
  try{if(Object.keys(DIR).length)conRows(DIR,PRES&&Object.keys(PRES).length?Object.fromEntries(Object.entries(PRES).map(([k,s])=>[k,{s}])):{});
    const[d,pr]=await Promise.all([dirLoad(),rtdb.ref('presence').once('value')]);conRows(d,pr.val()||{})}
  catch(e){$('conu').textContent='Could not load players: '+(e.message||e)}finally{loadUsers.busy=0}};

// Death Note • goal cinematic
EFFS.deathnote=['Death Note',45000,'Cutscene · Ryuk and the last apple'];
FXS.deathnote={c:[0xbb0022,0xffffff,0x121019],s:5,up:6,g:2,life:1.5,sz:.16};
CUTDUR.deathnote=23.6;
(()=>{
  const images={};
  function preload(){
    for(const name of ['cover','flash']){
      if(images[name])continue;
      const img=images[name]=new Image();
      img.crossOrigin='anonymous';
      img.onerror=()=>{delete images[name]};
      img.src=(window.HOOPS_ASSETS||'assets/')+'deathnote/'+name+'.jpg';
    }
  }
  const fade=(t,start,length)=>sm(cl((t-start)/length,0,1));
  function mesh(parent,geo,mat,x=0,y=0,z=0){
    const m=new THREE.Mesh(geo,mat);
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  function ink(color){return new THREE.MeshBasicMaterial({color:LC(color),fog:false})}
  function print(C,name,w,h,x,y,z){
    const map=new THREE.Texture(images[name]);
    map.encoding=THREE.sRGBEncoding;
    if(images[name].naturalWidth)map.needsUpdate=true;
    else images[name].decode().then(()=>{if(CUT===C)map.needsUpdate=true}).catch(()=>{});
    C.tx.push(map);
    return mesh(C.goal,new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map,transparent:true,fog:false,depthWrite:false}),x,y,z);
  }
  const orchardStart=16.3;
  const scriptGlyphs='死神契約黒月名前運命裁審魂消滅輪廻時刻終焉禁書永遠闇封印';
  function paper(C,signed){
    const map=tex(512,768,g=>{
      g.fillStyle='#f4eddb';g.fillRect(0,0,512,768);
      const crease=g.createLinearGradient(0,0,512,0);
      crease.addColorStop(0,'#32180966');crease.addColorStop(.1,'#47250000');
      crease.addColorStop(.91,'#47250000');crease.addColorStop(1,'#32180944');
      g.fillStyle=crease;g.fillRect(0,0,512,768);
      g.fillStyle='#ad9e8b';
      for(let y=126;y<736;y+=54)g.fillRect(34,y,444,1.6);
      g.fillStyle='#291d19';g.textAlign='center';g.font='bold 24px Georgia,serif';
      g.fillText('D E A T H   N O T E',256,68);
      g.fillStyle='#8b1b26';g.fillRect(34,91,444,3);
      if(!signed){
        g.textAlign='left';g.font='23px serif';g.fillStyle='#332a29';
        for(let j=0;j<10;j++)g.fillText(scriptGlyphs.slice(j,j+8+j%5),50,172+j*54);
      }
    });
    map.encoding=THREE.sRGBEncoding;
    C.tx.push(map);
    return map;
  }
  function notebook(C){
    const stage=C.stage=new THREE.Group();
    C.g.add(stage);
    const source=SHOWC?P[0]:P.includes(LASTSC)?LASTSC:P[0];
    const rival=P.find(q=>q!==source);
    C.writer=grActor(source,C);C.rival=grActor(rival,C);
    for(const [a,q] of [[C.writer,source],[C.rival,rival]]){
      stage.add(a.g);
      if(q.av)applyAv(a,q.av);
      C.tx.push(a.numT);
    }
    const shade=tex(128,128,g=>{
      const gradient=g.createRadialGradient(64,64,0,64,64,64);
      gradient.addColorStop(0,'#000000bc');gradient.addColorStop(1,'#00000000');
      g.fillStyle=gradient;g.fillRect(0,0,128,128);
    });
    C.tx.push(shade);
    C.contact=mesh(stage,new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}));
    C.contact.rotation.x=-Math.PI/2;
    // Give the scorer a separate head pivot to follow the action.
    const writer=C.writer,head=C.gaze=new THREE.Group();
    head.position.set(0,.83,0);
    writer.torso.add(head);
    for(const child of [...writer.torso.children]){
      if(child===head||child.position.y<.77)continue;
      head.add(child);child.position.y-=.83;
    }
    C.restFace=C.writer.face.material.map;
    C.closedFace=tex(128,128,g=>{
      g.strokeStyle='#261920';g.lineWidth=7;g.lineCap='round';
      for(const x of [43,85]){
        g.beginPath();g.moveTo(x-9,52);g.quadraticCurveTo(x,59,x+9,52);g.stroke();
      }
      g.beginPath();g.moveTo(53,84);g.lineTo(75,84);g.stroke();
    });
    C.tx.push(C.closedFace);
    const pen=C.pen=new THREE.Group();
    stage.add(pen);
    const gold=ink(0xf4c66b);
    mesh(pen,new THREE.CylinderGeometry(.022,.018,.31,16),ink(0x17101c),0,.211);
    mesh(pen,new THREE.CylinderGeometry(.019,.001,.056,16),gold,0,.028);
    for(const y of [.066,.09,.282,.366])mesh(pen,new THREE.CylinderGeometry(.024,.024,.012,16),gold,0,y);
    mesh(pen,new THREE.BoxGeometry(.008,.096,.012),gold,.021,.319);
    const desk=C.desk=new THREE.Group();
    stage.add(desk);
    desk.position.set(0,1.19,0);desk.rotation.x=-Math.PI/2;
    mesh(desk,new THREE.BoxGeometry(3,2.3,.12),ink(0x301b21),0,.2,-.1);
    mesh(desk,new THREE.BoxGeometry(.94,.69,.025),ink(0x060409),0,0,-.028);
    const page=C.page=paper(C,true),notes=C.notes=paper(C,false);
    for(const side of [-1,1]){
      mesh(desk,new THREE.BoxGeometry(.445,.65,.024),ink(0xc1af92),side*.225,0,-.013);
      mesh(desk,new THREE.PlaneGeometry(.444,.65),new THREE.MeshBasicMaterial({map:side>0?page:notes,toneMapped:false}),side*.225);
    }
    // Keep an unmarked copy to restore the current writing line as the nib advances.
    C.paperBase=document.createElement('canvas');
    C.paperBase.width=512;C.paperBase.height=768;
    C.paperBase.getContext('2d').drawImage(page.image,0,0);
    C.signature=String(rival.nm||OPP||'BOT');
    const ctx=page.image.getContext('2d');
    ctx.font='italic bold 78px Georgia,serif';
    C.span=Math.min(402,ctx.measureText(C.signature).width);
    const spread=C.spread=new THREE.Group();
    C.goal.add(spread);
    // Both halves pivot at the spine. The front artwork stays on the outer face.
    const lid=C.lid=new THREE.Group();
    spread.add(lid);
    for(const side of [-1,1]){
      const half=side<0?lid:spread;
      mesh(half,new THREE.BoxGeometry(1.61,2.34,.07),ink(0x050508),side*.805,0,-.088);
      mesh(half,new THREE.BoxGeometry(1.55,2.25,.09),ink(0xc9bfa7),side*.785,0,-.045);
      mesh(half,new THREE.PlaneGeometry(1.54,2.24),new THREE.MeshBasicMaterial({map:side>0?page:notes}),side*.785,0,.002);
    }
    const cover=print(C,'cover',1.61,2.34,-.805,0,-.125);
    cover.rotation.y=Math.PI;
    lid.add(cover);
    cover.geometry.attributes.uv.set([4/205,1-50/246,132/205,1-3/246,73/205,1-240/246,202/205,1-193/246]);
    const leafMaterial=new THREE.MeshBasicMaterial({map:notes,side:THREE.DoubleSide});
    leafMaterial.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        'diffuseColor *= mapTexelToLinear(texture2D(map,gl_FrontFacing?vUv:vec2(1.0-vUv.x,vUv.y)));');
    };
    C.turning=[];
    for(let i=0;i<9;i++){
      const hinge=new THREE.Group();
      spread.add(hinge);
      const geo=new THREE.PlaneGeometry(1.54,2.23,16,1),p=geo.attributes.position;
      for(let j=0;j<p.count;j++)p.setZ(j,.13*Math.cos(p.getX(j)*Math.PI/1.54));
      mesh(hinge,geo,leafMaterial,.77);
      C.turning.push(hinge);
    }
  }
  function writeName(C,t){
    const a=C.writer,p=fade(t,2.8,1.62),out=fade(t,4.43,.4);
    a.g.position.set(0,0,.54);a.g.rotation.y=Math.PI;
    grPose(a,{to:[.26,0,0],rs:[-1.07,0,.36],re:[-.3,0,0]});
    const ctx=C.page.image.getContext('2d'),x=256+C.span*(p-.5);
    if(C.progress!==p){
      ctx.drawImage(C.paperBase,0,0);
      ctx.save();ctx.beginPath();ctx.rect(0,0,p===1?512:x,768);ctx.clip();
      ctx.fillStyle='#171319';ctx.font='italic bold 78px Georgia,serif';ctx.textAlign='center';
      ctx.fillText(C.signature,256,341,402);ctx.restore();
      C.page.needsUpdate=true;C.progress=p;
    }
    const tip=V3(.225+(x-256)*.444/512,1.194+.11*out+.085*(1-fade(t,2.4,.4)),
      -.055+.017*Math.sin(p*43)+.25*out);
    C.pen.position.copy(tip);C.pen.rotation.set(.54,0,-.84);
    const grip=V3(0,.202,0).applyEuler(C.pen.rotation).add(tip);
    reachHand(a,grip,0);
  }
  function story(C,t){
    const a=C.writer,b=C.rival;
    const writing=t>=2.4&&t<5.35,fall=t>=5.35&&t<7.2,after=t>=12.55;
    a.g.visible=!fall;b.g.visible=fall;
    C.desk.visible=writing;C.pen.visible=t<5.35;C.backdrop.visible=!writing;
    C.gaze.rotation.set(writing?.25:.22*(fade(t,.61,.41)-fade(t,1.41,.43)),.15,0);
    C.backdrop.position.y=after?2.01:2.92;
    C.contact.visible=!writing;
    C.contact.position.set(a.g.position.x,.012,0);
    C.contact.scale.set(1.24,.86,1);
    if(writing){writeName(C,t);return}
    if(fall){
      const shock=fade(t,5.53,.25),fallTime=cl((t-5.92)/.74,0,1);
      const drop=fallTime*fallTime,impact=Math.max(0,t-6.66);
      const settle=Math.sin(impact*23)*Math.exp(-impact*10);
      const bend=.74*fade(t,5.67,.49)*(1-drop);
      const clutch=shock*(1-fade(t,6.12,.47));
      b.g.rotation.order='YXZ';b.g.rotation.set(-drop*Math.PI/2+.095*settle,.58,0);
      b.g.position.set(.38,.21*drop+.03*Math.abs(settle),.58);
      b.face.material.map=t<5.54?C.restFace:C.closedFace;
      grPose(b,{y:-.86*(1-Math.cos(bend)),to:[.34*clutch-.08*settle,0,-.13*clutch],
        ls:[-.88*clutch,0,.4*clutch-.45*drop],le:[-1.23*clutch,0,.38*clutch],
        rs:[-.37*clutch,0,.68*shock-.17*drop+.14*settle],re:[-.38*clutch,0,0],
        lh:[-bend,0,0],lk:[2*bend,0,0],rh:[-bend-.3*drop,0,0],rk:[2*bend+.45*drop,0,0]});
      C.contact.position.set(.38-.51*drop,.012,.58-.79*drop);
      C.contact.rotation.z=.58;C.contact.scale.set(1.24,1+1.74*drop,1);
      return;
    }
    a.g.position.set(after?-.56:0,0,0);a.g.rotation.y=0;
    if(after){
      const f=fade(t,12.55,.47);
      C.contact.position.x=-.56;
      const glance=fade(t,12.71,.77);
      C.gaze.rotation.set(-.29*glance,.89*glance,.055*glance);
      grPose(a,{to:[-.055*f,.29*f,.025*Math.sin(t*4)],rs:[-.32,0,.12]});
      C.spirit.visible=true;C.animateSpirit(t-12.55);
      return;
    }
    C.spirit.visible=false;
    const down=fade(t,.86,.66),up=fade(t,1.56,.75),k=down-up;
    C.contact.position.x=0;
    grPose(a,{y:-.86*(1-Math.cos(1.26*k)),lh:[-1.26*k,0,0],rh:[-1.26*k,0,0],lk:[2.52*k,0,0],rk:[2.52*k,0,0],to:[.83*k,0,0],ls:[-.56*k,0,-.35*k]});
    const hand=V3(.48,.91,.1).lerp(V3(.52,.11,.55),down).lerp(V3(.33,1.34,.43),up);
    reachHand(a,hand,1);
    const f=cl(t/.83,0,1);
    C.pen.rotation.set(0,0,lp(Math.PI*2.5*(1-f*f)+Math.PI/2,-.27,up));
    const bounce=cl((t-.83)/.19,0,1);
    const center=V3(.52,.035+5.6*(1-f*f)+.34*bounce*(1-bounce),.55);
    if(t>=1.52)center.lerp(hand,fade(t,1.52,.09));
    C.pen.position.copy(center).sub(V3(0,.18,0).applyEuler(C.pen.rotation));
  }
  function singularity(C){
    const sphere=C.sphere=new THREE.Group();
    C.goal.add(sphere);
    const map=tex(1024,512,g=>{
      g.fillStyle='#040404';g.fillRect(0,0,1024,512);
      g.textAlign='center';g.fillStyle='#fff';g.strokeStyle='#fff';g.lineWidth=1.3;
      for(let row=0;row<10;row++){
        g.font='900 39px "Yu Mincho","Noto Serif JP",serif';
        for(let col=0;col<22;col++){
          const ch=scriptGlyphs[(col*7+row*5)%scriptGlyphs.length];
          g.fillText(ch,col*46.55+23,row*51+40);g.strokeText(ch,col*46.55+23,row*51+40);
        }
      }
    });
    map.encoding=THREE.sRGBEncoding;C.tx.push(map);
    mesh(sphere,new THREE.SphereGeometry(1.31,48,32),new THREE.MeshBasicMaterial({map,toneMapped:false}));
    mesh(sphere,new THREE.SphereGeometry(1.345,48,32),new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide}));
    const shards=C.shards=new THREE.InstancedMesh(new THREE.PlaneGeometry(.14,.21),
      new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),128);
    C.goal.add(shards);
    C.fragment=new THREE.Object3D();
    for(let i=0;i<128;i++)shards.setColorAt(i,LC(i%3?0xffffff:0x040404));
    C.blast=mesh(C.goal,new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false}));
  }
  function eruption(C,t){
    const rise=fade(t,7.2,1.02),open=fade(t,8.38,.49),scale=.32+rise*1.06;
    C.spread.visible=t<10.15;
    C.spread.scale.setScalar(scale);
    C.spread.rotation.set(-.42*(1-rise),-.8*(1-rise),.31*(1-rise)+.043*open*Math.sin(t*9));
    C.spread.position.set(-.805*scale*(1-open),-3.66*(1-rise),3.45*(1-rise));
    C.lid.rotation.y=Math.PI*(1-open);
    const flip=Math.max(0,t-8.76);
    C.turning.forEach((m,i)=>{
      const phase=flip*(1.8+flip*1.41)-i/9;
      m.visible=phase>0;
      m.rotation.y=-(phase%1)*Math.PI;
    });
    const age=t-10.15,f=fade(age,0,.25)*(1-fade(age,2.04,.36));
    C.halo.material.color.setScalar(1-.99*fade(age,0,.17));
    C.sphere.visible=f>0;C.sphere.scale.setScalar(f);
    C.sphere.rotation.set(.17*Math.sin(t*3),age*2.2,.2);
    C.shards.visible=age>=0&&age<1.28;
    C.blast.visible=age>=0&&age<.29;
    C.blast.material.opacity=1-fade(age,0,.29);
    C.blast.scale.setScalar(1.4+2.4*fade(age,0,.29));
    if(C.shards.visible){
      const d=C.fragment;
      for(let i=0;i<128;i++){
        const r=.55+age*(2.4+i%11*.49),angle=i*2.4;
        d.position.set(r*Math.sin(angle),r*Math.cos(angle)-age*age,(i%7-3)*age*.76);
        d.rotation.set(age*7+i,age*11+i,angle);d.scale.setScalar(1-fade(age,.64,.64));
        d.updateMatrix();C.shards.setMatrixAt(i,d.matrix);
      }
      C.shards.instanceMatrix.needsUpdate=true;
    }
    C.runes.forEach((m,i)=>{
      m.visible=f>0;m.rotation.z=(i%2?1:-1)*age*(1.3+.52*i);
      m.scale.setScalar((6.1-.65*i)*f);m.material.opacity=.85*f;
    });
    const flash=fade(age,.48,.11)*(1-fade(age,.59,.32));
    C.flash.visible=flash>0;C.flash.material.opacity=.61*flash;
    C.flash.scale.setScalar(1.12+.14*flash);
  }
  function twilight(C){
    // Tile low-frequency noise into cloud layers, lit from behind by the moon.
    const sky=tex(1536,768,(g,w,h)=>{
      let seed=3203;
      const rand=()=>((seed=seed*16807%2147483647)/2147483647);
      const gradient=g.createLinearGradient(0,65,0,535);
      gradient.addColorStop(0,'#090d1d');gradient.addColorStop(.43,'#342134');
      gradient.addColorStop(.69,'#ae4440');gradient.addColorStop(.85,'#712730');gradient.addColorStop(1,'#130f1f');
      g.fillStyle=gradient;g.fillRect(0,0,w,h);
      const glow=g.createRadialGradient(807,310,33,807,310,213);
      glow.addColorStop(0,'#ffc187d9');glow.addColorStop(.34,'#d7533570');glow.addColorStop(1,'#bf271700');
      g.fillStyle=glow;g.fillRect(0,0,w,h);
      g.fillStyle='#ffddb3';g.beginPath();g.arc(807,310,51,0,2*Math.PI);g.fill();
      const layer=document.createElement('canvas');
      for(let i=0;i<6;i++){
        layer.width=16<<i;layer.height=26<<i;
        const x=layer.getContext('2d'),pixels=x.createImageData(layer.width,layer.height);
        for(let j=0;j<pixels.data.length;j+=4){
          const f=rand();
          pixels.data[j]=16;pixels.data[j+1]=13;pixels.data[j+2]=29;
          pixels.data[j+3]=Math.pow(f,2)*145;
        }
        x.putImageData(pixels,0,0);
        g.globalAlpha=.95/(1+i*.54);g.drawImage(layer,0,0,w,h);
      }
      g.globalAlpha=1;
      for(let i=0;i<3;i++){
        g.fillStyle=['#482332','#291829','#140f1d'][i];
        g.beginPath();g.moveTo(0,h);
        for(let x=0;x<w;x+=4){
          const y=401+22*i+12*Math.sin(x*.038+i)+22*Math.cos(x*.013+i)+6*rand();
          g.lineTo(x,y);
        }
        g.lineTo(w,h);g.fill();
      }
    });
    sky.encoding=THREE.sRGBEncoding;C.tx.push(sky);
    const mat=new THREE.MeshBasicMaterial({map:sky,fog:false,toneMapped:false});
    const skyGeo=new THREE.PlaneGeometry(84,42);
    const uv=skyGeo.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,(uv.getX(j)-.5)*2.625+.5,(uv.getY(j)-.5)*2.625+.5);
    C.backdrop=mesh(C.stage,skyGeo,mat,.68,1.85,-5);
    C.halo=mesh(C.goal,new THREE.PlaneGeometry(34,17),mat.clone(),0,-.24,-4);
  }
  function apparition(C){
    const goal=C.goal=new THREE.Group();
    goal.position.set(H.x,RIM+2.48,H.z+1);
    C.g.add(goal);
    reaper(C);
    C.flash=print(C,'flash',4.1,3.08,0,0,1.48);
    C.flash.renderOrder=15;
    C.flash.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n diffuseColor.rgb=vec3(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))); diffuseColor.a*=1.0-smoothstep(.33,.50,max(abs(vUv.x-.5),abs(vUv.y-.5)));');
    };
    C.runes=[];
    for(let i=0;i<5;i++){
      const map=tex(1024,1024,x=>{
        x.translate(512,512);
        x.font='900 84px "Yu Mincho","Noto Serif JP",serif';
        x.textAlign='center';
        x.fillStyle='#ffffff';
        x.strokeStyle=x.fillStyle;
        x.lineWidth=4;
        const glyphs=scriptGlyphs;
        for(let j=0;j<40;j++){
          x.rotate(Math.PI/20);
          const g=glyphs[(j+3*i)%glyphs.length];
          x.strokeText(g,0,-417);
          x.fillText(g,0,-417);
        }
      });
      map.encoding=THREE.sRGBEncoding;
      C.tx.push(map);
      const ring=mesh(C.goal,new THREE.PlaneGeometry(1,1),
        new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,fog:false}),
        (i-2)*.24,Math.sin(i*3.8)*.32,.4+i*.03);
      C.runes.push(ring);
    }
  }
  // Build each articulated section as a single indexed mesh. Cross sections
  // follow the pose, so even the tapered plumage has thickness in profile.
  function reaper(C){
    const root=C.spirit=new THREE.Group();
    const finish=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.69,side:THREE.DoubleSide});
    const coat=0x151426,trim=0x383950,steel=0x9994a5,hair=0x10111b,skin=0xbac2d3;
    const colors=new Map(),sides=[-1,1];
    let seed=417;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    function bone(parent,x,y,z){
      const b=new THREE.Group();b.position.set(x,y,z);parent.add(b);
      const xyz=[],rgb=[],faces=[];
      function ring(center,right,up,w,h,col,n,join){
        const first=xyz.length/3;
        if(!colors.has(col))colors.set(col,LC(col));
        const c=colors.get(col);
        for(let i=0;i<n;i++){
          const angle=i*2*Math.PI/n,u=w*Math.cos(angle),v=h*Math.sin(angle);
          xyz.push(center.x+u*right.x+v*up.x,center.y+u*right.y+v*up.y,center.z+u*right.z+v*up.z);
          rgb.push(c.r,c.g,c.b);
          const j=first+i,k=first+(i+1)%n;
          if(join)faces.push(j-n,k-n,j,k-n,k,j);
        }
      }
      // A tapered sweep along a polyline, with an optional flattened cross section.
      b.sweep=(col,rows,n=9)=>{
        const centers=rows.map(r=>V3(r[0],r[1],r[2]));
        let normal=V3(0,0,1);
        rows.forEach((r,i)=>{
          const axis=centers[Math.min(i+1,rows.length-1)].clone().sub(centers[Math.max(0,i-1)]).normalize();
          if(Math.abs(normal.dot(axis))>.98)normal=V3(0,1,0);
          const right=normal.clone().cross(axis).normalize();
          normal=axis.clone().cross(right).normalize();
          ring(centers[i],right,normal,r[3],r[4]??r[3],r[5]??col,n,i>0);
        });
      };
      b.oval=(col,x,y,z,w,h,d,tilt=0,n=12)=>{
        const right=V3(Math.cos(tilt),Math.sin(tilt),0),back=V3(0,0,-1);
        for(let i=0;i<=8;i++){
          const a=(i/8-.5)*Math.PI,k=Math.cos(a),dy=h*Math.sin(a);
          ring(V3(x-dy*right.y,y+dy*right.x,z),right,back,w*k,d*k,col,n,i>0);
        }
      };
      b.finish=()=>{
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
        geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
        geo.setIndex(faces);geo.computeVertexNormals();
        mesh(b,geo,finish);
        delete b.finish;delete b.oval;delete b.sweep;
      };
      return b;
    }
    const hips=bone(root,0,1.43,0),chest=bone(hips,0,.19,0),head=bone(chest,0,.81,.2);
    hips.sweep(coat,[[0,-.15,0,.16,.12],[0,-.04,0,.3,.17],[0,.17,0,.22,.14],[0,.24,0,.15,.12]],18);
    chest.sweep(coat,[[0,-.09,0,.205,.14],[0,.1,0,.17,.115],[0,.23,0,.23,.15],[0,.41,.02,.365,.197],[0,.54,0,.425,.176],[0,.62,0,.21,.14],[0,.65,.06,.108,.09]],24);
    chest.sweep(trim,[[0,.58,.02,.115],[0,.75,.14,.09],[0,.86,.19,.083]]);
    hips.sweep(0x332530,[[0,.025,0,.276,.177],[0,.127,0,.253,.166]],24);
    hips.oval(steel,0,.063,.181,.084,.082,.025);
    hips.oval(coat,0,.063,.2,.058,.058,.02);
    hips.oval(0xaba99f,0,.064,.22,.031,.043,.012);
    for(let i=0;i<17;i++){
      const a=i*2*Math.PI/17,x=Math.sin(a),z=Math.cos(a);
      hips.oval(steel,x*.262,.081,z*.174,.011,.011,.011,0,6);
      hips.sweep(i%2?coat:0x232235,[[x*.25,.04,z*.155,.052,.032],[x*.3,-.065,z*.195,.067,.028],[x*.34,-.18-random()*.14,z*.248,.001]],6);
    }
    // Narrow chin, prominent cheekbones and a raised outer edge on the grin.
    head.sweep(skin,[[0,-.229,.093,.012,.014],[0,-.19,.074,.102,.092],[0,-.124,.034,.15,.142],[0,-.029,.012,.207,.164],[0,.078,0,.201,.17],[0,.176,0,.174,.144],[0,.224,0,.02,.03]],28);
    head.oval(hair,0,.11,-.056,.222,.212,.183,0,22);
    for(let i=-6;i<=6;i++){
      const u=i/6,h=.132+.035*Math.abs(u);
      head.sweep(hair,[[u*.183,.258,.038,.049],[u*.174,.201,.117-.055*u*u,.042,.028],
        [u*.167,h,.165-.06*u*u,.003]],7);
    }
    for(let j=0;j<53;j++){
      const a=j*2.4,r=.083+.084*random(),x=r*Math.sin(a),z=r*Math.cos(a);
      const h=.17+.19*random(),k=1+.75*random();
      head.sweep(j%3?hair:0x242534,[[x,.114,z-.04,.068,.054],[x*1.13,.215,z*1.04-.05,.047,.04],[x*k,.15+h*.72,z*k-.102,.026,.016],[x*k*1.1,.13+h,z*k-.16,.001]],7);
    }
    const arms=[],legs=[],ruff=[];
    for(const s of sides){
      head.sweep(skin,[[.159*s,-.054,0,.045],[.213*s,.021,-.01,.047],[.298*s,.119,-.055,.002]],9);
      head.oval(0x191324,s*.086,.026,.155,.088,.079,.042,.24*s,20);
      head.oval(0xffc140,s*.084,.023,.182,.05,.05,.036,0,20);
      head.oval(0xa82416,s*.08,.023,.215,.022,.025,.008);
      head.oval(0x130913,s*.079,.023,.221,.011,.017,.004);
      head.oval(0xffffe7,s*.079-.008,.037,.226,.006,.006,.002);
      head.oval(0x6a7185,.092*s,.09,.158,.101,.022,.025,s*.39);
      head.oval(0xd4d8e3,.121*s,-.06,.126,.068,.018,.034,.41*s);
      head.sweep(0x1f1b28,[[.012*s,.006,.174,.008],[.024*s,-.036,.202,.014],[.041*s,-.042,.183,.002]]);
      // Curved double row of closely spaced, pointed teeth.
      for(let j=0;j<8;j++){
        const u=(j+.5)/8,x=.144*u*s,y=-.122+.058*u*u,z=.182-.054*u*u;
        head.oval(0x201223,x,y,z,.026,.046-.022*u,.019,.58*s*u);
        for(const sign of sides){
          const height=.033-.014*u;
          head.sweep(0xf0ead6,[[x,y+sign*height,z+.014,.009,.008],[x,y+sign*height*.54,z+.018,.008,.006],[x,y+sign*.001,z+.02,.001]],6);
        }
      }
      // Layered feather mantle with long outer quills.
      const shoulder=bone(chest,s*.34,.55,-.014);
      ruff.push(shoulder);
      shoulder.oval(hair,0,0,0,.205,.139,.18);
      for(let i=0;i<66;i++){
        const u=(i%22)/22,tier=Math.floor(i/22),reach=.29+.31*random()-.084*tier;
        const lift=.38-u*.77+.135*random(),depth=.19*tier-.18+.1*random();
        const color=[0x11111e,0x1c1c2a,0x101019,0x222339][i%4],plume=[];
        for(let j=0;j<=7;j++){
          const v=j/7;
          const width=.056*(1-v*v)+.001;
          plume.push([s*(reach*v-.05),lift*v+.109*Math.sin(v*Math.PI)-.02,depth*(.4+.6*v),
            width,width*.28]);
        }
        shoulder.sweep(color,plume,5);
      }
      shoulder.finish();
      const arm=bone(chest,s*.412,.495,0),fore=bone(arm,s*.212,-.564,.052);
      arm.sweep(coat,[[0,.05,0,.101],[s*.058,-.118,0,.12],[s*.157,-.344,0,.085],[s*.212,-.564,.052,.061]]);
      fore.sweep(0x29293a,[[0,.04,0,.061],[0,-.12,.016,.087],[-s*.039,-.43,.069,.042],[-s*.064,-.61,.09,.046]]);
      fore.sweep(steel,[[-s*.046,-.422,.068,.057],[-s*.051,-.466,.073,.056]]);
      fore.oval(0x444557,-s*.065,-.578,.093,.062,.114,.052);
      for(let j=-2;j<=2;j++){
        const x=j*.025-s*.065,end=-.83+.024*j*j;
        fore.sweep(0x555366,[[x,-.602,.113,.016],[x+.013*j,-.695,.095,.014],[x+.014*j,end,.126,.009],[x+.009*j,end-.035,.154,.001]],6);
      }
      arm.finish();fore.finish();arms.push({arm,fore});
      const leg=bone(hips,s*.172,-.056,0);
      leg.sweep(coat,[[0,.072,0,.105],[s*.134,-.222,.005,.109],[s*.257,-.538,.133,.073],[s*.245,-.626,.126,.072],
        [s*.198,-.79,.024,.08],[s*.125,-1.17,.043,.043],[s*.127,-1.29,.104,.038]]);
      leg.sweep(0x13131b,[[s*.125,-1.18,.053,.057,.077],[s*.125,-1.276,.123,.072,.14],[s*.125,-1.327,.143,.043,.125]]);
      leg.finish();legs.push(leg);
      for(let j=0;j<11;j++){
        const t=j/10;
        chest.oval(steel,s*t*.24,.355+t*t*.249,.218-.089*t*t,.013,.015,.014,0,6);
      }
    }
    chest.oval(steel,0,.33,.22,.036,.048,.015);
    head.sweep(steel,[[.204,-.008,.015,.006],[.212,-.111,.018,.005]],6);
    head.oval(0xa62735,.212,-.135,.018,.021,.035,.015);
    hips.finish();chest.finish();head.finish();
    C.animateSpirit=time=>{
      const arrive=fade(time,0,.88),look=fade(time,1.45,1.3),breath=Math.sin(time*2.6);
      root.position.set(.78,.1+.052*breath+.34*(1-arrive),-.24-1.55*(1-arrive));
      hips.rotation.set(.02*breath,-.24,.035*breath);
      chest.rotation.set(.18+.04*breath,-.1+.18*look,.04);
      head.rotation.set(.16-.37*look,-.36+.73*look,.15-.26*look);
      arms.forEach(({arm,fore},i)=>{
        const s=sides[i];
        arm.rotation.x=-.055+s*.069*breath;
        arm.rotation.z=s*(.09+.065*Math.sin(time*3+i));
        fore.rotation.x=-.24+.12*Math.sin(time*2+i);
        ruff[i].rotation.z=s*(.18*(1-arrive)+.044*breath);
        legs[i].rotation.x=.105*s*Math.cos(time*1.9);
      });
    };
  }
  // Keep only CPU templates between plays. Each cut owns and disposes its GPU resources.
  let fruitTemplate;
  function bakeFruit(){
    let seed=927;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    // The front patch uses planar coordinates in apple space. The same engraved
    // strokes drive the cut depth, the darker fibres and the fine surface normals.
    const marks=tex(1024,1024,g=>{
      g.fillStyle='black';g.fillRect(0,0,1024,1024);
      g.fillStyle='white';g.textAlign='center';g.textBaseline='alphabetic';
      g.font='bold italic 92px Georgia,"Times New Roman",serif';
      function engrave(line,y,width){
        const lengths=Array.from(line,c=>g.measureText(c).width);
        const total=lengths.reduce((a,b)=>a+b,0);
        let x=-total/2;
        for(let j=0;j<line.length;j++){
          const center=x+lengths[j]/2;
          g.save();g.translate(512+center*width/total,y+5*Math.sin(j*1.9)+18*(center/total)**2);
          g.rotate(.048*Math.sin(j*2.7+.7));g.scale(width/total,.965+.07*rnd());
          g.fillText(line[j],0,0);g.restore();
          x+=lengths[j];
        }
      }
      engrave("You've been",412,442);
      g.font='bold 147px Georgia,"Times New Roman",serif';
      engrave('bested',554,446);
    });
    const mask=marks.image.getContext('2d').getImageData(0,0,1024,1024).data;
    function stroke(u,v){
      return mask[((cl(Math.round(v),0,1023)*1024+cl(Math.round(u),0,1023))*4)]/255;
    }
    function biteRadius(x,y){
      const angle=Math.atan2(y-.031,x-.004);
      return Math.hypot((x-.004)/.114,(y-.031)/.092)+.048*Math.cos(angle*7+.5)+.023*Math.sin(angle*13)+.013*Math.sin(34*angle)+.036*Math.cos(angle*3);
    }
    const exposed=tex(1024,1024,g=>{
      const pixels=g.createImageData(1024,1024),data=pixels.data;
      for(let j=0;j<1024;j++)for(let i=0;i<1024;i++){
        const k=4*(1024*j+i);
        if(i<101||i>923||j>780||j<60){
          data[k]=146;data[k+1]=19;data[k+2]=8;data[k+3]=255;
          continue;
        }
        const r=biteRadius((i-512)/3200,(512-j)/3200);
        const cut=stroke(i,j),edge=stroke(i-2,j-3)-stroke(i+2,j+3);
        const noise=(rnd()-.5)*23+Math.sin(i*.24+Math.sin(j*.054))*2.5;
        const shade=1-.23*r*r;
        const rim=cl((r-.91)*14,0,1);
        const light=noise+edge*34;
        data[k]=lp(249*shade+light,102+noise,cut)*(1-rim)+rim*(146+noise);
        data[k+1]=lp(213*shade+light,46+noise,cut)*(1-rim)+rim*(19+noise);
        data[k+2]=lp(144*shade+light,20+noise,cut)*(1-rim)+rim*(8+noise);
        data[k+3]=255;
      }
      g.putImageData(pixels,0,0);
    });
    const peel=tex(512,256,g=>{
      const base=g.createLinearGradient(0,0,0,256);
      base.addColorStop(0,'#f79d41');base.addColorStop(.28,'#b91e0e');
      base.addColorStop(.65,'#9c0c0e');base.addColorStop(1,'#520915');
      g.fillStyle=base;g.fillRect(0,0,512,256);
      for(let i=0;i<1500;i++){
        const x=rnd()*512,y=rnd()*256;
        g.fillStyle=i%2?'#ffb04316':'#40000a16';g.fillRect(x,y,1,rnd()*48);
        g.fillStyle='#ffd08c70';g.fillRect(x,y,rnd()*1.4,.95);
      }
    });
    // Five subtle lobes around the stem. Concentrate vertices at the bite so
    // the lettering has actual relief, even when viewed from the side.
    function shell(cut){
      const verts=[],uv=[],outside=[],inside=[],nx=cut?224:64,ny=cut?154:40;
      for(let j=0;j<=ny;j++){
        const lat=(j/ny-.5)*Math.PI,sy=Math.sin(lat),cy=Math.cos(lat);
        for(let i=0;i<=nx;i++){
          const u=2*i/nx-1,a=Math.PI*(cut?.30*u+.70*u*u*u:u);
          const lobes=Math.cos(5*a+.3);
          const r=.144*Math.pow(cy,.77)*(1+.125*sy+.022*lobes);
          const x=r*Math.sin(a),y=.145*sy-.037*Math.pow(Math.max(sy,0),19)
            +.022*Math.pow(Math.max(-sy,0),16)+.003*lobes*cy;
          let z=r*Math.cos(a);
          const px=512+x*3200,py=512-y*3200;
          const dist=biteRadius(x,y),front=cut&&z>0&&dist<1.03;
          if(front){
            const wall=sm(cl((1.01-dist)/.19,0,1));
            const fibre=.00014*(rnd()-.5);
            z=lp(z,.072+.016*dist*dist-.0018*stroke(px,py)+fibre,wall);
          }
          verts.push(x,y,z);
          if(cut&&z>0)uv.push(px/1024,1-py/1024);
          else uv.push(i/nx,j/ny);
          if(i&&j){
            const k=j*(nx+1)+i;
            const bucket=cut&&z>0?inside:outside;
            bucket.push(k-nx-2,k-nx-1,k,k-nx-2,k,k-1);
          }
        }
      }
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(outside.concat(inside));geo.addGroup(0,outside.length,0);
      if(cut)geo.addGroup(outside.length,inside.length,1);
      geo.computeVertexNormals();return geo;
    }
    return {whole:shell(false),bitten:shell(true),peel:peel.image,marks:marks.image,exposed:exposed.image};
  }
  function fruit(C,parent){
    const apple=new THREE.Group();
    parent.add(apple);
    const model=fruitTemplate||(fruitTemplate=bakeFruit());
    const [peel,marks,exposed]=[model.peel,model.marks,model.exposed].map(canvas=>{
      const map=new THREE.CanvasTexture(canvas);
      map.anisotropy=4;
      return map;
    });
    peel.encoding=exposed.encoding=THREE.sRGBEncoding;
    C.tx.push(peel,marks,exposed);
    const red=new THREE.MeshStandardMaterial({map:peel,roughness:.36,bumpMap:peel,bumpScale:.00025});
    const pulp=new THREE.MeshStandardMaterial({map:exposed,roughness:.86,bumpMap:marks,bumpScale:-.0018});
    apple.whole=mesh(apple,model.whole.clone(),[red,pulp]);
    apple.bitten=mesh(apple,model.bitten.clone(),[red,pulp]);
    apple.bitten.visible=false;
    const stem=new THREE.CatmullRomCurve3([V3(0,.098,0),V3(-.004,.14,0),V3(.012,.189,-.009)]);
    mesh(apple,new THREE.TubeGeometry(stem,10,.006,7,false),new THREE.MeshStandardMaterial({color:LC(0x54301d)}));
    const leaf=new THREE.PlaneGeometry(.098,.037,12,4),v=leaf.attributes.position;
    for(let i=0;i<v.count;i++){
      const u=v.getX(i)/.098+.5,w=v.getY(i)*Math.sin(u*Math.PI);
      v.setXYZ(i,.004+.098*u,.161+.023*Math.sin(u*Math.PI)+w*.55,-.01+w-.035*u);
    }
    leaf.computeVertexNormals();
    mesh(apple,leaf,new THREE.MeshStandardMaterial({color:LC(0x517124),side:THREE.DoubleSide,roughness:.66}));
    return apple;
  }
  function orchard(C){
    const grove=C.grove=new THREE.Group();
    grove.position.y=32;
    C.g.add(grove);
    const dusk=tex(8,512,x=>{
      const g=x.createLinearGradient(0,0,0,512);
      ['#08081b','#321631','#c53242','#ffac75','#190e26'].forEach((c,i)=>g.addColorStop(i/4,c));
      x.fillStyle=g;x.fillRect(0,0,8,512);
    });
    dusk.encoding=THREE.sRGBEncoding;
    C.tx.push(dusk);
    mesh(grove,new THREE.PlaneGeometry(90,30),new THREE.MeshBasicMaterial({map:dusk,fog:false}),0,8,-15);
    mesh(grove,new THREE.CircleGeometry(2.2,64),ink(0xffebc9),6,3.8,-14);
    mesh(grove,new THREE.CircleGeometry(18,64),ink(0x211526)).rotation.x=-Math.PI/2;
    const bark=new THREE.MeshStandardMaterial({color:LC(0x361e29),flatShading:true});
    function limb(a,b,r,s){
      const m=mesh(grove,new THREE.CylinderGeometry(s,r,a.distanceTo(b),9),bark);
      m.position.lerpVectors(a,b,.5);
      m.quaternion.setFromUnitVectors(V3(0,1,0),b.clone().sub(a).normalize());
    }
    const shadow=mesh(grove,new THREE.PlaneGeometry(2.32,1.84),
      new THREE.MeshBasicMaterial({map:C.contact.material.map,transparent:true,depthWrite:false}),0,.008,.27);
    shadow.rotation.x=-Math.PI/2;
    const fork=V3(-.62,2.18,-.6);
    limb(V3(-.28,-.1,-.64),fork,.6,.31);
    for(let i=0;i<8;i++){
      const side=i%2?1:-1, tip=V3(side*(.7+i*.38),2.7+Math.sin(i)*.42,-.15+Math.cos(i));
      limb(fork,tip,.2,.056);
      limb(V3(-.28,.42,-.64),V3(1.4*Math.cos(i),-.06,1.2*Math.sin(i)-.64),.24,.04);
      const crown=mesh(grove,new THREE.DodecahedronGeometry(1,1),ink([0x35142b,0x58182d,0x250d23][i%3]),tip.x,tip.y+.62,tip.z);
      crown.scale.set(1.46,.92,1.2);
    }
    const hill=ink(0x35182d);
    for(let i=-12;i<=12;i++)
      mesh(grove,new THREE.DodecahedronGeometry(1,0),hill,i*1.5,0,-9).scale.set(2,1.3+.6*Math.sin(i*7),2);
    // Light through the crown, with different twig silhouettes on each bough.
    const canopy=tex(1024,512,g=>{
      let state=421;
      const next=()=>((state=state*16807%2147483647)/2147483647);
      function sprig(x,y,length,angle,level){
        const endX=x+Math.cos(angle)*length,endY=y+Math.sin(angle)*length;
        g.strokeStyle='#210f1b';g.lineWidth=.9+level*level*.68;
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+.61*(endX-x),y+.37*(endY-y),endX,endY);g.stroke();
        if(level>0){
          for(let k=-1;k<2;k++)sprig(endX,endY,length*(.53+.25*next()),angle+.61*k+next()*.51-.26,level-1);
          return;
        }
        for(let j=0;j<14;j++){
          const a=next()*6.28,r=next()*33;
          g.fillStyle=['#240e1a','#441421','#73242a','#361422'][Math.floor(next()*4)];
          g.beginPath();g.ellipse(endX+r*Math.cos(a),endY+r*Math.sin(a),3+next()*3,9+next()*6,a,0,Math.PI*2);g.fill();
        }
      }
      for(let i=0;i<9;i++)sprig(i*128,-12,53+next()*32,1.2+next()*.64,4);
    });
    canopy.encoding=THREE.sRGBEncoding;C.tx.push(canopy);
    const twigs=new THREE.MeshBasicMaterial({map:canopy,alphaTest:.48,side:THREE.DoubleSide});
    mesh(grove,new THREE.PlaneGeometry(10,5),twigs,.1,1.91,-2.35);
    const barkMap=tex(256,512,g=>{
      g.fillStyle='#563138';g.fillRect(0,0,256,512);
      for(let i=0;i<620;i++){
        const x=Math.random()*256,y=Math.random()*512;
        g.strokeStyle=i%2?'#1a071757':'#e994662e';
        g.lineWidth=.7+Math.random()*2.5;
        g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+7,y+28,x+Math.sin(i)*7,y+102*Math.random());g.stroke();
      }
    });
    barkMap.encoding=THREE.sRGBEncoding;
    C.tx.push(barkMap);
    bark.color.setHex(0xffffff);bark.map=bark.bumpMap=barkMap;bark.bumpScale=.007;
    const soft=tex(512,256,g=>{
      const fade=g.createLinearGradient(0,0,0,256);
      fade.addColorStop(0,'#e3925a');fade.addColorStop(.52,'#682b30');fade.addColorStop(1,'#190d1e');
      g.fillStyle=fade;g.fillRect(0,0,512,256);
      for(let i=0;i<38;i++){
        g.fillStyle='#ffcd7c19';g.beginPath();g.arc(Math.random()*512,Math.random()*256,4+Math.random()*15,0,6.284);g.fill();
      }
    });
    soft.encoding=THREE.sRGBEncoding;C.tx.push(soft);
    C.soft=mesh(grove,new THREE.PlaneGeometry(1.6,.8),
      new THREE.MeshBasicMaterial({map:soft,transparent:true,depthWrite:false}),.25,.97,.365);
    const leaf=new THREE.OctahedronGeometry(.045),ruby=ink(0xe34638);
    C.leaves=Array.from({length:65},(_,i)=>mesh(grove,leaf,ruby,0,0,Math.sin(i*31)*2-1.6));

    C.apple=fruit(C,grove);
    const light=new THREE.PointLight(0xffdec1,1.3,5);
    light.position.set(-1,2.2,1.5);
    grove.add(light);
  }
  function reachHand(a,hand,index){
    // Solve the two arm segments in torso space, with the elbow out to the side.
    a.g.updateWorldMatrix(true,true);
    const arm=a.arms[index],dir=a.torso.worldToLocal(hand.clone()).sub(arm.sh.position);
    const d=cl(dir.length(),.06,A1+A2+.05);
    dir.normalize();
    const along=(d*d+A1*A1-(A2+.05)**2)/(2*d);
    const bend=V3(index?1:-1,-1,0);
    bend.addScaledVector(dir,-bend.dot(dir)).normalize();
    const elbow=dir.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,A1*A1-along*along)));
    arm.sh.quaternion.setFromUnitVectors(V3(0,-1,0),elbow.clone().normalize());
    arm.el.quaternion.setFromUnitVectors(V3(0,-1,0),dir.multiplyScalar(d).sub(elbow).normalize().applyQuaternion(arm.sh.quaternion.clone().invert()));
  }
  function eat(C,t){
    const a=C.writer,apple=C.apple;
    const drop=cl((t-.65)/.53,0,1),bounce=cl((t-1.18)/.78,0,1);
    const reach=fade(t,2,.58),lift=fade(t,2.58,.94),lower=fade(t,3.84,.56);
    const recoil=Math.sin(Math.PI*cl((t-1.18)/.36,0,1));
    const bite=fade(t,3.39,.24)*(1-fade(t,3.71,.26));
    const chew=Math.sin((t-3.77)*18)*fade(t,3.77,.12)*(1-fade(t,4.24,.34));
    const lean=.28*recoil+.29*(reach-lift)+.1*(lift-lower)+.063*bite+.028*chew;
    a.face.material.map=(recoil>.12||bite>.6)?C.closedFace:C.restFace;
    const glance=fade(t,1.44,.58)-fade(t,2.59,1.04);
    C.gaze.rotation.set(.13*recoil+.3*glance+.025*chew,.48*glance,-.045*recoil);
    grPose(a,{y:-.665,lh:[-1.87,0,0],rh:[-1.87,0,0],lk:[.6,0,0],rk:[.6,0,0],
      to:[lean,0,-.13*(reach-lift)],ls:[-.8,0,-.12],le:[-.56,0,0]});
    const hand=V3(.51,.32,.32).lerp(V3(.64,.2,.39),reach)
      .lerp(V3(.125,.895,.44),lift).lerp(V3(.32,.8,.53),lower);
    reachHand(a,C.grove.localToWorld(hand.clone()),1);
    if(t<2.58)apple.position.set(.64*bounce,2.77-1.3*drop*drop+.91*bounce-2.24*bounce*bounce,.39*bounce);
    else apple.position.copy(hand).add(V3(-.075*lift,-.06+.13*lift+.055*lower,-.032*lift+.084*lower));
    const turn=fade(t,3.74,1.15);
    C.soft.material.opacity=fade(t,4.92,.53);
    C.soft.visible=C.soft.material.opacity>0;
    apple.rotation.set(-.23*lift+.27*turn,Math.PI*lift*(1-turn),.18*Math.sin(4*t)*(1-drop)+6.28*bounce-.24*(lift-turn));
    apple.whole.visible=t<3.66;
    apple.bitten.visible=t>=3.66;
    C.leaves.forEach((m,i)=>{
      m.position.x=Math.sin(i*57)*4+.22*Math.sin(t+i);
      m.position.y=3.2-((i*.75+t*(.32+i%4*.09))%3.2);
      m.rotation.set(t+i,t*2,i);
      m.scale.set(.5,1.4,.18);
    });

  }
  WFX.deathnote={
    preload,
    setup(C){
      preload();
      wInit(C,CUTDUR.deathnote);
      SEA.visible=false;
      document.body.classList.add('deathnote');
      const visible=ball.visible,crowdVisible=CR.g.visible;
      CR.g.visible=false;
      const sun=SUN.intensity,fill=HEMI.intensity;
      SUN.intensity=.85;HEMI.intensity=.55;
      ball.visible=false;
      C.extra=()=>{CR.g.visible=crowdVisible;SUN.intensity=sun;HEMI.intensity=fill;ball.visible=visible;document.body.classList.remove('deathnote')};
      apparition(C);
      notebook(C);
      singularity(C);
      C.stage.add(C.spirit);
      const edge=new THREE.PointLight(0x8db0ff,3.9,4);
      edge.position.set(1.7,3.2,-1.8);C.spirit.add(edge);
      const key=new THREE.PointLight(0xffc8ac,1.1,3);
      key.position.set(-1.2,2.45,1.6);C.spirit.add(key);
      twilight(C);
      C.spirit.visible=false;
      orchard(C);
      C.shade=wOverlay(C,'background:radial-gradient(ellipse at center,transparent 36%,#13051291 100%);pointer-events:none');
      const A=C.aud=mkAud();
      if(A){
        aPad(A,[55,82,116],0,5.4,.045,'sawtooth',850);
        aTone(A,1480,.83,.62,'sine',.12,780);
        for(let i=0;i<12;i++)aNoise(A,2.8+i*.127,.093,.06,4800,2600,'bandpass');
        aTone(A,94,5.4,.64,'sine',.42,39);
        aNoise(A,6.66,.32,.28,780,100,'lowpass');
        aPad(A,[65,98,138],7.2,2.95,.065,'sawtooth',1450);
        for(let i=0;i<24;i++)aNoise(A,8.76+i*.057,.065,.093,4500,1500,'highpass');
        aNoise(A,10.15,1.3,.44,6400,170,'lowpass');
        aTone(A,106,10.15,1.65,'sine',.46,24);
        aTone(A,988,12.65,1.8,'sine',.065);
        aPad(A,[49,73.42,98],12.53,3.72,.055,'triangle',750);
        aNoise(A,12.56,1.02,.09,2300,380,'bandpass');
        aTone(A,196,14.4,1.73,'sine',.065,98);
        aTone(A,230,orchardStart+1.18,.17,'triangle',.35,61);
        for(let i=0;i<5;i++)aNoise(A,orchardStart+3.66+i*.047,.09,.18,5800,1000,'highpass');
        aTone(A,82,orchardStart+5.03,1.9,'sine',.28,41);
      }
      wCam(C,t=>{
        const fit=Math.max(1,1.18/CAM.aspect);
        if(t<2.4){
          const k=cl(t/.83,0,1),lift=fade(t,1.55,.78),follow=1-k*k;
          return [1.31,.69+2.98*follow+.92*lift,2.92*fit+.45*follow,.36,.77+4.72*follow+.52*lift,.4,46,1];
        }
        if(t<5.35){
          const d=(1.18-.44*fade(t,2.42,1.98))*fit;
          return [.21,1.19+d,.11,.218,1.19,-.047,39,1];
        }
        if(t<7.2){
          const f=fade(t,6.04,.71);
          return [1.65,1.49+.65*f,3.4*fit+.38*f,.25-.4*f,1.12-.84*f,.36-.58*f,43,1];
        }
        if(t<12.55){
          const p=C.goal.position,k=fade(t,7.2,1.13),zoom=fade(t,8.75,1.39);
          return [p.x+.66*(1-k),p.y-3.55*(1-k),p.z+(7.2-.98*zoom)*fit,p.x,p.y-3.62*(1-k)-.33,p.z,49,1];
        }
        if(t<orchardStart){
          const slide=fade(t,12.55,3.32),push=fade(t,13.39,2.61);
          return [-1.16+2.24*slide,1.19+1.26*push,(4.66-2.85*push)*fit,
            .06+.72*push,1.49+1.04*push,-.08,41-5*push,1];
        }
        const u=t-orchardStart,p=C.apple.position,k=fade(u,1.85,1.55),z=fade(u,4.2,1.39);
        const x=lp(.15,p.x,z),y=32+lp(1.19-.41*k,p.y+.013,z);
        const drift=fade(u,5.4,1.85);
        return [x+(.93+.19*k)*(1-z)+z*(.033-.044*drift),y+.21*(1-z)+.021*z,
          lp((3.95-2.28*k)*fit,p.z+.093+(.429-.048*drift)*Math.max(1,1.23/CAM.aspect),z),
          x,y,(p.z+.076)*z,lp(45,27,z),1];
      });
    },
    tick(C){
      const t=C.t;
      const blackout=fade(t,orchardStart-.24,.24)*(1-fade(t,orchardStart,.23))+fade(t,C.dur-.39,.38);
      if(C.blackout!==blackout){
        C.blackout=blackout;
        C.shade.style.backgroundColor='rgba(6,2,9,'+blackout+')';
      }
      C.shade.style.opacity=t<orchardStart?1:.5+.5*blackout;
      C.goal.visible=t>=7.2&&t<12.55;
      C.grove.visible=t>=orchardStart;
      C.stage.visible=t<orchardStart&&!C.goal.visible;
      if(C.grove.visible){
        if(C.writer.g.parent!==C.grove){
          C.grove.add(C.writer.g);
          C.writer.g.visible=true;
          C.writer.g.position.set(0,0,0);C.writer.g.rotation.set(0,0,0);
        }
        eat(C,t-orchardStart);return;
      }
      if(C.goal.visible)eruption(C,t);
      else story(C,t);
    }
  };
})();

// ---------- 📉 lower Firebase usage ----------
// 1 · profile cards on the VS screen: read each profile at most once every 5 minutes (bot games used to read yours every single game)
{const _vd=vsData,VC={};vsData=async function(u){const c=VC[u];if(c&&Date.now()-c.t<300000)return c.v;const v=await _vd(u);if(v&&Object.keys(v).length)VC[u]={t:Date.now(),v};return v}}
// 2 · finding someone's online match: ask the small "live" pointer first instead of downloading every match
{const _mo=matchOf;matchOf=async function(t){try{const l=(await rtdb.ref('live/'+t).once('value')).val();if(l&&l.m){const id=String(l.m).split('/').pop(),p=(await rtdb.ref('matches/'+id+'/players').once('value')).val();
  if(p&&(p.host===t||p.guest===t))return{id,host:p.host,guest:p.guest}}}catch(e){}return _mo(t)}}
// 3 · leaderboard entry: only re-send it when something actually changed
{const _lp=lbxPush;let last='',lastT=0;lbxPush=function(){try{const R0=myRk(),s=JSON.stringify([prof&&prof.name,Math.round(R0.e),R0.w,R0.l,(ECO.st2&&ECO.st2.steals)||0]);if(s===last&&Date.now()-lastT<3600000)return;last=s;lastT=Date.now()}catch(e){}return _lp()}}
// 4 · a tab left in the background for 3 minutes (not in a game or the queue) disconnects from the database; it reconnects the moment you come back
{let hT=0,off=false;const goOff=()=>{if(!rtdb||!document.hidden||running||inQ||NET||JN||SPEC)return;try{rtdb.goOffline();off=true}catch(e){}},
  goOn=()=>{if(!off||!rtdb)return;off=false;try{rtdb.goOnline()}catch(e){}setTimeout(()=>{try{if(uid&&prof){setPresence(running?null:inQ?'queue':'menu');beatPresence()}}catch(e){}},800)};
  document.addEventListener('visibilitychange',()=>{clearTimeout(hT);if(document.hidden)hT=setTimeout(goOff,180000);else goOn()});addEventListener('focus',goOn)}
// 5 · the player sidebar redraws at most twice a second, however busy the presence list is
{const _rs=renderSide;let pend=0,lastR=0;renderSide=function(){const now=performance.now();if(now-lastR>500){lastR=now;return _rs()}if(!pend){pend=1;setTimeout(()=>{pend=0;lastR=performance.now();_rs()},500-(now-lastR))}}}

// ---------- 👑 the "♛ OWNER ♛" title is back above the owner's head (same style and font as always), over the glowing name ----------
ownLabel=function(name){const cv=document.createElement('canvas');cv.width=512;cv.height=248;const g=cv.getContext('2d');g.textAlign='center';g.textBaseline='middle';
  g.save();g.translate(256,52);g.scale(1.21,1.21);g.translate(-160,-34);try{TSTY.t_owner(g)}catch(e){}g.restore();
  g.font='900 58px Impact,system-ui,sans-serif';const gr=g.createLinearGradient(0,158,0,218);gr.addColorStop(0,'#fff6b0');gr.addColorStop(.5,'#ffc23a');gr.addColorStop(1,'#ff7a00');
  for(const b of[40,22,10]){g.shadowColor='#ffb000';g.shadowBlur=b;g.fillStyle=gr;g.fillText('👑 '+name,256,188)}g.shadowBlur=0;g.lineWidth=5;g.strokeStyle='#3a1a00';g.strokeText('👑 '+name,256,188);g.fillStyle=gr;g.fillText('👑 '+name,256,188);
  const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,depthTest:false,fog:false,toneMapped:false}));const sy=.78*248/160;
  s.scale.set(2.5,sy,1);s.position.set(0,2.62+(sy-.78)/2,0);s.renderOrder=10;s.userData.sy=sy;return s};
{const _pb=poseBody;poseBody=function(q,dt,o){_pb(q,dt,o);if(q&&q._own&&q.lab&&q.lab.visible&&q.lab!==q._olab)q.lab.visible=false}}

// ---------- 📈 owner can change anyone's ELO: /setelo <user> <elo>, /addelo <user> <±n>, or the ✏️ button on their profile ----------
const ELOMIN=100,ELOMAX=5000,eloClamp=v=>Math.max(ELOMIN,Math.min(ELOMAX,Math.round(+v||0)));
{const _rg=recvGift;recvGift=function(g){try{if(g&&typeof g.elo==='number'&&!(g.i&&(ECO.gs||[]).includes(g.i))){const R0=myRk(),v=eloClamp(g.elo);R0.e=v;R0.pk=Math.max(R0.pk||0,v);ecoSave(1);try{lbxPush();lbxmPush()}catch(e){}
    const rk=rankOf(myRk().e);setTimeout(()=>toast('📈 The owner set your ELO to '+Math.round(myRk().e)+' ('+rk[3]+' '+rk[1]+')'),300)}}catch(e){}return _rg(g)}}
async function eloOf(t){try{const v=(await withTO(rtdb.ref('lbx/'+t).once('value'),8000,'Reading ELO')).val();return v&&+v.e?+v.e:1000}catch(e){return 1000}}
async function eloSet(t,v,nm){v=eloClamp(v);if(t===uid){const R0=myRk();R0.e=v;R0.pk=Math.max(R0.pk||0,v);ecoSave(1);lbxPush();return Math.round(myRk().e)}
  const gid=Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  await withTO(rtdb.ref('gifts/'+t).push({m:JSON.stringify({i:gid,elo:v}),t:TS()}),10000,'Sending');
  const r=rtdb.ref('lbx/'+t);try{const cur=(await r.once('value')).val();if(cur)await r.update({e:v,t:TS()});else{const d=DIR[t]||{};await r.set({n:String(d.n||nm||'Player').slice(0,20),i:+d.i||0,e:v,rw:0,rl:0,s:0,t:TS()})}}catch(e){console.warn('lbx',e)}
  try{const k=mkey(new Date()),m=rtdb.ref('lbxm/'+k+'/'+t);if((await m.once('value')).exists())await m.update({e:v,t:TS()})}catch(e){}
  return v}
{const _rc=runCmd;runCmd=async function(line){const w=String(line||'').trim().replace(/^\//,'').split(/\s+/),c=(w[0]||'').toLowerCase();
  if(c==='setelo'||c==='addelo'){if(!isOwner())throw new Error('Owner only');const who=w[1],n=+w[2];if(!who||!isFinite(n))throw new Error('Usage: /'+c+' <user|#id|me> <'+(c==='setelo'?'elo':'±amount')+'>');
    const t=who.toLowerCase()==='me'?uid:await findUid(who);const v=c==='setelo'?n:(await eloOf(t))+n,got=await eloSet(t,v,who),rk=rankOf(got);
    conLog('📈 '+(t===uid?'Your':who+'’s')+' ELO is now '+got+' ('+rk[3]+' '+rk[1]+')'+(t===uid?'':' · instant if they are online, otherwise when they log in'));return true}
  return _rc(line)}}
HELP.push('/setelo <user|#id|me> <elo>   /addelo <user|#id> <±n>   (owner: change someone’s ranked ELO; also the ✏️ button on their profile)');
{const _rp=renderProfile;renderProfile=function(u,d,me,st){_rp(u,d,me,st);try{if(!isOwner()||!u)return;const host=$('pfs');if(!host)return;const add=()=>{if(host.querySelector('.eloed'))return;const b=document.createElement('button');b.className='eloed';b.textContent='✏️ ELO';b.title='Change this player’s ELO';
    b.onclick=async()=>{const cur=u===uid?Math.round(myRk().e):await eloOf(u),v=prompt('New ELO for '+((d&&d.name)||'this player')+' (100 to 5000):',cur);if(v===null||v.trim()==='')return;if(!isFinite(+v))return toast('Enter a number');
      try{const got=await eloSet(u,+v,d&&d.name),rk=rankOf(got);toast('ELO set to '+got);host.innerHTML=rkChip(got,0,0);add();conLog&&conLog('📈 '+((d&&d.name)||u)+'’s ELO is now '+got+' ('+rk[1]+')')}catch(e){toast('Could not change ELO: '+(e.message||e))}};host.append(b)};
    add();new MutationObserver(()=>add()).observe(host,{childList:true})}catch(e){}}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`.eloed{width:auto!important;margin-left:8px;padding:3px 10px!important;font-size:11px!important;border-radius:999px!important;background:#ffffff14!important;box-shadow:none!important;border:1px solid #ffffff33!important;vertical-align:middle}`}));


// ---------- ✨ UI revamp: one polished look across every screen ----------
{const m=$('menu');const ic={online:'🌐',bot:'🤖'};for(const id in ic){const b=$(id);if(b&&!b.querySelector('.pbi'))b.insertAdjacentHTML('afterbegin','<i class="pbi">'+ic[id]+'</i>')}
  const AC={newsb:'#ff6a3d',dmb:'#3d9bff',sugb:'#ffd23a',tourb:'#ffb000',bldb:'#3dffb0',testb:'#3dff7a',wb:'#ff4fd8',qb:'#ffd23a',invb:'#ff8a3d',avb:'#b07aff',lbb:'#ffc23a',stats:'#3dc8ff',pfb2:'#7a9cff',opts:'#9aa4b8',conb:'#ff3a5a',out:'#ff5a5a'};
  for(const id in AC){const b=$(id);if(b){b.classList.add('mtile');b.style.setProperty('--ac',AC[id])}}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
:root{--ui-bg1:#0b0918;--ui-bg2:#160f2e;--ui-card:rgba(24,18,44,.82);--ui-card2:rgba(12,9,24,.9);--ui-line:#ffffff1c;--ui-acc:#ff7a2a;--ui-acc2:#ff3d6e;--ui-cool:#7a5cff;--ui-txt:#f3eefc;--ui-mute:#a59fbc}
.screen{background:
  radial-gradient(60% 45% at 20% -5%,#ff7a2a26,transparent 70%),
  radial-gradient(55% 45% at 85% -10%,#7a5cff33,transparent 70%),
  radial-gradient(80% 60% at 50% 115%,#ff3d6e1f,transparent 70%),
  linear-gradient(180deg,var(--ui-bg2),var(--ui-bg1) 60%)}
.screen::after{content:'';position:fixed;inset:0;pointer-events:none;z-index:0;
  background:radial-gradient(circle at 50% 50%,transparent 0 22vmin,#ffffff05 22vmin calc(22vmin + 2px),transparent calc(22vmin + 2px)),linear-gradient(90deg,transparent calc(50% - 1px),#ffffff05 calc(50% - 1px) calc(50% + 1px),transparent calc(50% + 1px));opacity:.9}
.screen>*{position:relative;z-index:1}
.screen>.card{background:linear-gradient(180deg,var(--ui-card),var(--ui-card2)) padding-box,linear-gradient(150deg,#ff9a5a70,#ffffff10 28%,#ffffff08 60%,#8a6aff66) border-box;
  border:1.5px solid transparent;border-radius:26px;box-shadow:0 40px 90px #000b,0 2px 0 #ffffff12 inset,0 0 0 1px #0006;backdrop-filter:blur(16px) saturate(1.2);-webkit-backdrop-filter:blur(16px) saturate(1.2)}
.screen>.card>h1{font-family:'Bebas Neue',Impact,system-ui,sans-serif;font-weight:400;letter-spacing:5px;line-height:1;font-size:clamp(34px,4.4vw,56px);
  background:linear-gradient(180deg,#ffffff 15%,#ffd7b8 60%,#ff9a5a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 18px #ff7a2a40);padding-bottom:6px;position:relative}
.screen>.card>h1::after{content:'';display:block;width:64px;height:4px;margin:10px auto 0;border-radius:4px;background:linear-gradient(90deg,var(--ui-acc),var(--ui-acc2));box-shadow:0 0 14px #ff6a3d88}
.sub{color:var(--ui-mute)}.help{color:#8e88a6}
button{font-family:'Oswald',system-ui,sans-serif;letter-spacing:1.5px;text-transform:uppercase;border-radius:14px;
  background:linear-gradient(180deg,#ff9b4d,#f2701f 55%,#e2561b);box-shadow:0 5px 0 #9c3a10,0 12px 26px #ff6a1a33,inset 0 1px 0 #ffffff55;transition:transform .12s,box-shadow .12s,filter .15s,background .15s}
button:hover{filter:brightness(1.08) saturate(1.05);transform:translateY(-1px)}
button:active{transform:translateY(3px);box-shadow:0 2px 0 #9c3a10,0 6px 14px #ff6a1a33,inset 0 1px 0 #ffffff44}
button:focus-visible{outline:2px solid #ffd7b8;outline-offset:3px}
button.ghost{background:#ffffff0a;border:1px solid var(--ui-line);color:#e6e0f5;box-shadow:inset 0 1px 0 #ffffff12}
button.ghost:hover{background:#ffffff16}
button:disabled{filter:saturate(.35);opacity:.55;cursor:not-allowed;transform:none}
input,textarea,select{background:#0a0816cc;border:1px solid var(--ui-line);border-radius:12px;color:var(--ui-txt);transition:border-color .15s,box-shadow .15s}
input:focus,textarea:focus,select:focus{border-color:#ff9a5a;box-shadow:0 0 0 3px #ff7a2a33;outline:none}
*{scrollbar-width:thin;scrollbar-color:#ffffff30 transparent}::-webkit-scrollbar{width:8px;height:8px}::-webkit-scrollbar-thumb{background:#ffffff28;border-radius:8px}::-webkit-scrollbar-track{background:transparent}
.seg{background:#0a0816b0;border:1px solid var(--ui-line);border-radius:14px;padding:4px;gap:4px!important;box-shadow:inset 0 2px 8px #0008}
.seg button{border:0!important;border-radius:10px;background:transparent!important;color:#b9b2cf!important;box-shadow:none!important;font-size:12px;letter-spacing:2px;padding:9px 0!important}
.seg button:hover{background:#ffffff0d!important;color:#fff!important;transform:none}
.seg button.on{background:linear-gradient(180deg,#ff9b4d,#ef6a1d)!important;color:#fff!important;box-shadow:0 4px 14px #ff6a1a55,inset 0 1px 0 #ffffff55!important}
#lbt button,.tabs button,#settings .tabs button{border-radius:12px}
#toast{background:linear-gradient(180deg,#221a3cf2,#120d24f2)!important;border:1px solid #ff9a5a88!important;border-radius:14px!important;box-shadow:0 14px 40px #000a,0 0 24px #ff7a2a33!important;font-family:'Oswald',system-ui,sans-serif!important;letter-spacing:1px}
/* main menu */
#menu .card>h1{font-size:clamp(46px,6.2vw,76px)!important;letter-spacing:8px!important;background:linear-gradient(100deg,#fff 0%,#ffe0b0 22%,#ff9a3d 45%,#fff 52%,#ff6a8a 70%,#ffd7b8 100%)!important;background-size:220% 100%!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;animation:uiShine 7s linear infinite}
@keyframes uiShine{to{background-position:220% 0}}
#menu .card>#mcoin{justify-self:center;display:inline-flex;align-items:center;gap:6px;padding:5px 16px;border-radius:999px;background:#ffd23a14;border:1px solid #ffd23a44;color:#ffe08a;font-weight:800;box-shadow:inset 0 1px 0 #ffffff14}
#menu .card>#online,#menu .card>#bot{position:relative;overflow:hidden;font-size:18px!important;letter-spacing:3px!important;padding:20px 12px!important;border-radius:16px!important}
#menu .card>#online{background:linear-gradient(180deg,#ff9b4d,#f2701f 55%,#d94e16)!important}
#menu .card>#bot{background:linear-gradient(180deg,#8f7bff,#6a4cf0 55%,#5236c8)!important;box-shadow:0 5px 0 #2f1d82,0 12px 26px #6a4cf044,inset 0 1px 0 #ffffff55!important}
#menu .card>#rankb{border-radius:16px!important;position:relative;overflow:hidden}
.pbi{font-style:normal;margin-right:10px;font-size:1.1em;filter:drop-shadow(0 2px 4px #0006)}
#menu .card>#online::after,#menu .card>#bot::after,#menu .card>#rankb::after{content:'';position:absolute;top:0;bottom:0;left:-60%;width:40%;background:linear-gradient(100deg,transparent,#ffffff40,transparent);transform:skewX(-20deg);animation:uiSweep 4.5s ease-in-out infinite;pointer-events:none}
#menu .card>#bot::after{animation-delay:1.5s}#menu .card>#rankb::after{animation-delay:3s}
@keyframes uiSweep{0%,70%{left:-60%}100%{left:130%}}
#menu .card>.mtile{background:linear-gradient(180deg,#ffffff0f,#ffffff05)!important;border:1px solid var(--ui-line)!important;border-radius:16px!important;box-shadow:inset 0 1px 0 #ffffff14,0 6px 18px #0005!important;color:#ece6fa!important;font-family:'Oswald',system-ui,sans-serif!important;font-weight:600!important;letter-spacing:1.5px!important;gap:7px!important;transition:transform .15s,border-color .15s,box-shadow .15s,background .15s!important}
#menu .card>.mtile::before{display:grid;place-items:center;width:42px;height:42px;border-radius:13px;font-size:22px!important;line-height:1;background:radial-gradient(circle at 30% 25%,#ffffff40,transparent 55%),linear-gradient(160deg,var(--ac),color-mix(in srgb,var(--ac) 45%,#140c2a));box-shadow:0 6px 16px color-mix(in srgb,var(--ac) 40%,transparent),inset 0 1px 0 #ffffff55}
#menu .card>.mtile:hover{transform:translateY(-3px)!important;border-color:color-mix(in srgb,var(--ac) 70%,#fff 0%)!important;background:linear-gradient(180deg,color-mix(in srgb,var(--ac) 16%,transparent),#ffffff06)!important;box-shadow:0 12px 26px #0007,0 0 0 1px color-mix(in srgb,var(--ac) 50%,transparent),0 0 24px color-mix(in srgb,var(--ac) 30%,transparent)!important;filter:none}
#menu .card>.mtile:active{transform:translateY(0)!important}
#menu .card>#out.mtile{color:#ffb0b0!important}
/* stat & profile panels pick up the same depth */
#statp .card [class*=stc],#pf .card>div{border-radius:18px}
`}));

// ---------- 💾 progress can't be wiped by a restart (school Chromebooks clear browser storage when they restart) ----------
// Before: an empty browser started from zero, a save fired before your online copy loaded, and that save overwrote your account.
// Now: nothing is written online until your account has loaded, every field is restored, and a second backup copy is kept.
let ECOX={ready:false,fresh:true,t0:0,pend:0};
const ECO_F=['eq','cust','av','wh','tmp','qs','rk','mh','wx','bld','bx','tc','adm','st2ts','nmc','avoid','dk','frc','gx','cx','crx'];
// the old loader only copied the fields it knew about, so newer things (dunks, blocks, daily ice…) were dropped on every reload
{const _el=ecoLoad;ecoLoad=function(){let had=null;try{had=JSON.parse(localStorage.getItem(ek())||'null')}catch(e){}const r=_el.apply(this,arguments);
  try{if(had&&typeof had==='object')ECO_F.forEach(k=>{if(ECO[k]==null&&had[k]!=null)ECO[k]=had[k]})}catch(e){}ECOX={ready:false,fresh:!had,t0:had?(ECO.t||0):0,pend:0};return r}}
function ecoClean(){const o={};for(const k in ECO)if(k[0]!=='_'&&ECO[k]!==undefined&&typeof ECO[k]!=='function')o[k]=ECO[k];return o}
function ecoMerge(r,auth){if(!r||typeof r!=='object')return;
  if(Array.isArray(r.own))ECO.own=[...new Set([...ECO.own,...r.own.filter(x=>typeof x==='string')])];
  if(auth){ECO_F.forEach(k=>{if(r[k]!==undefined&&r[k]!==null)ECO[k]=r[k]});if(typeof r.coins==='number')ECO.coins=Math.max(0,Math.floor(r.coins));if(r.gat)ECO.gat=Math.max(ECO.gat||0,r.gat)}
  else ECO_F.forEach(k=>{if(ECO[k]==null&&r[k]!=null)ECO[k]=r[k]});// older copy: only fills in what's missing
  if(r.adm&&r.adm>(ECO.adm||0)&&typeof r.coins==='number'){ECO.coins=r.coins;ECO.adm=r.adm}
  if(r.st2&&typeof r.st2==='object'){ECO.st2=ECO.st2||{};for(const k in r.st2)ECO.st2[k]=Math.max(ECO.st2[k]||0,r.st2[k]||0)}
  if(r.st2set&&(r.st2ts||0)>(ECO.st2ts||0)){ECO.st2=ECO.st2||{};for(const k in r.st2set)ECO.st2[k]=r.st2set[k];ECO.st2ts=r.st2ts}
  if(Array.isArray(r.gs))ECO.gs=[...new Set([...(ECO.gs||[]),...r.gs])].slice(-300);
  if(Array.isArray(r.gifts)){ECO.gs=ECO.gs||[];r.gifts.forEach(g=>{if(g&&g.i&&!ECO.gs.includes(g.i)){ECO.gs.push(g.i);ECO.coins+=(+g.a)||0;if(g.s&&ST2K.includes(g.s)){ECO.st2=ECO.st2||{};ECO.st2[g.s]=Math.max(0,Math.floor(+g.v)||0)}if(ECO.gs.length>300)ECO.gs.shift()}})}}
ecoPull=async function(){if(!prof||!uid)return;const me=uid;let fs=null,rb=null,ok=0;
  try{if(db){const s=await withTO(db.doc('inventory/'+uid).get(),12000,'Loading your items');ok++;if(s.exists)fs=s.data()}}catch(e){console.warn('inventory',e)}
  try{if(rtdb){const v=(await withTO(rtdb.ref('inv/'+uid).once('value'),10000,'Loading your backup')).val();ok++;if(v&&v.j){try{rb=JSON.parse(v.j);rb.t=rb.t||v.t}catch(e){}ECOX.set=v.s||'';ECOX.keys=v.k||''}}}catch(e){console.warn('backup',e)}
  if(me!==uid)return;
  if(!ok){ECOX.tries=(ECOX.tries||0)+1;if(ECOX.tries===1)toast('Could not reach your saved progress yet. Retrying, nothing will be overwritten.');setTimeout(()=>{if(me===uid&&!ECOX.ready)ecoPull()},Math.min(60000,12000*ECOX.tries));return}
  const lt=ECOX.fresh?-1:ECOX.t0,src=[fs,rb].filter(Boolean).sort((a,b)=>(b.t||0)-(a.t||0));src.forEach((r,i)=>ecoMerge(r,i===0&&(r.t||0)>lt));
  try{if(ECOX.set&&!localStorage.getItem('hoops.settings')){localStorage.setItem('hoops.settings',ECOX.set);set=loadSet();try{syncDiff()}catch(e){}}if(ECOX.keys&&!localStorage.getItem('hoops.admkeys'))localStorage.setItem('hoops.admkeys',ECOX.keys)}catch(e){}
  if(prof.id===1){ECO.coins=99999999999;ECO.own=[...new Set([...ECO.own,...[].concat(...Object.values(CATS).map(c=>Object.keys(c)))])]}
  ECOX.ready=true;autoUnlock();ecoSave(2);$('cn').textContent=ECO.coins;applySkin();try{if(typeof bldApply==='function')bldApply()}catch(e){}};
{const _es=ecoSave;ecoSave=function(now){if(!ECOX.ready&&prof&&uid){if(!ECOX.fresh){ECO.t=Date.now();try{localStorage.setItem(ek(),JSON.stringify(ECO))}catch(e){}}ECOX.pend=1;return}_es(now);ecoBackup(now===2)}}
function ecoBackup(force){if(!rtdb||!uid||!prof||prof.pending||!ECOX.ready)return;if(!force&&Date.now()-(ecoBackup.last||0)<30000){clearTimeout(ecoBackup.tm);ecoBackup.tm=setTimeout(()=>ecoBackup(true),30000);return}
  ecoBackup.last=Date.now();clearTimeout(ecoBackup.tm);let s='',k='';try{s=localStorage.getItem('hoops.settings')||'';k=localStorage.getItem('hoops.admkeys')||''}catch(e){}
  const j=JSON.stringify(ecoClean());if(j.length>90000)return;rtdb.ref('inv/'+uid).set({j,t:TS(),s:s.slice(0,8000),k:k.slice(0,4000)}).catch(e=>console.warn('backup',e))}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ECOX.ready)try{ecoSave(2)}catch(e){}});
;

// ---------- ✏️ change your name once a week · owner: /rename, /namereset ----------
// Logging in still works with the new name: old and new names point to the same account.
const NMKEY=n=>String(n||'').toLowerCase().replace(/[^a-z0-9]/g,''),NMWEEK=7*864e5;
function nameLeft(){const t=(ECO.nmc&&ECO.nmc.t)||0;return isOwner()?0:Math.max(0,t+NMWEEK-Date.now())}
async function nameFree(n,me){n=String(n||'').trim();if(!/^[A-Za-z0-9_.\- ]{3,16}$/.test(n)||!/[a-z0-9]/i.test(n))throw new Error('Use 3 to 16 letters, numbers, spaces, _ . or -');
  if(await nameBanned(n))throw new Error('That name is not allowed');const k=NMKEY(n);
  for(const u in DIR){if(u!==me&&NMKEY(DIR[u].n)===k)throw new Error('That name is taken')}
  try{const a=(await withTO(rtdb.ref('alias/'+k).once('value'),8000,'Checking name')).val();if(a&&a.u!==me)throw new Error('That name is taken')}catch(e){if(/taken/.test(e.message))throw e}
  try{const q=await withTO(db.collection('profiles').where('name','==',n).limit(1).get(),8000,'Checking name');if(!q.empty&&q.docs[0].id!==me)throw new Error('That name is taken')}catch(e){if(/taken/.test(e.message))throw e}
  return n}
async function nameApply(t,n,old,ln,self){const k=NMKEY(n),lk=NMKEY(ln||old),a={l:lk,u:t,t:TS()};
  await withTO(rtdb.ref('alias/'+k).set(a),10000,'Saving name');if(NMKEY(old)!==k)await rtdb.ref('alias/'+NMKEY(old)).set(a).catch(()=>{});
  await withTO(db.doc('users/'+t).update(Object.assign({name:n,ln:lk},self?{nt:firebase.firestore.FieldValue.serverTimestamp()}:{})),12000,'Saving name');
  await Promise.all([db.doc('profiles/'+t).set({name:n},{merge:true}).catch(e=>console.warn('profile name',e)),db.doc('leaderboard/'+t).set({name:n},{merge:true}).catch(()=>{}),
    rtdb.ref('dir/'+t+'/n').set(n).catch(()=>{}),rtdb.ref('lbx/'+t).once('value').then(s=>s.exists()?rtdb.ref('lbx/'+t).update({n,t:TS()}):0).catch(()=>{})]);
  if(DIR[t])DIR[t].n=n;NAMES[t]=n}
async function renameSelf(n){if(!prof||!uid)throw new Error('Log in first');const left=nameLeft();if(left)throw new Error('You can change your name again in '+fmtLeft(left));
  n=await nameFree(n,uid);const old=prof.name;let ln=prof.ln;if(!ln){try{const s=await db.doc('users/'+uid).get();ln=(s.data()||{}).ln}catch(e){}}ln=ln||(auth.currentUser&&auth.currentUser.email||'').split('@')[0]||NMKEY(old);
  await nameApply(uid,n,old,ln,true);prof.name=n;prof.ln=NMKEY(ln);ECO.nmc={t:Date.now()};ecoSave(1);
  try{localStorage.setItem('hoops.nm',n);const c=localStorage.getItem('hoops.prof.'+uid);if(c){const o=JSON.parse(c);o.name=n;o.ln=prof.ln;localStorage.setItem('hoops.prof.'+uid,JSON.stringify(o))}}catch(e){}
  $('who').textContent='#'+prof.id+'  '+n;try{setPresence(running?null:'menu')}catch(e){}return n}
function fmtLeft(ms){const H=Math.ceil(ms/36e5),d=Math.floor(H/24),h=H%24;return d?d+'d'+(h?' '+h+'h':''):h+'h'}
// logging in: try the name as typed; if that fails, follow a renamed account's alias
{const b=$('login');b.onclick=async()=>{const nm=$('u').value,pw=$('p').value;$('err').textContent='';try{if(await nameBanned(nm)){banScreen();return}await auth.signInWithEmailAndPassword(em(nm),pw)}
  catch(e){let done=false;try{if(rtdb&&/user-not-found|invalid-credential|wrong-password|invalid-login/.test(e.code||'')){const a=(await withTO(rtdb.ref('alias/'+NMKEY(nm)).once('value'),8000,'Looking up')).val();
      if(a&&a.l&&a.l!==NMKEY(nm)){await auth.signInWithEmailAndPassword(a.l+'@54hoops.app',pw);done=true}}}catch(e2){console.warn(e2)}if(!done){console.error(e);$('err').textContent=msg(e)}}}}
// signing up can't take a name someone else renamed to
{const _rr=register;register=async function(n,p){try{if(rtdb){const a=(await withTO(rtdb.ref('alias/'+NMKEY(n)).once('value'),6000,'Checking name')).val();if(a&&a.l&&a.l!==NMKEY(n))throw{code:'auth/email-already-in-use'}}}catch(e){if(e&&e.code==='auth/email-already-in-use')throw e}return _rr.apply(this,arguments)}}
// gifts: the owner renamed you / gave you a name-change reset
{const _rg=recvGift;recvGift=function(g){try{if(g&&!(g.i&&(ECO.gs||[]).includes(g.i))){
    if(typeof g.rn==='string'&&prof){prof.name=g.rn;$('who').textContent='#'+prof.id+'  '+g.rn;try{localStorage.setItem('hoops.nm',g.rn);localStorage.removeItem('hoops.prof.'+uid)}catch(e){}setTimeout(()=>toast('✏️ The owner changed your name to '+g.rn),300)}
    if(g.nmr){ECO.nmc={t:0};ecoSave(1);setTimeout(()=>toast('✏️ You can change your name again now'),300)}}}catch(e){}return _rg(g)}}
async function ownerRename(t,n){if(!isOwner())throw new Error('Owner only');const s=await withTO(db.doc('users/'+t).get(),10000,'Reading player');if(!s.exists)throw new Error('No such player');const d=s.data(),old=d.name;
  n=await nameFree(n,t);await nameApply(t,n,old,d.ln||NMKEY(old));
  await rtdb.ref('gifts/'+t).push({m:JSON.stringify({i:Date.now().toString(36)+'rn',rn:n}),t:TS()}).catch(()=>{});return{old,n}}
async function ownerNameReset(t){if(!isOwner())throw new Error('Owner only');await db.doc('users/'+t).update({nt:firebase.firestore.FieldValue.delete()}).catch(e=>console.warn('name reset',e));await withTO(rtdb.ref('gifts/'+t).push({m:JSON.stringify({i:Date.now().toString(36)+'nr',nmr:1}),t:TS()}),10000,'Sending')}
{const _rc=runCmd;runCmd=async function(line){const w=String(line||'').trim().replace(/^\//,'').split(/\s+/),c=(w[0]||'').toLowerCase();
  if(c==='rename'){if(!w[1]||!w[2])throw new Error('Usage: /rename <user|#id> <new name>');const t=await findUid(w[1]),r=await ownerRename(t,w.slice(2).join(' '));conLog('✏️ '+r.old+' is now '+r.n+' (they can log in with either name)');return true}
  if(c==='namereset'){if(!w[1])throw new Error('Usage: /namereset <user|#id>');const t=await findUid(w[1]);await ownerNameReset(t);conLog('✏️ '+w[1]+' can change their name again');return true}
  return _rc(line)}}
HELP.push('/rename <user|#id> <new name>   /namereset <user|#id>   (owner: change someone’s name, or let them change theirs again before the week is up)');
// buttons on profiles: your own (Change name) and, for the owner, anyone's (Rename / Reset)
{const _rp=renderProfile;renderProfile=function(u,d,me,st){_rp(u,d,me,st);try{const box=$('pfbox')||document.querySelector('#pf .card');if(!box)return;box.querySelectorAll('.nmbar').forEach(x=>x.remove());
    const bar=document.createElement('div');bar.className='nmbar';
    if(u===uid){const left=nameLeft();bar.innerHTML='<button class="ghost nmb">✏️ Change name</button><small>'+(left?'Next change in '+fmtLeft(left):'You can change it once a week')+'</small>';
      bar.querySelector('button').onclick=async()=>{const left2=nameLeft();if(left2)return toast('You can change your name again in '+fmtLeft(left2));const n=prompt('New name (3 to 16 characters). You can change it once a week:',prof.name);if(!n||!n.trim())return;
        try{const got=await renameSelf(n);toast('Your name is now '+got+'. You can log in with your old or new name.');openProfile(uid)}catch(e){toast(e.message||String(e))}}}
    else if(isOwner()){bar.innerHTML='<button class="ghost nmb">✏️ Rename</button><button class="ghost nmb">⟳ Name reset</button>';const[b1,b2]=bar.querySelectorAll('button');
      b1.onclick=async()=>{const n=prompt('New name for '+((d&&d.name)||'this player')+':',(d&&d.name)||'');if(!n||!n.trim())return;try{const r=await ownerRename(u,n);toast(r.old+' is now '+r.n);openProfile(u)}catch(e){toast(e.message||String(e))}};
      b2.onclick=async()=>{try{await ownerNameReset(u);toast('They can change their name again')}catch(e){toast(e.message||String(e))}}}
    else return;const h=box.querySelector('#pfhead')||box.firstElementChild;h.insertAdjacentElement('afterend',bar)}catch(e){console.warn('name bar',e)}}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`.nmbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center}.nmbar small{color:#a59fbc}.nmb{width:auto!important;padding:7px 14px!important;font-size:12px!important}`}));

// bans also cover a renamed player's login name
function banLn(t,d){if(!db)return;db.doc('users/'+t).get().then(s=>{const l=s.exists&&s.data().ln;if(!l)return;const r=db.doc('bans/'+l+'@54hoops.app');return d?r.set(d):r.delete()}).catch(()=>{})}
;

// ---------- 🚩 Reports & complaints ----------
document.body.insertAdjacentHTML('beforeend',`<div id="reps" class="screen hide"><div class="card wide repc"><h1>🚩 Report</h1>
<p class="sub">Report a cheater, someone being rude, a bug, or anything you want to complain about. Only the owner and admins can read these.</p>
<div class="seg" id="rpty"><button data-t="cheat" class="on">Cheating</button><button data-t="abuse">Rude / bullying</button><button data-t="bug">Bug</button><button data-t="complaint">Complaint</button><button data-t="other">Other</button></div>
<input id="rpwho" maxlength="20" placeholder="Player's name or #id (optional)"><textarea id="rpx" maxlength="600" rows="4" placeholder="What happened? (when, which game, anything that helps)"></textarea>
<button id="rpsend">Send report</button><p class="help" id="rpst"></p>
<div id="rpadm" class="hide"><h3 class="rph">📥 Inbox <span id="rpcount"></span></h3><div class="seg" id="rpf"><button data-f="open" class="on">Open</button><button data-f="done">Resolved</button><button data-f="all">All</button></div><div id="rplist"></div></div>
<button id="repback" class="ghost">Back</button></div></div>`);
SCR.push('reps');let RPT='cheat',RPF='open',RPS={};
document.querySelectorAll('#rpty button').forEach(b=>b.onclick=()=>{RPT=b.dataset.t;document.querySelectorAll('#rpty button').forEach(x=>x.classList.toggle('on',x===b))});
document.querySelectorAll('#rpf button').forEach(b=>b.onclick=()=>{RPF=b.dataset.f;document.querySelectorAll('#rpf button').forEach(x=>x.classList.toggle('on',x===b));rpRender()});
['rpwho','rpx'].forEach(i=>$(i).addEventListener('keydown',e=>e.stopPropagation()));
function openRepScr(who){if(!prof)return toast('Log in first');$('rpwho').value=who||'';$('rpx').value='';$('rpst').textContent='';$('rpadm').classList.toggle('hide',!isAdmin());if(isAdmin())rpListen();show('reps')}
$('rpsend').onclick=async()=>{const x=cleanTx($('rpx').value).slice(0,600);if(x.length<5)return toast('Tell us what happened (at least a few words)');const last=+(localStorage.getItem('hoops.repcd')||0);if(!isAdmin()&&Date.now()-last<60000)return toast('Please wait a minute between reports');
  const wn=$('rpwho').value.trim();let who='';if(wn){try{who=await findUid(wn)}catch(e){}}
  try{await withTO(rtdb.ref('reports').push({u:uid,n:String(prof.name).slice(0,20),ty:RPT,w:who,wn:wn.slice(0,20),x,m:(NET&&NET.m)||LASTMATCH||'',t:TS(),st:'open'}),10000,'Sending');
    try{localStorage.setItem('hoops.repcd',Date.now())}catch(e){}$('rpx').value='';$('rpst').textContent='✅ Sent. Thank you, the owner will look at it.';toast('Report sent')}catch(e){toast('Could not send: '+(e.code||e.message))}};
$('repback').onclick=()=>show('menu');
let LASTMATCH='';{const _bn=beginNet;beginNet=function(){try{LASTMATCH=(JN&&JN.m)||''}catch(e){}return _bn.apply(this,arguments)}}
function rpListen(){if(rpListen.on||!rtdb)return;rpListen.on=1;rtdb.ref('reports').limitToLast(100).on('value',s=>{RPS=s.val()||{};rpRender();rpDot()},()=>{rpListen.on=0})}
function rpDot(){const n=Object.values(RPS).filter(r=>r.st==='open').length;$('rpcount').textContent=n?'('+n+' open)':'';const d=$('repb')&&$('repb').querySelector('.nd');if(d)d.classList.toggle('hide',!n||!isAdmin())}
const RPN={cheat:'🎯 Cheating',abuse:'💢 Rude / bullying',bug:'🐞 Bug',complaint:'📣 Complaint',other:'❔ Other'};
function rpRender(){const box=$('rplist');if(!box)return;const ks=Object.keys(RPS).filter(k=>RPF==='all'||RPS[k].st===RPF).sort((a,b)=>(RPS[b].t||0)-(RPS[a].t||0));
  box.innerHTML=ks.length?'':'<p class="help">Nothing here.</p>';
  ks.forEach(k=>{const r=RPS[k],d=document.createElement('div');d.className='rpi '+(r.st||'open');
    d.innerHTML='<div class="rpt"><b>'+(RPN[r.ty]||r.ty)+'</b><small>'+new Date(r.t||0).toLocaleString()+'</small></div><div class="rpm">From '+nameHTML(r.n||'?',r.u)+(r.wn?' · about <a class="rpw">'+esc(r.wn)+'</a>':'')+(r.m?' · match '+esc(String(r.m).slice(-6)):'')+'</div><p>'+esc(r.x||'')+'</p>'+
      '<div class="rpb"><button class="ghost rpdone">'+(r.st==='done'?'↺ Reopen':'✓ Resolve')+'</button>'+(r.w?'<button class="ghost rpprof">Profile</button><button class="ghost rpban">🔨 Ban</button>':'')+'<button class="ghost rpdel">🗑</button></div>';
    d.querySelector('.rpdone').onclick=()=>rtdb.ref('reports/'+k+'/st').set(r.st==='done'?'open':'done');d.querySelector('.rpdel').onclick=()=>{if(confirm('Delete this report?'))rtdb.ref('reports/'+k).remove()};
    const pb=d.querySelector('.rpprof');if(pb)pb.onclick=()=>openProfile(r.w);const bb=d.querySelector('.rpban');if(bb)bb.onclick=async()=>{if(!confirm('Ban '+(r.wn||'this player')+'?'))return;try{await runCmd('/ban '+(DIR[r.w]?'#'+DIR[r.w].i:r.wn));rtdb.ref('reports/'+k+'/st').set('done');toast('Banned')}catch(e){toast(e.message)}};
    const wa=d.querySelector('.rpw');if(wa&&r.w)wa.onclick=()=>openProfile(r.w);box.append(d)})}
// menu tile + profile button + admin notification
$('bldb').insertAdjacentHTML('afterend','<button id="repb">Report<i class="nd hide"></i></button>');$('repb').onclick=()=>openRepScr('');
{const b=$('repb');b.classList.add('mtile');b.style.setProperty('--ac','#ff4a5a')}
{const _lc=listenCmds;listenCmds=function(){_lc();setTimeout(()=>{if(isAdmin())rpListen()},3000)}}
{const _rp=renderProfile;renderProfile=function(u,d,me,st){_rp(u,d,me,st);try{if(!u||u===uid)return;const box=document.querySelector('#pf .card');box.querySelectorAll('.rpbar').forEach(x=>x.remove());const bar=document.createElement('div');bar.className='rpbar';
    const nm=(d&&d.name)||'',left=(ECO.avoid&&ECO.avoid[u])||0;bar.innerHTML='<button class="ghost">🚩 Report</button><button class="ghost avb">'+(left?'🚫 Not matching ('+left+' games left) · undo':'🚫 Don’t match me with them (20 games)')+'</button>';
    const[b1,b2]=bar.querySelectorAll('button');b1.onclick=()=>openRepScr(d&&d.id?'#'+d.id:nm);
    b2.onclick=()=>{ECO.avoid=ECO.avoid||{};if(ECO.avoid[u]){delete ECO.avoid[u];toast('You can be matched with '+nm+' again')}else{ECO.avoid[u]=20;toast('You won’t be matched with '+nm+' for your next 20 online games')}ecoSave(1);renderProfile(u,d,me,st)};
    (box.querySelector('.nmbar')||box.querySelector('#pfhead')).insertAdjacentElement('afterend',bar)}catch(e){console.warn('report bar',e)}}}
// ---------- 🚫 don't match me with them for 20 games ----------
function avList(){const a=ECO.avoid||{};return Object.keys(a).filter(k=>a[k]>0).slice(0,20).join(',')}
function avHit(e){const a=ECO.avoid||{};return (a[e.k]>0)||String((e.v&&e.v.av)||'').split(',').includes(uid)}
{const _po=pickOpp;pickOpp=function(me,now){try{waiting().forEach(e=>{if(e.k!==uid&&avHit(e))dodge[e.k]=Math.max(dodge[e.k]||0,now+8000)})}catch(e){}return _po(me,now)}}
{const _eg=endGame;endGame=function(w,msg,neutral){const was=running,net=!!NET;_eg(w,msg,neutral);try{if(was&&net&&!neutral&&ECO.avoid){for(const k in ECO.avoid){ECO.avoid[k]--;if(ECO.avoid[k]<=0)delete ECO.avoid[k]}ecoSave()}}catch(e){}}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#menu .card>#repb{grid-column:span 1;order:5;padding:14px 4px!important;font-size:12px!important;display:flex;flex-direction:column;align-items:center;gap:4px;position:relative}#repb::before{content:'🚩';font-size:24px}
.repc{width:min(94vw,760px)!important;gap:12px!important}.repc textarea,.repc input{width:100%;font:inherit;padding:12px}#rpty{flex-wrap:wrap}
.rph{margin:14px 0 4px;text-align:left;letter-spacing:2px}#rplist{display:flex;flex-direction:column;gap:10px;max-height:46vh;overflow:auto;text-align:left}
.rpi{background:#ffffff08;border:1px solid #ffffff1a;border-left:4px solid #ff4a5a;border-radius:14px;padding:10px 14px}.rpi.done{opacity:.6;border-left-color:#3dff7a}
.rpt{display:flex;justify-content:space-between;align-items:center}.rpt small{color:#a59fbc}.rpm{font-size:12px;color:#c9c2dc;margin-top:3px}.rpm a{color:#ffb070;cursor:pointer;text-decoration:underline}.rpi p{margin:8px 0;white-space:pre-wrap;word-break:break-word}
.rpb{display:flex;gap:6px;flex-wrap:wrap}.rpb button,.rpbar button{width:auto!important;padding:6px 12px!important;font-size:11px!important}.rpbar{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}`}));
;

// ---------- 💬 in-game chat (online matches) · Enter to type, Esc to close ----------
$('hud').insertAdjacentHTML('beforeend','<div id="gchat"><div id="gclog"></div><div id="gcin" class="hide"><input id="gctx" maxlength="120" placeholder="Say something… (Enter to send, Esc to close)"><div id="gcq"></div></div><div id="gchint">💬 Enter to chat</div></div>');
const GQ=['GG','Nice shot!','Good game','Unlucky','Wow','Rematch?','Too easy 😎','My bad'];
$('gcq').innerHTML=GQ.map(q=>'<button>'+q+'</button>').join('');$('gcq').querySelectorAll('button').forEach(b=>b.onmousedown=e=>{e.preventDefault();chatSend(b.textContent)});
let GC={ref:null,open:false,last:0,m:''};
function chatOn(){return !!NET&&!set.noChat}
function chatStart(){chatStop();if(!NET||!rtdb)return;GC.m=NET.base;$('gclog').textContent='';$('gchat').style.display=set.noChat?'none':'block';
  GC.ref=rtdb.ref(NET.base+'/chat').limitToLast(20);GC.ref.on('child_added',s=>{const v=s.val()||{};if(!v.x)return;chatLine(v.u===uid?myName():(OPP||'Opponent'),cleanTx(v.x),v.u===uid)},()=>{})}
function chatStop(){if(GC.ref){try{GC.ref.off()}catch(e){}GC.ref=null}chatClose();$('gchat').style.display='none'}
function chatLine(n,x,me){const d=document.createElement('div');d.className='gcl'+(me?' me':'');d.innerHTML='<b>'+esc(n)+':</b> '+esc(x);$('gclog').append(d);while($('gclog').children.length>6)$('gclog').firstChild.remove();setTimeout(()=>d.classList.add('old'),9000);try{const A=mkAud();if(A&&!me)aTone(A,mid(84),0,.12,'sine',.04)}catch(e){}}
function chatOpen(){if(!chatOn())return;GC.open=true;$('gcin').classList.remove('hide');$('gchint').classList.add('hide');document.querySelectorAll('.gcl.old').forEach(e=>e.classList.add('peek'));try{escAt=performance.now();document.exitPointerLock()}catch(e){}setTimeout(()=>$('gctx').focus(),0)}
function chatClose(){GC.open=false;$('gcin').classList.add('hide');$('gchint').classList.remove('hide');$('gctx').value='';$('gctx').blur();document.querySelectorAll('.gcl.peek').forEach(e=>e.classList.remove('peek'))}
function chatSend(x){x=cleanTx(x).slice(0,120);if(!x||!NET)return chatClose();if(Date.now()-GC.last<1200){toast('Slow down a little');return}GC.last=Date.now();
  rtdb.ref(NET.base+'/chat').push({u:uid,x,t:TS()}).catch(e=>toast('Chat needs the new database rules'));chatClose();try{if(running&&!paused)$('c').requestPointerLock()}catch(e){}}
$('gctx').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();chatSend($('gctx').value)}else if(e.key==='Escape'){e.preventDefault();chatClose();try{if(running&&!paused)$('c').requestPointerLock()}catch(x){}}});
$('gctx').addEventListener('keyup',e=>e.stopPropagation());
addEventListener('keydown',e=>{if(e.key==='Enter'&&!GC.open&&chatOn()&&running&&document.activeElement.tagName!=='INPUT'&&document.activeElement.tagName!=='TEXTAREA'&&!conOpen){e.preventDefault();e.stopImmediatePropagation();chatOpen()}},true);
{const _bn=beginNet;beginNet=function(){const r=_bn.apply(this,arguments);setTimeout(chatStart,300);return r}}
{const _nc=netClose;netClose=function(){chatStop();return _nc.apply(this,arguments)}}
// settings: turn chat off
$('autos').closest('label').insertAdjacentHTML('afterend','<label class="opt check"><input id="nochat" type="checkbox">Hide in-game chat</label>');try{const r=JSON.parse(localStorage.getItem('hoops.settings')||'null');set.noChat=!!(r&&r.noChat)}catch(e){}$('nochat').checked=!!set.noChat;$('nochat').onchange=()=>{set.noChat=$('nochat').checked;save();if(set.noChat)$('gchat').style.display='none'};
{const _ls=loadSet;loadSet=function(){const s=_ls();try{const r=JSON.parse(localStorage.getItem('hoops.settings')||'null');s.noChat=!!(r&&r.noChat)}catch(e){}return s}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#gchat{position:absolute;left:16px;bottom:150px;width:min(380px,44vw);display:none;pointer-events:none;font:600 13px/1.35 system-ui,sans-serif;z-index:6}
#gclog{display:flex;flex-direction:column;gap:4px}.gcl{align-self:flex-start;max-width:100%;padding:5px 10px;border-radius:10px;background:#0009;color:#fff;text-shadow:0 1px 2px #000;transition:opacity .6s;word-break:break-word}
.gcl b{color:#ffb070}.gcl.me b{color:#7ad0ff}.gcl.old{opacity:0}.gcl.old.peek{opacity:.85}
#gcin{pointer-events:auto;margin-top:6px}#gctx{width:100%;padding:9px 12px;border-radius:12px;background:#0b0816ee;border:1px solid #ff9a5a99;color:#fff;font:inherit}
#gcq{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}#gcq button{width:auto!important;padding:4px 9px!important;font-size:11px!important;border-radius:999px!important;background:#ffffff1a!important;box-shadow:none!important;text-transform:none;letter-spacing:0}
#gchint{margin-top:4px;font-size:11px;color:#ffffffaa;text-shadow:0 1px 2px #000}`}));
;

// ---------- ❄ The Glacier, part 2: Frozen Depths, the Ice Forge, Daily Ice challenges · frost turns into coins after the event ----------
Object.assign(TITLES,{t_deepfreeze:['Deep Freeze',0],t_icecrown:['Ice Royalty',0],t_blizzard:['Blizzard Born',0],t_polar:['Polar Vortex',0],t_permafrost:['Permafrost',0],t_depths:['Master of the Depths',0]});
TSTY.t_deepfreeze=wTitle('DEEP FREEZE',['#ffffff','#bfeaff','#3ab8ff'],'#3ab8ff','#04203f');
TSTY.t_icecrown=wTitle('♛ ICE ROYALTY ♛',['#ffffff','#d8c8ff','#7a9cff'],'#9a8cff','#1a1040');
TSTY.t_blizzard=wTitle('BLIZZARD BORN',['#ffffff','#e8f6ff','#9ad8ff'],'#ffffff','#0a2a4a');
TSTY.t_polar=wTitle('POLAR VORTEX',['#bfffff','#3affd8','#2a8cff'],'#3affd8','#03283a');
TSTY.t_permafrost=wTitle('PERMAFROST',['#e8fbff','#7ad0ff','#3a5aff'],'#5ab8ff','#081a3a');
TSTY.t_depths=wTitle('💠 MASTER OF THE DEPTHS 💠',['#ffffff','#b9a0ff','#3ab8ff'],'#7a6aff','#0a0a33','900 26px Impact,system-ui,sans-serif');
Object.assign(SKNS,{icicle:['Icicle',0,'#e8fbff','#7ad8ff'],aurora:['Aurora',0,'#16224d','#3dffb0'],frostbite:['Frostbite',0,'#0a1a33','#7af0ff'],peppermint:['Peppermint',0,'#ffffff','#ff2a3a'],northstar:['North Star',0,'#0d1640','#ffd23a'],glaciercore:['Glacier Core',0,'#bfeaff','#ffffff']});
Object.assign(EFFS,{blizzard:['Blizzard',0,'❄ Winter · a whiteout swallows the hoop'],icequake:['Icequake',0,'❄ Winter · the floor shatters into ice'],frostfire:['Frostfire',0,'❄ Winter · blue flames that freeze'],diamonddust:['Diamond Dust',0,'❄ Winter · glittering ice crystals']});
Object.assign(FXS,{blizzard:{c:[0xffffff,0xdff4ff,0x9ad8ff],s:7,up:6,g:2,life:2.2,sz:.16},icequake:{c:[0x9fe6ff,0xffffff,0x3ab8ff],s:9,up:3,g:9,life:1.2,sz:.22},frostfire:{c:[0x3ab8ff,0x9a6aff,0xffffff],s:3,up:9,g:-2,life:1.6,sz:.2},diamonddust:{c:[0xffffff,0xbff4ff,0xffe9ff],s:4,up:7,g:-.5,life:2.6,sz:.09}});
Object.assign(CELS,{penguin:['Penguin Waddle',0],shiver:['Brrr!',0],snowball:['Snowball Throw',0],icestatue:['Ice Statue',0]});Object.assign(CEL2D,{penguin:2.2,shiver:2,snowball:2.2,icestatue:2.4});
['t_deepfreeze','t_icecrown','t_blizzard','t_polar','t_permafrost','t_depths','icicle','aurora','frostbite','peppermint','northstar','glaciercore','blizzard','icequake','frostfire','diamonddust','penguin','shiver','snowball','icestatue'].forEach(id=>META[id]={lock:WLOCK});
{const _ca=celArm;celArm=function(q,i,s){const id=q.cel&&q.cel.id,c=q.cel?q.cel.t:0;
  if(id==='penguin')return[s*.7,.15+.2*Math.abs(Math.sin(c*14)),.05];
  if(id==='shiver')return[-s*.15+Math.sin(c*60)*.04,.7,.55];
  if(id==='snowball')return i?[s*.2,c<.9?1.6+.5*Math.sin(c*3):lp(2,.9,cl((c-.9)/.2,0,1)),c<.9?-.5:.6]:[s*.4,.9,.4];
  if(id==='icestatue')return i?[s*.25,1.35,.1]:[s*.6,.5,.2];return _ca(q,i,s)}}
{const _pb=poseBody;poseBody=function(q,dt,o){_pb(q,dt,o);const id=q.cel&&q.cel.id;if(!id)return;
  if(id==='penguin'){q.body.rotation.z=Math.sin(q.cel.t*12)*.18;q.legs.forEach((l,i)=>{l.hp.rotation.x=0;l.kn.rotation.x=0})}
  else if(id==='shiver')q.body.position.x=Math.sin(q.cel.t*70)*.025;
  else if(id==='icestatue')q.body.rotation.y=.4;
  else if(id==='snowball'&&q.cel.t>1.05&&!q.cel.sb){q.cel.sb=1;try{const p=V3(0,0,0);q.arms[1].el.getWorldPosition(p);if(typeof fxBurst==='function')fxBurst(p.x,p.y,p.z,[0xffffff,0xdff4ff],30)}catch(e){}}}}
// the Frozen Depths: 15 more blocks, opened by breaking any 3 blocks on the surface
const GL0=GL.slice(),GLD=[
 {id:101,x:12,y:82,c:120,r:{it:['penguin']},ic:'🐧',nm:'Penguin Waddle',ty:'Celebration'},
 {id:102,x:37,y:84,c:140,r:{it:['icicle']},ic:'🧊',nm:'Icicle',ty:'Basketball'},
 {id:103,x:63,y:84,c:140,r:{coins:800},ic:'🪙',nm:'Frozen Treasure',ty:'800 coins'},
 {id:104,x:88,y:82,c:150,r:{it:['t_deepfreeze']},ic:'🏷️',nm:'Deep Freeze',ty:'Title'},
 {id:105,x:22,y:63,c:200,adj:[101,102],r:{it:['blizzard']},ic:'🌨️',nm:'Blizzard',ty:'Goal effect'},
 {id:106,x:50,y:65,c:210,adj:[102,103],r:{it:['shiver']},ic:'🥶',nm:'Brrr!',ty:'Celebration'},
 {id:107,x:78,y:63,c:220,adj:[103,104],r:{it:['peppermint']},ic:'🍭',nm:'Peppermint',ty:'Basketball'},
 {id:108,x:9,y:43,c:260,adj:[105],r:{it:['t_blizzard']},ic:'🏷️',nm:'Blizzard Born',ty:'Title'},
 {id:109,x:34,y:44,c:280,adj:[105,106],r:{it:['icequake']},ic:'💥',nm:'Icequake',ty:'Goal effect'},
 {id:110,x:66,y:44,c:280,adj:[106,107],r:{it:['frostbite','t_permafrost']},ic:'🥶',nm:'Frostbite',ty:'Basketball + title'},
 {id:111,x:91,y:43,c:260,adj:[107],r:{it:['snowball']},ic:'☃️',nm:'Snowball Throw',ty:'Celebration'},
 {id:112,x:20,y:24,c:380,adj:[108,109],r:{it:['frostfire','aurora']},ic:'🔵',nm:'Frostfire',ty:'Goal effect + basketball'},
 {id:113,x:50,y:27,c:400,adj:[109,110],r:{it:['icestatue','t_polar'],coins:1000},ic:'🗿',nm:'Ice Statue',ty:'Celebration + title + 1000 coins'},
 {id:114,x:80,y:24,c:380,adj:[110,111],r:{it:['diamonddust','northstar','t_icecrown']},ic:'💎',nm:'Diamond Dust',ty:'Goal effect + basketball + title'},
 {id:115,x:50,y:8,c:700,need:[112,113,114],r:{it:['glaciercore','t_depths'],coins:5000},ic:'💠',nm:'Core of the Depths',ty:'Final ball + title + 5000 coins',core:1}];
let GLV='s';
function glView(v){if(v==='d'&&GL0.filter(b=>wx().done.includes(b.id)).length<3){toast('Break any 3 blocks on the Surface to open the Frozen Depths');v='s'}GLV=v;
  document.querySelectorAll('#gltabs button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));const map=v==='s'||v==='d';$('glw').classList.toggle('hide',!map);$('glx').classList.toggle('hide',map);
  $('glac').classList.toggle('deep',v==='d');if(map){GL.splice(0,GL.length,...(v==='d'?GLD:GL0));renderGlac()}else if(v==='f')glForge();else glDaily()}
{const st=document.querySelector('#glac .glst');st.insertAdjacentHTML('afterend','<div class="seg" id="gltabs"><button data-v="s" class="on">🧊 Surface</button><button data-v="d">🌊 Frozen Depths</button><button data-v="f">⚒ Ice Forge</button><button data-v="x">📅 Daily Ice</button></div>');
  $('glw').insertAdjacentHTML('afterend','<div id="glx" class="hide"></div>');document.querySelectorAll('#gltabs button').forEach(b=>b.onclick=()=>glView(b.dataset.v))}
{const ob=$('wintb').onclick;$('wintb').onclick=function(){const r=ob&&ob.apply(this,arguments);setTimeout(()=>glView(GLV),0);return r}}
{const _gb=$('glback').onclick;$('glback').onclick=function(){GL.splice(0,GL.length,...GL0);GLV='s';return _gb&&_gb.apply(this,arguments)}}
// Ice Forge: spend Frost on repeatable rewards
const FORGE=[{id:'c1',nm:'Coin pouch',ic:'🪙',c:60,d:'300 coins',f:()=>{ECO.coins+=300}},{id:'c2',nm:'Coin chest',ic:'💰',c:200,d:'1,200 coins',f:()=>{ECO.coins+=1200}},
  {id:'mb',nm:'Frozen mystery box',ic:'🎁',c:150,d:'A winter item you don’t own yet (or 1,500 coins if you have them all)',f:()=>{const pool=['icicle','aurora','frostbite','peppermint','northstar','blizzard','icequake','frostfire','diamonddust','penguin','shiver','snowball','t_deepfreeze','t_blizzard','t_polar','t_permafrost'].filter(i=>!ECO.own.includes(i));if(!pool.length){ECO.coins+=1500;return'1,500 coins'}const it=pool[(Math.random()*pool.length)|0];ECO.own.push(it);return nameOf(it)}},
  {id:'sp',nm:'Extra wheel spin',ic:'🎡',c:120,d:'One more spin on the Daily Wheel',f:()=>{ECO.wh=ECO.wh||{};ECO.wh.last=0}}];
function glForge(){const w=wx(),box=$('glx');box.innerHTML='<h3 class="glxh">⚒ Ice Forge</h3><p class="sub">Spend Frost on rewards. You can buy these as many times as you like.</p><div class="forge">'+FORGE.map(f=>'<div class="fgi"><i>'+f.ic+'</i><b>'+f.nm+'</b><small>'+f.d+'</small><button data-f="'+f.id+'"'+(w.f<f.c||!WON()?' disabled':'')+'>❄ '+f.c+'</button></div>').join('')+'</div>';
  box.querySelectorAll('button[data-f]').forEach(b=>b.onclick=()=>{const f=FORGE.find(x=>x.id===b.dataset.f),w2=wx();if(w2.f<f.c)return toast('Not enough Frost');w2.f-=f.c;const got=f.f();if(prof&&prof.id===1)ECO.coins=99999999999;$('cn').textContent=ECO.coins;autoUnlock();ecoSave(1);glSfx(1);toast('⚒ '+(got||f.d));$('glf').textContent='❄ '+w2.f+' Frost';glForge()})}
// Daily Ice: three new challenges every day, paid in Frost
const DIC=[['made','Make {n} shots',[8,12,16],1.2],['wins','Win {n} game(s)',[1,2,3],12],['steals','Get {n} steals',[3,5,8],3],['blocks','Block {n} shots',[2,3,5],4],['perfects','Hit {n} perfect shots',[3,5,8],2.5],['ankles','Break {n} ankles',[1,2,3],8]];
function glDayState(){const today=new Date().toDateString();let g=ECO.gx;if(!g||g.d!==today){let seed=0;for(const ch of today)seed=(seed*31+ch.charCodeAt(0))>>>0;const pick=[],pool=DIC.map((x,i)=>i);for(let k=0;k<3;k++){seed=(seed*1103515245+12345)>>>0;pick.push(pool.splice(seed%pool.length,1)[0])}
    const s2=ECO.st2||{};g=ECO.gx={d:today,c:pick.map((ix,k)=>{const D=DIC[ix],n=D[2][k];return{k:D[0],n,b:s2[D[0]]||0,r:Math.round(n*D[3]+15),cl:0}})};ecoSave()}return g}
function glDaily(){const g=glDayState(),s2=ECO.st2||{},box=$('glx');const ms=new Date(new Date().toDateString()).getTime()+864e5-Date.now();
  box.innerHTML='<h3 class="glxh">📅 Daily Ice</h3><p class="sub">New challenges every day · resets in '+Math.floor(ms/36e5)+'h '+Math.floor(ms/6e4)%60+'m</p><div class="dice">'+g.c.map((c,i)=>{const D=DIC.find(x=>x[0]===c.k),p=Math.min(c.n,(s2[c.k]||0)-c.b);return'<div class="dci'+(c.cl?' cl':'')+'"><div><b>'+D[1].replace('{n}',c.n)+'</b><div class="dcb"><i style="width:'+(p/c.n*100)+'%"></i></div><small>'+p+' / '+c.n+'</small></div><button data-i="'+i+'"'+(c.cl||p<c.n||!WON()?' disabled':'')+'>'+(c.cl?'✓ Claimed':'❄ '+c.r)+'</button></div>'}).join('')+'</div>';
  box.querySelectorAll('button[data-i]').forEach(b=>b.onclick=()=>{const c=g.c[+b.dataset.i];if(c.cl)return;c.cl=1;frostAdd(c.r);ecoSave(1);glSfx(1);toast('❄ +'+c.r+' Frost');$('glf').textContent='❄ '+wx().f+' Frost';glDaily()})}
// after the event (or once every block is broken) left-over Frost becomes coins: 1 Frost = 5 coins
const FROST2C=5;
function frostCash(auto,amt){const w=wx();if(!w.f)return;const n=Math.min(w.f,amt>0?amt|0:w.f),c=n*FROST2C;ECO.coins+=c;if(prof&&prof.id===1)ECO.coins=99999999999;w.f-=n;$('cn').textContent=ECO.coins;ECO.frc=Date.now();ecoSave(1);toast('❄→🪙 '+n+' Frost became '+c+' coins'+(auto?' (The Glacier has melted)':''));try{renderGlac()}catch(e){}}
function frostCheck(){if(!prof||!ECOX.ready)return;if(!WON()&&wx().f>0)frostCash(1)}
{const _lc=listenCmds;listenCmds=function(){_lc();setTimeout(frostCheck,6000)}}setInterval(frostCheck,600000);
{const _rg=renderGlac;renderGlac=function(){_rg();try{const w=wx(),all=GL0.concat(GLD).every(b=>w.done.includes(b.id));let x=$('glcash');if(!x){$('glpr').insertAdjacentHTML('afterend','<div id="glcash"></div>');x=$('glcash')}
  x.innerHTML=w.f?'<div class="glcx"><span>❄→🪙 Turn Frost into coins ('+FROST2C+' each)</span>'+(w.f>50?'<button data-n="50">50 Frost → '+50*FROST2C+'</button>':'')+'<button data-n="0">All '+w.f+' → '+w.f*FROST2C+'</button></div>':'';x.querySelectorAll('button[data-n]').forEach(b=>b.onclick=()=>{const n=+b.dataset.n||wx().f;if(confirm('Turn '+n+' Frost into '+n*FROST2C+' coins?'))frostCash(0,n)});
  const pr=$('glpr');if(pr&&GLV==='d'){const n=GLD.filter(b=>w.done.includes(b.id)).length;pr.querySelector('i').style.width=(n/GLD.length*100)+'%';pr.querySelector('b').textContent=n+' / '+GLD.length+' blocks broken';pr.querySelector('span').textContent=w.done.includes(115)?'💠 The Core is yours':'💠 Core of the Depths: '+(glOpen(glB(115))?'ready to break!':'sealed')}}catch(e){}}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#gltabs{max-width:760px;margin:10px auto 6px;position:relative;z-index:2}#gltabs button{font-size:12px}
#glac.deep #glw{background:radial-gradient(ellipse at 50% 8%,#3ab8ff33,transparent 45%),linear-gradient(180deg,#0a2446,#061430 50%,#02081a)!important}
#glac.deep .ice .ib{background:linear-gradient(160deg,#e8f6ffee 0%,#9ad8ffdd 25%,#3a7ad0cc 55%,#14306acc 100%)!important}
#glx{position:relative;z-index:1;min-height:300px;padding:14px;border-radius:18px;background:#03101fcc;border:1px solid #9fe6ff33}.glxh{margin:0;font-size:22px;letter-spacing:3px;color:#dff4ff}
.forge{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:10px}.fgi{display:flex;flex-direction:column;align-items:center;gap:5px;padding:14px 10px;border-radius:16px;background:linear-gradient(180deg,#1a3a66,#0a1a33);border:1px solid #9fe6ff44}
.fgi i{font-style:normal;font-size:34px}.fgi small{color:#bcd8ee;min-height:30px;font-size:11px}.fgi button{width:100%!important;background:linear-gradient(180deg,#bff4ff,#5ab8f0)!important;color:#05203f!important;box-shadow:0 4px 0 #1a5a9a!important}
.dice{display:flex;flex-direction:column;gap:10px;margin-top:10px}.dci{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:#0d2a4c;border:1px solid #9fe6ff33;text-align:left}.dci>div{flex:1}.dci.cl{opacity:.6}
.dcb{height:8px;border-radius:8px;background:#03101f;margin:6px 0 3px;overflow:hidden}.dcb i{display:block;height:100%;background:linear-gradient(90deg,#3ab8ff,#bff4ff)}.dci small{color:#bcd8ee}.dci button{width:auto!important;padding:9px 16px!important}
#glcash{text-align:center;margin:4px 0;position:relative;z-index:1}#glcash small{color:#bcd8ee}#glcb{width:auto!important;padding:9px 18px!important;background:linear-gradient(180deg,#ffe08a,#ffb000)!important;color:#3a2400!important;box-shadow:0 4px 0 #9a6a00!important}`}));

document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`.glcx{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;padding:8px 12px;border-radius:12px;background:#ffffff0a;border:1px solid #9fd8ff33}.glcx span{font-size:13px;font-weight:600;color:#cfeeff}.glcx button{width:auto!important;padding:7px 14px!important;font-size:12px!important}`}));
;

// ---------- 🤖 smarter bots + two harder levels (Elite, Legend) ----------
// Bots pick a real shooting spot in front of the hoop (never from under/behind the backboard), notice when they're stuck and walk around,
// and stop jittering. Elite and Legend shoot better, step back when you crowd them, pump-fake, cross you up and contest more shots.
BD.push({spd:4.6,gap:1.25,st:.026,rt:2.4,jp:.075,mm:[.92,1],pf:.72,osp:4.8,dr:.045,sh:.75,err:.05},{spd:5.05,gap:1.1,st:.032,rt:1.9,jp:.095,mm:[.94,1],pf:.85,osp:5.25,dr:.06,sh:.6,err:.03});
function botSpot(b,lvl){const three=!b.drv&&(lvl>=3?Math.random()<.45:Math.random()<.2),ang=(Math.random()-.5)*2.3,dist=b.drv?lp(1.3,2.4,Math.random()):three?R3+.35:lp(3.2,5.6,Math.random());
  return{x:cl(H.x+Math.sin(ang)*dist,-6.9,6.9),z:cl(H.z+Math.cos(ang)*dist,H.z+1.1,7.6)}}
bot=function(b,h,dt){if(b.fall>0||b.cel||b.rel||ending||chk||INTRO>0){if(b.warn>0){b.warn=0;tint(b,0)}return}const lvl=Math.min(set.diff|0,BD.length-1),D=BD[lvl],hd=Math.hypot(b.x-h.x,b.z-h.z);b.ai=(b.ai||0)+dt;
  if(b.warn>0&&(!h.ball||b.ball)){b.warn=0;tint(b,0)}if(!b.ball){b.drv=undefined;b.spot=null}
  // stuck? (pushing into a wall or the other player for a while) → walk around
  const S0=b.stk||(b.stk={x:b.x,z:b.z,t:0});if(b.mv&&!b.air){S0.t+=dt;if(S0.t>.7){if(Math.hypot(b.x-S0.x,b.z-S0.z)<.22){b.spot=null;b.det={t:.55,x:-(b.dzn||0)*(Math.random()<.5?1:-1),z:(b.dxn||0)}}S0.x=b.x;S0.z=b.z;S0.t=0}}else{S0.x=b.x;S0.z=b.z;S0.t=0}
  if(b.det&&b.det.t>0){b.det.t-=dt;move(b,b.det.x||1,b.det.z||0,dt,D.osp);return}
  if(b.ball){if(b.drv===undefined)b.drv=Math.random()<[.15,.3,.4,.5,.55,.6][lvl];if(!b.spot)b.spot=botSpot(b,lvl);
    if(!b.ch){const ds=Math.hypot(b.spot.x-b.x,b.spot.z-b.z);
      if(ds>.45){move(b,b.spot.x-b.x,b.spot.z-b.z,dt,D.osp);if(b.dl>0&&Math.random()<D.dr*(hd<1.7?(lvl>=4?4:2):1))dribble(b)}
      else{move(b,0,0,dt,0);b.ty=Math.atan2(H.x-b.x,H.z-b.z);const tight=hd<1.25&&!h.fall;
        if(b.ai>D.sh&&!b.air&&Math.random()<(lvl>=4?.09:.035)){if(tight&&lvl>=3&&Math.random()<(lvl>=4?.6:.3)){b.spot=botSpot(b,lvl);b.ai=D.sh*.5}else{b.ch=1;b.m=0}}}}
    else{b.ty=Math.atan2(H.x-b.x,H.z-b.z);b.m+=dt*SR;
      if(lvl>=4&&b.m<.45&&hd<1.1&&h.y>.3&&Math.random()<.25){cancelShot(b);b.ai=0;return}// pump fake: you jumped, so wait
      if(b.m>=(b.tgt=b.tgt||(Math.random()<D.pf?.92+Math.random()*.08:lp(D.mm[0],D.mm[1],Math.random())))){b.tgt=0;b.ai=0;b.spot=null;release(b)}}}
  else if(h.ball){
    if(b.warn>0){b.warn-=dt;tint(b,1);move(b,h.x-b.x,h.z-b.z,dt,D.spd*1.25);if(b.warn<=0){tint(b,0);b.react=0;if(hd<1.7)steal(b,h)}}
    else{const dd=Math.hypot(H.x-h.x,H.z-h.z)||1,gap=D.gap*(dd<R3?.85:1),gx=h.x+(H.x-h.x)/dd*gap,gz=h.z+(H.z-h.z)/dd*gap;
      if(Math.hypot(gx-b.x,gz-b.z)>.35)move(b,gx-b.x,gz-b.z,dt,D.spd);else{move(b,0,0,dt,0);b.ty=Math.atan2(h.x-b.x,h.z-b.z)}
      b.react=hd>2.6?0:(b.react||0)+dt;if(b.react>D.rt&&!h.ch&&Math.random()<D.st){b.warn=lvl>=4?.5:.65;b.react=0}
      if(h.ch&&hd<(lvl>=4?2.9:2.5)&&b.y<=.01&&Math.random()<D.jp*(h.m>.5?1.6:1))jump(b)}}
  else if(loose)move(b,loose.x-b.x,loose.z-b.z,dt,D.spd+.6)};
;

// ---------- 🏀 pick your dunk: Classic, Tomahawk, Windmill, 360, Reverse, Between the Legs, Double Clutch ----------
const DUNKS={classic:['Classic Slam',0,'One hand, straight down'],tomahawk:['Tomahawk',300,'Both hands cocked behind your head'],windmill:['Windmill',600,'Full arm circle on the way up'],
  d360:['360',900,'Spin all the way around in the air'],reverse:['Reverse',700,'Turn your back to the rim and throw it down backwards'],btl:['Between the Legs',1500,'Pass it under your legs mid-air'],clutch:['Double Clutch',1000,'Bring it down and back up before the slam']};
const dkOwn=id=>id==='classic'||(prof&&prof.id===1)||((ECO.dko||[]).includes(id)),dkCur=()=>DUNKS[ECO.dk]&&dkOwn(ECO.dk)?ECO.dk:'classic';
{const _ca=celArm;celArm=function(q,i,s){if(q.cel&&q.cel.id==='slam'&&q.fin&&q.fin.k==='slam'){const st=q===P[0]?dkCur():(q.dk||'classic');if(st==='classic')return _ca(q,i,s);const u=q.fin.t/q.fin.D,up=u/.52;
    if(u>=.84)return[s*.35,.7,.15];if(u>=.56)return[s*.2,1.34,.22];
    if(st==='tomahawk')return u<.42?[s*.12,1.55,-.7]:[s*.1,1.3,.6];
    if(st==='windmill'){const a=Math.min(1,up)*Math.PI*2;return i===1?[.2,.8+.65*Math.sin(a-Math.PI/2+Math.PI),.75*Math.cos(a-Math.PI/2)]:[-.35,.9,.15]}
    if(st==='d360')return[s*.3,1.25,.1];
    if(st==='reverse')return[s*.15,1.5,-.55];
    if(st==='btl')return u<.3?[s*.12,.15,.55]:u<.42?[s*.3,.5,.3]:[s*.18,1.3,.3];
    if(st==='clutch'){const r=1.3-.75*Math.sin(Math.min(1,up)*Math.PI);return[s*.15,r,.35]}}return _ca(q,i,s)}}
{const _pb=poseBody;poseBody=function(q,dt,o){_pb(q,dt,o);if(!(q.fin&&q.fin.k==='slam')){if(!q.cel&&q.body&&(q.body.rotation.y||q.body.rotation.z)){q.body.rotation.y=0;q.body.rotation.z=0}return}const st=q===P[0]?dkCur():(q.dk||'classic'),u=q.fin.t/q.fin.D,up=Math.min(1,u/.56);
  if(st==='d360')q.body.rotation.y=Math.PI*2*sm(up);else if(st==='reverse')q.body.rotation.y=Math.PI*sm(Math.min(1,u/.3))*(u<.84?1:1-sm((u-.84)/.16));
  else if(st==='btl'&&u<.42){q.legs[0].hp.rotation.x=-.9;q.legs[1].hp.rotation.x=.5;q.legs[0].kn.rotation.x=1.1}
  else if(st==='tomahawk'&&u<.42)q.body.rotation.x=-.25;else if(st==='windmill')q.body.rotation.z=Math.sin(up*Math.PI*2)*.12}}
// remote players: their chosen dunk travels with their cosmetics
{const _tt=tryDunk;tryDunk=function(p){const r=_tt(p);try{if(p&&p.fin&&p.fin.k==='slam'){if(p===P[0])p.dk=dkCur();else if(!NET&&set.diff>=3){const ks=Object.keys(DUNKS);p.dk=ks[Math.random()*ks.length|0]}if(p.dk==='d360'||p.dk==='windmill')p.fin.D=1.18}}catch(e){}return r}}
{const _cp=cosPush;cosPush=function(){const r=_cp.apply(this,arguments);try{const d=dkCur(),m=NET&&NET.base;if(m&&rtdb&&d!=='classic')setTimeout(()=>{if(NET&&NET.base===m)rtdb.ref(m+'/cos/'+uid+'/dk').set(d).catch(()=>{})},1500)}catch(e){}return r}}
{const _oc=onCos;onCos=function(v){const r=_oc.apply(this,arguments);try{if(P[1]&&v&&typeof v.dk==='string'&&DUNKS[v.dk])P[1].dk=v.dk}catch(e){}return r}}
// picker inside Builds
{const host=document.querySelector('#blds .card')||$('blds');const sec=document.createElement('div');sec.id='dkpick';host.insertBefore(sec,host.lastElementChild);}
function renderDunks(){const box=$('dkpick');if(!box)return;const cur=dkCur();box.innerHTML='<h3 class="dkh">🏀 Dunk style <small>press your dunk key ('+keyName(set.binds.dunk[0])+') near the rim</small></h3><div class="dkg">'+Object.keys(DUNKS).map(id=>{const d=DUNKS[id],own=dkOwn(id);
    return'<button class="dki'+(id===cur?' on':'')+(own?'':' lock')+'" data-d="'+id+'"><b>'+d[0]+'</b><small>'+d[2]+'</small><em>'+(id===cur?'✓ Equipped':own?'Equip':(typeof swActive==='function'&&swActive()?'🟢 Free':'🪙 '+d[1]))+'</em></button>'}).join('')+'</div>';
  box.querySelectorAll('.dki').forEach(b=>b.onclick=()=>{const id=b.dataset.d,d=DUNKS[id];if(dkOwn(id)){ECO.dk=id;ecoSave(1);renderDunks();toast(d[0]+' equipped');return}
    const pr=(typeof swActive==='function'&&swActive())?0:d[1];if(ECO.coins<pr)return toast('Not enough coins');if(!confirm('Buy the '+d[0]+' dunk for '+(pr?pr+' coins':'FREE (Swish token)')+'?'))return;ECO.coins-=pr;ECO.dko=(ECO.dko||[]).concat(id);ECO.dk=id;$('cn').textContent=ECO.coins;ecoSave(1);renderDunks();toast(d[0]+' unlocked and equipped')})}
{const _rb=renderBld;renderBld=function(){const r=_rb.apply(this,arguments);try{renderDunks()}catch(e){}return r}}
ECO_F.push('dko');
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#dkpick{margin-top:6px}.dkh{margin:6px 0 8px;letter-spacing:2px;display:flex;align-items:baseline;gap:10px;justify-content:center;flex-wrap:wrap}.dkh small{font-size:11px;color:#a59fbc;letter-spacing:0;font-weight:500}
.dkg{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.dki{display:flex!important;flex-direction:column;align-items:center;gap:3px;padding:10px 8px!important;background:#ffffff0c!important;border:1px solid #ffffff1f!important;box-shadow:none!important;text-transform:none!important;letter-spacing:0!important}
.dki b{font-size:14px}.dki small{font-size:10px;color:#b9b2cf;font-family:system-ui,sans-serif;line-height:1.3}.dki em{font-style:normal;font-size:11px;margin-top:3px;color:#ffd7b8}
.dki.on{border-color:#ff9a5a!important;background:#ff7a2a22!important;box-shadow:0 0 18px #ff7a2a44!important}.dki.lock{opacity:.85}`}));
;

// ---------- 🎨 more avatar customization: jersey patterns, sleeves, wristbands, chains, face paint, glowing shoes ----------
const PATN=['Solid','Pinstripes','Side stripes','Fade','Flames','Camo','Checker','Lightning'],WBN=['None','Left','Right','Both'],SLN=['None','Left arm','Right arm','Both arms'],CHN=['None','Gold chain','Silver chain','Iced-out chain'],FPN=['None','Eye black','War stripes','Star'];
AVO.pc=['#ffffff','#111111','#ffd23a','#e03030','#2a55d0','#20c0b0','#ff4fd8','#39ff14'];AVO.gear=['#ffffff','#111111','#e03030','#2a55d0','#ffd23a','#20a050','#ff4fd8','#ff8a2a'];AVO.gl=['','#39ff14','#3ab8ff','#ff4fd8','#ffd23a','#ff3a3a','#b07aff'];
{const _ap=avParse;avParse=function(s){const d=_ap(s);let o=null;try{o=typeof s==='string'?JSON.parse(s):s}catch(e){}if(o&&typeof o==='object'){const I=(k,n)=>{d[k]=cl(+o[k]>=0?+o[k]|0:0,0,n-1)};
  I('pat',PATN.length);I('wb',WBN.length);I('sl',SLN.length);I('ch',CHN.length);I('fp',FPN.length);['pc','gc','gl'].forEach(k=>{if(HEX.test(o[k]))d[k]=o[k]})}
  d.pat=d.pat||0;d.wb=d.wb||0;d.sl=d.sl||0;d.ch=d.ch||0;d.fp=d.fp||0;d.pc=d.pc||'#ffffff';d.gc=d.gc||'#ffffff';d.gl=d.gl||'';return d}}
function patPaint(g,W,Hh,base,pc,p,fx){fx=fx==null?.5:fx;g.fillStyle=base;g.fillRect(0,0,W,Hh);g.fillStyle=pc;g.strokeStyle=pc;
  if(p===1)for(let x=6;x<W;x+=14)g.fillRect(x,0,2.5,Hh);
  if(p===2){if(fx===.5){g.fillRect(0,0,W*.12,Hh);g.fillRect(W*.88,0,W*.12,Hh)}else{g.fillRect(0,0,W*.05,Hh);g.fillRect(W*.95,0,W*.05,Hh);g.fillRect(W*.45,0,W*.1,Hh)}}
  if(p===3){const gr=g.createLinearGradient(0,0,0,Hh);gr.addColorStop(0,base);gr.addColorStop(1,pc);g.fillStyle=gr;g.fillRect(0,0,W,Hh)}
  if(p===4){g.beginPath();g.moveTo(0,Hh);for(let x=0;x<=W;x+=W/8){g.lineTo(x+W/16,Hh*(.45+.2*Math.sin(x*1.7)));g.lineTo(x+W/8,Hh*.95)}g.lineTo(W,Hh);g.fill()}
  if(p===5){let s=7;const r=()=>(s=(s*9301+49297)%233280)/233280;for(let i=0;i<26;i++){g.globalAlpha=.55;g.beginPath();g.ellipse(r()*W,r()*Hh,6+r()*12,4+r()*8,r()*3,0,6.283);g.fill()}g.globalAlpha=1}
  if(p===6){const c=W/8;for(let y=0;y<Hh/c;y++)for(let x=0;x<8;x++)if((x+y)%2)g.fillRect(x*c,y*c,c,c)}
  if(p===7){const c=W*fx,k=fx===.5?1:.42,y0=fx===.5?0:Hh*.22,y1=fx===.5?Hh:Hh*.86,hh=y1-y0;g.beginPath();g.moveTo(c+W*.12*k,y0);g.lineTo(c-W*.1*k,y0+hh*.55);g.lineTo(c+W*.02*k,y0+hh*.5);g.lineTo(c-W*.12*k,y1);g.lineTo(c+W*.1*k,y0+hh*.42);g.lineTo(c-W*.01*k,y0+hh*.47);g.lineTo(c+W*.2*k,y0);g.closePath();g.fill()}}
{const _aa=applyAv;applyAv=function(q,av){_aa(q,av);try{avGear(q,av)}catch(e){console.warn('gear',e)}}}
function avGear(q,av){if(!q||!q.mat||!av)return;(q._ax||[]).forEach(o=>{if(o.parent)o.parent.remove(o);if(o.geometry)o.geometry.dispose()});q._ax=[];const m=q.mat;
  // jersey pattern
  if(av.pat>0){const cv=document.createElement('canvas');cv.width=256;cv.height=128;patPaint(cv.getContext('2d'),256,128,av.jersey||('#'+new THREE.Color(q.col).getHexString()),av.pc,av.pat,.25);const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;
    if(m.shirt.map&&m.shirt.map._pat)m.shirt.map.dispose();tx._pat=1;m.shirt.map=tx;m.shirt.color.setRGB(1,1,1);m.shirt.needsUpdate=true}
  else if(m.shirt.map&&m.shirt.map._pat){m.shirt.map.dispose();m.shirt.map=null;m.shirt.needsUpdate=true}
  const gm=m.gear||(m.gear=new THREE.MeshStandardMaterial({roughness:.55}));gm.color.set(av.gc).convertSRGBToLinear();
  const add=(geo,mat,par,x,y,z,rx,ry,rz)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);o.castShadow=true;par.add(o);q._ax.push(o);return o};
  q.arms.forEach((a,i)=>{const side=i?1:2;
    if(av.sl===3||av.sl===side){add(sqb(.232,.33,.252,.45),gm,a.sh,0,-A1/2-.01,0);add(sqb(.222,.3,.232,.45),gm,a.el,0,-A2/2+.01,0)}
    if(av.wb===3||av.wb===side)add(sqb(.235,.085,.245,.35),av.sl===3||av.sl===side?m.wbm||(m.wbm=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6})):gm,a.el,0,-A2+.02,0)});
  if(av.ch){const mm=m.chain||(m.chain=new THREE.MeshStandardMaterial({metalness:.55,roughness:.25}));mm.color.setHex(av.ch===1?0xffc83a:av.ch===2?0xe4e8ee:0xeafaff).convertSRGBToLinear();mm.emissive.setHex(av.ch===1?0x6a4a00:av.ch===2?0x505860:0x4a8ab0);mm.emissiveIntensity=av.ch===3?.8:.45;
    add(new THREE.TorusGeometry(.15,av.ch===3?.02:.015,8,32),mm,q.torso,0,.6,.03,Math.PI/2+.5);add(new THREE.OctahedronGeometry(av.ch===3?.05:.04),mm,q.torso,0,.49,.19)}
  if(av.fp){const fm=m.paint||(m.paint=new THREE.MeshBasicMaterial({}));fm.color.set(av.fp===1?'#111111':av.gc).convertSRGBToLinear();
    if(av.fp===1)[-1,1].forEach(s=>add(new THREE.PlaneGeometry(.065,.022),fm,q.torso,s*.055,.815,.187));
    if(av.fp===2)[-1,1].forEach(s=>{for(let k=0;k<2;k++)add(new THREE.PlaneGeometry(.06,.014),fm,q.torso,s*.105,.82-k*.03,.188,0,0,s*.3)});
    if(av.fp===3)add(new THREE.CircleGeometry(.03,5),fm,q.torso,.1,.8,.188,0,0,Math.PI/2)}
  if(av.gl){const c=new THREE.Color(av.gl).convertSRGBToLinear();m.shoe.emissive.copy(c);m.shoe.emissiveIntensity=.9}else if(m.shoe.emissive){m.shoe.emissive.setHex(0);m.shoe.emissiveIntensity=0}}
// 2D preview
{const _ps=avPrevSVG;avPrevSVG=function(a){let s=_ps(a);try{const j=a.jersey||'#e03030',jr='<rect x="34" y="72" width="52" height="50" rx="12" fill="'+j+'"/>';
  if(a.pat>0&&s.includes(jr)){const cv=document.createElement('canvas');cv.width=104;cv.height=100;patPaint(cv.getContext('2d'),104,100,j,a.pc,a.pat);s=s.replace(jr,'<defs><clipPath id="jcl"><rect x="34" y="72" width="52" height="50" rx="12"/></clipPath></defs><image href="'+cv.toDataURL()+'" x="34" y="72" width="52" height="50" preserveAspectRatio="none" clip-path="url(#jcl)"/>')}
  let x='';const gc=a.gc;
  if(a.sl===2||a.sl===3)x+='<rect x="24" y="80" width="11" height="34" rx="5" fill="'+gc+'"/>';if(a.sl===1||a.sl===3)x+='<rect x="85" y="80" width="11" height="34" rx="5" fill="'+gc+'"/>';
  if(a.wb===2||a.wb===3)x+='<rect x="23" y="106" width="13" height="6" rx="2" fill="'+gc+'"/>';if(a.wb===1||a.wb===3)x+='<rect x="84" y="106" width="13" height="6" rx="2" fill="'+gc+'"/>';
  if(a.ch){const cc=a.ch===1?'#ffc83a':a.ch===2?'#d8dce2':'#e8f8ff';x+='<path d="M47 73 Q60 90 73 73" stroke="'+cc+'" stroke-width="2.6" fill="none"/><path d="M60 82 l4 5 l-4 5 l-4 -5z" fill="'+cc+'"/>'}
  if(a.fp===1)x+='<rect x="47" y="53" width="9" height="2.6" rx="1" fill="#111"/><rect x="64" y="53" width="9" height="2.6" rx="1" fill="#111"/>';
  if(a.fp===2)x+='<path d="M44 55 l9 -2 M44 58 l9 -2 M67 53 l9 2 M67 56 l9 2" stroke="'+gc+'" stroke-width="2"/>';if(a.fp===3)x+='<path d="M72 53 l2 4 l4 0 l-3 3 l1 4 l-4 -2 l-4 2 l1 -4 l-3 -3 l4 0z" fill="'+gc+'"/>';
  if(a.gl)x+='<ellipse cx="46" cy="183" rx="13" ry="3" fill="'+a.gl+'" opacity=".9"/><ellipse cx="74" cy="183" rx="13" ry="3" fill="'+a.gl+'" opacity=".9"/>';
  s=s.replace('</svg>',x+'</svg>')}catch(e){}return s}}
// new rows on the avatar screen
{const _ra=renderAv;renderAv=function(){_ra();try{const a=myAv(),box=$('avo'),set2=o=>{ECO.av=Object.assign({},myAv(),o);ecoSave();renderAv()};
  const sec=document.createElement('div');sec.className='avsec';sec.textContent='✨ Style';box.append(sec);
  const row=(lab,list,isOn,pick,txt)=>{const d=document.createElement('div');d.className='avr';d.innerHTML='<span>'+lab+'</span>';const w=document.createElement('div');w.className='avw';
    list.forEach((v,i)=>{const b=document.createElement('button');b.className='avc'+(txt?' txt':' swc')+(isOn(v,i)?' on':'');if(txt)b.textContent=v;else{b.style.background=v||'repeating-linear-gradient(45deg,#333 0 4px,#555 4px 8px)';b.title=v||'off'}b.onclick=()=>pick(v,i);w.append(b)});d.append(w);box.append(d)};
  row('Jersey pattern',PATN,(v,i)=>a.pat===i,(v,i)=>set2({pat:i}),1);if(a.pat)row('Pattern color',AVO.pc,v=>a.pc===v,v=>set2({pc:v}));
  row('Arm sleeve',SLN,(v,i)=>a.sl===i,(v,i)=>set2({sl:i}),1);row('Wristbands',WBN,(v,i)=>a.wb===i,(v,i)=>set2({wb:i}),1);
  if(a.sl||a.wb||a.fp>1)row('Gear / paint color',AVO.gear,v=>a.gc===v,v=>set2({gc:v}));
  row('Chain',CHN,(v,i)=>a.ch===i,(v,i)=>set2({ch:i}),1);row('Face paint',FPN,(v,i)=>a.fp===i,(v,i)=>set2({fp:i}),1);row('Shoe glow',AVO.gl,v=>a.gl===v,v=>set2({gl:v}))}catch(e){console.warn('avatar rows',e)}}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`.avsec{margin:14px 0 4px;padding-top:10px;border-top:1px solid #ffffff1a;font:600 14px 'Oswald',system-ui,sans-serif;letter-spacing:2px;color:#ffd7b8;text-align:left}`}));
;

// ---------- 🎨 Creator Contest: design basketballs, titles and goal effects; everyone votes; the owner picks winners that become real items ----------
document.body.insertAdjacentHTML('beforeend',`<div id="ccs" class="screen hide"><div class="card wide ccc"><h1>🎨 Creator Contest</h1><p class="sub" id="ccth"></p>
<div class="seg" id="cctab"><button data-v="e" class="on">Enter</button><button data-v="l">Entries</button><button data-v="w">Winners</button></div>
<div id="ccown" class="hide"><input id="ccthi" maxlength="80" placeholder="Contest theme (owner)"><button id="ccset">Set theme</button><button id="cctog" class="ghost"></button></div>
<div id="ccbody"></div><button id="ccback" class="ghost">Back</button></div></div>`);
SCR.push('ccs');Object.assign(TITLES,{t_creator:['Creator',0]});META.t_creator={lock:'Win a Creator Contest'};TSTY.t_creator=wTitle('🎨 CREATOR',['#ffffff','#ffb0f0','#7ad0ff'],'#ff8ae0','#2a0a3a');
let CCV='e',CCM={},CCE={},CCW={},CCVOTE={},CCD={ty:'ball',a:'#ff7a2a',b:'#111111',c:'#ffd23a',st:0};
const CCT={ball:'🏀 Basketball',title:'🏷️ Title',eff:'✨ Goal effect',cel:'💃 Celebration',other:'💡 Other idea'},CCSTY=['Burst','Fountain','Rain','Spiral'];
function ccKey(k){return 'cw_'+String(k).replace(/[^A-Za-z0-9]/g,'').slice(-10).toLowerCase()}
function ccRegister(k,w){const id=ccKey(k),d=w.d||{},by=' · 🎨 by '+(w.n||'a player');
  if(w.ty==='ball'&&HEX.test(d.a)&&HEX.test(d.b))SKNS[id]=[String(w.nm).slice(0,24),1500,d.a,d.b];
  if(w.ty==='title'&&d.tx){TITLES[id]=[String(d.tx).slice(0,22),1500];TSTY[id]=wTitle(String(d.tx).slice(0,22).toUpperCase(),[d.a,d.b,d.c].filter(c=>HEX.test(c)),HEX.test(d.c)?d.c:'#ffffff','#120a20')}
  if(w.ty==='eff'&&HEX.test(d.a)){const sty=+d.st||0,P2=[{s:5,up:5,g:6,life:1.4},{s:2.5,up:10,g:8,life:1.6},{s:6,up:1,g:4,life:2.2},{s:3,up:7,g:-1,life:1.8}][sty]||{s:5,up:5,g:6,life:1.4};
    FXS[id]=Object.assign({c:[d.a,d.b,d.c].filter(c=>HEX.test(c)).map(c=>parseInt(c.slice(1),16)),sz:.15},P2);EFFS[id]=[String(w.nm).slice(0,24),1500,'Creator Contest winner'+by]}
  if(ITEM&&ITEM(id))META[id]=Object.assign({},META[id]||{},{cc:1});return id}
function ccLoadWins(){if(!rtdb)return;rtdb.ref('contest/win').once('value').then(s=>{CCW=s.val()||{};for(const k in CCW)ccRegister(k,CCW[k]);if(CCV==='w'&&!$('ccs').classList.contains('hide'))ccRender()}).catch(()=>{})}
{const _lc=listenCmds;listenCmds=function(){_lc();setTimeout(ccLoadWins,2500)}}
{const _rg=recvGift;recvGift=function(g){try{if(g&&g.cw&&!(g.i&&(ECO.gs||[]).includes(g.i))){if(!ECO.own.includes(g.cw))ECO.own.push(g.cw);if(!ECO.own.includes('t_creator'))ECO.own.push('t_creator');setTimeout(()=>{toast('🎨 Your design won the Creator Contest! It’s now in the shop, and you got it free plus the Creator title');ccLoadWins()},400)}}catch(e){}return _rg(g)}}
function ccBallSVG(a,b){return'<svg viewBox="0 0 100 100" class="ccb"><defs><radialGradient id="g'+a.slice(1)+b.slice(1)+'" cx="35%" cy="30%"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="46" fill="'+a+'"/><g stroke="'+b+'" stroke-width="3.5" fill="none"><path d="M4 50 H96 M50 4 V96"/><path d="M18 16 Q42 50 18 84"/><path d="M82 16 Q58 50 82 84"/></g><circle cx="50" cy="50" r="46" fill="url(#g'+a.slice(1)+b.slice(1)+')"/></svg>'}
function ccTitleHTML(tx,a,b,c){return'<div class="cctt" style="background:linear-gradient(180deg,'+a+','+b+' 60%,'+c+');-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 8px '+c+')">'+esc(String(tx||'YOUR TITLE').toUpperCase())+'</div>'}
function ccEffHTML(a,b,c,st){return'<div class="cceff s'+(+st||0)+'">'+Array.from({length:18},(_,i)=>'<i style="--c:'+[a,b,c][i%3]+';--i:'+i+'"></i>').join('')+'</div>'}
function ccPrev(e){const d=e.d||{};if(e.ty==='ball')return ccBallSVG(d.a||'#ff7a2a',d.b||'#111');if(e.ty==='title')return ccTitleHTML(d.tx,d.a,d.b,d.c);if(e.ty==='eff')return ccEffHTML(d.a,d.b,d.c,d.st);return'<div class="ccidea">'+(e.ty==='cel'?'💃':'💡')+'</div>'}
function ccRender(){const body=$('ccbody'),on=CCM.on!==false;document.querySelectorAll('#cctab button').forEach(b=>b.classList.toggle('on',b.dataset.v===CCV));
  $('ccth').textContent=(CCM.th?'This round: '+CCM.th+' · ':'')+(on?'Entries are open':'Entries are closed, voting only');$('ccown').classList.toggle('hide',!isOwner());$('cctog').textContent=on?'Close entries':'Open entries';
  if(CCV==='e'){if(!on){body.innerHTML='<p class="help">Entries are closed right now. Check the Entries tab to vote!</p>';return}const d=CCD;
    const sw=(k,list)=>'<div class="ccsw">'+list.map(c=>'<button data-k="'+k+'" data-c="'+c+'" class="'+(d[k]===c?'on':'')+'" style="background:'+c+'"></button>').join('')+'</div>',PAL=['#ff7a2a','#e03030','#ff4fd8','#b07aff','#2a55d0','#3ab8ff','#20c0b0','#3dff7a','#ffd23a','#ffffff','#9aa4b8','#111111'];
    body.innerHTML='<div class="ccf"><div class="seg" id="ccty">'+Object.keys(CCT).map(k=>'<button data-t="'+k+'" class="'+(d.ty===k?'on':'')+'">'+CCT[k]+'</button>').join('')+'</div>'+
      '<div class="ccgrid"><div class="ccpv">'+ccPrev({ty:d.ty,d})+'</div><div class="ccopt">'+
      '<input id="ccnm" maxlength="24" placeholder="Name of your design" value="'+esc(d.nm||'')+'">'+(d.ty==='title'?'<input id="cctx" maxlength="22" placeholder="Title text" value="'+esc(d.tx||'')+'">':'')+
      (['ball','title','eff'].includes(d.ty)?'<small>'+(d.ty==='ball'?'Ball color':'Color 1')+'</small>'+sw('a',PAL)+'<small>'+(d.ty==='ball'?'Line color':'Color 2')+'</small>'+sw('b',PAL)+(d.ty!=='ball'?'<small>Color 3</small>'+sw('c',PAL):''):'')+
      (d.ty==='eff'?'<small>Style</small><div class="seg" id="ccst">'+CCSTY.map((s,i)=>'<button data-s="'+i+'" class="'+(+d.st===i?'on':'')+'">'+s+'</button>').join('')+'</div>':'')+
      '<textarea id="ccx" maxlength="300" rows="3" placeholder="'+(d.ty==='cel'||d.ty==='other'?'Describe your idea in detail':'Anything else? (optional)')+'">'+esc(d.x||'')+'</textarea><button id="ccsend">Submit entry</button></div></div></div>';
    body.querySelectorAll('#ccty button').forEach(b=>b.onclick=()=>{ccSave();CCD.ty=b.dataset.t;ccRender()});body.querySelectorAll('.ccsw button').forEach(b=>b.onclick=()=>{ccSave();CCD[b.dataset.k]=b.dataset.c;ccRender()});
    body.querySelectorAll('#ccst button').forEach(b=>b.onclick=()=>{ccSave();CCD.st=+b.dataset.s;ccRender()});body.querySelectorAll('input,textarea').forEach(i=>{i.addEventListener('keydown',e=>e.stopPropagation());i.oninput=()=>{ccSave();if(i.id==='cctx')body.querySelector('.ccpv').innerHTML=ccPrev({ty:CCD.ty,d:CCD})}});
    $('ccsend').onclick=ccSubmit;return}
  if(CCV==='l'){const ks=Object.keys(CCE).sort((a,b)=>(ccVotes(b)-ccVotes(a))||((CCE[b].t||0)-(CCE[a].t||0)));body.innerHTML=ks.length?'<div class="cclist"></div>':'<p class="help">No entries yet. Be the first!</p>';const L=body.querySelector('.cclist');
    ks.forEach(k=>{const e=CCE[k],mine=CCVOTE[k]&&CCVOTE[k][uid],d=document.createElement('div');d.className='cce';d.innerHTML='<div class="ccpv sm">'+ccPrev(e)+'</div><b>'+esc(e.nm||'Untitled')+'</b><small>'+CCT[e.ty]+' · by '+nameHTML(e.n||'?',e.u)+'</small>'+(e.x?'<p>'+esc(e.x)+'</p>':'')+
      '<div class="ccact"><button class="ccv'+(mine?' on':'')+'">❤️ '+ccVotes(k)+'</button>'+(isOwner()?'<button class="ghost ccwin">🏆 Winner</button><button class="ghost ccdel">🗑</button>':'')+'</div>';
      d.querySelector('.ccv').onclick=()=>{if(e.u===uid)return toast('You can’t vote for your own entry');rtdb.ref('contest/votes/'+k+'/'+uid).set(mine?null:true).then(()=>{CCVOTE[k]=CCVOTE[k]||{};if(mine)delete CCVOTE[k][uid];else CCVOTE[k][uid]=true;ccRender()}).catch(()=>toast('Voting needs the new database rules'))};
      const wb=d.querySelector('.ccwin');if(wb)wb.onclick=()=>ccPick(k);const db2=d.querySelector('.ccdel');if(db2)db2.onclick=()=>{if(confirm('Delete this entry?'))rtdb.ref('contest/entries/'+k).remove().then(()=>{delete CCE[k];ccRender()})};L.append(d)});return}
  const ws=Object.keys(CCW).sort((a,b)=>(CCW[b].t||0)-(CCW[a].t||0));body.innerHTML=ws.length?'<div class="cclist"></div>':'<p class="help">No winners yet.</p>';
  ws.forEach(k=>{const e=CCW[k],d=document.createElement('div'),id=ccKey(k);d.className='cce win';d.innerHTML='<div class="ccpv sm">'+ccPrev(e)+'</div><b>🏆 '+esc(e.nm||'Untitled')+'</b><small>'+CCT[e.ty]+' · by '+nameHTML(e.n||'?',e.u)+'</small>'+(ITEM(id)?'<em>'+(ECO.own.includes(id)?'✓ You own this':'In the shop now · 🪙 1500')+'</em>':'<em>Coming to the game soon</em>');body.querySelector('.cclist').append(d)})}
function ccVotes(k){return Object.keys(CCVOTE[k]||{}).length}
function ccSave(){['nm','tx','x'].forEach(f=>{const i=$('cc'+f);if(i)CCD[f]=i.value})}
async function ccSubmit(){ccSave();const d=CCD,nm=cleanTx(d.nm||'').slice(0,24);if(nm.length<2)return toast('Give your design a name');if((d.ty==='cel'||d.ty==='other')&&cleanTx(d.x||'').length<10)return toast('Describe your idea a bit more');if(d.ty==='title'&&cleanTx(d.tx||'').length<2)return toast('Type the title text');
  const mine=Object.values(CCE).filter(e=>e.u===uid).length;if(mine>=3&&!isOwner())return toast('You already have 3 entries in this round');const last=+(localStorage.getItem('hoops.cccd')||0);if(Date.now()-last<300000&&!isOwner())return toast('Wait a few minutes before your next entry');
  const des={a:d.a,b:d.b,c:d.c,st:+d.st||0};if(d.ty==='title')des.tx=cleanTx(d.tx).slice(0,22);
  try{await withTO(rtdb.ref('contest/entries').push({u:uid,n:String(prof.name).slice(0,20),ty:d.ty,nm,x:cleanTx(d.x||'').slice(0,300),d:JSON.stringify(des),t:TS()}),10000,'Submitting');try{localStorage.setItem('hoops.cccd',Date.now())}catch(e){}
    toast('🎨 Entry submitted! Everyone can vote on it now.');CCD.nm='';CCD.x='';CCD.tx='';CCV='l';ccLoad()}catch(e){toast('Could not submit: '+(e.code||e.message))}}
async function ccPick(k){const e=CCE[k];if(!e||!isOwner())return;if(!confirm('Make “'+e.nm+'” by '+e.n+' a winner? Balls, titles and goal effects become real shop items, and '+e.n+' gets it free, the Creator title and 5,000 coins.'))return;
  const w={u:e.u,n:e.n,ty:e.ty,nm:e.nm,x:e.x||'',d:(()=>{try{return JSON.parse(e.d)}catch(x){return{}}})(),t:TS()};
  try{await withTO(rtdb.ref('contest/win/'+k).set(w),10000,'Saving winner');const id=ccRegister(k,w);CCW[k]=w;
    await rtdb.ref('gifts/'+e.u).push({m:JSON.stringify({i:Date.now().toString(36)+'cw',cw:ITEM(id)?id:'t_creator',a:5000}),t:TS()}).catch(()=>{});toast('🏆 Winner picked');CCV='w';ccRender()}catch(x){toast('Could not save: '+(x.code||x.message))}}
function ccLoad(){if(!rtdb)return;Promise.all([rtdb.ref('contest/meta').once('value'),rtdb.ref('contest/entries').limitToLast(80).once('value'),rtdb.ref('contest/votes').once('value'),rtdb.ref('contest/win').once('value')]).then(([m,e,v,w])=>{CCM=m.val()||{};CCE=e.val()||{};CCVOTE=v.val()||{};CCW=w.val()||{};for(const k in CCW)try{ccRegister(k,CCW[k])}catch(x){}for(const k in CCE)try{CCE[k].d=typeof CCE[k].d==='string'?JSON.parse(CCE[k].d):CCE[k].d}catch(x){CCE[k].d={}}ccRender()}).catch(()=>{ccRender()})}
document.querySelectorAll('#cctab button').forEach(b=>b.onclick=()=>{ccSave();CCV=b.dataset.v;ccRender()});$('ccback').onclick=()=>show('menu');
$('ccthi').addEventListener('keydown',e=>e.stopPropagation());$('ccset').onclick=()=>rtdb.ref('contest/meta/th').set(cleanTx($('ccthi').value).slice(0,80)).then(()=>{CCM.th=$('ccthi').value;ccRender()});$('cctog').onclick=()=>{const on=CCM.on!==false;rtdb.ref('contest/meta/on').set(!on).then(()=>{CCM.on=!on;ccRender()})};
$('repb').insertAdjacentHTML('beforebegin','<button id="ccb">Creator Contest</button>');$('ccb').onclick=()=>{if(!prof)return toast('Log in first');CCV='e';ccRender();ccLoad();show('ccs')};{const b=$('ccb');b.classList.add('mtile');b.style.setProperty('--ac','#ff8ae0')}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#menu .card>#ccb{grid-column:span 1;order:5;padding:14px 4px!important;font-size:12px!important;display:flex;flex-direction:column;align-items:center;gap:4px}#ccb::before{content:'🎨';font-size:24px}
.ccc{width:min(96vw,980px)!important;gap:12px!important}#ccown{display:flex;gap:6px}#ccown input{flex:1}#ccown button{width:auto!important;padding:8px 14px!important}
.ccf{display:flex;flex-direction:column;gap:10px}#ccty{flex-wrap:wrap}.ccgrid{display:grid;grid-template-columns:220px 1fr;gap:16px;align-items:start}@media(max-width:640px){.ccgrid{grid-template-columns:1fr}}
.ccpv{height:200px;border-radius:18px;background:radial-gradient(circle at 50% 40%,#3a2a66,#120c24);display:flex;align-items:center;justify-content:center;overflow:hidden;border:1px solid #ffffff1a}.ccpv.sm{height:120px}
.ccb{width:70%;height:70%;filter:drop-shadow(0 10px 16px #0008);animation:ccspin 6s linear infinite}@keyframes ccspin{to{transform:rotate(360deg)}}
.cctt{font:900 26px Impact,'Bebas Neue',system-ui,sans-serif;letter-spacing:2px;color:transparent;text-align:center;padding:0 10px}.ccpv.sm .cctt{font-size:18px}
.ccidea{font-size:64px}.cceff{position:relative;width:100%;height:100%}.cceff i{position:absolute;left:50%;top:60%;width:9px;height:9px;border-radius:50%;background:var(--c);box-shadow:0 0 10px var(--c);animation:cce0 1.6s calc(var(--i)*-.09s) infinite ease-out}
.cceff.s1 i{animation-name:cce1}.cceff.s2 i{animation-name:cce2;top:0}.cceff.s3 i{animation-name:cce3}
@keyframes cce0{from{transform:translate(-50%,-50%) rotate(calc(var(--i)*20deg)) translateY(0);opacity:1}to{transform:translate(-50%,-50%) rotate(calc(var(--i)*20deg)) translateY(-80px);opacity:0}}
@keyframes cce1{from{transform:translate(calc(-50% + (var(--i) - 9)*2px),0);opacity:1}to{transform:translate(calc(-50% + (var(--i) - 9)*7px),-110px);opacity:0}}
@keyframes cce2{from{transform:translate(calc((var(--i) - 9)*11px),0);opacity:1}to{transform:translate(calc((var(--i) - 9)*11px),190px);opacity:0}}
@keyframes cce3{from{transform:translate(-50%,-50%) rotate(calc(var(--i)*20deg)) translateY(-10px)}to{transform:translate(-50%,-50%) rotate(calc(var(--i)*20deg + 360deg)) translateY(-70px);opacity:.2}}
.ccopt{display:flex;flex-direction:column;gap:6px;text-align:left}.ccopt small{color:#a59fbc;margin-top:4px}.ccopt input,.ccopt textarea{width:100%;padding:10px;font:inherit}
.ccsw{display:flex;flex-wrap:wrap;gap:5px}.ccsw button{width:26px!important;height:26px;padding:0!important;border-radius:8px!important;border:2px solid #ffffff22!important;box-shadow:none!important}.ccsw button.on{border-color:#fff!important;transform:scale(1.12)}
.cclist{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;max-height:52vh;overflow:auto}.cce{display:flex;flex-direction:column;gap:4px;padding:10px;border-radius:16px;background:#ffffff0a;border:1px solid #ffffff1a;text-align:left}
.cce small{color:#a59fbc}.cce p{margin:2px 0;font-size:12px;color:#d8d2ea;word-break:break-word}.cce em{font-style:normal;font-size:12px;color:#ffd7b8}.cce.win{border-color:#ffd23a88;box-shadow:0 0 18px #ffd23a22}
.ccact{display:flex;gap:6px;margin-top:auto}.ccact button{width:auto!important;padding:6px 12px!important;font-size:12px!important}.ccv{background:#ffffff12!important;box-shadow:none!important}.ccv.on{background:#ff3d6e55!important}`}));
;

// ---------- 🐉 INK DRAGON: an original anime-style finisher (manga panels, speed lines, an ink dragon that dives through the hoop) ----------
Object.assign(EFFS,{inkdragon:['Ink Dragon',30000,'Cutscene · anime finisher · manga panels and an ink dragon']});
Object.assign(FXS,{inkdragon:{c:[0xff2a3a,0xffb7d5,0x111111,0xffffff],s:6,up:7,g:3,life:1.8,sz:.17}});Object.assign(CUTDUR,{inkdragon:9.4});
let PETAL=null;function ikPetalTex(){if(PETAL)return PETAL;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(32,32);g.rotate(.5);
  const gr=g.createRadialGradient(0,8,2,0,0,28);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#ffd0e2');g.fillStyle=gr;g.beginPath();g.moveTo(0,26);g.bezierCurveTo(-26,8,-16,-22,-4,-24);g.lineTo(0,-16);g.lineTo(4,-24);g.bezierCurveTo(16,-22,26,8,0,26);g.fill();
  PETAL=new THREE.CanvasTexture(c);return PETAL}
function mkInkDragon(){const g=new THREE.Group(),ink=new THREE.MeshStandardMaterial({color:0x050407,roughness:.38,metalness:.12,emissive:0x0c0003,emissiveIntensity:.5,fog:false}),belly=new THREE.MeshBasicMaterial({color:0xc8101e,fog:false}),
  red=new THREE.MeshBasicMaterial({color:0xff2a3a,fog:false}),bone=new THREE.MeshStandardMaterial({color:0xeae2d2,roughness:.45,fog:false}),N=90;
  const body=new THREE.InstancedMesh(new THREE.SphereGeometry(1,16,12),ink,N),bl=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),belly,N),sp=new THREE.InstancedMesh(new THREE.ConeGeometry(.5,1,6),red,Math.ceil(N/4));body.frustumCulled=bl.frustumCulled=sp.frustumCulled=false;body.castShadow=true;g.add(body,bl,sp);
  const hd=new THREE.Group(),m=(geo,mat,x,y,z,sx,sy,sz)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);if(sx)o.scale.set(sx,sy,sz);hd.add(o);return o};
  m(new THREE.SphereGeometry(1,18,14),ink,0,0,0,.62,.5,.85);m(new THREE.BoxGeometry(.62,.3,.8),ink,0,.02,.72);const jaw=new THREE.Group();jaw.position.set(0,-.12,.3);hd.add(jaw);
  const jw=new THREE.Mesh(new THREE.BoxGeometry(.55,.14,.78),ink);jw.position.set(0,-.06,.38);jaw.add(jw);
  for(let i=0;i<4;i++)[-1,1].forEach(s=>{const t=new THREE.Mesh(new THREE.ConeGeometry(.035,.14,5),bone);t.position.set(s*(.22-i*.03),-.16,.55+i*.13);t.rotation.x=Math.PI;hd.add(t);const b=t.clone();b.position.y=.03;b.rotation.x=0;jaw.add(b)});
  [-1,1].forEach(s=>{m(new THREE.SphereGeometry(.085,10,8),red,s*.26,.2,.42);const e=m(new THREE.SphereGeometry(.16,10,8),new THREE.MeshBasicMaterial({color:0xff2a3a,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),s*.26,.2,.42);
    const h=m(new THREE.ConeGeometry(.08,1.1,8),bone,s*.24,.42,-.35);h.rotation.set(-2.1,0,s*.25);const h2=m(new THREE.ConeGeometry(.05,.55,6),bone,s*.32,.25,-.25);h2.rotation.set(-1.8,0,s*.6);
    const pts=[V3(s*.25,-.06,1.02),V3(s*.7,-.1,.9),V3(s*1.1,-.35,.4),V3(s*1.35,-.2,-.3),V3(s*1.6,-.5,-.9)],wc=new THREE.CatmullRomCurve3(pts),wh=new THREE.Mesh(new THREE.TubeGeometry(wc,20,.022,5,false),red);hd.add(wh);
    for(let i=0;i<5;i++){const f=m(new THREE.ConeGeometry(.09,.7,5),red,s*(.2+i*.05),.12-i*.05,-.55-i*.12);f.rotation.set(-1.9+i*.1,0,s*(.5+i*.15))}});
  g.add(hd);return{g,body,bl,sp,hd,jaw,N}}
function inkCurve(){return new THREE.CatmullRomCurve3([V3(2.5,-4,H.z+9),V3(3,1,H.z+6.5),V3(4.8,3.6,H.z+1.5),V3(2.4,5.2,H.z-3.6),V3(-3,6.2,H.z-3.4),V3(-5,7.2,H.z+1.4),V3(-1.5,8.8,H.z+5),V3(3.2,9.8,H.z+2.6),V3(2.4,10.6,H.z-1.6),V3(-.4,9.6,H.z-.6),V3(H.x,RIM+3,H.z),V3(H.x,RIM-.6,H.z),V3(H.x,-3,H.z)],false,'centripetal',.5)}
WFX.inkdragon={setup(C){C.av0=[ARENA&&ARENA.visible,CITY&&CITY.visible];wInit(C,9.4);const g=C.g,sc=(LASTSC&&P.includes(LASTSC))?LASTSC:P[0],nm=String((sc&&sc.nm)||'PLAYER').slice(0,16);
  C.dr=mkInkDragon();g.add(C.dr.g);C.cv=inkCurve();C.cl=C.cv.getLength();C.dm=new THREE.Object3D();C.tmp=[V3(0,0,0),V3(0,0,0),V3(0,0,0),V3(0,0,0)];C.dr.g.visible=false;
  C.pet=wPool(C,700,.3,false,ikPetalTex());C.au=wPool(C,500,.26,true);C.ink=wPool(C,300,.32,false);C.L=fxLight(0);C.L.color.setHex(0xff2a3a);C.L2=fxLight(1);C.L2.color.setHex(0xffb7d5);
  C.sun=new THREE.Mesh(new THREE.CircleGeometry(14,64),new THREE.MeshBasicMaterial({color:0xe8101e,transparent:true,opacity:0,fog:false,depthWrite:false}));C.sun.position.set(-6,16,H.z-60);C.sun.lookAt(0,4,H.z+10);g.add(C.sun);
  C.ring=new THREE.Mesh(new THREE.RingGeometry(.7,1,64),new THREE.MeshBasicMaterial({color:0xff2a3a,transparent:true,opacity:0,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));C.ring.rotation.x=Math.PI/2;C.ring.position.set(H.x,RIM,H.z);g.add(C.ring);
  const o=C.ov=wOverlay(C,'z-index:9');o.classList.add('inkov');
  o.innerHTML='<div class="ik-lines"></div><div class="ik-big">必殺</div>'+
   '<div class="ik-pan"><div class="ik-p1"><div class="ik-ht"></div><b>'+esc(nm)+'</b><i>FINAL TECHNIQUE</i></div><div class="ik-p2"><div class="ik-sl"></div><b>奥義</b><i>INK DRAGON</i></div>'+
   '<div class="ik-p3"><svg viewBox="0 0 400 110" preserveAspectRatio="xMidYMid slice"><g id="ike"><path d="M38 62 Q112 14 186 52 Q112 86 38 62Z" fill="#fff"/><circle cx="118" cy="54" r="20" fill="#ff2a3a"/><circle cx="118" cy="54" r="20" fill="none" stroke="#000" stroke-width="3"/><ellipse cx="118" cy="54" rx="4.5" ry="15" fill="#000"/><circle cx="111" cy="46" r="4" fill="#fff"/><path d="M30 40 L120 18 L196 40 L120 28Z" fill="#000"/></g><use href="#ike" transform="translate(400,0) scale(-1,1)"/></svg></div></div>'+
   '<div class="ik-flash"></div><svg class="ik-slash" viewBox="0 0 1000 600" preserveAspectRatio="none"><path d="M-40 520 C 240 430, 560 220, 1040 60" stroke="#0a0a0a" stroke-width="64" fill="none" stroke-linecap="round"/><path d="M-40 520 C 240 430, 560 220, 1040 60" stroke="#ff2a3a" stroke-width="14" fill="none" stroke-linecap="round"/></svg>'+
   '<div class="ik-end"><b>一撃</b><i>INK DRAGON · ONE STRIKE</i></div><div class="ik-stamp"><b>得点</b><i>'+esc(nm)+'</i></div>';
  C.q=s=>o.querySelector(s);C.cvs=R&&R.domElement;C.extra=()=>{if(C.cvs)C.cvs.style.filter=''};
  const A=C.aud=mkAud();if(A){const taiko=(t,v)=>{aTone(A,95,t,.5,'sine',v||.45,38);aNoise(A,t,.18,(v||.45)*.5,900,120,'lowpass')},shing=(t,v)=>{aNoise(A,t,.35,v||.08,6500,9500,'bandpass');aTone(A,mid(100),t,.4,'sine',(v||.08)*.4)};
    taiko(0,.55);shing(.02,.1);aNoise(A,0,.5,.12,3000,300,'lowpass');[.82,1.14,1.48].forEach((t,i)=>{aNoise(A,t,.12,.16,2500,600,'bandpass');aTone(A,mid(40-i*2),t,.3,'square',.04)});shing(2.32,.12);
    aTone(A,130,2.6,1.4,'sawtooth',.09,55);aNoise(A,2.6,1.3,.14,500,120,'lowpass');
    const koto=[76,72,71,69,71,72,76,77,76,72,71,69,64,69,71,72];koto.forEach((m,i)=>{const t=2.7+i*.23;aTone(A,mid(m),t,.45,'triangle',.07);aTone(A,mid(m+12)*1.003,t,.22,'sine',.02)});
    for(let i=0;i<8;i++)taiko(2.7+i*.46,i%2?.22:.32);for(let i=0;i<10;i++)aNoise(A,5.4+i*.1,.09,.03+i*.008,3000,7000,'bandpass');
    taiko(6.45,.7);shing(6.45,.16);aNoise(A,6.45,1.1,.3,5000,300,'lowpass');aPad(A,[mid(64),mid(69),mid(71),mid(76)],6.6,2.6,.05,'triangle',2400);[64,69,71,76,77,81,83,88].forEach((m,i)=>aTone(A,mid(m),6.7+i*.09,.9,'triangle',.05))}
  wCam(C,t=>{const w=t<.88?0:t<8.7?1:1-sm(cl((t-8.7)/.6,0,1));const hd=C.dr.hd.position;
    if(t<6.05){const a=.7+(t-2.4)*.42,r=lp(14,11.5,sm(cl((t-2.4)/3,0,1))),lk=t<2.6?V3(0,7,H.z):V3(lp(H.x,hd.x,.45),lp(RIM+2,hd.y,.5),lp(H.z,hd.z,.45));return[Math.sin(a)*r,lp(3.4,5.6,sm(cl((t-2.4)/3,0,1))),H.z+Math.cos(a)*r,lk.x,lk.y,lk.z,58,w]}
    const p=sm(cl((t-6.05)/.4,0,1)),q=sm(cl((t-6.9)/1.8,0,1));return[lp(1.5,0,p)+q*1.5,lp(3,1.6,p)+q*1.4,lp(H.z+9,H.z+6.2,p)+q*3,0,lp(RIM+.8,RIM-.2,p)+q*1.2,H.z,lp(52,46,p)+q*8,w]})},
 tick(C,dt){const t=C.t,dr=C.dr,k=t<.88?0:1-sm(cl((t-8.6)/.7,0,1)),q=C.q;
  if(SKY)SKY.material.color.setRGB(lp(1,.16,k),lp(1,.015,k),lp(1,.04,k));S.fog.color.setRGB(lp(.6,.1,k),lp(.62,.01,k),lp(.66,.025,k));C.sun.visible=k>.02;C.sun.material.opacity=k;C.sun.scale.setScalar(1+.02*Math.sin(t*3));if(FLOORM)FLOORM.material.color.setRGB(lp(1,.18,k),lp(1,.14,k),lp(1,.16,k));
  // manga freeze-frame
  if(ARENA)ARENA.visible=t<.88?!!C.av0[0]:false;if(CITY)CITY.visible=t<.88?!!C.av0[1]:false;
  if(C.cvs)C.cvs.style.filter=t<.9||(C.hit&&t-C.hit<.3)?'grayscale(1) contrast(1.7) brightness(1.1)':'';
  const ln=q('.ik-lines');ln.style.opacity=String(t<.95?1:t>2.5&&t<6.3?.55*(1-sm(cl((t-3)/.6,0,1)))+(C.hit?0:sm(cl((t-5.6)/.5,0,1))*.7):C.hit&&t-C.hit<1.1?1-sm(cl((t-C.hit-.5)/.6,0,1)):0);ln.style.setProperty('--r',(Math.random()*8|0)+'deg');
  const bg=q('.ik-big'),bu=cl(t/.18,0,1);bg.style.opacity=String(t<.85?1:0);bg.style.transform='translate(-50%,-50%) scale('+(2.2-1.2*easeB(bu))+') rotate(-6deg)';
  const pa=(s,a,from)=>{const e=q(s),u=easeB(cl((t-a)/.28,0,1)),out=sm(cl((t-2.32)/.25,0,1));e.style.transform=from+'('+((1-u)*110)+'%) scale('+(1+out*.15)+')';e.style.opacity=String((t>=a?1:0)*(1-out))};
  q('.ik-pan').style.display=t>.78&&t<2.6?'block':'none';pa('.ik-p1',.8,'translateX(-');pa('.ik-p2',1.12,'translateX(');pa('.ik-p3',1.46,'translateY(');
  q('.ik-pan').style.background=t<2.32?'#000':'transparent';q('.ik-p3').style.setProperty('--z',String(1+cl((t-1.46)/.9,0,1)*.25));
  // dragon flight
  const p=cl((t-2.45)/4.1,0,2),u=p*p*.25+p*.75;dr.g.visible=t>2.4;const N=dr.N,sp=.33/N,T=C.tmp;let shown=0;
  const at=(v,o)=>{if(v<=1)return C.cv.getPointAt(Math.max(0,v),o);C.cv.getPointAt(1,o);o.y-=(v-1)*C.cl;return o};
  for(let i=0;i<N;i++){const v=u-.012-i*sp,f=1-i/N,r=v<0?0:.1+.58*Math.pow(f,.5)*(i<6?.75+i*.04:1);at(v,T[0]);at(v+.004,T[1]);T[2].subVectors(T[1],T[0]).normalize();
    C.dm.position.copy(T[0]);C.dm.scale.setScalar(T[0].y<-.7?0:r);C.dm.scale.z*=1.25;C.dm.lookAt(T[1]);C.dm.updateMatrix();dr.body.setMatrixAt(i,C.dm.matrix);
    const up=T[3].set(0,1,0);up.addScaledVector(T[2],-up.dot(T[2])).normalize();C.dm.position.addScaledVector(up,-r*.32);C.dm.scale.multiplyScalar(.82);C.dm.updateMatrix();dr.bl.setMatrixAt(i,C.dm.matrix);
    if(i%4===0){const dir=up.multiplyScalar(1).addScaledVector(T[2],-.7).normalize();
      C.dm.position.copy(T[0]).addScaledVector(dir,r*.9);C.dm.quaternion.setFromUnitVectors(V3(0,1,0),dir);C.dm.scale.set(r*.5,T[0].y<-.7||v<0?0:r*1.1,r*.5);C.dm.updateMatrix();dr.sp.setMatrixAt(i>>2,C.dm.matrix)}
    if(v>0&&T[0].y>-.3)shown++;if(v>0&&Math.random()<.05&&T[0].y>0)C.au.emit(T[0].x+(Math.random()-.5)*r,T[0].y+(Math.random()-.5)*r,T[0].z+(Math.random()-.5)*r,(Math.random()-.5),.6,(Math.random()-.5),.7,Math.random()<.8?0xff2a3a:0xffb7d5)}
  dr.body.instanceMatrix.needsUpdate=true;dr.bl.instanceMatrix.needsUpdate=true;dr.sp.instanceMatrix.needsUpdate=true;
  at(u,T[0]);at(u+.006,T[1]);dr.hd.position.copy(T[0]);dr.hd.lookAt(T[1]);dr.hd.visible=T[0].y>-.8&&u>0;dr.hd.scale.setScalar(1.55);dr.jaw.rotation.x=.25+.2*Math.sin(t*9)+(t>5.9&&!C.hit?.35:0);
  if(!C.em&&dr.hd.position.y>0&&t>2.4){C.em=1;SHK=.5;C.ink.burst(dr.hd.position.x,.2,dr.hd.position.z,160,7,7,1.3,[0x0a0a0a,0x1a0a10,0x2a0006],1);C.pet.burst(dr.hd.position.x,.4,dr.hd.position.z,120,6,6,2,[0xffb7d5,0xff8ab8,0xffffff],1)}
  if(!C.hit&&u>.8&&dr.hd.position.y<RIM){C.hit=t;SHK=.95;C.pet.burst(H.x,RIM,H.z,420,10,8,2.6,[0xffb7d5,0xff8ab8,0xffffff,0xffd0e2],1.2);C.au.burst(H.x,RIM,H.z,300,12,6,1.2,[0xff2a3a,0xffffff],1);C.ink.burst(H.x,RIM,H.z,200,9,5,1.4,[0x0a0a0a,0x2a0006],1)}
  // impact frames
  const h=C.hit?t-C.hit:-1,fl=q('.ik-flash');fl.style.opacity=h>=0&&h<.36&&((h/.06|0)%2===0)?'1':'0';
  const sl=q('.ik-slash'),su=cl((h-.1)/.2,0,1),so=1-sm(cl((h-1.1)/.5,0,1));sl.style.opacity=String(h>.1?so:0);sl.querySelectorAll('path').forEach(pp=>{pp.style.strokeDashoffset=String(1300*(1-su))});
  const en=q('.ik-end'),eu=easeB(cl((h-.28)/.3,0,1)),eo=h>.28?1-sm(cl((h-2)/.5,0,1)):0;en.style.opacity=String(eo);en.style.transform='translate(-50%,-50%) scale('+(1.8-.8*eu)+')';
  const st=q('.ik-stamp'),stu=cl((h-.75)/.14,0,1);st.style.opacity=String(h>.75?eo:0);st.style.transform='rotate(-12deg) scale('+(2.6-1.6*stu)+')';
  if(C.hit&&h<1.2){const r=cl(h/1.1,0,1);C.ring.scale.setScalar(1+r*14);C.ring.material.opacity=(1-r)*.95}else C.ring.material.opacity=0;
  // petals drifting all through the dragon part
  if(t>2.4&&t<8.6)for(let i=0;i<3;i++)C.pet.emit((Math.random()-.5)*22,12,H.z+(Math.random()-.5)*18,1.5+Math.random(),-1.6,(Math.random()-.5),3.2,Math.random()<.75?0xffb7d5:0xffffff);
  C.pet.tick(dt,1.2,.9);C.au.tick(dt,-1,.5);C.ink.tick(dt,9,.4);
  C.L.position.copy(dr.hd.position);C.L.intensity=t>2.4?3.5*k:0;C.L2.position.set(H.x,RIM+1,H.z+2);C.L2.intensity=C.hit?Math.max(0,6*(1-h/1.5))*k:0}};
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.inkov{overflow:hidden;font-family:'Yu Mincho','Hiragino Mincho ProN','Noto Serif CJK JP','Noto Serif JP','Noto Serif CJK SC',serif}
.ik-lines{position:absolute;inset:-20%;background:repeating-conic-gradient(from var(--r,0deg) at 50% 50%,#000 0 .7deg,transparent .7deg 3.2deg,#000 3.2deg 3.5deg,transparent 3.5deg 6deg);-webkit-mask-image:radial-gradient(circle at 50% 50%,transparent 26%,#000 62%);mask-image:radial-gradient(circle at 50% 50%,transparent 26%,#000 62%);opacity:0}
.ik-big{position:absolute;left:50%;top:48%;font-weight:900;font-size:min(34vw,46vh);line-height:1;color:#fff;-webkit-text-stroke:min(1vw,10px) #000;paint-order:stroke;text-shadow:12px 12px 0 #ff2a3a,0 0 40px #ff2a3a88;letter-spacing:-.04em;white-space:nowrap}
.ik-pan{position:absolute;inset:0;display:none}.ik-pan>div{position:absolute;inset:0;opacity:0;overflow:hidden}
.ik-p1{clip-path:polygon(1% 1.5%,61% 1.5%,51% 47%,1% 55%);background:#fff}.ik-p1 .ik-ht{position:absolute;inset:0;background:radial-gradient(#0004 1.5px,transparent 2px) 0 0/9px 9px,linear-gradient(105deg,transparent 40%,#ff2a3a33 40% 52%,transparent 52%)}
.ik-p1 b{position:absolute;left:4%;top:12%;font:italic 900 clamp(36px,8.5vw,120px) Impact,'Oswald',system-ui,sans-serif;color:#0a0a0a;letter-spacing:2px;transform:skewX(-8deg);text-shadow:6px 6px 0 #ff2a3a;max-width:52%;line-height:1;word-break:break-all}
.ik-p1 i{position:absolute;left:5%;top:calc(14% + clamp(40px,9vw,130px));font:700 clamp(12px,1.8vw,22px) 'Oswald',system-ui,sans-serif;letter-spacing:8px;color:#333;font-style:normal}
.ik-p2{clip-path:polygon(63% 1.5%,99% 1.5%,99% 61%,53.5% 49%);background:#c8101e}.ik-p2 .ik-sl{position:absolute;inset:-30%;background:repeating-linear-gradient(115deg,#0000 0 18px,#0003 18px 21px)}
.ik-p2 b{position:absolute;right:6%;top:4%;writing-mode:vertical-rl;font-weight:900;font-size:min(16vw,26vh);line-height:1;color:#fff;-webkit-text-stroke:6px #000;paint-order:stroke}
.ik-p2 i{position:absolute;right:calc(8% + min(16vw,26vh));top:8%;writing-mode:vertical-rl;font:900 clamp(14px,2.4vw,30px) 'Oswald',Impact,system-ui,sans-serif;letter-spacing:6px;color:#000;font-style:normal;background:#fff;padding:8px 4px}
.ik-p3{clip-path:polygon(1% 57.5%,52.5% 51.5%,99% 63.5%,99% 98.5%,1% 98.5%);background:radial-gradient(ellipse at 50% 70%,#2a0006,#000 70%)}
.ik-p3 svg{position:absolute;left:0;right:0;bottom:2%;width:100%;height:42%;transform:scale(var(--z,1));filter:drop-shadow(0 0 14px #ff2a3a)}
.ik-flash{position:absolute;inset:0;background:#fff;mix-blend-mode:difference;opacity:0}
.ik-slash{position:absolute;inset:0;width:100%;height:100%;opacity:0}.ik-slash path{stroke-dasharray:1300;stroke-dashoffset:1300}
.ik-end{position:absolute;left:50%;top:45%;display:flex;flex-direction:column;align-items:center;opacity:0}.ik-end b{font-weight:900;font-size:min(26vw,36vh);line-height:1;color:#0a0a0a;-webkit-text-stroke:min(.8vw,8px) #fff;paint-order:stroke;text-shadow:0 0 30px #ff2a3a}
.ik-end i{font:900 clamp(14px,2.6vw,32px) 'Oswald',Impact,system-ui,sans-serif;letter-spacing:8px;color:#fff;font-style:normal;background:#c8101e;padding:4px 16px;margin-top:6px;transform:skewX(-10deg)}
.ik-stamp{position:absolute;right:7%;bottom:12%;width:min(22vw,180px);aspect-ratio:1;border:min(1vw,8px) solid #d0101e;border-radius:10px;color:#d0101e;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0;background:#fff2;mix-blend-mode:normal}
.ik-stamp b{font-weight:900;font-size:min(9vw,72px);line-height:1}.ik-stamp i{font:900 min(2.4vw,18px) 'Oswald',system-ui,sans-serif;font-style:normal;letter-spacing:2px;max-width:90%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`}));
;

// ---------- 📐 the menu always fits the screen (shrinks to fit short laptop screens instead of getting cut off) ----------
function fitMenu(){const sc=$('menu');if(!sc||sc.classList.contains('hide'))return;const c=sc.querySelector('.card');if(!c)return;
  const prev=c.style.zoom;c.style.zoom='';const H=innerHeight-Math.max(16,innerHeight*.03),h=c.offsetHeight;let s=h>H?Math.max(.58,H/h):1;s=Math.floor(s*1000)/1000;
  const v=s<1?String(s):'';if(c.style.zoom!==v)c.style.zoom=v;if(!v&&prev)c.style.zoom='';if(s<1)sc.scrollTop=0}
try{new MutationObserver(()=>{if(!$('menu').classList.contains('hide'))requestAnimationFrame(()=>{fitMenu();setTimeout(fitMenu,250)})}).observe($('menu'),{attributes:true,attributeFilter:['class']})}catch(e){}
addEventListener('resize',()=>{clearTimeout(fitMenu.t);fitMenu.t=setTimeout(fitMenu,80)});document.addEventListener('fullscreenchange',()=>setTimeout(fitMenu,120));
setInterval(()=>{if(!running)fitMenu()},2500);setTimeout(fitMenu,600);
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`#menu{overflow-x:hidden}#menu>.card{transform-origin:50% 0}
@media (max-height:820px){#menu .card{gap:8px!important;padding:18px 22px!important}#menu .card>.mtile{padding:10px 4px!important}#menu .card>.mtile::before{width:36px!important;height:36px!important;font-size:19px!important}#menu .card>#online,#menu .card>#bot,#menu .card>#rankb,#menu .card>#wintb{padding:16px 12px!important}}`}));
;

// ---------- 🧬 more build points: earn up to 15 extra attribute points (25 → 40) ----------
const BPMAX=15,BPBUY=[2500,7500,20000];
function bpSources(){const s=ECO.st2||{},w=s.wins||0,pk=(myRk().pk||1000),q=ECO.qcl||0,b=ECO.bpb|0,own=!!(prof&&prof.id===1);let done=[];try{done=wx().done||[]}catch(e){}
  const nS=typeof GL0!=='undefined'?GL0.length:20,nD=typeof GLD!=='undefined'?GLD.length:15,sf=done.filter(i=>i<100).length,dp=done.filter(i=>i>100).length;
  const T=(ic,nm,marks)=>({ic,nm,marks,got:own?marks.length:marks.filter(m=>m.ok).length});
  return[T('🏆','Win games',[25,75,150,300].map(n=>({l:n+' wins',ok:w>=n}))),T('📈','Reach a ranked tier (best ever)',[[1100,'Gold'],[1500,'Diamond'],[1900,'Legend']].map(([e,l])=>({l,ok:pk>=e}))),
    T('📜','Claim quests',[10,30,60].map(n=>({l:n+' quests',ok:q>=n}))),T('❄️','Break Glacier blocks',[{l:'All Surface blocks',ok:sf>=nS},{l:'All Frozen Depths',ok:dp>=nD}]),
    {ic:'🪙',nm:'Training (coins)',marks:[0,1,2].map(i=>({l:'🪙 '+BPBUY[i].toLocaleString(),ok:b>i})),got:own?3:Math.min(3,b),buy:1}]}
function bpBonus(){return Math.min(BPMAX,bpSources().reduce((a,x)=>a+x.got,0))}
function bldCap(){return APTS+bpBonus()}
// count quests as they're claimed
{const _rq=renderQuests;renderQuests=function(){try{const q=ECO.qs;if(q){const ids=ECO.qids||(ECO.qids=[]);let ch=0;[q.d,q.w].forEach(b=>b&&b.list&&b.list.forEach((x,i)=>{const id=b.key+'#'+i;if(x.claimed&&!ids.includes(id)){ids.push(id);ECO.qcl=(ECO.qcl||0)+1;ch=1}}));
  const keep=[q.d&&q.d.key,q.w&&q.w.key];ECO.qids=ids.filter(id=>keep.includes(id.split('#')[0]));if(ch){ecoSave();bpCheck()}}}catch(e){}return _rq.apply(this,arguments)}}
ECO_F.push('qcl','qids','bpb','bpn');
function bpCheck(){if(!prof)return;const n=bpBonus();if(ECO.bpn==null){ECO.bpn=n;return}if(n>ECO.bpn){toast('🧬 You earned '+(n-ECO.bpn>1?(n-ECO.bpn)+' build points':'a build point')+'! Spend '+(n-ECO.bpn>1?'them':'it')+' in Builds.');ECO.bpn=n;ecoSave()}}
{const _eg=endGame;endGame=function(){const r=_eg.apply(this,arguments);setTimeout(bpCheck,1500);return r}}
setInterval(()=>{if(!running)bpCheck()},20000);
{const _rb=renderBld;renderBld=function(){_rb.apply(this,arguments);try{const sub=document.querySelector('#blds .chh .sub');if(sub)sub.innerHTML='Spread <b>'+bldCap()+'</b> points across your attributes'+(bpBonus()?' <span class="bpx">(+'+bpBonus()+' earned)</span>':'')+' and pick up to '+BSLOTS+' badges. Save up to 3 builds and switch any time.';
  let box=$('bpbox');if(!box){box=document.createElement('div');box.id='bpbox';const at=$('bldbad');at.parentNode.insertBefore(box,at.nextSibling)}
  const S=bpSources();box.innerHTML='<h3 class="bldh">➕ Get more points <small>'+bpBonus()+' / '+BPMAX+' extra</small></h3><div class="bpg">'+S.map((x,i)=>'<div class="bpr"><i>'+x.ic+'</i><div><b>'+x.nm+'</b><small>'+x.marks.map(m=>'<span class="'+(m.ok||x.got>=x.marks.length?'ok':'')+'">'+(m.ok||x.got>=x.marks.length?'✓ ':'')+m.l+'</span>').join('')+'</small></div><em>'+x.got+'/'+x.marks.length+'</em>'+(x.buy&&x.got<3?'<button id="bpbuy">Buy</button>':'')+'</div>').join('')+'</div>';
  const bb=$('bpbuy');if(bb)bb.onclick=()=>{const n=ECO.bpb|0,c=BPBUY[n];if(n>=3)return;if(ECO.coins<c)return toast('You need 🪙 '+c.toLocaleString());if(!confirm('Buy +1 build point for 🪙 '+c.toLocaleString()+'?'))return;ECO.coins-=c;ECO.bpb=n+1;ECO.bpn=bpBonus();$('cn').textContent=ECO.coins;ecoSave(2);toast('🧬 +1 build point');renderBld()}}catch(e){console.warn('bp',e)}}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`.bpx{color:#7dff9a;font-weight:700}.bpg{display:flex;flex-direction:column;gap:6px}.bpr{display:grid;grid-template-columns:34px 1fr auto auto;gap:10px;align-items:center;padding:8px 12px;border-radius:12px;background:#ffffff0a;border:1px solid #ffffff14;text-align:left}
.bpr i{font-style:normal;font-size:22px}.bpr b{display:block;font-size:14px}.bpr small{display:flex;flex-wrap:wrap;gap:4px;color:#a59fbc;font-size:11px;margin-top:2px}.bpr small span{padding:1px 7px;border-radius:8px;background:#ffffff10}.bpr small span.ok{background:#3dff7a26;color:#9dffb8}
.bpr em{font-style:normal;font-weight:700;color:#ffd7b8}.bpr button{width:auto!important;padding:7px 14px!important;font-size:12px!important}`}));
;

// ---------- 😀 emoji: :shortcodes:, autocomplete and a picker (used in Messages, chat, comments…) ----------
const EMOC=[['😀','Faces',`smile 😄 grin 😁 joy 😂 rofl 🤣 sweat_smile 😅 laughing 😆 wink 😉 blush 😊 slight_smile 🙂 upside_down 🙃 heart_eyes 😍 star_struck 🤩 kissing_heart 😘 yum 😋 stuck_out_tongue 😛 zany 🤪 sunglasses 😎 nerd 🤓 thinking 🤔 raised_eyebrow 🤨 neutral 😐 expressionless 😑 unamused 😒 roll_eyes 🙄 smirk 😏 grimacing 😬 relieved 😌 pensive 😔 sleepy 😪 sleeping 😴 drooling 🤤 hot 🥵 cold 🥶 dizzy 😵 exploding_head 🤯 cowboy 🤠 partying 🥳 innocent 😇 money_mouth 🤑 hugging 🤗 shushing 🤫 saluting 🫡 melting 🫠 flushed 😳 confused 😕 sweat 😓 yawning 🥱 pleading 🥺 sob 😭 cry 😢 scream 😱 angry 😠 rage 😡 cursing 🤬 skull 💀 clown 🤡 ghost 👻 alien 👽 robot 🤖 poop 💩 smiling_imp 😈 moai 🗿 eyes 👀 face_palm 🤦 shrug 🤷`],
 ['👍','Hands',`thumbsup 👍 +1 👍 thumbsdown 👎 -1 👎 clap 👏 wave 👋 ok_hand 👌 v ✌️ crossed_fingers 🤞 muscle 💪 pray 🙏 handshake 🤝 raised_hands 🙌 point_up ☝️ point_right 👉 point_left 👈 fist 👊 punch 👊 call_me 🤙 metal 🤘 writing_hand ✍️ brain 🧠 goat 🐐 cap 🧢 nails 💅`],
 ['❤️','Symbols',`heart ❤️ orange_heart 🧡 yellow_heart 💛 green_heart 💚 blue_heart 💙 purple_heart 💜 black_heart 🖤 white_heart 🤍 broken_heart 💔 sparkling_heart 💖 two_hearts 💕 fire 🔥 100 💯 sparkles ✨ star ⭐ star2 🌟 boom 💥 zap ⚡ snowflake ❄️ rainbow 🌈 sun ☀️ moon 🌙 rocket 🚀 crown 👑 gem 💎 money_bag 💰 dollar 💵 check ✅ x ❌ warning ⚠️ question ❓ exclamation ❗ bangbang ‼️ no_entry ⛔ ice 🧊 hole 🕳️ ringed_planet 🪐 milky_way 🌌 comet ☄️`],
 ['🏀','Sports',`basketball 🏀 trophy 🏆 medal 🏅 first_place 🥇 second_place 🥈 third_place 🥉 soccer ⚽ football 🏈 baseball ⚾ tennis 🎾 volleyball 🏐 goal 🥅 video_game 🎮 joystick 🕹️ dart 🎯 stopwatch ⏱️ runner 🏃 sneaker 👟 shirt 👕 tada 🎉 confetti 🎊 gift 🎁 balloon 🎈 christmas_tree 🎄 snowman ⛄ santa 🎅`],
 ['🐶','Animals & food',`dog 🐶 cat 🐱 fox 🦊 lion 🦁 tiger 🐯 bear 🐻 panda 🐼 monkey 🐵 see_no_evil 🙈 frog 🐸 penguin 🐧 eagle 🦅 shark 🦈 snake 🐍 dragon 🐉 unicorn 🦄 chicken 🐔 pizza 🍕 burger 🍔 fries 🍟 taco 🌮 hotdog 🌭 cookie 🍪 cake 🎂 donut 🍩 icecream 🍦 popcorn 🍿 apple 🍎 cheese 🧀 drink 🥤 coffee ☕ salt 🧂`]];
const EMO={},EMOL=[];EMOC.forEach(([ic,nm,str])=>{const a=str.trim().split(/\s+/);for(let i=0;i+1<a.length;i+=2){if(!EMO[a[i]]){EMO[a[i]]=a[i+1]}EMOL.push([a[i],a[i+1],nm])}});
function emojify(s){return String(s==null?'':s).replace(/:([a-z0-9_+\-]{1,24}):/gi,(m,k)=>EMO[k.toLowerCase()]||m)}
{const _ct=cleanTx;cleanTx=function(s){return _ct(emojify(s))}}
function emoRecent(){try{return JSON.parse(localStorage.getItem('hoops.emorec')||'[]').slice(0,24)}catch(e){return[]}}
function emoUse(e){try{const r=emoRecent().filter(x=>x!==e);r.unshift(e);localStorage.setItem('hoops.emorec',JSON.stringify(r.slice(0,24)))}catch(x){}}
function emoOnly(s){const t=String(s||'').replace(/\s/g,'');if(!t||t.length>24)return false;try{return /^(\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u200d|\ufe0f|\u20e3|[0-9#*])+$/u.test(t)&&[...t].filter(c=>/\p{Extended_Pictographic}/u.test(c)).length<=4}catch(e){return false}}
let EMOP=null;
function emoPicker(anchor,onPick){const p=EMOP||(EMOP=document.body.appendChild(Object.assign(document.createElement('div'),{id:'emop',className:'hide'})));
  if(!p.classList.contains('hide')&&p._a===anchor){p.classList.add('hide');return}p._a=anchor;p._pick=onPick;let cat=emoRecent().length?'r':0,q='';
  const draw=()=>{const rec=emoRecent(),list=q?EMOL.filter(([k])=>k.includes(q)).map(x=>x[1]):cat==='r'?rec:EMOL.filter(x=>x[2]===EMOC[cat][1]).map(x=>x[1]),uniq=[...new Set(list)];
    p.innerHTML='<input placeholder="Search emoji (fire, goat, skull…)" value="'+esc(q)+'"><div class="emot">'+(rec.length?'<button data-c="r" class="'+(cat==='r'&&!q?'on':'')+'" title="Recent">🕘</button>':'')+EMOC.map((c,i)=>'<button data-c="'+i+'" class="'+(cat===i&&!q?'on':'')+'" title="'+c[1]+'">'+c[0]+'</button>').join('')+'</div>'+
      '<div class="emog">'+(uniq.length?uniq.map(e=>'<button title=":'+esc((EMOL.find(x=>x[1]===e)||[''])[0])+':">'+e+'</button>').join(''):'<p class="help">No emoji found</p>')+'</div>';
    const inp=p.querySelector('input');inp.oninput=()=>{q=inp.value.toLowerCase().replace(/[^a-z0-9_+\-]/g,'');const pos=inp.selectionStart;draw();const i2=p.querySelector('input');i2.focus();i2.setSelectionRange(pos,pos)};inp.onkeydown=e=>{e.stopPropagation();if(e.key==='Escape')p.classList.add('hide');if(e.key==='Enter'){const b=p.querySelector('.emog button');if(b)b.click()}};
    p.querySelectorAll('.emot button').forEach(b=>b.onclick=()=>{cat=b.dataset.c==='r'?'r':+b.dataset.c;q='';draw()});
    p.querySelectorAll('.emog button').forEach(b=>b.onclick=()=>{const e=b.textContent;emoUse(e);p.classList.add('hide');try{p._pick(e)}catch(x){}})};
  draw();p.classList.remove('hide');const r=anchor.getBoundingClientRect(),W=Math.min(340,innerWidth-16);p.style.width=W+'px';p.style.left=Math.max(8,Math.min(innerWidth-W-8,r.left+r.width/2-W/2))+'px';
  const below=r.top<300;p.style.top=below?(r.bottom+8)+'px':'';p.style.bottom=below?'':(innerHeight-r.top+8)+'px'}
document.addEventListener('mousedown',e=>{if(EMOP&&!EMOP.classList.contains('hide')&&!EMOP.contains(e.target)&&e.target!==EMOP._a&&!(EMOP._a&&EMOP._a.contains(e.target)))EMOP.classList.add('hide')});
function insertAtCursor(inp,t){const a=inp.selectionStart??inp.value.length,b=inp.selectionEnd??a;inp.value=(inp.value.slice(0,a)+t+inp.value.slice(b)).slice(0,+inp.maxLength>0?+inp.maxLength:9999);const c=Math.min(inp.value.length,a+t.length);inp.focus();inp.setSelectionRange(c,c)}
// typing ":fi" shows matching emoji; Tab / Enter / click picks one
function emoAC(inp){if(inp._emoac)return;inp._emoac=1;const box=document.createElement('div');box.className='emoac hide';if(getComputedStyle(inp.parentNode).position==='static')inp.parentNode.style.position='relative';inp.parentNode.append(box);let L=[],sel=0;
  const upd=()=>{const pre=inp.value.slice(0,inp.selectionStart),m=pre.match(/(^|\s):([a-z0-9_+\-]{2,})$/i);if(!m){box.classList.add('hide');L=[];return}const q=m[2].toLowerCase();L=EMOL.filter(([k])=>k.startsWith(q)).concat(EMOL.filter(([k])=>!k.startsWith(q)&&k.includes(q))).filter((x,i,a)=>a.findIndex(y=>y[1]===x[1])===i).slice(0,7);
    if(!L.length){box.classList.add('hide');return}sel=Math.min(sel,L.length-1);box.innerHTML=L.map(([k,e],i)=>'<button class="'+(i===sel?'on':'')+'" data-i="'+i+'">'+e+' <small>:'+esc(k)+':</small></button>').join('');box.classList.remove('hide');
    box.querySelectorAll('button').forEach(b=>b.onmousedown=ev=>{ev.preventDefault();pick(+b.dataset.i)})};
  const pick=i=>{const x=L[i];if(!x)return;const a=inp.selectionStart,pre=inp.value.slice(0,a).replace(/:([a-z0-9_+\-]{2,})$/i,''),post=inp.value.slice(a);inp.value=pre+x[1]+' '+post;const c=pre.length+x[1].length+1;inp.setSelectionRange(c,c);emoUse(x[1]);box.classList.add('hide');L=[]};
  inp.addEventListener('input',()=>{sel=0;upd()});inp.addEventListener('blur',()=>setTimeout(()=>box.classList.add('hide'),120));
  inp.addEventListener('keydown',e=>{if(!L.length||box.classList.contains('hide'))return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();e.stopImmediatePropagation();sel=(sel+(e.key==='ArrowDown'?1:L.length-1))%L.length;upd()}
    else if(e.key==='Tab'||e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();pick(sel)}else if(e.key==='Escape'){e.stopImmediatePropagation();box.classList.add('hide');L=[]}},true)}

// ---------- 💬 Messages upgrade: photos, replies, edits, reactions, emoji ----------
let DMIMG={},DMCTX=null,DMLAST='',DMMSG={};
const DMQR=['❤️','😂','🔥','💀','👍','😮'];
$('dmf').insertAdjacentHTML('afterbegin','<button id="dmimgb" class="dmib" title="Send a photo">📷</button><button id="dmemob" class="dmib" title="Emoji">😊</button><input id="dmfile" type="file" accept="image/*" hidden>');
$('dmf').insertAdjacentHTML('beforebegin','<div id="dmctx" class="hide"></div>');
emoAC($('dmin'));
$('dmemob').onclick=()=>emoPicker($('dmemob'),e=>insertAtCursor($('dmin'),e));
$('dmimgb').onclick=()=>{if(!DMV.other||DMV.spy)return;$('dmfile').value='';$('dmfile').click()};
$('dmfile').onchange=()=>{const f=$('dmfile').files&&$('dmfile').files[0];if(f)dmSendImage(f)};
$('dmin').addEventListener('paste',e=>{const it=[...((e.clipboardData&&e.clipboardData.items)||[])].find(x=>x.type&&x.type.startsWith('image/'));if(it){e.preventDefault();const f=it.getAsFile();if(f)dmSendImage(f)}});
$('dmt').addEventListener('dragover',e=>{if(DMV.other&&!DMV.spy)e.preventDefault()});$('dmt').addEventListener('drop',e=>{const f=[...((e.dataTransfer&&e.dataTransfer.files)||[])].find(x=>x.type.startsWith('image/'));if(f&&DMV.other&&!DMV.spy){e.preventDefault();dmSendImage(f)}});
function dmSetCtx(c){DMCTX=c;const b=$('dmctx');if(!c){b.classList.add('hide');b.innerHTML='';if(c===null&&$('dmin').dataset.ed){$('dmin').value='';delete $('dmin').dataset.ed}return}
  b.innerHTML=(c.ed?'✏️ <b>Editing message</b>':'↩ Replying to <b>'+esc(c.n)+'</b>: <span>'+esc(c.s)+'</span>')+'<button title="Cancel">✕</button>';b.classList.remove('hide');b.querySelector('button').onclick=()=>{dmSetCtx(null);$('dmin').focus()};
  if(c.ed){$('dmin').value=c.old;$('dmin').dataset.ed='1'}$('dmin').focus()}
function dmSnip(m){return(m.img&&(!m.m||m.m==='📷 Photo')?'📷 Photo':String(m.m||'')).slice(0,60)}
async function dmImgLoad(cid,id){if(DMIMG[id]&&DMIMG[id]!=='err')return DMIMG[id];DMIMG[id]='loading';try{const s=await withTO(rtdb.ref('dmimg/'+cid+'/'+id).once('value'),15000,'Photo');const v=s.val();DMIMG[id]=(v&&v.d)||'err'}catch(e){DMIMG[id]='err'}
  document.querySelectorAll('img.dmpic[data-i="'+id+'"]').forEach(im=>{if(DMIMG[id]!=='err')im.src=DMIMG[id];else im.replaceWith(Object.assign(document.createElement('em'),{className:'dmpicx',textContent:'📷 Photo unavailable'}))});return DMIMG[id]}
function dmCompress(file){return new Promise((res,rej)=>{if(file.size>15e6)return rej(new Error('That picture is too big (15 MB max)'));const url=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(url);let mx=900,q=.78,out='';
    for(let t=0;t<9;t++){const s=Math.min(1,mx/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*s)),h=Math.max(1,Math.round(im.naturalHeight*s)),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);
      out=c.toDataURL('image/jpeg',q);if(out.length<=140000)return res(out);if(q>.5)q-=.12;else mx=Math.round(mx*.78)}rej(new Error('Could not shrink that picture'))};im.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('That file isn’t a picture we can read'))};im.src=url})}
function dmImgQuota(){try{const d=new Date().toDateString(),o=JSON.parse(localStorage.getItem('hoops.dmimgc')||'{}');return o.d===d?o.n|0:0}catch(e){return 0}}
async function dmSendImage(file){const k=DMV.other;if(!k||DMV.spy)return;if(dmImgQuota()>=20&&!isOwner())return toast('You can send 20 photos a day');
  const cid=cidOf(uid,k);toast('📷 Sending photo…');try{const d=await dmCompress(file),r=await withTO(rtdb.ref('dmimg/'+cid).push({f:uid,d,t:TS()}),20000,'Uploading');DMIMG[r.key]=d;
    try{const o={d:new Date().toDateString(),n:dmImgQuota()+1};localStorage.setItem('hoops.dmimgc',JSON.stringify(o))}catch(e){}
    const ed=DMCTX&&DMCTX.ed,cap=ed?'':cleanTx($('dmin').value).slice(0,300);if(!ed)$('dmin').value='';await dmPush(k,cap||'📷 Photo',{img:r.key})}catch(e){toast('Photo not sent: '+(e.code||e.message)+(e.code==='PERMISSION_DENIED'?' (database rules need the Messages update)':''))}}
async function dmPush(k,tx,extra){const cid=cidOf(uid,k),me=myName().slice(0,20),o=Object.assign({f:uid,m:tx.slice(0,300),t:TS()},extra||{});
  if(DMCTX&&!DMCTX.ed){let rp=JSON.stringify({k:DMCTX.k,n:String(DMCTX.n).slice(0,20),s:String(DMCTX.s).slice(0,60)});if(rp.length>200)rp=JSON.stringify({k:DMCTX.k,n:String(DMCTX.n).slice(0,12),s:String(DMCTX.s).slice(0,20)});o.rp=rp;dmSetCtx(false)}
  await withTO(rtdb.ref('dm/'+cid).push(o),10000,'Sending');const l=(o.img&&tx==='📷 Photo'?'📷 Photo':tx).slice(0,60);
  await rtdb.ref().update({['dmi/'+uid+'/'+k]:{n:dmName(k).slice(0,20),l,t:TS(),r:0},['dmi/'+k+'/'+uid]:{n:me,l,t:TS(),r:1}})}
dmSend=async function(){const k=DMV.other,tx=cleanTx($('dmin').value);if(!k||!tx||DMV.spy)return;if(Date.now()-dmLastSend<700)return;dmLastSend=Date.now();const cid=cidOf(uid,k);
  if(DMCTX&&DMCTX.ed){const ek=DMCTX.k;dmSetCtx(null);if(tx===DMCTX_old(ek))return;try{await withTO(rtdb.ref('dm/'+cid+'/'+ek).update({m:tx.slice(0,300),e:TS()}),10000,'Saving')}catch(e){toast('Could not edit: '+(e.code||e.message)+' (database rules need the Messages update)')}return}
  $('dmin').value='';try{await dmPush(k,tx)}catch(e){toast('Message not sent: '+(e.code||e.message)+' (database rules need the DM update)');$('dmin').value=tx}};
function DMCTX_old(k){return(DMMSG[k]&&DMMSG[k].m)||''}
$('dmsend').onclick=()=>dmSend();
$('dmin').onkeydown=e=>{e.stopPropagation();if(e.key==='Enter')dmSend();else if(e.key==='Escape'&&DMCTX){e.preventDefault();dmSetCtx(null)}else if(e.key==='ArrowUp'&&!$('dmin').value&&!DMV.spy){const mine=Object.values(DMMSG).filter(m=>m.f===uid&&!(m.img&&m.m==='📷 Photo')).sort((a,b)=>b.t-a.t)[0];if(mine){e.preventDefault();dmSetCtx({ed:1,k:mine.k,old:mine.m})}}};
function dmReact(cid,m,emo){const cur=m.rx&&m.rx[uid];rtdb.ref('dm/'+cid+'/'+m.k+'/rx/'+uid).set(cur===emo?null:emo).catch(e=>toast('Could not react: '+(e.code||e.message)+' (database rules need the Messages update)'));if(cur!==emo)emoUse(emo)}
function dmLightbox(src){const o=document.body.appendChild(Object.assign(document.createElement('div'),{className:'dmlb'}));o.innerHTML='<img src="'+src+'"><button>✕</button>';o.onclick=()=>o.remove()}
openThread=function(k){if(DMV.ref){DMV.ref.off();DMV.ref=null}DMV.other=k;dmSetCtx(null);DMLAST='';renderDMList();const cid=cidOf(DMV.who,k);$('dmth').innerHTML='<b>'+esc(dmName(k))+'</b>'+(DMV.spy?'<small> with '+esc(DMV.name||'player')+'</small>':'');
  $('dmf').style.display=DMV.spy?'none':'flex';$('dmmsgs').innerHTML='<p class="help">Loading…</p>';const nm=x=>x===DMV.who?(DMV.spy?(DMV.name||'Them'):'You'):dmName(k);
  DMV.ref=rtdb.ref('dm/'+cid).limitToLast(100);DMV.ref.on('value',s=>{const v=s.val()||{},L=Object.keys(v).map(x=>Object.assign({k:x},v[x])).sort((a,b)=>a.t-b.t),box=$('dmmsgs'),near=box.scrollHeight-box.scrollTop-box.clientHeight<90,top=box.scrollTop;
    DMMSG={};L.forEach(m=>DMMSG[m.k]=m);box.textContent='';if(!L.length)box.innerHTML='<p class="help">No messages yet. Say hi 👋</p>';let lastDay='';
    L.forEach(m=>{const day=new Date(m.t).toDateString();if(day!==lastDay){lastDay=day;const dd=document.createElement('div');dd.className='dmday';dd.textContent=new Date(m.t).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});box.append(dd)}
      const mine=m.f===DMV.who,b=document.createElement('div'),photoOnly=m.img&&m.m==='📷 Photo',tx=emojify(m.m),big=!m.img&&emoOnly(tx);b.className='dmm '+(mine?'me':'them')+(big?' big':'')+(m.img?' pic':'');b.dataset.k=m.k;b.tabIndex=0;
      let rp=null;if(m.rp)try{rp=JSON.parse(m.rp)}catch(e){}
      const rx={};for(const u in (m.rx||{})){const e=m.rx[u];(rx[e]=rx[e]||[]).push(u)}
      b.innerHTML=(rp?'<div class="dmq" data-k="'+esc(rp.k)+'"><b>↩ '+esc(rp.n)+'</b><span>'+esc(rp.s)+'</span></div>':'')+(m.img?'<img class="dmpic" data-i="'+esc(m.img)+'" alt="Photo"'+(DMIMG[m.img]&&DMIMG[m.img]!=='loading'&&DMIMG[m.img]!=='err'?' src="'+DMIMG[m.img]+'"':'')+'>':'')+
        (photoOnly?'':'<span class="dmtx">'+esc(tx)+'</span>')+'<small>'+new Date(m.t).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})+(m.e?' · edited':'')+'</small>'+
        (Object.keys(rx).length?'<div class="dmrx">'+Object.entries(rx).map(([e,us])=>'<button class="'+(us.includes(uid)?'on':'')+'" title="'+esc(us.map(u=>u===DMV.who?nm(DMV.who):dmName(k)).join(', '))+'">'+e+(us.length>1?' '+us.length:'')+'</button>').join('')+'</div>':'')+
        '<div class="dmact">'+(DMV.spy?'':DMQR.map(e=>'<button class="dq" title="React '+e+'">'+e+'</button>').join('')+'<button class="dmore" title="More reactions">➕</button><button class="drp" title="Reply">↩</button>'+(mine?(photoOnly?'':'<button class="ded" title="Edit">✏️</button>')+'<button class="ddl" title="Delete">🗑</button>':''))+(ADMQ()&&(DMV.spy||!mine)?'<button class="dad" title="Delete message (admin)">✕</button>':'')+'</div>';
      const q=sel=>b.querySelector(sel),del=()=>{rtdb.ref('dm/'+cid+'/'+m.k).remove().then(()=>{if(m.img)rtdb.ref('dmimg/'+cid+'/'+m.img).remove().catch(()=>{})}).catch(e=>toast(e.code||e.message))};
      b.querySelectorAll('.dq').forEach(x=>x.onclick=()=>dmReact(cid,m,x.textContent));if(q('.dmore'))q('.dmore').onclick=ev=>emoPicker(ev.currentTarget,e=>dmReact(cid,m,e));
      b.querySelectorAll('.dmrx button').forEach(x=>x.onclick=()=>{if(!DMV.spy)dmReact(cid,m,x.textContent.split(' ')[0])});
      if(q('.drp'))q('.drp').onclick=()=>dmSetCtx({k:m.k,n:nm(m.f),s:dmSnip(m)});if(q('.ded'))q('.ded').onclick=()=>dmSetCtx({ed:1,k:m.k,old:m.m});
      if(q('.ddl'))q('.ddl').onclick=()=>{if(confirm('Delete this message for everyone?'))del()};if(q('.dad'))q('.dad').onclick=()=>{if(confirm('Delete this message? (admin)'))del()};
      if(q('.dmq'))q('.dmq').onclick=()=>{const t=box.querySelector('.dmm[data-k="'+CSS.escape(rp.k)+'"]');if(t){t.scrollIntoView({block:'center',behavior:'smooth'});t.classList.add('flash');setTimeout(()=>t.classList.remove('flash'),1200)}};
      const im=q('img.dmpic');if(im){im.onclick=()=>{if(im.src)dmLightbox(im.src)};im.onload=()=>{if(near)box.scrollTop=box.scrollHeight};if(!im.getAttribute('src'))dmImgLoad(cid,m.img)}
      box.append(b)});
    const last=L.length?L[L.length-1].k:'';if(near||last!==DMLAST&&(L[L.length-1]||{}).f===uid||!DMLAST)box.scrollTop=box.scrollHeight;else box.scrollTop=top;DMLAST=last},e=>{$('dmmsgs').innerHTML='<p class="help">Could not load: '+esc(e.code||e.message)+'</p>'});
  if(!DMV.spy&&DMI[k]&&DMI[k].r===1)rtdb.ref('dmi/'+uid+'/'+k+'/r').set(0).catch(()=>{})};
// :shortcodes: + autocomplete in the in-game chat and news comments too
try{if($('gctx'))emoAC($('gctx'))}catch(e){}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#dmf{align-items:center}.dmib{width:38px!important;height:38px;flex:0 0 38px;padding:0!important;font-size:18px!important;border-radius:12px!important;background:#ffffff10!important;box-shadow:none!important}.dmib:hover{background:#ffffff22!important}
#dmctx{display:flex;align-items:center;gap:8px;padding:6px 12px;font-size:12px;color:#d8d2ea;background:#ffffff0c;border-top:1px solid #ffffff14}#dmctx span{opacity:.75;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}#dmctx b{white-space:nowrap}
#dmctx button{margin-left:auto;width:24px!important;height:24px;padding:0!important;font-size:12px!important;border-radius:50%;background:#ffffff14!important;box-shadow:none!important}
.dmm{transition:box-shadow .3s}.dmm.flash{box-shadow:0 0 0 3px #ffd23a}.dmm.big{background:none!important;font-size:38px;line-height:1.1;padding:0 4px}.dmm.big small{font-size:9px}
.dmm.pic{padding:5px 5px 6px}.dmm.pic .dmtx{display:block;padding:4px 7px 0}.dmm.pic small{padding:0 7px}
.dmpic{display:block;max-width:min(300px,100%);max-height:300px;min-width:80px;min-height:60px;border-radius:12px;cursor:zoom-in;background:#0004;object-fit:cover}.dmpicx{font-size:12px;opacity:.7;padding:6px}
.dmq{display:flex;flex-direction:column;gap:1px;margin:-2px -4px 6px;padding:5px 9px;border-left:3px solid #ffffffaa;border-radius:8px;background:#00000030;font-size:12px;cursor:pointer;max-width:260px}.dmq span{opacity:.8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dmrx{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}.dmrx button{position:static!important;display:inline-block!important;width:auto!important;height:auto!important;padding:2px 8px!important;font-size:13px!important;border-radius:12px!important;background:#00000040!important;border:1px solid #ffffff22!important;box-shadow:none!important}.dmrx button.on{border-color:#ffd23a!important;background:#ffd23a26!important}
.dmm>.dmact{position:absolute;top:-34px;display:none;gap:2px;padding:3px;border-radius:14px;background:#1d1636;border:1px solid #ffffff26;box-shadow:0 6px 18px #0008;z-index:3;white-space:nowrap}.dmm.me>.dmact{right:0}.dmm.them>.dmact{left:0}
.dmm:hover>.dmact,.dmm:focus-within>.dmact{display:flex}.dmact button{position:static!important;display:block!important;width:28px!important;height:28px!important;padding:0!important;font-size:15px!important;border-radius:9px!important;background:transparent!important;color:#fff!important;box-shadow:none!important}.dmact button:hover{background:#ffffff1c!important;transform:scale(1.15)}
#dmmsgs{padding-top:40px!important}.dmm:focus{outline:none}.dmm button::after,.dmm button::before{display:none!important}.dmm>button{display:none!important}
.dmlb{position:fixed;inset:0;z-index:60;background:#000d;display:flex;align-items:center;justify-content:center;cursor:zoom-out}.dmlb img{max-width:94vw;max-height:90vh;border-radius:10px;box-shadow:0 20px 60px #000}.dmlb button{position:absolute;top:16px;right:16px;width:40px!important;height:40px;border-radius:50%}
#emop{position:fixed;z-index:70;max-height:340px;display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:16px;background:#1a1430;border:1px solid #ffffff26;box-shadow:0 18px 50px #000a}#emop.hide{display:none}
#emop input{width:100%;padding:8px 10px;font:inherit;font-size:13px}.emot{display:flex;gap:2px}.emot button{flex:1;padding:4px 0!important;font-size:17px!important;background:transparent!important;box-shadow:none!important;border-radius:8px!important}.emot button.on{background:#ffffff1a!important}
.emog{display:grid;grid-template-columns:repeat(auto-fill,minmax(36px,1fr));gap:2px;overflow:auto;max-height:230px}.emog button{padding:4px 0!important;font-size:22px!important;background:transparent!important;box-shadow:none!important;border-radius:8px!important}.emog button:hover{background:#ffffff1a!important;transform:scale(1.15)}
.emoac{position:absolute;left:8px;bottom:calc(100% + 4px);z-index:20;display:flex;flex-direction:column;min-width:200px;padding:4px;border-radius:12px;background:#1a1430;border:1px solid #ffffff26;box-shadow:0 10px 30px #0009}.emoac.hide{display:none}
.emoac button{display:flex!important;align-items:center;gap:8px;width:100%!important;padding:5px 8px!important;font-size:18px!important;text-align:left;background:transparent!important;box-shadow:none!important;border-radius:8px!important}.emoac button small{font-size:12px;color:#b9b2d4}.emoac button.on{background:#ffffff1a!important}`}));
;

// ---------- 🌌 WHITE HOLE: hyperspace jump, a fleet at a black hole that flips into a white hole (original ships and HUD) ----------
Object.assign(EFFS,{whitehole:['White Hole',50000,'Cutscene · hyperspace, a black hole flips into a white hole']});
Object.assign(FXS,{whitehole:{c:[0xffffff,0xbfe4ff,0x7ab8ff,0xd8c8ff],s:7,up:6,g:2,life:2,sz:.16}});Object.assign(CUTDUR,{whitehole:11});
const WH_GLSL_NOISE=`float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;
function whSpaceMat(){return new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:true,uniforms:{uH:{value:V3(0,0,-1)},uRad:{value:.05},uT:{value:0},uMode:{value:0},uB:{value:0},uK:{value:2.6}},
  vertexShader:`varying vec3 vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vD=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 vD;uniform vec3 uH;uniform float uRad,uT,uMode,uB,uK;${WH_GLSL_NOISE}
  vec3 stars(vec3 d,float sc,float th,float sz){vec3 c=d*sc,i=floor(c),f=fract(c);float h=hh(i);vec3 sp=vec3(hh(i+1.3),hh(i+2.7),hh(i+5.1))*.8+.1;float s=smoothstep(sz,0.,length(f-sp))*step(th,h);
    float tw=.75+.25*sin(uT*3.+h*40.);return s*tw*(.6+1.6*hh(i+9.))*mix(vec3(.65,.78,1.),vec3(1.,.86,.68),hh(i+3.));}
  void main(){vec3 d=normalize(vD);float c0=clamp(dot(d,uH),-1.,1.),ang=acos(c0);
    vec3 ax=cross(uH,d);float la=length(ax);if(la>1e-5&&ang>uRad*.5){ax/=la;float al=uK*uRad*uRad/max(ang,uRad);al=min(al,1.2);float ca=cos(al),sa=sin(al);d=d*ca+cross(ax,d)*sa+ax*dot(ax,d)*(1.-ca);}
    vec3 col=stars(d,260.,.955,.07)+stars(d,90.,.985,.06)*1.6;
    vec3 bn=normalize(vec3(.35,1.,.2));float band=exp(-pow(dot(d,bn),2.)*9.);float n=fbm(d*3.2+vec3(0.,0.,uT*.01)),m=fbm(d*7.+n*2.);
    col+=band*(vec3(.18,.12,.32)*n+vec3(.05,.12,.22)*m)*1.25+vec3(.02,.015,.045)*m;col+=band*stars(d,520.,.9,.09)*.5;
    float ring=uRad*sqrt(uK)*1.05;col*=1.+1.6*exp(-pow((ang-ring)/(uRad*.35),2.));
    if(uB>0.){float r=ang/uRad;col+=vec3(.82,.9,1.)*uB*(1.6*exp(-r*.9)+.55/(1.+r*r*.25));col+=vec3(.45,.6,1.)*uB*.12;}
    gl_FragColor=vec4(col,1.);}`})}
function whDiskMat(R){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:{value:0},uMode:{value:0},uI:{value:1},uIn:{value:R*1.35},uOut:{value:R*4.6},uC:{value:V3(0,0,1)},uP:{value:0}},
  vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 vP;uniform float uT,uMode,uI,uIn,uOut,uP;uniform vec3 uC;${WH_GLSL_NOISE}
  void main(){vec2 p=vP.xy;float r=length(p),x=clamp((r-uIn)/(uOut-uIn),0.,1.),a=atan(p.y,p.x);
    float w=mix(1.4,-.9,uMode)/(.25+x*1.6);float rot=a+uT*w;vec2 q=vec2(cos(rot),sin(rot))*r;
    float n=fbm(vec3(q*.35,r*.15+uT*mix(.05,-.6,uMode)));float st=fbm(vec3(q*1.4,x*9.-uT*mix(.2,-1.8,uMode)));
    float rad=smoothstep(0.,.07,x)*pow(1.-x,1.5);float dens=rad*(.35+1.3*n*n)*(.55+.9*st);
    vec2 t=vec2(-sin(a),cos(a));vec2 v=normalize(uC.xy-p);float dop=1.+.75*dot(t,v)*mix(1.,-1.,uMode);dop=max(.15,dop);
    vec3 hot=mix(vec3(1.,.93,.78),vec3(.88,.95,1.),uMode),mid=mix(vec3(1.,.5,.12),vec3(.42,.72,1.),uMode),cold=mix(vec3(.5,.07,.02),vec3(.35,.18,.75),uMode);
    vec3 col=mix(hot,mid,smoothstep(0.,.35,x));col=mix(col,cold,smoothstep(.35,1.,x));
    float fl=1.+uP*(sin(uT*40.+a*3.)*.5+.5)*.8;
    gl_FragColor=vec4(col*dens*dop*uI*fl*1.5,1.);}`})}
function whHaloMat(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uMode:{value:0},uI:{value:1}},
  vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 vU;uniform float uT,uMode,uI;${WH_GLSL_NOISE}
  void main(){vec2 p=(vU-.5)*4.;float r=length(p),th=atan(p.y,p.x);
    float pr=exp(-pow((r-1.)/.022,2.))*1.7+exp(-pow((r-1.)/.08,2.))*.35;
    float up=smoothstep(-.2,1.,sin(th)),dn=smoothstep(.2,-1.,sin(th));float band=smoothstep(1.02,1.1,r)*smoothstep(1.85,1.15,r);
    float n=fbm(vec3(cos(th)*3.,sin(th)*3.,r*5.-uT*mix(.6,-1.6,uMode)))*fbm(vec3(th*2.5+uT*mix(1.2,-1.,uMode),r*7.,1.));
    float arcs=band*(up*1.25+dn*.45+.12)*(.4+1.6*n);float dop=1.+.45*cos(th)*mix(1.,-1.,uMode);
    vec3 c=mix(vec3(1.,.72,.38),vec3(.8,.9,1.),uMode);vec3 cr=mix(vec3(1.,.92,.8),vec3(.95,.98,1.),uMode);
    vec3 col=c*arcs*dop*1.3+cr*pr;col*=smoothstep(2.,1.7,r);
    gl_FragColor=vec4(col*uI,1.);}`})}
function whFresMat(col,pow_,fh){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uC:{value:new THREE.Color(col)},uI:{value:0},uT:{value:0},uF:{value:fh||0}},
  vertexShader:`varying vec3 vN,vV,vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);vP=position;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 vN,vV,vP;uniform vec3 uC;uniform float uI,uT,uF;${WH_GLSL_NOISE}void main(){float f=pow(1.-abs(dot(normalize(vN),vV)),${(pow_||2.5).toFixed(1)});float n=.6+.8*fbm(vP*1.5+vec3(0.,-uT*6.,0.));if(uF>0.)f*=smoothstep(-uF,uF*.6,vP.y);gl_FragColor=vec4(uC*f*uI*n,1.);}`})}
function whHullTex(){const W=512,Hh=256,c=document.createElement('canvas');c.width=W;c.height=Hh;const g=c.getContext('2d'),e=document.createElement('canvas');e.width=W;e.height=Hh;const ge=e.getContext('2d');
  g.fillStyle='#7d828c';g.fillRect(0,0,W,Hh);ge.fillStyle='#000';ge.fillRect(0,0,W,Hh);let s=11;const r=()=>(s=(s*9301+49297)%233280)/233280;
  for(let i=0;i<420;i++){const w=6+r()*60,h=4+r()*30,x=r()*W,y=r()*Hh,v=110+r()*40|0;g.fillStyle='rgb('+v+','+(v+3)+','+(v+10)+')';g.fillRect(x,y,w,h);g.strokeStyle='rgba(20,22,28,.55)';g.lineWidth=1;g.strokeRect(x+.5,y+.5,w,h)}
  for(let i=0;i<60;i++){g.fillStyle='rgba(30,32,40,.6)';g.fillRect(r()*W,r()*Hh,2+r()*20,1)}
  for(let i=0;i<140;i++){const x=r()*W,y=r()*Hh,w=r()<.3?6+r()*16:2;ge.fillStyle=r()<.8?'#ffe7b0':'#bfe0ff';ge.fillRect(x,y,w,1.6);g.fillStyle='#2a2c33';g.fillRect(x-1,y-1,w+2,3.6)}
  const t=new THREE.CanvasTexture(c),te=new THREE.CanvasTexture(e);t.encoding=te.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=te.wrapS=te.wrapT=THREE.RepeatWrapping;t.anisotropy=te.anisotropy=4;t.repeat.set(1,2);te.repeat.set(1,2);return[t,te]}
function whCruiser(C,tex,s){const g=new THREE.Group(),M=new THREE.MeshStandardMaterial({map:tex[0],emissiveMap:tex[1],emissive:0xffffff,emissiveIntensity:.75,metalness:.7,roughness:.42,color:0xb8bcc6,fog:false}),D=new THREE.MeshStandardMaterial({map:tex[0],color:0x6a6e78,metalness:.7,roughness:.5,fog:false}),
  B=(w,h,d,x,y,z,m,tn)=>{const ge=new THREE.BoxGeometry(w,h,d,2,1,4);if(tn){const p=ge.attributes.position;for(let i=0;i<p.count;i++){const k=(p.getZ(i)/d+.5);const f=1-tn*Math.max(0,(-p.getZ(i)/d+.5-.35)/.65);p.setX(i,p.getX(i)*f);p.setY(i,p.getY(i)*(1-(1-f)*.6))}ge.computeVertexNormals()}
    const o=new THREE.Mesh(ge,m||M);o.position.set(x,y,z);g.add(o);return o};
  B(2.4,1.3,16,0,0,0,M,.72);B(1.7,.8,9,0,.95,2.4);B(1.1,.7,4,0,1.65,4.2);B(.9,.32,1.6,0,2.12,4.6,new THREE.MeshStandardMaterial({color:0x222630,emissive:0x9fd0ff,emissiveIntensity:1.1,metalness:.3,roughness:.3,fog:false}));
  B(4.6,.28,5,0,-.2,3.4,D,.4);B(.5,.9,12,0,-.85,-.5,D,.5);[-1,1].forEach(k=>{B(.7,.9,7,k*1.65,.15,3.6,D);B(.12,1.6,1,k*.42,2.2,5.5,D)});
  const eng=new THREE.MeshBasicMaterial({color:0xbfe6ff,fog:false}),glow=new THREE.SpriteMaterial({map:wDot(),color:0x6ab8ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false});
  B(3.2,1.8,1.6,0,.2,7.6,D);[[-1,0],[0,0],[1,0],[-.5,.85],[.5,.85]].forEach(([x,y])=>{const n=new THREE.Mesh(new THREE.CylinderGeometry(.42,.5,.7,16,1,true),D);n.rotation.x=Math.PI/2;n.position.set(x*1.05,y*.85-.1,8.6);g.add(n);
    const f=new THREE.Mesh(new THREE.CircleGeometry(.4,16),eng);f.position.set(x*1.05,y*.85-.1,8.75);g.add(f);const sp=new THREE.Sprite(glow);sp.scale.set(2.4,2.4,1);sp.position.set(x*1.05,y*.85-.1,9.1);g.add(sp);
    const tr=new THREE.Sprite(glow);tr.scale.set(1.2,1.2,1);tr.position.set(x*1.05,y*.85-.1,10.2);g.add(tr)});
  const gb=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),D,160),dm=new THREE.Object3D();for(let i=0;i<160;i++){const z=-6+Math.random()*13,top=Math.random()<.6,w=.1+Math.random()*.35;dm.position.set(top?(Math.random()-.5)*1.4:(Math.random()<.5?-1:1)*(1.1-Math.max(0,-z/16)*.6),top?.75+(z>-2&&z<7?.4:0):(Math.random()-.5)*.8,z);dm.scale.set(w,.08+Math.random()*.2,.1+Math.random()*.5);dm.updateMatrix();gb.setMatrixAt(i,dm.matrix)}g.add(gb);
  const lt=[];[[0,2.95,5.5,0xffffff],[-2.3,-.2,3.4,0xff3030],[2.3,-.2,3.4,0x30ff60],[0,.2,-8,0xffffff]].forEach(([x,y,z,c])=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshBasicMaterial({color:c,fog:false}));m.position.set(x,y,z);g.add(m);lt.push(m)});
  const sh=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),whFresMat(0x7ac8ff,2.2));sh.scale.set(3.4,3,10.5);sh.position.z=.6;g.add(sh);g.scale.setScalar(s||1);return{g,lt,sh}}
function whFighter(){const g=new THREE.Group(),M=new THREE.MeshStandardMaterial({color:0x9aa0aa,metalness:.6,roughness:.4,fog:false}),b=new THREE.Mesh(new THREE.ConeGeometry(.28,2.2,6),M);b.rotation.x=-Math.PI/2;g.add(b);
  const sh=new THREE.Shape();sh.moveTo(0,.6);sh.lineTo(1.5,-.5);sh.lineTo(1.3,-.75);sh.lineTo(0,-.4);sh.lineTo(-1.3,-.75);sh.lineTo(-1.5,-.5);sh.closePath();const w=new THREE.Mesh(new THREE.ShapeGeometry(sh),new THREE.MeshStandardMaterial({color:0x6a707c,metalness:.6,roughness:.45,side:THREE.DoubleSide,fog:false}));w.rotation.x=-Math.PI/2;w.position.z=.3;g.add(w);
  const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:wDot(),color:0xff8a4a,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));fl.scale.set(1.3,1.3,1);fl.position.z=1.25;g.add(fl);return g}
WFX.whitehole={setup(C){C.av0=[ARENA&&ARENA.visible,CITY&&CITY.visible];wInit(C,11);const g=C.g,sc=(LASTSC&&P.includes(LASTSC))?LASTSC:P[0],nm=String((sc&&sc.nm)||'PLAYER').slice(0,16);
  C.far0=CAM.far;CAM.far=900;CAM.updateProjectionMatrix();const O=C.O=V3(0,400,0),R=C.R=14;
  const sp=C.sp=new THREE.Group();sp.visible=false;g.add(sp);C.bg=new THREE.Mesh(new THREE.SphereGeometry(320,48,32),whSpaceMat());C.bg.renderOrder=-10;C.bg.frustumCulled=false;sp.add(C.bg);
  const HP=C.HP=O.clone().add(V3(-4,7,-135));C.core=new THREE.Mesh(new THREE.SphereGeometry(R,48,32),new THREE.MeshBasicMaterial({color:0x000000,fog:false}));C.core.position.copy(HP);sp.add(C.core);
  C.disk=new THREE.Mesh(new THREE.RingGeometry(R*1.35,R*4.6,200,6),whDiskMat(R));C.disk.position.copy(HP);C.disk.rotation.x=-Math.PI/2+.27;C.disk.rotation.z=.08;C.disk.renderOrder=2;sp.add(C.disk);
  C.halo=new THREE.Mesh(new THREE.PlaneGeometry(R*4,R*4),whHaloMat());C.halo.renderOrder=3;sp.add(C.halo);
  const glowT=gradTex([[0,'rgba(255,255,255,1)'],[.12,'rgba(235,245,255,.85)'],[.35,'rgba(160,200,255,.28)'],[1,'rgba(120,150,255,0)']],256);C.tx.push(glowT);
  C.glow=[3,8,22].map(s=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,color:0xdfeeff,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,transparent:true,opacity:0,fog:false}));m.scale.setScalar(R*s);m.position.copy(HP);m.renderOrder=5;sp.add(m);return m});
  const st=document.createElement('canvas');st.width=512;st.height=32;const sg=st.getContext('2d'),gr=sg.createLinearGradient(0,0,512,0);gr.addColorStop(0,'rgba(80,140,255,0)');gr.addColorStop(.5,'rgba(220,235,255,1)');gr.addColorStop(1,'rgba(80,140,255,0)');sg.fillStyle=gr;sg.fillRect(0,13,512,6);sg.fillStyle='rgba(120,170,255,.35)';sg.fillRect(0,8,512,16);
  const stT=new THREE.CanvasTexture(st);C.tx.push(stT);C.streak=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:stT,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false,opacity:0,fog:false,color:0xaaccff}));C.streak.renderOrder=6;sp.add(C.streak);
  C.jets=[1,-1].map(k=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(R*.12,R*.55,R*12,24,8,true),whFresMat(0x9fd4ff,1.6,R*6));m.position.copy(HP);m.renderOrder=4;sp.add(m);m.userData.k=k;return m});
  C.wave=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),whFresMat(0xcfe6ff,4.5));C.wave.position.copy(HP);C.wave.visible=false;C.wave.renderOrder=4;sp.add(C.wave);
  C.wring=new THREE.Mesh(new THREE.RingGeometry(.9,1,128),new THREE.MeshBasicMaterial({color:0xbfe2ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));C.wring.position.copy(HP);C.wring.rotation.copy(C.disk.rotation);sp.add(C.wring);
  C.hl=new THREE.PointLight(0xffa860,2.2,0);C.hl.position.copy(HP);sp.add(C.hl);C.fill=new THREE.AmbientLight(0x2a3050,.0);sp.add(C.fill);
  const tex=whHullTex();C.tx.push(tex[0],tex[1]);C.ships=[[15,-7,-6,1.35],[-15,-6,-16,1.1],[22,2,-30,1]].map(([x,y,z,s],i)=>{const c=whCruiser(C,tex,s);c.base=V3(x,y,z).add(O);c.g.position.copy(c.base);c.ph=i*1.7;c.kick=V3(0,0,0);c.spin=V3(0,0,0);sp.add(c.g);return c});
  C.ft=Array.from({length:10},(_,i)=>{const f=whFighter();f.userData={o:V3((i%5-2)*2.6,(i<5?1:-1)*1.6+Math.random(),-i*1.2),dead:0,ex:0};sp.add(f);return f});
  // hyperspace streaks ride along with the camera
  const N=1400,pos=new Float32Array(N*6),col=new Float32Array(N*6);C.hs=[];for(let i=0;i<N;i++){const a=Math.random()*6.283,r=2.2+Math.pow(Math.random(),.6)*26;C.hs.push({x:Math.cos(a)*r,y:Math.sin(a)*r,z:-Math.random()*220,c:Math.random()<.2?[.55,.75,1]:[.85,.92,1]})}
  const hg=new THREE.BufferGeometry();hg.setAttribute('position',new THREE.BufferAttribute(pos,3));hg.setAttribute('color',new THREE.BufferAttribute(col,3));C.hy=new THREE.LineSegments(hg,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,fog:false}));C.hy.frustumCulled=false;C.hy.renderOrder=8;C.hy.visible=false;g.add(C.hy);
  C.tun=new THREE.Mesh(new THREE.CylinderGeometry(26,26,460,48,1,true),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uI:{value:0}},vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 vU;uniform float uT,uI;${WH_GLSL_NOISE}void main(){float a=vU.x*6.2832;vec3 p=vec3(cos(a)*2.,sin(a)*2.,vU.y*40.+uT*30.);float n=fbm(p),s=fbm(vec3(cos(a)*7.,sin(a)*7.,vU.y*120.+uT*90.));float k=pow(n,2.)*1.3+pow(s,6.)*3.;vec3 c=mix(vec3(.08,.2,.6),vec3(.75,.88,1.),s);gl_FragColor=vec4(c*k*uI,1.);}`}));C.tun.rotation.x=Math.PI/2;C.tun.renderOrder=7;C.tunG=new THREE.Group();C.tunG.add(C.tun);C.tunG.visible=false;g.add(C.tunG);
  C.ej=wPool(C,1400,1.1,true);C.sm=wPool(C,400,.9,true);C.cp=wPool(C,500,.22,true);
  C.pillar=new THREE.Mesh(new THREE.CylinderGeometry(.55,.9,40,32,1,true),whFresMat(0xe8f4ff,1.));C.pillar.position.set(H.x,RIM+20,H.z);C.pillar.visible=false;g.add(C.pillar);
  C.cring=new THREE.Mesh(new THREE.RingGeometry(.8,1,96),new THREE.MeshBasicMaterial({color:0xcfe8ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));C.cring.rotation.x=-Math.PI/2;C.cring.position.set(H.x,.06,H.z+1);g.add(C.cring);
  // HUD
  const o=C.ov=wOverlay(C,'z-index:9');o.classList.add('whov');
  o.innerHTML='<div class="wh-scan"></div><div class="wh-br tl"></div><div class="wh-br tr"></div><div class="wh-br bl"></div><div class="wh-br br"></div>'+
   '<div class="wh-top"><span>◈ DEEP-FIELD SENSOR ARRAY</span><span class="wh-blink">● LIVE</span></div><div class="wh-alert"><small>⚠ PRIORITY SIGNAL</small><b>GRAVITATIONAL ANOMALY DETECTED</b><i>Plotting jump coordinates…</i></div>'+
   '<div class="wh-ret"><svg viewBox="-60 -60 120 120"><circle r="44" fill="none" stroke="#8fe3ff" stroke-width="1.2" stroke-dasharray="6 5"/><circle r="52" fill="none" stroke="#8fe3ff55" stroke-width="1"/><path d="M0 -58V-46M0 58V46M-58 0H-46M58 0H46" stroke="#8fe3ff" stroke-width="2"/></svg><span>TARGET · SINGULARITY<br><em class="wh-mass">MASS 4.1×10⁶ SOLAR</em></span></div>'+
   '<div class="wh-data"><div><small>DISTANCE</small><b class="wh-dist">—</b></div><div><small>GRAVITY</small><b class="wh-grav">—</b></div><div><small>FLEET</small><b class="wh-fleet">3 / 3 · SHIELDS UP</b></div><div><small>STATUS</small><b class="wh-stat">HYPERSPACE</b></div></div>'+
   '<div class="wh-warn"><b>⚠ SINGULARITY INVERSION</b><small>EVENT HORIZON COLLAPSING · BRACE FOR IMPACT</small></div><div class="wh-white"></div>'+
   '<div class="wh-title"><small>'+esc(nm)+'</small><b>WHITE HOLE</b><i>SINGULARITY SHOT</i></div>';
  C.q=s=>o.querySelector(s);C.v=V3(0,0,0);
  C.extra=()=>{CAM.far=C.far0||100;CAM.updateProjectionMatrix();if(SKY)SKY.visible=true};
  const A=C.aud=mkAud();if(A){for(let i=0;i<9;i++)aTone(A,[1320,1760,990,2200][i%4],.1+i*.11,.06,'square',.025);aTone(A,42,0,3,'sine',.25);aTone(A,55,.4,2.6,'sine',.12);
    aNoise(A,1.45,1.3,.16,180,5200,'bandpass');aTone(A,70,1.45,1.25,'sawtooth',.06,620);aTone(A,62,2.7,1.4,'sine',.6,26);aNoise(A,2.7,1.2,.3,4000,160,'lowpass');
    aPad(A,[mid(38),mid(45),mid(50),mid(57)],2.8,3.4,.05,'sawtooth',520);aTone(A,38,2.8,3.6,'sine',.18);aNoise(A,3.25,.7,.12,3500,400,'bandpass');aTone(A,900,3.25,.6,'sawtooth',.03,300);
    aTone(A,110,5.6,1.05,'sawtooth',.07,980);for(let i=0;i<6;i++)aTone(A,58,5.6+i*.18-i*i*.008,.16,'sine',.35);for(let i=0;i<5;i++)aNoise(A,5.9+i*.13,.06,.08,2500,7000,'bandpass');
    aTone(A,72,6.6,2.2,'sine',.8,22);aNoise(A,6.6,2,.4,6000,150,'lowpass');aPad(A,[mid(62),mid(69),mid(74),mid(78),mid(81)],6.65,3.6,.06,'triangle',3200);[93,98,100,105].forEach((m,i)=>aTone(A,mid(m),6.8+i*.12,1.4,'sine',.035));
    [7.05,7.2,7.5].forEach(t=>aNoise(A,t,.35,.12,1800,500,'bandpass'));aNoise(A,7.9,.9,.12,200,6000,'bandpass');aPad(A,[mid(57),mid(64),mid(69),mid(76)],8.8,2.2,.05,'triangle',2600);[81,86,88,93].forEach((m,i)=>aTone(A,mid(m),8.9+i*.1,1.2,'sine',.04))}
  wCam(C,t=>{const O=C.O,HP=C.HP;
    if(t<2.72){const u=sm(cl((t-.9)/.8,0,1));const w=t<.9?0:u;return[lp(2,0,u),lp(3,9,u),lp(H.z+9,H.z+12,u),0,lp(RIM,46,u),lp(H.z,H.z-40,u),lp(58,70,cl((t-1.4)/1,0,1)),w]}
    if(t<8.75){const k=(t-2.72),sh=C.flipT?Math.max(0,t-C.flipT):0,back=sm(cl(sh/1.8,0,1))*26,e=sm(cl(k/3.8,0,1));const cx=lp(13,4,e)+Math.sin(t*.5)*.6,cy=lp(1.5,3.2,e)+Math.sin(t*.7)*.3,cz=lp(26,-6,e)+back;
      const look=V3(lp(O.x+6,HP.x,sm(cl(k/1.6,0,1))),lp(O.y+1,HP.y-2,sm(cl(k/1.6,0,1))),lp(O.z-10,HP.z,sm(cl(k/1.6,0,1))));return[O.x+cx,O.y+cy,O.z+cz,look.x,look.y,look.z,lp(50,56,e)+(sh>0&&sh<1.2?sm(cl(1.2-sh,0,1))*10:0),1]}
    const u=sm(cl((t-8.75)/2.2,0,1)),w=t<10.4?1:1-sm(cl((t-10.4)/.6,0,1));return[lp(3.4,5,u),lp(1.6,3.2,u),lp(H.z+5.5,H.z+9,u),0,lp(RIM+.5,RIM+1.4,u),H.z,lp(56,60,u),w]})},
 tick(C,dt){const t=C.t,q=C.q,O=C.O,HP=C.HP,R=C.R,space=t>=2.72&&t<8.75,end=t>=8.75;
  C.sp.visible=space;if(space){if(SUN)SUN.intensity=.18;if(HEMI)HEMI.intensity=.12}if(SKY)SKY.visible=!space;if(ARENA)ARENA.visible=(t<1.2||end)?!!C.av0[0]:false;if(CITY)CITY.visible=(t<1.2||end)?!!C.av0[1]:false;
  // HUD
  const hud=t>.12&&t<8.6?1:0;['.wh-br','.wh-top','.wh-scan','.wh-data'].forEach(s=>C.ov.querySelectorAll(s).forEach(e=>{e.style.opacity=String(hud*(t<.5?sm((t-.12)/.38):1))}));C.ov.querySelectorAll('.wh-br').forEach(e=>e.style.setProperty('--s',String(1+.4*(1-sm(cl((t-.1)/.5,0,1))))));
  q('.wh-alert').style.opacity=String(t>.25&&t<1.55?(Math.floor(t*6)%5===0?.55:1):0);
  const k=t-2.72,dist=space?Math.max(0,4.2-k*.55):0;q('.wh-dist').textContent=t<2.72?'—':(C.flipT?'↗ RETREATING':dist.toFixed(2)+' AU');q('.wh-grav').textContent=t<2.72?'—':(C.flipT?'REPULSIVE · '+(900+((t*317)%99|0))+'%':(120+k*k*28|0)+'% ▲');
  q('.wh-stat').textContent=t<1.45?'STANDBY':t<2.72?'HYPERSPACE':C.flipT?'WHITE HOLE':t>5.6?'UNSTABLE':'APPROACH';q('.wh-stat').style.color=t>5.6&&space?'#ffb04a':'';
  q('.wh-fleet').textContent=C.flipT&&t-C.flipT>.6?'3 / 3 · SHIELDS 12%':'3 / 3 · SHIELDS UP';
  const wn=q('.wh-warn');wn.style.opacity=String(t>5.6&&t<6.62?(Math.floor(t*8)%2?1:.35):0);wn.style.transform='translate(-50%,0) translate('+((Math.random()-.5)*(t>6.2?8:3))+'px,'+((Math.random()-.5)*3)+'px)';
  // white flashes: jump exit, flip, white-out
  let wf=0;if(t>2.55&&t<3.1)wf=t<2.72?sm((t-2.55)/.17):1-sm((t-2.72)/.38);if(C.flipT){const f=t-C.flipT;if(f<.9)wf=Math.max(wf,f<.06?1:1-sm((f-.06)/.84))}if(t>8.1&&t<9.3)wf=Math.max(wf,t<8.75?sm((t-8.1)/.65):1-sm((t-8.75)/.55));q('.wh-white').style.opacity=String(wf);
  const tt=q('.wh-title'),tu=cl((t-9.1)/.5,0,1),to=t>9.1?1-sm(cl((t-10.3)/.6,0,1)):0;tt.style.opacity=String(to);tt.style.letterSpacing=(.6-.4*sm(tu))+'em';
  // hyperspace
  if(t>1.3&&t<2.72&&SKY){const d=1-sm(cl((t-1.3)/.5,0,1));SKY.material.color.setRGB(lp(.02,1,d),lp(.03,1,d),lp(.08,1,d));S.fog.color.setRGB(lp(.01,.6,d),lp(.02,.62,d),lp(.05,.66,d))}
  C.tunG.visible=t>1.8&&t<2.75;if(C.tunG.visible){C.tunG.position.copy(CAM.position);C.tunG.quaternion.copy(CAM.quaternion);C.tun.material.uniforms.uT.value=t;C.tun.material.uniforms.uI.value=sm(cl((t-1.8)/.45,0,1))*(1-sm(cl((t-2.5)/.22,0,1)))}
  const hv=t>1.45&&t<2.8;C.hy.visible=hv;if(hv){C.hy.position.copy(CAM.position);C.hy.quaternion.copy(CAM.quaternion);const u=cl((t-1.45)/.5,0,1),V=lp(6,520,u*u),L=Math.max(.06,V*.055),pa=C.hy.geometry.attributes.position.array,ca=C.hy.geometry.attributes.color.array;C.hy.rotation.z+=dt*.6*u;
    C.hs.forEach((s,i)=>{s.z+=V*dt;if(s.z>4)s.z-=224;const j=i*6;pa[j]=s.x;pa[j+1]=s.y;pa[j+2]=s.z;pa[j+3]=s.x*1.002;pa[j+4]=s.y*1.002;pa[j+5]=s.z-L;const b=Math.min(1,.25+u)*(t>2.6?1-sm((t-2.6)/.2):1);ca[j]=s.c[0]*b;ca[j+1]=s.c[1]*b;ca[j+2]=s.c[2]*b;ca[j+3]=s.c[0]*.05;ca[j+4]=s.c[1]*.1;ca[j+5]=s.c[2]*.25*b});
    C.hy.geometry.attributes.position.needsUpdate=true;C.hy.geometry.attributes.color.needsUpdate=true}
  // space: the hole
  if(space){const cp=CAM.position,toC=V3(0,0,0).subVectors(cp,HP),dist2=toC.length();toC.normalize();const B=C.bg.material.uniforms;B.uT.value=t;B.uH.value.subVectors(HP,cp).normalize();B.uRad.value=Math.atan(R/dist2);C.bg.position.copy(cp);
    if(!C.flipT&&t>=6.62){C.flipT=t;SHK=1.4;C.core.material.color.setRGB(4,4,4.4);C.wave.visible=true;C.ej.burst(HP.x,HP.y,HP.z,900,70,40,2.4,[0xffffff,0xd8ecff,0x9fcfff,0xc8b8ff],R*.8);C.sm.burst(HP.x,HP.y,HP.z,240,30,15,3,[0x8fb8ff,0xb8a8ff,0xffffff],R)}
    const f=C.flipT?t-C.flipT:-1,mode=f<0?0:cl(f/.25,0,1),unst=f<0?sm(cl((t-5.6)/1,0,1)):0;
    const Dm=C.disk.material.uniforms;Dm.uT.value=t;Dm.uMode.value=mode;Dm.uP.value=unst;Dm.uI.value=f<0?(1+unst*.8*(Math.random()*.6+.7)):1.4;const inv=new THREE.Matrix4().copy(C.disk.matrixWorld).invert();Dm.uC.value.copy(cp).applyMatrix4(inv);
    C.halo.position.copy(HP).addScaledVector(toC,R*1.02);C.halo.quaternion.copy(CAM.quaternion);C.halo.material.uniforms.uT.value=t;C.halo.material.uniforms.uMode.value=mode;C.halo.material.uniforms.uI.value=1+unst*.6*Math.sin(t*30);
    const pulse=f<0?1+unst*.05*Math.sin(t*22):1+.15*Math.exp(-f*3);C.core.scale.setScalar(pulse);B.uB.value=f<0?unst*.15*(Math.sin(t*18)*.5+.5):1.1*Math.exp(-f*1.8)+.12;B.uK.value=f<0?2.6:lp(2.6,1.2,cl(f,0,1));
    C.glow.forEach((m,i)=>{m.material.opacity=f<0?unst*.15*(i===0?1:.4):[1,.55,.16][i]*(.6+.4*Math.exp(-f*2));m.scale.setScalar(R*[3,8,22][i]*(f<0?1:1+.25*Math.exp(-f*2)))});
    const sp2=V3(0,0,0).copy(HP).project(CAM);const rt=q('.wh-ret');if(!C.flipT&&k>.5){rt.style.display='block';rt.style.left=((sp2.x*.5+.5)*innerWidth)+'px';rt.style.top=((-sp2.y*.5+.5)*innerHeight)+'px';rt.style.opacity=String(sm(cl((k-.5)/.5,0,1))*(t>5.6?(Math.floor(t*10)%2?1:.4):1));rt.querySelector('svg').style.transform='rotate('+(t*40)+'deg)'}else rt.style.display='none';
    C.streak.position.copy(HP).addScaledVector(toC,R*1.5);C.streak.quaternion.copy(CAM.quaternion);C.streak.scale.set(R*(f<0?6:30+10*Math.exp(-f*2)),R*.5,1);C.streak.material.opacity=f<0?unst*.25:.9;
    C.jets.forEach(j=>{const s=f<0?0:sm(cl(f/.5,0,1));j.visible=s>0;const up=V3(0,1,0).applyEuler(C.disk.rotation).multiplyScalar(j.userData.k);j.position.copy(HP).addScaledVector(up,R*6*s+R*.6);j.quaternion.setFromUnitVectors(V3(0,1,0),up.clone().negate());j.scale.set(1,s,1);j.material.uniforms.uI.value=.6*s;j.material.uniforms.uT.value=t});
    if(f>=0){const wr=R+f*140;C.wave.scale.setScalar(wr);C.wave.material.uniforms.uI.value=Math.max(0,.75*(1-f/1.8));C.wave.material.uniforms.uT.value=t;C.wring.scale.setScalar(R+f*190);C.wring.material.opacity=Math.max(0,.9*(1-f/1.8))}
    C.hl.color.setRGB(f<0?1:.8,f<0?.62:.9,f<0?.36:1);C.hl.intensity=f<0?2+unst*1.5*Math.random():Math.max(1.6,6*Math.exp(-f*1.2));C.fill.intensity=f<0?.08:.25;
    if(f>=0&&f<2.5){for(let i=0;i<18;i++){const a=Math.random()*6.283,e=Math.random()*2-1,dir=V3(Math.cos(a)*Math.sqrt(1-e*e),e*.35,Math.sin(a)*Math.sqrt(1-e*e)).applyEuler(C.disk.rotation);C.ej.emit(HP.x+dir.x*R,HP.y+dir.y*R,HP.z+dir.z*R,dir.x*55,dir.y*55,dir.z*55,1.8,[0xffffff,0xbfe2ff,0xc8b8ff][i%3])}}
    // fleet: cruise toward the hole, then the shockwave hits
    const hitT=C.flipT?C.flipT+.42:1e9;C.ships.forEach((c,i)=>{const adv=Math.min(k,3.9)*4.2;if(t>hitT){const h=t-hitT;if(!c.hit){c.hit=1;c.kick.set((Math.random()-.5)*6,2+Math.random()*3,38+Math.random()*10);c.spin.set((Math.random()-.5)*.5,(Math.random()-.5)*.4,(Math.random()-.5)*.9);C.cp.burst(c.g.position.x,c.g.position.y+1,c.g.position.z-4,60,8,4,1,[0xffd080,0xff7a3a,0xffffff],4)}
        c.kick.multiplyScalar(Math.pow(.55,dt));c.base.addScaledVector(c.kick,dt);c.g.rotation.x+=c.spin.x*dt;c.g.rotation.y+=c.spin.y*dt;c.g.rotation.z+=c.spin.z*dt;c.sh.material.uniforms.uI.value=Math.max(0,2.2*Math.exp(-h*1.6))*(1+.4*Math.sin(t*40));
        if(Math.random()<dt*3)C.cp.burst(c.g.position.x+(Math.random()-.5)*4,c.g.position.y+Math.random()*2,c.g.position.z+(Math.random()-.5)*12,20,5,3,.7,[0xffb060,0xffffff],1)}
      else{c.sh.material.uniforms.uI.value=f<0&&t>5.6?.12+.1*Math.random():.04}c.sh.material.uniforms.uT.value=t;
      c.g.position.set(c.base.x+Math.sin(t*.7+c.ph)*.3,c.base.y+Math.sin(t*.5+c.ph)*.4,c.base.z-(c.hit?0:adv));if(!c.hit)c.g.rotation.set(Math.sin(t*.4+c.ph)*.02,Math.PI,Math.sin(t*.3+c.ph)*.04);
      c.lt.forEach((l,j)=>l.visible=((t*1.6+j*.37+i*.2)%1)<.18)});
    C.ft.forEach((fi,i)=>{const u=fi.userData,s=k-.45-i*.05;if(u.dead){fi.visible=false;return}
      if(s<0){fi.visible=false;return}fi.visible=true;const z=O.z+40-s*58,x=O.x+u.o.x+Math.sin(s*2+i)*.6,y=O.y+u.o.y+2+Math.sin(s*1.5+i)*.4;fi.position.set(x,y,z+u.o.z);fi.rotation.set(0,Math.PI,Math.sin(s*3+i)*.4);
      if(C.flipT&&t>C.flipT+.3+i*.04&&i%3!==1){u.dead=1;C.cp.burst(x,y,z+u.o.z,80,10,6,1.1,[0xffe0a0,0xff8a3a,0xffffff,0x9fd0ff],1.2);C.sm.burst(x,y,z+u.o.z,10,3,2,1.4,[0xff9a4a,0xfff0c0],.6)}})}
  C.ej.tick(dt,0,.25);C.sm.tick(dt,0,.6);C.cp.tick(dt,0,1.2);
  // back on the court: pillar of light through the hoop
  C.pillar.visible=end;if(end){if(SKY&&!C.skyR){C.skyR=1;SKY.material.color.setRGB(1,1,1);S.fog.color.setHex(C.fog0[0])}const e=t-8.75;C.pillar.material.uniforms.uI.value=Math.max(0,2.4*Math.exp(-e*.9))*(1+.15*Math.sin(t*30));C.pillar.material.uniforms.uT.value=t;C.pillar.scale.set(1+e*.3,1,1+e*.3);
    C.cring.material.opacity=Math.max(0,.85*(1-e/1.6));C.cring.scale.setScalar(1+e*9);if(e<1.6&&Math.random()<.9)for(let i=0;i<4;i++)C.cp.emit(H.x+(Math.random()-.5)*1.4,RIM+Math.random()*.5,H.z+(Math.random()-.5)*1.4,(Math.random()-.5)*2,2+Math.random()*4,(Math.random()-.5)*2,1.6,[0xffffff,0xcfe6ff,0xb8c8ff][i%3])}}};
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.whov{overflow:hidden;font-family:'Oswald',system-ui,sans-serif;color:#bdf0ff}.whov>*{position:absolute}
.wh-scan{inset:0;opacity:0;background:repeating-linear-gradient(0deg,#8fe3ff0a 0 1px,transparent 1px 3px);mix-blend-mode:screen}
.wh-br{width:min(14vw,140px);height:min(14vw,140px);opacity:0;border:2px solid #8fe3ffcc;filter:drop-shadow(0 0 6px #4fc8ff);transform:scale(var(--s,1))}.wh-br.tl{left:3vw;top:4vh;border-right:0;border-bottom:0}.wh-br.tr{right:3vw;top:4vh;border-left:0;border-bottom:0}.wh-br.bl{left:3vw;bottom:4vh;border-right:0;border-top:0}.wh-br.br{right:3vw;bottom:4vh;border-left:0;border-top:0}
.wh-top{left:50%;top:4.5vh;transform:translateX(-50%);display:flex;gap:28px;font-size:clamp(11px,1.3vw,15px);letter-spacing:.35em;opacity:0;text-shadow:0 0 8px #4fc8ff}.wh-blink{color:#ff6a6a;animation:whb 1s steps(2) infinite}@keyframes whb{50%{opacity:.2}}
.wh-alert{left:50%;top:40%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:6px;opacity:0;padding:16px 34px;border:1px solid #ffb04a99;background:linear-gradient(90deg,#ffb04a00,#ffb04a22,#ffb04a00)}
.wh-alert small{font-size:clamp(11px,1.2vw,14px);letter-spacing:.5em;color:#ffcf8a}.wh-alert b{font-size:clamp(20px,3.4vw,44px);letter-spacing:.18em;color:#fff;text-shadow:0 0 18px #ffb04a,2px 0 #ff3a3a88,-2px 0 #3ab8ff88;white-space:nowrap}.wh-alert i{font-style:normal;font-family:Consolas,'Courier New',monospace;font-size:clamp(11px,1.2vw,14px);color:#bdf0ff}
.wh-ret{display:none;width:clamp(90px,11vw,150px);transform:translate(-50%,-50%);pointer-events:none}.wh-ret svg{width:100%;display:block;filter:drop-shadow(0 0 6px #4fc8ff)}.wh-ret span{position:absolute;left:105%;top:10%;white-space:nowrap;font-size:clamp(10px,1.1vw,13px);letter-spacing:.25em;color:#bdf0ff;text-shadow:0 0 8px #4fc8ff}.wh-ret em{font-style:normal;font-family:Consolas,'Courier New',monospace;color:#8fe3ffcc;letter-spacing:.1em}.wh-data{right:4.5vw;top:22vh;display:flex;flex-direction:column;gap:12px;opacity:0;text-align:right}.wh-data small{display:block;font-size:10px;letter-spacing:.4em;color:#8fe3ffaa}.wh-data b{font-family:Consolas,'Courier New',monospace;font-size:clamp(12px,1.4vw,17px);color:#e8fbff;text-shadow:0 0 8px #4fc8ff}
.wh-warn{left:50%;top:16vh;display:flex;flex-direction:column;align-items:center;gap:4px;opacity:0;padding:10px 30px;background:#ff6a1a26;border-top:2px solid #ffb04a;border-bottom:2px solid #ffb04a}.wh-warn b{font-size:clamp(20px,3vw,40px);letter-spacing:.2em;color:#ffd08a;text-shadow:0 0 16px #ff7a1a,3px 0 #ff2a2a99,-3px 0 #2ab8ff99}.wh-warn small{letter-spacing:.35em;font-size:clamp(10px,1.1vw,13px);color:#ffe2b8}
.wh-white{inset:0;background:radial-gradient(circle at 50% 45%,#fff,#eef6ff 60%,#dbe9ff);opacity:0}
.wh-title{left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:4px;opacity:0;white-space:nowrap}.wh-title small{font-size:clamp(14px,2vw,24px);letter-spacing:.5em;color:#fff;text-shadow:0 0 12px #8fd0ff}
.wh-title b{font-size:clamp(46px,9vw,120px);font-weight:700;line-height:1;color:#fff;letter-spacing:inherit;text-shadow:0 0 30px #9fd4ff,0 0 80px #6aa8ff}.wh-title i{font-style:normal;font-size:clamp(12px,1.5vw,18px);letter-spacing:.6em;color:#cfe8ff;border-top:1px solid #cfe8ff88;padding-top:6px}`}));
;

// ---------- 📐 bigger menu buttons: play buttons on the left, tiles on the right on wide screens ----------
{const mc=$('menu').querySelector('.card');if(mc&&!mc.classList.contains('m2')){const L=document.createElement('div'),T=document.createElement('div');L.className='card mcol mleft';T.className='card mcol mtiles';
  const left=new Set(['who','mcoin','online','rankb','wintb','bot','diff','mapsel']);
  [...mc.children].forEach(e=>{if(e.id==='xcap'||e.id==='xgar')return;if(e.tagName==='H1'||left.has(e.id)||e.classList.contains('seg'))L.append(e);else T.append(e)});
  mc.append(L,T);mc.classList.add('m2');
  // anything added to the menu card later goes with the tiles
  new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType===1&&n!==L&&n!==T&&n.parentNode===mc&&n.id!=='xcap'&&n.id!=='xgar')(n.tagName==='H1'||left.has(n.id)?L:T).append(n)}))).observe(mc,{childList:true})}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#menu .card.m2{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.32fr)!important;gap:22px 30px!important;align-items:center!important;width:min(95vw,1260px)!important;padding:26px 32px!important}
#menu .card.mcol{background:none!important;border:0!important;padding:0!important;margin:0!important;box-shadow:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;width:auto!important;max-width:none!important;min-width:0;
  display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:12px!important;animation:none!important;transform:none!important;border-radius:0!important;overflow:visible!important;align-content:center}
#menu .card.mcol::before,#menu .card.mcol::after{display:none!important;content:none!important}
#menu .card.mleft>h1{margin:0 0 2px!important}#menu .card.mleft>h1::after{content:'';display:block;width:64px;height:4px;margin:10px auto 0;border-radius:4px;background:linear-gradient(90deg,var(--ui-acc,#ff7a2a),var(--ui-acc2,#ffd23a));box-shadow:0 0 14px #ff6a3d88}
#menu .card>#online,#menu .card>#bot,#menu .card>#rankb,#menu .card>#wintb{padding:30px 12px!important;font-size:20px!important;letter-spacing:3px!important;min-height:96px}
#menu .card>.seg button{padding:12px 4px!important;font-size:13px!important}
#menu .card.mtiles>.mtile,#menu .card.mtiles>button{min-height:118px;padding:18px 6px!important;font-size:14px!important;gap:10px!important}
#menu .card.mtiles>.mtile::before,#menu .card.mtiles>button::before{width:54px!important;height:54px!important;font-size:28px!important;border-radius:16px!important}
@media (max-aspect-ratio:6/5),(max-width:920px){#menu .card.m2{grid-template-columns:1fr!important;width:min(96vw,780px)!important}#menu .card.mtiles>.mtile,#menu .card.mtiles>button{min-height:100px}}
@media (max-height:700px) and (min-aspect-ratio:6/5){#menu .card.mtiles>.mtile,#menu .card.mtiles>button{min-height:96px;padding:12px 4px!important}#menu .card>#online,#menu .card>#bot,#menu .card>#rankb,#menu .card>#wintb{padding:20px 10px!important;min-height:72px}}`}));
setTimeout(()=>{try{fitMenu()}catch(e){}},50);
;

// ---------- 🛍 previews skip the VS banner and the owner boss intro ----------
{const _sv=showVS;showVS=function(){if(SHOWC){const b=$('vs');if(b)b.className='hide';return Promise.resolve()}return _sv.apply(this,arguments)}}
{const _bv=bossVS;bossVS=function(){if(SHOWC)return;return _bv.apply(this,arguments)}}
// ---------- 🔊 sound for every goal effect that didn't have any ----------
const pn=(A,m,t,d,v)=>{aTone(A,mid(m),t,d||.9,'triangle',v||.06);aTone(A,mid(m+12),t,(d||.9)*.5,'sine',(v||.06)*.35)};
const bell=(A,m,t,v)=>{aTone(A,mid(m),t,1.6,'sine',v||.05);aTone(A,mid(m)*2.76,t,.6,'sine',(v||.05)*.3);aTone(A,mid(m)*5.4,t,.25,'sine',(v||.05)*.15)};
const boom=(A,t,v,f)=>{aTone(A,f||70,t,1.4,'sine',v||.6,24);aNoise(A,t,1.1,(v||.6)*.5,3000,140,'lowpass')};
const whoosh=(A,t,d,v,up)=>aNoise(A,t,d||.6,v||.12,up?250:3200,up?3200:250,'bandpass');
const crack=(A,t,v)=>{aNoise(A,t,.08,v||.3,6000,9000,'highpass');aNoise(A,t+.02,.9,(v||.3)*.8,1800,90,'lowpass')};
const crackle=(A,t,d,n,v)=>{for(let i=0;i<n;i++)aNoise(A,t+Math.random()*d,.03,(v||.06)*(.4+Math.random()),1800+Math.random()*5000,1500+Math.random()*4000,'bandpass')};
const FXSND={
  sparks:A=>{crackle(A,0,.9,26,.09);aNoise(A,0,.7,.06,5000,9000,'highpass');[84,88,91].forEach((m,i)=>aTone(A,mid(m),.05+i*.06,.3,'square',.012))},
  confetti:A=>{aNoise(A,0,.1,.35,2500,800,'bandpass');aTone(A,180,0,.12,'square',.05,900);[72,76,79,84,88].forEach((m,i)=>pn(A,m,.12+i*.07,.5,.05));crackle(A,.1,1.2,14,.03)},
  fire:A=>{whoosh(A,0,.9,.18,true);aNoise(A,.1,1.3,.12,700,300,'lowpass');crackle(A,.2,1.2,20,.07)},
  lightning:A=>{crack(A,0,.4);aTone(A,60,.05,1.6,'sine',.35,30);aNoise(A,.2,1.8,.14,600,90,'lowpass')},
  holy:A=>{aPad(A,[mid(72),mid(76),mid(79),mid(84)],0,2.6,.06,'triangle',3800);[96,91,88].forEach((m,i)=>bell(A,m,i*.25,.04));aNoise(A,0,1.4,.03,7000,9000,'bandpass')},
  cursed:A=>{aTone(A,46,0,2,'sawtooth',.08,38);aTone(A,49,0,2,'sawtooth',.06,41);aNoise(A,0,1.6,.08,300,1500,'bandpass');aNoise(A,.6,.9,.05,4000,1200,'bandpass');boom(A,.05,.35,55)},
  thunder:A=>{[.25,.55,.85,1.15,1.45,1.8].forEach(t=>{crack(A,t,.18+Math.random()*.1);aNoise(A,t+.05,.8,.08,900,120,'lowpass')});crack(A,2.15,.5);boom(A,2.16,.7,55);aNoise(A,0,3,.05,500,200,'lowpass')},
  nova:A=>{whoosh(A,0,.5,.15,true);boom(A,.05,.5,80);aPad(A,[mid(64),mid(71),mid(76),mid(83)],.1,2.6,.05,'triangle',3000);[88,95,100].forEach((m,i)=>bell(A,m,.2+i*.18,.035))},
  hell:A=>{boom(A,0,.55,60);aNoise(A,0,2.8,.16,900,250,'lowpass');aTone(A,55,.1,2.6,'sawtooth',.09,45);aTone(A,82,.1,2.6,'sawtooth',.05,70);crackle(A,.2,2.5,40,.06);bell(A,45,.3,.12);bell(A,45,1.6,.09)},
  huss:A=>{whoosh(A,0,.5,.16,true);aTone(A,220,.05,.5,'sawtooth',.05,880);boom(A,.5,.5,75);aNoise(A,.5,.4,.12,6000,2000,'bandpass');[76,83,88].forEach((m,i)=>pn(A,m,.6+i*.08,.8,.05))},
  poseidon:A=>{aNoise(A,0,4.6,.1,500,200,'lowpass');aNoise(A,.3,.9,.1,300,1400,'bandpass');boom(A,1,.6,60);aNoise(A,1,1.5,.25,4000,500,'lowpass');aNoise(A,1.25,1.4,.2,2500,300,'bandpass');crack(A,1.7,.3);aNoise(A,2.3,1.6,.14,1800,400,'bandpass');aPad(A,[mid(50),mid(57),mid(62)],.5,4,.05,'sawtooth',800);aNoise(A,3.9,.8,.12,3000,300,'lowpass')},
  cosmic:A=>{aPad(A,[mid(52),mid(59),mid(64),mid(71)],0,7,.05,'triangle',1800);aTone(A,40,0,7,'sine',.15);[0,.4,.8,1.2].forEach(t=>bell(A,88+Math.round(Math.random()*7),t+.6,.03));aNoise(A,1.2,1.3,.08,200,3000,'bandpass');boom(A,2.5,.25,90);aNoise(A,4.4,1,.1,300,5000,'bandpass');aTone(A,120,4.6,.8,'sawtooth',.05,900);boom(A,5.4,.85,55);aNoise(A,5.4,1.5,.2,7000,800,'bandpass');[76,83,88,95].forEach((m,i)=>bell(A,m,5.6+i*.12,.04))},
  hades:A=>{boom(A,.15,.35,50);aNoise(A,.15,1.6,.1,400,120,'lowpass');aTone(A,300,.8,1.3,'sawtooth',.04,90);boom(A,1.95,.45,45);aTone(A,260,2.05,.9,'sawtooth',.04,80);whoosh(A,2.9,.6,.15,false);
    aPad(A,[mid(38),mid(45),mid(49),mid(52)],3.45,17.3,.06,'sawtooth',650);aTone(A,36,3.45,17.3,'sine',.16);for(let t=4;t<20;t+=.95)aTone(A,55,t,.18,'sine',.22),aTone(A,52,t+.22,.15,'sine',.15);
    crackle(A,3.5,17,120,.04);[3.6,8,12,16].forEach(t=>bell(A,40,t,.1));boom(A,12.65,.8,45);aNoise(A,12.65,1.6,.2,5000,300,'lowpass');boom(A,16.7,.5,55);boom(A,19.4,.9,40);aNoise(A,19.4,1.4,.25,6000,200,'lowpass');whoosh(A,20.2,.7,.15,true);aPad(A,[mid(57),mid(64),mid(69)],20.8,.6,.05,'triangle',2400)}};
function fxSound(id){if(!id||id==='none'||id==='deathnote')return;if(CUT&&(CUT.aud||CUT.id!==id&&WFX[id]))return;if(WFX[id]&&CUT&&CUT.id===id&&CUT.aud)return;
  const f=FXSND[id]||(/^cw_/.test(id)?(A=>{const st=(FXS[id]&&FXS[id].up>8)?1:0;whoosh(A,0,.6,.14,true);[76,79,83,88,91].forEach((m,i)=>bell(A,m+st*2,.15+i*.09,.035));crackle(A,.2,1.2,18,.05)}):null);if(!f)return;
  const A=mkAud();if(!A)return;try{f(A)}catch(e){}if(CUT&&CUT.id===id&&!CUT.aud)CUT.aud2=A;else setTimeout(()=>audEnd(A),6000)}
{const _b=burst;burst=function(id){const r=_b.apply(this,arguments);try{fxSound(id)}catch(e){}return r}}
{const _ec=endCut;endCut=function(){try{if(CUT&&CUT.aud2){audEnd(CUT.aud2);CUT.aud2=null}}catch(e){}return _ec.apply(this,arguments)}}
;

// ---------- ❄ the four Glacier goal effects, rebuilt as real effects (they used to be plain particles) ----------
function wCam2(C,pose){wCam(C,pose);const f=C.camFn;C.camFn=(dt,p)=>{f(dt,p);P.forEach(q=>{if(q&&q.g)q.g.visible=true})}}
function wKeep(C,dur){const a=[ARENA&&ARENA.visible,CITY&&CITY.visible];wInit(C,dur);if(ARENA)ARENA.visible=a[0];if(CITY)CITY.visible=a[1]}
let GTX={};
function gtFlake(){if(GTX.fl)return GTX.fl;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(32,32);g.strokeStyle='#fff';g.lineCap='round';g.shadowColor='#bfe6ff';g.shadowBlur=6;
  for(let k=0;k<6;k++){g.save();g.rotate(k*Math.PI/3);g.lineWidth=3;g.beginPath();g.moveTo(0,0);g.lineTo(0,-26);g.stroke();g.lineWidth=2;[[-10,7],[-17,6]].forEach(([y,l])=>{g.beginPath();g.moveTo(0,y);g.lineTo(l,y-l);g.moveTo(0,y);g.lineTo(-l,y-l);g.stroke()});g.restore()}
  return GTX.fl=new THREE.CanvasTexture(c)}
function gtStar(){if(GTX.st)return GTX.st;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,255,255,.6)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
  g.globalCompositeOperation='lighter';[[64,3],[3,64]].forEach(([w,h])=>{const l=g.createLinearGradient(32-w/2,32-h/2,32+w/2,32+h/2);l.addColorStop(0,'rgba(255,255,255,0)');l.addColorStop(.5,'rgba(255,255,255,1)');l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(32-w/2,32-h/2,w,h)});
  return GTX.st=new THREE.CanvasTexture(c)}
function gtFrost(){if(GTX.fr)return GTX.fr;const S2=512,c=document.createElement('canvas');c.width=c.height=S2;const g=c.getContext('2d');g.translate(S2/2,S2/2);g.strokeStyle='rgba(220,245,255,.9)';g.lineCap='round';g.shadowColor='#9fdcff';g.shadowBlur=8;
  const br=(x,y,a,l,w,d)=>{if(d>5||l<6)return;const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();const n=2+(Math.random()*2|0);for(let i=0;i<n;i++){const f=.3+Math.random()*.6,xm=x+(x2-x)*f,ym=y+(y2-y)*f;br(xm,ym,a+(Math.random()<.5?-1:1)*(.5+Math.random()*.6),l*(.35+Math.random()*.3),w*.6,d+1)}br(x2,y2,a+(Math.random()-.5)*.4,l*.7,w*.8,d+1)};
  for(let k=0;k<18;k++)br(0,0,k/18*6.283+Math.random()*.2,60+Math.random()*50,3.2,0);const r=g.createRadialGradient(0,0,0,0,0,S2/2);r.addColorStop(0,'rgba(200,235,255,.35)');r.addColorStop(.6,'rgba(160,210,255,.12)');r.addColorStop(1,'rgba(160,210,255,0)');g.fillStyle=r;g.fillRect(-S2/2,-S2/2,S2,S2);
  return GTX.fr=new THREE.CanvasTexture(c)}
function frostDecal(C,col){const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:gtFrost(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:col||0xbfe6ff,opacity:0,fog:false}));m.rotation.x=-Math.PI/2;m.position.set(H.x,.025,H.z+1.2);m.renderOrder=1;C.g.add(m);return m}
function iceMat(){return new THREE.MeshStandardMaterial({color:0xcdefff,emissive:0x1a6aff,emissiveIntensity:.32,roughness:.06,metalness:.15,transparent:true,opacity:.9,flatShading:true})}
// soft flame points with an age-based colour ramp
function flamePts(C,n){const ge=new THREE.BufferGeometry(),pos=new Float32Array(n*3).fill(-99),ag=new Float32Array(n).fill(1),sz=new Float32Array(n);ge.setAttribute('position',new THREE.BufferAttribute(pos,3));ge.setAttribute('age',new THREE.BufferAttribute(ag,1));ge.setAttribute('sz',new THREE.BufferAttribute(sz,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uI:{value:1}},vertexShader:`attribute float age,sz;varying float vA;void main(){vA=age;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*(1.-age*.45)*(320./-mv.z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying float vA;uniform float uI;void main(){vec2 p=gl_PointCoord-.5;float d=length(p*vec2(1.,.8));float a=pow(smoothstep(.5,.0,d),1.6);vec3 c=mix(vec3(.8,.96,1.),vec3(.35,.75,1.),smoothstep(0.,.25,vA));c=mix(c,vec3(.2,.35,1.),smoothstep(.25,.6,vA));c=mix(c,vec3(.45,.15,.75),smoothstep(.6,1.,vA));gl_FragColor=vec4(c*a*(1.-vA)*uI*.55,1.);}`});
  const o=new THREE.Points(ge,m);o.frustumCulled=false;C.g.add(o);const v=Array.from({length:n},()=>({l:0}));let I=0;
  return{o,m,emit(x,y,z,vx,vy,vz,life,s){const q=v[I];Object.assign(q,{x,y,z,vx,vy,vz,l:life,ml:life,s,sp:Math.random()*6.28});I=(I+1)%n},
    tick(dt,swirl){for(let i=0;i<n;i++){const q=v[i];if(q.l<=0){pos[i*3+1]=-99;ag[i]=1;continue}q.l-=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vx+=Math.sin(q.y*3+q.sp)*dt*1.6;q.vz+=Math.cos(q.y*2.6+q.sp)*dt*1.6;q.vy+=dt*1.2;
      if(swirl){const dx=q.x-H.x,dz=q.z-H.z;q.x+=-dz*swirl*dt;q.z+=dx*swirl*dt}pos[i*3]=q.x;pos[i*3+1]=q.y;pos[i*3+2]=q.z;ag[i]=1-q.l/q.ml;sz[i]=q.s}ge.attributes.position.needsUpdate=true;ge.attributes.age.needsUpdate=true;ge.attributes.sz.needsUpdate=true}}}
Object.assign(CUTDUR,{blizzard:5.2,icequake:4.8,frostfire:4.8,diamonddust:4.8});
// ===== BLIZZARD =====
WFX.blizzard={setup(C){wKeep(C,5.2);const g=C.g,N=1800,pos=new Float32Array(N*3);C.fv=[];for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*32;pos[i*3+1]=Math.random()*14;pos[i*3+2]=H.z-8+Math.random()*26;C.fv.push(.6+Math.random()*.8)}
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(pos,3));C.fl=new THREE.Points(ge,new THREE.PointsMaterial({map:gtFlake(),size:.26,transparent:true,depthWrite:false,opacity:0,fog:true}));C.fl.frustumCulled=false;g.add(C.fl);
  const T=600,tp=new Float32Array(T*3).fill(-99),tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.BufferAttribute(tp,3));C.tw=Array.from({length:T},()=>({a:Math.random()*6.28,y:Math.random()*10,s:1.8+Math.random()*2.5}));C.tn=new THREE.Points(tg,new THREE.PointsMaterial({map:gtFlake(),size:.2,transparent:true,depthWrite:false,opacity:0,color:0xeaf6ff}));C.tn.frustumCulled=false;g.add(C.tn);
  C.dec=frostDecal(C);C.ic=[];const im=iceMat();for(let i=0;i<18;i++){const a=i/18*6.283,c=new THREE.Mesh(new THREE.ConeGeometry(.035+Math.random()*.025,1,6),im);c.rotation.x=Math.PI;c.position.set(H.x+Math.cos(a)*.24,RIM-.02,H.z+.55+Math.sin(a)*.24);c.userData.h=.25+Math.random()*.45;c.scale.set(1,.001,1);g.add(c);C.ic.push(c)}
  C.sh=wPool(C,500,.2,true,gtStar());C.L=fxLight(0);C.L.color.setHex(0xbfe6ff);
  const A=C.aud=mkAud();if(A){for(let i=0;i<6;i++)aNoise(A,i*.8,1.6,.07+i*.01,300+Math.random()*500,500+Math.random()*700,'bandpass');aNoise(A,0,5.2,.07,250,180,'lowpass');[.5,1.5,2.4,3.1].forEach(t=>aNoise(A,t,1.1,.16,250,1400,'bandpass'));
    aTone(A,mid(88),.3,2.6,'sine',.012);aTone(A,mid(95)*1.004,.6,2.4,'sine',.01);crackle(A,2.1,1.2,40,.05);aNoise(A,3.62,.5,.3,6000,9000,'highpass');[96,100,103,107,108].forEach((m,i)=>bell(A,m,3.65+i*.06,.035));aNoise(A,3.62,1.2,.15,3000,300,'lowpass')}
  wCam2(C,t=>{const w=sm(cl(t/.5,0,1))*(1-sm(cl((t-4.6)/.6,0,1))),u=sm(cl(t/4.2,0,1));return[lp(7,4.6,u),lp(4.6,3.6,u),lp(H.z+10,H.z+7.6,u),lp(.8,0,u),lp(1.6,2.4,u),H.z+1,lp(62,56,u),w]})},
 tick(C,dt){const t=C.t,k=sm(cl((t-.2)/.7,0,1))*(1-sm(cl((t-4.4)/.8,0,1))),W=lp(3,13,sm(cl((t-.5)/1.5,0,1)))*k;
  S.fog.color.setRGB(lp((C.fog0[0]>>16&255)/255,.6,k),lp((C.fog0[0]>>8&255)/255,.66,k),lp((C.fog0[0]&255)/255,.76,k));S.fog.near=lp(C.fog0[1],3,k);S.fog.far=lp(C.fog0[2],36,k);if(SKY)SKY.material.color.setRGB(lp(1,.5,k),lp(1,.56,k),lp(1,.68,k));if(HEMI)HEMI.intensity=(set.night?.45:.9)*(1-.4*k);if(SUN)SUN.intensity=(set.night?.5:1.6)*(1-.55*k);
  C.fl.material.opacity=k;const pa=C.fl.geometry.attributes.position.array,gust=1+.6*Math.sin(t*2.3)+.4*Math.sin(t*5.1);
  for(let i=0;i<C.fv.length;i++){const j=i*3,dx=pa[j]-H.x,dz=pa[j+2]-H.z,r=Math.hypot(dx,dz)+.6;pa[j]+=(-dz/r*W*.8-dx/r*W*.25+W*.6*gust)*C.fv[i]*dt;pa[j+2]+=(dx/r*W*.8-dz/r*W*.25)*C.fv[i]*dt;pa[j+1]-=(1.4+C.fv[i])*dt;
    if(pa[j+1]<0)pa[j+1]+=14;if(pa[j]>16)pa[j]-=32;if(pa[j]<-16)pa[j]+=32;if(pa[j+2]>H.z+18)pa[j+2]-=26;if(pa[j+2]<H.z-8)pa[j+2]+=26}C.fl.geometry.attributes.position.needsUpdate=true;
  const tk=sm(cl((t-1)/.8,0,1))*(1-sm(cl((t-3.6)/.4,0,1)));C.tn.material.opacity=tk;const tp=C.tn.geometry.attributes.position.array;C.tw.forEach((q,i)=>{q.a+=(7-q.y*.45)*dt;q.y+=q.s*dt;if(q.y>10)q.y=0;const r=.35+q.y*.32+Math.sin(q.y*2+t*3)*.1;tp[i*3]=H.x+Math.cos(q.a)*r;tp[i*3+1]=q.y;tp[i*3+2]=H.z+.8+Math.sin(q.a)*r});C.tn.geometry.attributes.position.needsUpdate=true;
  const ds=sm(cl((t-1.4)/2,0,1));C.dec.scale.setScalar(.5+ds*15);C.dec.material.opacity=ds*.4*(1-sm(cl((t-4.5)/.7,0,1)));
  C.ic.forEach((c,i)=>{const u=easeB(cl((t-2.1-i*.03)/.6,0,1));c.scale.set(1,Math.max(.001,u*c.userData.h),1);c.position.y=RIM-.02-u*c.userData.h/2;c.visible=t<3.66||t>9});
  if(!C.b&&t>=3.65){C.b=1;SHK=.7;C.sh.burst(H.x,RIM,H.z+.55,320,6,5,1.4,[0xffffff,0xcfeeff,0x8fd0ff],.4)}C.sh.tick(dt,5,.6);
  C.L.position.set(H.x,RIM+.5,H.z+1);C.L.intensity=t>3.6&&t<4.4?6*(1-(t-3.6)/.8):k*1.5}};
// ===== ICEQUAKE =====
function iqCracks(){const P2=[],D=[],W=[],add=(a,b,da,db,w)=>{const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1,nx=-dz/l*w,nz=dx/l*w;P2.push(a.x-nx,.03,a.z-nz,a.x+nx,.03,a.z+nz,b.x+nx,.03,b.z+nz,a.x-nx,.03,a.z-nz,b.x+nx,.03,b.z+nz,b.x-nx,.03,b.z-nz);[da,da,db,da,db,db].forEach(x=>D.push(x));for(let i=0;i<6;i++)W.push(w)};
  const crack=(x,z,a,len,w,d0,dep)=>{let p={x,z},d=d0;const n=Math.max(4,len/.7|0);for(let i=0;i<n;i++){a+=(Math.random()-.5)*.7;const s=len/n,q={x:p.x+Math.cos(a)*s,z:p.z+Math.sin(a)*s};if(Math.abs(q.x)>7.4||q.z>8||q.z<-6)break;add(p,q,d,d+s,w*(1-i/n*.6));d+=s;if(dep<1&&Math.random()<.22)crack(q.x,q.z,a+(Math.random()<.5?-1:1)*(.6+Math.random()*.5),len*.4,w*.6,d,dep+1);p=q}};
  for(let k=0;k<9;k++)crack(H.x,H.z+.6,Math.PI*(.05+k/8*.9)+(Math.random()-.5)*.2,6+Math.random()*5,.07,0,0);
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P2),3));ge.setAttribute('dd',new THREE.BufferAttribute(new Float32Array(D),1));return ge}
WFX.icequake={setup(C){wKeep(C,4.8);const g=C.g,ge=iqCracks();C.cm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uR:{value:0},uI:{value:1},uT:{value:0}},vertexShader:`attribute float dd;varying float vD;void main(){vD=dd;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float vD;uniform float uR,uI,uT;void main(){if(vD>uR)discard;float e=1.-smoothstep(uR-1.2,uR,vD)*.3;float f=.8+.2*sin(vD*6.-uT*12.);gl_FragColor=vec4(vec3(.55,.9,1.)*2.*e*f*uI,1.);}`});
  C.cr=new THREE.Mesh(ge,C.cm);C.cr.renderOrder=2;g.add(C.cr);const ge2=ge.clone(),p2=ge2.attributes.position.array;for(let i=0;i<p2.length;i+=3)p2[i+1]=.028;C.cg=new THREE.Mesh(ge2,C.cm.clone());C.cg.scale.set(1,1,1);g.add(C.cg);C.cg.material.uniforms.uI.value=.35;
  C.dec=frostDecal(C,0x8fd0ff);const cg=new THREE.OctahedronGeometry(1,0);C.sp=new THREE.InstancedMesh(cg,iceMat(),84);C.sp.frustumCulled=false;C.sp.castShadow=true;g.add(C.sp);C.dm=new THREE.Object3D();C.dm.scale.setScalar(.0001);C.dm.updateMatrix();for(let i=0;i<84;i++)C.sp.setMatrixAt(i,C.dm.matrix);
  C.sd=[];for(let w=0;w<3;w++){const n=[22,28,34][w];for(let i=0;i<n;i++){const a=Math.PI*(-.08+1.16*i/n)+(Math.random()-.5)*.1,r=[2.2,3.8,5.4][w]+(Math.random()-.5)*.6;C.sd.push({w,x:H.x+Math.cos(a)*r,z:H.z+.6+Math.sin(a)*r,h:.5+Math.random()*.9+(2-w)*.2,s:.18+Math.random()*.14,tx:Math.cos(a)*.35,tz:Math.sin(a)*.35,ry:Math.random()*6})}}
  C.big=[];const bm=iceMat();for(let i=0;i<7;i++){const m=new THREE.Mesh(cg,bm),a=i/7*6.28;m.userData={x:H.x+(i?Math.cos(a)*.6:0),z:H.z+1+(i?Math.sin(a)*.6:0),h:i?1.6+Math.random()*.8:3,s:i?.32:.55,tx:i?Math.cos(a)*.3:0,tz:i?Math.sin(a)*.3:0};m.visible=false;g.add(m);C.big.push(m)}
  C.db=wPool(C,700,.16,true,gtStar());C.ch=wPool(C,300,.12,false);C.mi=wPool(C,160,1.6,true);C.L=fxLight(0);C.L.color.setHex(0x7ac8ff);
  const A=C.aud=mkAud();if(A){aTone(A,38,0,4.6,'sine',.28);aNoise(A,0,4.6,.12,260,90,'lowpass');for(let i=0;i<22;i++)aNoise(A,.35+i*.055+Math.random()*.03,.05,.12,1200+Math.random()*3000,900+Math.random()*2000,'bandpass');
    [1.2,1.8,2.4].forEach((t,w)=>{boom(A,t,.35+w*.1,70-w*8);aNoise(A,t,.5,.2,5000,1500,'bandpass');for(let i=0;i<6;i++)aTone(A,mid([76,79,81,84,88,91][(i+w)%6]),t+i*.04,.5,'triangle',.03)});
    aTone(A,90,3,.9,'sawtooth',.05,420);boom(A,4,.85,50);aNoise(A,4,.9,.35,8000,2500,'highpass');[100,96,93,91,88,84,81].forEach((m,i)=>bell(A,m,4.02+i*.07,.04))}
  wCam2(C,t=>{const w=sm(cl(t/.45,0,1))*(1-sm(cl((t-4.2)/.6,0,1))),u=sm(cl(t/4,0,1));return[lp(7.8,5.2,u),lp(4.4,2.8,u),lp(H.z+9.4,H.z+7,u),lp(.8,0,u),lp(.6,1.2,u),H.z+2,lp(60,56,u),w]})},
 tick(C,dt){const t=C.t,D=C.dm;C.cm.uniforms.uR.value=Math.max(0,(t-.35)*7);C.cm.uniforms.uT.value=t;const cf=1-sm(cl((t-4)/.8,0,1));C.cm.uniforms.uI.value=cf;C.cg.material.uniforms.uR.value=C.cm.uniforms.uR.value;C.cg.material.uniforms.uI.value=.35*cf;
  const ds=sm(cl((t-.4)/2.5,0,1));C.dec.scale.setScalar(1+ds*14);C.dec.material.opacity=ds*.7*cf;
  C.sd.forEach((s,i)=>{const t0=[1.2,1.8,2.4][s.w]+Math.hypot(s.x-H.x,s.z-H.z)*.02,u=easeB(cl((t-t0)/.32,0,1)),dn=sm(cl((t-4.1)/.6,0,1)),h=s.h*(u-dn*1.1);D.position.set(s.x,h*.5-.05,s.z);D.rotation.set(s.tz*1.2,s.ry,-s.tx*1.2);D.scale.set(s.s,Math.max(.001,s.h*Math.max(0,u-dn)),s.s);D.updateMatrix();C.sp.setMatrixAt(i,D.matrix);
    if(!s.e&&t>=t0){s.e=1;C.ch.burst(s.x,.1,s.z,5,2.2,3,.8,[0xdff4ff,0xa8dcff],.2);C.mi.emit(s.x,.3,s.z,0,.4,0,1.2,0x1a2a3a)}});C.sp.instanceMatrix.needsUpdate=true;
  [1.2,1.8,2.4].forEach((tw,w)=>{if(t>=tw&&!(C['w'+w])){C['w'+w]=1;SHK=.45+w*.15}});
  C.big.forEach((m,i)=>{const d=m.userData,u=easeB(cl((t-3-i*.04)/.45,0,1));m.visible=t>3&&t<4;m.position.set(d.x,d.h*u*.5,d.z);m.rotation.set(d.tz,i,-d.tx);m.scale.set(d.s,Math.max(.001,d.h*u*.55),d.s)});
  if(!C.bb&&t>=4){C.bb=1;SHK=1.1;C.db.burst(H.x,1.6,H.z+1,560,9,8,1.6,[0xffffff,0xcfeeff,0x8fd0ff,0x6ab0ff],1.2);C.ch.burst(H.x,1.4,H.z+1,180,7,7,1.4,[0xeaf8ff,0xa8dcff],1)}
  C.db.tick(dt,7,.4);C.ch.tick(dt,12,.2);C.mi.tick(dt,-.2,.8);C.L.position.set(H.x,1.5,H.z+1.5);C.L.intensity=(t>4&&t<4.6?9*(1-(t-4)/.6):0)+cf*Math.min(1,t)*1.6*(1+.3*Math.sin(t*20))}};
// ===== FROSTFIRE =====
WFX.frostfire={setup(C){wKeep(C,4.8);const g=C.g;C.fp=flamePts(C,2200);C.em=wPool(C,400,.12,true,gtStar());C.dec=frostDecal(C,0x6ad8ff);
  C.vx=new THREE.Mesh(new THREE.CylinderGeometry(1.25,.45,9,40,24,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:{value:0},uI:{value:0}},vertexShader:`varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vU;varying vec3 vP;uniform float uT,uI;${WH_GLSL_NOISE}void main(){float a=vU.x*6.2832+vU.y*5.-uT*3.;vec3 q=vec3(cos(a)*1.5,sin(a)*1.5,vU.y*6.-uT*4.);float n=fbm(q),m=fbm(q*2.3+n);float f=smoothstep(.3,.75,n*.6+m*.6)*(1.-vU.y*.0)*smoothstep(0.,.12,vU.y)*smoothstep(1.,.75,vU.y);
      vec3 c=mix(vec3(.2,.4,1.),vec3(.7,.95,1.),m);c=mix(c,vec3(1.),smoothstep(.75,1.,n));gl_FragColor=vec4(c*f*uI*.7,1.);}`}));C.vx.position.set(H.x,4.5,H.z+.7);g.add(C.vx);
  C.rg=new THREE.Mesh(new THREE.RingGeometry(.85,1,96),new THREE.MeshBasicMaterial({color:0x9fe0ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));C.rg.rotation.x=-Math.PI/2;C.rg.position.set(H.x,.05,H.z+.8);g.add(C.rg);
  C.L=fxLight(0);C.L.color.setHex(0x5ab8ff);C.L2=fxLight(1);C.L2.color.setHex(0xb08aff);
  const A=C.aud=mkAud();if(A){aNoise(A,.25,.8,.25,180,2600,'bandpass');aTone(A,90,.25,.6,'sawtooth',.06,40);for(let i=0;i<9;i++)aNoise(A,.6+i*.45,.7,.14,500+Math.random()*300,400,'lowpass');crackle(A,.5,4,70,.06);
    aTone(A,mid(91),.8,3,'sine',.012);aTone(A,mid(98)*1.006,1,2.8,'sine',.01);aNoise(A,1,.8,.12,300,1800,'bandpass');aTone(A,60,1,2.4,'sawtooth',.05,90);
    aNoise(A,3.1,.4,.15,300,4000,'bandpass');boom(A,3.4,.7,60);aNoise(A,3.4,1.2,.25,5000,300,'lowpass');[88,91,95,100].forEach((m,i)=>bell(A,m,3.5+i*.08,.04))}
  wCam2(C,t=>{const w=sm(cl(t/.5,0,1))*(1-sm(cl((t-4.2)/.6,0,1))),a=lp(.9,-.5,sm(cl(t/4.4,0,1))),r=lp(9,7.2,sm(cl(t/4,0,1)));return[H.x+Math.sin(a)*r,lp(1.8,3.2,sm(cl(t/4,0,1))),H.z+.7+Math.cos(a)*r,0,lp(1.6,3.2,sm(cl((t-.8)/2.5,0,1))),H.z+.7,58,w]})},
 tick(C,dt){const t=C.t,on=t>.3&&t<4.2,k=1-sm(cl((t-3.9)/.8,0,1)),nk=sm(cl(t/.6,0,1))*k;if(SKY)SKY.material.color.setRGB(lp(1,.14,nk),lp(1,.18,nk),lp(1,.36,nk));S.fog.color.setRGB(lp((C.fog0[0]>>16&255)/255,.05,nk),lp((C.fog0[0]>>8&255)/255,.07,nk),lp((C.fog0[0]&255)/255,.16,nk));if(HEMI)HEMI.intensity=(set.night?.45:.9)*(1-.6*nk);if(SUN)SUN.intensity=(set.night?.5:1.6)*(1-.8*nk);
  if(on)for(let i=0;i<16;i++){const a=Math.random()*6.283,r=3.1+(Math.random()-.5)*.35;C.fp.emit(H.x+Math.cos(a)*r,.05,H.z+.7+Math.sin(a)*r,(Math.random()-.5)*.4,1+Math.random()*1.6,(Math.random()-.5)*.4,.7+Math.random()*.6,.55+Math.random()*.5)}
  if(t>1&&t<3.6)for(let i=0;i<14;i++){const a=Math.random()*6.283,y=Math.random()*1.2,r=.5+Math.random()*.5;C.fp.emit(H.x+Math.cos(a)*r,y,H.z+.7+Math.sin(a)*r,Math.cos(a)*.4,4+Math.random()*4,Math.sin(a)*.4,1+Math.random()*.6,.7+Math.random()*.6)}
  if(!C.b&&t>=3.4){C.b=1;SHK=.9;for(let i=0;i<400;i++){const a=Math.random()*6.283,s=2+Math.random()*7;C.fp.emit(H.x,.3+Math.random()*3,H.z+.7,Math.cos(a)*s,2+Math.random()*7,Math.sin(a)*s,.8+Math.random()*.6,.8+Math.random()*.6)}C.em.burst(H.x,2,H.z+.7,220,7,7,1.8,[0xffffff,0xbfe8ff,0x9fd0ff,0xd8c8ff],2)}
  if(Math.random()<.7)C.em.emit(H.x+(Math.random()-.5)*6,.2,H.z+.7+(Math.random()-.5)*6,(Math.random()-.5),1.5+Math.random()*2,(Math.random()-.5),1.6,[0xffffff,0xbfe8ff,0xc8b8ff][Math.random()*3|0]);
  C.fp.tick(dt,t>1&&t<3.6?1.6:.3);C.em.tick(dt,-.6,.5);const vi=sm(cl((t-1)/.5,0,1))*(t<3.4?1:Math.max(0,1-(t-3.4)/.8));C.vx.material.uniforms.uT.value=t;C.vx.material.uniforms.uI.value=vi;C.vx.scale.set(1+(t>3.4?(t-3.4)*1.8:0),lp(.2,1,sm(cl((t-1)/.8,0,1))),1+(t>3.4?(t-3.4)*1.8:0));C.vx.position.y=4.5*C.vx.scale.y;
  const ds=sm(cl((t-.4)/2,0,1));C.dec.scale.setScalar(1+ds*9);C.dec.material.opacity=ds*.8*k;
  if(t>=3.4){const e=(t-3.4);C.rg.scale.setScalar(1+e*14);C.rg.material.opacity=Math.max(0,.9*(1-e/1.2))}
  const fl=.75+.25*Math.sin(t*23)+.15*Math.sin(t*41);C.L.position.set(H.x,1.5,H.z+.7);C.L.intensity=(on?3.5*fl:0)*k+(t>3.4&&t<4?6*(1-(t-3.4)/.6):0);C.L2.position.set(H.x,5,H.z+.7);C.L2.intensity=vi*3*fl}};
// ===== DIAMOND DUST =====
function ddPts(C,n){const ge=new THREE.BufferGeometry(),pos=new Float32Array(n*3),ph=new Float32Array(n),sz=new Float32Array(n);for(let i=0;i<n;i++){pos[i*3]=(Math.random()-.5)*26;pos[i*3+1]=.3+Math.random()*11;pos[i*3+2]=H.z-6+Math.random()*20;ph[i]=Math.random()*100;sz[i]=.04+Math.random()*.1}
  ge.setAttribute('position',new THREE.BufferAttribute(pos,3));ge.setAttribute('ph',new THREE.BufferAttribute(ph,1));ge.setAttribute('sz',new THREE.BufferAttribute(sz,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0},uI:{value:0},uM:{value:gtStar()}},vertexShader:`attribute float ph,sz;uniform float uT;varying float vT;varying float vP;void main(){vP=ph;vT=pow(max(0.,sin(uT*(2.+mod(ph,3.))+ph)),6.);vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(sz*(.35+vT*1.6)*(420./-mv.z),22.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform float uI;uniform sampler2D uM;varying float vT;varying float vP;void main(){vec4 s=texture2D(uM,gl_PointCoord);vec3 c=.75+.25*cos(6.2832*(vec3(0.,.33,.67)+fract(vP*.13)));gl_FragColor=vec4(c*s.r*(.25+vT*1.2)*uI,1.);}`});
  const o=new THREE.Points(ge,m);o.frustumCulled=false;C.g.add(o);return{o,m,pos,home:pos.slice()}}
function ddDiamond(){const pr=[[0,-1.15],[.98,0],[1,.06],[.58,.42],[0,.42]].map(([x,y])=>new THREE.Vector2(x,y));const ge=new THREE.LatheGeometry(pr,10).toNonIndexed();ge.computeVertexNormals();const n=ge.attributes.position.count,col=new Float32Array(n*3),c=new THREE.Color();
  for(let i=0;i<n;i+=3){c.setHSL(Math.random(),.45,.82);for(let j=0;j<3;j++){col[(i+j)*3]=c.r;col[(i+j)*3+1]=c.g;col[(i+j)*3+2]=c.b}}ge.setAttribute('color',new THREE.BufferAttribute(col,3));
  return new THREE.Mesh(ge,new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:220,specular:0xffffff,emissive:0x2a4060,transparent:true,opacity:.94}))}
WFX.diamonddust={setup(C){wKeep(C,4.8);const g=C.g;C.dd=ddPts(C,2400);C.pl=[];const pgT=document.createElement('canvas');pgT.width=32;pgT.height=256;const pg=pgT.getContext('2d'),gr=pg.createLinearGradient(0,0,0,256);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,250,235,1)');gr.addColorStop(1,'rgba(255,255,255,0)');pg.fillStyle=gr;pg.fillRect(0,0,32,256);const hz=pg.createLinearGradient(0,0,32,0);hz.addColorStop(0,'rgba(0,0,0,1)');hz.addColorStop(.5,'rgba(0,0,0,0)');hz.addColorStop(1,'rgba(0,0,0,1)');pg.globalCompositeOperation='destination-out';pg.fillStyle=hz;pg.fillRect(0,0,32,256);
  const pT=new THREE.CanvasTexture(pgT);C.tx.push(pT);[[-7,H.z+3],[-4.5,H.z+7],[0,H.z-3],[4.5,H.z+7],[7,H.z+3],[0,H.z+9]].forEach(([x,z],i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.7,16),new THREE.MeshBasicMaterial({map:pT,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,color:new THREE.Color().setHSL(.1+i*.02,.4,.8),fog:false}));m.position.set(x,6,z);g.add(m);C.pl.push(m)});
  C.halo=new THREE.Mesh(new THREE.RingGeometry(5.2,6.4,128),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uI:{value:0}},vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 vP;uniform float uI;void main(){float r=(length(vP)-5.2)/1.2;vec3 c=.5+.5*cos(6.2832*(r*.8+vec3(0.,.33,.67)));gl_FragColor=vec4(c*smoothstep(0.,.25,r)*smoothstep(1.,.6,r)*uI*.5,1.);}`}));C.halo.position.set(H.x,8,H.z-7);g.add(C.halo);
  C.sun=new THREE.Sprite(new THREE.SpriteMaterial({map:gtStar(),color:0xfff6e0,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0,fog:false}));C.sun.scale.setScalar(3.5);C.sun.position.copy(C.halo.position);g.add(C.sun);
  C.dia=ddDiamond();C.dia.position.set(H.x,RIM+2.4,H.z+.6);C.dia.scale.setScalar(.001);g.add(C.dia);C.dl=fxLight(0);C.dl.color.setHex(0xe8f4ff);
  C.rr=new THREE.Mesh(new THREE.RingGeometry(.9,1,128),C.halo.material.clone());C.rr.position.copy(C.dia.position);g.add(C.rr);C.gl=wPool(C,700,.2,true,gtStar());
  const A=C.aud=mkAud();if(A){const sc=[84,86,88,91,93,96,98,100,103,105];for(let i=0;i<34;i++)bell(A,sc[Math.random()*sc.length|0],.1+i*.09+Math.random()*.04,.022+Math.random()*.012);aNoise(A,0,4.6,.035,7000,9500,'bandpass');aPad(A,[mid(72),mid(79),mid(84),mid(88)],0,4.6,.04,'triangle',4200);
    aNoise(A,1.4,1.7,.1,300,6000,'bandpass');aTone(A,mid(60),1.4,1.8,'sine',.05,mid(84));aNoise(A,3.2,.2,.25,9000,4000,'bandpass');aPad(A,[mid(76),mid(83),mid(88),mid(91),mid(95)],3.2,1.6,.06,'triangle',5000);[108,105,103,100,98,96,93,91].forEach((m,i)=>bell(A,m,3.25+i*.06,.035))}
  wCam2(C,t=>{const w=sm(cl(t/.5,0,1))*(1-sm(cl((t-4.2)/.6,0,1))),u=sm(cl(t/3.6,0,1));return[lp(-5.5,-2.8,u),lp(2.6,3.8,u),lp(H.z+9,H.z+8.6,u),H.x,lp(RIM+1.2,RIM+2,u),H.z+.4,lp(64,58,u),w]})},
 tick(C,dt){const t=C.t,k=sm(cl(t/.8,0,1))*(1-sm(cl((t-4.1)/.7,0,1))),D=C.dd;if(SKY)SKY.material.color.setRGB(lp(1,.5,k),lp(1,.6,k),lp(1,.86,k));if(HEMI)HEMI.intensity=(set.night?.45:.9)*(1-.35*k);const pa=D.pos,dp=C.dia.position;D.m.uniforms.uT.value=t;D.m.uniforms.uI.value=k*1.3;
  const cv=sm(cl((t-1.3)/1.8,0,1)),ex=t>3.2?t-3.2:0;for(let i=0;i<pa.length;i+=3){const h=D.home,d=(i/3%7)*.06,c=cl(cv*1.15-d,0,1);let x=h[i]+Math.sin(t*.6+i)*.3,y=h[i+1]-t*.15,z=h[i+2];
    if(ex>0){const dx=h[i]-dp.x,dy=h[i+1]-dp.y,dz=h[i+2]-dp.z,l=Math.hypot(dx,dy,dz)||1,o=Math.min(1,ex*1.6);pa[i]=dp.x+dx/l*o*(4+l*.6);pa[i+1]=dp.y+dy/l*o*(4+l*.6)-ex*ex*1.2;pa[i+2]=dp.z+dz/l*o*(4+l*.6)}
    else{pa[i]=lp(x,dp.x,c*c);pa[i+1]=lp(y,dp.y,c*c);pa[i+2]=lp(z,dp.z,c*c)}}D.o.geometry.attributes.position.needsUpdate=true;
  C.pl.forEach((m,i)=>{m.rotation.y=Math.atan2(CAM.position.x-m.position.x,CAM.position.z-m.position.z);m.material.opacity=sm(cl((t-.3-i*.1)/.8,0,1))*(1-sm(cl((t-3.8)/.8,0,1)))*.55*(1+.15*Math.sin(t*3+i))});
  C.halo.lookAt(CAM.position);C.halo.material.uniforms.uI.value=k*.8;C.sun.material.opacity=k*.9;
  const ds=easeB(cl((t-1.3)/1.9,0,1));C.dia.visible=t<3.2;C.dia.scale.setScalar(Math.max(.001,ds*1.35));C.dia.rotation.y=t*2.2;C.dia.rotation.z=Math.sin(t*1.3)*.15;
  if(!C.b&&t>=3.2){C.b=1;SHK=.6;C.gl.burst(dp.x,dp.y,dp.z,600,8,6,1.8,[0xffffff,0xffe8f0,0xe0f0ff,0xfff4c8,0xd8ffe8],.6)}C.gl.tick(dt,2.5,.5);
  if(ex>0){C.rr.lookAt(CAM.position);C.rr.scale.setScalar(1+ex*12);C.rr.material.uniforms.uI.value=Math.max(0,2*(1-ex/1.2))}else C.rr.material.uniforms.uI.value=0;
  C.dl.position.copy(dp);C.dl.intensity=t<3.2?ds*3*(1+.3*Math.sin(t*25)):Math.max(0,8*(1-ex/.7))}};
// the old particle-only versions of these four no longer fire their white pixels on top
['blizzard','icequake','frostfire','diamonddust'].forEach(id=>{if(FXS[id])FXS[id].sz=.001})
;

// ---------- 🎵 owner intro music: plays for both players when the owner matches online, everything else muted ----------
// every game sound goes through one master volume so it can be muted while the music plays
(function(){const _cn=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d){try{if(d&&typeof AudioDestinationNode!=='undefined'&&d instanceof AudioDestinationNode){const c=d.context;if(!c.__mg){c.__mg=c.createGain();_cn.call(c.__mg,d)}if(this!==c.__mg){const a=[...arguments];a[0]=c.__mg;return _cn.apply(this,a)}}}catch(e){}return _cn.apply(this,arguments)}})();
function sfxMute(on){try{const c=ax();if(!c)return;if(!c.__mg){c.__mg=c.createGain();c.__mg.connect(c.destination)}const g=c.__mg.gain,n=c.currentTime;g.cancelScheduledValues(n);g.setValueAtTime(g.value,n);g.linearRampToValueAtTime(on?0:1,n+(on?.15:.8))}catch(e){}}
const IDB={db:null,open(){return this.db||(this.db=new Promise((res,rej)=>{const r=indexedDB.open('hoops',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}))},
  async get(k){try{const d=await this.open();return await new Promise(res=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(null)})}catch(e){return null}},
  async set(k,v){try{const d=await this.open();await new Promise(res=>{const tx=d.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=res;tx.onerror=res})}catch(e){}}};
const IM={el:null,url:null,tm:null,fade:null};
async function introGet(force){if(!rtdb)return null;try{const m=(await withTO(rtdb.ref('ownmus/m').once('value'),6000,'Music')).val();if(!m||(!m.on&&!force))return null;const c=await IDB.get('ownmus');if(c&&c.v===m.v&&c.d)return Object.assign({},m,{d:c.d});
  const d=(await withTO(rtdb.ref('ownmus/d').once('value'),20000,'Music')).val();if(!d)return null;IDB.set('ownmus',{v:m.v,d});return Object.assign({},m,{d})}catch(e){console.warn('intro music',e);return null}}
function introStop(fast){if(!IM.el)return;const el=IM.el;IM.el=null;clearTimeout(IM.tm);clearInterval(IM.fade);let v=el.volume;const step=()=>{v-=fast?.25:.06;if(v<=0){try{el.pause()}catch(e){}if(IM.url){URL.revokeObjectURL(IM.url);IM.url=null}clearInterval(IM.fade);return}el.volume=Math.max(0,v)};IM.fade=setInterval(step,50);sfxMute(false)}
function introPlay(mu){if(!mu||!mu.d)return;introStop(true);try{const b64=mu.d.split(',')[1],mime=(mu.d.match(/^data:([^;]+)/)||[])[1]||'audio/webm',bin=atob(b64),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
  IM.url=URL.createObjectURL(new Blob([u8],{type:mime}));const el=new Audio(IM.url);el.volume=cl(+mu.vol||1,0,1);el.currentTime=+mu.st||0;IM.el=el;const len=cl(+mu.len||12,1,30);
  el.play().then(()=>{sfxMute(true);IM.tm=setTimeout(()=>introStop(),len*1000)}).catch(e=>{console.warn('intro play',e);IM.el=null;sfxMute(false)});el.onended=()=>{if(IM.el===el)introStop(true)}}catch(e){console.warn('intro',e)}}
// start it with the VS intro of an online match against the owner (both sides)
{const _sv=showVS;showVS=function(){const r=_sv.apply(this,arguments);try{if(NET&&!SHOWC&&uid&&ownerIn()){const m0=NET.m||NET.base;introGet().then(mu=>{if(mu&&running&&NET&&(NET.m||NET.base)===m0)introPlay(mu)})}}catch(e){}return r}}
{const _nc=netClose;netClose=function(){try{introStop()}catch(e){}return _nc.apply(this,arguments)}}
// owner screen
document.body.insertAdjacentHTML('beforeend',`<div id="ims" class="screen hide"><div class="card imcard"><h1>🎵 Intro music</h1><p class="sub">Plays for you <b>and</b> your opponent when you get matched online. Every other sound is muted while it plays.</p>
<div id="imcur" class="imbox"></div><label class="imfile"><input type="file" id="imfile" accept="audio/*"><span>📁 Pick a song or sound file</span></label><div id="imname" class="help"></div>
<div class="imrow"><span>Start at</span><input type="range" id="imst" min="0" max="0" step="0.5" value="0"><b id="imstv">0:00</b></div>
<div class="imrow"><span>Length</span><input type="range" id="imln" min="4" max="30" step="1" value="12"><b id="imlnv">12s</b></div>
<div class="imrow"><span>Volume</span><input type="range" id="imvo" min="0.2" max="1" step="0.05" value="1"><b id="imvov">100%</b></div>
<div class="imb"><button id="impv" class="ghost">▶ Preview clip</button><button id="imsave">💾 Save as my intro</button></div><div id="improg" class="hide"><i></i><span></span></div>
<label class="imon"><input type="checkbox" id="imon"> Play it in my online matches</label><div class="imb"><button id="imtest" class="ghost">▶ Play saved intro</button><button id="imdel" class="ghost">🗑 Remove</button></div>
<button id="imback">Back</button></div></div>`);SCR.push('ims');
let IMB=null,IMF=null,IMP=null;
const fmtS=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
function imRender(m){$('imcur').innerHTML=m?'<b>✅ Intro saved</b> · '+(m.len|0)+'s · '+(m.on?'<span style="color:#7dff9a">ON</span>':'<span style="color:#ff8a8a">OFF</span>')+' · updated '+ago(m.t):'<b>No intro saved yet.</b> Pick a file below.';$('imon').checked=!!(m&&m.on);$('imtest').disabled=$('imdel').disabled=!m}
async function imOpen(){if(!isOwner())return toast('Owner only');show('ims');imRender(null);try{const m=(await rtdb.ref('ownmus/m').once('value')).val();imRender(m)}catch(e){$('imcur').textContent='Could not load: '+(e.code||e.message)}}
['imst','imln','imvo'].forEach(id=>$(id).oninput=()=>{$('imstv').textContent=fmtS(+$('imst').value);$('imlnv').textContent=$('imln').value+'s';$('imvov').textContent=Math.round($('imvo').value*100)+'%'});
$('imfile').onchange=async()=>{const f=$('imfile').files[0];if(!f)return;if(f.size>40e6)return toast('That file is too big (40 MB max)');IMF=f;$('imname').textContent='Loading '+f.name+'…';
  try{const ac=new (window.AudioContext||window.webkitAudioContext)();IMB=await ac.decodeAudioData(await f.arrayBuffer());ac.close();$('imst').max=Math.max(0,Math.floor(IMB.duration-4));$('imst').value=0;$('imname').textContent='🎶 '+f.name+' · '+fmtS(IMB.duration);$('imst').oninput()}
  catch(e){IMB=null;$('imname').textContent='Could not read that file. Try an MP3, M4A, WAV or OGG.'}};
function imStopPrev(){if(IMP){try{IMP.stop()}catch(e){}try{IMP.context.close()}catch(e){}IMP=null;$('impv').textContent='▶ Preview clip'}}
$('impv').onclick=()=>{if(IMP)return imStopPrev();if(!IMB)return toast('Pick a file first');const ac=new (window.AudioContext||window.webkitAudioContext)(),s=ac.createBufferSource(),g=ac.createGain();s.buffer=IMB;g.gain.value=+$('imvo').value;s.connect(g);g.connect(ac.destination);s.start(0,+$('imst').value,+$('imln').value);s.onended=imStopPrev;IMP=s;$('impv').textContent='■ Stop'};
// cut the clip and record it to a small file (it plays the clip silently in real time while recording)
function imEncode(buf,st,len,onP){return new Promise((res,rej)=>{try{const ac=new (window.AudioContext||window.webkitAudioContext)(),src=ac.createBufferSource(),g=ac.createGain(),dst=ac.createMediaStreamDestination();src.buffer=buf;src.connect(g);g.connect(dst);
  const t0=ac.currentTime+.1;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(1,t0+.15);g.gain.setValueAtTime(1,t0+Math.max(.2,len-1));g.gain.linearRampToValueAtTime(0,t0+len);
  const mt=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/webm'].find(x=>window.MediaRecorder&&MediaRecorder.isTypeSupported(x));if(!mt)throw new Error('This browser can’t record audio');
  const rec=new MediaRecorder(dst.stream,{mimeType:mt,audioBitsPerSecond:96000}),ch=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};rec.onstop=()=>{ac.close();const b=new Blob(ch,{type:mt.split(';')[0]}),fr=new FileReader();fr.onload=()=>res(fr.result);fr.onerror=()=>rej(fr.error);fr.readAsDataURL(b)};
  rec.start(250);src.start(t0,st,len);const iv=setInterval(()=>{const p=cl((ac.currentTime-t0)/len,0,1);onP&&onP(p);if(p>=1){clearInterval(iv);setTimeout(()=>rec.stop(),250)}},100)}catch(e){rej(e)}})}
$('imsave').onclick=async()=>{if(!isOwner())return;if(!IMB)return toast('Pick a file first');imStopPrev();const st=+$('imst').value,len=+$('imln').value,vol=+$('imvo').value,pr=$('improg');pr.classList.remove('hide');$('imsave').disabled=true;
  const P2=p=>{pr.querySelector('i').style.width=(p*100)+'%';pr.querySelector('span').textContent='Processing… '+Math.round(p*100)+'%'};
  try{let d=await imEncode(IMB,st,len,P2);if(d.length>1900000)throw new Error('Clip came out too big, try a shorter length');pr.querySelector('span').textContent='Uploading…';
    const m={v:Date.now(),len,vol,st:0,on:true,t:TS()};await withTO(rtdb.ref('ownmus').set({m,d}),30000,'Uploading');IDB.set('ownmus',{v:m.v,d});toast('🎵 Intro music saved');imRender(Object.assign({},m,{t:Date.now()}))}
  catch(e){toast('Could not save: '+(e.code||e.message)+(e.code==='PERMISSION_DENIED'?' (database rules need the intro music update)':''))}pr.classList.add('hide');$('imsave').disabled=false};
$('imon').onchange=()=>rtdb.ref('ownmus/m/on').set($('imon').checked).then(()=>imOpen()).catch(e=>toast(e.code||e.message));
$('imtest').onclick=async()=>{if(IM.el)return introStop(true);const mu=await introGet(true);if(!mu)return toast('No intro saved');introPlay(mu)};
$('imdel').onclick=()=>{if(confirm('Remove your intro music?'))rtdb.ref('ownmus').remove().then(()=>{toast('Removed');imRender(null)}).catch(e=>toast(e.code||e.message))};
$('imback').onclick=()=>{imStopPrev();introStop(true);show('menu')};
// open it from the owner panel and with /intromusic
{const h=$('conh');if(h)h.insertAdjacentHTML('afterend','<div id="conq" class="hide"><button id="conim">🎵 Intro music</button></div>');$('conim').onclick=()=>{toggleCon(false);imOpen()}}
{const _ai=adminInit;adminInit=function(){const r=_ai.apply(this,arguments);try{$('conq').classList.toggle('hide',!isOwner())}catch(e){}return r}}
{const _rc=runCmd;runCmd=async function(line){if(/^\/intromusic\b/i.test(String(line||'').trim())){if(!isOwner())throw new Error('Owner only');imOpen();return'Opening intro music'}return _rc.apply(this,arguments)}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`.imcard{width:min(96vw,560px)!important;gap:12px!important}.imbox{padding:12px;border-radius:12px;background:#ffffff0c;border:1px solid #ffffff1a;font-size:14px}
.imfile{display:block;cursor:pointer}.imfile input{display:none}.imfile span{display:block;padding:16px;border:2px dashed #ffffff33;border-radius:14px;font-weight:700;letter-spacing:1px}.imfile:hover span{border-color:#ff9a4a;background:#ff9a4a14}
.imrow{display:grid;grid-template-columns:80px 1fr 60px;gap:10px;align-items:center;text-align:left}.imrow input{width:100%}.imrow b{text-align:right;font-family:ui-monospace,monospace}
.imb{display:flex;gap:8px}.imb button{flex:1}.imon{display:flex;gap:8px;align-items:center;justify-content:center;font-weight:600}#improg{position:relative;height:26px;border-radius:13px;background:#ffffff12;overflow:hidden}#improg i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#ff7a2a,#ffd23a)}#improg span{position:relative;line-height:26px;font-size:12px;font-weight:700}
#conq{margin:-2px 0 8px}#conq button{width:100%;padding:8px;border-radius:10px;background:linear-gradient(90deg,#ff7a2a,#ffd23a);color:#1a0d00;font-weight:800;border:0;cursor:pointer}`}));
;

// ---------- 🛠 online fixes: cutscene + queue, synced check-up, ankle breaks, speed hacks, lag pause ----------
// 1) a match that starts while you're in a cutscene / preview ends it first (you used to stay stuck in it)
{const _bn=beginNet;beginNet=function(){try{if(SHOWC)scEnd()}catch(e){}try{if(CUT)endCut()}catch(e){}try{document.body.classList.remove('cine');const f=$('fade');if(f)f.style.opacity=0}catch(e){}return _bn.apply(this,arguments)}}
// 2) the check-up at the start of a round happens at the same moment on both screens (server clock), and the ball always
//    ends with whoever the shared ball record says has it
let CHKLIVE=0;
{const _sc=startChk;startChk=function(who){_sc(who);if(NET&&chk){chk.net=1;chk.liveAt=CHKLIVE||0;CHKLIVE=0;chk.t0=performance.now()}}}
function chkHolder(){const N=NET,r=N&&N.rec;if(!r||r.k!=='h')return;P[0].ball=r.o===uid;P[1].ball=r.o===N.opp;P.forEach(p=>{if(p.ball){p.dl=4;p.dt=0}})}
function chkFinish(){chk=null;INTRO=0;chkHolder();try{say('LIVE')}catch(e){}}
{const _ct=chkTick;chkTick=function(dt){const c=chk;if(!c||!c.net||!NET)return _ct(dt);const now=nowS();
  if(c.liveAt&&now>=c.liveAt)return chkFinish();
  if(c.hold){if(!c.liveAt&&performance.now()-c.t0>8000)chkFinish();return}
  if(c.liveAt&&now<c.liveAt-2600)return;
  _ct(dt);if(chk===null){chk=Object.assign(c,{hold:1});chkHolder()}}}
{const _ab=applyBall;applyBall=function(R){const N=NET;
  if(R&&R.k==='h'&&(R.rs||R.n===0))CHKLIVE=(R.t||nowS())+(R.n===0?6000:2600);
  else if(chk&&chk.net&&R&&R.k)chk=null;// the game moved on (steal, shot, loose ball): nobody stays frozen in a check-up
  const r=_ab.apply(this,arguments);
  if(R&&R.k==='h'&&R.n===0&&!R.rs&&chk&&chk.net){chk.liveAt=CHKLIVE;CHKLIVE=0}
  return r}}
// 3) ankle breaks: the player who got crossed falls on BOTH screens for 3 seconds and can't move, steal, block or jump
{const _oa=onAct;onAct=function(v,N){if(v&&NET===N&&v.n>(N.aon||0)&&v.k==='x'){N.aon=v.n;const me=P[0];me.fall=3;me.ch=0;me.stl=0;me.sp=false;me.m=0;$('meter').style.display='none';say('You got crossed! 😵');return}return _oa.apply(this,arguments)}}
// 4) the other player's movement: smoother prediction (server timestamps, capped at real top speed), frozen while they're down,
//    and speed-hack detection
{const _nr=netRecv;netRecv=function(q,v){const N=NET;if(N&&q===P[1])N.lastRecv=performance.now();
  try{if(q.fall>0&&q.tgt&&v.e===q.tgt.e)v=Object.assign({},v,{x:q.tgt.x,z:q.tgt.z})}catch(e){}
  const prev=q.tgt;_nr(q,v);
  try{if(prev&&v.e===prev.e&&typeof v.t==='number'&&typeof prev.t==='number'&&v.t>prev.t){const d=(v.t-prev.t)/1000,dx=v.x-prev.x,dz=v.z-prev.z;
    let vx=dx/d,vz=dz/d;const m=Math.hypot(vx,vz);if(m>8.6){vx*=8.6/m;vz*=8.6/m}if(d>.02&&d<.8){q._vx=lp(q._vx||0,vx,.5);q._vz=lp(q._vz||0,vz,.5)}else{q._vx=q._vz=0}
    spdCheck(q,Math.hypot(dx,dz),d)}}catch(e){}}}
function spdCheck(q,dist,d){const N=NET;if(!N||N.opp===OWNUID||q.fin||q.mvk||q.fall>0)return;const w=N.sw||(N.sw={d:0,t:0,hits:[]}),now=performance.now();
  if(d<.5&&dist>3.4){w.hits.push(now)}else{w.d+=dist;w.t+=d;if(w.t<.45)return;const sp=w.d/w.t;w.d=0;w.t=0;if(sp>10.5)w.hits.push(now);w.last=sp}
  w.hits=w.hits.filter(x=>now-x<12000);if(w.hits.length>=3&&!N.cheat)flagSpeed(w.last||0)}
function flagSpeed(sp){const N=NET;N.cheat=1;say('⚠ SPEED HACK DETECTED');toast('⚠ '+OPP+' is moving faster than the game allows. They were reported, and if you lose this game it won’t count against you.');
  try{rtdb.ref('reports').push({u:uid,n:String(myName()).slice(0,20),ty:'cheat',w:N.opp,wn:String(OPP).slice(0,20),x:'Auto-detected speed hacking: moving about '+(sp?sp.toFixed(1):'10+')+' m/s (the fastest legit build is about 8)',m:String(N.m||N.base||'').slice(0,120),t:TS(),st:'open'}).catch(()=>{})}catch(e){}}
{const _eg=endGame;endGame=function(w,msg,neutral){if(NET&&NET.cheat&&!w&&!neutral)return _eg.call(this,w,(msg?msg+' · ':'')+'Speed hack detected, so this loss doesn’t count',true);return _eg.apply(this,arguments)}}
// 5) lag pause: if the other player's updates stop arriving (they froze or lagged), you can't keep playing against a frozen
//    player — so nobody scores 6 points while the other screen is stuck
function lagUI(st){let b=$('lagb');if(!st){if(b)b.classList.add('hide');return}if(!b){document.body.insertAdjacentHTML('beforeend','<div id="lagb" class="hide"><b>⏸ Waiting for <span></span>’s connection…</b><small></small><button id="lagx" class="ghost">Leave (doesn’t count as a loss)</button></div>');b=$('lagb');$('lagx').onclick=()=>{if(NET)endGame(false,'You left because the other player kept lagging',true)}}
  b.classList.remove('hide');b.querySelector('span').textContent=OPP||'opponent';const s=st/1000;b.querySelector('small').textContent='Paused '+s.toFixed(0)+'s · play continues when they’re back';$('lagx').style.display=s>10?'':'none'}
function lagTick(){const N=NET;if(!N||!running||ending||!N.live||INTRO>0||chk){if(N)N.lagP=0;lagUI(0);return}
  const st=N.lastRecv?performance.now()-N.lastRecv:0;if(N.lastRecv&&st>1300&&!document.hidden){N.hold=performance.now()+150;N.lagP=1;lagUI(st)}else if(N.lagP){N.lagP=0;lagUI(0)}}
{const _nw=netWatch;netWatch=function(dt){_nw(dt);try{lagTick()}catch(e){}}}
{const _ac=act;act=function(a,down){if(NET&&NET.lagP&&a!=='cam'&&down)return;return _ac.apply(this,arguments)}}
{const _nc=netClose;netClose=function(){try{lagUI(0)}catch(e){}return _nc.apply(this,arguments)}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`#lagb{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:40;display:flex;flex-direction:column;align-items:center;gap:6px;padding:14px 22px;border-radius:16px;background:#0d0a1cee;border:1px solid #ffd23a66;box-shadow:0 12px 40px #000a;font-family:'Oswald',system-ui,sans-serif;color:#fff;text-align:center}#lagb.hide{display:none}#lagb b{font-size:18px;letter-spacing:1px}#lagb small{color:#cfc8e8}#lagb button{width:auto!important;padding:8px 16px!important;font-size:13px!important}`}));
;

// ---------- 🪙 harder bots pay more for a win ----------
const BOTWIN=[20,40,70,110,160,240];
{const _c=coin;coin=function(k){if(k==='win'&&!NET&&!SHOWC){const o=COIN.win;COIN.win=BOTWIN[cl(set.diff|0,0,5)];try{_c(k)}finally{COIN.win=o}return}return _c(k)}}
function diffHint(){try{const seg=$('diff');if(!seg)return;seg.querySelectorAll('button').forEach((b,i)=>{b.title='Win: '+BOTWIN[i]+' coins'});let h=$('diffw');if(!h){seg.insertAdjacentHTML('afterend','<div id="diffw"></div>');h=$('diffw')}h.textContent='Beat this bot: +'+BOTWIN[cl(set.diff|0,0,5)]+' 🪙'}catch(e){}}
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#diff'))setTimeout(diffHint,30)});setTimeout(diffHint,800);
// ---------- 🤝 Play friends: search any player and challenge them to a 1v1 ----------
document.body.insertAdjacentHTML('beforeend',`<div id="frd" class="screen hide"><div class="card frcard"><h1>🤝 Play friends</h1><p class="sub">Search a friend (or any player) and challenge them to a 1v1.</p>
<div class="frsb"><input id="frq" placeholder="🔎 Search by name or #id" autocomplete="off" maxlength="20"></div><div id="frl"><p class="help">Loading…</p></div><button id="frback">Back</button></div></div>`);SCR.push('frd');
let FRS={friends:[],inReq:[],outReq:[]},FRP={};
async function frOpen(){if(!prof)return toast('Log in first');show('frd');$('frq').value='';$('frl').innerHTML='<p class="help">Loading…</p>';
  try{const [s,p]=await Promise.all([withTO(SOC(uid).get(),10000,'Friends').catch(()=>null),withTO(rtdb.ref('presence').once('value'),8000,'Online list').catch(()=>null),dirLoad()]);const d=s&&s.exists?s.data():{};FRS={friends:d.friends||[],inReq:d.inReq||[],outReq:d.outReq||[]};FRP=(p&&p.val())||{}}catch(e){}
  frRender();setTimeout(()=>$('frq').focus(),50)}
function frStat(u){const v=FRP[u];if(!v)return['off','Offline'];return v.s==='bot'?['game','Playing a bot']:v.s==='queue'?['q','In queue']:['on','Online']}
function frRender(){const q=$('frq').value.trim().toLowerCase().replace(/^#/,''),L=$('frl');L.textContent='';const rank=u=>({on:0,q:1,game:2,off:3})[frStat(u)[0]];
  let ids=FRS.friends.slice();if(q){const all=Object.keys(DIR).filter(u=>u!==uid&&DIR[u]&&DIR[u].n&&(String(DIR[u].n).toLowerCase().includes(q)||String(DIR[u].i||'')===q));ids=[...new Set(ids.filter(u=>all.includes(u)).concat(all))]}
  ids.sort((a,b)=>(FRS.friends.includes(b)-FRS.friends.includes(a))||(rank(a)-rank(b))||String((DIR[a]||{}).n||'').localeCompare(String((DIR[b]||{}).n||'')));ids=ids.slice(0,40);
  if(!ids.length){L.innerHTML='<p class="help">'+(q?'No players found for “'+esc(q)+'”.':'No friends yet. Search a player above to add them or challenge them.')+'</p>';return}
  if(!q)L.insertAdjacentHTML('beforeend','<h3 class="frh">Your friends</h3>');
  ids.forEach(u=>{const d=DIR[u]||{},nm=d.n||'Player',[c,t]=frStat(u),fr=FRS.friends.includes(u),r=document.createElement('div');r.className='frr';
    r.innerHTML='<i class="dot '+c+'"></i><div class="frn"><b>'+nameHTML(nm,u)+'</b><small>'+(d.i?'#'+d.i+' · ':'')+t+(fr?' · 🤝 friend':'')+'</small></div>';
    const B=(txt,cls,fn)=>{const b=document.createElement('button');b.textContent=txt;if(cls)b.className=cls;b.onclick=fn;r.append(b)};
    B('⚔ 1v1','frgo',()=>{if(c==='off'&&!confirm(nm+' looks offline. Send the invite anyway?'))return;sendInvite(u,nm)});
    if(!fr&&!FRS.outReq.includes(u))B(FRS.inReq.includes(u)?'Accept':'+ Add','ghost',async()=>{try{if(FRS.inReq.includes(u)){await acceptFriend(u);FRS.friends.push(u)}else{await addFriend(u);FRS.outReq.push(u);toast('Friend request sent')}frRender()}catch(e){toast(e.message||'Could not do that')}});
    B('Profile','ghost',()=>openProfile(u));L.append(r)})}
$('frq').addEventListener('input',()=>frRender());$('frq').addEventListener('keydown',e=>e.stopPropagation());$('frback').onclick=()=>show('menu');
{const ms=$('msgb')||$('dmb');const html='<button id="frb">Play Friends</button>';if(ms)ms.insertAdjacentHTML('afterend',html);else{const t=document.querySelector('#menu .mtiles');t&&t.insertAdjacentHTML('afterbegin',html)}$('frb').onclick=frOpen;const b=$('frb');b.classList.add('mtile');b.style.setProperty('--ac','#3ad08a')}
// ---------- 🏅 badge levels: earn badge points and level badges up to ★★★ ----------
const BLVC=[0,3,6],BDPBUY=1500;
function bLv(id){if(prof&&prof.id===1)return 3;return cl(((ECO.blv||{})[id])|0||1,1,3)}
const BLVT={b_speed:l=>'+'+(8+2*(l-1))+'% movement speed',b_sharp:l=>'Green zone +'+[4,5.5,7][l-1]+'%',b_lock:l=>'Steal reach '+(1.95+.12*(l-1)).toFixed(2)+' · block reach '+(2.9+.15*(l-1)).toFixed(2),b_space:l=>'Spacemaker cooldown '+(6-(l-1))+'s',b_phantom:l=>'Untouchable for '+(2.5+.5*(l-1))+'s after a block'};
ECO_F.push('blv','bdp','pfc');
function bdpAdd(n,why){ECO.bdp=(ECO.bdp|0)+n;ecoSave();toast('🏅 +'+n+' badge point'+(n>1?'s':'')+(why?' ('+why+')':'')+' · level up badges in Builds')}
{const _eg=endGame;endGame=function(w,msg,neutral){const net=!!NET,diff=set.diff|0,sc=SHOWC;const r=_eg.apply(this,arguments);try{if(w&&!neutral&&!sc&&prof&&(net||diff>=2))bdpAdd(1,net?'online win':'win vs '+['Easy','Medium','Hard','Pro','Elite','Legend'][diff]+' bot')}catch(e){}return r}}
{const _st=stat;stat=function(k){const r=_st.apply(this,arguments);try{if(k==='perfects'&&prof){ECO.pfc=(ECO.pfc|0)+1;if(ECO.pfc%10===0)bdpAdd(1,'10 perfect shots')}}catch(e){}return r}}
{const _rb=renderBld;renderBld=function(){_rb.apply(this,arguments);try{let box=$('blvbox');if(!box){box=document.createElement('div');box.id='blvbox';const at=$('bpbox')||$('bldbad');at.parentNode.insertBefore(box,at.nextSibling)}
  const own=Object.keys(BADGES).filter(id=>id!=='bnone'&&isOwned(id)),pts=prof&&prof.id===1?99:(ECO.bdp|0);
  box.innerHTML='<h3 class="bldh">🏅 Badge levels <small>'+pts+' badge point'+(pts===1?'':'s')+'</small></h3><p class="help">Earn badge points by winning online or vs Hard+ bots, and for every 10 perfect shots.</p><div class="blvg">'+(own.length?own.map(id=>{const l=bLv(id),c=BLVC[l];return'<div class="blvr"><div><b>'+esc(BADGES[id][0])+' <span class="stars">'+'★'.repeat(l)+'<i>'+'★'.repeat(3-l)+'</i></span></b><small>'+(BLVT[id]?BLVT[id](l):'')+(l<3&&BLVT[id]?' → <em>'+BLVT[id](l+1)+'</em>':'')+'</small></div>'+(l<3?'<button data-b="'+id+'"'+(pts<c?' class="ghost"':'')+'>Level up · '+c+' pts</button>':'<em class="max">MAX</em>')+'</div>'}).join(''):'<p class="help">You don’t own any badges yet. Get them in the shop.</p>')+'</div>'+
    '<button id="bdpbuy" class="ghost">Buy 1 badge point · '+BDPBUY.toLocaleString()+' 🪙</button>';
  box.querySelectorAll('button[data-b]').forEach(b=>b.onclick=()=>{const id=b.dataset.b,l=bLv(id),c=BLVC[l];if(prof&&prof.id===1)return toast('Owner badges are already max level');if((ECO.bdp|0)<c)return toast('You need '+c+' badge points');ECO.bdp-=c;(ECO.blv=ECO.blv||{})[id]=l+1;ecoSave(2);toast('🏅 '+BADGES[id][0]+' is now level '+(l+1));renderBld()});
  $('bdpbuy').onclick=()=>{if(ECO.coins<BDPBUY)return toast('You need 🪙 '+BDPBUY.toLocaleString());if(!confirm('Buy 1 badge point for 🪙 '+BDPBUY.toLocaleString()+'?'))return;ECO.coins-=BDPBUY;ECO.bdp=(ECO.bdp|0)+1;$('cn').textContent=ECO.coins;ecoSave(2);renderBld()}}catch(e){console.warn('blv',e)}}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#diffw{grid-column:1/-1;margin-top:-4px;font-size:12px;font-weight:700;color:#ffd7b8;text-align:center;letter-spacing:.5px}
#menu .card.mtiles>#frb::before{content:'🤝'}
.frcard{width:min(96vw,640px)!important;gap:12px!important}.frsb input{width:100%;padding:14px 16px;font:inherit;font-size:16px;border-radius:14px}#frl{display:flex;flex-direction:column;gap:6px;max-height:56vh;overflow:auto;text-align:left}
.frh{margin:4px 0 2px;font-size:12px;letter-spacing:2px;color:#a59fbc;text-transform:uppercase}.frr{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:#ffffff0a;border:1px solid #ffffff14}
.frr .dot{width:10px;height:10px;border-radius:50%;flex:0 0 10px;background:#666}.frr .dot.on{background:#3dff7a;box-shadow:0 0 8px #3dff7a}.frr .dot.q{background:#ffd23a}.frr .dot.game{background:#ff8a3a}
.frn{flex:1;min-width:0}.frn b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.frn small{color:#a59fbc;font-size:12px}.frr button{width:auto!important;padding:8px 12px!important;font-size:12px!important}.frr .frgo{background:linear-gradient(90deg,#ff7a2a,#ffb02a)!important}
.blvg{display:flex;flex-direction:column;gap:6px}.blvr{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;background:#ffffff0a;border:1px solid #ffffff14;text-align:left}.blvr>div{flex:1}.blvr b{font-size:14px}.blvr small{display:block;color:#a59fbc;font-size:11px}.blvr small em{color:#9dffb8;font-style:normal}
.stars{color:#ffd23a;letter-spacing:1px;margin-left:6px}.stars i{color:#ffffff30;font-style:normal}.blvr button{width:auto!important;padding:7px 12px!important;font-size:12px!important}.blvr .max{font-style:normal;font-weight:800;color:#ffd23a}#bdpbuy{margin-top:6px}`}));
;

// ---------- 🟢 SWISH TOKEN: a very rare drop from perfect shots. Two sides, 14 days each: while a side is active everything
// in the shop is free (not owner-only or Glacier items) ----------
const SWBASE=1/2500,SWDAYS=14;
function swHourStart(d){const day=Math.floor((d||nowS())/864e5);return day*864e5+((day*7+13)%24)*36e5}// one hour a day, same moment for everyone
function swHourNow(){const n=nowS(),s=swHourStart(n);return n>=s&&n<s+36e5}
function swChance(){return SWBASE*(swHourNow()?3:1)}
function swPct(p){return(p*100).toFixed(p*100<.1?2:2)+'%'}
function swS(){return ECO.sw||(ECO.sw={tok:0,sides:0,until:0,got:0,side:0})}
function swActive(){return!!(prof&&swS().until>nowS())}
function swFree(id){if(!swActive())return false;const m=META[id]||{};if(m.owner||m.only||m.twin||m.lock)return false;if(typeof WLOCK!=='undefined'&&m.lock===WLOCK)return false;return true}
ECO_F.push('sw');
function swLeft(){const ms=Math.max(0,swS().until-nowS()),d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);return d?d+'d '+h+'h':h?h+'h '+m+'m':m+'m'}
function swNextHour(){const n=nowS();let s=swHourStart(n);if(n>=s+36e5)s=swHourStart(n+864e5);return s}
function swGive(why){const w=swS();w.tok++;w.got++;ecoSave(2);swFx(why||'You found a SWISH TOKEN!')}
{const _st=stat;stat=function(k){const r=_st.apply(this,arguments);try{if(k==='perfects'&&prof&&!SHOWC){const p=swChance();swChip(p);if(Math.random()<p)setTimeout(()=>swGive(),900)}}catch(e){}return r}}
function swActivate(){const w=swS(),n=nowS();if(w.until>n)return toast('A side is already active');if(w.sides>0){w.sides--;w.side=2}else if(w.tok>0){w.tok--;w.sides=1;w.side=1}else return toast('You don’t have a Swish token yet');
  w.until=n+SWDAYS*864e5;ecoSave(2);swRender(1);swBadge();toast('🟢 Swish token side '+(w.side===1?'A':'B')+' active for 14 days: the shop is FREE');try{const A=mkAud();if(A){aNoise(A,0,.5,.2,300,4000,'bandpass');[72,76,79,84,88,91].forEach((m,i)=>pn(A,m,.1+i*.07,.9,.06));setTimeout(()=>audEnd(A),3000)}}catch(e){}}
// gifts from the owner: {sw:1}
{const _rg=recvGift;recvGift=function(g){try{if(g&&g.sw&&!(g.i&&(ECO.gs||[]).includes(g.i)))setTimeout(()=>swGive('The owner gave you a SWISH TOKEN!'),500)}catch(e){}return _rg(g)}}
{const _rc=runCmd;runCmd=async function(line){const w=String(line||'').trim().split(/\s+/);if(/^\/givetoken$/i.test(w[0])){if(!isOwner())throw new Error('Owner only');const n=w.slice(1).join(' ');if(!n)throw new Error('Usage: /givetoken name');
  const t=await findUid(n);if(!t)throw new Error('No player called '+n);await rtdb.ref('gifts/'+t).push({m:JSON.stringify({i:Date.now().toString(36)+'sw',sw:1}),t:TS()});return'Gave a Swish token to '+n}return _rc.apply(this,arguments)}}
// the coin itself
const SWCOIN=`<div class="swc"><div class="swf a"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="3" opacity=".5"/><path d="M28 34 H72 L66 44 H34 Z" fill="currentColor"/><path d="M34 46 L40 74 M46 46 L48 76 M54 46 L52 76 M66 46 L60 74 M36 56 H64 M38 66 H62" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="50" cy="22" r="7" fill="currentColor"/></svg><b>SWISH</b></div><div class="swf b"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-width="3" opacity=".5"/><path d="M50 18 L58 42 L84 42 L63 57 L71 82 L50 67 L29 82 L37 57 L16 42 L42 42 Z" fill="currentColor"/></svg><b>SIDE B</b></div></div>`;
document.body.insertAdjacentHTML('beforeend',`<div id="sws" class="screen hide"><div class="card swcard"><h1>Swish Token</h1><p class="sub">A super rare drop from <b>perfect shots</b>. Each token has <b>2 sides</b>: activate a side and <b>everything in the shop is free for 14 days</b> (not owner-only or Glacier items).</p>
<div class="swstage">${SWCOIN}<div class="swglow"></div></div><div id="swinfo"></div><button id="swgo">Activate a side</button><button id="swback" class="ghost">Back</button></div></div>`);SCR.push('sws');
function swRender(flip){const w=swS(),a=swActive(),n=nowS(),hs=swHourNow(),nx=swNextHour();$('sws').classList.toggle('on',a);const c=$('sws').querySelector('.swc');c.classList.toggle('bside',a&&w.side===2);if(flip){c.classList.remove('flip');void c.offsetWidth;c.classList.add('flip')}
  $('swinfo').innerHTML='<div class="swst">'+(a?'<b class="g">🟢 SIDE '+(w.side===1?'A':'B')+' ACTIVE</b><span>Shop is free for '+swLeft()+'</span>':'<b>'+(w.tok||w.sides?'Ready to activate':'No token yet')+'</b><span>'+w.tok+' token'+(w.tok===1?'':'s')+(w.sides?' · 1 side left on your current token':'')+'</span>')+'</div>'+
    '<div class="swch"><div><small>Drop chance per perfect shot</small><b>'+swPct(swChance())+'</b></div><div class="'+(hs?'hot':'')+'"><small>'+(hs?'🔥 SWISH HOUR — chance ×3':'Next Swish Hour (×3 chance)')+'</small><b>'+(hs?Math.ceil((swHourStart()+36e5-n)/6e4)+'m left':new Date(nx).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' · in '+Math.max(1,Math.round((nx-n)/36e5))+'h')+'</b></div><div><small>Found so far</small><b>'+(w.got|0)+'</b></div></div>';
  const b=$('swgo');b.disabled=a||!(w.tok||w.sides);b.textContent=a?'Side active':(w.sides?'Activate side B':'Activate side A')}
function swOpen(){if(!prof)return toast('Log in first');show('sws');swRender()}
$('swgo').onclick=()=>{const w=swS();if(!confirm('Activate '+(w.sides?'side B':'side A')+' now? The shop will be free for 14 days.'))return;swActivate()};$('swback').onclick=()=>show('menu');
setInterval(()=>{if(!$('sws').classList.contains('hide'))swRender();swBadge()},30000);
// menu tile, the green badge while active, and the chance chip during games
{const at=$('frb')||$('dmb');at.insertAdjacentHTML('afterend','<button id="swb">Swish Token</button>');$('swb').onclick=swOpen;const b=$('swb');b.classList.add('mtile');b.style.setProperty('--ac','#2ad86a')}
function swBadge(){const a=swActive();let x=$('swbadge');if(a&&!x){$('mcoin').insertAdjacentHTML('afterend','<button id="swbadge" title="Swish token active">🟢 FREE SHOP · <span></span></button>');x=$('swbadge');x.onclick=swOpen}if(x){x.classList.toggle('hide',!a);if(a)x.querySelector('span').textContent=swLeft()}$('swb').classList.toggle('live',a);document.body.classList.toggle('swon',a)}
setTimeout(swBadge,1500);{const _el=ecoLoad;ecoLoad=function(){const r=_el.apply(this,arguments);setTimeout(swBadge,50);return r}}
function swChip(p){let c=$('swchip');if(!c){$('hud').insertAdjacentHTML('beforeend','<div id="swchip"></div>');c=$('swchip')}c.innerHTML='🟢 Swish token chance <b>'+swPct(p)+'</b>'+(swHourNow()?' <i>×3 SWISH HOUR</i>':'');c.classList.remove('go');void c.offsetWidth;c.classList.add('go')}
function swFx(msg){const o=document.body.appendChild(Object.assign(document.createElement('div'),{className:'swfx'}));o.innerHTML='<div class="swfxin"><div class="swstage big">'+SWCOIN+'<div class="swglow"></div></div><b>'+esc(msg)+'</b><small>Chance was '+swPct(swChance())+'. Open the Swish Token tile to activate it.</small><button>Nice!</button></div>';
  o.querySelector('button').onclick=()=>o.remove();setTimeout(()=>o.classList.add('in'),20);try{const A=mkAud();if(A){aNoise(A,0,.35,.25,8000,3000,'bandpass');[79,84,88,91,96,100].forEach((m,i)=>bell(A,m,.05+i*.08,.05));aPad(A,[mid(67),mid(72),mid(76),mid(79)],.2,2.4,.05,'triangle',3000);setTimeout(()=>audEnd(A),4000)}}catch(e){}try{SHK=Math.max(SHK,.3)}catch(e){}}
// the shop: free while a side is active
{const _ri=renderInv;renderInv=function(){_ri.apply(this,arguments);try{if(swActive())$('items').insertAdjacentHTML('afterbegin','<p class="help swhelp" style="grid-column:1/-1">🟢 Swish token active: everything you can buy here is <b>free</b> for '+swLeft()+'.</p>')}catch(e){}}}
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
#menu .card.mtiles>#swb::before{content:'🟢'}#swb.live{box-shadow:0 0 0 2px #2ad86a,0 0 24px #2ad86a88!important}
#swbadge{width:auto!important;padding:6px 14px!important;font-size:12px!important;border-radius:20px!important;background:linear-gradient(90deg,#11a84a,#3dff7a)!important;color:#03200d!important;font-weight:800;letter-spacing:1px;box-shadow:0 0 18px #3dff7a88!important;justify-self:center;grid-column:1/-1}#swbadge.hide{display:none}
.swcard{width:min(96vw,560px)!important;gap:14px!important}.swstage{position:relative;height:210px;perspective:900px;display:flex;align-items:center;justify-content:center}.swstage.big{height:220px}
.swc{position:relative;width:170px;height:170px;transform-style:preserve-3d;animation:swspin 6s ease-in-out infinite;z-index:1}.swc.bside{transform:rotateY(180deg)}.swc.flip{animation:swflip 1.4s cubic-bezier(.2,.8,.2,1)}
@keyframes swspin{0%,100%{transform:rotateY(-18deg) rotateX(6deg)}50%{transform:rotateY(18deg) rotateX(-4deg)}}@keyframes swflip{from{transform:rotateY(0) scale(.6)}60%{transform:rotateY(900deg) scale(1.15)}to{transform:rotateY(1080deg) scale(1)}}
.swf{position:absolute;inset:0;border-radius:50%;backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#5b5f6a;background:radial-gradient(circle at 35% 30%,#f4f6fa,#b9bec8 45%,#7c818c 80%,#5a5e68);box-shadow:inset 0 0 0 6px #9aa0ab,inset 0 0 0 9px #e9edf3,inset 0 -10px 22px #0005,0 14px 30px #000a}
.swf.b{transform:rotateY(180deg)}.swf svg{width:58%;height:58%}.swf b{font:800 15px 'Oswald',system-ui,sans-serif;letter-spacing:4px}
.swglow{position:absolute;width:230px;height:230px;border-radius:50%;background:radial-gradient(circle,#ffffff22,transparent 65%);z-index:0}
#sws.on .swf,.swfx .swf{color:#063d19;background:radial-gradient(circle at 35% 30%,#d8ffe6,#5dff95 40%,#16c95a 75%,#0a8a3a);box-shadow:inset 0 0 0 6px #19b553,inset 0 0 0 9px #c8ffd9,inset 0 -10px 22px #0006,0 0 40px #3dff7a,0 0 90px #3dff7a88}
#sws.on .swglow,.swfx .swglow{background:radial-gradient(circle,#3dff7a66,transparent 65%);animation:swpulse 1.6s ease-in-out infinite}@keyframes swpulse{50%{transform:scale(1.18);opacity:.7}}
#sws.on .swstage::before,#sws.on .swstage::after,.swfx .swstage::before{content:'✦ ✧ ✦';position:absolute;top:8px;font-size:22px;color:#9dffb8;animation:swsp 2.2s linear infinite;letter-spacing:60px}#sws.on .swstage::after{top:auto;bottom:8px;animation-delay:1.1s}@keyframes swsp{from{opacity:0;transform:translateY(10px)}50%{opacity:1}to{opacity:0;transform:translateY(-14px)}}
.swst{display:flex;flex-direction:column;gap:2px}.swst b{font:800 20px 'Oswald',system-ui,sans-serif;letter-spacing:2px}.swst b.g{color:#3dff7a;text-shadow:0 0 14px #3dff7a}.swst span{color:#cfc8e8;font-size:13px}
.swch{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.swch>div{padding:10px;border-radius:12px;background:#ffffff0a;border:1px solid #ffffff14}.swch>div.hot{border-color:#ff9a3a;background:#ff9a3a1c}.swch small{display:block;font-size:10px;letter-spacing:1px;color:#a59fbc;text-transform:uppercase}.swch b{font:700 17px ui-monospace,monospace;color:#fff}
#swchip{position:absolute;left:50%;top:116px;transform:translateX(-50%);padding:6px 14px;border-radius:16px;background:#062a14dd;border:1px solid #3dff7a88;color:#c8ffd9;font:600 13px 'Oswald',system-ui,sans-serif;letter-spacing:.5px;opacity:0;pointer-events:none;white-space:nowrap}#swchip b{color:#3dff7a}#swchip i{font-style:normal;color:#ffb04a;margin-left:6px}#swchip.go{animation:swchip 3.2s ease forwards}@keyframes swchip{0%{opacity:0;transform:translate(-50%,8px)}10%,80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}
.swfx{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#0a3a1acc,#000e);opacity:0;transition:opacity .4s}.swfx.in{opacity:1}.swfxin{display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;padding:20px;font-family:'Oswald',system-ui,sans-serif}.swfxin>b{font-size:clamp(26px,4vw,44px);letter-spacing:3px;color:#3dff7a;text-shadow:0 0 24px #3dff7a}.swfxin small{color:#cfeedd}.swfxin button{width:auto!important;padding:12px 30px!important}.swfx .swc{animation:swflip 1.6s cubic-bezier(.2,.8,.2,1),swspin 6s 1.6s ease-in-out infinite}
body.swon #cn{color:#3dff7a}`}));
;

// ---------- 🎅 new celebrations: Santa's Sleigh and Plasma Cannon (props + sound) ----------
Object.assign(CELS,{sleigh:['Santa’s Sleigh',1200],plasma:['Plasma Cannon',900]});Object.assign(CEL2D,{sleigh:3.4,plasma:3.0});
const CFX=[];
function cfxDrop(e){try{S.remove(e.g);e.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())})}catch(x){}const i=CFX.indexOf(e);if(i>=0)CFX.splice(i,1);if(e.aud)try{audEnd(e.aud)}catch(x){}}
function cfxGet(q,id,mk,snd){let e=CFX.find(x=>x.q===q);if(e&&(e.cel!==q.cel||e.id!==id)){cfxDrop(e);e=null}
  if(!e&&q.cel&&q.cel.id===id){const g=mk(q);S.add(g);e={q,cel:q.cel,g,id};CFX.push(e);try{if(snd&&q.g&&q.g.visible){const A=mkAud();if(A){snd(A);e.aud=A}}}catch(x){}}return e}
function cfxSweep(){for(const e of CFX.slice())if(!e.q.cel||e.q.cel!==e.cel||!P.includes(e.q))cfxDrop(e)}
{const _fx=fxTick;fxTick=function(dt){_fx(dt);try{cfxSweep()}catch(e){}}}
{const _rs=reset;reset=function(){CFX.slice().forEach(cfxDrop);return _rs.apply(this,arguments)}}
// ----- Santa's sleigh -----
function mkDeer(){const g=new THREE.Group(),B=new THREE.MeshStandardMaterial({color:0x7a4a26,roughness:.8}),D=new THREE.MeshStandardMaterial({color:0x4a2c16,roughness:.8}),W=new THREE.MeshStandardMaterial({color:0xf2ead8,roughness:.9}),A=new THREE.MeshStandardMaterial({color:0xcdb48a,roughness:.7});
  const m=(geo,mat,x,y,z,rx,ry,rz)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.rotation.set(rx||0,ry||0,rz||0);o.castShadow=true;g.add(o);return o};
  const bd=m(THREE.CapsuleGeometry?new THREE.CapsuleGeometry(.17,.55,6,12):new THREE.CylinderGeometry(.17,.17,.75,12),B,0,.62,0,Math.PI/2,0,0);
  m(new THREE.CylinderGeometry(.08,.11,.42,10),B,0,.86,.36,-.6);const hd=m(new THREE.BoxGeometry(.18,.16,.3),B,0,1.04,.55,.2);m(new THREE.BoxGeometry(.13,.1,.16),D,0,1.0,.72,.2);m(new THREE.SphereGeometry(.04,8,6),new THREE.MeshStandardMaterial({color:0x2a1a10}),0,1.02,.8);
  [-1,1].forEach(s=>{m(new THREE.SphereGeometry(.025,8,6),new THREE.MeshBasicMaterial({color:0x111111}),s*.08,1.08,.66);m(new THREE.ConeGeometry(.04,.12,6),B,s*.1,1.16,.48,0,0,s*.6);
    const an=new THREE.Group();an.position.set(s*.06,1.13,.5);g.add(an);const a1=new THREE.Mesh(new THREE.CylinderGeometry(.015,.02,.34,6),A);a1.position.y=.16;a1.rotation.z=s*.35;an.add(a1);
    [[.1,.14],[.2,.24]].forEach(([y,l])=>{const t=new THREE.Mesh(new THREE.CylinderGeometry(.01,.014,l,6),A);t.position.set(s*(.05+y*.25),y+.08,.05);t.rotation.set(-.6,0,s*.2);an.add(t)})});
  m(new THREE.SphereGeometry(.06,8,6),W,0,.7,-.4);const legs=[];[[-.09,.28],[.09,.28],[-.09,-.28],[.09,-.28]].forEach(([x,z])=>{const l=new THREE.Group();l.position.set(x,.5,z);g.add(l);const s1=new THREE.Mesh(new THREE.CylinderGeometry(.035,.03,.5,8),D);s1.position.y=-.25;l.add(s1);legs.push(l)});
  g.userData.legs=legs;return g}
function mkSleigh(){const g=new THREE.Group(),R=new THREE.MeshStandardMaterial({color:0xc4141f,roughness:.35,metalness:.2}),G=new THREE.MeshStandardMaterial({color:0xffc83a,roughness:.25,metalness:.85}),I=new THREE.MeshStandardMaterial({color:0x2a0a0e,roughness:.7});
  const sl=new THREE.Group();g.add(sl);const m=(geo,mat,x,y,z,rx)=>{const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);if(rx)o.rotation.x=rx;o.castShadow=true;sl.add(o);return o};
  m(new THREE.BoxGeometry(1.0,.38,1.35),R,0,.42,0);m(new THREE.BoxGeometry(1.0,.55,.22),R,0,.62,-.62);m(new THREE.BoxGeometry(.84,.08,1.1),I,0,.62,.05);m(new THREE.BoxGeometry(1.04,.05,1.4),G,0,.63,0);m(new THREE.BoxGeometry(1.04,.05,.24),G,0,.9,-.62);
  const cv=new THREE.Mesh(new THREE.TorusGeometry(.32,.05,8,20,Math.PI),R);cv.position.set(0,.55,.68);cv.rotation.set(0,Math.PI/2,0);sl.add(cv);
  [-1,1].forEach(s=>{const rn=new THREE.Mesh(new THREE.TorusGeometry(.75,.035,6,30,Math.PI*.55),G);rn.position.set(s*.42,.32,-.05);rn.rotation.set(0,Math.PI/2,Math.PI*1.22);sl.add(rn);m(new THREE.BoxGeometry(.04,.06,1.5),G,s*.42,.04,0);[-.45,.4].forEach(z=>m(new THREE.CylinderGeometry(.025,.025,.3,6),G,s*.42,.18,z))});
  const bag=new THREE.Mesh(new THREE.SphereGeometry(.3,14,10),new THREE.MeshStandardMaterial({color:0x6a3a1a,roughness:.9}));bag.position.set(.2,.8,-.38);bag.scale.set(1,1.2,1);sl.add(bag);
  const deer=[mkDeer(),mkDeer()];deer[0].position.set(-.3,0,1.6);deer[1].position.set(.3,0,1.6);const deer2=[mkDeer(),mkDeer()];deer2[0].position.set(-.3,0,2.7);deer2[1].position.set(.3,0,2.7);[...deer,...deer2].forEach(d=>{d.scale.setScalar(.85);sl.add(d)});
  const rp=new Float32Array(12*3),rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));const reins=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xffd23a}));sl.add(reins);
  [[-.3,1.6],[.3,1.6],[-.3,2.7],[.3,2.7]].forEach(([x,z],i)=>{rp.set([x>0?.3:-.3,.7,.62,x,.75,z+.1],i*6)});
  const N=160,dp=new Float32Array(N*3).fill(-99),dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));const dust=new THREE.Points(dg,new THREE.PointsMaterial({size:.12,color:0xffe9a8,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));dust.frustumCulled=false;
  const gifts=[0xe03030,0x2a8a3a,0x2a55d0].map(c=>{const b=new THREE.Group(),bx=new THREE.Mesh(new THREE.BoxGeometry(.26,.24,.26),new THREE.MeshStandardMaterial({color:c,roughness:.5})),rb=new THREE.Mesh(new THREE.BoxGeometry(.27,.25,.06),G),rb2=rb.clone();rb2.rotation.y=Math.PI/2;b.add(bx,rb,rb2);b.visible=false;b.userData={y:0,vy:0,on:0};return b});
  const root=new THREE.Group();root.add(g,dust,...gifts);root.userData={sl:sl,deer:[...deer,...deer2],dust,dp,di:0,gifts};return root}
function sleighPos(e,t,out){const q=e.q,P0=e.p0,f=e.f,r=e.r,at=(x,y,z)=>out.set(P0.x+r.x*x+f.x*z,y,P0.z+r.z*x+f.z*z);
  if(t<.7){const u=1-Math.pow(1-t/.7,3);return at(lp(-7,0,u),lp(6,0,u),lp(-5,.1,u))}
  if(t<.9)return at(0,0,.1);
  if(t<2.75){const u=(t-.9)/1.85,a=u*Math.PI*2;return at(Math.sin(a)*2.6,2.4*Math.sin(Math.PI*u),.1-2.6+Math.cos(a)*2.6)}
  if(t<3.0)return at(0,0,.1);const u=(t-3)/.4;return at(lp(0,7,u*u),lp(0,6,u),lp(.1,-6,u))}
{const _ca=celArm;celArm=function(q,i,s){const id=q.cel&&q.cel.id,c=q.cel?q.cel.t:0;
  if(id==='sleigh'){if(c<.7)return i?[s*.25,1.5+.2*Math.sin(c*14),.2]:[s*.4,.9,.3];return i?[s*.3,1.45+.25*Math.sin(c*12),.15]:[s*.18,.6,.55]}
  if(id==='plasma'){if(c<1.4)return[s*.1,.42+.03*Math.sin(c*30),.42];if(c<2.65)return[s*.08,.62,.78];return[s*.3,.5,.4]}
  return _ca(q,i,s)}}
{const _pb=poseBody;poseBody=function(q,dt,o){_pb(q,dt,o);const id=q.cel&&q.cel.id;if(id!=='sleigh'&&id!=='plasma')return;const t=q.cel.t;
  if(id==='sleigh'){const e=cfxGet(q,'sleigh',mkSleigh,A=>{for(let i=0;i<26;i++){const tt=i*.125;bell(A,[96,100,103][i%3],tt,.02);aNoise(A,tt,.06,.03,7000,9500,'bandpass')}whoosh(A,0,.7,.12,false);whoosh(A,3,.5,.12,true);[72,74,76,79,76,74,72].forEach((m,i)=>pn(A,m,.9+i*.25,.5,.04))});if(!e)return;
    if(!e.p0||t<.7){e.p0={x:q.x,z:q.z};const yw=q.yaw||0;e.f={x:Math.sin(yw),z:Math.cos(yw)};e.r={x:Math.cos(yw),z:-Math.sin(yw)};e.v=e.v||V3(0,0,0);e.v2=e.v2||V3(0,0,0)}
    const R=e.g.userData,sp=sleighPos(e,t,e.v),nx=sleighPos(e,Math.min(3.39,t+.05),e.v2);R.sl.position.copy(sp);R.sl.lookAt(nx.x,nx.y+.0001,nx.z);
    R.deer.forEach((d,i)=>{d.userData.legs.forEach((l,j)=>l.rotation.x=Math.sin(t*16+j*1.6+i)*.7)});
    const rid=t>=.8&&t<2.95,seat=V3(0,.62,-.1).applyMatrix4(R.sl.matrixWorld);if(rid){q.g.position.set(seat.x,seat.y-.35,seat.z);q.g.rotation.y=R.sl.rotation.y+(R.sl.rotation.x?0:0);const tmp=new THREE.Euler().setFromQuaternion(R.sl.quaternion,'YXZ');q.g.rotation.set(0,tmp.y,0);q.legs.forEach(l=>{l.hp.rotation.x=-1.35;l.kn.rotation.x=1.35})}
    else if(t>=.7&&t<.8||t>=2.95&&t<3.05){const k=t<.8?(t-.7)/.1:1-(t-2.95)/.1;q.g.position.y=q.y+Math.sin(Math.PI*k)*.6+k*.27}
    const back=V3(0,.4,-.8).applyMatrix4(R.sl.matrixWorld);for(let k=0;k<3;k++){const j=R.di*3;R.dp[j]=back.x+(Math.random()-.5)*.6;R.dp[j+1]=back.y+(Math.random()-.5)*.3;R.dp[j+2]=back.z+(Math.random()-.5)*.6;R.di=(R.di+1)%160}
    for(let j=0;j<160*3;j+=3)R.dp[j+1]-=dt*.35;R.dust.geometry.attributes.position.needsUpdate=true;R.dust.material.opacity=t>3?1-(t-3)/.4:1;
    R.gifts.forEach((b,i)=>{const d=b.userData;if(!d.on&&t>1.4+i*.35){d.on=1;b.visible=true;b.position.copy(sp);d.vy=0;d.vx=(Math.random()-.5)*1.5;d.vz=(Math.random()-.5)*1.5}if(d.on){d.vy-=9.8*dt;b.position.x+=d.vx*dt;b.position.z+=d.vz*dt;b.position.y+=d.vy*dt;b.rotation.y+=dt*3;if(b.position.y<.12){b.position.y=.12;d.vy=-d.vy*.35;d.vx*=.6;d.vz*=.6}if(t>3.1)b.scale.setScalar(Math.max(.01,1-(t-3.1)/.3))}})}
  else{const e=cfxGet(q,'plasma',mkPlasma,A=>{aTone(A,110,0,1.4,'sine',.18,520);aNoise(A,0,1.4,.08,300,3000,'bandpass');crackle(A,.2,1.2,30,.05);aTone(A,90,1.4,1.2,'sawtooth',.1,70);aNoise(A,1.4,1.25,.28,5000,600,'lowpass');aNoise(A,1.4,.3,.2,300,6000,'bandpass');boom(A,2.55,.35,70)});if(!e)return;plasmaTick(e,q,t,dt)}}}
// ----- Plasma Cannon -----
function mkPlasma(){const g=new THREE.Group(),orb=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshBasicMaterial({color:0xdff4ff})),glow=new THREE.Sprite(new THREE.SpriteMaterial({map:gtStar(),color:0x6ab8ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));
  const arcs=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(8*6*3),3)),new THREE.LineBasicMaterial({color:0xbfe6ff,transparent:true,blending:THREE.AdditiveBlending}));arcs.frustumCulled=false;
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,24,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:{value:0},uI:{value:0}},vertexShader:`varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec2 vU;varying vec3 vN,vV;uniform float uT,uI;${WH_GLSL_NOISE}void main(){float f=abs(dot(normalize(vN),vV));float core=pow(f,2.5),rim=pow(1.-f,2.);float n=fbm(vec3(vU.x*6.,vU.y*14.-uT*30.,uT));vec3 c=mix(vec3(.25,.55,1.),vec3(1.),core)*(.6+.8*n)+vec3(.3,.6,1.)*rim*.6;gl_FragColor=vec4(c*uI*(core*1.4+rim*.5),1.);}`}));
  const blast=new THREE.Sprite(new THREE.SpriteMaterial({map:gtStar(),color:0xbfe2ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));
  const N=140,pp=new Float32Array(N*3),pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pp,3));const pts=new THREE.Points(pg,new THREE.PointsMaterial({size:.07,color:0x9fd4ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));pts.frustumCulled=false;
  const L=new THREE.PointLight(0x7ac8ff,0,8);g.add(orb,glow,arcs,beam,blast,pts,L);g.userData={orb,glow,arcs,beam,blast,pts,pp,L,seed:Array.from({length:N},()=>({a:Math.random()*6.28,b:Math.random()*3.14,r:.4+Math.random()*1.4,s:.6+Math.random()}))};return g}
function plasmaTick(e,q,t,dt){const U=e.g.userData,yw=q.yaw||0,f=V3(Math.sin(yw),0,Math.cos(yw)),c=V3(q.x,q.y+1.22,q.z).addScaledVector(f,.62);
  const ch=cl(t/1.4,0,1),fire=t>=1.4&&t<2.75,fo=fire?1:t>=2.75?Math.max(0,1-(t-2.75)/.25):0;U.orb.position.copy(c);U.orb.scale.setScalar(t<2.75?.05+.24*ch*(1+.08*Math.sin(t*40)):Math.max(.001,.29*(1-(t-2.75)/.25)));U.glow.position.copy(c);U.glow.scale.setScalar(.35+ch*1.1+(fire?.4:0));
  const ap=U.arcs.geometry.attributes.position.array;for(let k=0;k<8;k++){let p=c.clone(),a=Math.random()*6.28,b=Math.random()*3.14;for(let j=0;j<3;j++){const r=.12+ch*.25;const n=c.clone().add(V3(Math.sin(b)*Math.cos(a)*r*(j+1)/2,Math.cos(b)*r*(j+1)/2,Math.sin(b)*Math.sin(a)*r*(j+1)/2));ap.set([p.x,p.y,p.z,n.x,n.y,n.z],(k*3+j)*6);p=n;a+=.6;b+=.4}}
  U.arcs.geometry.attributes.position.needsUpdate=true;U.arcs.material.opacity=t<2.75?.3+ch*.7:0;
  const pa=U.pp;U.seed.forEach((s,i)=>{const k=((t*s.s*1.2)+i/U.seed.length)%1,r=s.r*(1-k);pa[i*3]=c.x+Math.sin(s.b)*Math.cos(s.a)*r;pa[i*3+1]=c.y+Math.cos(s.b)*r;pa[i*3+2]=c.z+Math.sin(s.b)*Math.sin(s.a)*r});U.pts.geometry.attributes.position.needsUpdate=true;U.pts.material.opacity=t<1.4?ch:0;
  const len=fire?Math.min(16,(t-1.4)*60):16,bw=.32*(fire?1+.1*Math.sin(t*50):fo);U.beam.visible=fo>0;if(fo>0){U.beam.scale.set(bw,len,bw);U.beam.position.copy(c).addScaledVector(f,len/2+.15);U.beam.quaternion.setFromUnitVectors(V3(0,1,0),f);U.beam.material.uniforms.uT.value=t;U.beam.material.uniforms.uI.value=fo*.9;
    U.blast.position.copy(c).addScaledVector(f,len);U.blast.scale.setScalar(1.8+Math.sin(t*30)*.25);U.blast.material.opacity=fo*.7}else U.blast.material.opacity=0;
  U.L.position.copy(c);U.L.intensity=ch*1.5+(fire?2.6:0)*fo;if(fire&&q===P[0])SHK=Math.max(SHK,.08)}
;

// ---------- 🌀 Realm Expansion · ⚔ Abyss Blade (Creator Contest winner) · 🌸 Mana Release — original goal cutscenes ----------
Object.assign(EFFS,{realm:['Realm Expansion',40000,'Cutscene · your realm swallows the court'],abyssblade:['Abyss Blade',35000,'Cutscene · Creator Contest winner · a black grimoire and a greatsword'],manarelease:['Mana Release',35000,'Cutscene · a flower field and a pillar of mana']});
Object.assign(FXS,{realm:{c:[0xffd23a,0x111111,0xffffff],s:6,up:6,g:3,life:1.6,sz:.001},abyssblade:{c:[0xff2a3a,0x111111],s:6,up:6,g:3,life:1.6,sz:.001},manarelease:{c:[0x9fd8ff,0xffffff],s:6,up:6,g:3,life:1.6,sz:.001}});
Object.assign(CUTDUR,{realm:8.5,abyssblade:7.2,manarelease:7.4});
function runeTex(col,rings,seed){const S2=1024,c=document.createElement('canvas');c.width=c.height=S2;const g=c.getContext('2d');g.translate(S2/2,S2/2);g.strokeStyle=col;g.fillStyle=col;g.shadowColor=col;g.shadowBlur=12;let s=seed||3;const r=()=>(s=(s*9301+49297)%233280)/233280;
  (rings||[.98,.9,.72,.6,.38]).forEach((R,k)=>{g.lineWidth=k%2?3:6;g.beginPath();g.arc(0,0,R*S2/2,0,6.283);g.stroke();if(k%2===0){const n=48+k*12;for(let i=0;i<n;i++){const a=i/n*6.283,R0=R*S2/2-4,R1=R0-(r()<.3?26:12);g.beginPath();g.moveTo(Math.cos(a)*R0,Math.sin(a)*R0);g.lineTo(Math.cos(a)*R1,Math.sin(a)*R1);g.stroke()}}
    else{const n=36;g.font='bold 28px serif';g.textAlign='center';for(let i=0;i<n;i++){const a=i/n*6.283;g.save();g.rotate(a);g.translate(0,-R*S2/2+22);g.fillText('ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'[(r()*24)|0],0,0);g.restore()}}});
  g.lineWidth=4;for(let k=0;k<2;k++){g.beginPath();for(let i=0;i<=4;i++){const a=i*Math.PI/2+k*Math.PI/4,R=.6*S2/2;const x=Math.cos(a)*R,y=Math.sin(a)*R;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}
function circleMesh(C,tex,col,size){const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:tex,color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0,side:THREE.DoubleSide,fog:false}));m.rotation.x=-Math.PI/2;C.g.add(m);C.tx.push(tex);return m}
// ===== REALM EXPANSION =====
WFX.realm={setup(C){wInit(C,8.5);const g=C.g,sc=(LASTSC&&P.includes(LASTSC))?LASTSC:P[0],op=P.find(q=>q!==sc)||P[1],nm=String((sc&&sc.nm)||'PLAYER').slice(0,16);C.sc=sc;C.op=op;C.c0=V3(sc.x,0,sc.z);
  C.dome=new THREE.Mesh(new THREE.SphereGeometry(1,64,40),new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uT:{value:0},uE:{value:0}},vertexShader:`varying vec3 vP;varying vec3 vW;void main(){vP=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec3 vP;varying vec3 vW;uniform float uT,uE;${WH_GLSL_NOISE}void main(){float lat=asin(clamp(vP.y,-1.,1.)),lon=atan(vP.z,vP.x);float gx=abs(fract(lon*6./3.1416+uT*.05)-.5),gy=abs(fract(lat*8./3.1416)-.5);float grid=smoothstep(.47,.5,max(gx,gy));
      float n=fbm(vP*3.+vec3(uT*.2));float vein=smoothstep(.62,.7,n)*(1.-smoothstep(.7,.78,n));vec3 c=vec3(.015,.01,.02)+vec3(1.,.78,.25)*(grid*.35+vein*1.2)*(.6+.4*uE);gl_FragColor=vec4(c,1.);}`}));C.dome.position.copy(C.c0);C.dome.scale.setScalar(.01);C.dome.renderOrder=-5;g.add(C.dome);
  C.floor=new THREE.Mesh(new THREE.CircleGeometry(60,96),new THREE.ShaderMaterial({uniforms:{uT:{value:0},uI:{value:0}},vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vP;uniform float uT,uI;void main(){float r=length(vP),a=atan(vP.y,vP.x);float rings=smoothstep(.06,0.,abs(fract(r*.5-uT*.15)-.5)-.44);float spokes=smoothstep(.015,0.,abs(fract(a*12./6.2832+r*.02-uT*.03)-.5)-.48)*smoothstep(4.,8.,r);
      float glow=exp(-r*.06);vec3 c=vec3(.02,.015,.025)+vec3(1.,.75,.2)*(rings*.6+spokes*.35)*glow*uI+vec3(1.,.85,.4)*exp(-r*.5)*.3*uI;gl_FragColor=vec4(c,1.);}`}));C.floor.rotation.x=-Math.PI/2;C.floor.position.set(C.c0.x,.03,C.c0.z);C.floor.visible=false;g.add(C.floor);
  C.sig=circleMesh(C,runeTex('#ffd23a',null,7),0xffd23a,18);C.sig.position.set(C.c0.x,.06,C.c0.z);
  const N=46,bb=new THREE.InstancedMesh(new THREE.BoxGeometry(1.4,.9,.06),new THREE.MeshStandardMaterial({color:0xfff6e0,emissive:0x5a4010,emissiveIntensity:.6,roughness:.4}),N),rr=new THREE.InstancedMesh(new THREE.TorusGeometry(.32,.03,8,24),new THREE.MeshStandardMaterial({color:0xffb02a,emissive:0xff8a1a,emissiveIntensity:.8,metalness:.6,roughness:.3}),N);bb.frustumCulled=rr.frustumCulled=false;C.hp=Array.from({length:N},(_,i)=>({a:i*.62,r:9+i*.35,y:2+i*.75,s:.8+Math.random()*.6}));g.add(bb,rr);C.bb=bb;C.rr=rr;C.dm=new THREE.Object3D();
  C.rings=[0,1,2].map(i=>{const m=new THREE.Mesh(new THREE.TorusGeometry(14+i*6,.18+i*.05,10,120),new THREE.MeshBasicMaterial({color:0xffc84a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.position.set(C.c0.x,10+i*6,C.c0.z);g.add(m);return m});
  C.ch=[.35,.95,1.55].map(y=>{const m=new THREE.Mesh(new THREE.TorusGeometry(.6,.05,8,32),new THREE.MeshStandardMaterial({color:0xffd23a,emissive:0xffa21a,emissiveIntensity:1.2,metalness:.8,roughness:.25}));m.rotation.x=Math.PI/2;m.userData.y=y;m.visible=false;g.add(m);return m});
  C.gp=wPool(C,600,.12,true,gtStar());C.sh=wPool(C,500,.22,true);C.L=fxLight(0);C.L.color.setHex(0xffc84a);
  const o=C.ov=wOverlay(C,'z-index:9');o.classList.add('rlmov');o.innerHTML='<div class="rl-t"><small>'+esc(nm)+'</small><b>REALM EXPANSION</b><i>ENDLESS COURT</i></div><div class="rl-w"></div>';C.q=s=>o.querySelector(s);C.extra=()=>{if(C.hid)C.hid.forEach(o=>o.visible=true);if(FLOORM)FLOORM.visible=true;if(SKY)SKY.visible=true};
  const A=C.aud=mkAud();if(A){bell(A,38,.05,.2);aNoise(A,0,1.1,.08,200,2000,'bandpass');aTone(A,60,.2,1,'sawtooth',.06,140);bell(A,38,1.15,.22);boom(A,1.15,.55,50);aPad(A,[mid(50),mid(53),mid(57),mid(62)],1.2,2.6,.05,'triangle',2200);aPad(A,[mid(50),mid(54),mid(57),mid(62),mid(69)],3.8,3,.05,'triangle',2600);
    for(let i=0;i<22;i++)aTone(A,i%4?1800:1200,1.3+i*.25,.04,'square',.012);aTone(A,36,1.2,5.5,'sine',.15);aNoise(A,6.3,.5,.12,300,4000,'bandpass');aNoise(A,6.8,.9,.35,9000,2500,'highpass');[96,93,91,88,86,84,81].forEach((m,i)=>bell(A,m,6.82+i*.06,.04));boom(A,6.8,.5,60)}
  wCam2(C,t=>{const c=C.c0,w=t<8?1:1-sm(cl((t-8)/.5,0,1));if(t<1.2){const u=sm(t/1.2);return[c.x+lp(1.5,3,u),lp(1.6,2.4,u),c.z+lp(5,7,u),c.x,lp(1.4,2.4,u),c.z,60,w]}
    if(t<4.2){const a=(t-1.2)*.55,r=lp(7,9,sm(cl((t-1.2)/3,0,1)));return[c.x+Math.sin(a)*r,lp(2.4,3.5,sm(cl((t-1.2)/3,0,1))),c.z+Math.cos(a)*r,c.x,1.6,c.z,58,w]}
    if(t<6.4){const u=sm(cl((t-4.2)/2.2,0,1)),a=1.65+u*.4;return[c.x+Math.sin(a)*lp(9,18,u),lp(3.5,12,u),c.z+Math.cos(a)*lp(9,18,u),c.x,lp(1.6,14,u),c.z,lp(58,66,u),w]}
    const o2=C.op,u=sm(cl((t-6.4)/.9,0,1));return[lp(c.x+3,o2.x+1.8,u),lp(8,1.8,u),lp(c.z+10,o2.z+2.6,u),o2.x,lp(5,1.1,u),o2.z,56,w]})},
 tick(C,dt){const t=C.t,q=C.q,c=C.c0,k=sm(cl((t-.15)/1.1,0,1)),inR=t>1.05&&t<6.9;C.dome.material.uniforms.uT.value=t;C.dome.material.uniforms.uE.value=k;C.dome.scale.setScalar(t<6.9?.3+k*70:70);C.dome.visible=t<6.9;
  C.floor.visible=inR;C.floor.material.uniforms.uT.value=t;C.floor.material.uniforms.uI.value=sm(cl((t-1.05)/.6,0,1));C.sig.material.opacity=inR?sm(cl((t-1.1)/.5,0,1))*.9:0;C.sig.rotation.z=t*.25;C.sig.scale.setScalar(1+Math.sin(t*2)*.03);
  if(inR&&!C.hid&&!C.done){C.hid=[];S.children.forEach(o=>{if(o===C.g||o.isLight||o.isCamera||P.some(q=>q&&q.g===o))return;if(o.visible){o.visible=false;C.hid.push(o)}})}if(!inR&&C.hid&&t>2){C.hid.forEach(o=>o.visible=true);C.hid=null;C.done=1}if(C.done&&C.hid)C.hid=null;
  const D=C.dm;C.hp.forEach((h,i)=>{const a=h.a+t*.12,r=h.r,y=h.y+Math.sin(t*.7+i)*.3;D.position.set(c.x+Math.cos(a)*r,y,c.z+Math.sin(a)*r);D.lookAt(c.x,y,c.z);D.scale.setScalar(inR?h.s*sm(cl((t-1.2-i*.02)/.6,0,1)):.0001);D.updateMatrix();C.bb.setMatrixAt(i,D.matrix);
    D.position.addScaledVector(V3(c.x-D.position.x,0,c.z-D.position.z).normalize(),.45*h.s);D.position.y-=.35*h.s;D.rotation.set(Math.PI/2,0,0);D.updateMatrix();C.rr.setMatrixAt(i,D.matrix)});C.bb.instanceMatrix.needsUpdate=C.rr.instanceMatrix.needsUpdate=true;
  C.rings.forEach((m,i)=>{m.material.opacity=inR?.75*sm(cl((t-1.4-i*.2)/.6,0,1)):0;m.rotation.set(Math.PI/2+Math.sin(t*.3+i)*.4,t*(.15+i*.07),i)});
  const o=C.op,ck=sm(cl((t-1.8)/.6,0,1));C.ch.forEach((m,i)=>{m.visible=inR&&ck>0;m.position.set(o.x,m.userData.y,o.z);m.scale.setScalar(lp(2.5,.5,ck)+Math.sin(t*6+i)*.02);m.rotation.z=t*(i%2?1:-1)})
  if(inR&&Math.random()<.9)for(let i=0;i<3;i++)C.gp.emit(c.x+(Math.random()-.5)*30,0,c.z+(Math.random()-.5)*30,0,1+Math.random()*2,0,4,[0xffd23a,0xffe8a0,0xffffff][i]);
  if(!C.br&&t>=6.8){C.br=1;SHK=.9;C.sh.burst(c.x,3,c.z,500,18,8,1.6,[0xffd23a,0x111111,0xffffff,0x2a1a08],1.5)}
  C.gp.tick(dt,-.2,.3);C.sh.tick(dt,4,.5);C.L.position.set(c.x,4,c.z);C.L.intensity=inR?4:0;
  const tt=q('.rl-t'),tu=cl((t-1.4)/.5,0,1);tt.style.opacity=String(t>1.4&&t<4?Math.min(1,tu)*(1-sm(cl((t-3.5)/.5,0,1))):0);tt.style.transform='translate(-50%,-50%) scale('+(1.25-.25*sm(tu))+')';
  q('.rl-w').style.opacity=String(t>6.75&&t<7.5?(t<6.85?1:1-(t-6.85)/.65):0)}};
// ===== ABYSS BLADE (Creator Contest winner) =====
function abyssCover(){const c=document.createElement('canvas');c.width=256;c.height=340;const g=c.getContext('2d');g.fillStyle='#0b0a0c';g.fillRect(0,0,256,340);for(let i=0;i<900;i++){g.fillStyle='rgba(60,40,50,'+Math.random()*.25+')';g.fillRect(Math.random()*256,Math.random()*340,2,2)}
  g.strokeStyle='#ff2a3a';g.fillStyle='#ff2a3a';g.shadowColor='#ff2a3a';g.shadowBlur=14;g.lineWidth=5;g.strokeRect(14,14,228,312);g.lineWidth=3;g.beginPath();g.arc(128,170,70,0,6.283);g.stroke();
  g.beginPath();g.moveTo(128,96);g.lineTo(140,200);g.lineTo(128,246);g.lineTo(116,200);g.closePath();g.fill();g.fillRect(96,196,64,8);g.fillRect(124,204,8,26);
  for(let i=0;i<12;i++){const a=i/12*6.283;g.beginPath();g.moveTo(128+Math.cos(a)*70,170+Math.sin(a)*70);g.lineTo(128+Math.cos(a+.13)*84,170+Math.sin(a+.13)*84);g.stroke()}const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
function mkGreatsword(){const g=new THREE.Group(),sh=new THREE.Shape();const W=.36,L=5.2;sh.moveTo(-W,0);sh.lineTo(-W,L*.62);sh.lineTo(-W+.06,L*.66);sh.lineTo(-W,L*.72);sh.lineTo(-W*.85,L*.9);sh.lineTo(0,L);sh.lineTo(W*.9,L*.86);sh.lineTo(W,L*.55);sh.lineTo(W-.07,L*.5);sh.lineTo(W,L*.44);sh.lineTo(W,0);sh.closePath();
  const geo=new THREE.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:1});geo.translate(0,0,-.04);
  const blade=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x0d0b10,metalness:.85,roughness:.3,emissive:0x1a0004,emissiveIntensity:.6}));g.add(blade);
  const edge=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xff2a3a,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.BackSide}));edge.scale.set(1.06,1.01,1.6);g.add(edge);
  const D=new THREE.MeshStandardMaterial({color:0x1a1416,metalness:.7,roughness:.4}),R=new THREE.MeshStandardMaterial({color:0x3a0a0e,roughness:.8});
  const gd=new THREE.Mesh(new THREE.BoxGeometry(1.3,.18,.22),D);gd.position.y=-.05;g.add(gd);[-1,1].forEach(s=>{const sp=new THREE.Mesh(new THREE.ConeGeometry(.08,.35,5),D);sp.position.set(s*.72,-.02,0);sp.rotation.z=-s*Math.PI/2;g.add(sp)});
  const gr=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.9,10),R);gr.position.y=-.6;g.add(gr);for(let i=0;i<6;i++){const b=new THREE.Mesh(new THREE.TorusGeometry(.075,.012,6,14),D);b.rotation.x=Math.PI/2;b.position.y=-.2-i*.14;g.add(b)}
  const pm=new THREE.Mesh(new THREE.OctahedronGeometry(.13),new THREE.MeshStandardMaterial({color:0xff2a3a,emissive:0xff1a2a,emissiveIntensity:1}));pm.position.y=-1.1;g.add(pm);g.userData={edge};return g}
function mkGrimoire(){const g=new THREE.Group(),tex=abyssCover(),cm=new THREE.MeshStandardMaterial({map:tex,roughness:.6,metalness:.2}),side=new THREE.MeshStandardMaterial({color:0x0d0a0c,roughness:.7}),pg=new THREE.MeshStandardMaterial({color:0xe8dcc0,roughness:.9});
  const spine=new THREE.Mesh(new THREE.BoxGeometry(.12,1.7,.36),side);g.add(spine);const pages=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.6,.3),pg);pages.position.x=.6;g.add(pages);
  const mkC=sx=>{const p=new THREE.Group(),m=new THREE.Mesh(new THREE.BoxGeometry(1.25,1.75,.05),[side,side,side,side,cm,side]);m.position.x=.62;p.add(m);p.position.set(0,0,sx*.18);g.add(p);return p};const front=mkC(1),back=mkC(-1);
  const leaves=[];for(let i=0;i<10;i++){const l=new THREE.Group(),m=new THREE.Mesh(new THREE.PlaneGeometry(1.08,1.55),new THREE.MeshStandardMaterial({color:0xf2e6cc,roughness:.9,side:THREE.DoubleSide,emissive:0x3a0006,emissiveIntensity:.3}));m.position.x=.56;l.add(m);l.visible=false;g.add(l);leaves.push(l)}
  g.userData={front,back,pages,leaves};return g}
function mkBallMesh(){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#e06a1a';g.fillRect(0,0,128,128);g.strokeStyle='#1a0a00';g.lineWidth=4;g.beginPath();g.moveTo(0,64);g.lineTo(128,64);g.moveTo(64,0);g.lineTo(64,128);g.moveTo(32,0);g.quadraticCurveTo(64,64,32,128);g.moveTo(96,0);g.quadraticCurveTo(64,64,96,128);g.stroke();
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return new THREE.Mesh(new THREE.SphereGeometry(.12,24,16),new THREE.MeshStandardMaterial({map:t,roughness:.6}))}
WFX.abyssblade={setup(C){wInit(C,7.2);const g=C.g;C.bk=mkGrimoire();C.bk.position.set(H.x,14,H.z+2.2);g.add(C.bk);C.sw=mkGreatsword();C.sw.visible=false;g.add(C.sw);C.ball=mkBallMesh();C.ball.visible=false;g.add(C.ball);
  C.cr=new THREE.Mesh(iqCracks(),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uR:{value:0},uI:{value:1}},vertexShader:`attribute float dd;varying float vD;void main(){vD=dd;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying float vD;uniform float uR,uI;void main(){if(vD>uR)discard;gl_FragColor=vec4(vec3(1.,.12,.18)*1.6*uI,1.);}`}));g.add(C.cr);
  C.ring=new THREE.Mesh(new THREE.RingGeometry(.85,1,96),new THREE.MeshBasicMaterial({color:0xff2a3a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));C.ring.position.set(H.x,RIM,H.z);C.ring.rotation.x=-Math.PI/2;g.add(C.ring);
  C.dk=wPool(C,600,.55,false);C.rd=wPool(C,700,.16,true,gtStar());C.rn=wPool(C,200,.2,true);C.fl=flamePts(C,900);C.fl.m.fragmentShader=`varying float vA;uniform float uI;void main(){vec2 p=gl_PointCoord-.5;float d=length(p*vec2(1.,.8));float a=pow(smoothstep(.5,.0,d),1.6);vec3 c=mix(vec3(1.,.45,.35),vec3(.95,.06,.1),smoothstep(0.,.3,vA));c=mix(c,vec3(.25,0.,.04),smoothstep(.3,1.,vA));gl_FragColor=vec4(c*a*(1.-vA)*uI*.7,1.);}`;C.fl.m.needsUpdate=true;C.L=fxLight(0);C.L.color.setHex(0xff2a3a);C.L2=fxLight(1);C.L2.color.setHex(0xff3a2a);
  const bolt=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(14*8*6),3)),new THREE.LineBasicMaterial({color:0xff3a4a,transparent:true,blending:THREE.AdditiveBlending}));bolt.frustumCulled=false;g.add(bolt);C.bolt=bolt;
  const o=C.ov=wOverlay(C,'z-index:9');o.classList.add('abov');o.innerHTML='<div class="ab-t"><b>ABYSS BLADE</b><i>🎨 Creator Contest winner</i></div>';C.q=s=>o.querySelector(s);
  const A=C.aud=mkAud();if(A){aPad(A,[mid(33),mid(36),mid(40),mid(45)],0,7,.06,'sawtooth',500);aTone(A,33,0,7,'sine',.2);aNoise(A,0,1.2,.06,200,900,'bandpass');boom(A,1.2,.4,55);for(let i=0;i<12;i++)aNoise(A,1.4+i*.08,.06,.06,1500,3500,'bandpass');
    aNoise(A,1.85,1.1,.12,3000,7000,'bandpass');aTone(A,mid(81),1.9,2.2,'sine',.04);aTone(A,mid(81)*1.5,1.9,1.6,'sine',.02);whoosh(A,3.15,.4,.25,true);boom(A,3.5,.75,60);aNoise(A,3.5,.6,.3,7000,1500,'bandpass');boom(A,3.78,.85,45);aNoise(A,3.78,1.4,.35,5000,150,'lowpass');crackle(A,3.8,2.8,60,.07);
    whoosh(A,4.5,.3,.2,false);aNoise(A,4.78,.15,.35,4000,8000,'highpass');aTone(A,mid(76),4.78,1.6,'sine',.05);boom(A,4.8,.6,50)}
  wCam(C,t=>{const w=t<6.7?1:1-sm(cl((t-6.7)/.5,0,1));if(t<1.9){const u=sm(t/1.9);return[2.5,lp(1.2,2.6,u),H.z+8,H.x,lp(11,RIM+3.6,u),H.z+2.2,lp(62,54,u),w]}
    if(t<3.15){const u=sm(cl((t-1.9)/1.2,0,1));return[lp(2.5,3.6,u),lp(2.6,4.2,u),lp(H.z+8,H.z+6.5,u),H.x,lp(RIM+3.6,RIM+4.6,u),H.z+2.2,54,w]}
    if(t<4.4){const u=sm(cl((t-3.15)/.9,0,1));return[lp(3.6,5.2,u),lp(4.2,3,u),lp(H.z+6.5,H.z+3,u),H.x,lp(RIM+3,RIM,u),H.z+lp(2,.6,u),lp(54,50,u),w]}
    const u=sm(cl((t-4.4)/2,0,1));return[lp(5.2,4.5,u),lp(3,2.4,u),lp(H.z+3,H.z+9,u),H.x,lp(RIM,1.6,u),H.z+lp(.6,2.8,u),56,w]})},
 tick(C,dt){const t=C.t,k=sm(cl(t/.8,0,1))*(1-sm(cl((t-6.6)/.6,0,1))),bk=C.bk,B=bk.userData;if(SKY)SKY.material.color.setRGB(lp(1,.22,k),lp(1,.02,k),lp(1,.04,k));S.fog.color.setRGB(lp((C.fog0[0]>>16&255)/255,.12,k),lp((C.fog0[0]>>8&255)/255,.01,k),lp((C.fog0[0]&255)/255,.02,k));if(HEMI)HEMI.intensity=(set.night?.45:.9)*(1-.7*k);
  const bp=V3(H.x,lp(14,RIM+3.4,sm(cl(t/1.2,0,1)))+Math.sin(t*2)*.06,H.z+2.2);bk.position.copy(bp);bk.rotation.set(-Math.PI/2+.25,0,t<1.2?(1.2-t)*3:0);bk.visible=t<6.2;const op=sm(cl((t-1.2)/.5,0,1)),cl2=sm(cl((t-5.2)/.5,0,1));
  B.front.rotation.y=-op*Math.PI*.95*(1-cl2);B.back.rotation.y=0;B.leaves.forEach((l,i)=>{const s=1.35+i*.08;l.visible=t>s&&t<2.6;l.rotation.y=-Math.PI*.95*sm(cl((t-s)/.35,0,1))});if(t>5.2)bk.position.y+=sm(cl((t-5.4)/.8,0,1))*10;
  if(t>1.3&&t<3.2&&Math.random()<.8)for(let i=0;i<3;i++)C.rn.emit(bp.x+(Math.random()-.5)*1.6,bp.y,bp.z+(Math.random()-.5)*1.2,(Math.random()-.5)*1.5,1+Math.random()*1.5,(Math.random()-.5)*1.5,1.2,[0xff2a3a,0xff7a6a][i%2]);
  const sw=C.sw,eu=sm(cl((t-1.85)/1.1,0,1));sw.visible=t>1.85;
  if(t<3.15){sw.position.set(H.x,bp.y+.2+eu*1.2,H.z+2.2);sw.scale.setScalar(Math.max(.001,eu));sw.rotation.set(0,t*.6,0)}
  else if(t<4.4){const u=cl((t-3.15)/.35,0,1);sw.position.set(H.x+.9,RIM+3.9,H.z+1.6);sw.rotation.set(-u*u*2.3,0,.25);sw.scale.setScalar(1)}
  else{const u=easeB(cl((t-4.5)/.35,0,1));sw.rotation.set(Math.PI,0,0);sw.position.set(H.x,lp(9,1.9+.1,u),H.z+3.2);if(!C.pl&&t>=4.78){C.pl=1;SHK=.8;C.dk.burst(H.x,.3,H.z+3.2,120,5,3,1.6,[0x0a0608,0x1a0a0e,0x2a0a10],1)}}
  sw.userData.edge.material.opacity=.45+.35*Math.sin(t*14);
  C.ball.visible=t>2.7&&t<3.9;if(t<3.5){C.ball.position.set(H.x+.25,RIM+2.3+Math.sin(t*3)*.08,H.z+1.6);C.ball.rotation.y=t*3}else{const u=cl((t-3.5)/.26,0,1);C.ball.position.set(lp(H.x+.25,H.x,u),lp(RIM+2.3,RIM-.35,u*u),lp(H.z+1.6,H.z,u));if(Math.random()<.9)C.rd.emit(C.ball.position.x,C.ball.position.y,C.ball.position.z,0,0,0,.5,0xff2a3a)}
  if(!C.st&&t>=3.5){C.st=1;SHK=.7;C.rd.burst(H.x+.25,RIM+2.3,H.z+1.6,160,6,4,.8,[0xff2a3a,0xffffff],.3)}
  if(!C.ex&&t>=3.78){C.ex=1;SHK=1.3;C.dk.burst(H.x,RIM,H.z,260,7,6,2,[0x08060a,0x140a10,0x22080c],1.2);C.rd.burst(H.x,RIM,H.z,420,11,8,1.6,[0xff2a3a,0xff6a4a,0xffffff],.8)}
  const ex=C.ex?t-3.78:-1;C.ring.material.opacity=ex>=0&&ex<1.2?.9*(1-ex/1.2):0;C.ring.scale.setScalar(1+Math.max(0,ex)*12);C.cr.material.uniforms.uR.value=ex>0?ex*9:0;C.cr.material.uniforms.uI.value=1-sm(cl((t-6.2)/.8,0,1));
  const bp2=C.bolt.geometry.attributes.position.array;const bo=ex>=0&&ex<2.2;C.bolt.visible=bo;if(bo&&Math.random()<.6){for(let b=0;b<14;b++){let p=V3(H.x,RIM,H.z),a=Math.random()*6.28,e2=(Math.random()-.3)*1.2;for(let j=0;j<8;j++){const n=p.clone().add(V3(Math.cos(a)*.45,e2*.4+(Math.random()-.5)*.3,Math.sin(a)*.45));bp2.set([p.x,p.y,p.z,n.x,n.y,n.z],(b*8+j)*6);p=n;a+=(Math.random()-.5)*.9}}C.bolt.geometry.attributes.position.needsUpdate=true}
  if(t>4.8&&t<6.8)for(let i=0;i<10;i++){const a=Math.random()*6.283,r=.3+Math.random()*.4;C.fl.emit(H.x+Math.cos(a)*r,.1,H.z+3.2+Math.sin(a)*r,0,1.5+Math.random()*2,0,.9,.6+Math.random()*.4)}
  C.dk.tick(dt,-.6,.6);C.rd.tick(dt,3,.6);C.rn.tick(dt,-.4,.5);C.fl.tick(dt,.2);C.L.position.copy(bp);C.L.intensity=t>1.2&&t<3.4?3.5:0;C.L2.position.set(H.x,RIM,H.z+.4);C.L2.intensity=ex>=0?Math.max(1.2,7*Math.exp(-ex*2)):0;
  const tt=C.q('.ab-t'),tu=cl((t-4.85)/.4,0,1);tt.style.opacity=String(t>4.85?tu*(1-sm(cl((t-6.5)/.5,0,1))):0);tt.style.transform='translate(-50%,0) scale('+(1.2-.2*sm(tu))+')'}};
// ===== MANA RELEASE =====
WFX.manarelease={setup(C){wKeep(C,7.4);const g=C.g,sc=(LASTSC&&P.includes(LASTSC))?LASTSC:P[0];C.sc=sc;C.c0=V3(sc.x,0,sc.z);
  const N=900,stem=new THREE.InstancedMesh(new THREE.CylinderGeometry(.012,.015,.3,4),new THREE.MeshStandardMaterial({color:0x2a7a5a,roughness:.8}),N),pet=new THREE.InstancedMesh(new THREE.CircleGeometry(.14,5),new THREE.MeshStandardMaterial({color:0xbfe6ff,emissive:0x4aa8ff,emissiveIntensity:.8,side:THREE.DoubleSide,roughness:.5}),N);
  stem.frustumCulled=pet.frustumCulled=false;g.add(stem,pet);C.fw=Array.from({length:N},()=>{const a=Math.random()*6.283,r=1.2+Math.sqrt(Math.random())*9;return{x:C.c0.x+Math.cos(a)*r,z:C.c0.z+Math.sin(a)*r,d:r,s:.7+Math.random()*.6,ry:Math.random()*6}});C.stem=stem;C.pet=pet;C.dm=new THREE.Object3D();
  const col=new THREE.Color();C.fw.forEach((f,i)=>{col.setHSL(.55+Math.random()*.08,.7,.75+Math.random()*.15);pet.setColorAt(i,col)});if(pet.instanceColor)pet.instanceColor.needsUpdate=true;
  C.pil=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,60,40,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:{value:0},uI:{value:0}},vertexShader:`varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`varying vec2 vU;varying vec3 vN,vV;uniform float uT,uI;${WH_GLSL_NOISE}void main(){float f=abs(dot(normalize(vN),vV)),n=fbm(vec3(vU.x*8.,vU.y*30.-uT*6.,uT*.5)),s=fbm(vec3(vU.x*20.,vU.y*80.-uT*14.,1.));vec3 c=mix(vec3(.35,.65,1.),vec3(1.),pow(f,3.));float a=(pow(f,1.5)*.9+.25)*(.55+.7*n)+pow(s,5.)*2.;gl_FragColor=vec4(c*a*uI*smoothstep(1.,.6,vU.y),1.);}`}));C.pil.position.set(C.c0.x,30,C.c0.z);g.add(C.pil);
  const tx=runeTex('#dff4ff',[.98,.86,.7,.55,.3],11);C.cir=[0,3.2,6.4].map((y,i)=>{const m=circleMesh(C,i?runeTex('#bfe6ff',[.98,.8,.62,.4],13+i):tx,0xdff4ff,[9,6,4.5][i]);m.position.set(C.c0.x,.08+y,C.c0.z);return m});
  C.rip=[0,1,2,3].map(i=>{const m=new THREE.Mesh(new THREE.RingGeometry(.9,1,96),new THREE.MeshBasicMaterial({color:0xbfe6ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));m.rotation.x=-Math.PI/2;m.position.set(C.c0.x,.06,C.c0.z);g.add(m);return m});
  C.au=new THREE.Sprite(new THREE.SpriteMaterial({map:gtStar(),color:0x9fd8ff,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0}));g.add(C.au);C.pp=wPool(C,700,.14,true,gtStar());C.pf=wPool(C,400,.16,false);C.L=fxLight(0);C.L.color.setHex(0x9fd8ff);
  const o=C.ov=wOverlay(C,'z-index:9');o.classList.add('mrov');o.innerHTML='<div class="mr-t"><b>MANA RELEASE</b><i>the limiter comes off</i></div>';C.q=s=>o.querySelector(s);
  const A=C.aud=mkAud();if(A){[74,78,81,85,86,90,93,97].forEach((m,i)=>pn(A,m,.1+i*.13,1.2,.035));aNoise(A,0,7,.03,400,900,'bandpass');aTone(A,48,.6,.7,'sine',.15,96);aNoise(A,.6,.6,.1,200,4000,'bandpass');
    boom(A,1.2,.55,55);aPad(A,[mid(62),mid(66),mid(69),mid(73),mid(78)],1.22,4.2,.07,'triangle',4200);[86,90,93,97,98].forEach((m,i)=>bell(A,m,1.25+i*.05,.04));aTone(A,40,1.2,4,'sine',.18);for(let i=0;i<5;i++)aNoise(A,1.8+i*.7,.6,.08,150,600,'lowpass');
    aNoise(A,5.2,.8,.15,300,6000,'bandpass');boom(A,5.9,.5,70);[98,97,93,90,86,85,81,78].forEach((m,i)=>bell(A,m,5.95+i*.08,.035))}
  wCam2(C,t=>{const c=C.c0,w=sm(cl(t/.5,0,1))*(1-sm(cl((t-6.8)/.6,0,1)));if(t<1.2){const u=sm(t/1.2);return[c.x+lp(4.5,3.5,u),lp(1.2,1.4,u),c.z+lp(5.5,4.2,u),c.x,lp(.4,1.2,u),c.z,58,w]}
    if(t<5.2){const a=.85+(t-1.2)*.3,r=lp(6,9,sm(cl((t-1.2)/2,0,1)));return[c.x+Math.sin(a)*r,lp(1.4,2.2,sm(cl((t-1.2)/2,0,1))),c.z+Math.cos(a)*r,c.x,lp(2.4,7,sm(cl((t-1.4)/2.5,0,1))),c.z,lp(58,66,sm(cl((t-1.2)/1.5,0,1))),w]}
    const u=sm(cl((t-5.2)/1.2,0,1));return[lp(c.x+5,3,u),lp(2.2,3,u),lp(c.z+7,H.z+8,u),lp(c.x,H.x,u),lp(7,RIM,u),lp(c.z,H.z,u),60,w]})},
 tick(C,dt){const t=C.t,c=C.c0,k=sm(cl(t/.8,0,1))*(1-sm(cl((t-6.6)/.8,0,1))),rel=t>=1.2&&t<5.4,pi=rel?sm(cl((t-1.2)/.25,0,1))*(t<5.2?1:1-(t-5.2)/.2):0;
  if(SKY)SKY.material.color.setRGB(lp(1,.12,k),lp(1,.16,k),lp(1,.34,k));S.fog.color.setRGB(lp((C.fog0[0]>>16&255)/255,.04,k),lp((C.fog0[0]>>8&255)/255,.06,k),lp((C.fog0[0]&255)/255,.14,k));if(HEMI)HEMI.intensity=(set.night?.45:.9)*(1-.6*k);if(SUN)SUN.intensity=(set.night?.5:1.6)*(1-.75*k);
  const D=C.dm,press=rel?sm(cl((t-1.2)/.4,0,1)):0;C.fw.forEach((f,i)=>{const gr=sm(cl((t-.05-f.d*.06)/.6,0,1))*(1-sm(cl((t-6.4)/.6,0,1))),dx=f.x-c.x,dz=f.z-c.z,l=Math.hypot(dx,dz)||1,lean=press*.9/(1+f.d*.12)+Math.sin(t*3+i)*.05;
    D.position.set(f.x,.15*gr*f.s,f.z);D.rotation.set(dz/l*lean,0,-dx/l*lean);D.scale.set(f.s,Math.max(.001,gr*f.s),f.s);D.updateMatrix();C.stem.setMatrixAt(i,D.matrix);
    D.position.set(f.x+dx/l*lean*.3*f.s,.31*gr*f.s,f.z+dz/l*lean*.3*f.s);D.rotation.set(-Math.PI/2+dz/l*lean,f.ry,0);D.scale.setScalar(Math.max(.001,gr*f.s*(1+.1*Math.sin(t*4+i))));D.updateMatrix();C.pet.setMatrixAt(i,D.matrix)});C.stem.instanceMatrix.needsUpdate=C.pet.instanceMatrix.needsUpdate=true;
  C.pil.material.uniforms.uT.value=t;C.pil.material.uniforms.uI.value=pi*.85;C.pil.scale.set(1+Math.sin(t*20)*.03+(t>5.2?-(t-5.2)*3:0),1,1+Math.sin(t*20)*.03+(t>5.2?-(t-5.2)*3:0));C.pil.visible=pi>0;
  C.cir.forEach((m,i)=>{m.material.opacity=rel?sm(cl((t-1.25-i*.12)/.3,0,1))*.95*(t<5.2?1:1-(t-5.2)/.3):0;m.rotation.z=t*(i%2?-.4:.3)*(1+i*.3);m.scale.setScalar(1+press*.15)});
  C.rip.forEach((m,i)=>{const ph=((t-1.2)/1.1+i/4)%1;m.visible=rel;m.scale.setScalar(1+ph*16);m.material.opacity=rel?(1-ph)*.7:0});
  const sp=V3(c.x,1.1,c.z);C.au.position.copy(sp);C.au.scale.setScalar(t<1.2?1.6+Math.sin(t*40)*.2:3+pi*2);C.au.material.opacity=t<1.2?sm(cl((t-.5)/.6,0,1))*(.3+.3*Math.random()):pi*.8;
  if(rel)for(let i=0;i<6;i++){const a=Math.random()*6.283,r=1.4+Math.random()*.4;C.pp.emit(c.x+Math.cos(a)*r,Math.random()*2,c.z+Math.sin(a)*r,-Math.sin(a)*3,6+Math.random()*6,Math.cos(a)*3,2.2,[0xffffff,0xbfe6ff,0x9fd8ff][i%3])}
  if(rel&&Math.random()<.8)for(let i=0;i<3;i++){const f=C.fw[(Math.random()*C.fw.length)|0];C.pf.emit(f.x,.3,f.z,(f.x-c.x)*.25,1+Math.random()*2,(f.z-c.z)*.25,2.4,[0xbfe6ff,0xffffff,0x8ac8ff][i])}
  if(!C.b&&t>=5.9){C.b=1;SHK=.6;C.pp.burst(H.x,RIM,H.z,400,8,6,1.6,[0xffffff,0xbfe6ff,0x9fd8ff],.6)}
  C.pp.tick(dt,-.5,.4);C.pf.tick(dt,-.8,.6);C.L.position.set(c.x,3,c.z);C.L.intensity=pi*7+(t<1.2?1:0);if(rel&&C.sc===P[0])SHK=Math.max(SHK,.05*press);
  const tt=C.q('.mr-t'),tu=cl((t-1.5)/.6,0,1);tt.style.opacity=String(t>1.5?tu*(1-sm(cl((t-4.4)/.6,0,1))):0);tt.style.letterSpacing=(1.2-.6*sm(tu))+'em'}};
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.rlmov,.abov,.mrov{overflow:hidden}.rlmov>*,.abov>*,.mrov>*{position:absolute}
.rl-t{left:50%;top:44%;display:flex;flex-direction:column;align-items:center;gap:4px;opacity:0;white-space:nowrap;font-family:Georgia,'Times New Roman',serif}.rl-t small{font:600 clamp(12px,1.6vw,18px) 'Oswald',system-ui,sans-serif;letter-spacing:.5em;color:#ffe8a0}
.rl-t b{font-size:clamp(40px,7.5vw,104px);font-weight:700;letter-spacing:.08em;color:#fff3c8;text-shadow:0 0 30px #ffb02a,0 0 2px #000,0 4px 0 #6a4a00}.rl-t i{font-style:normal;font:700 clamp(14px,2vw,24px) 'Oswald',system-ui,sans-serif;letter-spacing:.6em;color:#ffd23a;border-top:2px solid #ffd23a;padding-top:6px}
.rl-w{inset:0;background:#fff;opacity:0}
.ab-t{left:50%;bottom:14%;display:flex;flex-direction:column;align-items:center;gap:6px;opacity:0;white-space:nowrap}.ab-t b{font:900 clamp(44px,8vw,110px) Impact,'Oswald',system-ui,sans-serif;letter-spacing:.06em;color:#0a0608;-webkit-text-stroke:3px #ff2a3a;text-shadow:0 0 26px #ff2a3a,6px 6px 0 #2a0006}.ab-t i{font:700 clamp(12px,1.4vw,16px) 'Oswald',system-ui,sans-serif;font-style:normal;letter-spacing:.3em;color:#ffb0b8}
.mr-t{left:50%;top:22%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;opacity:0;white-space:nowrap}.mr-t b{font:300 clamp(32px,5.5vw,76px) Georgia,'Times New Roman',serif;color:#f4fbff;text-shadow:0 0 24px #8ad0ff,0 0 60px #4aa0ff}.mr-t i{font:italic 400 clamp(12px,1.4vw,17px) Georgia,serif;letter-spacing:.3em;color:#cfeeff}`}));
;

// ----- NEW items float to the top of the shop with a NEW tag -----
const NEWIT={eff:['realm','abyssblade','manarelease'],cel:['sleigh','plasma']},NEWIT_END=Date.UTC(2027,0,7);
document.head.insertAdjacentHTML('beforeend','<style>.newtag{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:6px;background:linear-gradient(90deg,#ff3d6e,#ffb02e);color:#fff;font-size:10px;font-weight:900;letter-spacing:.08em;vertical-align:middle;box-shadow:0 0 10px #ff3d6e88}.item.isnew{border-color:#ffb02e88;box-shadow:0 0 0 1px #ffb02e44 inset}#invs .tabs button .newdot{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ff3d6e;margin-left:4px;vertical-align:top;box-shadow:0 0 6px #ff3d6e}</style>');
{const _ri=renderInv;renderInv=function(){_ri.apply(this,arguments);try{
  if(Date.now()>NEWIT_END)return;
  document.querySelectorAll('#invs .tabs button').forEach(b=>{const has=!!NEWIT[b.dataset.c];let d=b.querySelector('.newdot');if(has&&!d){d=document.createElement('i');d.className='newdot';b.append(d)}});
  const L=NEWIT[itab];if(!L)return;const w=$('items');if(!w)return;
  const items=[...w.querySelectorAll('.item')],anchor=items.find(d=>!/^(None|Default)$/i.test((d.querySelector('b')||{}).textContent||''))||null;
  const names=L.filter(id=>CATS[itab]&&CATS[itab][id]).map(id=>CATS[itab][id][0]);
  const hits=[];names.forEach(nm=>{const d=items.find(x=>{const b=x.querySelector('b');return b&&b.firstChild&&b.firstChild.textContent===nm});if(d)hits.push(d)});
  hits.forEach(d=>{d.classList.add('isnew');const b=d.querySelector('b');if(b&&!b.querySelector('.newtag')){const t=document.createElement('span');t.className='newtag';t.textContent='NEW';b.append(t)}});
  if(hits.length){if(anchor&&anchor!==hits[0])w.insertBefore(hits[0],anchor);for(let i=1;i<hits.length;i++)hits[i-1].after(hits[i])}
  }catch(e){}}}
;

// avoid list travels with your queue entry so the other side dodges you too
function AVQ(){if(window.AVQNO)return{};const a=avList();return a?{av:a}:{}}
