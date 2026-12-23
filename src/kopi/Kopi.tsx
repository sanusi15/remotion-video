import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, Composition, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Toon} from '../kit/Toon';
import {BEATS, SHOTS} from './story';
import {Cup, Mood, Person, Room, V3} from './Props';

const ramp = (s: number, a: number, b: number) => interpolate(s, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
const mix = (a: V3, b: V3, t: number) => a.map((v, i) => v + (b[i] - v) * t) as V3;
const at = <T,>(s: number, keys: [number, T][]) => keys.filter(([k]) => s >= k).pop()![1];

const World: React.FC = () => {
  const {fps} = useVideoConfig();
  const s = useCurrentFrame() / fps;
  const {camera} = useThree();
  const i = BEATS.filter(([t]) => s >= t).length - 1;
  const [start, shot] = BEATS[i];
  const [p, look] = SHOTS[shot] as [V3, V3];
  const push = ramp(s, start, BEATS[i + 1]?.[0] ?? 120) * 0.1;
  camera.position.set(...mix(p, look, push));
  camera.lookAt(...look);

  // Dimas minum 45-51, Raka minum 69-74, cangkir jatuh 79-81
  const dDrink = ramp(s, 45, 47) - ramp(s, 49, 51);
  const rDrink = ramp(s, 69, 71) - ramp(s, 74, 75);
  const stand = ramp(s, 84, 86) - ramp(s, 111, 113);
  const fall = ramp(s, 79, 81);
  const slump = ramp(s, 79, 90);
  const burn = ramp(s, 100, 103);

  const dCup = mix([0.55, 1.18, 0.7], [1.2, 2.0, 0.55], dDrink);
  let rCup = mix([-0.55, 1.18, 0.7], [-1.2, 2.0, 0.55], rDrink);
  if (s >= 79) rCup = mix([-0.7, 1.4, 0.9], [-0.7, 0.14, 2.1], fall * fall);

  const rMood = at<Mood>(s, [[0, 'tenang'], [16, 'marah'], [62, 'tenang'], [76, 'kaget'], [79, 'sakit'], [97, 'merem']]);
  const dMood = at<Mood>(s, [[0, 'tenang'], [29, 'senyum'], [57, 'tenang'], [84, 'marah'], [105, 'tenang'], [115, 'merem'], [117, 'senyum']]);

  return (
    <>
      <Room />
      <Person pos={[-1.35, 0, 0]} shirt="#8c2f2a" hair="#17120e" mood={rMood} lean={slump * 0.45}
        hand={s < 79 ? [rCup[0] - 0.14, rCup[1], rCup[2]] : [-1.3, 2 - slump * 0.6, 0.45]} />
      <Person pos={[1.35 + stand * 0.3, stand * 0.35, 0]} shirt="#27344f" hair="#3b2b1f" mood={dMood}
        hand={s < 86 ? [dCup[0] + 0.14, dCup[1], dCup[2]] : [1.1, 1.3 + stand * 0.4, 0.7]} />
      <Cup pos={dCup} tilt={dDrink * 0.6} steam={s < 45} />
      {s < 81 && <Cup pos={rCup} tilt={-rDrink * 0.6 - fall * 2} steam={s < 69} />}
      {s >= 81 && Array.from({length: 9}, (_, n) => (
        <Toon key={n} color="#eee6d8" position={[-0.7 + Math.cos(n * 2.4) * 0.07 * n, 0.04, 2.1 + Math.sin(n * 2.4) * 0.05 * n]}
          rotation={[n, n * 2, 0]} geo={<tetrahedronGeometry args={[0.09]} />} />
      ))}
      {burn < 1 && (
        <Toon color="#a8763e" position={mix([0, 1.09, 0.75], [1.9, 0.7, -2.35], burn)} rotation={[burn * 1.4, 0.2 + burn * 4, 0]}
          geo={<boxGeometry args={[0.6, 0.04, 0.44]} />} />
      )}
    </>
  );
};

const Kopi: React.FC = () => {
  const {width, height, fps} = useVideoConfig();
  const s = useCurrentFrame() / fps;
  const text = BEATS.filter(([t]) => s >= t).pop()![2];
  const flash = (s > 3 && s < 3.15) || (s > 75.8 && s < 76) ? 0.5 : 0;
  const blur = s >= 76 && s < 80 ? ramp(s, 76, 79) * 9 : 0;
  const card = ramp(s, 117.5, 119);
  const big: React.CSSProperties = {color: '#fff', font: '900 62px Poppins, Arial, sans-serif', textAlign: 'center', WebkitTextStroke: '12px #000', paintOrder: 'stroke fill'};
  return (
    <AbsoluteFill style={{background: '#06101c'}}>
      <AbsoluteFill style={{filter: `blur(${blur}px)`}}>
        <ThreeCanvas width={width} height={height} camera={{fov: 40}}>
          <ambientLight intensity={1.1} color="#aebbe0" />
          <directionalLight position={[-3, 6, 6]} intensity={1.3} />
          <World />
        </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 40%, rgba(0,0,8,0.75))'}} />
      <AbsoluteFill style={{background: '#dce8ff', opacity: flash}} />
      <div style={{...big, position: 'absolute', top: '73%', left: 80, right: 80}}>{text}</div>
      <AbsoluteFill style={{background: '#000', opacity: card, justifyContent: 'center'}}>
        <div style={big}>Kopi Terakhir<br />Pukul 02.00</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const KopiComposition: React.FC = () => (
  <Composition id="KopiTerakhir" component={Kopi} durationInFrames={3600} fps={30} width={1080} height={1920} />
);
