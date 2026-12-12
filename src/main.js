import * as THREE from 'three';
import './style.css';

const mount = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9eaeaa);
scene.fog = new THREE.Fog(0x9eaeaa, 18, 65);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 1.7, 8);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
mount.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xdcecff, 0x394333, 2.1));
const sun = new THREE.DirectionalLight(0xffe4bd, 2.2);
sun.position.set(-8, 15, 8); sun.castShadow = true; scene.add(sun);

const mat = (color, roughness=0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(100,100), mat(0x59634a));
ground.rotation.x = -Math.PI/2; ground.position.y = -0.06; ground.receiveShadow = true; scene.add(ground);
const grid = new THREE.GridHelper(100, 50, 0x65745b, 0x65745b); grid.position.y = -0.045; scene.add(grid);

function box(x,y,z,sx,sy,sz,color) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz), mat(color));
  m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; scene.add(m); return m;
}
// Training yard, barriers and industrial structures
for(let i=-2;i<=2;i++) {
  box(i*7,1,-15,4,2,1,0x58645a);
  box(i*7,1,17,4,2,1,0x58645a);
}
box(-12,2,-5,3,4,3,0x66716a); box(12,2,-10,3,4,3,0x66716a);
for(let i=0;i<8;i++) {
  const x=(i%4)*7-10, z=-7-Math.floor(i/4)*11;
  box(x,0.7,z,2.5,1.4,1.2,0x777c68);
}
const targets=[];
function makeTarget(x,z) {
  const g=new THREE.Group(); g.position.set(x,0,z);
  const body=new THREE.Mesh(new THREE.BoxGeometry(.65,1.05,.38),mat(0x455b45));
  body.position.y=1.05; body.castShadow=true; g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.25,12,10),mat(0xb98c6a));
  head.position.y=1.78; head.castShadow=true; g.add(head);
  const badge=new THREE.Mesh(new THREE.BoxGeometry(.18,.18,.04),mat(0xd7b84f)); badge.position.set(0,1.2,.21); g.add(badge);
  g.userData.alive=true; scene.add(g); targets.push(g);
}
[[-7,-9],[0,-12],[7,-10],[-10,-23],[-2,-25],[7,-22],[12,-30]].forEach(([x,z])=>makeTarget(x,z));

const keys=new Set(); let score=0, ammo=12, health=100, started=false, reloading=false;
const scoreEl=document.querySelector('#score'), ammoEl=document.querySelector('#ammo'), healthEl=document.querySelector('#health'), msg=document.querySelector('#message');
function updateHud(){scoreEl.textContent=score;ammoEl.textContent=ammo+' / 12';healthEl.textContent=health;}
function shoot(){
 if(!started || reloading) return;
 if(ammo<=0){msg.textContent='O‘Q QOLMADI — RELOAD';return;}
 ammo--; updateHud(); msg.textContent=''; 
 const ray=new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(0,0),camera);
 const alive=targets.filter(t=>t.userData.alive);
 const hits=ray.intersectObjects(alive.flatMap(t=>t.children),false);
 if(hits.length){
   let target=hits[0].object.parent;
   if(!target.userData.alive) target=hits[0].object.parent.parent;
   if(target?.userData?.alive){target.userData.alive=false;scene.remove(target);score++;updateHud();msg.textContent='NISHON YO‘Q QILINDI';}
 } else {msg.textContent='NISHONGA TEGMADI';}
}
function reload(){
 if(!started || reloading || ammo===12)return;
 reloading=true;msg.textContent='QAYTA O‘QLANMOQDA...';
 setTimeout(()=>{ammo=12;reloading=false;updateHud();msg.textContent='TAYYOR!';},1100);
}
document.querySelector('#shoot').addEventListener('pointerdown',shoot);
document.querySelector('#reload').addEventListener('pointerdown',reload);
document.querySelector('#startBtn').addEventListener('click',()=>{started=true;document.querySelector('#start').classList.add('hidden');msg.textContent='BARCHA NISHONLARNI TOPING';});
document.querySelectorAll('[data-key]').forEach(b=>{
 const k=b.dataset.key;
 b.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k);b.classList.add('pressed');});
 const up=()=>{keys.delete(k);b.classList.remove('pressed');};
 b.addEventListener('pointerup',up);b.addEventListener('pointerleave',up);b.addEventListener('pointercancel',up);
});
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['w','a','s','d'].includes(k))keys.add(k);if(k===' ')shoot();if(k==='r')reload();});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
let last=performance.now();
function animate(now){
 requestAnimationFrame(animate);
 const dt=Math.min((now-last)/1000,.04);last=now;
 if(started){
  const speed=5*dt;
  if(keys.has('w'))camera.position.z-=speed;
  if(keys.has('s'))camera.position.z+=speed;
  if(keys.has('a'))camera.position.x-=speed;
  if(keys.has('d'))camera.position.x+=speed;
  camera.position.x=THREE.MathUtils.clamp(camera.position.x,-14,14);
  camera.position.z=THREE.MathUtils.clamp(camera.position.z,-32,12);
 }
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
