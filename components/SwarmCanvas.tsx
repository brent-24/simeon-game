"use client";

import { useEffect, useRef } from "react";
import {
  Engine, Scene, UniversalCamera,
  Vector3, Color3, Color4,
  HemisphericLight, DirectionalLight,
  MeshBuilder, StandardMaterial,
  PointLight, Mesh, ShadowGenerator,
} from "@babylonjs/core";

interface Droid {
  root: Mesh;
  alive: boolean;
  vel: Vector3;
}

interface SwarmCanvasProps {
  onScoreUpdate?:      (score: number) => void;
  onSwarmCountUpdate?: (alive: number) => void;
  onShipHealthUpdate?: (health: number) => void;
  onMissionComplete?:  () => void;
  onGameOver?:         () => void;
  onPlayerHit?:        () => void;
}

function spawnExplosion(pos: Vector3, scene: Scene, count = 20) {
  for (let i = 0; i < count; i++) {
    const s = MeshBuilder.CreateSphere(`xp_${Date.now()}_${i}`,
      { diameter: 0.15 + Math.random() * 0.4 }, scene);
    s.position = pos.clone().add(new Vector3(
      (Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3));
    const m = new StandardMaterial(`xm_${Date.now()}_${i}`, scene);
    m.emissiveColor = new Color3(1, 0.3 + Math.random() * 0.5, 0);
    m.diffuseColor  = Color3.Black();
    s.material = m;
    const vel = new Vector3(
      (Math.random() - 0.5) * 0.28, Math.random() * 0.22, (Math.random() - 0.5) * 0.28);
    let f = 0;
    const obs = scene.onBeforeRenderObservable.add(() => {
      s.position.addInPlace(vel); vel.y -= 0.009;
      s.scaling.scaleInPlace(0.963); f++;
      if (f > 50) { s.dispose(); scene.onBeforeRenderObservable.remove(obs); }
    });
  }
}

export default function SwarmCanvas({
  onScoreUpdate, onSwarmCountUpdate, onShipHealthUpdate,
  onMissionComplete, onGameOver, onPlayerHit,
}: SwarmCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
    const scene  = new Scene(engine);
    scene.clearColor = new Color4(0.01, 0.01, 0.07, 1);

    const camera = new UniversalCamera("cam", new Vector3(0, 14, -22), scene);
    camera.setTarget(new Vector3(0, 2, 10));
    camera.detachControl();

    // ── LIGHTS ──────────────────────────────────────────────────
    const amb = new HemisphericLight("amb", new Vector3(0, 1, 0), scene);
    amb.intensity = 0.4; amb.diffuse = new Color3(0.6, 0.7, 1.0);

    const sun = new DirectionalLight("sun", new Vector3(-1, -2.5, -1), scene);
    sun.intensity = 1.2; sun.diffuse = new Color3(1, 0.92, 0.74);
    sun.position  = new Vector3(40, 60, 40);

    const shadows = new ShadowGenerator(1024, sun);
    shadows.useBlurExponentialShadowMap = true;

    // ── GROUND & STARS ───────────────────────────────────────────
    const ground = MeshBuilder.CreateGround("ground", { width: 260, height: 260 }, scene);
    const gm = new StandardMaterial("gm", scene);
    gm.diffuseColor = new Color3(0.1, 0.27, 0.11); gm.specularColor = Color3.Black();
    ground.material = gm; ground.receiveShadows = true;

    for (let i = 0; i < 380; i++) {
      const star = MeshBuilder.CreateSphere(`st_${i}`, { diameter: 0.05 + Math.random() * 0.1 }, scene);
      star.position = new Vector3(
        (Math.random() - 0.5) * 440, 30 + Math.random() * 160, (Math.random() - 0.5) * 440);
      const sm = new StandardMaterial(`sm_${i}`, scene);
      sm.emissiveColor = new Color3(0.9 + Math.random() * 0.1, 0.85 + Math.random() * 0.1, 1);
      star.material = sm;
    }

    // ── DROID SHARED MATERIALS ───────────────────────────────────
    const dBodyMat = new StandardMaterial("dBodyMat", scene);
    dBodyMat.diffuseColor = new Color3(0.62, 0.62, 0.70);
    dBodyMat.specularColor = new Color3(0.45, 0.45, 0.55);

    const dHeadMat = new StandardMaterial("dHeadMat", scene);
    dHeadMat.diffuseColor = new Color3(0.48, 0.48, 0.56);

    const dArmMat = new StandardMaterial("dArmMat", scene);
    dArmMat.diffuseColor = new Color3(0.52, 0.52, 0.60);

    const dEyeMat = new StandardMaterial("dEyeMat", scene);
    dEyeMat.emissiveColor = new Color3(0.9, 0.7, 0.1);

    const dCannonMat = new StandardMaterial("dCannonMat", scene);
    dCannonMat.diffuseColor = new Color3(0.28, 0.28, 0.32);

    // ── DROID FACTORY ────────────────────────────────────────────
    const DROID_COUNT = 50;
    const droids: Droid[] = [];

    function makeDroid(index: number): Droid {
      const root = new Mesh(`dr_${index}`, scene);

      if (index === 0) {
        root.position.set(0, 0, 0);
      } else {
        // Place in concentric rings of 8, rotated per ring
        const ring       = Math.ceil(index / 8);
        const posInRing  = (index - 1) % 8;
        const angle      = (posInRing / 8) * Math.PI * 2 + ring * 0.3;
        const r          = ring * 3.5 + 1;
        root.position.set(Math.sin(angle) * r, 0, Math.cos(angle) * r);
      }

      const body = MeshBuilder.CreateBox(`db_${index}`, { width: 0.75, height: 1.3, depth: 0.55 }, scene);
      body.parent = root; body.position.y = 0.65; body.material = dBodyMat;
      shadows.addShadowCaster(body);

      const head = MeshBuilder.CreateBox(`dh_${index}`, { width: 0.6, height: 0.5, depth: 0.5 }, scene);
      head.parent = root; head.position.y = 1.55; head.material = dHeadMat;
      shadows.addShadowCaster(head);

      const eyeL = MeshBuilder.CreateSphere(`del_${index}`, { diameter: 0.11 }, scene);
      eyeL.parent = head; eyeL.position.set(-0.14, 0.04, 0.27); eyeL.material = dEyeMat;
      const eyeR = eyeL.clone(`der_${index}`);
      eyeR.parent = head; eyeR.position.set(0.14, 0.04, 0.27);

      const armL = MeshBuilder.CreateBox(`dal_${index}`, { width: 0.18, height: 0.72, depth: 0.18 }, scene);
      armL.parent = root; armL.position.set(-0.5, 0.65, 0); armL.rotation.z = 0.28; armL.material = dArmMat;
      const armR = armL.clone(`dar_${index}`);
      armR.parent = root; armR.position.set(0.5, 0.65, 0); armR.rotation.z = -0.28;

      // Cannon angled upward to fire into the sky
      const cannon = MeshBuilder.CreateCylinder(`dc_${index}`,
        { height: 0.65, diameter: 0.11, tessellation: 6 }, scene);
      cannon.parent = root;
      cannon.position.set(0.58, 0.72, 0.3);
      cannon.rotation.x = -0.55;
      cannon.material = dCannonMat;

      return { root, alive: true, vel: new Vector3(0, 0, 0) };
    }

    for (let i = 0; i < DROID_COUNT; i++) droids.push(makeDroid(i));

    // Leader beacon — glowing orb that floats above the current leader droid
    const beacon = MeshBuilder.CreateSphere("beacon", { diameter: 0.32 }, scene);
    const beaconMat = new StandardMaterial("beaconMat", scene);
    beaconMat.emissiveColor = new Color3(1, 0.88, 0.1);
    beaconMat.diffuseColor  = Color3.Black();
    beacon.material = beaconMat;

    const beaconLight = new PointLight("beaconL", Vector3.Zero(), scene);
    beaconLight.diffuse = new Color3(1, 0.88, 0.1); beaconLight.intensity = 1.4; beaconLight.range = 7;

    // ════════════════════════════════════════════════════════════
    // 🚀 APEX-7 STARFIGHTER  (AI-controlled enemy)
    // ════════════════════════════════════════════════════════════
    const shipMat = new StandardMaterial("shipMat", scene);
    shipMat.diffuseColor  = new Color3(0.8, 0.82, 1.0);
    shipMat.specularColor = new Color3(0.6, 0.6,  0.9);

    const ship = MeshBuilder.CreateBox("ship", { width: 1.0, height: 0.5, depth: 4.5 }, scene);
    ship.position.set(0, 30, 35); ship.material = shipMat;

    const nose = MeshBuilder.CreateCylinder("nose",
      { height: 1.5, diameterTop: 0, diameterBottom: 0.7, tessellation: 6 }, scene);
    nose.parent = ship; nose.position.set(0, 0, 2.8); nose.rotation.x = Math.PI / 2; nose.material = shipMat;

    const lWing = MeshBuilder.CreateBox("lWing", { width: 3.5, height: 0.08, depth: 2.0 }, scene);
    lWing.parent = ship; lWing.position.set(-2.2, 0, -0.5); lWing.rotation.y = -0.12; lWing.material = shipMat;
    const rWing = lWing.clone("rWing");
    rWing.parent = ship; rWing.position.set(2.2, 0, -0.5); rWing.rotation.y = 0.12;

    const engMat = new StandardMaterial("engMat", scene);
    engMat.diffuseColor  = new Color3(0.4, 0.4, 0.5);
    engMat.emissiveColor = new Color3(0.05, 0.05, 0.12);
    const lEng = MeshBuilder.CreateCylinder("lEng", { height: 1.8, diameter: 0.45 }, scene);
    lEng.parent = ship; lEng.position.set(-3.5, 0, -0.8); lEng.rotation.x = Math.PI / 2; lEng.material = engMat;
    const rEng = lEng.clone("rEng");
    rEng.parent = ship; rEng.position.set(3.5, 0, -0.8);

    const cockpitMat = new StandardMaterial("ckMat", scene);
    cockpitMat.diffuseColor  = new Color3(0.1, 0.5, 1.0);
    cockpitMat.emissiveColor = new Color3(0.02, 0.12, 0.3);
    const cockpit = MeshBuilder.CreateSphere("cockpit", { diameter: 0.6, segments: 6 }, scene);
    cockpit.parent = ship; cockpit.position.set(0, 0.35, 0.8); cockpit.scaling.z = 1.4; cockpit.material = cockpitMat;

    const tailFin = MeshBuilder.CreateBox("tailFin", { width: 0.08, height: 1.0, depth: 1.4 }, scene);
    tailFin.parent = ship; tailFin.position.set(0, 0.6, -1.5); tailFin.material = shipMat;

    [ship, lWing, rWing, lEng, rEng, tailFin].forEach(m => shadows.addShadowCaster(m));

    const engGlow = new PointLight("eGlow", Vector3.Zero(), scene);
    engGlow.diffuse = new Color3(0.2, 0.5, 1.0); engGlow.intensity = 0.8; engGlow.range = 6;

    // ── SHIP AI STATE ────────────────────────────────────────────
    let shipHealth      = 5;
    let shipAlive       = true;
    type ShipMode = "cruise" | "dive" | "evade";
    let shipMode: ShipMode = "cruise";
    let shipWaypoint    = new Vector3(35, 28, 35);
    let shipFireCD      = 220;
    let shipDiveCooldown = 300;
    let shipEvasionTimer = 0;
    let shipDiveTarget: Vector3 | null = null;
    let shipBankAngle   = 0;
    const SHIP_SPEED    = 0.24;
    const SHIP_TURN     = 0.038;

    function pickCruiseWaypoint() {
      const a = Math.random() * Math.PI * 2;
      const r = 28 + Math.random() * 28;
      shipWaypoint = new Vector3(Math.sin(a) * r, 22 + Math.random() * 14, Math.cos(a) * r);
    }

    // ── BOLT POOLS ───────────────────────────────────────────────
    const droidBolts: { mesh: Mesh; vel: Vector3; dist: number }[] = [];
    const shipBolts:  { mesh: Mesh; vel: Vector3; dist: number }[] = [];
    const DBOLT_SPEED = 0.72;
    const SBOLT_SPEED = 0.62;

    function fireDroidVolley() {
      droids.forEach(d => {
        if (!d.alive) return;
        const origin = d.root.position.clone().add(new Vector3(0, 1.8, 0));
        const spread  = 1.8;
        const aimAt   = ship.position.clone().add(new Vector3(
          (Math.random() - 0.5) * spread, 0, (Math.random() - 0.5) * spread));
        const dir = aimAt.subtract(origin).normalize().scale(DBOLT_SPEED);
        const b   = MeshBuilder.CreateSphere("dpb", { diameter: 0.22 }, scene);
        b.scaling.z = 3.2; b.position = origin.clone();
        const bm = new StandardMaterial("dpbm", scene);
        bm.emissiveColor = new Color3(0.2, 1.0, 0.3); bm.diffuseColor = Color3.Black();
        b.material = bm;
        droidBolts.push({ mesh: b, vel: dir, dist: 0 });
      });
    }

    function fireShipBolt() {
      const living = droids.filter(d => d.alive);
      if (!living.length) return;
      const target = living[Math.floor(Math.random() * living.length)];
      const spread  = 2.5;
      const aimAt   = target.root.position.clone().add(new Vector3(
        (Math.random() - 0.5) * spread, 0.8, (Math.random() - 0.5) * spread));
      const origin  = ship.position.clone().add(
        new Vector3(Math.sin(ship.rotation.y) * 2.5, -0.2, Math.cos(ship.rotation.y) * 2.5));
      const dir     = aimAt.subtract(origin).normalize().scale(SBOLT_SPEED);
      const b       = MeshBuilder.CreateSphere("spb", { diameter: 0.24 }, scene);
      b.scaling.z   = 3.5; b.position = origin.clone();
      const bm      = new StandardMaterial("spbm", scene);
      bm.emissiveColor = new Color3(0.2, 0.6, 1.0); bm.diffuseColor = Color3.Black();
      b.material = bm;
      shipBolts.push({ mesh: b, vel: dir, dist: 0 });
      const fl = new PointLight(`sfl_${Date.now()}`, origin.clone(), scene);
      fl.diffuse = new Color3(0.2, 0.6, 1.0); fl.intensity = 9; fl.range = 14;
      setTimeout(() => fl.dispose(), 75);
    }

    // ── INPUT ─────────────────────────────────────────────────────
    const keys: Record<string, boolean> = {};
    let spaceReady = true;
    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.key] = true;
      if ((e.key === " " || e.key === "Spacebar") && spaceReady && !gameOver && shipAlive) {
        spaceReady = false;
        fireDroidVolley();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.key] = false;
      if (e.key === " " || e.key === "Spacebar") spaceReady = true;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup",   onKeyUp);

    // ── GAME STATE ───────────────────────────────────────────────
    const LEADER_SPEED  = 0.12;
    const LEADER_TURN   = 0.033;
    let score           = 0;
    let gameOver        = false;
    let aliveDroids     = DROID_COUNT;
    let leaderIndex     = 0;
    let frameTime       = 0;

    // Flocking weights
    const SEP_R = 3.5,  COH_R = 18, ALI_R = 12;
    const SEP_W = 1.9,  COH_W = 0.11, ALI_W = 0.09, LEAD_W = 0.55;
    const MAX_SPD = 0.095, DAMP = 0.87;

    // ════════════════════════════════════════════════════════════
    // 🔄 GAME LOOP
    // ════════════════════════════════════════════════════════════
    scene.onBeforeRenderObservable.add(() => {
      if (gameOver) return;
      frameTime += 0.016;

      // Promote the lowest alive droid as leader
      while (leaderIndex < DROID_COUNT && !droids[leaderIndex].alive) leaderIndex++;
      const leader = leaderIndex < DROID_COUNT ? droids[leaderIndex] : null;

      // ── LEADER MOVEMENT ──────────────────────────────────────
      if (leader) {
        if (keys["ArrowLeft"])  leader.root.rotation.y -= LEADER_TURN;
        if (keys["ArrowRight"]) leader.root.rotation.y += LEADER_TURN;

        const fx = Math.sin(leader.root.rotation.y);
        const fz = Math.cos(leader.root.rotation.y);
        if (keys["ArrowUp"])   { leader.root.position.x += fx * LEADER_SPEED; leader.root.position.z += fz * LEADER_SPEED; }
        if (keys["ArrowDown"]) { leader.root.position.x -= fx * LEADER_SPEED; leader.root.position.z -= fz * LEADER_SPEED; }

        const sx =  Math.cos(leader.root.rotation.y);
        const sz = -Math.sin(leader.root.rotation.y);
        if (keys["a"] || keys["A"]) { leader.root.position.x -= sx * LEADER_SPEED; leader.root.position.z -= sz * LEADER_SPEED; }
        if (keys["d"] || keys["D"]) { leader.root.position.x += sx * LEADER_SPEED; leader.root.position.z += sz * LEADER_SPEED; }

        leader.root.position.y = Math.sin(frameTime * 3 + leaderIndex * 0.5) * 0.04;

        // ── LEADER BEACON ──
        beacon.isVisible = true;
        beacon.position.set(
          leader.root.position.x,
          leader.root.position.y + 2.5 + Math.sin(frameTime * 5) * 0.12,
          leader.root.position.z,
        );
        beaconLight.position.copyFrom(beacon.position);
        beaconLight.intensity = 1.1 + Math.sin(frameTime * 4) * 0.4;

        // ── CAMERA — behind and above leader ──
        const camDist = 20, camH = 11;
        const camPos  = new Vector3(
          leader.root.position.x - fx * camDist,
          camH,
          leader.root.position.z - fz * camDist,
        );
        camera.position = Vector3.Lerp(camera.position, camPos, 0.07);
        camera.setTarget(new Vector3(
          leader.root.position.x + fx * 6,
          2,
          leader.root.position.z + fz * 6,
        ));
      } else {
        beacon.isVisible = false;
      }

      // ════════════════════════════════════════════════════════
      // 🤖 FLOCKING  (followers only — leader excluded)
      //
      //  Each follower blends four steering forces per frame:
      //    Separation  — push away from nearby droids (avoids clumping)
      //    Cohesion    — steer toward the group's centre of mass
      //    Alignment   — match the average velocity of neighbours
      //    Leader pull — drift toward wherever the leader droid is
      // ════════════════════════════════════════════════════════
      const leaderPos = leader ? leader.root.position : Vector3.Zero();

      for (let i = 0; i < DROID_COUNT; i++) {
        if (i === leaderIndex) continue;
        const d = droids[i];
        if (!d.alive) continue;

        let sep = Vector3.Zero(), coh = Vector3.Zero(), ali = Vector3.Zero();
        let cohN = 0, aliN = 0;

        for (let j = 0; j < DROID_COUNT; j++) {
          if (i === j || !droids[j].alive) continue;
          const o    = droids[j];
          const diff = d.root.position.subtract(o.root.position);
          const dist = diff.length();

          if (dist < SEP_R && dist > 0.001) sep.addInPlace(diff.normalize().scale(1.0 / dist));
          if (dist < COH_R) { coh.addInPlace(o.root.position); cohN++; }
          if (dist < ALI_R) { ali.addInPlace(o.vel); aliN++; }
        }

        if (cohN > 0) {
          coh.scaleInPlace(1 / cohN).subtractInPlace(d.root.position);
          const cohLen = coh.length();
          if (cohLen > 0.001) coh.scaleInPlace(1 / cohLen);
        }
        if (aliN > 0) ali.scaleInPlace(1 / aliN);

        const toLeader = leaderPos.subtract(d.root.position);
        const pull     = toLeader.length() > 1.5 ? toLeader.normalize() : Vector3.Zero();

        d.vel.addInPlace(sep.scale(SEP_W))
             .addInPlace(coh.scale(COH_W))
             .addInPlace(ali.scale(ALI_W))
             .addInPlace(pull.scale(LEAD_W));

        d.vel.scaleInPlace(DAMP);
        const spd = d.vel.length();
        if (spd > MAX_SPD) d.vel.scaleInPlace(MAX_SPD / spd);

        d.root.position.addInPlace(d.vel);
        d.root.position.y = Math.sin(frameTime * 2.2 + i * 0.38) * 0.05;

        // Face direction of travel
        if (spd > 0.004) {
          const ta = Math.atan2(d.vel.x, d.vel.z);
          let da   = ta - d.root.rotation.y;
          while (da >  Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          d.root.rotation.y += da * 0.1;
        }
      }

      // ════════════════════════════════════════════════════════
      // 🚀 STARFIGHTER AI
      //
      //  Three states:
      //    cruise — patrols at high altitude between random waypoints
      //    dive   — swoops toward swarm, strafes with bolts, then pulls up
      //    evade  — boosts away + climbs after taking a hit
      // ════════════════════════════════════════════════════════
      if (shipAlive) {
        const sfx = Math.sin(ship.rotation.y);
        const sfz = Math.cos(ship.rotation.y);
        engGlow.position.set(ship.position.x - sfx * 3, ship.position.y, ship.position.z - sfz * 3);
        engGlow.intensity = 0.5 + Math.random() * 0.45;

        if (shipDiveCooldown > 0) shipDiveCooldown--;
        if (shipEvasionTimer > 0) shipEvasionTimer--;

        if (shipMode === "evade") {
          const evadeAng  = ship.rotation.y + Math.PI;
          ship.rotation.y += (evadeAng - ship.rotation.y) * 0.04;
          ship.position.x += Math.sin(ship.rotation.y) * SHIP_SPEED * 1.5;
          ship.position.z += Math.cos(ship.rotation.y) * SHIP_SPEED * 1.5;
          ship.position.y += (36 - ship.position.y) * 0.06;
          if (shipEvasionTimer <= 0) { shipMode = "cruise"; pickCruiseWaypoint(); }

        } else if (shipMode === "dive") {
          if (!shipDiveTarget) {
            const living = droids.filter(d => d.alive);
            if (living.length) {
              const t = living[Math.floor(Math.random() * living.length)];
              shipDiveTarget = t.root.position.clone().add(
                new Vector3((Math.random() - 0.5) * 14, 5, (Math.random() - 0.5) * 14));
            } else {
              shipMode = "cruise"; shipDiveTarget = null;
            }
          }
          if (shipDiveTarget) {
            const toD  = shipDiveTarget.subtract(ship.position);
            const dDist = toD.length();
            const dAng  = Math.atan2(toD.x, toD.z);
            let da      = dAng - ship.rotation.y;
            while (da >  Math.PI) da -= Math.PI * 2;
            while (da < -Math.PI) da += Math.PI * 2;
            ship.rotation.y += da * SHIP_TURN * 1.6;
            ship.position.x += Math.sin(ship.rotation.y) * SHIP_SPEED * 1.25;
            ship.position.z += Math.cos(ship.rotation.y) * SHIP_SPEED * 1.25;
            ship.position.y += (shipDiveTarget.y - ship.position.y) * 0.045;

            if (ship.position.y < 20) {
              shipFireCD--;
              if (shipFireCD <= 0) {
                fireShipBolt();
                shipFireCD = 30 + Math.floor(Math.random() * 25);
              }
            }

            if (dDist < 6 || ship.position.y < 3) {
              shipMode = "cruise"; shipDiveTarget = null;
              shipDiveCooldown = 180 + Math.floor(Math.random() * 180);
              pickCruiseWaypoint();
            }
          }

        } else {
          // cruise
          const toWP   = shipWaypoint.subtract(ship.position);
          const wpDist = toWP.length();
          const wpAng  = Math.atan2(toWP.x, toWP.z);
          let da       = wpAng - ship.rotation.y;
          while (da >  Math.PI) da -= Math.PI * 2;
          while (da < -Math.PI) da += Math.PI * 2;
          const turnDelta  = da * SHIP_TURN;
          ship.rotation.y += turnDelta;
          ship.position.x += Math.sin(ship.rotation.y) * SHIP_SPEED;
          ship.position.z += Math.cos(ship.rotation.y) * SHIP_SPEED;
          ship.position.y += (shipWaypoint.y - ship.position.y) * 0.018;

          // Banking roll into turns
          shipBankAngle += (-turnDelta * 10 - shipBankAngle) * 0.08;
          ship.rotation.z = shipBankAngle;

          if (wpDist < 8) pickCruiseWaypoint();

          if (shipDiveCooldown <= 0 && Math.random() < 0.0045) {
            shipMode = "dive"; shipDiveTarget = null; shipFireCD = 100;
          }
        }
      }

      // ── DROID BOLTS vs SHIP ───────────────────────────────────
      for (let i = droidBolts.length - 1; i >= 0; i--) {
        const b = droidBolts[i];
        b.mesh.position.addInPlace(b.vel);
        b.dist += DBOLT_SPEED;

        if (shipAlive) {
          const dx = b.mesh.position.x - ship.position.x;
          const dy = b.mesh.position.y - ship.position.y;
          const dz = b.mesh.position.z - ship.position.z;
          if (Math.sqrt(dx*dx + dy*dy + dz*dz) < 4.5) {
            b.mesh.dispose(); droidBolts.splice(i, 1);
            shipHealth--;
            onShipHealthUpdate?.(shipHealth);
            shipMat.emissiveColor = new Color3(0.85, 0.1, 0.1);
            setTimeout(() => { shipMat.emissiveColor = Color3.Black(); }, 130);
            score += 200; onScoreUpdate?.(score);
            shipMode = "evade"; shipEvasionTimer = 110;

            if (shipHealth <= 0) {
              shipAlive = false;
              spawnExplosion(ship.position.clone(), scene, 40);
              spawnExplosion(ship.position.clone().add(new Vector3(3, -1, 2)), scene, 24);
              ship.getChildMeshes().forEach(m => m.dispose()); ship.dispose();
              engGlow.dispose();
              score += 1000; onScoreUpdate?.(score);
              onMissionComplete?.();
            }
            continue;
          }
        }
        if (b.dist > 120) { b.mesh.dispose(); droidBolts.splice(i, 1); }
      }

      // ── SHIP BOLTS vs DROIDS ──────────────────────────────────
      for (let i = shipBolts.length - 1; i >= 0; i--) {
        const b = shipBolts[i];
        b.mesh.position.addInPlace(b.vel);
        b.dist += SBOLT_SPEED;

        let hit = false;
        for (let j = 0; j < DROID_COUNT; j++) {
          const d = droids[j];
          if (!d.alive) continue;
          const dx = b.mesh.position.x - d.root.position.x;
          const dy = b.mesh.position.y - (d.root.position.y + 1.0);
          const dz = b.mesh.position.z - d.root.position.z;
          if (Math.sqrt(dx*dx + dy*dy + dz*dz) < 1.4) {
            b.mesh.dispose(); shipBolts.splice(i, 1);
            d.alive = false;
            spawnExplosion(d.root.position.clone().add(new Vector3(0, 1, 0)), scene, 16);
            d.root.getChildMeshes().forEach(m => m.dispose());
            d.root.dispose();
            aliveDroids--;
            onSwarmCountUpdate?.(aliveDroids);
            onPlayerHit?.();
            if (aliveDroids <= 0) { gameOver = true; onGameOver?.(); }
            hit = true;
            break;
          }
        }
        if (!hit && b.dist > 100) { b.mesh.dispose(); shipBolts.splice(i, 1); }
      }
    });

    engine.runRenderLoop(() => scene.render());
    const onResize = () => engine.resize();
    window.addEventListener("resize", onResize);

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
      style={{ width: "100%", height: "100vh", display: "block", touchAction: "none" }}
    />
  );
}
