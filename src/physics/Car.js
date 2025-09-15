import { Transmission } from './Transmission.js';
import { CarConfigs } from '../config/Cars.js';

// Basic vector helpers (avoid pulling full physics lib)
const tmpVec = new THREE.Vector3();

export class Car {
  constructor(scene, configKey = 'sprint') {
    const cfg = CarConfigs[configKey] || CarConfigs.sprint;
    this.configKey = configKey;
    this.transmission = new Transmission();
    this.mass = cfg.mass;
    this.engineTorqueCurve = cfg.torqueCurve;
    this.engineRPM = 1100;
    this.minRPM = 900;
    this.wheelRadius = cfg.wheelRadius;
    this.dragCoeff = cfg.dragCoeff;
    this.frontalArea = 2.15; // m^2
    this.airDensity = 1.225;
  this.rollingResistance = 80; // higher to reduce glide further
    this.maxSpeedCap = cfg.maxSpeed;

  this.position = new THREE.Vector3();
  this.velocity = new THREE.Vector3(); // world space m/s (x,z horizontal, y vertical)
  this.angularVelocityY = 0;
  this.verticalVelocity = 0; // separate for clarity
  this.gravity = -9.81;
  this.onGround = true;
    this.forward = new THREE.Vector3(0,0,1);
    this.up = new THREE.Vector3(0,1,0);
    this.right = new THREE.Vector3(1,0,0);
    this.yaw = 0; // heading
    this.yawRate = 0;

    this.maxSteerAngle = THREE.MathUtils.degToRad(32);
    this.currentSteer = 0;

    this.throttleInput = 0; // 0..1
    this.brakeInput = 0; // 0..1
    this.handbrake = false;

    this.chassis = this._buildChassis(cfg.color);
    scene.add(this.chassis);
  }

  _buildChassis(color) {
    const group = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(1.8, 0.6, 4.2);
    const bodyMat = new THREE.MeshStandardMaterial({ color, metalness:0.55, roughness:0.32 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.62;
    group.add(body);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.6,0.4,1.6), new THREE.MeshStandardMaterial({color:0x0d161c, transparent:true, opacity:0.55, roughness:0.05, metalness:0.9, envMapIntensity:1}));
    glass.position.set(0,0.95,-0.2);
    group.add(glass);
    // Wheels
    const wheelMat = new THREE.MeshStandardMaterial({ color:0x111111, roughness:0.6, metalness:0.4 });
    const tireGeo = new THREE.CylinderGeometry(this.wheelRadius, this.wheelRadius, 0.28, 20);
    tireGeo.rotateZ(Math.PI/2);
    this.wheels = [];
    const positions = [
      [-0.85, 0.35, 1.5], [0.85,0.35,1.5], [-0.85,0.35,-1.5], [0.85,0.35,-1.5]
    ];
    positions.forEach(p=>{
      const w = new THREE.Mesh(tireGeo, wheelMat.clone());
      w.position.set(p[0], p[1], p[2]);
      w.castShadow = true;
      group.add(w);
      this.wheels.push(w);
    });
    group.castShadow = true;
    group.receiveShadow = true;
    return group;
  }

  sampleTorque(rpm) {
    // Linear interpolate torque curve
    for (let i=0;i<this.engineTorqueCurve.length-1;i++) {
      const a = this.engineTorqueCurve[i];
      const b = this.engineTorqueCurve[i+1];
      if (rpm >= a[0] && rpm <= b[0]) {
        const t = (rpm - a[0]) / (b[0]-a[0]);
        return THREE.MathUtils.lerp(a[1], b[1], t);
      }
    }
    if (rpm < this.engineTorqueCurve[0][0]) return this.engineTorqueCurve[0][1];
    return this.engineTorqueCurve[this.engineTorqueCurve.length-1][1];
  }

  update(dt) {
    // Steering smoothing
    this.currentSteer = THREE.MathUtils.lerp(this.currentSteer, this.targetSteer, 6*dt);

    // Forward vector from yaw
    this.forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    this.right.set(this.forward.z, 0, -this.forward.x);

  const horizontalVel = this.velocity.clone();
  horizontalVel.y = 0;
  const speed = horizontalVel.length();

    // Update engine rpm from wheel speed if gear engaged
    if (this.transmission.engagedRatio > 0 && speed > 0.2) {
      const wheelRPM = (speed / (2*Math.PI*this.wheelRadius)) * 60; // rev/min
      this.engineRPM = Math.max(this.minRPM, wheelRPM * this.transmission.engagedRatio);
    } else {
      // Idle creep when throttle
      this.engineRPM = THREE.MathUtils.lerp(this.engineRPM, this.minRPM + this.throttleInput*2000, 1*dt);
    }

    this.transmission.updateAuto(this.engineRPM, this.throttleInput);

    // Engine torque -> wheel force
    const engineTorque = this.sampleTorque(this.engineRPM) * this.throttleInput;
    const driveForce = engineTorque * this.transmission.engagedRatio / this.wheelRadius; // F = torque / r

    // Resistances
    const dragForce = 0.5 * this.airDensity * this.dragCoeff * this.frontalArea * speed*speed;
    const brakeForce = this.brakeInput * 12000; // simplistic constant
    const handbrakeForce = this.handbrake ? 4000 : 0;

    // Longitudinal acceleration along forward
    let longForce = 0;
    if (this.transmission.engagedRatio > 0) longForce += driveForce;
    longForce -= dragForce;
    longForce -= brakeForce;
    longForce -= handbrakeForce;
    longForce -= this.rollingResistance;

    const accel = longForce / this.mass;
    // Update velocity
  // Only horizontal acceleration affects x,z
  this.velocity.addScaledVector(this.forward, accel * dt);
  this.velocity.y = this.verticalVelocity; // maintain vertical channel

    // Decompose velocity into forward + lateral (ground plane)
    const velF = this.forward.clone().multiplyScalar(this.velocity.dot(this.forward));
    const lateralAxis = this.right; // already perpendicular
    const velLat = lateralAxis.clone().multiplyScalar(this.velocity.dot(lateralAxis));
    // Apply strong lateral damping to kill side slip
    const lateralKill = Math.exp(-6 * dt); // strong
    const newVelLat = velLat.multiplyScalar(lateralKill);
    // Recombine with vertical preserved
    const horiz = velF.add(newVelLat);
    this.velocity.x = horiz.x;
    this.velocity.z = horiz.z;
    // Extra drag when steering aggressively (simulated scrub)
    if (Math.abs(this.currentSteer) > 0.01) {
      const steerDrag = 1 - Math.min(0.9 * Math.abs(this.currentSteer) * dt, 0.4);
      this.velocity.x *= steerDrag;
      this.velocity.z *= steerDrag;
    }
    // Base rolling damp
    this.velocity.x *= (1 - 0.06*dt);
    this.velocity.z *= (1 - 0.06*dt);

    // Cap speed
    const maxSpeed = 90; // m/s ~ 324 km/h (oversimplified)
    if (horizontalVel.length() > this.maxSpeedCap) {
      const scale = this.maxSpeedCap / horizontalVel.length();
      this.velocity.x *= scale; this.velocity.z *= scale;
    }

    // Yaw dynamics approximate: yawRate proportional to steer * speed / wheelbase
    const wheelbase = 2.6;
    const turnRadius = wheelbase / Math.sin(Math.max(0.01, Math.abs(this.currentSteer)));
    const angularVel = (speed / turnRadius) * Math.sign(this.currentSteer);
  this.yaw += angularVel * dt;

    // Integrate position
    // Integrate position horizontal
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    // Gravity
    if (!this.onGround) {
      this.verticalVelocity += this.gravity * dt;
    }
    this.position.y += this.verticalVelocity * dt;
    if (this.position.y <= 0) {
      if (this.verticalVelocity < -5) {
        // bounce a little
        this.verticalVelocity = -this.verticalVelocity * 0.25;
      } else {
        this.verticalVelocity = 0;
      }
      this.position.y = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    // Apply to chassis
  this.chassis.position.copy(this.position);
  this.chassis.rotation.y = this.yaw;
  // Wheel spin
  const wheelCirc = 2*Math.PI*this.wheelRadius;
  const wheelRotDelta = (speed * dt) / wheelCirc * Math.PI*2;
  this.wheels.forEach(w=>{ w.rotation.x -= wheelRotDelta; });

    // Prevent sinking
  // keep above ground handled via vertical integration
  }

  setInputs({ throttle, brake, steer, handbrake }) {
    this.throttleInput = THREE.MathUtils.clamp(throttle, 0, 1);
    this.brakeInput = THREE.MathUtils.clamp(brake, 0, 1);
  // Invert steer so positive (D/right) turns vehicle right visually
  this.targetSteer = THREE.MathUtils.clamp(steer, -1, 1) * -this.maxSteerAngle;
    this.handbrake = handbrake;
  }

  reset() {
    this.position.set(0,0,0);
    this.velocity.set(0,0,0);
    this.yaw = 0;
    this.engineRPM = 1100;
    this.transmission.currentGear = 0;
  this.verticalVelocity = 0;
  this.onGround = true;
  }
}
