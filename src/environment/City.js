export class City {
  constructor(scene, { size = 8, blockSize = 42 } = {}) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.size = size;
    this.blockSize = blockSize;
    this.colliders = []; // AABBs for buildings & obstacles
    this._buildGround();
    this._buildGrid();
    this._buildBuildings();
    this._buildRamps();
  }

  _buildGround() {
    const geo = new THREE.PlaneGeometry(1000,1000,1,1);
    const mat = new THREE.MeshStandardMaterial({ color:0x202830, roughness:1, metalness:0 });
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI/2;
    m.receiveShadow = true;
    this.group.add(m);
  }

  _buildGrid() {
    const roadMat = new THREE.MeshStandardMaterial({ color:0x111111, roughness:1 });
    const laneMat = new THREE.MeshBasicMaterial({ color:0xf2f2f2 });
    for (let x=-this.size; x<=this.size; x++) {
      const road = new THREE.Mesh(new THREE.BoxGeometry(8,0.05,this.blockSize* (this.size*2+1)), roadMat);
      road.position.set(x*this.blockSize, 0.02, 0);
      this.group.add(road);
    }
    for (let z=-this.size; z<=this.size; z++) {
      const road = new THREE.Mesh(new THREE.BoxGeometry(this.blockSize* (this.size*2+1),0.05,8), roadMat);
      road.position.set(0, 0.021, z*this.blockSize);
      this.group.add(road);
    }
    // Simple lane markings (vertical lines)
    const markGeo = new THREE.BoxGeometry(0.3,0.06,3);
    for (let x=-this.size; x<this.size; x++) {
      for (let z=-this.size; z< this.size; z++) {
        const mark = new THREE.Mesh(markGeo, laneMat);
        mark.position.set(x*this.blockSize + this.blockSize/2, 0.05, z*this.blockSize + 1.5);
        this.group.add(mark);
      }
    }
  }

  _buildBuildings() {
    const rand = (min,max)=>Math.random()*(max-min)+min;
    const buildProbability = 0.45; // ~half density
    for (let x=-this.size; x<=this.size; x++) {
      for (let z=-this.size; z<=this.size; z++) {
        if (Math.abs(x) < 1 && Math.abs(z) < 1) continue; // keep center open
        if (Math.random() > buildProbability) continue; // skip for lower density
        const height = rand(8, 30);
        const w = rand(9,14); const d = rand(9,14);
        const geo = new THREE.BoxGeometry(w, height, d);
        const hue = (Math.random()*0.3)+0.55;
        const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(hue, 0.35, 0.5), metalness:0.3, roughness:0.55 });
        const mesh = new THREE.Mesh(geo, mat);
        const px = x*this.blockSize + rand(-12,12);
        const pz = z*this.blockSize + rand(-12,12);
        mesh.position.set(px, height/2, pz);
        mesh.castShadow = true; mesh.receiveShadow = true;
        this.group.add(mesh);
        this.colliders.push({
          min: new THREE.Vector3(px - w/2, 0, pz - d/2),
          max: new THREE.Vector3(px + w/2, height, pz + d/2)
        });
      }
    }
  }

  _buildRamps() {
    const rampMat = new THREE.MeshStandardMaterial({ color:0xffc400, metalness:0.2, roughness:0.5, emissive:0x221400, emissiveIntensity:0.3 });
    const createRamp = (w,h,l)=>{
      const geo = new THREE.BoxGeometry(w,h,l);
      const m = new THREE.Mesh(geo, rampMat);
      m.castShadow = true; m.receiveShadow = true; return m;
    };
    // Straight ramp
    const ramp1 = createRamp(6,1,18);
    ramp1.position.set(20,0.5,-10);
    ramp1.rotation.x = -Math.atan(1/18*10);
    this.group.add(ramp1);
    this.colliders.push({ min: ramp1.position.clone().add(new THREE.Vector3(-3,0,-9)), max: ramp1.position.clone().add(new THREE.Vector3(3,3,9)) });
  }
}
