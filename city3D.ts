import * as THREE from 'three';
import {COSTUMES} from './constants';
import type {CostumeId, EnemySim, PlayerSim, PropSim, WeaponId} from './gameTypes';
import type {CityDistrictCache, WorldDrawParams} from './cityRenderer';

const TAU = Math.PI * 2;
const geometry = () => ({
  box: new THREE.BoxGeometry(1, 1, 1),
  oval: new THREE.SphereGeometry(0.5, 12, 8),
  cone: new THREE.ConeGeometry(0.5, 1, 5),
  drum: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  gem: new THREE.OctahedronGeometry(0.5),
  hoop: new THREE.TorusGeometry(0.5, 0.021, 5, 48).rotateX(-Math.PI / 2),
});
type Shape = keyof ReturnType<typeof geometry>;
type Tint = THREE.ColorRepresentation;

// Each shape shares a draw call across all characters, street furniture and effects.
class Models {
  private batches = new Map<Shape, THREE.InstancedMesh>();
  private frame = new THREE.Object3D();
  private part = new THREE.Object3D();
  private world = new THREE.Matrix4();
  private color = new THREE.Color();
  constructor(private scene: THREE.Scene, private shapes: ReturnType<typeof geometry>,
    private material: THREE.Material, private castShadow = false) {}

  origin(x = 0, z = 0, yaw = 0, scale = 1, height = 0) {
    this.frame.position.set(x, height, z);
    this.frame.rotation.set(0, yaw, 0);
    this.frame.scale.setScalar(scale);
    this.frame.updateMatrix();
  }

  add(shape: Shape, tint: Tint, x: number, h: number, z: number, w: number, tall: number,
    depth: number, pitch = 0, yaw = 0, roll = 0) {
    let batch = this.batches.get(shape);
    if (!batch || batch.count === batch.instanceMatrix.count) {
      const next = new THREE.InstancedMesh(this.shapes[shape], this.material,
        batch ? batch.count * 2 : 128);
      next.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      next.count = batch?.count ?? 0;
      next.frustumCulled = false;
      next.castShadow = this.castShadow;
      if (batch) {
        next.instanceMatrix.array.set(batch.instanceMatrix.array);
        next.setColorAt(0, this.color);
        next.instanceColor!.array.set(batch.instanceColor!.array);
        this.scene.remove(batch);
        batch.dispose();
      }
      this.scene.add(next);
      this.batches.set(shape, next);
      batch = next;
    }
    this.part.position.set(x, h, z);
    this.part.rotation.set(pitch, yaw, roll);
    this.part.scale.set(w, tall, depth);
    this.part.updateMatrix();
    this.world.multiplyMatrices(this.frame.matrix, this.part.matrix);
    batch.setMatrixAt(batch.count, this.world);
    batch.setColorAt(batch.count++, this.color.set(tint));
  }

  reset() { for (const b of this.batches.values()) b.count = 0; }
  upload() {
    for (const b of this.batches.values()) {
      b.instanceMatrix.needsUpdate = true;
      b.instanceColor!.needsUpdate = true;
    }
  }
  dispose() { for (const b of this.batches.values()) b.dispose(); }
}

const barrelLength: Record<WeaponId, number> = {pistol: 19, shotgun: 32, machinegun: 38};
export function weaponPoints3D(p: PlayerSim, gun: WeaponId) {
  const angle = p.visualAimAngle;
  const forwardX = Math.cos(angle), forwardZ = Math.sin(angle);
  const x = p.x + forwardZ * 11, z = p.y - forwardX * 11;
  const reach = 15 + barrelLength[gun] - Math.min(4, Math.abs(p.recoilOffset));
  return {
    aimLeft: forwardX < 0,
    muzzleX: x + forwardX * reach, muzzleY: z + forwardZ * reach,
    breechX: x + forwardX * 17, breechY: z + forwardZ * 17,
  };
}

function cat(m: Models, p: PlayerSim, outfit: CostumeId, gun: WeaponId, t: number, home: boolean) {
  const olive = {commando: '#74804d', arctic: '#d8f3f2', stealth: '#454666', veteran: '#ae833c'}[outfit];
  const scarf = COSTUMES[outfit].scarfColor;
  const fur = p.hurtAnimTimer > 0 && !home ? '#fff1b4' : '#e6883a';
  const step = home ? 0 : Math.sin(p.runCycle) * p.moveSpeedRatio;
  const bob = Math.abs(step) * 2 + Math.sin(t * 3) * 0.5;
  m.add('oval', '#263034', 2, 0.8, 1, 45, 1, 32);
  m.add('hoop', COSTUMES[outfit].ringColor, 0, 1.5, 0, 51, 6, 51);
  for (const side of [-1, 1]) {
    m.add('box', '#493e32', side * 8, 6 + Math.max(0, side * step * 3), side * step * 6, 12, 11, 17);
    m.add('oval', olive, side * 7, 15 + bob, side * step * 4, 12, 17, 13);
  }
  m.add('oval', olive, 0, 29 + bob, 0, 32, 32, 24);
  m.add('box', '#373935', 0, 21 + bob, 1, 27, 5, 21);
  m.add('box', '#bda56a', 0, 21 + bob, 12, 6, 4, 3);
  m.add('box', '#4a5141', 0, 33 + bob, -13, 23, 23, 11);
  m.add('box', '#59d8dd', 0, 36 + bob, -19, 9, 3, 2);
  m.add('oval', scarf, 0, 41 + bob, 0, 32, 10, 26);
  m.add('box', scarf, -10, 36 + bob, -18, 9, 4, 25, -0.34, Math.sin(t * 6) * 0.16);
  m.add('oval', fur, 0, 55 + bob, 1, 42, 35, 34);
  for (const side of [-1, 1]) {
    m.add('cone', fur, side * 13, 70 + bob, 0, 15, 22, 13, 0, 0, -side * 0.12);
    m.add('cone', '#d48481', side * 13, 70 + bob, 4, 8, 12, 7);
    m.add('oval', '#fff1ce', side * 5, 51 + bob, 15, 13, 11, 10);
    m.add('oval', '#24313a', side * 9, 59 + bob, 14, 9, 8, 6);
    m.add('oval', '#a8c95f', side * 9, 59 + bob, 17, 6, 6, 3);
    m.add('oval', '#25352e', side * 9, 59 + bob, 18.5, 2, 5, 1);
    m.add('oval', '#fff7d8', side * 9 - 1, 60.5 + bob, 19, 1.5, 1.6, 1);
    m.add('box', '#623d28', side * 9, 63 + bob, 15, 11, 2.5, 3, 0, 0, side * 0.22);
    for (let j = 0; j < 2; j++) {
      m.add('oval', '#97572f', side * (17 + j), 54 + j * 4 + bob, 6, 5, 2.4, 11, 0.13);
    }
    m.add('box', '#465358', side * 17, 65 + bob, 0, 4, 4, 15);
    m.add('box', '#a28a59', side * 10, 23 + bob, 9.5, 6, 7, 5);
    m.add('oval', '#57493d', side * 12, 29 + bob, 14, 10, 9, 10);
    m.add('box', '#253442', side * 8, 66 + bob, 9, 15, 8, 8, -0.32);
    m.add('box', '#5bb9cb', side * 8, 67 + bob, 13, 11, 4, 3, -0.32);
    m.add('oval', olive, side * 14, 31 + bob, 6, 12, 15, 14);
  }
  m.add('oval', '#5b3940', 0, 55 + bob, 20, 6, 4, 3);
  for (let i = 0; i < 5; i++) {
    m.add('oval', i % 2 ? '#a05a28' : fur, -8 - i * 2 + Math.sin(t * 3 + i * 0.4) * 1.5,
      16 + i * 2 + bob, -10 - i * 4, 9 - i * 0.5, 9, 11);
  }
  const length = barrelLength[gun];
  const kick = home ? 0 : Math.min(4, Math.abs(p.recoilOffset));
  m.add('box', '#263441', 11, 33 + bob, 15 + length / 2 - kick, 8, 8, length);
  m.add('box', '#86979a', 11, 36 + bob, 16 + length / 2 - kick, 6, 3, length);
  if (!home && p.muzzleFlashTimer > 0) m.add('gem', '#ffe464', 11, 33 + bob, 22 + length, 14, 15, 25);
}

function enemy(m: Models, e: EnemySim, t: number) {
  const boss = e.kind === 'boss_rat_king';
  const fast = e.kind === 'fast_rat';
  const hit = e.hitFlashTimer > 0;
  const metal = hit ? '#fff1ce' : e.chillTimer > 0 ? '#68d5f2' : '#475563';
  const accent = e.isElite || boss ? '#ffad35' : '#ff5866';
  m.add('oval', '#292e35', 2, 0.8, 1, 38, 1, 45);
  if (e.isElite || boss) m.add('hoop', accent, 0, 1.4, 0, 50, 5, 50);
  if (e.kind === 'attack_bot') {
    for (const s of [-1, 1]) {
      m.add('box', '#272c36', s * 14, 7, 0, 12, 13, 33);
      m.add('box', metal, s * 15, 19, 7, 8, 8, 27);
    }
    m.add('box', metal, 0, 19, 0, 27, 21, 24);
    m.add('box', '#252c39', 0, 32, 1, 30, 13, 22);
    m.add('box', '#6be9fa', 0, 33, 13, 23, 5, 3);
  } else if (e.kind === 'giant_spider' || e.kind === 'armored_roach') {
    const spider = e.kind === 'giant_spider';
    const pairs = spider ? 4 : 3;
    for (let i = 0; i < pairs; i++) for (const s of [-1, 1]) {
      const z = i * 8 - 12 + Math.sin(e.legCycle + i * 2 + s) * 3;
      m.add('box', '#584554', s * 14, 12, z, 20, 4, 5, 0, s * (i - 1.5) * 0.22, s * 0.33);
      m.add('box', metal, s * 25, 8, z, 5, 17, 5, 0, 0, s * 0.38);
    }
    m.add('oval', hit ? '#fff4da' : spider ? '#744769' : '#96683c', 0, 17, -5, 29, 24, 38);
    m.add('oval', metal, 0, 13, 14, 20, 16, 17);
    for (const s of [-1, 1]) m.add('oval', '#ff6665', s * 5, 17, 21, 5, 5, 4);
  } else {
    const coat = hit ? '#ffebba' : e.chillTimer > 0 ? '#80cae3' : fast ? '#41495a' : '#776576';
    m.add('oval', coat, 0, 16, -3, 32, 27, fast ? 45 : 39);
    m.add('oval', coat, 0, 24, 13, 28, 25, 25);
    m.add('oval', '#b68e91', 0, 21, 25, 17, 12, 15);
    for (const s of [-1, 1]) {
      m.add('oval', '#c78d9c', s * 12, 35, 9, 12, 15, 7);
      m.add('oval', boss ? '#ff565c' : '#b6ed54', s * 8, 28, 23, 5, 5, 4);
      m.add('oval', metal, s * 11, 6, 5 + Math.sin(e.legCycle + s) * 5, 10, 10, 18);
    }
    for (let i = 0; i < 4; i++) m.add('oval', '#ab8290', Math.sin(t * 5 + i * 0.6) * i * 1.5,
      7 + i, -20 - i * 5, 7 - i, 6 - i, 11);
    if (boss) {
      m.add('drum', '#f0ad3b', 0, 37, 12, 24, 7, 24);
      for (let i = 0; i < 5; i++) m.add('cone', '#ffd96a', Math.cos(i * TAU / 5) * 10, 44,
        12 + Math.sin(i * TAU / 5) * 10, 7, 12, 7);
      m.add('box', '#913b4c', 0, 23, -14, 31, 29, 7, -0.25);
    } else if (fast) m.add('cone', '#4ae4d8', 0, 34, 1, 9, 19, 20);
  }
}

function prop(m: Models, p: PropSim) {
  m.origin(p.x, p.y, p.flipX ? -0.17 : 0.17);
  const r = p.radius;
  m.add('oval', '#283237', 3, 0.6, 2, r * 2, 1, r * 1.6);
  switch (p.kind) {
    case 'crate':
      m.add('box', p.hitFlashTimer > 0 ? '#fbe3b0' : '#966839', 0, r * 0.8, 0, r * 1.8, r * 1.6, r * 1.6);
      for (const s of [-1, 1]) m.add('box', '#c79b65', s * r * 0.61, r * 0.82, 0, 4, r * 1.68, r * 1.68);
      m.add('box', '#e6c389', 0, r * 0.8, r * 0.82, r * 1.5, 4, 2, 0, 0, 0.6);
      break;
    case 'barrel':
      m.add('drum', p.fuseTimer > 0 ? '#ff9b34' : '#b84938', 0, r, 0, r * 1.65, r * 2, r * 1.65);
      for (const h of [0.45, 1.6]) m.add('drum', '#414c51', 0, r * h, 0, r * 1.76, 4, r * 1.76);
      m.add('box', '#ffca55', 0, r, r * 0.81, 12, 11, 2);
      break;
    case 'car':
      m.add('box', '#367778', 0, 18, 0, 88, 19, 39);
      m.add('box', '#305761', -5, 35, 0, 44, 20, 32);
      m.add('box', '#77a6a5', -5, 46, 0, 45, 3, 34);
      for (const s of [-1, 1]) for (const k of [-1, 1]) {
        m.add('drum', '#282e36', s * 27, 10, k * 18, 19, 8, 19, Math.PI / 2);
        m.add('box', '#ffdd8d', s * 44, 21, k * 13, 2, 5, 8);
      }
      break;
    case 'lamp':
      m.add('drum', '#4c5961', 0, 5, 0, 18, 10, 18);
      m.add('drum', '#374650', 0, 43, 0, 5, 82, 5);
      m.add('box', '#4b5861', 7, 83, 0, 19, 4, 5);
      m.add('box', '#ffe0a2', 15, 77, 0, 12, 8, 11);
      break;
    case 'planter':
      m.add('box', '#7e8a87', 0, 8, 0, 62, 16, 54);
      m.add('box', '#503f34', 0, 17, 0, 53, 3, 46);
      m.add('drum', '#715947', 0, 40, 0, 9, 49, 9);
      m.add('gem', '#547c68', -9, 66, 1, 56, 54, 54);
      m.add('gem', '#7b9e70', 12, 78, -2, 45, 53, 46);
      break;
    case 'barricade':
      m.add('box', '#899695', 0, 12, 0, 72, 23, 23);
      m.add('box', '#d1a146', 0, 24, 0, 66, 5, 19);
      for (const x of [-20, 0, 20]) m.add('box', '#3c4850', x, 13, 12, 6, 14, 2, 0, 0, -0.45);
  }
}

function streets(m: Models, size: number) {
  const walls = ['#606b78', '#8b685b', '#526873', '#778088', '#7c746a'];
  const panes = ['#506674', '#96b1ad', '#e4bd7d', '#405163'];
  // Put facades outside the playable boundary so the street plan stays traversable.
  for (let side = 0; side < 3; side++) {
    for (let i = -2; i < Math.ceil(size / 148) + 2; i++) {
      const cell = i + 3 + side * 19;
      const center = i * 148 + 60;
      const height = 98 + (cell * 97 % 187);
      const x = side === 0 ? center : side === 1 ? -106 : size + 106;
      const z = side === 0 ? -104 : center;
      m.origin(x, z, side === 0 ? 0 : side === 1 ? Math.PI / 2 : -Math.PI / 2);
      const wall = walls[cell % walls.length];
      m.add('box', wall, 0, height / 2, 0, 136, height, 141);
      m.add('box', '#444e59', 0, height + 3, 0, 142, 8, 148);
      m.add('box', '#66737b', 17, height + 15, -20, 41, 22, 34);
      for (let h = 45; h < height - 6; h += 29) {
        for (let col = 0; col < 5; col++) {
          m.add('box', panes[(col + cell + Math.floor(h / 29)) % panes.length], col * 24 - 48, h, 71, 15, 16, 2);
        }
      }
      m.add('box', '#293d48', 0, 14, 72, 108, 26, 3);
      m.add('box', cell % 2 ? '#b27555' : '#579a98', 0, 31, 78, 121, 6, 18, -0.1);
    }
  }
  m.origin();
  m.add('box', '#444f59', size / 2, -9, size / 2, size + 2800, 15, size + 2800);
  m.upload();
}

function segment(m: Models, tint: Tint, x: number, z: number, endX: number, endZ: number,
  height: number, width: number, thickness = width) {
  const dx = endX - x, dz = endZ - z;
  m.add('box', tint, x + dx / 2, height, z + dz / 2, width, thickness, Math.hypot(dx, dz), 0, Math.atan2(dx, dz));
}

type Frame = Omit<WorldDrawParams, 'ctx' | 'assets' | 'playerRenderer' | 'botRenderer'>;

export class City3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(40, 1, 1, 6000);
  private shapes = geometry();
  private material = new THREE.MeshLambertMaterial({flatShading: true});
  private actors = new Models(this.scene, this.shapes, this.material, true);
  private buildings = new Models(this.scene, this.shapes, this.material);
  private ground: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>[] = [];
  private district: CityDistrictCache | null = null;
  private projected = new THREE.Vector3();
  private sky: THREE.CanvasTexture;
  private sun = new THREE.DirectionalLight('#ffe3b9', 2.05);

  constructor(canvas: HTMLCanvasElement, size: number) {
    this.renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: false});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.6));
    const sky = document.createElement('canvas');
    sky.width = 2;
    sky.height = 256;
    const ctx = sky.getContext('2d')!;
    const wash = ctx.createLinearGradient(0, 0, 0, 256);
    wash.addColorStop(0, '#657d9c');
    wash.addColorStop(0.48, '#f1c59e');
    wash.addColorStop(1, '#96999e');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 2, 256);
    this.sky = new THREE.CanvasTexture(sky);
    this.sky.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = this.sky;
    this.scene.fog = new THREE.Fog('#b1a7a3', 1200, 3250);
    this.scene.add(new THREE.HemisphereLight('#e3f1ff', '#a29a8e', 1.65));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow.camera, {left: -650, right: 650, top: 650, bottom: -650, near: 1, far: 2400});
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.normalBias = 0.8;
    this.scene.add(this.sun, this.sun.target);
    streets(this.buildings, size);
  }

  private updateGround(cache: CityDistrictCache | null) {
    if (!cache || cache === this.district) return;
    this.district = cache;
    cache.tiles.forEach((tile, i) => {
      const texture = new THREE.CanvasTexture(tile);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      let mesh = this.ground[i];
      if (!mesh) {
        mesh = new THREE.Mesh(new THREE.PlaneGeometry(cache.tileSize, cache.tileSize), new THREE.MeshLambertMaterial());
        mesh.receiveShadow = true;
        mesh.rotation.x = -Math.PI / 2;
        mesh.position.set((i % cache.cols + 0.5) * cache.tileSize, 0, (Math.floor(i / cache.cols) + 0.5) * cache.tileSize);
        this.scene.add(mesh);
        this.ground.push(mesh);
      }
      mesh.material.map?.dispose();
      mesh.material.map = texture;
      mesh.material.needsUpdate = true;
    });
  }

  draw(f: Frame, ctx: CanvasRenderingContext2D, home: boolean) {
    this.updateGround(f.districtCache);
    const canvas = this.renderer.domElement;
    const width = Math.max(1, canvas.clientWidth), height = Math.max(1, canvas.clientHeight);
    const ratio = this.renderer.getPixelRatio();
    if (canvas.width !== Math.floor(width * ratio) || canvas.height !== Math.floor(height * ratio)) {
      this.renderer.setSize(width, height, false);
    }
    const p = f.player, t = f.timeSec;
    const aspect = width / height;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    const heroX = home ? f.arenaSize * 0.42 : p.x;
    const heroZ = home ? f.arenaSize * 0.37 : p.y;
    if (home) {
      const pan = Math.sin(t * 0.14) * 16;
      const distance = aspect > 1.25 ? 245 : 410;
      const offset = aspect > 1.25 ? distance * aspect * 0.27 : 0;
      this.camera.position.set(heroX + 102 + pan + offset, 107, heroZ + distance);
      this.camera.lookAt(heroX + offset, 45, heroZ);
    } else {
      const z = f.camY + f.viewH / 2, x = f.camX + f.viewW / 2;
      const distance = f.viewH * 1.22;
      this.camera.position.set(x, distance * 0.81, z + distance * 0.59);
      this.camera.lookAt(x, 0, z);
    }
    const lightX = Math.round(heroX / 32) * 32, lightZ = Math.round(heroZ / 32) * 32;
    this.sun.target.position.set(lightX, 0, lightZ);
    this.sun.position.set(lightX - 520, 820, lightZ + 420);
    this.camera.updateMatrixWorld();
    const m = this.actors;
    m.reset();
    for (const item of f.props) if (!item.destroyed) prop(m, item);
    m.origin(heroX, heroZ, home ? 0.45 : Math.PI / 2 - p.visualAimAngle);
    cat(m, p, f.costumeId, f.weaponId, t, home);
    if (!home) {
      for (const e of f.enemies) {
        const yaw = Math.atan2(p.x - e.x, p.y - e.y);
        m.origin(e.x, e.y, yaw, e.radius / 21 * (e.isElite ? 1.07 : 1));
        enemy(m, e, t);
      }
      for (const item of f.pickups) {
        const bob = 9 + Math.sin(item.bobPhase + t * 3) * 3 + Math.max(0, item.spawnZ ?? 0);
        m.origin(item.x, item.y, t * 1.8 + item.bobPhase);
        if (item.kind === 'coin') {
          m.add('drum', '#ffbc36', 0, bob, 0, 14, 4, 14, Math.PI / 2);
        } else if (item.kind === 'medkit') {
          m.add('box', '#e6eee6', 0, bob, 0, 19, 13, 13);
          m.add('box', '#ec565b', 0, bob + 7, 0, 4, 2, 10);
          m.add('box', '#ec565b', 0, bob + 7, 0, 11, 2, 4);
        } else {
          m.add('gem', item.kind === 'xp' ? '#51e7ef' : '#da80ff', 0, bob, 0, 13, 22, 13);
        }
      }
      m.origin();
      if (p.blastChargeTimer > 0) m.add('hoop', '#ffcf64', p.x, 3, p.y, 80, 12, 80);
      if (p.shieldHp > 0) m.add('hoop', '#54e5ff', p.x, 20, p.y, 57, 13, 57);
      const blades = (p.upgrades.orbiting_blades ?? 0) * 2;
      for (let i = 0; i < blades; i++) {
        const a = p.bladeAngle + i * TAU / blades;
        m.add('gem', '#c2f4ff', p.x + Math.cos(a) * 88, 19, p.y + Math.sin(a) * 88, 28, 6, 12, 0, t * 12);
      }
      if (p.upgrades.companion_drone) {
        const x = p.x + Math.cos(p.droneAngle) * 68, z = p.y + Math.sin(p.droneAngle) * 68 - 16;
        m.add('oval', '#5a7688', x, 35, z, 26, 15, 22);
        m.add('box', '#55e8ee', x, 36, z + 10, 14, 4, 3);
        for (const s of [-1, 1]) m.add('box', '#92abae', x + s * 15, 42, z, 22, 2, 4, 0, t * 30);
      }
      for (const shot of f.projectiles) {
        const a = Math.atan2(shot.vx, shot.vy);
        m.add('oval', shot.color, shot.x, shot.fromPlayer ? 32 : 21, shot.y, shot.radius * 2, shot.radius * 2, Math.max(16, shot.radius * 3), 0, a);
      }
      for (const s of f.scorchMarks) m.add('oval', '#403836', s.x, 0.4, s.y, s.radius * 2, 0.6, s.radius * 1.8);
      for (const r of f.rings) m.add('hoop', r.color, r.x, 2, r.y, r.radius * 2, 10, r.radius * 2);
      for (const zone of f.telegraphs) {
        const tint = Math.sin(t * 16) > 0 ? '#ff4a46' : '#ff9b5a';
        if (zone.kind === 'line') segment(m, tint, zone.x, zone.y, zone.endX ?? zone.x, zone.endY ?? zone.y, 1.8, zone.width ?? 8, 1);
        else m.add('hoop', tint, zone.x, 2, zone.y, zone.radius * 2, 10, zone.radius * 2);
      }
      for (const beam of f.laserBeams) segment(m, beam.color, beam.x1, beam.y1, beam.x2, beam.y2, 27, beam.width);
      for (const arc of f.lightningArcs) {
        for (const path of [arc.points, ...(arc.branches ?? [])]) for (let i = 1; i < path.length; i++) {
          segment(m, arc.color ?? '#9bfaff', path[i - 1].x, path[i - 1].y, path[i].x, path[i].y, 24, 3);
        }
      }
      for (const fx of f.particles) {
        const size = fx.size * Math.max(0.12, Math.min(1, fx.ttl / fx.maxTtl));
        m.add('gem', fx.color, fx.x, 12 + (1 - fx.ttl / fx.maxTtl) * 12, fx.y, size, size, size, 0, fx.rotation);
      }
      for (const pop of f.defeatPops) {
        const progress = 1 - pop.ttl / pop.maxTtl;
        m.add('hoop', '#ffc97a', pop.x, 5, pop.y, pop.radius * (1 + progress), 5, pop.radius * (1 + progress));
      }
    }
    m.upload();
    this.renderer.render(this.scene, this.camera);
    if (!home) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#26313a';
      for (const e of f.enemies) {
        if (e.hp >= e.maxHp || e.hp <= 0) continue;
        const point = this.projected.set(e.x, e.radius * 2.6, e.y).project(this.camera);
        const x = (point.x + 1) * f.viewW / 2 - 13, y = (1 - point.y) * f.viewH / 2;
        ctx.fillStyle = '#26313a';
        ctx.fillRect(x, y, 26, 4);
        ctx.fillStyle = e.isElite ? '#ffc461' : '#f08580';
        ctx.fillRect(x + 1, y + 1, 24 * (e.hp / e.maxHp), 2);
      }
      for (const label of f.floatingTexts) {
        const point = this.projected.set(label.x, 36, label.y).project(this.camera);
        const x = (point.x + 1) * f.viewW / 2, y = (1 - point.y) * f.viewH / 2;
        ctx.globalAlpha = Math.min(1, label.ttl * 4);
        ctx.font = 'bold ' + Math.round(15 * label.scale) + 'px system-ui';
        ctx.fillStyle = label.color;
        ctx.strokeText(label.text, x, y);
        ctx.fillText(label.text, x, y);
      }
      ctx.restore();
    }
  }

  dispose() {
    this.actors.dispose();
    this.buildings.dispose();
    Object.values(this.shapes).forEach(shape => shape.dispose());
    this.material.dispose();
    for (const mesh of this.ground) {
      mesh.geometry.dispose();
      mesh.material.map?.dispose();
      mesh.material.dispose();
    }
    this.sun.shadow.dispose();
    this.sky.dispose();
    this.renderer.dispose();
  }
}
