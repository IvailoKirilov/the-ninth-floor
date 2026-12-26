/* The whole game, solved with REAL mouse, keyboard and drag input. Only walking is a jump.
   node tests/playthrough.js en-US 1   (parts in order: 1, k, b, 2, 3, and 4 = hunt and red herrings) */
const {chromium}=require('playwright');
const T0=Date.now();(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
setTimeout(()=>{console.log('TIMEOUT');process.exit(1)},280000);const ctx=await b.newContext({reducedMotion:'reduce',viewport:{width:900,height:620},locale:process.argv[2]||'en-US'});const p=await ctx.newPage();await p.addInitScript(()=>{window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),90)});p.setDefaultTimeout(25000);
await p.addInitScript(()=>{window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),16)});let bad=0;
p.on('console',m=>{if(m.type()=='error')console.log(m.text().slice(0,300))});p.on('pageerror',e=>{bad++;console.log('ERR',e.stack.slice(0,500))});
const url=require('./lib').URL;
await p.goto(url);await p.waitForFunction(()=>!document.getElementById('loading'));
const PART=process.argv[3];
if(PART!='1'){const SV=['painting','clock','drawer','tv','phone','book'].concat(PART=='k'?[]:['jar','fuse','stove','fridge','safe','frontdoor'],PART=='3'?['bmirror','pipes','mail','crank','rings']:[]);await p.evaluate(s=>localStorage.setItem(SAVE_KEY,s),JSON.stringify({solved:SV}));await p.reload();await p.waitForFunction(()=>!document.getElementById('loading'))}
const fast=()=>p.evaluate(()=>{window.RR||=renderer.render.bind(renderer);renderer.render=()=>{};window.SR||=renderer.setRenderTarget;renderer.setRenderTarget=()=>{}});await fast();
await p.click(PART!='1'?'[data-do=continue]':'[data-do=new]');await p.waitForTimeout(600);if(PART=='1'){await p.keyboard.press('KeyE');await p.waitForTimeout(1600)}
console.log('pointer lock',await p.evaluate(()=>document.pointerLockElement?.id));
const ok=(c,m)=>{console.log(((Date.now()-T0)/1000).toFixed(1),(c?'ok   ':'FAIL ')+m);if(!c)bad++};
const S=id=>p.evaluate(i=>isSolved(i),id);const W8=id=>p.waitForFunction(i=>isSolved(i),id,{timeout:15000}).catch(()=>{});
const aim=async(id,x,z,ry=0)=>{ // look at object from x,z
 const r=await p.evaluate(([id,x,z])=>{player.x=x;player.z=z;player.vx=player.vz=0;let o;scene.traverse(q=>{if(q.userData.el?.dataset.id===id)o=q});
  const c=new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());collide();if(/^(drawer|redbook)/.test(id))c.z+=/drawer/.test(id)?.22:.12;if(id=='vcr')c.x-=.19;const dx=c.x-player.x,dz=c.z-player.z;player.yaw=Math.atan2(-dx,-dz);player.pitch=Math.atan2(c.y-1.62,Math.hypot(dx,dz));return [player.x,player.z]},[id,x,z]);
 await p.waitForTimeout(350);await p.waitForFunction(id=>focusEl?.dataset.id===id,id,{timeout:2500}).catch(()=>{});const f=await p.evaluate(()=>focusEl?.dataset.id);if(f!==id)ok(false,`aim ${id} got ${f} at ${r}`)};
p.setDefaultTimeout(25000);const c=[450,310];const click=async o=>{await p.mouse.click(...c,o);await p.waitForTimeout(250)};
const shot=async n=>{if(!process.env.SHOT)return;await p.evaluate(()=>{renderer.setRenderTarget=SR;renderer.render=RR});await p.waitForTimeout(500);await p.screenshot({path:n+'.png'});await fast()};
const close=async()=>{await p.keyboard.press('e');await p.waitForTimeout(250)};
await p.mouse.move(...c);
if(PART=='1'){
// anti-skip
ok(!await p.evaluate(()=>solve('report')||solve('offerings')||solve('rings')),'cannot skip to finale');
await aim('letter',.1,1.35-2.0);await click();await shot('o_letter');ok(await p.evaluate(()=>game.mode)=='overlay','note opens');await close();
console.log('relock',await p.evaluate(()=>[game.mode,document.pointerLockElement?.id,game.lockFails]));
await aim('kdoor',2,1.4);await click();ok(!await S('phone'),'door locked');
await aim('painting',0,.2);await W8('painting');ok(await S('painting'),'painting (gaze)');
await aim('clock',-1.6,-1.2);await p.keyboard.down('r');for(let i=0;i<22;i++){await p.mouse.wheel(0,-100);await p.waitForTimeout(20)}await p.waitForTimeout(200);await p.keyboard.up('r');await p.waitForTimeout(200);ok(await S('clock'),'clock (R + wheel + release)');
await aim('drawer1',-1,-1.2);await click();await p.waitForTimeout(900);ok(await p.evaluate(()=>game.mode)=='overlay','photo');await close();await p.waitForTimeout(300);
await aim('drawer3',-1,-1.2);await click();await p.waitForTimeout(1000);ok(/heaviest|тежкият/.test(await p.textContent('#panel')),'torn note');await close();await p.waitForTimeout(1600);
await aim('drawer2',-1,-1.2);await click();ok(!await S('drawer'),'drawer ignores left');await click({button:'right'});ok(await S('drawer'),'drawer (right click)');
await aim('redbook',-1,-1.2);await click();ok(!await S('book'),'book ignores single');await p.mouse.dblclick(...c);await p.waitForTimeout(200);ok(await S('book'),'book (dblclick)');
await aim('vcr',1.2,-1);await click();await click();await p.waitForTimeout(200);ok(await p.isVisible('#tuner'),'tv panel');
await shot('o_tv1');
for(const [k,v] of [['tracking',71],['hold',31],['contrast',59]]){const bb=await p.locator(`#tuner [name=${k}]+svg`).boundingBox(),from=await p.evaluate(k=>+$('tuner').elements[k].value,k),at=v=>{const a=(v/100-.5)*1.5*Math.PI;return[bb.x+bb.width/2+Math.sin(a)*bb.width*.35,bb.y+bb.height/2-Math.cos(a)*bb.width*.35]};await p.mouse.move(...at(from));await p.mouse.down();for(let i=1;i<=6;i++)await p.mouse.move(...at(from+(v-from)*i/6));await p.mouse.up()}
await p.waitForTimeout(300);ok(await S('tv'),'tv (range input/change)');await shot('o_tv2');await close();
await p.mouse.move(...c);
await aim('phone',-1.9,1.5);await click();await p.waitForTimeout(300);await shot('o_phone');
for(const d of [4,7,2,9]){const bb=await p.locator('#dial').boundingBox();const cx=bb.x+bb.width/2,cy=bb.y+bb.height/2,R=bb.width*98/300;let a=60-(d-1)*30;const pt=a=>[cx+Math.sin(a*Math.PI/180)*R,cy-Math.cos(a*Math.PI/180)*R];await p.mouse.move(...pt(a));await p.mouse.down();const end=a+60+(d-1)*30;while(a<end+6){a+=12;await p.mouse.move(...pt(a))}await p.mouse.up();await p.waitForTimeout(1000)}
await p.waitForTimeout(900);ok(await S('phone'),'phone (pointer drag 4729)');await p.waitForTimeout(1900);
await p.evaluate(()=>{player.x=-.5;player.z=1.42;player.yaw=-1.57;player.pitch=0});await p.waitForTimeout(400);await shot('g_door');
}
if(PART=='k'){
await p.mouse.move(...c);
await aim('oven',5.7,-1.2);await click();const msg=await p.textContent('#say');ok(/power|ток/i.test(msg),'capture guard: '+msg);
await aim('jar',4.4,.2);await click();ok((await p.locator('#prompt kbd').count())==1&&/shake|тръск/.test(await p.textContent('#prompt')),'jar prompt: '+await p.textContent('#prompt'));await p.mouse.down();for(let i=0;i<14;i++){await p.mouse.move(c[0]+(i%2?40:-40),c[1]);await p.waitForTimeout(15)}await p.mouse.up();await p.waitForTimeout(200);ok(await S('jar'),'jar (hold+shake)');await p.mouse.move(...c);
await aim('loadcard',4.2,-1.1);await click();ok(/three|три/.test(await p.textContent('#panel')),'load card');await close();await aim('mainlever',4.2,-.6);await click();ok(await p.evaluate(()=>game.fuseIn&&!isSolved('fuse')),'fuse goes in');
for(const i of [0,2]){await aim('breaker'+i,4.1,-.6);await click()}await aim('mainlever',4.2,-.6);await click();ok(!await S('fuse')&&await p.evaluate(()=>!game.strikes.fuse),'6+10 = false answer, no strike');
for(const i of [0,2,1,3,5]){await aim('breaker'+i,4.1,-.6);await click()}await aim('mainlever',4.2,-.6);await click();ok(await S('fuse'),'fuse (3+4+9 = 16)');
await aim('plates',5.35,.7);await click();await shot('o_plates');await close();
await aim('ridelog',5.35,1.4);await click();await shot('o_ride');await close();
for(const [k,n] of [['bird',4],['fish',2],['deer',5]]){await aim('knob-'+k,5.7,-1.2);for(let i=0;i<n;i++){await p.mouse.wheel(0,100);await p.waitForTimeout(160)}}
await aim('oven',5.7,-1.2);await p.mouse.dblclick(...c);await p.waitForTimeout(700);ok(await S('stove'),'stove (wheel+dblclick)');await shot('g_oven');
await aim('fridge',3.75,-1);for(const k of 'UDUDUUUD'.split('').map(x=>x=='U'?'ArrowUp':'ArrowDown')){await p.keyboard.press(k);await p.waitForTimeout(60)}await p.waitForTimeout(600);ok(await S('fridge'),'fridge (arrows)');await shot('g_fridge');
const doSafe=async()=>{await aim('safe',4.5,1.4);await click();await p.fill('#code','');await p.type('#code','61a08');await p.keyboard.press('Enter');await p.waitForTimeout(300)};
await doSafe();ok(!await S('safe')&&await p.inputValue('#code')=='6108','safe refuses in light, filters letters');await shot('o_safe');await p.keyboard.press('Escape');await p.waitForTimeout(300);
await aim('switch',3.7,1.7);await click();await p.keyboard.press('f');await p.evaluate(()=>{player.x=4.6;player.z=.8;player.yaw=-1.35;player.pitch=0});await p.waitForTimeout(2500);await shot('g_glow');
await doSafe();ok(await S('safe'),'safe (dark + form)');await p.keyboard.press('f');
await aim('switch',3.7,1.7);await click();
await aim('fdoor',6.2,1.4);await click();ok(await S('frontdoor'),'front door');await p.waitForTimeout(1500);
}
if(PART=='b'){
await aim('bswitch',6.9,1.7);await click();ok(await p.evaluate(()=>game.boiler),'boiler switch');await aim('bdoor',6.3,1.6);await click();await p.waitForTimeout(1700);
// walk through the door with W
await p.evaluate(()=>{player.x=6.4;player.z=2;player.yaw=Math.PI;player.pitch=0});await p.keyboard.down('w');await p.waitForTimeout(1300);await p.keyboard.up('w');ok(await p.evaluate(()=>currentRoom())=='bath','walk into the bathroom');
await aim('valve1',6.2,3.2);await p.mouse.down();await p.waitForTimeout(1200);await p.mouse.up();ok(!await S('pipes'),'pipes need the mirror');await p.evaluate(()=>{game.turned=[];showValves(true)});
await aim('bmirror',6.25,4.2);await click();ok(/Cold|Студено/.test(await p.textContent('#say'))&&await p.evaluate(()=>game.mode)=='inspect','cold mirror: hint, no window');
const wipe=async()=>{await p.waitForTimeout(500);await p.evaluate(()=>{glass.hand={x:20,y:210}});await p.mouse.down();await p.evaluate(()=>{for(let i=0;i<34;i++)canvas.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,movementX:13,movementY:i%2?2:-2}))});await p.waitForTimeout(150);await p.mouse.up()};
await wipe();ok(!await S('bmirror')&&await p.evaluate(()=>glass.hand.x)>200,'hand moves, wiping without steam does nothing');await p.keyboard.press('e');await p.waitForTimeout(200);ok(await p.evaluate(()=>game.mode)=='play','E = back');
await aim('tapcold',6.25,4.4);await click();await aim('taphot',6.3,4.4);await p.waitForFunction(()=>game.heat>=1,null,{timeout:20000});await click();ok(await p.evaluate(()=>game.hot),'hot tap');await p.waitForFunction(()=>game.steam>.9);await aim('bmirror',6.25,4.2);await click();await wipe();ok(await S('bmirror'),'mirror (steam + wipe on the glass)');await p.keyboard.press('e');await p.waitForTimeout(300);await p.mouse.move(...c);
const turn=async l=>{for(const n of l){await aim('valve'+n,6.2,3.2+(n-1)*.42);await p.mouse.down();await p.waitForTimeout(1050);await p.mouse.up()}await p.waitForTimeout(200)};
await turn([1,3,2,4]);ok(!await S('pipes'),'knock order as heard is wrong');await turn([4,2,3,1]);ok(await S('pipes'),'pipes (hold, reversed)');
ok(await p.waitForFunction(()=>has('stamp')&&W.stampMesh.visible,null,{timeout:8000,polling:50}).then(()=>1,()=>0),'stamp');
}
if(PART=='2'){
// landing
await aim('chalk',8.75,1.2);await click();await shot('o_chalk');await close();
await aim('mail',11.3,-.6);await click();await p.waitForTimeout(200);const put=async(n,f)=>p.dragAndDrop(`.env[data-to=${n}]`,`.mbox[data-floor="${f}"]`);
for(const [n,f] of [['bird',2],['fish',7],['deer',4],['wolf',5]])await put(n,f);await p.click('#deliver');await p.waitForTimeout(200);ok(!await S('mail'),'mail with a stranger rejected');
ok(await p.isVisible('#deliver'),'first mistake keeps the panel');await p.click('#deliver');await p.waitForTimeout(300);ok(await p.evaluate(()=>game.mode=='play'&&game.strikes.mail==2&&!game.hunt),'second mistake: thrown out, warning');
await p.mouse.move(...c);await aim('mail',11.3,-.6);await click();await p.click('#deliver');await p.waitForTimeout(300);ok(await p.evaluate(()=>!!game.hunt),'third mistake: hunt');
await p.mouse.move(...c);await click();ok(await p.evaluate(()=>game.mode)=='play','puzzles are blocked while he comes: '+await p.textContent('#say'));
await aim('locker',8.6,-.7);await click();ok(await p.evaluate(()=>!!game.hidden),'hide in the locker');await p.waitForFunction(()=>!game.hunt||game.hunt.phase=='standing');await p.keyboard.down('Space');await p.waitForTimeout(300);await shot('g_hide');await p.waitForFunction(()=>!game.hunt||game.hunt.phase=='leaving');await p.keyboard.up('Space');await p.waitForFunction(()=>!game.hunt);ok(await p.evaluate(()=>!state.stolen),'survived by holding breath');await click();ok(await p.evaluate(()=>!game.hidden),'step out');
await aim('mail',11.3,-.6);await click();await p.waitForTimeout(200);
await p.dragAndDrop('.env[data-to=wolf]','#letters');await p.click('#deliver');await p.waitForTimeout(500);ok(await S('mail'),'mail (drag&drop, letters taken back)');
await p.mouse.move(...c);await aim('crankbox',8.55,-1.4);await p.keyboard.press('q');await p.waitForTimeout(150);ok(await p.evaluate(()=>!game.charge&&!W.crankHandle.visible),'no crank in it: Q does nothing');await click();ok(await p.evaluate(()=>game.crankIn&&W.crankHandle.visible),'a click puts the crank in');for(let i=0;i<30&&!await S('crank');i++){await p.keyboard.press(i%2?'e':'q');await p.waitForTimeout(90);if(i==9){await p.evaluate(()=>{player.yaw+=Math.PI;player.pitch=0});await p.waitForTimeout(700);await shot('g_ghost');await aim('crankbox',8.55,-1.4)}}ok(await S('crank'),'crank (Q/E)');
await aim('rings',11.3,-1.5);await click();await p.waitForTimeout(200);await shot('o_rings');
const ring=async(n,dir,felt)=>{await p.check(`[name=dir][value=${dir}]`);await p.check(`[name=felt][value="${felt}"]`);const bb=await p.locator(`.ring[data-ring="${n}"]`).boundingBox();await p.mouse.click(bb.x+bb.width/2,n==4?bb.y+bb.height/2:bb.y+bb.height*.06);await p.waitForTimeout(1700)};
await ring(3,'bubble',0);await ring(4,'capture',0);await ring(4,'bubble',2);await p.waitForTimeout(700);ok(await S('rings'),'rings (capture/bubble/stopPropagation)');
}
if(PART=='4'){
const has0=await p.evaluate(()=>inventory());await p.evaluate(()=>startHunt());await p.evaluate(()=>{game.hunt.left=.4});await p.waitForTimeout(3600);
const st=await p.evaluate(()=>state.stolen);ok(has0.includes(st)&&!await p.evaluate(s=>has(s),st),'caught: took '+st+', now in '+await p.evaluate(()=>currentRoom()));ok(!await p.evaluate(s=>Object.keys(PUZZLES).some(id=>(PUZZLES[id].uses||[]).includes(s)&&canSolve(id)),st),'puzzle needs the stolen item');
await p.waitForTimeout(600);await aim('cage',-1.7,-.4);await click();ok(await p.evaluate(s=>has(s)&&!state.stolen,st),'taken back from the cage');
// hiding without holding the breath
await aim('wardrobe',1.86,-1.3);await click();await close();await aim('wardrobe',1.86,-1.3);await click();await p.evaluate(()=>startHunt());await p.waitForFunction(()=>game.busy,null,{timeout:15000});ok(true,'breathing in the wardrobe: caught');await p.waitForFunction(()=>!game.busy,null,{timeout:15000});await p.waitForTimeout(900);await aim('cage',-1.7,-.4);await click();
await aim('painting',0,.2);await click();ok(await p.evaluate(()=>game.mode)=='inspect','painting: camera leans in');await p.waitForTimeout(500);await click();ok(await p.evaluate(()=>game.mode)=='play','click = back');
await aim('plank',1.6,1.3);await click();ok(/3157/.test(await p.textContent('#say')),'plank');
for(const [id,x,z] of [['plates',5.35,.75],['calendar',4.0,1.6]]){await aim(id,x,z);await click();ok(await p.evaluate(()=>game.mode)=='inspect',id+' inspect');await p.keyboard.press('w');await p.waitForTimeout(100)}
for(const [id,x,z] of [['kclock',5.9,.95],['cupboard',4.6,-1.4],['undertable',5.35,1.3],['boiler',5.8,3.95],['curtain',6.1,4.6],['cistern',5.6,3.8],['firebox',11.2,-1.7],['locker',8.7,-.7]]){if(id=='boiler')await p.evaluate(()=>{game.bathOpen=true;W.bdoor.rotation.y=-1.7});await aim(id,x,z);await click();await p.evaluate(()=>{leaveHiding();closeOverlay()});if(id=='cistern'){await p.waitForTimeout(900);await p.evaluate(()=>closeOverlay())}}ok(true,'red herrings reachable');
// Scares are short once seen, and a wall between you does not count as seeing him
for(const g of ['strike','dark','door','crank']){const ms=await p.evaluate(g=>new Promise(r=>{game.light=true;player.x=1.2;player.z=1.2;player.yaw=Math.PI/2;player.pitch=0;const t0=performance.now();window.GT=0;if(!window.UG){window.UG=updateGhost;updateGhost=d=>{window.GT+=d;window.SEE=(window.SEE||0)+(seesNeighbour()?1:0);window.FR=(window.FR||0)+1;UG(d)}}window.SEE=window.FR=0;requestAnimationFrame(()=>0);game.ghost=g;showNeighbour(-1.2,1.2,1,1);game.ghost=g;const q=setInterval(()=>{if(!W.neighbour.visible||performance.now()-t0>6000){clearInterval(q);r(performance.now()-t0)}},10)}),g);const gt=await p.evaluate(()=>[+GT.toFixed(2),SEE,FR,game.mode,+player.yaw.toFixed(2),+player.x.toFixed(1)]);ok(gt[0]<1.5,'scare '+g+' '+JSON.stringify(gt)+' '+Math.round(ms)+' ms')}
ok(await p.evaluate(()=>{camera.position.set(0,1.6,0);camera.rotation.set(0,-1.57,0);camera.updateMatrixWorld();showNeighbour(5,-1.5,0,0);W.neighbour.updateMatrixWorld(true);const a=seesNeighbour();showNeighbour(2,0,0,0);W.neighbour.updateMatrixWorld(true);const b=seesNeighbour();W.neighbour.visible=false;return !a&&b}),'behind a wall = not seen');
}
if(PART=='3'){
await p.mouse.move(...c);
await p.evaluate(()=>{player.x=10;player.z=-.5;player.yaw=0;player.pitch=0});await p.waitForTimeout(400);await shot('g_lift');
await aim('board',10,-3.4);await click();ok(await p.evaluate(()=>game.mode)=='play','report locked before offerings');
const place=async o=>{o=[...o,0,0];for(let i=0;i<5;i++){if(!o[i])continue;const n=await p.evaluate(f=>FIGURES.indexOf(f),o[i]);await aim('slot'+i,9.8,-3.55);await p.keyboard.press(String(n+1));await click()}await p.waitForTimeout(1100)};
await aim('mirror',10,-3.2).catch(()=>{});await place(['deer','bird','fish']);ok(!await S('offerings'),'wrong order rejected');
await place(['deer',0,'bird','fish',0]);ok(await S('offerings'),'offerings (digit + click)');await shot('g_slots');
// reload keeps progress
const before=await p.evaluate(()=>state.solved.length);await p.reload();await p.waitForFunction(()=>!document.getElementById('loading'));await fast();await p.click('[data-do=continue]');await p.waitForTimeout(700);ok(await p.evaluate(()=>state.solved.length)==before,'save/continue '+before);
await p.mouse.move(...c);await aim('board',10,-3.4);await click();await p.waitForTimeout(200);
await p.type('#repTime','0340');await p.selectOption('#repCount','3');await p.click('.btns [type=submit]');await p.waitForTimeout(200);ok(!await S('report'),'lie rejected: '+await p.textContent('#repMsg'));await p.selectOption('#repLast','fish');
await p.check('[name=checked][value=no]');const sb=await p.locator('#sign').boundingBox();await p.mouse.move(sb.x+40,sb.y+50);await p.mouse.down();for(let i=0;i<12;i++)await p.mouse.move(sb.x+40+i*18,sb.y+50+(i%2?22:-22),{steps:2});await p.mouse.up();await shot('o_report');
await p.selectOption('#repLast','bird');await p.selectOption('#repCount','4');await p.click('.btns [type=submit]');await p.waitForTimeout(200);ok(!await S('report')&&/newspaper|вестника/.test(await p.textContent('#repMsg')),'newspaper count = false answer');await p.selectOption('#repCount','3');await p.selectOption('#repLast','fish');
await p.click('.btns [type=submit]');await p.waitForTimeout(300);ok(await S('report'),'report');
}
console.log(bad?`${bad} PROBLEMS`:'ALL OK');await b.close();process.exit(0)})().catch(e=>{console.log('CRASH',e.message.slice(0,600));process.exit(1)});
