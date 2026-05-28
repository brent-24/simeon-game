"use client";

// 🌌 GAME CANVAS
//
// CONTROLS (100% keyboard — no mouse needed!):
//   W / ↑      = Fly forward
//   S / ↓      = Fly backward
//   A / ←      = Strafe left
//   D / →      = Strafe right
//   Q           = Fly UP  ↑
//   E           = Fly DOWN ↓
//   SPACE       = Fire Pulse Cannon
//
// ENEMIES:
//   🦾 Titan Walker      — walks toward you, fires red lasers (5 hits)
//   🛸 Sentinel Droid Tank — hovers, rotating turret tracks you (3 hits)

import { useEffect, useRef } from "react";
import {
  Engine, Scene, UniversalCamera,
  Vector3, Color3, Color4,
  HemisphericLight, DirectionalLight,
  MeshBuilder, StandardMaterial,
  PointLight, Mesh, ShadowGenerator,
} from "@babylonjs/core";
import { loadGameState, saveGameState, GameState } from "@/lib/gameState";

interface GameCanvasProps {
  onScoreUpdate?:        (score: number) => void;
  onMissionUpdate?:      (status: "idle" | "active" | "complete") => void;
  onWalkerHealthUpdate?: (health: number) => void;
  onTankHealthUpdate?:   (health: number) => void;
  onShieldUpdate?:       (shields: number) => void;
  onMissionComplete?:    () => void;
  onGameOver?:           () => void;
  onPlayerHit?:          () => void;
}

// ── EXPLOSION helper ────────────────────────────────────────
function spawnExplosion(pos: Vector3, scene: Scene, count = 32) {
  for (let i = 0; i < count; i++) {
    const s = MeshBuilder.CreateSphere(`exp_${Date.now()}_${i}`,
      { diameter: 0.25 + Math.random() * 0.7 }, scene);
    s.position = pos.clone().add(new Vector3(
      (Math.random() - 0.5) * 5, Math.random() * 3, (Math.random() - 0.5) * 5));
    const m = new StandardMaterial(`em_${i}`, scene);
    m.emissiveColor = new Color3(1, 0.2 + Math.random() * 0.5, 0);
    m.diffuseColor  = Color3.Black();
    s.material = m;
    const vel = new Vector3(
      (Math.random() - 0.5) * 0.4, Math.random() * 0.35, (Math.random() - 0.5) * 0.4);
    let f = 0;
    const obs = scene.onBeforeRenderObservable.add(() => {
      s.position.addInPlace(vel); vel.y -= 0.011;
      s.scaling.scaleInPlace(0.965); f++;
      if (f > 60) { s.dispose(); scene.onBeforeRenderObservable.remove(obs); }
    });
  }
}

export default function GameCanvas({
  onScoreUpdate, onMissionUpdate, onWalkerHealthUpdate,
  onTankHealthUpdate, onShieldUpdate,
  onMissionComplete, onGameOver, onPlayerHit,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;

    const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
    const saved  = loadGameState();
    let gs: GameState = { ...saved };

    // ── SCENE ────────────────────────────────────────────────
    const scene = new Scene(engine);
    scene.clearColor = new Color4(0.01, 0.01, 0.07, 1);

    // ── CAMERA (auto-follows ship — zero mouse needed) ───────
    // UniversalCamera positioned manually each frame behind the ship.
    // Think of it like a camera drone that always hovers behind you.
    const camera = new UniversalCamera("cam", new Vector3(0, 10, -24), scene);
    camera.setTarget(new Vector3(0, 2, 0));
    camera.detachControl(); // We drive it ourselves — no mouse/keyboard input

    // ── LIGHTS ───────────────────────────────────────────────
    const amb = new HemisphericLight("amb", new Vector3(0, 1, 0), scene);
    amb.intensity = 0.3; amb.diffuse = new Color3(0.5, 0.5, 1.0);

    const sun = new DirectionalLight("sun", new Vector3(-1, -2.5, -1), scene);
    sun.intensity = 1.1; sun.diffuse = new Color3(1, 0.92, 0.74);
    sun.position  = new Vector3(40, 60, 40);

    // ── SHADOWS ──────────────────────────────────────────────
    const shadows = new ShadowGenerator(2048, sun);
    shadows.useBlurExponentialShadowMap = true;

    // ── GROUND ───────────────────────────────────────────────
    const ground = MeshBuilder.CreateGround("ground", { width: 260, height: 260 }, scene);
    const gm = new StandardMaterial("gm", scene);
    gm.diffuseColor = new Color3(0.1, 0.27, 0.11); gm.specularColor = Color3.Black();
    ground.material = gm; ground.receiveShadows = true;

    // ── STARS ────────────────────────────────────────────────
    for (let i = 0; i < 380; i++) {
      const star = MeshBuilder.CreateSphere(`st_${i}`, { diameter: 0.05 + Math.random() * 0.1 }, scene);
      star.position = new Vector3(
        (Math.random() - 0.5) * 440, 30 + Math.random() * 160, (Math.random() - 0.5) * 440);
      const sm = new StandardMaterial(`sm_${i}`, scene);
      sm.emissiveColor = new Color3(0.9 + Math.random() * 0.1, 0.85 + Math.random() * 0.1, 1);
      star.material = sm;
    }

    // ════════════════════════════════════════════════════════
    // 🦾 TITAN WALKER
    // ════════════════════════════════════════════════════════
    const walkerRoot = new Mesh("wRoot", scene);
    walkerRoot.position = new Vector3(0, 0, 58);

    const tankGrey  = new StandardMaterial("tg", scene);
    tankGrey.diffuseColor = new Color3(0.27, 0.27, 0.32); tankGrey.specularColor = new Color3(0.4, 0.4, 0.5);
    const darkGrey  = new StandardMaterial("dg", scene);
    darkGrey.diffuseColor = new Color3(0.18, 0.18, 0.22);
    const ridgeMat  = new StandardMaterial("rm", scene);
    ridgeMat.diffuseColor = new Color3(0.2, 0.2, 0.24);

    // Main body
    const wBody = MeshBuilder.CreateBox("wBody", { width: 9, height: 4.5, depth: 14 }, scene);
    wBody.parent = walkerRoot; wBody.position = new Vector3(0, 13, 0);
    wBody.rotation.x = -0.08; wBody.material = tankGrey;

    // Side sponsons
    const wLSp = MeshBuilder.CreateBox("wLSp", { width: 2.5, height: 3, depth: 10 }, scene);
    wLSp.parent = wBody; wLSp.position = new Vector3(-5.5, 0, 0); wLSp.rotation.z = -0.28; wLSp.material = darkGrey;
    const wRSp = MeshBuilder.CreateBox("wRSp", { width: 2.5, height: 3, depth: 10 }, scene);
    wRSp.parent = wBody; wRSp.position = new Vector3(5.5, 0, 0);  wRSp.rotation.z =  0.28; wRSp.material = darkGrey;

    // Top ridge
    const wTop = MeshBuilder.CreateBox("wTop", { width: 3, height: 1.2, depth: 12 }, scene);
    wTop.parent = wBody; wTop.position = new Vector3(0, 2.8, 0); wTop.material = ridgeMat;

    // Rear engine + glow ports
    const wRear = MeshBuilder.CreateBox("wRear", { width: 7, height: 3, depth: 3 }, scene);
    wRear.parent = wBody; wRear.position = new Vector3(0, 0, -6); wRear.material = darkGrey;
    [-2.2, 2.2].forEach((x, i) => {
      const p = MeshBuilder.CreateBox(`wp_${i}`, { width: 1.5, height: 1.5, depth: 0.2 }, scene);
      p.parent = wBody; p.position = new Vector3(x, 0, -7.6);
      const pm = new StandardMaterial(`pm_${i}`, scene);
      pm.emissiveColor = new Color3(0.9, 0.2, 0.1); p.material = pm;
    });

    // Neck + Head
    const wNeck = MeshBuilder.CreateBox("wNeck", { width: 3.5, height: 3.5, depth: 3 }, scene);
    wNeck.parent = wBody; wNeck.position = new Vector3(0, -0.5, 7.5); wNeck.rotation.x = 0.15; wNeck.material = tankGrey;
    const wHead = MeshBuilder.CreateBox("wHead", { width: 6.5, height: 3.2, depth: 6 }, scene);
    wHead.parent = wBody; wHead.position = new Vector3(0, -0.8, 10.5); wHead.rotation.x = 0.22; wHead.material = tankGrey;
    const wBrow = MeshBuilder.CreateBox("wBrow", { width: 6.5, height: 0.8, depth: 2.5 }, scene);
    wBrow.parent = wHead; wBrow.position = new Vector3(0, 1.6, 1.5); wBrow.rotation.x = -0.3; wBrow.material = ridgeMat;

    // Eyes
    const eyeMat = new StandardMaterial("eyeMat", scene);
    eyeMat.emissiveColor = new Color3(1, 0.05, 0.05);
    const wLE = MeshBuilder.CreateSphere("wLE", { diameter: 0.9 }, scene);
    wLE.parent = wHead; wLE.position = new Vector3(-1.6, 0.3, 3.1); wLE.material = eyeMat;
    const wRE = wLE.clone("wRE");
    wRE.parent = wHead; wRE.position = new Vector3(1.6, 0.3, 3.1);

    const wLEL = new PointLight("wLEL", new Vector3(-1.6, 0, 3), scene);
    wLEL.parent = wHead; wLEL.diffuse = new Color3(1,0,0); wLEL.intensity = 0.7; wLEL.range = 10;
    const wREL = new PointLight("wREL", new Vector3(1.6, 0, 3), scene);
    wREL.parent = wHead; wREL.diffuse = new Color3(1,0,0); wREL.intensity = 0.7; wREL.range = 10;

    // Cannons
    const cannonMat = new StandardMaterial("cm", scene);
    cannonMat.diffuseColor = new Color3(0.12, 0.12, 0.15);
    const wLC = MeshBuilder.CreateCylinder("wLC", { height: 5, diameter: 0.7, tessellation: 10 }, scene);
    wLC.parent = wHead; wLC.position = new Vector3(-1.4, -0.8, 4.5); wLC.rotation.x = Math.PI / 2; wLC.material = cannonMat;
    const wRC = wLC.clone("wRC");
    wRC.parent = wHead; wRC.position = new Vector3(1.4, -0.8, 4.5);

    // Legs (4x hip pivots with upper/lower/foot)
    const legMat = new StandardMaterial("lm", scene);
    legMat.diffuseColor = new Color3(0.25, 0.25, 0.3);
    const hipOffsets = [{ x:-3.5,z:4.5 },{ x:3.5,z:4.5 },{ x:-3.5,z:-4.5 },{ x:3.5,z:-4.5 }];
    const hipPivots: Mesh[] = [];
    hipOffsets.forEach(({ x, z }, i) => {
      const hip = new Mesh(`hip_${i}`, scene);
      hip.parent = wBody; hip.position = new Vector3(x, -2.5, z); hipPivots.push(hip);
      const upper = MeshBuilder.CreateBox(`ul_${i}`, { width:1.3,height:5.5,depth:1.3 }, scene);
      upper.parent = hip; upper.position = new Vector3(x>0?.6:-.6,-2.8,0);
      upper.rotation.z = x>0?.18:-.18; upper.material = legMat;
      const knee = MeshBuilder.CreateBox(`kn_${i}`, { width:1.8,height:1.8,depth:1.8 }, scene);
      knee.parent = hip; knee.position = new Vector3(x>0?.8:-.8,-5.8,.4); knee.material = legMat;
      const lower = MeshBuilder.CreateBox(`ll_${i}`, { width:1.1,height:5.5,depth:1.1 }, scene);
      lower.parent = hip; lower.position = new Vector3(x>0?.8:-.8,-9.5,.8);
      lower.rotation.x = 0.22; lower.material = legMat;
      const foot = MeshBuilder.CreateBox(`ft_${i}`, { width:2.4,height:0.7,depth:3.5 }, scene);
      foot.parent = hip; foot.position = new Vector3(x>0?.8:-.8,-13,1.8); foot.material = legMat;
      [upper,knee,lower,foot].forEach(m => shadows.addShadowCaster(m));
    });
    [wBody,wLSp,wRSp,wTop,wRear,wNeck,wHead,wLC,wRC].forEach(m => shadows.addShadowCaster(m));

    const wGlow = new PointLight("wGlow", new Vector3(0,5,0), scene);
    wGlow.parent = walkerRoot; wGlow.diffuse = new Color3(1,0.15,0.05); wGlow.intensity = 2.0; wGlow.range = 22;

    let walkerHealth = saved.walkerHealth ?? 5;
    let walkerAlive  = walkerHealth > 0 && !saved.missionComplete;
    let walkCycle    = 0;
    let wFireCD      = 160;

    // ════════════════════════════════════════════════════════
    // 🛸 SENTINEL DROID TANK  (AAT-inspired original design)
    //
    //  Structure:
    //    tankRoot
    //    ├─ hoverSkirt  (wide flat disc, hovers above ground)
    //    │   └─ vent holes (dark circles around perimeter)
    //    ├─ mainHull    (rounded organic body)
    //    ├─ turretRing  (collar ring)
    //    ├─ turretBase  (ROTATES to track you!)
    //    │   ├─ mainCannon (long slender barrel)
    //    │   ├─ secCannon  (shorter side barrel)
    //    │   └─ antennae
    //    └─ sideArm     (right side weapon rack)
    // ════════════════════════════════════════════════════════
    const TANK_POS = new Vector3(28, 0, 46);
    const tankRoot = new Mesh("tankRoot", scene);
    tankRoot.position = TANK_POS.clone();

    // Shared sandy tan material (the signature AAT color)
    const sandMat = new StandardMaterial("sandMat", scene);
    sandMat.diffuseColor  = new Color3(0.72, 0.62, 0.36);
    sandMat.specularColor = new Color3(0.4,  0.35, 0.2);

    const sandDark = new StandardMaterial("sandDark", scene);
    sandDark.diffuseColor = new Color3(0.55, 0.47, 0.27);

    const metalMat = new StandardMaterial("metalMat", scene);
    metalMat.diffuseColor  = new Color3(0.5, 0.45, 0.28);
    metalMat.specularColor = new Color3(0.6, 0.55, 0.3);

    // — HOVER SKIRT (wide flat saucer base) —
    const hoverSkirt = MeshBuilder.CreateCylinder("hoverSkirt",
      { diameter: 15, height: 1.8, tessellation: 20 }, scene);
    hoverSkirt.parent = tankRoot;
    hoverSkirt.position = new Vector3(0, 1.8, 0);
    hoverSkirt.material = sandMat;

    // Skirt rim detail (slightly raised outer ring)
    const skirtRim = MeshBuilder.CreateTorus("skirtRim",
      { diameter: 14.8, thickness: 0.6, tessellation: 24 }, scene);
    skirtRim.parent = hoverSkirt;
    skirtRim.position = new Vector3(0, 0.5, 0);
    skirtRim.material = metalMat;

    // Vent holes around the skirt perimeter (6 evenly spaced)
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const vent = MeshBuilder.CreateCylinder(`vent_${i}`,
        { diameter: 1.6, height: 2.2, tessellation: 10 }, scene);
      vent.parent = hoverSkirt;
      vent.position = new Vector3(Math.sin(angle) * 5.5, 0, Math.cos(angle) * 5.5);
      const vm = new StandardMaterial(`vm_${i}`, scene);
      vm.diffuseColor  = new Color3(0.12, 0.10, 0.06);
      vm.emissiveColor = new Color3(0.08, 0.06, 0.02);
      vent.material = vm;
    }

    // Battle damage dents (flattened boxes on skirt surface)
    [[4,-3],[-2,5],[6,2]].forEach(([x,z],i) => {
      const dent = MeshBuilder.CreateBox(`dent_${i}`, { width:1.4, height:0.15, depth:0.8 }, scene);
      dent.parent = hoverSkirt;
      dent.position = new Vector3(x, 1.0, z);
      dent.rotation.y = Math.random() * Math.PI;
      const dm = new StandardMaterial(`dm_${i}`, scene);
      dm.diffuseColor = new Color3(0.35, 0.3, 0.18);
      dent.material = dm;
    });

    // Hover repulsor glow (blue-white under skirt)
    const hoverGlow = new PointLight("hoverGlow", new Vector3(0, -1, 0), scene);
    hoverGlow.parent    = hoverSkirt;
    hoverGlow.diffuse   = new Color3(0.5, 0.8, 1.0);
    hoverGlow.intensity = 1.8;
    hoverGlow.range     = 16;

    // — MAIN HULL (rounded organic body sitting on skirt) —
    const mainHull = MeshBuilder.CreateSphere("mainHull",
      { diameter: 7.5, segments: 12 }, scene);
    mainHull.parent = tankRoot;
    mainHull.position = new Vector3(0, 5.8, 0);
    mainHull.scaling  = new Vector3(1, 0.72, 1.1); // Slightly squished
    mainHull.material = sandMat;

    // Hull lower collar (connects hull to skirt)
    const hullCollar = MeshBuilder.CreateCylinder("hullCollar",
      { diameterTop: 5.5, diameterBottom: 7, height: 1.5, tessellation: 16 }, scene);
    hullCollar.parent = tankRoot;
    hullCollar.position = new Vector3(0, 3.2, 0);
    hullCollar.material = sandDark;

    // Front panel detail on hull
    const frontPanel = MeshBuilder.CreateBox("frontPanel",
      { width: 3.5, height: 2, depth: 0.3 }, scene);
    frontPanel.parent = mainHull;
    frontPanel.position = new Vector3(0, 0, 3.5);
    frontPanel.material = sandDark;

    // Small hatch detail
    const hatch = MeshBuilder.CreateBox("hatch",
      { width: 1.4, height: 0.8, depth: 0.2 }, scene);
    hatch.parent = mainHull;
    hatch.position = new Vector3(0, 0.8, 3.6);
    hatch.material = metalMat;

    // — TURRET RING (collar between hull and turret) —
    const turretRing = MeshBuilder.CreateTorus("turretRing",
      { diameter: 4.0, thickness: 0.5, tessellation: 16 }, scene);
    turretRing.parent = tankRoot;
    turretRing.position = new Vector3(0, 7.5, 0);
    turretRing.material = metalMat;

    // — TURRET BASE (this rotates to track you!) —
    const turretBase = MeshBuilder.CreateCylinder("turretBase",
      { diameter: 4.2, height: 2, tessellation: 14 }, scene);
    turretBase.parent = tankRoot;
    turretBase.position = new Vector3(0, 8.5, 0);
    turretBase.material = sandMat;

    // Turret dome (rounded top of turret)
    const turretDome = MeshBuilder.CreateSphere("turretDome",
      { diameter: 4.0, segments: 8 }, scene);
    turretDome.parent = turretBase;
    turretDome.position = new Vector3(0, 1.2, 0);
    turretDome.scaling  = new Vector3(1, 0.55, 1);
    turretDome.material = sandMat;

    // — MAIN CANNON (long slender barrel — the scary one) —
    const mainCannon = MeshBuilder.CreateCylinder("mainCannon",
      { height: 9.5, diameter: 0.7, tessellation: 10 }, scene);
    mainCannon.parent = turretBase;
    mainCannon.position = new Vector3(0, 1.0, 4.0);
    mainCannon.rotation.x = Math.PI / 2;
    mainCannon.material = metalMat;

    // Cannon muzzle break (thicker end piece)
    const muzzle = MeshBuilder.CreateCylinder("muzzle",
      { height: 0.6, diameterTop: 1.1, diameterBottom: 0.8, tessellation: 10 }, scene);
    muzzle.parent = turretBase;
    muzzle.position = new Vector3(0, 1.0, 8.5);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.material = metalMat;

    // Cannon base support (box straddling the barrel)
    const cannonBase = MeshBuilder.CreateBox("cannonBase",
      { width: 1.8, height: 1.2, depth: 3.5 }, scene);
    cannonBase.parent = turretBase;
    cannonBase.position = new Vector3(0, 1.2, 1.5);
    cannonBase.material = sandDark;

    // — SECONDARY CANNON (shorter, mounted to the right) —
    const secCannon = MeshBuilder.CreateCylinder("secCannon",
      { height: 5.0, diameter: 0.45, tessellation: 8 }, scene);
    secCannon.parent = turretBase;
    secCannon.position = new Vector3(1.4, 0.5, 2.8);
    secCannon.rotation.x = Math.PI / 2;
    secCannon.material = metalMat;

    // — ANTENNAE (two thin rods on top) —
    [[-0.8, 0.4], [0.8, 0.4]].forEach(([x, z], i) => {
      const ant = MeshBuilder.CreateCylinder(`ant_${i}`,
        { height: 2.2, diameter: 0.12, tessellation: 6 }, scene);
      ant.parent = turretBase;
      ant.position = new Vector3(x, 2.2, z);
      ant.material = metalMat;
    });

    // — SIDE WEAPON RACK (right side appendage like in the image) —
    const sideArm = MeshBuilder.CreateBox("sideArm",
      { width: 0.8, height: 0.8, depth: 4 }, scene);
    sideArm.parent = turretBase;
    sideArm.position = new Vector3(-3.2, 0.3, 1.0);
    sideArm.rotation.z = 0.15;
    sideArm.material = sandDark;

    // Missile pods on side arm (3 small cylinders)
    for (let i = 0; i < 3; i++) {
      const pod = MeshBuilder.CreateCylinder(`pod_${i}`,
        { height: 1.4, diameter: 0.5, tessellation: 8 }, scene);
      pod.parent = sideArm;
      pod.position = new Vector3(0.6, 0.4, -1.2 + i * 1.2);
      pod.rotation.z = Math.PI / 2;
      const podMat = new StandardMaterial(`podm_${i}`, scene);
      podMat.diffuseColor = new Color3(0.4, 0.38, 0.22);
      pod.material = podMat;
    }

    // Register tank parts as shadow casters
    [hoverSkirt, mainHull, hullCollar, turretBase, turretDome, mainCannon, sideArm]
      .forEach(m => shadows.addShadowCaster(m));

    // Tank AI state
    let tankHealth  = 3;
    let tankAlive   = true;
    let tankFireCD  = 240; // Fires slightly less often than walker
    let hoverTime   = 0;

    // ════════════════════════════════════════════════════════
    // 🚀 APEX-7 STARFIGHTER
    // ════════════════════════════════════════════════════════
    const startPos = new Vector3(
      saved.playerPosition.x, saved.playerPosition.y, saved.playerPosition.z);

    const shipMat = new StandardMaterial("shipMat", scene);
    shipMat.diffuseColor  = new Color3(0.8, 0.82, 1.0);
    shipMat.specularColor = new Color3(0.6, 0.6, 0.9);

    const ship = MeshBuilder.CreateBox("ship", { width:1.0, height:0.5, depth:4.5 }, scene);
    ship.position = startPos.clone(); ship.material = shipMat;

    const nose = MeshBuilder.CreateCylinder("nose",
      { height:1.5, diameterTop:0, diameterBottom:0.7, tessellation:6 }, scene);
    nose.parent = ship; nose.position = new Vector3(0,0,2.8); nose.rotation.x = Math.PI/2; nose.material = shipMat;

    const lWing = MeshBuilder.CreateBox("lWing", { width:3.5, height:0.08, depth:2.0 }, scene);
    lWing.parent = ship; lWing.position = new Vector3(-2.2,0,-0.5); lWing.rotation.y = -0.12; lWing.material = shipMat;
    const rWing = MeshBuilder.CreateBox("rWing", { width:3.5, height:0.08, depth:2.0 }, scene);
    rWing.parent = ship; rWing.position = new Vector3(2.2,0,-0.5); rWing.rotation.y = 0.12; rWing.material = shipMat;

    const engMat = new StandardMaterial("engMat", scene);
    engMat.diffuseColor = new Color3(0.4,0.4,0.5); engMat.emissiveColor = new Color3(0.05,0.05,0.1);
    const lEng = MeshBuilder.CreateCylinder("lEng", { height:1.8, diameter:0.45 }, scene);
    lEng.parent = ship; lEng.position = new Vector3(-3.5,0,-0.8); lEng.rotation.x = Math.PI/2; lEng.material = engMat;
    const rEng = lEng.clone("rEng");
    rEng.parent = ship; rEng.position = new Vector3(3.5,0,-0.8);

    const cockpitMat = new StandardMaterial("ckMat", scene);
    cockpitMat.diffuseColor = new Color3(0.1,0.5,1.0); cockpitMat.emissiveColor = new Color3(0.02,0.12,0.3);
    const cockpit = MeshBuilder.CreateSphere("cockpit", { diameter:0.6, segments:6 }, scene);
    cockpit.parent = ship; cockpit.position = new Vector3(0,0.35,0.8); cockpit.scaling.z = 1.4; cockpit.material = cockpitMat;

    const tailFin = MeshBuilder.CreateBox("tailFin", { width:0.08, height:1.0, depth:1.4 }, scene);
    tailFin.parent = ship; tailFin.position = new Vector3(0,0.6,-1.5); tailFin.material = shipMat;

    [ship,lWing,rWing,lEng,rEng,tailFin].forEach(m => shadows.addShadowCaster(m));

    const forceGlow  = new PointLight("fGlow", Vector3.Zero(), scene);
    forceGlow.diffuse = new Color3(0.3,0.6,1.0); forceGlow.intensity = 1.2; forceGlow.range = 8;
    const engGlow    = new PointLight("eGlow", Vector3.Zero(), scene);
    engGlow.diffuse   = new Color3(0.2,0.5,1.0); engGlow.intensity = 0.7; engGlow.range = 5;

    // ── BOLT POOLS ───────────────────────────────────────────
    // Player bolts now carry a velocity vector — they fly in the direction
    // the ship was FACING when fired, not always straight ahead on Z.
    const playerBolts: { mesh: Mesh; vel: Vector3; dist: number }[] = [];
    const enemyBolts:  { mesh: Mesh; vel: Vector3; dist: number }[] = [];

    const PBOLT_SPEED = 1.2;
    const EBOLT_SPEED = 0.52;

    function firePlayerBolt() {
      const b = MeshBuilder.CreateSphere("pb", { diameter:0.22 }, scene);
      // Stretch bolt along its travel direction
      b.scaling.z = 4;
      b.position = ship.position.clone();
      // Point the bolt mesh in the ship's facing direction
      b.rotation.y = ship.rotation.y;
      const bm = new StandardMaterial("pbm", scene);
      bm.emissiveColor = new Color3(0.2,1.0,0.3); bm.diffuseColor = Color3.Black();
      b.material = bm;
      // Velocity = ship's facing direction × bolt speed
      const vel = new Vector3(
        Math.sin(ship.rotation.y) * PBOLT_SPEED,
        0,
        Math.cos(ship.rotation.y) * PBOLT_SPEED
      );
      playerBolts.push({ mesh:b, vel, dist:0 });
    }

    function fireEnemyBolt(origin: Vector3, color: Color3) {
      const spread = 2.8;
      const target = ship.position.clone().add(new Vector3(
        (Math.random()-.5)*spread, (Math.random()-.5)*spread*.4, (Math.random()-.5)*spread));
      const dir = target.subtract(origin).normalize().scale(EBOLT_SPEED);
      const b = MeshBuilder.CreateSphere("eb", { diameter:0.26 }, scene);
      b.scaling.z = 3.5; b.position = origin.clone();
      const bm = new StandardMaterial("ebm", scene);
      bm.emissiveColor = color; bm.diffuseColor = Color3.Black();
      b.material = bm;
      enemyBolts.push({ mesh:b, vel:dir, dist:0 });
      // Muzzle flash
      const fl = new PointLight("fl", origin.clone(), scene);
      fl.diffuse = color; fl.intensity = 8; fl.range = 12;
      setTimeout(() => fl.dispose(), 80);
    }

    // ── INPUT ─────────────────────────────────────────────────
    const keys: Record<string, boolean> = {};
    let spaceReady = true;

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.key] = true;
      if ((e.key === " " || e.key === "Spacebar") && spaceReady && !gameOver) {
        spaceReady = false;
        if (walkerAlive || tankAlive) firePlayerBolt();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.key] = false;
      if (e.key === " " || e.key === "Spacebar") spaceReady = true;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // ── GAME STATE ────────────────────────────────────────────
    const MOVE_SPEED  = 0.14;
    const TURN_SPEED  = 0.032; // How fast the ship rotates left/right (radians per frame)
    const MIN_HEIGHT  = 1.5;
    const MAX_HEIGHT  = 50;
    let score         = saved.score;
    let playerShields = saved.playerShields ?? 3;
    let gameOver      = false;
    let saveTimer     = 0;
    let bankAngle     = 0;
    let invincible    = 0;
    let frameTime     = 0;

    // ════════════════════════════════════════════════════════
    // 🔄 GAME LOOP
    // ════════════════════════════════════════════════════════
    scene.onBeforeRenderObservable.add(() => {
      if (gameOver) return;
      frameTime += 0.016;

      // ── PLAYER MOVEMENT ──────────────────────────────────
      //
      // RIGHT HAND (Arrow keys):
      //   ↑ / ↓  = fly forward / backward in the direction you're facing
      //   ← / →  = TURN the ship left / right
      //
      // LEFT HAND (WASD):
      //   W / S  = fly UP / DOWN  (altitude)
      //   A / D  = STRAFE left / right (slide sideways without turning)
      //
      let turning = 0;
      let strafing = 0;
      let moved   = false;

      // 🔄 Arrow LEFT/RIGHT — TURN the ship
      if (keys["ArrowLeft"])  { ship.rotation.y -= TURN_SPEED; turning = -1; moved=true; }
      if (keys["ArrowRight"]) { ship.rotation.y += TURN_SPEED; turning =  1; moved=true; }

      // 🚀 Arrow UP/DOWN — fly FORWARD / BACKWARD in facing direction
      const facingX = Math.sin(ship.rotation.y);
      const facingZ = Math.cos(ship.rotation.y);
      if (keys["ArrowUp"]) {
        ship.position.x += facingX * MOVE_SPEED; ship.position.z += facingZ * MOVE_SPEED; moved=true;
      }
      if (keys["ArrowDown"]) {
        ship.position.x -= facingX * MOVE_SPEED; ship.position.z -= facingZ * MOVE_SPEED; moved=true;
      }

      // ✈️ W/S — fly UP and DOWN (altitude)
      if (keys["w"] || keys["W"]) { ship.position.y += MOVE_SPEED; moved=true; }
      if (keys["s"] || keys["S"]) { ship.position.y -= MOVE_SPEED; moved=true; }

      // ↔️ A/D — STRAFE left / right (slide perpendicular to facing — no rotation)
      // strafeX/Z is the direction 90° to the right of where you're facing
      const strafeX =  Math.cos(ship.rotation.y);
      const strafeZ = -Math.sin(ship.rotation.y);
      if (keys["a"] || keys["A"]) {
        ship.position.x -= strafeX * MOVE_SPEED; ship.position.z -= strafeZ * MOVE_SPEED;
        moved=true; strafing = -1;
      }
      if (keys["d"] || keys["D"]) {
        ship.position.x += strafeX * MOVE_SPEED; ship.position.z += strafeZ * MOVE_SPEED;
        moved=true; strafing = 1;
      }

      // Clamp altitude
      ship.position.y = Math.max(MIN_HEIGHT, Math.min(MAX_HEIGHT, ship.position.y));

      // Banking roll — tilts when strafing (feels like a real fighter!)
      const targetBank = strafing === -1 ? 0.45 : strafing === 1 ? -0.45 : 0;
      bankAngle += (targetBank - bankAngle) * 0.12;
      ship.rotation.z = bankAngle;

      // Move ship lights with the ship
      forceGlow.position.copyFrom(ship.position);
      // Engine glow sits behind the ship (opposite of facing direction)
      engGlow.position.set(
        ship.position.x - facingX * 2.5,
        ship.position.y - 0.2,
        ship.position.z - facingZ * 2.5
      );
      engGlow.intensity = 0.5 + Math.random() * 0.4;

      if (invincible > 0) invincible--;

      // ── AUTO-FOLLOW CAMERA ────────────────────────────────
      // Camera always sits BEHIND the ship based on its rotation.
      // When you turn left/right, the camera swings around with you.
      // No mouse ever needed — the camera is your loyal co-pilot!
      const camDist   = 22;
      const camHeight = 8;
      const camPos = new Vector3(
        ship.position.x - facingX * camDist,   // Behind on X
        ship.position.y + camHeight,            // Above
        ship.position.z - facingZ * camDist     // Behind on Z
      );
      camera.position = Vector3.Lerp(camera.position, camPos, 0.07);
      // Look slightly ahead of the ship so you can see what's coming
      camera.setTarget(new Vector3(
        ship.position.x + facingX * 5,
        ship.position.y + 1,
        ship.position.z + facingZ * 5
      ));

      // ── TITAN WALKER AI ──────────────────────────────────
      if (walkerAlive) {
        const dx = ship.position.x - walkerRoot.position.x;
        const dz = ship.position.z - walkerRoot.position.z;
        const dist = Math.sqrt(dx*dx + dz*dz);

        // Walk toward player
        if (dist > 18) {
          walkerRoot.position.x += (dx/dist) * 0.022;
          walkerRoot.position.z += (dz/dist) * 0.022;
        }
        // Turn to face player
        const ta = Math.atan2(dx, dz);
        let da = ta - walkerRoot.rotation.y;
        while (da >  Math.PI) da -= Math.PI*2;
        while (da < -Math.PI) da += Math.PI*2;
        walkerRoot.rotation.y += da * 0.025;

        // Leg walk animation
        walkCycle += 0.055;
        hipPivots.forEach((hip, i) => {
          hip.rotation.x = Math.sin((i===0||i===3) ? walkCycle : walkCycle+Math.PI) * 0.22;
        });
        wBody.position.y = 13 + Math.sin(walkCycle*2) * 0.18;

        // Eye pulse
        wLEL.intensity = 0.6 + Math.sin(walkCycle*3)     * 0.35;
        wREL.intensity = 0.6 + Math.sin(walkCycle*3+0.5) * 0.35;
        wGlow.intensity = 1.5 + Math.random()*0.8;

        // Walker fires red bolts
        wFireCD--;
        if (wFireCD <= 0) {
          fireEnemyBolt(
            new Vector3(walkerRoot.position.x, 13, walkerRoot.position.z + 8),
            new Color3(1, 0.15, 0)
          );
          wFireCD = (dist < 25 ? 100 : 165) + Math.floor(Math.random()*55);
        }
      }

      // ── SENTINEL DROID TANK AI ────────────────────────────
      if (tankAlive) {
        hoverTime += 0.016;

        // Hover bobbing animation (repulsorlift effect)
        const hoverBob = Math.sin(hoverTime * 1.8) * 0.35;
        tankRoot.position.y = hoverBob;
        hoverGlow.intensity = 1.5 + Math.sin(hoverTime * 2.5) * 0.5;

        const tdx = ship.position.x - tankRoot.position.x;
        const tdz = ship.position.z - tankRoot.position.z;
        const tdist = Math.sqrt(tdx*tdx + tdz*tdz);

        // Tank drives toward player (faster than walker — it's a vehicle!)
        if (tdist > 22) {
          tankRoot.position.x += (tdx/tdist) * 0.035;
          tankRoot.position.z += (tdz/tdist) * 0.035;
        }

        // Turret tracks player independently
        // Math.atan2 gives the angle from the tank to the player
        const turretWorldAngle = Math.atan2(tdx, tdz);
        turretBase.rotation.y = turretWorldAngle - tankRoot.rotation.y;

        // Body slowly turns to face player too
        let tda = turretWorldAngle - tankRoot.rotation.y;
        while (tda >  Math.PI) tda -= Math.PI*2;
        while (tda < -Math.PI) tda += Math.PI*2;
        tankRoot.rotation.y += tda * 0.018;

        // Tank fires orange/red bolts (slightly different color from walker)
        tankFireCD--;
        if (tankFireCD <= 0) {
          // Fire from cannon tip (approximated world position)
          const cannonOrigin = new Vector3(
            tankRoot.position.x + Math.sin(turretWorldAngle) * 9,
            7.5,
            tankRoot.position.z + Math.cos(turretWorldAngle) * 9
          );
          fireEnemyBolt(cannonOrigin, new Color3(1, 0.5, 0.0)); // Brighter orange
          tankFireCD = (tdist < 30 ? 120 : 200) + Math.floor(Math.random()*60);
        }
      }

      // ── PLAYER BOLTS vs ENEMIES ───────────────────────────
      for (let i = playerBolts.length-1; i >= 0; i--) {
        const b = playerBolts[i];
        // Move bolt along its stored velocity vector (the direction it was fired)
        b.mesh.position.addInPlace(b.vel);
        b.dist += PBOLT_SPEED;

        // Hit Walker?
        if (walkerAlive) {
          const dx = b.mesh.position.x - walkerRoot.position.x;
          const dz = b.mesh.position.z - walkerRoot.position.z;
          if (Math.sqrt(dx*dx + dz*dz) < 9) {
            b.mesh.dispose(); playerBolts.splice(i,1);
            walkerHealth--;
            onWalkerHealthUpdate?.(walkerHealth);
            (wBody.material as StandardMaterial).emissiveColor = new Color3(0.8,0.05,0.05);
            setTimeout(()=>{ (wBody.material as StandardMaterial).emissiveColor = Color3.Black(); },140);
            score += 100; onScoreUpdate?.(score);

            if (walkerHealth <= 0) {
              walkerAlive = false;
              spawnExplosion(new Vector3(walkerRoot.position.x, 10, walkerRoot.position.z), scene);
              spawnExplosion(new Vector3(walkerRoot.position.x+3, 7, walkerRoot.position.z-2), scene);
              walkerRoot.getChildMeshes().forEach(m => m.dispose());
              walkerRoot.dispose();
              wGlow.dispose(); wLEL.dispose(); wREL.dispose();
              score += 500; onScoreUpdate?.(score);
              if (!tankAlive) { onMissionUpdate?.("complete"); onMissionComplete?.(); }
            }
            continue;
          }
        }

        // Hit Tank?
        if (tankAlive) {
          const dx = b.mesh.position.x - tankRoot.position.x;
          const dz = b.mesh.position.z - tankRoot.position.z;
          if (Math.sqrt(dx*dx + dz*dz) < 8) {
            b.mesh.dispose(); playerBolts.splice(i,1);
            tankHealth--;
            onTankHealthUpdate?.(tankHealth);
            (mainHull.material as StandardMaterial).emissiveColor = new Color3(0.8,0.4,0.0);
            setTimeout(()=>{ (mainHull.material as StandardMaterial).emissiveColor = Color3.Black(); },140);
            score += 200; onScoreUpdate?.(score);

            if (tankHealth <= 0) {
              tankAlive = false;
              spawnExplosion(new Vector3(tankRoot.position.x, 5, tankRoot.position.z), scene);
              tankRoot.getChildMeshes().forEach(m => m.dispose());
              tankRoot.dispose(); hoverGlow.dispose();
              score += 300; onScoreUpdate?.(score);
              if (!walkerAlive) { onMissionUpdate?.("complete"); onMissionComplete?.(); }
            }
            continue;
          }
        }

        if (b.dist > 90) { b.mesh.dispose(); playerBolts.splice(i,1); }
      }

      // ── ENEMY BOLTS vs PLAYER ─────────────────────────────
      for (let i = enemyBolts.length-1; i >= 0; i--) {
        const b = enemyBolts[i];
        b.mesh.position.addInPlace(b.vel);
        b.dist += EBOLT_SPEED;

        if (invincible === 0) {
          const dx = b.mesh.position.x - ship.position.x;
          const dy = b.mesh.position.y - ship.position.y;
          const dz = b.mesh.position.z - ship.position.z;
          if (Math.sqrt(dx*dx + dy*dy + dz*dz) < 2.8) {
            b.mesh.dispose(); enemyBolts.splice(i,1);
            playerShields--; invincible = 90;
            onShieldUpdate?.(playerShields); onPlayerHit?.();
            shipMat.emissiveColor = new Color3(0.9,0.1,0.1);
            setTimeout(()=>{ shipMat.emissiveColor = Color3.Black(); },200);

            if (playerShields <= 0) {
              gameOver = true; onGameOver?.();
              spawnExplosion(ship.position.clone(), scene);
              ship.getChildMeshes().forEach(m=>m.dispose()); ship.dispose();
              gs = { ...gs, score, playerShields:0, playerPosition:{x:0,y:1.5,z:0} };
              saveGameState(gs);
            }
            continue;
          }
        }
        if (b.dist > 95) { b.mesh.dispose(); enemyBolts.splice(i,1); }
      }

      // ── AUTO-SAVE ─────────────────────────────────────────
      if (moved) {
        saveTimer++;
        if (saveTimer >= 180) {
          saveTimer = 0;
          gs = { ...gs, score, walkerHealth, playerShields,
            playerPosition:{ x:ship.position.x, y:ship.position.y, z:ship.position.z } };
          saveGameState(gs);
        }
      }
    });

    // ── RENDER LOOP ───────────────────────────────────────────
    engine.runRenderLoop(() => scene.render());
    const onResize = () => engine.resize();
    window.addEventListener("resize", onResize);

    // ── CLEANUP ───────────────────────────────────────────────
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup",   onKeyUp);
      window.removeEventListener("resize",  onResize);
      engine.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ width:"100%", height:"100vh", display:"block", touchAction:"none" }}
    />
  );
}
