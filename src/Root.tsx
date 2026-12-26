import React from 'react';
import {Composition, AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig, interpolate, spring} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Scene3D} from './Scene';
import * as THREE from 'three';

const PHRASES: {start: number; end: number; words: {w: string; at: number; hot?: boolean}[]}[] = [
  {start: 0, end: 1.28, words: [{w: 'KERETA', at: 0}, {w: 'INI', at: 0.46}, {w: 'NARIK', at: 0.7}]},
  {start: 1.28, end: 2.3, words: [{w: 'RATUSAN', at: 1.28, hot: true}, {w: 'TON', at: 1.7, hot: true}]},
  {start: 2.3, end: 3.02, words: [{w: 'TAPI', at: 2.3}, {w: 'RODANYA', at: 2.56}]},
  {start: 3.02, end: 3.8, words: [{w: 'CUMA', at: 3.02}, {w: 'NEMPEL', at: 3.3}]},
  {start: 3.8, end: 4.18, words: [{w: 'KE', at: 3.8}, {w: 'REL', at: 3.95}]},
  {start: 4.18, end: 5.5, words: [{w: 'SEBESAR', at: 4.18}, {w: 'KOIN', at: 4.72, hot: true}]},
];

const Overlay: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const phrase = PHRASES.find((p) => t >= p.start && t < p.end) ?? PHRASES[PHRASES.length - 1];
  const chipIn = spring({frame: frame - 18, fps, config: {damping: 13, stiffness: 160}});
  const pop = interpolate(t - phrase.start, [0, 0.12], [0.82, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{pointerEvents: 'none', fontFamily: 'Arial, Helvetica, sans-serif'}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 42%, transparent 58%, rgba(6,18,32,0.34) 100%)'}} />
      <AbsoluteFill style={{opacity: 0.05, mixBlendMode: 'overlay', backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")`}} />
      <div style={{
        position: 'absolute', top: 54, left: 36, transform: `translateY(${(1 - chipIn) * -70}px) scale(${0.7 + chipIn * 0.3})`,
        background: 'rgba(10,32,64,0.88)', border: '3px solid #f26522', borderRadius: 18,
        padding: '12px 22px', color: '#fff', fontWeight: 900, fontSize: 34, letterSpacing: 1,
        boxShadow: '0 10px 28px rgba(0,0,0,0.35)',
      }}>
        CC206 <span style={{color: '#ffb03a'}}>• DEPO YK</span>
      </div>
      <div style={{
        position: 'absolute', left: 0, right: 0, bottom: 205, textAlign: 'center',
        transform: `scale(${pop})`, fontWeight: 900, fontSize: 66, letterSpacing: 0.5,
        WebkitTextStroke: '3px rgba(0,0,0,0.9)', paintOrder: 'stroke fill',
        textShadow: '0 4px 0 rgba(0,0,0,0.85), 0 10px 26px rgba(0,0,0,0.45)',
      }}>
        {phrase.words.map((word, i) => {
          const active = t >= word.at;
          return (
            <span key={i} style={{
              color: word.hot ? '#ffd23f' : active ? '#ffffff' : 'rgba(255,255,255,0.55)',
              margin: '0 10px', display: 'inline-block',
              transform: active && t - word.at < 0.16 ? 'translateY(-5px) scale(1.07)' : 'none',
            }}>{word.w}</span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const KeretaTest: React.FC = () => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{backgroundColor: '#5db3f0'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08, outputColorSpace: THREE.SRGBColorSpace}}>
        <Scene3D />
      </ThreeCanvas>
      <Overlay />
      <Audio src={staticFile('voice.wav')} />
    </AbsoluteFill>
  );
};

export const RemotionRoot: React.FC = () => (
  <Composition id="KeretaTest" component={KeretaTest} durationInFrames={165} fps={30} width={720} height={1280} />
);
