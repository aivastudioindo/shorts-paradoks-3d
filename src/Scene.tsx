import React, {useEffect, useLayoutEffect, useMemo, useState} from 'react';
import {useCurrentFrame, useVideoConfig, interpolate, Easing, staticFile, delayRender, continueRender} from 'remotion';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Locomotive, Car} from './Train';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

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
    g.addColorStop(0, 'rgba(255,255,255,0.92)'); g.addColorStop(0.55, 'rgba(250,252,255,0.62)'); g.addColorStop(0.82, 'rgba(244,248,255,0.28)'); g.addColorStop(1, 'rgba(240,246,255,0)');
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
    c.fillStyle = '#5c7f3e'; c.fillRect(0, 0, 512, 512);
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

// paddy texture: muddy water base + dense seedling tufts in rows (no streaks)
const paddyTex = (base: string, cols: string[], density = 2600) => {
  const tex = canvasTex(512, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512);
    let seed = 1234; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 420; i++) { // wet mud mottling
      c.fillStyle = `rgba(${70+rnd()*40|0},${62+rnd()*30|0},${38+rnd()*20|0},${0.10+rnd()*0.14})`;
      c.beginPath(); c.ellipse(rnd()*512, rnd()*512, 8+rnd()*30, 5+rnd()*16, rnd()*3, 0, 7); c.fill();
    }
    for (let i = 0; i < 90; i++) { // sky glints on water between rows
      c.fillStyle = `rgba(190,216,232,${0.10+rnd()*0.16})`;
      c.beginPath(); c.ellipse(rnd()*512, rnd()*512, 6+rnd()*20, 2+rnd()*5, 0, 0, 7); c.fill();
    }
    const rows = 26;
    for (let rI = 0; rI < rows; rI++) {
      const y0 = (rI + 0.5) * 512 / rows;
      for (let i = 0; i < density / rows; i++) {
        const x = rnd() * 512, y = y0 + (rnd() - 0.5) * 9;
        c.strokeStyle = cols[(rnd() * cols.length) | 0]; c.lineWidth = 1.7; c.lineCap = 'round';
        for (let b = -2; b <= 2; b++) {
          c.beginPath(); c.moveTo(x, y);
          c.quadraticCurveTo(x + b * 2.4, y - 5 - rnd() * 4, x + b * 4.2, y - 9 - rnd() * 7); c.stroke();
        }
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8; return tex;
};
const forestTex = () => {
  const tex = canvasTex(512, 512, (c) => {
    c.fillStyle = '#3d5c3a'; c.fillRect(0, 0, 512, 512);
    let seed = 777; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const cols = ['#2e4d2c', '#476b3d', '#55794a', '#38543a', '#67855a', '#2a452e'];
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = cols[(rnd() * cols.length) | 0];
      c.beginPath(); c.arc(rnd()*512, rnd()*512, 2.5 + rnd()*6.5, 0, 7); c.fill();
    }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(120,105,70,${0.08+rnd()*0.12})`;
      c.beginPath(); c.arc(rnd()*512, rnd()*512, 1.5+rnd()*4, 0, 7); c.fill();
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(26, 5); tex.anisotropy = 4; return tex;
};
const tuftTex = () => canvasTex(256, 256, (c) => {
  c.clearRect(0, 0, 256, 256);
  let seed = 31; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const cols = ['#4a7a38', '#5d8f45', '#6fa353', '#3f6d32'];
  for (let i = 0; i < 90; i++) {
    const x = 30 + rnd() * 196, bend = (rnd() - 0.5) * 90, h = 120 + rnd() * 120;
    c.strokeStyle = cols[(rnd()*cols.length)|0]; c.lineWidth = 4.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, 256); c.quadraticCurveTo(x + bend * 0.3, 256 - h * 0.6, x + bend, 256 - h); c.stroke();
  }
});
const smokeTex = () => canvasTex(256, 256, (c) => {
  c.clearRect(0, 0, 256, 256);
  for (const [x, y, r] of [[128,150,86],[96,128,60],[162,122,64],[128,96,52]] as const) {
    const g = c.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, 'rgba(238,242,245,0.55)'); g.addColorStop(0.6, 'rgba(228,234,238,0.28)'); g.addColorStop(1, 'rgba(220,228,234,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
});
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

function Volcano({p, r, h, seed, t}: any) {
  const forest = useMemo(forestTex, []);
  const smoke = useMemo(smokeTex, []);
  const geo = useMemo(() => {
    // stratovolcano profile: broad apron, steep upper cone, crater dip
    const prof: [number, number][] = [
      [1.0, 0], [0.93, 0.05], [0.82, 0.13], [0.70, 0.23], [0.58, 0.35], [0.47, 0.48],
      [0.37, 0.60], [0.285, 0.71], [0.21, 0.81], [0.15, 0.89], [0.105, 0.955], [0.075, 1.0],
      [0.055, 0.985], [0.03, 0.962], [0.0, 0.958],
    ];
    const pts = prof.map(([rr, yy]) => new THREE.Vector2(Math.max(rr * r, 0.001), yy * h));
    const g = new THREE.LatheGeometry(pts, 140);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cLow = new THREE.Color(0x33543a), cMid = new THREE.Color(0x55663f),
      cHigh = new THREE.Color(0x6e6a58), cAsh = new THREE.Color(0x8d8d88), cLahar = new THREE.Color(0xa9a294);
    const laharA = seed * 1.7, laharB = seed * 1.7 + 2.4;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const ang = Math.atan2(z, x); const k = y / h; const rad = Math.hypot(x, z);
      // radial gullies radiating from summit + large shoulder undulation
      const gully = Math.sin(ang * 26 + seed + Math.sin(ang * 7) * 2.2) * 0.5
        + Math.sin(ang * 47 - seed * 2 + k * 6) * 0.3
        + Math.sin(ang * 9 + seed * 3) * 0.45;
      const amp = (1 - k) * 0.055 + 0.012;
      const nr = rad * (1 + gully * amp);
      if (rad > 0.01) { x = Math.cos(ang) * nr; z = Math.sin(ang) * nr; }
      pos.setXYZ(i, x, y, z);
      // vertex colors by altitude, gully shading, lahar channels
      const col = k < 0.42 ? cLow.clone().lerp(cMid, k / 0.42)
        : k < 0.74 ? cMid.clone().lerp(cHigh, (k - 0.42) / 0.32)
        : cHigh.clone().lerp(cAsh, (k - 0.74) / 0.26);
      const dA = Math.abs(Math.atan2(Math.sin(ang - laharA), Math.cos(ang - laharA)));
      const dB = Math.abs(Math.atan2(Math.sin(ang - laharB), Math.cos(ang - laharB)));
      const lahar = Math.max(0, 1 - Math.min(dA, dB) / 0.085) * Math.min(1, k * 1.6);
      col.lerp(cLahar, lahar * 0.85);
      const shade = 0.88 + gully * 0.10;
      colors[i * 3] = col.r * shade; colors[i * 3 + 1] = col.g * shade; colors[i * 3 + 2] = col.b * shade;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals(); return g;
  }, [r, h, seed]);
  return (
    <group position={p}>
      <mesh geometry={geo}>
        <meshStandardMaterial map={forest} bumpMap={forest} bumpScale={0.6} vertexColors roughness={1} />
      </mesh>
      {/* crater smoke: deterministic slow rise */}
      {Array.from({length: 7}).map((_, i) => {
        const ph = ((t * 0.045 + i / 7) % 1);
        return (
          <sprite key={i} position={[ph * ph * 14, h * 0.99 + ph * 15, -ph * 3]} scale={[7 + ph * 22, 4.5 + ph * 13, 1]}>
            <spriteMaterial map={smoke} transparent opacity={0.34 * (1 - ph) * Math.min(1, ph * 6)} depthWrite={false} fog />
          </sprite>
        );
      })}
    </group>
  );
}
function Hills({p, r, h, color, seed}: any) {
  const forest = useMemo(forestTex, []);
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(r, h, 64, 6, true);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const ang = Math.atan2(z, x); const k = (y + h / 2) / h; const rad = Math.hypot(x, z);
      const n = Math.sin(ang * 5 + seed) * 0.5 + Math.sin(ang * 11 + seed * 2 + k * 3) * 0.3;
      const nr = rad * (1 + n * 0.16 * (1 - k * 0.5));
      pos.setX(i, Math.cos(ang) * nr); pos.setZ(i, Math.sin(ang) * nr);
    }
    g.computeVertexNormals(); return g;
  }, [r, h, seed]);
  return (
    <mesh geometry={geo} position={[p[0], h / 2 - 0.5, p[2]]}>
      <meshStandardMaterial map={forest} color={color} roughness={1} />
    </mesh>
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
    for (const side of [1, -1]) {
      let zEdge = 4.6;
      for (let row = 0; row < 6; row++) {
        const d = 5.2 + rnd() * 2.4;
        let x = -86 + rnd() * 6;
        while (x < 82) {
          const w = 11 + rnd() * 9;
          const phase = rnd();
          arr.push({
            x: x + w / 2, z: side * (zEdge + d / 2), w: w - 0.55, d: d - 0.55,
            y: 0.02 + row * 0.085 + (side < 0 ? 0.04 : 0),
            kind: phase > 0.86 ? 'water' : phase > 0.58 ? 'young' : phase > 0.2 ? 'mature' : 'golden',
          });
          x += w;
        }
        zEdge += d;
      }
    }
    return arr;
  }, []);
  const paddyMats = useMemo(() => ({
    young: new THREE.MeshStandardMaterial({map: paddyTex('#4d5c33', ['#6f9c4c', '#82b45c', '#5f8c42', '#96c46e'], 3000), roughness: 0.82}),
    mature: new THREE.MeshStandardMaterial({map: paddyTex('#3f522c', ['#527f3a', '#619548', '#456f34', '#74a854'], 4600), roughness: 0.9}),
    golden: new THREE.MeshStandardMaterial({map: paddyTex('#5c5c36', ['#99954e', '#aca35c', '#888544', '#bab26e'], 4200), roughness: 0.92}),
    water: new THREE.MeshStandardMaterial({color: 0x9fc6da, roughness: 0.05, metalness: 0, envMapIntensity: 1.9}),
  }), []);
  for (const m of Object.values(paddyMats)) {
    if ((m as any).map) { (m as any).map.repeat.set(3.4, 2.1); }
  }
  const tuft = useMemo(tuftTex, []);
  const tuftGeo = useMemo(() => {
    const a = new THREE.PlaneGeometry(0.85, 0.62); a.translate(0, 0.31, 0);
    const b = a.clone(); b.rotateY(Math.PI / 2);
    return mergeGeometries([a, b])!;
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
        <mesh key={i} position={[p.x, p.y, p.z]} rotation={[-Math.PI / 2, 0, 0]} material={(paddyMats as any)[p.kind]} receiveShadow>
          <planeGeometry args={[p.w, p.d]} />
        </mesh>
      ))}
      {/* pematang: instanced earthen bunds around every plot */}
      <instancedMesh args={[undefined as any, undefined as any, patches.length * 4]} receiveShadow castShadow
        ref={(mesh: THREE.InstancedMesh | null) => {
          if (!mesh) return;
          const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion();
          const e = new THREE.Euler(); let idx = 0;
          for (const p of patches) {
            const edges: [number, number, number, number][] = [
              [p.x, p.z - p.d / 2 - 0.14, p.w + 0.55, 0.3], [p.x, p.z + p.d / 2 + 0.14, p.w + 0.55, 0.3],
              [p.x - p.w / 2 - 0.14, p.z, 0.3, p.d + 0.55], [p.x + p.w / 2 + 0.14, p.z, 0.3, p.d + 0.55],
            ];
            for (const [ex, ez, sx, sz] of edges) {
              e.set(0, 0, 0); q.setFromEuler(e);
              m4.compose(new THREE.Vector3(ex, p.y + 0.07, ez), q, new THREE.Vector3(sx, 0.17, sz));
              mesh.setMatrixAt(idx++, m4);
            }
          }
          mesh.instanceMatrix.needsUpdate = true;
        }}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={0x5f6b3d} roughness={1} />
      </instancedMesh>
      {/* foreground grass tufts + track-shoulder weeds (instanced cross-planes) */}
      <instancedMesh args={[undefined as any, undefined as any, 900]} geometry={tuftGeo}
        ref={(mesh: THREE.InstancedMesh | null) => {
          if (!mesh) return;
          const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler();
          let seed = 2024; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
          for (let i = 0; i < 900; i++) {
            const shoulder = i < 260;
            const x = -52 + rnd() * 104;
            const z = shoulder ? (rnd() > 0.5 ? 1 : -1) * (2.55 + rnd() * 1.5) : 4.4 + rnd() * 8.5;
            const s = 0.42 + rnd() * 0.5;
            e.set(0, rnd() * Math.PI, 0); q.setFromEuler(e);
            m4.compose(new THREE.Vector3(x, 0.02, z), q, new THREE.Vector3(s, s * (0.85 + rnd() * 0.5), s));
            mesh.setMatrixAt(i, m4);
          }
          mesh.instanceMatrix.needsUpdate = true;
        }}>
        <meshStandardMaterial map={tuft} alphaTest={0.38} side={THREE.DoubleSide} roughness={1} />
      </instancedMesh>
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
      {/* Merapi stratovolcano + paler secondary hills for aerial depth */}
      <Volcano p={[-54, 0, -152]} r={60} h={39} seed={3} t={t} />
      <Hills p={[66, 0, -128]} r={72} h={24} color={0x4a6d5a} seed={9} />
      <Hills p={[-128, 0, -118]} r={66} h={19} color={0x557a68} seed={14} />
      <Hills p={[8, 0, -168]} r={96} h={27} color={0x62826f} seed={21} />
      {/* clouds */}
      {[[-34, 30, -95, 44], [26, 34, -105, 52], [78, 28, -90, 38], [-88, 33, -100, 46]].map(([x, y, z, s], i) => (
        <mesh key={i} position={[x + Math.sin(t * 0.1 + i) * 2.2, y, z]}>
          <planeGeometry args={[s, s / 3.4]} />
          <meshBasicMaterial map={cloud} transparent opacity={0.5} depthWrite={false} fog />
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
      <fog attach="fog" args={['#c3dcee', 78, 250]} />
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
