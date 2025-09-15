import { Car } from './physics/Car.js';
import { InputController } from './controls/InputController.js';
import { HUD } from './ui/HUD.js';
import { AnalogSpeedometer } from './ui/AnalogSpeedometer.js';
import { City } from './environment/City.js';
import { TrafficManager } from './traffic/TrafficManager.js';
import { listCarOptions } from './config/Cars.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
renderer.shadowMap.enabled = true;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0f14);

// Fog
scene.fog = new THREE.FogExp2(0x0a1016, 0.0038);

// Sky dome
const skyGeo = new THREE.SphereGeometry(1200, 32, 32);
skyGeo.scale(-1,1,1);
const skyMat = new THREE.ShaderMaterial({
  uniforms: {
    top: { value: new THREE.Color(0x133048) },
    bottom: { value: new THREE.Color(0x04080d) },
    offset: { value: 0.0 },
    exponent: { value: 0.9 }
  },
  vertexShader: `varying vec3 vWorldPosition; void main(){ vec4 p = modelMatrix * vec4(position,1.0); vWorldPosition = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
  fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform float offset; uniform float exponent; varying vec3 vWorldPosition; void main(){ float h = normalize(vWorldPosition + vec3(0.0,offset,0.0)).y; float f = pow(max(h,0.0), exponent); gl_FragColor = vec4(mix(bottom, top, f), 1.0); }`,
  side: THREE.BackSide, depthWrite:false
});
const sky = new THREE.Mesh(skyGeo, skyMat);
scene.add(sky);

// Simple moving cloud layer
const cloudTexCanvas = document.createElement('canvas');
cloudTexCanvas.width = 256; cloudTexCanvas.height = 256;
const cctx = cloudTexCanvas.getContext('2d');
function drawClouds(seed){
  const imgData = cctx.createImageData(256,256);
  for(let y=0;y<256;y++){
    for(let x=0;x<256;x++){
      const i=(y*256+x)*4;
      const n = (Math.sin((x+seed)*0.05)+Math.sin((y+seed)*0.05)+Math.sin((x+y+seed)*0.032))*0.33; // simple fake noise
      const v = 180 + n*70;
      imgData.data[i]=imgData.data[i+1]=imgData.data[i+2]=v;
      imgData.data[i+3] = (v-150)*2; // alpha
    }
  }
  cctx.putImageData(imgData,0,0);
}
drawClouds(0);
const cloudTex = new THREE.CanvasTexture(cloudTexCanvas);
cloudTex.wrapS = cloudTex.wrapT = THREE.RepeatWrapping;
cloudTex.anisotropy = 2;
const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTex, transparent:true, opacity:0.55, depthWrite:false });
const cloudMesh = new THREE.Mesh(new THREE.PlaneGeometry(1800,1800), cloudMat);
cloudMesh.rotation.x = -Math.PI/2;
cloudMesh.position.y = 260;
scene.add(cloudMesh);
let cloudTime = 0;

// Camera + rig
const camera = new THREE.PerspectiveCamera(70, window.innerWidth/window.innerHeight, 0.1, 2000);
const cameraTarget = new THREE.Vector3();
const camOffset = new THREE.Vector3(0, 3.2, -7.5);
const altCamOffset = new THREE.Vector3(0, 1.4, 2.2); // hood cam
let cameraMode = 0;

// Lighting
const hemi = new THREE.HemisphereLight(0x9ebbd1, 0x132026, 0.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(60,120,20);
sun.castShadow = true;
 sun.shadow.mapSize.set(2048,2048);
scene.add(sun);

// Ground reflection style light bounce
const fill = new THREE.AmbientLight(0x203040, 0.3);
scene.add(fill);

// City
const city = new City(scene, { size:8, blockSize:42 });

// Player car (created after menu confirm)
let car = null;

// Traffic (can exist before car)
const traffic = new TrafficManager(scene, { count: 12 });

// Input + HUD
const input = new InputController();
if (window.innerWidth < 900 || 'ontouchstart' in window) {
  setTimeout(()=> input.setupVirtual && input.setupVirtual(), 0);
  const msgEl = document.getElementById('messages');
  if (msgEl) msgEl.textContent = 'Touch Mode';
}
const hud = new HUD();
const analog = new AnalogSpeedometer(360);

let paused = false;
let accumulator = 0;
const fixedDt = 1/120; // physics step
let lastTime = performance.now();

function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

hud.setMessage('Select Car');
let messageTimer = 0;

function handleCollisions(car) {
  if (!city.colliders) return;
  const pos = car.position;
  for (const box of city.colliders) {
    if (pos.x > box.min.x && pos.x < box.max.x && pos.z > box.min.z && pos.z < box.max.z && pos.y < box.max.y) {
      // Simple horizontal bounce: invert velocity x,z and add vertical impulse
      car.velocity.x *= -0.5;
      car.velocity.z *= -0.5;
      car.verticalVelocity = 6 + Math.random()*4;
      pos.y += 0.2; // nudge up
      break;
    }
  }
}

function update(dt) {
  if (!car) return; // Wait until start menu
  const flags = input.consumeFlags();
  if (flags.modeToggle) { car.transmission.toggleMode(); hud.setMessage(car.transmission.auto ? 'AUTO MODE' : 'MANUAL MODE'); }
  if (flags.shiftUp && !car.transmission.auto) car.transmission.shiftUp();
  if (flags.shiftDown && !car.transmission.auto) car.transmission.shiftDown();
  if (flags.pause) paused = !paused;
  if (flags.reset) { car.reset(); hud.setMessage('RESET'); }
  if (flags.camera) { cameraMode = (cameraMode+1)%2; }

  if (paused) return;

  const { throttle, brake, steer, handbrake } = input.sample();
  car.setInputs({ throttle, brake, steer, handbrake });

  accumulator += dt;
  while (accumulator >= fixedDt) {
    car.update(fixedDt);
    accumulator -= fixedDt;
  }
  traffic.update(dt, car.position);
  handleCollisions(car);
}

function updateCamera(dt) {
  if (!car) return;
  const offset = cameraMode === 0 ? camOffset : altCamOffset;
  const worldOffset = offset.clone().applyAxisAngle(new THREE.Vector3(0,1,0), car.yaw);
  cameraTarget.lerp(car.position, 4*dt);
  const desired = car.position.clone().add(worldOffset);
  camera.position.lerp(desired, 4*dt);
  camera.lookAt(car.position.clone().add(new THREE.Vector3(0,1,0)));
}

function animate() {
  const now = performance.now();
  const dt = Math.min(0.05, (now - lastTime)/1000);
  lastTime = now;

  update(dt);
  updateCamera(dt);
  if (car) {
    hud.update(car, paused, dt);
    analog.update(car.velocity.length()*3.6);
  }
  if (messageTimer > 0) {
    messageTimer -= dt;
    if (messageTimer <= 0) hud.setMessage('');
  }
  renderer.render(scene, camera);
  // animate clouds
  cloudTime += dt;
  if (cloudTex) {
    cloudTex.offset.x = (cloudTime*0.003) % 1;
    cloudTex.offset.y = (cloudTime*0.0015) % 1;
    if ((cloudTime % 20) < dt) { // refresh pattern occasionally
      drawClouds(Math.floor(cloudTime));
      cloudTex.needsUpdate = true;
    }
  }
  requestAnimationFrame(animate);
}
animate();

// Pause overlay buttons
hud.el.resumeBtn.addEventListener('click', ()=>{ paused = false; });
hud.el.resetBtn.addEventListener('click', ()=>{ if (car){ car.reset(); hud.setMessage('RESET'); messageTimer = 2; } });

window.addEventListener('focus', ()=>{ if (!document.hidden) paused = false; });

// Wrap original setMessage to include timer
const origSetMessage = hud.setMessage.bind(hud);
hud.setMessage = (txt)=>{ origSetMessage(txt); if (txt) messageTimer = 2.5; };

document.addEventListener('visibilitychange', ()=>{ if (document.hidden) paused=true; });

// Start menu logic
const startMenu = document.getElementById('startMenu');
const carSelect = document.getElementById('carSelect');
const transSelect = document.getElementById('transSelect');
const startBtn = document.getElementById('startBtn');
const menuBtn = document.getElementById('menuBtn');

// Populate car options
listCarOptions().forEach(opt => {
  const o = document.createElement('option');
  o.value = opt.key; o.textContent = `${opt.name}`;
  carSelect.appendChild(o);
});

startBtn.addEventListener('click', () => {
  if (car) return;
  car = new Car(scene, carSelect.value);
  car.position.set(0,0,0);
  if (transSelect.value === 'manual') car.transmission.auto = false; else car.transmission.auto = true;
  startMenu.classList.add('hidden');
  hud.setMessage('GO!');
});

menuBtn.addEventListener('click', () => {
  if (!car) return; // already at menu
  // Remove car chassis from scene
  scene.remove(car.chassis);
  car = null;
  paused = false;
  startMenu.classList.remove('hidden');
  hud.setMessage('Select Car');
});

console.log('%cCity Drive Prototype Loaded','color:#28d1ff;font-weight:bold');
