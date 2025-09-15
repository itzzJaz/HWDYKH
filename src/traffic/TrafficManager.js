export class TrafficManager {
  constructor(scene, { count = 8 } = {}) {
    this.cars = [];
    this.scene = scene;
    this._buildWaypoints();
    // Scale traffic with approximate performance bucket
    const isMobile = window.innerWidth < 900 || 'ontouchstart' in window;
    const base = count;
    const scale = isMobile ? 1.4 : 2.2; // more cars on desktop
    const finalCount = Math.min(60, Math.floor(base * scale));
    for (let i=0;i<finalCount;i++) this._spawnCar();
  }

  _buildWaypoints() {
    // Simple rectangle loop
    this.waypoints = [];
    const size = 160;
    const points = [
      new THREE.Vector3(-size,0,-size),
      new THREE.Vector3(size,0,-size),
      new THREE.Vector3(size,0,size),
      new THREE.Vector3(-size,0,size)
    ];
    for (let i=0;i<points.length;i++) {
      const a = points[i];
      const b = points[(i+1)%points.length];
      const steps = 20;
      for (let t=0;t<=steps;t++) {
        const v = new THREE.Vector3().lerpVectors(a,b,t/steps);
        this.waypoints.push(v);
      }
    }
  }

  _spawnCar() {
    const geo = new THREE.BoxGeometry(1.4,0.5,2.8);
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(Math.random(),0.6,0.5), roughness:0.6 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(this.waypoints[Math.floor(Math.random()*this.waypoints.length)]).add(new THREE.Vector3( (Math.random()-0.5)*4, 0.3, (Math.random()-0.5)*4));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.cars.push({ mesh, speed: 8 + Math.random()*6, wpIndex: Math.floor(Math.random()*this.waypoints.length) });
  }

  addTraffic(n=5){
    for (let i=0;i<n;i++) this._spawnCar();
  }

  update(dt, playerPos) {
    for (const c of this.cars) {
      const target = this.waypoints[c.wpIndex];
      const dir = target.clone().sub(c.mesh.position);
      const dist = dir.length();
      if (dist < 2) {
        c.wpIndex = (c.wpIndex + 1) % this.waypoints.length;
        continue;
      }
      dir.normalize();
      // Simple avoidance from player
      const away = c.mesh.position.clone().sub(playerPos);
      const d = away.length();
      if (d < 6) {
        dir.add(away.setLength((6-d)/6));
      }
      c.mesh.position.addScaledVector(dir.normalize(), c.speed * dt);
      const yaw = Math.atan2(dir.x, dir.z);
      c.mesh.rotation.y = yaw;
    }
  }
}
