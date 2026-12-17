/* BACKEND CITY — Original low-poly WebGL playground, no remote dependencies. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const PROJECTS = [
 { id:'uptime', label:'Uptime Monitor',x:-16,z:-17,color:'#0b58d8',caption:'RELIABILITY LAB',image:'img/uptime.webp',stack:['Node.js','Express','PostgreSQL','MongoDB','Redis','BullMQ'],status:'BACKEND SYSTEM · INTERACTIVE SIMULATION',description:'A service-monitoring backend exploring scheduled checks, incident lifecycles, queues, alert delivery and API security. Explore the simulation to trigger three failures and recover the service.',note:'The browser demo simulates checks and incidents; it is not connected to a production monitor. The separate backend has a known alert-delivery limitation during prolonged outages.', demo:'demos/uptime-monitor.html', source:'https://github.com/azizelwahab', number:'01' },
 { id:'safeops',label:'SafeOps',x:17,z:-17,color:'#139778',caption:'SAFETY OPERATIONS',image:'img/safeops.webp',stack:['Node.js','Express','PostgreSQL','Prisma','JWT','RBAC'],status:'SAFETY WORKFLOWS · INTERACTIVE SIMULATION',description:'Organization-scoped safety workflows from hazard reporting to risk assessment, corrective actions and role-based review. Switch between roles to explore the flow.',note:'The interactive portfolio demonstration uses sample accounts and data. It does not connect to a live organization.',demo:'demos/safeops.html',source:'https://github.com/azizelwahab/SafeOps-Public',number:'02'},
 { id:'skycast',label:'SkyCast',x:-19,z:13,color:'#0d8eb5',caption:'WEATHER STATION',image:'img/skycast.webp',stack:['JavaScript','Node.js','Express','Open-Meteo','REST APIs'],status:'WEATHER API · LIVE ATTEMPT / SAMPLE FALLBACK',description:'A weather search interface exploring API integration, caching, validation and graceful failure states. The demo tries real weather requests and labels fallback sample data.',note:'Live requests can fail or be rate-limited; sample weather is clearly identified and saved locations do not persist across demo reopens.',demo:'demos/skycast.html',source:'https://github.com/azizelwahab/SkyCast',number:'03'},
 { id:'budgify',label:'Budgify',x:0,z:23,color:'#d88933',caption:'EVENT PLANNING',image:'img/budgify-events.webp',stack:['Java','Swing','OOP','Desktop UI'],status:'JAVA DESKTOP APPLICATION · SCREENSHOTS',description:'An event budgeting and vendor-booking desktop application built around object-oriented design, interfaces, validation and exception handling.',note:'This is a desktop application, not a browser-executable demo. Explore screenshots or view the repository.',demo:null,source:'https://github.com/azizelwahab/Budgify',number:'04'},
 { id:'pixelquest',label:'PixelQuest 3D',x:20,z:15,color:'#bd5a5d',caption:'PLAYABLE UNITY WORLD',image:'img/pixelquest.webp',stack:['Unity','C#','WebGL','Game AI','Blender'],status:'EARLY WEBGL PLAYTEST · IN DEVELOPMENT',description:'A fantasy dungeon-action prototype featuring heroes, enemies, combat abilities and a browser-playable Unity WebGL release. Enter the early playtest through itch.io.',note:'Early playtest, not the finished eleven-level game. Desktop keyboard/mouse recommended. WebGL support and download time depend on the browser and device.',demo:'https://itch.io/embed-upload/21460630?color=333333',source:'https://azizelwahab.itch.io/pixelquest-3d-phoenix-playtest',number:'05'}
];
let activeProject=null, priorFocus=null, visited = new Set(), nearest = null;
const btnParent = $('projectButtons');
PROJECTS.forEach(p => {
 const b=document.createElement('button');b.className='dest-button';b.type='button';b.dataset.project=p.id;b.innerHTML=`<span class="dest-number">${p.number}</span><span>${p.label}</span><span aria-hidden="true">↗</span>`;b.addEventListener('click',()=>openProject(p));btnParent.appendChild(b);
});
const layer=$('stationLayer');
const tags=PROJECTS.map(p=>{const b=document.createElement('button');b.className='station-tag';b.type='button';b.innerHTML=`<strong>${p.label}</strong><small>${p.caption} · EXPLORE ↗</small>`;b.addEventListener('click',()=>openProject(p));layer.appendChild(b);return b;});
const modal=$('projectModal');const area=$('demoArea');const mount=$('demoMount');
function stopDemo(){mount.replaceChildren();area.hidden=true;$('demoClose').hidden=true;$('demoOpen').hidden=false;}
function openProject(p){
 if(!p)return;
 priorFocus=document.activeElement;
 stopDemo();activeProject=p;visited.add(p.id);$('visitedCount').textContent=`${visited.size} / 5 SEEN`;
 $('modalIndex').textContent=`${p.number} / 05 — ${p.caption}`;$('modalTitle').textContent=p.label;$('modalStatus').textContent=p.status;$('modalImage').src=p.image;$('modalImage').alt=`${p.label} project preview`; $('modalDescription').textContent=p.description;$('modalNote').textContent=p.note;
 $('modalStack').replaceChildren(...p.stack.map(s=>{let e=document.createElement('span');e.textContent=s;return e;}));
 $('modalSource').href=p.source; $('modalSource').textContent=p.id==='pixelquest'?'OPEN ON ITCH.IO ↗':'VIEW REPOSITORY ↗';
 $('demoOpen').textContent=p.id==='pixelquest'?'PLAY PIXELQUEST ↗':p.id==='budgify'?'VIEW BUDGIFY SCREENSHOTS':'LAUNCH DEMO ↗';
 modal.hidden=false;document.body.style.overflow='hidden';$('closeModal').focus();
}
function closeProject(){stopDemo();modal.hidden=true;document.body.style.overflow='';activeProject=null;if(priorFocus?.isConnected)priorFocus.focus();}
$('closeModal').addEventListener('click',closeProject);modal.querySelector('.modal-backdrop').addEventListener('click',closeProject);
$('demoOpen').addEventListener('click',()=>{
 if(!activeProject)return;
 const p=activeProject; mount.replaceChildren();
 if(p.id==='budgify'){
  const img=document.createElement('img');img.src='img/budgify-budget.webp';img.alt='Budgify event budgeting application screenshot';mount.appendChild(img);$('demoHelp').textContent='Budgify is a Java desktop application. This is a second screenshot, not a live web demo.';
 } else {
  const f=document.createElement('iframe');f.title=`${p.label} interactive ${p.id==='pixelquest'?'game':'demo'}`;f.src=p.demo;f.loading='eager';f.referrerPolicy='strict-origin-when-cross-origin';
  if(p.id==='pixelquest'){f.className='game-frame';f.allow='autoplay; fullscreen; gamepad';f.allowFullscreen=true;$('demoHelp').textContent='Official itch.io WebGL player. For mouse capture, click inside the game. If it does not load, use Open on itch.io.';}
  else {f.setAttribute('sandbox','allow-scripts allow-forms');$('demoHelp').textContent='Portfolio demonstration using simulated/sample data. Close it to unload the demo.';}
  mount.appendChild(f);
 }
 area.hidden=false;$('demoClose').hidden=false;$('demoOpen').hidden=true;area.scrollIntoView({block:'nearest',behavior:'auto'});
});
$('demoClose').addEventListener('click',stopDemo);
modal.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();closeProject();return;}
 if(e.key==='Tab'){
  const nodes=[...modal.querySelectorAll('button:not([hidden]),a[href],iframe')].filter(el=>el.getClientRects().length>0);
  if(!nodes.length)return;
  const first=nodes[0],last=nodes[nodes.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 }
});
const canvas=$('scene'), noWebGL=$('noWebGL');
let gl;
try{gl=canvas.getContext('webgl',{antialias:true,alpha:true,powerPreference:'low-power'});}catch(e){}
if(!gl){noWebGL.hidden=false;layer.hidden=true;return;}
const vs=`attribute vec3 aPosition;attribute vec3 aColor;uniform mat4 uViewProj;uniform mat4 uModel;varying vec3 vColor;varying float vFog;void main(){vec4 p=uViewProj*uModel*vec4(aPosition,1.0);gl_Position=p;vColor=aColor;vFog=clamp((p.w-34.0)/100.0,0.0,0.33);}`;
const fs=`precision mediump float;varying vec3 vColor;varying float vFog;void main(){gl_FragColor=vec4(mix(vColor,vec3(0.76,0.84,0.79),vFog),1.0);}`;
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
let program;
try {program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));}
catch(err){console.warn('3D renderer unavailable:',err);noWebGL.hidden=false;layer.hidden=true;return;}
gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);
const aPos=gl.getAttribLocation(program,'aPosition'),aCol=gl.getAttribLocation(program,'aColor');const uVP=gl.getUniformLocation(program,'uViewProj'),uModel=gl.getUniformLocation(program,'uModel');
const toRGB=hex=>{const h=hex.replace('#','');return [parseInt(h.substring(0,2),16)/255,parseInt(h.substring(2,4),16)/255,parseInt(h.substring(4,6),16)/255]};
let stat=[],vehicle=[];let verts=stat;
const sun=[.47,.85,.33];
function vertex(pt,c,shade){verts.push(pt[0],pt[1],pt[2],Math.min(1,c[0]*shade),Math.min(1,c[1]*shade),Math.min(1,c[2]*shade));}
function tri(a,b,c,col,shade=1){const rgb=typeof col==='string'?toRGB(col):col;vertex(a,rgb,shade);vertex(b,rgb,shade);vertex(c,rgb,shade);}
function quad(a,b,c,d,col,s=1){tri(a,b,c,col,s);tri(a,c,d,col,s);}
function box(x,y,z,w,h,d,col){let x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2;
let A=[x0,y0,z0],B=[x1,y0,z0],C=[x1,y1,z0],D=[x0,y1,z0],E=[x0,y0,z1],F=[x1,y0,z1],G=[x1,y1,z1],H=[x0,y1,z1];
quad(D,C,G,H,col,1.12);quad(A,E,F,B,col,.53);quad(A,B,C,D,col,.8);quad(F,E,H,G,col,.91);quad(E,A,D,H,col,.7);quad(B,F,G,C,col,.96);}
function prism(x,y,z,r,h,col,n=7,rt=0){const top=y+h/2,base=y-h/2;for(let i=0;i<n;i++){let a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2;let u=[x+Math.cos(a)*r,base,z+Math.sin(a)*r],v=[x+Math.cos(b)*r,base,z+Math.sin(b)*r],t=[x+Math.cos(a)*rt,top,z+Math.sin(a)*rt],q=[x+Math.cos(b)*rt,top,z+Math.sin(b)*rt];quad(u,v,q,t,col,.75+.24*(Math.sin(a)*sun[2]+Math.cos(a)*sun[0]+1)/2);tri([x,top,z],t,q,col,1.16)}}
function circle(x,y,z,r,col,n=14){for(let i=0;i<n;i++){let a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;tri([x,y,z],[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],col,.94)}}
function road(a,b,width=4.9){let dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len*width/2,nz=dx/len*width/2;let ax=a[0],az=a[1],bx=b[0],bz=b[1];quad([ax+nx,.13,az+nz],[bx+nx,.13,bz+nz],[bx-nx,.13,bz-nz],[ax-nx,.13,az-nz],'#b8c7c7',1);for(let t=4;t<len-2;t+=5){let q=t/len,r=Math.min(t+2,len-1)/len;let x=ax+dx*q,z=az+dz*q,xx=ax+dx*r,zz=az+dz*r;quad([x+nx*.06,.15,z+nz*.06],[xx+nx*.06,.15,zz+nz*.06],[xx-nx*.06,.15,zz-nz*.06],[x-nx*.06,.15,z-nz*.06],'#fdf7d8',1);}}
// Terrain, ring road, status pathways and project pads.
box(0,-1.05,0,88,2,84,'#b9d8c2');box(0,-.08,0,70,.15,64,'#cce1d0');
road([-16,-17],[17,-17]);road([17,-17],[20,15]);road([20,15],[0,23]);road([0,23],[-19,13]);road([-19,13],[-16,-17]);
PROJECTS.forEach(p=>road([0,0],[p.x,p.z],3.6));
circle(0,.2,0,7.8,'#eaf5e5');circle(0,.22,0,5.8,'#a6c7b8');circle(0,.24,0,4.4,'#f7eee0');
// Central home / rover parking sign, geometric monuments.
box(0,1.0,-7.4,15,1.7,2.8,'#16405e');box(0,2.25,-7.4,13,.55,2.3,'#1263d8');
for(let i=-5;i<=5;i+=2){box(i,2.75,-7.4,1.1,.35,1,'#fbba62');}
// Build five bespoke project locations.
PROJECTS.forEach((p,i)=>{
 const x=p.x,z=p.z, c=p.color;
 box(x,.12,z,12.7,.45,12.7,'#f5f1dc');box(x,.38,z,11,.25,11,c);box(x,.6,z,9.5,.21,9.5,'#fff9ef');
 for(let j=-1;j<=1;j++){box(x+j*2.8,.7,z+4.1,1.8,.25,.35,c);}
 // schematic line to the entrance
 for(let j=0;j<4;j++)box(x-2+j*1.3,.75,z+2.1,.75,.08,.2,c);
 if(p.id==='uptime'){
  for(let b=-1;b<=1;b++){
   box(x+b*2.2,2.4,z-1.2,1.65,3.3,1.8,'#143b58');box(x+b*2.2,2.53,z-.25,1.3,2.55,.15,'#082943');
   for(let led=0;led<3;led++)box(x+b*2.2-.38,1.5+led*.85,z-.15,.35,.18,.08,led===1?'#ffbd61':'#39cfb2');
  }box(x,5.25,z-1.2,5.4,.35,1.8,'#1655c4');prism(x,5.9,z-1.2,.55,1.1,'#2eccb0',10);
 }else if(p.id==='safeops'){
  box(x,2.1,z-.9,6.2,3.2,3.8,'#0d715a');box(x,3.8,z-.9,6.8,.5,4.2,'#f8e0ab');
  box(x,2.0,z+1.05,2.2,2.7,.1,'#d4e2df');box(x,2.2,z+1.14,.36,1.8,.12,'#168b6f');box(x,2.2,z+1.16,1.45,.35,.12,'#168b6f');
  for(let k of [-2.1,2.1]){box(x+k,2.5,z+1.1,.8,1.1,.14,'#58b5a4')}
 }else if(p.id==='skycast'){
  box(x,1.35,z,4.4,1.5,4.6,'#0d6683');box(x,3.45,z,2.5,2.7,2.8,'#e3f4ec');box(x,5.1,z,.4,1.35,.45,'#0d8eb5');
  prism(x,6.35,z,.2,1.4,'#f5bf58',9);for(let q of [-1,1]){prism(x+q*2.3,3.9,z,.55,.4,'#d3ebf0',8,.34)}
 }else if(p.id==='budgify'){
  box(x,1.7,z-.6,7,2.1,4.2,'#df8d4b');box(x,3,z-.6,7.7,.5,4.9,'#f3ca81');
  for(let k=-2;k<=2;k+=2){box(x+k,1.5,z+1.58,1.2,1.35,.2,'#f6edd6')}
  box(x,3.5,z-.6,3.4,.7,1,'#fff4e3');box(x,3.5,z-.02,2.4,.17,.1,'#ca7247');
 }else if(p.id==='pixelquest'){
  box(x,1.7,z-1,5.4,2.6,4,'#7b7486');for(let k of [-3,3]){box(x+k,2.7,z-1,2.2,4.6,3,'#9b90a0');
   for(let cr=-.6;cr<=.6;cr+=.6)box(x+k+cr,5.15,z-1,.45,.6,3,'#c5bac7');}
  box(x,3.5,z-1,1.6,1.6,4.5,'#5b5569');box(x,1.65,z+1.16,2.0,2.6,.2,'#362f43');
 }
 // Banner flag, pole, and a low-poly station marker.
 box(x+4.7,2.6,z+3.6,.2,3.7,.2,'#183b4d');box(x+5.5,3.8,z+3.5,1.7,.9,.1,c);circle(x+4.8,.76,z+3.6,.48,'#173f4d');
});
// More scenery / low-poly trees and stone planters. Deterministic pseudo-random.
let seed=871;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
function tree(x,z,s=1){box(x,.53*s,z,.3,1.1*s,.3,'#805d4c');prism(x,1.7*s,z,1.2*s,2.3*s,rnd()<.5?'#55a995':'#7ebf8c',6,.15*s)}
for(let i=0;i<110;i++){
 let x=(rnd()-.5)*83,z=(rnd()-.5)*80;
 if(Math.hypot(x,z)<10||PROJECTS.some(p=>Math.hypot(x-p.x,z-p.z)<9))continue;
 if(rnd()>.3)tree(x,z,.65+rnd()*.75);else box(x,.3,z,1.3+rnd(),.55,1+rnd(),'#b2cbb8');
}
for(let i=0;i<38;i++){
 let x=(rnd()-.5)*75,z=(rnd()-.5)*72;if(Math.hypot(x,z)<7)continue;
 circle(x,.06,z,.2+rnd()*.25,rnd()>.5?'#f3d5a1':'#9ed7b8',6);
}
// The little build rover; each part is really 3D and rotates as a unit.
verts=vehicle;
box(0,.85,0,2.6,.7,3.4,'#0d55ce');box(0,1.4,-.3,1.85,.75,1.6,'#f6f4ea');box(0,1.87,-.28,1.65,.17,1.4,'#0a3755');
box(0,1.4,.58,1.6,.52,.13,'#7fbdc9');box(0,1.4,-1.16,1.6,.55,.13,'#7fbdc9');
for(let x of [-1.38,1.38])for(let z of [-1,1]){box(x,.56,z,.54,.92,.9,'#20384a');box(x+(x>0?.3:-.3),.56,z,.13,.35,.4,'#f0efdf');}
for(let x of [-.72,.72]){box(x,.8,1.73,.4,.28,.15,'#fff5b1');box(x,.8,-1.73,.38,.3,.14,'#ed675c')}
box(0,.75,1.82,1.1,.22,.15,'#13314b');box(0,2.08,-.45,.18,.4,.18,'#f7ba54');
const allStatic=new Float32Array(stat), allCar=new Float32Array(vehicle);
function buffer(data){let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b;}
const staticBuf=buffer(allStatic),carBuf=buffer(allCar),iden=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
function mul(a,b){const c=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)c[i*4+j]+=a[k*4+j]*b[i*4+k];return c;}
function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);}
function lookAt(eye,at){let z=[eye[0]-at[0],eye[1]-at[1],eye[2]-at[2]];let l=Math.hypot(...z);z=z.map(v=>v/l);let x=[z[2],0,-z[0]];l=Math.hypot(...x);x=x.map(v=>v/l);let y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]),-(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]),-(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]),1]);}
let car={x:0,z:-.7,head:0,speed:0},camera={x:0,z:0,zoom:1};const keys=new Set(),touchKeys=new Set();let vw=1,vh=1,vp=iden;
function reset(){car={x:0,z:-.7,head:0,speed:0};camera.x=0;camera.z=0;} $('resetCar').addEventListener('click',reset);$('startDrive').addEventListener('click',()=>{reset();canvas.focus();$('startDrive').textContent='DRIVE WITH WASD ↗';});
canvas.tabIndex=0;
function onKey(e,isDown){if(!modal.hidden||e.target.closest?.('button, input, textarea, a, select'))return;
 const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','shift',' ','e','r'].includes(k))e.preventDefault();
 if(isDown)keys.add(k);else keys.delete(k);
 if(isDown&&!e.repeat){if(k==='e'&&nearest)openProject(nearest);if(k==='r')reset();}
}
document.addEventListener('keydown',e=>onKey(e,true));document.addEventListener('keyup',e=>onKey(e,false));window.addEventListener('blur',()=>{keys.clear();touchKeys.clear()});
for(const b of document.querySelectorAll('[data-drive]')){const v=b.dataset.drive;b.addEventListener('pointerdown',e=>{e.preventDefault();touchKeys.add(v);b.setPointerCapture(e.pointerId);});for(let name of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(name,()=>touchKeys.delete(v));}
$('mobileInteract').addEventListener('click',()=>nearest?openProject(nearest):openProject(PROJECTS[0]));$('nearPrompt').addEventListener('click',()=>openProject(nearest));
function pressed(key){return keys.has(key)||touchKeys.has(key==='w'?'forward':key==='s'?'back':key==='a'?'left':key==='d'?'right':key);}
function renderObject(buf,arr,model){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(aPos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(aCol,3,gl.FLOAT,false,24,12);gl.enableVertexAttribArray(aPos);gl.enableVertexAttribArray(aCol);gl.uniformMatrix4fv(uModel,false,model);gl.drawArrays(gl.TRIANGLES,0,arr.length/6);}
function project(x,y,z){const p=[x,y,z,1],t=[0,0,0,0];for(let r=0;r<4;r++)for(let c=0;c<4;c++)t[r]+=vp[c*4+r]*p[c];if(t[3]<=0)return null;return {x:(t[0]/t[3]*.5+.5)*vw,y:(-.5*t[1]/t[3]+.5)*vh,z:t[2]/t[3]};}
const prefersReduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;let last=0,frame=0;
function step(time){const dt=Math.min((time-last)/1000||.016,.05);last=time;requestAnimationFrame(step);
 if(document.hidden)return;if(prefersReduce&&((frame++)%2))return;
 if(modal.hidden){let drive=(pressed('w')||keys.has('arrowup')?1:0)-(pressed('s')||keys.has('arrowdown')?1:0);let steer=(pressed('d')||keys.has('arrowright')?1:0)-(pressed('a')||keys.has('arrowleft')?1:0);
  if(drive){car.speed+=drive*12*dt;car.speed=Math.max(-7,Math.min(keys.has('shift')?18:10,car.speed))}else car.speed*=Math.exp(-4.4*dt);
  if(keys.has(' '))car.speed*=Math.exp(-8*dt);
  if(steer)car.head+=steer*dt*(1.1+Math.abs(car.speed)*.085)*(car.speed<0?-1:1);
  car.x+=Math.sin(car.head)*car.speed*dt;car.z+=Math.cos(car.head)*car.speed*dt;
  car.x=Math.max(-41,Math.min(41,car.x));car.z=Math.max(-39,Math.min(39,car.z));
 }
 camera.x+=(car.x-camera.x)*Math.min(1,dt*2.4);camera.z+=(car.z-camera.z)*Math.min(1,dt*2.4);
 let w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 vw=w;vh=h;gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const tall=w<650,zoom=tall?1.12:1;const eye=[camera.x+22*zoom,39*zoom,camera.z+29*zoom];vp=mul(perspective(Math.PI/3,w/h,.3,180),lookAt(eye,[camera.x,0,camera.z]));gl.uniformMatrix4fv(uVP,false,vp);
 renderObject(staticBuf,allStatic,iden);
 const c=Math.cos(car.head),s=Math.sin(car.head),rover=new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,car.x,.24,car.z,1]);renderObject(carBuf,allCar,rover);
 PROJECTS.forEach((p,i)=>{const v=project(p.x,6.8,p.z);const button=tags[i];const ok=!!v&&v.x>75&&v.x<vw-65&&v.y>86&&v.y<vh-60&&v.z<1;
  button.hidden=!ok;if(ok){button.style.left=`${v.x}px`;button.style.top=`${v.y}px`;button.style.opacity='1';}
 });
 nearest=null;let dist=Infinity;for(const p of PROJECTS){let d=Math.hypot(car.x-p.x,car.z-p.z);if(d<dist){dist=d;nearest=p;}}if(dist>7.8)nearest=null;
 $('nearPrompt').hidden=!nearest;$('nearText').textContent=nearest?`PRESS E — ${nearest.label.toUpperCase()}`:'';
 $('locationText').textContent=`${nearest?nearest.label.toUpperCase():'EXPLORING BACKEND CITY'} · ${Math.round(car.x)}, ${Math.round(car.z)}`;
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();noWebGL.hidden=false;layer.hidden=true;});
requestAnimationFrame(step);
})();
