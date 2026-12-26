import React, {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {useCurrentFrame, useVideoConfig, interpolate, Easing, staticFile, delayRender, continueRender} from 'remotion';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Locomotive, Car} from './Train';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';

// ---------- canvas textures ----------
function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d')!; draw(ctx);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
const locoSideTex = () => canvasTex(2048, 512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#f4f6f8'); g.addColorStop(0.7, '#d9dee3'); g.addColorStop(1, '#b9c0c7');
  c.fillStyle = g; c.fillRect(0, 0, 2048, 512);
  c.fillStyle = '#2b2f36'; c.fillRect(0, 0, 2048, 46); // roof band
  // grilles
  c.fillStyle = '#3a4048';
  for (let i = 0; i < 3; i++) c.fillRect(180 + i * 330, 90, 290, 190);
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 3;
  for (let x = 190; x < 1150; x += 26) { c.beginPath(); c.moveTo(x, 92); c.lineTo(x, 278); c.stroke(); }
  // orange KAI stripe sweeping up at cab end
  c.fillStyle = '#f26522';
  c.beginPath(); c.moveTo(0, 360); c.lineTo(1500, 360); c.lineTo(2048, 250); c.lineTo(2048, 360); c.lineTo(2048, 430); c.lineTo(0, 430); c.closePath(); c.fill();
  c.fillStyle = '#1b4f9c'; c.fillRect(0, 430, 2048, 22);
  // KAI wordmark-ish
  c.fillStyle = '#1b4f9c'; c.font = 'italic 900 120px Arial'; c.fillText('KAI', 1240, 240);
  c.fillStyle = '#f26522'; c.beginPath(); c.moveTo(1240, 262); c.lineTo(1560, 262); c.lineTo(1500, 292); c.lineTo(1240, 292); c.closePath(); c.fill();
  c.fillStyle = '#22262c'; c.font = '700 54px Arial';
  c.fillText('CC 206 13 63', 90, 350);
  c.font = '600 40px Arial'; c.fillText('DEPO INDUK YK', 1250, 345);
  // panel lines + rivets
  c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 2;
  for (let x = 120; x < 2048; x += 240) { c.beginPath(); c.moveTo(x, 50); c.lineTo(x, 452); c.stroke(); }
});
const carSideTex = (label: string) => canvasTex(2048, 512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#eef1f4'); g.addColorStop(0.5, '#cfd6dc'); g.addColorStop(1, '#aeb7bf');
  c.fillStyle = g; c.fillRect(0, 0, 2048, 512);
  c.strokeStyle = 'rgba(255,255,255,0.35)';
  for (let y = 60; y < 512; y += 18) { c.beginPath(); c.moveTo(0, y); c.lineTo(2048, y); c.stroke(); }
  // windows
  for (let i = 0; i < 9; i++) {
    const x = 130 + i * 205;
    const wg = c.createLinearGradient(x, 110, x + 150, 260);
    wg.addColorStop(0, '#7fb2d9'); wg.addColorStop(0.5, '#274b66'); wg.addColorStop(1, '#16283a');
    c.fillStyle = wg;
    c.beginPath(); (c as any).roundRect(x, 110, 150, 140, 26); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)';
    c.beginPath(); c.moveTo(x + 18, 250); c.lineTo(x + 78, 110); c.lineTo(x + 112, 110); c.lineTo(x + 52, 250); c.closePath(); c.fill();
  }
  c.fillStyle = '#1b4f9c'; c.fillRect(0, 330, 2048, 58);
  c.fillStyle = '#f26522'; c.fillRect(0, 388, 2048, 20);
  c.fillStyle = '#1b4f9c'; c.font = 'italic 900 64px Arial'; c.fillText('KAI', 60, 90);
  c.fillStyle = '#22262c'; c.font = '700 46px Arial'; c.fillText(label, 1560, 90);
});
const signTex = (text: string, bg = '#123a6d', fg = '#ffffff') => canvasTex(1024, 192, (c) => {
  c.fillStyle = bg; c.fillRect(0, 0, 1024, 192);
  c.strokeStyle = fg; c.lineWidth = 8; c.strokeRect(14, 14, 996, 164);
  c.fillStyle = fg; c.font = '900 84px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 512, 100);
});
const coinTex = () => canvasTex(512, 512, (c) => {
  const g = c.createRadialGradient(200, 180, 40, 256, 256, 260);
  g.addColorStop(0, '#ffe98a'); g.addColorStop(0.7, '#f5c542'); g.addColorStop(1, '#d99a16');
  c.fillStyle = g; c.beginPath(); c.arc(256, 256, 250, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#b97e0e'; c.lineWidth = 14; c.beginPath(); c.arc(256, 256, 222, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#8a5c06'; c.font = '900 170px Arial'; c.textAlign = 'center';
  c.fillText('500', 256, 300);
  c.font = '700 52px Arial'; c.fillText('RUPIAH', 256, 385);
});
const masinisTex = () => canvasTex(512, 512, (c) => {
  c.clearRect(0, 0, 512, 512);
  const ink = '#26221f';
  // waving arm
  c.strokeStyle = ink; c.lineWidth = 40; c.lineCap = 'round';
  c.beginPath(); c.moveTo(330, 350); c.lineTo(438, 215); c.stroke();
  c.strokeStyle = '#ffd9b3'; c.lineWidth = 30;
  c.beginPath(); c.moveTo(330, 350); c.lineTo(438, 215); c.stroke();
  c.fillStyle = '#ffd9b3'; c.beginPath(); c.arc(445, 205, 34, 0, Math.PI * 2); c.fill();
  c.strokeStyle = ink; c.lineWidth = 6; c.stroke();
  // body uniform navy + orange vest
  c.fillStyle = '#1d3a6e'; c.beginPath(); (c as any).roundRect(168, 310, 176, 190, 60); c.fill();
  c.strokeStyle = ink; c.lineWidth = 8; c.stroke();
  c.fillStyle = '#f26522'; c.beginPath(); (c as any).roundRect(205, 310, 102, 190, 30); c.fill();
  c.fillStyle = '#ffd23f'; c.fillRect(244, 310, 24, 190);
  // head
  c.fillStyle = '#ffe3c2'; c.beginPath(); c.arc(256, 195, 118, 0, Math.PI * 2); c.fill();
  c.strokeStyle = ink; c.lineWidth = 8; c.stroke();
  // hair + cap
  c.fillStyle = '#2b2118'; c.beginPath(); c.arc(256, 168, 118, Math.PI, Math.PI * 2); c.fill();
  c.fillStyle = '#1d3a6e'; c.beginPath(); (c as any).roundRect(150, 62, 212, 74, 30); c.fill();
  c.strokeStyle = ink; c.lineWidth = 7; c.stroke();
  c.fillStyle = '#14294f'; c.beginPath(); (c as any).roundRect(128, 126, 256, 30, 15); c.fill(); c.stroke();
  c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(256, 98, 24, 0, Math.PI * 2); c.fill(); c.stroke();
  // face
  c.strokeStyle = ink; c.lineWidth = 10;
  c.beginPath(); c.arc(208, 205, 20, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  c.beginPath(); c.arc(304, 205, 20, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  c.fillStyle = '#a63d2f'; c.beginPath(); c.arc(256, 248, 34, 0, Math.PI); c.closePath(); c.fill();
  c.strokeStyle = ink; c.lineWidth = 6; c.stroke();
  c.fillStyle = 'rgba(255,140,140,0.75)';
  c.beginPath(); c.ellipse(180, 245, 24, 15, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(332, 245, 24, 15, 0, 0, Math.PI * 2); c.fill();
});
const cloudTex = () => canvasTex(512, 256, (c) => {
  c.clearRect(0, 0, 512, 256);
  for (const [x, y, r] of [[150, 165, 78], [245, 120, 98], [350, 150, 84], [255, 175, 90]] as const) {
    const g = c.createRadialGradient(x, y - r * 0.35, 8, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.75, 'rgba(250,252,255,0.95)'); g.addColorStop(1, 'rgba(240,246,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  }
});


// ---------- CC0 Poly Haven assets (public/) ----------
type Assets = {env: THREE.Texture; ballast: THREE.MeshStandardMaterial; grass: THREE.MeshStandardMaterial; sawah: THREE.MeshStandardMaterial};
function useAssets(): Assets | null {
  const [assets, setAssets] = useState<Assets | null>(null);
  useEffect(() => {
    const handle = delayRender('Loading HDRI + PBR textures');
    const tl = new THREE.TextureLoader();
    const loadTex = (url: string, srgb: boolean, rx: number, ry: number) => new Promise<THREE.Texture>((res, rej) =>
      tl.load(staticFile(url), (tex) => {
        if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry); tex.anisotropy = 8;
        res(tex);
      }, undefined, rej));
    const loadHdr = () => new Promise<THREE.Texture>((res, rej) =>
      new RGBELoader().load(staticFile('env/sky.hdr'), (tex) => {
        tex.mapping = THREE.EquirectangularReflectionMapping; res(tex);
      }, undefined, rej));
    Promise.all([
      loadHdr(),
      loadTex('textures/ballast_diff.jpg', true, 55, 1.6), loadTex('textures/ballast_nor.jpg', false, 55, 1.6), loadTex('textures/ballast_rough.jpg', false, 55, 1.6),
      loadTex('textures/grass_diff.jpg', true, 80, 40), loadTex('textures/grass_nor.jpg', false, 80, 40), loadTex('textures/grass_rough.jpg', false, 80, 40),
      loadTex('textures/grass_diff.jpg', true, 3, 2), loadTex('textures/grass_nor.jpg', false, 3, 2),
    ]).then(([env, bd, bn, br, gd, gn, gr, sd, sn]) => {
      setAssets({
        env,
        ballast: new THREE.MeshStandardMaterial({map: bd, normalMap: bn, roughnessMap: br, roughness: 1, color: 0x7a756c, normalScale: new THREE.Vector2(1.4, 1.4)}),
        grass: new THREE.MeshStandardMaterial({map: groundTex(), normalMap: gn, roughnessMap: gr, roughness: 1, normalScale: new THREE.Vector2(0.4, 0.4)}),
        sawah: new THREE.MeshStandardMaterial({map: groundTex(9, 6), normalMap: sn, roughness: 0.95, normalScale: new THREE.Vector2(0.35, 0.35)}),
      });
      continueRender(handle);
    }).catch((e) => { console.error(e); continueRender(handle); });
  }, []);
  return assets;
}
const groundTex = (rx = 110, ry = 55) => {
  const tex = canvasTex(512, 512, (c) => {
    c.fillStyle = '#648f42'; c.fillRect(0, 0, 512, 512);
    let seed = 99; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const cols = ['#557f36', '#739c4c', '#84ab57', '#4c7331', '#93b464', '#6b8f45'];
    for (let i = 0; i < 9000; i++) {
      c.strokeStyle = cols[i % cols.length]; c.lineWidth = 1.6;
      const x = rnd() * 512, y = rnd() * 512;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - 0.5) * 7, y - 3 - rnd() * 7); c.stroke();
    }
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(90,72,44,0.16)'; c.beginPath(); c.ellipse(rnd()*512, rnd()*512, 4+rnd()*16, 3+rnd()*8, rnd()*3, 0, 7); c.fill(); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rx, ry); return tex;
};
const frondTex = () => canvasTex(512, 256, (c) => {
  c.clearRect(0, 0, 512, 256);
  c.strokeStyle = '#4a6b2a'; c.lineWidth = 7; c.beginPath(); c.moveTo(4, 128); c.lineTo(508, 128); c.stroke();
  for (let x = 18; x < 505; x += 11) {
    const len = 118 * (1 - Math.abs(x - 230) / 420);
    for (const dir of [-1, 1]) {
      const g = c.createLinearGradient(x, 128, x + 42, 128 + dir * len);
      g.addColorStop(0, '#2f7a33'); g.addColorStop(1, '#69b455');
      c.strokeStyle = g; c.lineWidth = 5.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, 128); c.quadraticCurveTo(x + 26, 128 + dir * len * 0.62, x + 48, 128 + dir * len); c.stroke();
    }
  }
});
const shadowTex = () => canvasTex(256, 64, (c) => {
  const g = c.createRadialGradient(128, 32, 6, 128, 32, 126);
  g.addColorStop(0, 'rgba(0,0,0,0.52)'); g.addColorStop(0.72, 'rgba(0,0,0,0.34)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.save(); c.scale(1, 0.25); c.fillRect(0, 0, 256, 256); c.restore();
});

// ---------- helpers ----------
const M = {
  dark: new THREE.MeshStandardMaterial({color: 0x23262b, roughness: 0.72, metalness: 0.35}),
  steel: new THREE.MeshStandardMaterial({color: 0xb9c2ca, roughness: 0.32, metalness: 0.9}),
  roof: new THREE.MeshStandardMaterial({color: 0x33383f, roughness: 0.85, metalness: 0.2}),
  glass: new THREE.MeshStandardMaterial({color: 0x18344d, roughness: 0.12, metalness: 0.65}),
  orange: new THREE.MeshStandardMaterial({color: 0xf26522, roughness: 0.5, metalness: 0.1}),
  white: new THREE.MeshStandardMaterial({color: 0xe8ecf0, roughness: 0.55, metalness: 0.25}),
  trunk: new THREE.MeshStandardMaterial({color: 0x6b4a2f, roughness: 1}),
  leaf: new THREE.MeshStandardMaterial({color: 0x2e7d32, roughness: 1}),
  leaf2: new THREE.MeshStandardMaterial({color: 0x43a047, roughness: 1}),
};
function Box({p, s, m, r}: any) {
  return <mesh position={p} rotation={r} material={m} castShadow receiveShadow><boxGeometry args={s} /></mesh>;
}
function Cyl({p, args, m, r}: any) {
  return <mesh position={p} rotation={r} material={m} castShadow receiveShadow><cylinderGeometry args={args} /></mesh>;
}

function Palm({p, s = 1, sway, frond}: any) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(3.4, 1.5, 12, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const k = (x + 1.7) / 3.4;
      pos.setY(i, pos.getY(i) * (1 - k * 0.35) - k * k * 1.45);
    }
    g.computeVertexNormals(); return g;
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({map: frond, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.95}), [frond]);
  return (
    <group position={p} scale={s} rotation={[0, 0, sway]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <Cyl key={i} p={[i * 0.16, 0.9 + i * 1.45, 0]} args={[0.15 - i * 0.018, 0.19 - i * 0.018, 1.6, 8]} m={M.trunk} r={[0, 0, -0.11]} />
      ))}
      <group position={[0.78, 7.55, 0]}>
        {Array.from({length: 11}).map((_, i) => {
          const a = (i / 11) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, -a, 0]}>
              <mesh geometry={geo} material={mat} position={[1.55, 0.32 - (i % 3) * 0.14, 0]}
                rotation={[0, 0, 0.22 - (i % 3) * 0.16]} castShadow />
            </group>
          );
        })}
        {[0.28, -0.28, 0].map((z, i) => <mesh key={z} position={[i === 2 ? 0.3 : 0, -0.32, z]} material={M.trunk}><sphereGeometry args={[0.25, 10, 8]} /></mesh>)}
      </group>
    </group>
  );
}

function Mountain({p, r, h, color, seed}: any) {
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(r, h, 72, 10, true);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const ang = Math.atan2(z, x); const k = (y + h / 2) / h;
      const n = Math.sin(ang * 7 + seed) * 0.5 + Math.sin(ang * 13 + seed * 2 + k * 4) * 0.32 + Math.sin(ang * 23 - k * 7) * 0.18;
      const rad = Math.hypot(x, z); const nr = rad * (1 + n * 0.14 * (1 - k * 0.55));
      pos.setX(i, Math.cos(ang) * nr); pos.setZ(i, Math.sin(ang) * nr);
      pos.setY(i, y + Math.sin(ang * 11 + seed) * (1 - k) * 0.7);
    }
    g.computeVertexNormals(); return g;
  }, [r, h, seed]);
  return (
    <group position={p}>
      <mesh geometry={geo} position={[0, h / 2 - 0.5, 0]}>
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
      <mesh position={[0, h - 2.6, 0]}>
        <coneGeometry args={[r * 0.13, h * 0.12, 40, 3]} />
        <meshStandardMaterial color={0x7e8a84} roughness={1} flatShading />
      </mesh>
    </group>
  );
}
const SAWAH = ['#7cb342', '#9ccc65', '#c0ca33', '#66bb6a', '#aed581', '#8bc34a', '#d4e157'];
function Environment({t, assets}: {t: number; assets: Assets}) {
  const frond = useMemo(frondTex, []);
  const cloud = useMemo(cloudTex, []);
  const sign = useMemo(() => signTex('STASIUN YOGYAKARTA'), []);
  const warung = useMemo(() => signTex('WARUNG KOPI', '#7a3b12', '#ffe9b0'), []);
  const patches = useMemo(() => {
    const arr: any[] = []; let seed = 42;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 90; i++) {
      const side = i % 2 ? 1 : -1;
      arr.push({x: -75 + rnd() * 150, z: side * (5.5 + rnd() * 30), w: 7 + rnd() * 11, d: 4 + rnd() * 7, c: SAWAH[i % SAWAH.length], water: rnd() > 0.82});
    }
    return arr;
  }, []);
  const palms = useMemo(() => {
    const arr: any[] = []; let seed = 7;
    const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 26; i++) arr.push({x: -80 + rnd() * 160, z: (i % 3 === 0 ? -1 : 1) * (7.5 + rnd() * 22), s: 0.85 + rnd() * 0.75, ph: rnd() * 6});
    return arr;
  }, []);
  return (
    <group>
      {/* ground + sawah patchwork */}
      <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} material={assets.grass} receiveShadow>
        <planeGeometry args={[300, 150]} />
      </mesh>
      {patches.map((p, i) => (
        <mesh key={i} position={[p.x, 0.015, p.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[p.w, p.d]} />
          {p.water ? <meshStandardMaterial color={0xa8d8ea} roughness={0.08} metalness={0.1} envMapIntensity={1.6} /> : <meshStandardMaterial map={assets.sawah.map} normalMap={assets.sawah.normalMap} color={new THREE.Color(p.c).multiplyScalar(1.22)} roughness={0.95} />}
        </mesh>
      ))}
      {/* ballast PBR, concrete sleepers, rail profile (gauge 1067mm Indonesia) */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={assets.ballast} receiveShadow>
        <planeGeometry args={[260, 4.6]} />
      </mesh>
      <Box p={[0, -0.02, 0]} s={[260, 0.16, 3.9]} m={assets.ballast} />
      <instancedMesh args={[undefined as any, undefined as any, 300]} receiveShadow castShadow
        ref={(mesh: THREE.InstancedMesh | null) => {
          if (!mesh) return;
          const m4 = new THREE.Matrix4();
          for (let i = 0; i < 300; i++) { m4.makeTranslation(-112 + i * 0.75, 0.11, 0); mesh.setMatrixAt(i, m4); }
          mesh.instanceMatrix.needsUpdate = true;
        }}>
        <boxGeometry args={[0.3, 0.13, 2.05]} />
        <meshStandardMaterial color={0x7d8287} roughness={0.95} />
      </instancedMesh>
      {[-0.5335, 0.5335].map((z) => (
        <group key={z}>
          <Box p={[0, 0.2, z]} s={[260, 0.05, 0.17]} m={M.dark} />
          <Box p={[0, 0.27, z]} s={[260, 0.1, 0.045]} m={M.dark} />
          <Box p={[0, 0.335, z]} s={[260, 0.045, 0.075]} m={new THREE.MeshStandardMaterial({color: 0xd8dee4, roughness: 0.14, metalness: 0.96, envMapIntensity: 1.5})} />
        </group>
      ))}
      {/* Merapi: displaced cone, hazy green-blue */}
      <Mountain p={[-62, 0, -135]} r={58} h={40} color={0x2c4a38} seed={3} />
      <Mountain p={[74, 0, -150]} r={66} h={32} color={0x3d5f4a} seed={9} />
      {/* clouds */}
      {[[-30, 17, -55, 26], [8, 20, -62, 32], [42, 16, -50, 22], [-62, 19, -60, 28], [70, 21, -66, 30]].map(([x, y, z, s], i) => (
        <mesh key={i} position={[x + Math.sin(t * 0.12 + i) * 1.6, y, z]}>
          <planeGeometry args={[s, s / 2]} />
          <meshBasicMaterial map={cloud} transparent depthWrite={false} />
        </mesh>
      ))}
      {palms.map((p, i) => <Palm key={i} p={[p.x, 0, p.z]} s={p.s} frond={frond} sway={Math.sin(t * 1.1 + p.ph) * 0.018} />)}
      {/* station sign + joglo roof shelter */}
      <group position={[-13, 0, -6.4]}>
        {[-2.6, 2.6].map((x) => <Cyl key={x} p={[x, 1.9, 0]} args={[0.09, 0.09, 3.8, 10]} m={M.dark} />)}
        <mesh position={[0, 3.55, 0.06]}>
          <planeGeometry args={[6.4, 1.2]} /><meshStandardMaterial map={sign} roughness={0.6} />
        </mesh>
        <Box p={[0, 0.28, 0.7]} s={[7.6, 0.55, 2.6]} m={new THREE.MeshStandardMaterial({color: 0xb8b0a2, roughness: 1})} />
      </group>
      <group position={[19, 0, -10.5]}>
        <Box p={[0, 1.25, 0]} s={[5.2, 2.5, 3.6]} m={new THREE.MeshStandardMaterial({color: 0xf3e5cf, roughness: 1})} />
        <mesh position={[0, 3.35, 0]} rotation={[0, Math.PI / 4, 0]} material={new THREE.MeshStandardMaterial({color: 0x8a4b2a, roughness: 1, flatShading: true})} castShadow>
          <coneGeometry args={[4.4, 1.9, 4]} />
        </mesh>
        <mesh position={[0, 4.55, 0]} rotation={[0, Math.PI / 4, 0]} material={new THREE.MeshStandardMaterial({color: 0x6e3a20, roughness: 1, flatShading: true})} castShadow>
          <coneGeometry args={[2.2, 1.3, 4]} />
        </mesh>
        <mesh position={[0, 1.95, 1.84]}>
          <planeGeometry args={[3.4, 0.64]} /><meshStandardMaterial map={warung} roughness={0.8} />
        </mesh>
      </group>
      {/* palang pintu crossing */}
      <group position={[27, 0, 4.2]}>
        <Cyl p={[0, 1.6, 0]} args={[0.09, 0.11, 3.2, 10]} m={M.steel} />
        <group position={[0, 2.9, 0]} rotation={[0, 0, -0.5]}>
          {Array.from({length: 6}).map((_, i) => (
            <Box key={i} p={[0.55 + i * 0.92, 0, 0]} s={[0.92, 0.24, 0.07]}
              m={new THREE.MeshStandardMaterial({color: i % 2 ? 0xffffff : 0xd32f2f, roughness: 0.6})} />
          ))}
        </group>
        {[0.22, -0.22].map((x) => (
          <mesh key={x} position={[x, 3.35, 0.12]}>
            <circleGeometry args={[0.14, 16]} />
            <meshStandardMaterial color={0xff2222} emissive={0xff0000} emissiveIntensity={Math.sin(t * 7 + (x > 0 ? 0 : Math.PI)) > 0 ? 2.4 : 0.15} />
          </mesh>
        ))}
      </group>
      {/* bendera merah putih */}
      <group position={[-21, 0, -5.6]}>
        <Cyl p={[0, 3.4, 0]} args={[0.045, 0.06, 6.8, 8]} m={M.steel} />
        <mesh position={[0.95, 6.15, 0]} rotation={[0, Math.sin(t * 2.4) * 0.22, Math.sin(t * 3.1) * 0.05]}>
          <planeGeometry args={[1.9, 0.62, 12, 1]} />
          <meshStandardMaterial color={0xd32f2f} side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
        <mesh position={[0.95, 5.53, 0]} rotation={[0, Math.sin(t * 2.4 + 0.4) * 0.22, Math.sin(t * 3.1 + 0.4) * 0.05]}>
          <planeGeometry args={[1.9, 0.62, 12, 1]} />
          <meshStandardMaterial color={0xffffff} side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
      </group>
      {/* signal gantry */}
      <group position={[30, 0, -3.2]}>
        <Cyl p={[0, 2.6, 0]} args={[0.09, 0.11, 5.2, 10]} m={M.dark} />
        <Box p={[0, 4.9, 0]} s={[0.5, 1.15, 0.34]} m={M.dark} />
        <mesh position={[0, 5.18, 0.19]}><circleGeometry args={[0.13, 16]} />
          <meshStandardMaterial color={0x22cc55} emissive={0x00cc44} emissiveIntensity={2} /></mesh>
        <mesh position={[0, 4.62, 0.19]}><circleGeometry args={[0.13, 16]} />
          <meshStandardMaterial color={0x551111} emissive={0xff0000} emissiveIntensity={0.12} /></mesh>
      </group>
    </group>
  );
}

export const Scene3D: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const sceneObj = useThree((s) => s.scene);
  const assets = useAssets();
  const contactShadow = useMemo(shadowTex, []);
  useLayoutEffect(() => {
    if (!assets) return;
    const pmrem = new THREE.PMREMGenerator(gl);
    sceneObj.environment = pmrem.fromEquirectangular(assets.env).texture;
    // HDRI is sky fill/reflection only; directional sun stays authoritative
    // (clear-sky diffuse/direct ~0.10-0.20, threejs-lighting-and-gi)
    sceneObj.environmentIntensity = 0.38;
  }, [gl, sceneObj, assets]);
  const trainX = -7 + t * 2.55;
  const wheelRot = -trainX / 0.457;
  const coin = useMemo(coinTex, []);
  const coinScale = interpolate(frame, [128, 142, 154], [0.001, 1.3, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});

  useLayoutEffect(() => {
    // camera keyframes relative to train: [time, pos, target]
    const keys: [number, number[], number[]][] = [
      [0, [15, 6.4, 23.5], [-3.5, 2.2, 0]],
      [1.6, [10.5, 5.2, 20], [-0.5, 2.2, 0]],
      [3.1, [7.5, 3.6, 16], [4.2, 1.7, 0]],
      [4.55, [8.6, 1.5, 8.2], [6.1, 0.8, 0.6]],
      [5.5, [8.2, 1.9, 9.4], [5.9, 0.9, 0.5]],
    ];
    let a = keys[0], b = keys[keys.length - 1];
    for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0] && t <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; break; }
    const span = Math.max(b[0] - a[0], 0.001);
    let k = Math.min(Math.max((t - a[0]) / span, 0), 1);
    k = k * k * (3 - 2 * k);
    const lerp3 = (u: number[], v: number[]) => u.map((val, i) => val + (v[i] - val) * k);
    const pos = lerp3(a[1], b[1]); const tgt = lerp3(a[2], b[2]);
    camera.position.set(trainX + pos[0], pos[1], pos[2]);
    camera.lookAt(trainX + tgt[0], tgt[1], tgt[2]);
    (camera as THREE.PerspectiveCamera).fov = 46;
    camera.updateProjectionMatrix();
  }, [t, trainX, camera]);

  return (
    <>
      <color attach="background" args={['#79b8e8']} />
      <fog attach="fog" args={['#bcd9ee', 95, 280]} />
      <mesh scale={[260, 130, 260]} position={[0, 0, -30]}>
        <sphereGeometry args={[1, 24, 14]} />
        <shaderMaterial side={THREE.BackSide} depthWrite={false} fog={false}
          vertexShader={'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }'}
          fragmentShader={'varying vec3 vP; void main(){ float h = clamp(normalize(vP).y, -0.08, 1.0); vec3 horizon = vec3(0.83,0.90,0.96); vec3 zenith = vec3(0.16,0.42,0.78); vec3 c = mix(horizon, zenith, pow(max(h,0.0), 0.55)); gl_FragColor = vec4(c, 1.0); }'} />
      </mesh>
      <hemisphereLight args={['#bfe3ff', '#5d8a4a', 0.32]} />
      <directionalLight position={[26, 38, 22]} intensity={3.3} color={0xfff1d6} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-34} shadow-camera-right={34}
        shadow-camera-top={34} shadow-camera-bottom={-34} shadow-camera-near={8} shadow-camera-far={110}
        shadow-bias={-0.0002} shadow-normalBias={0.035} shadow-radius={3} />
      <directionalLight position={[-18, 12, 24]} intensity={0.35} color={0xcfe6ff} />
      {assets && <Environment t={t} assets={assets} />}
      <group position={[trainX, Math.sin(t * 22) * 0.012, 0]}>
        <Locomotive wheelRot={wheelRot} t={t} />
        <Car x={-15.4} label="K1 0 18 12 • EKSEKUTIF" wheelRot={wheelRot} />
        <Car x={-29.4} label="K1 0 19 04 • EKSEKUTIF" wheelRot={wheelRot} />
        <Car x={-43.4} label="K3 0 16 31 • EKONOMI" wheelRot={wheelRot} />
        <mesh position={[-19, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[62, 5.2]} />
          <meshBasicMaterial map={contactShadow} transparent depthWrite={false} />
        </mesh>
        {/* coin pop beside front bogie wheel */}
        <group position={[7.55, 0.72, 2.05]} scale={coinScale} rotation={[0, 0, Math.sin(t * 3) * 0.06]}>
          <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.62, 0.62, 0.12, 40]} />
            <meshStandardMaterial color={0xf5c542} roughness={0.28} metalness={0.85} emissive={0x8a5c06} emissiveIntensity={0.25} />
          </mesh>
          <mesh position={[0, 0, 0.062]}>
            <circleGeometry args={[0.6, 40]} />
            <meshStandardMaterial map={coin} transparent roughness={0.3} metalness={0.6} />
          </mesh>
        </group>
      </group>
    </>
  );
};
