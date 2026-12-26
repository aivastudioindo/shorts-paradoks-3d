import React, {useMemo} from 'react';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------- materials ----------
export const MAT = {
  dark: new THREE.MeshStandardMaterial({color: 0x24272c, roughness: 0.68, metalness: 0.45}),
  frame: new THREE.MeshStandardMaterial({color: 0x1d1f23, roughness: 0.6, metalness: 0.55}),
  steel: new THREE.MeshStandardMaterial({color: 0xc7ced6, roughness: 0.28, metalness: 0.92}),
  railSteel: new THREE.MeshStandardMaterial({color: 0xd7dde3, roughness: 0.16, metalness: 0.95}),
  wheelSteel: new THREE.MeshStandardMaterial({color: 0x464c54, roughness: 0.34, metalness: 0.9, envMapIntensity: 1.1}),
  roof: new THREE.MeshStandardMaterial({color: 0x33383f, roughness: 0.82, metalness: 0.25}),
  glass: new THREE.MeshPhysicalMaterial({color: 0x9fc6e2, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.62, envMapIntensity: 1.6}),
  glassDark: new THREE.MeshPhysicalMaterial({color: 0x24455e, roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.78, clearcoat: 1, envMapIntensity: 2.2}),
  orange: new THREE.MeshPhysicalMaterial({color: 0xf26522, roughness: 0.4, metalness: 0.1, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.85}),
  white: new THREE.MeshPhysicalMaterial({color: 0xe9edf1, roughness: 0.38, metalness: 0.12, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 0.9}),
  rubber: new THREE.MeshStandardMaterial({color: 0x15171a, roughness: 0.95, metalness: 0.05}),
  rust: new THREE.MeshStandardMaterial({color: 0x6e4a33, roughness: 0.9, metalness: 0.3}),
};

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}
export const roughTex = () => {
  const cv=document.createElement('canvas'); cv.width=512; cv.height=512;
  const c=cv.getContext('2d')!; c.fillStyle='#8c8c8c'; c.fillRect(0,0,512,512);
  let seed=1234; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  for(let i=0;i<2600;i++){const v=90+Math.floor(rnd()*110);c.fillStyle=`rgba(${v},${v},${v},${0.12+rnd()*0.3})`;c.fillRect(rnd()*512,rnd()*512,2+rnd()*26,1+rnd()*8);}
  for(let i=0;i<130;i++){const v=150+Math.floor(rnd()*80);c.fillStyle=`rgba(${v},${v},${v},0.35)`;c.fillRect(rnd()*512,rnd()*512,2+rnd()*5,24+rnd()*120);}
  const tex=new THREE.CanvasTexture(cv); tex.wrapS=tex.wrapT=THREE.RepeatWrapping; return tex;
};
// livery side WITHOUT fake windows/grilles (those are geometry now): paint, stripe, lettering, weathering
const locoSideTex = () => canvasTex(2560, 512, (c) => { c.scale(1.25, 0.8);
  const g = c.createLinearGradient(0, 0, 0, 640);
  g.addColorStop(0, '#f5f7f9'); g.addColorStop(0.65, '#dde2e7'); g.addColorStop(1, '#c3cad1');
  c.fillStyle = g; c.fillRect(0, 0, 2048, 640);
  c.fillStyle = '#2b2f36'; c.fillRect(0, 0, 2048, 40);
  c.fillStyle = '#f26522';
  c.beginPath(); c.moveTo(0, 440); c.lineTo(1450, 440); c.lineTo(2048, 310); c.lineTo(2048, 530); c.lineTo(0, 530); c.closePath(); c.fill();
  c.fillStyle = '#1b4f9c'; c.fillRect(0, 530, 2048, 26);
  c.fillStyle = '#1b4f9c'; c.font = 'italic 900 128px Arial'; c.fillText('KAI', 1330, 300);
  c.fillStyle = '#f26522'; c.beginPath(); c.moveTo(1330, 322); c.lineTo(1680, 322); c.lineTo(1615, 356); c.lineTo(1330, 356); c.closePath(); c.fill();
  c.fillStyle = '#22262c'; c.font = '700 58px Arial'; c.fillText('CC 206 13 63', 80, 425);
  c.font = '600 42px Arial'; c.fillText('DEPO INDUK YK', 1340, 425);
  // panel seams
  c.strokeStyle = 'rgba(20,24,30,0.22)'; c.lineWidth = 3;
  for (let x = 140; x < 2048; x += 255) { c.beginPath(); c.moveTo(x, 44); c.lineTo(x, 556); c.stroke(); }
  c.beginPath(); c.moveTo(0, 96); c.lineTo(2048, 96); c.stroke();
  // weathering streaks
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 2048, y = 60 + Math.random() * 420, l = 30 + Math.random() * 130;
    c.fillStyle = `rgba(70,64,54,${0.03 + Math.random() * 0.07})`;
    c.fillRect(x, y, 3 + Math.random() * 7, l);
  }
  const dg = c.createLinearGradient(0, 500, 0, 640);
  dg.addColorStop(0, 'rgba(60,52,40,0)'); dg.addColorStop(1, 'rgba(60,52,40,0.4)');
  c.fillStyle = dg; c.fillRect(0, 500, 2048, 140);
});
const carSideTex = (label: string) => canvasTex(2560, 400, (c) => { c.scale(1.25, 0.625);
  const g = c.createLinearGradient(0, 0, 0, 640);
  g.addColorStop(0, '#f0f3f6'); g.addColorStop(0.5, '#d3dae0'); g.addColorStop(1, '#b4bec7');
  c.fillStyle = g; c.fillRect(0, 0, 2048, 640);
  c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 2;
  for (let y = 40; y < 640; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(2048, y); c.stroke(); }
  c.fillStyle = '#1b4f9c'; c.fillRect(0, 452, 2048, 66);
  c.fillStyle = '#f26522'; c.fillRect(0, 518, 2048, 22);
  c.fillStyle = '#1b4f9c'; c.font = 'italic 900 70px Arial'; c.fillText('KAI', 56, 96);
  c.fillStyle = '#22262c'; c.font = '700 48px Arial'; c.textAlign = 'right'; c.fillText(label, 1990, 96); c.textAlign = 'left';
  const dg = c.createLinearGradient(0, 520, 0, 640);
  dg.addColorStop(0, 'rgba(60,52,40,0)'); dg.addColorStop(1, 'rgba(60,52,40,0.35)');
  c.fillStyle = dg; c.fillRect(0, 520, 2048, 120);
});
const masinisTex = () => canvasTex(512, 512, (c) => {
  c.clearRect(0, 0, 512, 512);
  const ink = '#26221f';
  c.strokeStyle = ink; c.lineWidth = 40; c.lineCap = 'round';
  c.beginPath(); c.moveTo(330, 350); c.lineTo(438, 215); c.stroke();
  c.strokeStyle = '#ffd9b3'; c.lineWidth = 30;
  c.beginPath(); c.moveTo(330, 350); c.lineTo(438, 215); c.stroke();
  c.fillStyle = '#ffd9b3'; c.beginPath(); c.arc(445, 205, 34, 0, Math.PI * 2); c.fill();
  c.strokeStyle = ink; c.lineWidth = 6; c.stroke();
  c.fillStyle = '#1d3a6e'; c.beginPath(); (c as any).roundRect(168, 310, 176, 190, 60); c.fill();
  c.strokeStyle = ink; c.lineWidth = 8; c.stroke();
  c.fillStyle = '#f26522'; c.beginPath(); (c as any).roundRect(205, 310, 102, 190, 30); c.fill();
  c.fillStyle = '#ffd23f'; c.fillRect(244, 310, 24, 190);
  c.fillStyle = '#ffe3c2'; c.beginPath(); c.arc(256, 195, 118, 0, Math.PI * 2); c.fill();
  c.strokeStyle = ink; c.lineWidth = 8; c.stroke();
  c.fillStyle = '#2b2118'; c.beginPath(); c.arc(256, 168, 118, Math.PI, Math.PI * 2); c.fill();
  c.fillStyle = '#1d3a6e'; c.beginPath(); (c as any).roundRect(150, 62, 212, 74, 30); c.fill();
  c.strokeStyle = ink; c.lineWidth = 7; c.stroke();
  c.fillStyle = '#14294f'; c.beginPath(); (c as any).roundRect(128, 126, 256, 30, 15); c.fill(); c.stroke();
  c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(256, 98, 24, 0, Math.PI * 2); c.fill(); c.stroke();
  c.strokeStyle = ink; c.lineWidth = 10;
  c.beginPath(); c.arc(208, 205, 20, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  c.beginPath(); c.arc(304, 205, 20, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  c.fillStyle = '#a63d2f'; c.beginPath(); c.arc(256, 248, 34, 0, Math.PI); c.closePath(); c.fill();
  c.strokeStyle = ink; c.lineWidth = 6; c.stroke();
  c.fillStyle = 'rgba(255,140,140,0.75)';
  c.beginPath(); c.ellipse(180, 245, 24, 15, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(332, 245, 24, 15, 0, 0, Math.PI * 2); c.fill();
});

// ---------- primitives ----------
function RB({p, s, m, r, radius = 0.045}: any) {
  const geo = useMemo(() => new RoundedBoxGeometry(s[0], s[1], s[2], 3, Math.min(radius, Math.min(...s) / 2.05)), [s.join(',')]);
  return <mesh position={p} rotation={r} material={m} geometry={geo} castShadow receiveShadow />;
}
function Box({p, s, m, r}: any) {
  return <mesh position={p} rotation={r} material={m} castShadow receiveShadow><boxGeometry args={s} /></mesh>;
}
function Cyl({p, args, m, r}: any) {
  return <mesh position={p} rotation={r} material={m} castShadow receiveShadow><cylinderGeometry args={args} /></mesh>;
}
function Tube({points, radius, m}: {points: number[][]; radius: number; m: any}) {
  const geo = useMemo(() => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 24, radius, 8), [JSON.stringify(points)]);
  return <mesh geometry={geo} material={m} castShadow />;
}
function Spring({p, r = 0.13, h = 0.34}: any) {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2 * 5;
      pts.push(new THREE.Vector3(Math.cos(a) * r, (i / 90 - 0.5) * h, Math.sin(a) * r));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.028, 6);
  }, []);
  return <mesh position={p} geometry={geo} material={MAT.dark} castShadow />;
}

// realistic wheel: lathe profile with flange, tread, web, hub
function Wheel({z, rot}: {z: number; rot: number}) {
  const geo = useMemo(() => {
    const pts = [
      [0.001, -0.075], [0.17, -0.075], [0.19, -0.045], [0.30, -0.03], [0.385, -0.028],
      [0.41, -0.01], [0.415, 0.035], [0.452, 0.055], [0.457, 0.085], [0.42, 0.095],
      [0.30, 0.075], [0.20, 0.06], [0.17, 0.075], [0.001, 0.075],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 40);
  }, []);
  const flip = z < 0 ? 1 : -1;
  return (
    <group position={[0, 0, z]} rotation={[0, 0, rot]}>
      <mesh geometry={geo} material={MAT.wheelSteel} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, flip]} castShadow />
      <mesh position={[0, 0, -flip * 0.085]} rotation={[Math.PI / 2, 0, 0]} material={MAT.steel}>
        <cylinderGeometry args={[0.085, 0.085, 0.04, 18]} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[Math.cos(i * Math.PI / 3) * 0.115, Math.sin(i * Math.PI / 3) * 0.115, -flip * 0.09]}
          rotation={[Math.PI / 2, 0, 0]} material={MAT.dark}>
          <cylinderGeometry args={[0.022, 0.022, 0.035, 8]} />
        </mesh>
      ))}
    </group>
  );
}

export function Bogie({x, wheelRot, axles = 3, motors = true}: {x: number; wheelRot: number; axles?: number; motors?: boolean}) {
  // CC206: bogie wheelbase 3.51m, wheel diameter 0.914m, gauge 1.067m; rail top y=0.34
  const xs = axles === 3 ? [-1.755, 0, 1.755] : [-1.25, 1.25];
  const len = axles === 3 ? 4.5 : 3.6;
  return (
    <group position={[x, 0, 0]}>
      {[1.34, -1.34].map((z) => (
        <group key={z}>
          <RB p={[0, 1.14, z]} s={[len, 0.22, 0.16]} m={MAT.frame} />
          <RB p={[0, 0.5, z]} s={[len, 0.18, 0.15]} m={MAT.frame} />
          {[-len / 2 + 0.14, len / 2 - 0.14].map((px) => <Box key={px} p={[px, 0.82, z]} s={[0.24, 0.78, 0.16]} m={MAT.frame} />)}
          {xs.map((ax) => (
            <group key={ax}>
              <RB p={[ax, 0.8, z]} s={[0.48, 0.48, 0.22]} m={MAT.dark} radius={0.08} />
              <Cyl p={[ax, 0.8, z + (z > 0 ? 0.14 : -0.14)]} args={[0.14, 0.14, 0.08, 18]} m={MAT.steel} r={[Math.PI / 2, 0, 0]} />
              <Spring p={[ax - 0.36, 1.0, z]} r={0.11} h={0.34} />
              <Spring p={[ax + 0.36, 1.0, z]} r={0.11} h={0.34} />
            </group>
          ))}
          <Cyl p={[-0.7, 0.86, z]} args={[0.05, 0.05, 1.0, 10]} m={MAT.steel} r={[0, 0, 0.7]} />
          <Cyl p={[0.7, 0.86, z]} args={[0.05, 0.05, 1.0, 10]} m={MAT.steel} r={[0, 0, -0.7]} />
          <Cyl p={[0, 1.3, z]} args={[0.15, 0.15, 0.65, 14]} m={MAT.dark} r={[0, 0, Math.PI / 2]} />
        </group>
      ))}
      <Box p={[0, 1.32, 0]} s={[1.0, 0.26, 2.2]} m={MAT.frame} />
      {[0.72, -0.72].map((z) => (
        <group key={z} position={[0, 1.38, z]}>
          <Cyl p={[0, 0, 0]} args={[0.32, 0.36, 0.3, 20]} m={MAT.rubber} />
          {[0.09, -0.02, -0.13].map((y) => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={MAT.dark}>
              <torusGeometry args={[0.345, 0.035, 8, 24]} />
            </mesh>
          ))}
        </group>
      ))}
      {xs.map((ax) => (
        <group key={ax} position={[ax, 0.797, 0]}>
          <Cyl p={[0, 0, 0]} args={[0.09, 0.09, 1.9, 14]} m={MAT.wheelSteel} r={[Math.PI / 2, 0, 0]} />
          <Wheel z={0.62} rot={wheelRot} />
          <Wheel z={-0.62} rot={wheelRot} />
          <mesh position={[0, 0, 0.32]} rotation={[Math.PI / 2, 0, wheelRot]} material={MAT.steel} castShadow>
            <cylinderGeometry args={[0.28, 0.28, 0.05, 28]} />
          </mesh>
          {motors && (
            <group position={[0.42, 0.12, 0]}>
              <Cyl p={[0, 0, 0]} args={[0.32, 0.32, 1.05, 18]} m={MAT.dark} r={[Math.PI / 2, 0, 0]} />
              {[0.34, 0, -0.34].map((z) => (
                <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]} material={MAT.frame}>
                  <torusGeometry args={[0.325, 0.03, 8, 24]} />
                </mesh>
              ))}
              <Box p={[0, 0.36, 0]} s={[0.44, 0.16, 0.55]} m={MAT.dark} />
            </group>
          )}
          <Tube points={[[0.62, 0.62, 0.78], [0.54, 0.28, 0.72], [0.47, 0.02, 0.67]]} radius={0.03} m={MAT.rust} />
        </group>
      ))}
    </group>
  );
}

// framed glass window unit, facing +z
function WindowUnit({p, w, h, r, wiper = false, mullion = false}: any) {
  return (
    <group position={p} rotation={r}>
      <RB p={[0, 0, -0.035]} s={[w + 0.13, h + 0.13, 0.07]} m={MAT.rubber} radius={0.06} />
      <mesh position={[0, 0, 0.012]} material={MAT.glassDark}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {/* reflection streak */}
      <mesh position={[-w * 0.18, 0, 0.02]} rotation={[0, 0, 0.5]}>
        <planeGeometry args={[w * 0.28, h * 1.25]} />
        <meshBasicMaterial color={0xcfe8ff} transparent opacity={0.28} depthWrite={false} />
      </mesh>
      {mullion && <Box p={[0, 0, 0.03]} s={[0.055, h, 0.04]} m={MAT.dark} />}
      <Box p={[0, -h / 2 - 0.045, 0.02]} s={[w + 0.16, 0.07, 0.09]} m={MAT.dark} />
      {wiper && (
        <group position={[-w * 0.28, -h / 2 + 0.04, 0.055]} rotation={[0, 0, -0.62]}>
          <Box p={[0, h * 0.3, 0]} s={[0.035, h * 0.62, 0.025]} m={MAT.dark} />
          <Box p={[0.02, h * 0.52, 0]} s={[0.05, h * 0.42, 0.03]} m={MAT.rubber} />
          <Cyl p={[0, 0, 0]} args={[0.045, 0.045, 0.06, 10]} m={MAT.dark} r={[Math.PI / 2, 0, 0]} />
        </group>
      )}
    </group>
  );
}

function Grille({p, w, h, r}: any) {
  const slats = Math.floor(h / 0.09);
  return (
    <group position={p} rotation={r}>
      <RB p={[0, 0, -0.03]} s={[w + 0.1, h + 0.1, 0.06]} m={MAT.dark} radius={0.04} />
      {Array.from({length: slats}).map((_, i) => (
        <Box key={i} p={[0, -h / 2 + 0.06 + i * 0.09, 0.015]} s={[w, 0.045, 0.03]} m={MAT.steel} r={[0.5, 0, 0]} />
      ))}
    </group>
  );
}

export function Locomotive({wheelRot, t}: {wheelRot: number; t: number}) {
  const side = useMemo(locoSideTex, []);
  const masinis = useMemo(masinisTex, []);
  const rough = useMemo(roughTex, []);
  const sideMat = useMemo(() => new THREE.MeshPhysicalMaterial({map: side, roughness: 0.42, roughnessMap: rough, metalness: 0.12, clearcoat: 0.35, clearcoatRoughness: 0.28, envMapIntensity: 0.9}), [side, rough]);
  const bob = Math.sin(t * 9) * 0.03;
  return (
    <group>
      {/* long hood with rounded edges */}
      <RB p={[-2.7, 2.32, 0]} s={[9.8, 2.0, 2.5]} m={MAT.white} radius={0.09} />
      {[1.265, -1.265].map((z) => (
        <mesh key={z} position={[-2.7, 2.32, z]} rotation={[0, z > 0 ? 0 : Math.PI, 0]} material={sideMat}>
          <planeGeometry args={[9.8, 2.0]} />
        </mesh>
      ))}
      <RB p={[-2.7, 3.4, 0]} s={[9.9, 0.18, 2.42]} m={MAT.roof} radius={0.07} />
      {/* hood doors with hinges + handles (geometry over livery) */}
      {[1.29, -1.29].map((z) => (
        <group key={z}>
          {[-6.9, -5.35, -3.8, -2.25, -0.7, 0.85].map((x) => (
            <group key={x}>
              <Box p={[x + 0.62, 2.45, z]} s={[0.05, 0.16, 0.05]} m={MAT.dark} />
              <Box p={[x - 0.55, 2.9, z]} s={[0.06, 0.2, 0.04]} m={MAT.steel} />
              <Box p={[x - 0.55, 2.05, z]} s={[0.06, 0.2, 0.04]} m={MAT.steel} />
            </group>
          ))}
          <Grille p={[-6.1, 2.78, z]} w={2.7} h={0.78} r={[0, z > 0 ? 0 : Math.PI, 0]} />
          <Grille p={[-2.2, 2.78, z]} w={2.2} h={0.78} r={[0, z > 0 ? 0 : Math.PI, 0]} />
        </group>
      ))}
      {/* radiator fans with blades + rings, exhaust, dynamic brake grid */}
      {[-6.2, -4.1, -2.0].map((x) => (
        <group key={x} position={[x, 3.52, 0]}>
          <Cyl p={[0, 0, 0]} args={[0.46, 0.5, 0.16, 24]} m={MAT.dark} />
          <mesh position={[0, 0.09, 0]} rotation={[Math.PI / 2, 0, 0]} material={MAT.steel}>
            <torusGeometry args={[0.42, 0.028, 8, 28]} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Box key={i} p={[0, 0.085, 0]} s={[0.8, 0.02, 0.11]} m={MAT.frame} r={[0, (i * Math.PI) / 3 + t * 14, 0.35]} />
          ))}
          <Cyl p={[0, 0.1, 0]} args={[0.13, 0.13, 0.1, 16]} m={MAT.dark} />
        </group>
      ))}
      <Cyl p={[0.7, 3.6, 0]} args={[0.19, 0.27, 0.32, 16]} m={MAT.dark} />
      <Cyl p={[0.7, 3.78, 0]} args={[0.23, 0.23, 0.06, 16]} m={MAT.rust} />
      {/* walkway deck + handrails */}
      <Box p={[0, 1.3, 0]} s={[15.6, 0.1, 2.78]} m={MAT.frame} />
      {[1.34, -1.34].map((z) => (
        <group key={z}>
          <Cyl p={[-2.7, 2.22, z]} args={[0.026, 0.026, 10.1, 8]} m={MAT.orange} r={[0, 0, Math.PI / 2]} />
          <Cyl p={[-2.7, 1.8, z]} args={[0.02, 0.02, 10.1, 8]} m={MAT.orange} r={[0, 0, Math.PI / 2]} />
          {[-7.5, -5.9, -4.3, -2.7, -1.1, 0.5, 2.0].map((x) => <Cyl key={x} p={[x, 1.78, z]} args={[0.024, 0.024, 0.94, 8]} m={MAT.orange} />)}
        </group>
      ))}
      {/* cab */}
      <RB p={[3.4, 2.48, 0]} s={[2.4, 2.42, 2.74]} m={MAT.white} radius={0.1} />
      <RB p={[3.4, 3.74, 0]} s={[2.55, 0.16, 2.86]} m={MAT.roof} radius={0.08} />
      {/* front windshields: two framed panes + wipers + number boards */}
      {[0.64, -0.64].map((z) => (
        <WindowUnit key={z} p={[4.62, 3.08, z]} w={1.0} h={0.95} r={[0, Math.PI / 2, 0]} wiper />
      ))}
      {[0.64, -0.64].map((z) => <RB key={z} p={[4.63, 3.66, z]} s={[0.06, 0.22, 0.8]} m={MAT.dark} radius={0.03} />)}
      {/* side cab windows; masinis inside behind glass */}
      {[1.39, -1.39].map((z) => (
        <WindowUnit key={z} p={[3.62, 3.08, z]} w={1.35} h={0.95} r={[0, z > 0 ? 0 : Math.PI, 0]} mullion />
      ))}
      <mesh position={[3.5, 2.9 + bob, 1.46]}>
        <planeGeometry args={[1.05, 1.05]} />
        <meshBasicMaterial map={masinis} transparent />
      </mesh>
      {/* cab door outline + handle + orange band */}
      {[1.385, -1.385].map((z) => (
        <group key={z}>
          <Box p={[2.55, 2.2, z]} s={[0.72, 2.0, 0.03]} m={MAT.white} />
          <Box p={[2.55, 2.2, z + (z > 0 ? 0.025 : -0.025)]} s={[0.64, 1.92, 0.02]} m={new THREE.MeshStandardMaterial({color: 0xdfe4e9, roughness: 0.45, metalness: 0.3})} />
          <WindowUnit p={[2.55, 2.82, z + (z > 0 ? 0.04 : -0.04)]} w={0.44} h={0.56} r={[0, z > 0 ? 0 : Math.PI, 0]} />
          <Box p={[2.8, 2.12, z + (z > 0 ? 0.06 : -0.06)]} s={[0.16, 0.045, 0.045]} m={MAT.dark} />
          <Box p={[3.4, 1.62, z]} s={[2.4, 0.6, 0.04]} m={MAT.orange} />
        </group>
      ))}
      {/* horns + bell + beacon */}
      {[0.35, -0.35].map((z) => (
        <group key={z} position={[3.0, 3.9, z]} rotation={[0, 0, Math.PI / 2.15]}>
          <Cyl p={[0, 0, 0]} args={[0.045, 0.045, 0.55, 10]} m={MAT.steel} />
          <Cyl p={[0, 0.34, 0]} args={[0.15, 0.05, 0.2, 14]} m={MAT.steel} />
        </group>
      ))}
      <mesh position={[4.15, 3.86, 0]} material={new THREE.MeshStandardMaterial({color: 0xc9a227, roughness: 0.3, metalness: 0.9})}>
        <sphereGeometry args={[0.14, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62]} />
      </mesh>
      {/* short nose with headlights, ditch lights, logo plate */}
      <RB p={[6.05, 2.0, 0]} s={[2.9, 1.55, 2.3]} m={MAT.white} radius={0.09} />
      <Box p={[7.52, 1.66, 0]} s={[0.05, 0.8, 2.05]} m={MAT.orange} />
      {[1.17, -1.17].map((z) => (
        <group key={z}>
          <Box p={[6.05, 1.62, z]} s={[2.85, 0.62, 0.04]} m={MAT.orange} />
          <Grille p={[6.5, 2.42, z]} w={1.1} h={0.42} r={[0, z > 0 ? 0 : Math.PI, 0]} />
        </group>
      ))}
      {[0.52, -0.52].map((z) => (
        <group key={z} position={[7.54, 2.48, z]}>
          <Cyl p={[0, 0, 0]} args={[0.17, 0.19, 0.12, 18]} m={MAT.dark} r={[0, 0, Math.PI / 2]} />
          <mesh position={[0.07, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <circleGeometry args={[0.135, 18]} />
            <meshStandardMaterial color={0xfff6c8} emissive={0xffe98a} emissiveIntensity={2.6} />
          </mesh>
        </group>
      ))}
      {[1.02, -1.02].map((z) => (
        <mesh key={z} position={[7.82, 1.32, z]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.09, 14]} />
          <meshStandardMaterial color={0xfff6c8} emissive={0xffdf7a} emissiveIntensity={1.8} />
        </mesh>
      ))}
      {/* frame, fuel tank, air reservoirs, battery boxes */}
      <Box p={[0, 1.16, 0]} s={[15.7, 0.28, 2.55]} m={MAT.frame} />
      <RB p={[-0.4, 0.72, 0]} s={[5.6, 0.66, 1.9]} m={MAT.dark} radius={0.16} />
      <Cyl p={[-0.4, 1.1, 0.7]} args={[0.09, 0.09, 0.16, 12]} m={MAT.steel} />
      {[3.1, -3.9].map((x) => <Cyl key={x} p={[x, 0.78, 0]} args={[0.32, 0.32, 1.9, 18]} m={MAT.dark} r={[Math.PI / 2, 0, 0]} />)}
      {[5.6, -6.4].map((x) => <RB key={x} p={[x, 0.8, 0]} s={[1.5, 0.58, 2.0]} m={MAT.frame} radius={0.05} />)}
      {/* steps with treads */}
      {[4.85, -7.3].map((x) => [0, 1, 2, 3].map((i) => (
        <Box key={`${x}-${i}`} p={[x, 0.34 + i * 0.3, 1.44]} s={[0.62, 0.06, 0.36]} m={MAT.steel} />
      )))}
      {/* coupler + hoses front */}
      <group position={[7.95, 1.02, 0]}>
        <Box p={[0, 0, 0]} s={[0.55, 0.24, 0.3]} m={MAT.dark} />
        <RB p={[0.36, 0, 0.1]} s={[0.34, 0.36, 0.42]} m={MAT.frame} radius={0.08} />
        <Tube points={[[0.1, -0.1, 0.42], [0.42, -0.42, 0.5], [0.62, -0.72, 0.44]]} radius={0.045} m={MAT.rubber} />
        <Tube points={[[0.1, -0.1, -0.42], [0.42, -0.42, -0.5], [0.62, -0.72, -0.44]]} radius={0.045} m={MAT.rubber} />
        <Cyl p={[0.64, -0.78, 0.44]} args={[0.06, 0.06, 0.16, 10]} m={MAT.steel} r={[0, 0, 0.5]} />
        <Cyl p={[0.64, -0.78, -0.44]} args={[0.06, 0.06, 0.16, 10]} m={MAT.steel} r={[0, 0, 0.5]} />
      </group>
      <Bogie x={4.335} wheelRot={wheelRot} axles={3} motors />
      <Bogie x={-4.335} wheelRot={wheelRot} axles={3} motors />
    </group>
  );
}

export function Car({x, label, wheelRot}: {x: number; label: string; wheelRot: number}) {
  const tex = useMemo(() => carSideTex(label), [label]);
  const rough = useMemo(roughTex, []);
  const sideMat = useMemo(() => new THREE.MeshPhysicalMaterial({map: tex, roughness: 0.36, roughnessMap: rough, metalness: 0.45, clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 1.0}), [tex, rough]);
  return (
    <group position={[x, 0, 0]}>
      <RB p={[0, 2.3, 0]} s={[13, 2.15, 2.86]} m={MAT.white} radius={0.12} />
      {[1.445, -1.445].map((z) => (
        <mesh key={z} position={[0, 2.3, z]} rotation={[0, z > 0 ? 0 : Math.PI, 0]} material={sideMat}>
          <planeGeometry args={[13, 2.15]} />
        </mesh>
      ))}
      {/* real framed windows over stainless side */}
      {[1.47, -1.47].map((z) => (
        <group key={z}>
          {Array.from({length: 12}).map((_, i) => (
            <WindowUnit key={i} p={[-4.95 + i * 0.9, 2.72, z]} w={0.64} h={0.78} r={[0, z > 0 ? 0 : Math.PI, 0]} />
          ))}
          {/* plug doors with windows + handles */}
          {[-6.0, 6.0].map((dx) => (
            <group key={dx}>
              <RB p={[dx, 2.22, z]} s={[0.8, 2.1, 0.06]} m={MAT.steel} radius={0.05} />
              <WindowUnit p={[dx, 2.84, z + (z > 0 ? 0.05 : -0.05)]} w={0.46} h={0.7} r={[0, z > 0 ? 0 : Math.PI, 0]} />
              <Box p={[dx + (dx > 0 ? -0.3 : 0.3), 2.2, z + (z > 0 ? 0.07 : -0.07)]} s={[0.05, 0.42, 0.05]} m={MAT.dark} />
            </group>
          ))}
        </group>
      ))}
      {/* curved roof + AC pods */}
      <mesh position={[0, 3.34, 0]} rotation={[0, 0, Math.PI / 2]} material={MAT.roof} castShadow>
        <cylinderGeometry args={[1.46, 1.46, 12.9, 28, 1, false, 0, Math.PI]} />
      </mesh>
      {[-4.2, -1.4, 1.4, 4.2].map((dx) => (
        <group key={dx}>
          <RB p={[dx, 3.86, 0]} s={[2.0, 0.3, 1.5]} m={MAT.roof} radius={0.1} />
          {[-0.6, 0, 0.6].map((o) => <Cyl key={o} p={[dx + o, 4.03, 0]} args={[0.21, 0.21, 0.07, 18]} m={MAT.dark} />)}
        </group>
      ))}
      {/* gangway bellows ends */}
      {[-6.58, 6.58].map((dx) => (
        <group key={dx}>
          {[0, 0.12, 0.24].map((o) => (
            <RB key={o} p={[dx + (dx > 0 ? o : -o), 2.32, 0]} s={[0.1, 2.15 - o, 2.2 - o]} m={MAT.rubber} radius={0.12} />
          ))}
          <WindowUnit p={[dx + (dx > 0 ? 0.3 : -0.3), 2.82, 0]} w={0.55} h={0.75} r={[0, dx > 0 ? Math.PI / 2 : -Math.PI / 2, 0]} />
        </group>
      ))}
      <Box p={[0, 1.14, 0]} s={[13.1, 0.26, 2.6]} m={MAT.frame} />
      {[-3.6, 0, 3.6].map((dx) => <RB key={dx} p={[dx, 0.76, 0]} s={[2.2, 0.55, 2.0]} m={MAT.dark} radius={0.06} />)}
      <Bogie x={4.6} wheelRot={wheelRot} axles={2} motors={false} />
      <Bogie x={-4.6} wheelRot={wheelRot} axles={2} motors={false} />
    </group>
  );
}
