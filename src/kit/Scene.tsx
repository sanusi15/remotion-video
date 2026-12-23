import React from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';

type V3 = [number, number, number];
export type Shot = {from: V3; to: V3; look: V3};
export type Line = {at: number; until: number; text: string};

const Camera: React.FC<{shot: Shot}> = ({shot}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {camera} = useThree();
  const t = interpolate(frame, [0, durationInFrames], [0, 1], {easing: Easing.inOut(Easing.ease)});
  const [x, y, z] = shot.from.map((v, i) => v + (shot.to[i] - v) * t);
  camera.position.set(x, y, z);
  camera.lookAt(...shot.look);
  return null;
};

const Subtitle: React.FC<{lines: Line[]}> = ({lines}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const l = lines.find((i) => frame >= i.at && frame < i.until);
  if (!l) return null;
  const pop = spring({frame: frame - l.at, fps, config: {damping: 12, mass: 0.5}});
  return (
    <div style={{position: 'absolute', top: '69%', width: '100%', textAlign: 'center', transform: `scale(${0.7 + 0.3 * pop})`,
      font: '900 82px Poppins, Arial, sans-serif', color: '#fff', WebkitTextStroke: '14px #000', paintOrder: 'stroke fill'}}>
      {l.text}
    </div>
  );
};

export const Scene: React.FC<{shot: Shot; lines: Line[]; children: React.ReactNode}> = ({shot, lines, children}) => {
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: 'linear-gradient(#06294f 0%, #2f5f7e 30%, #5b7f86 40%)'}}>
      <div style={{position: 'absolute', left: 190, top: 180, width: 75, height: 75, borderRadius: '50%', background: '#dfe3ee', boxShadow: '0 0 50px #cdd8ff'}} />
      <ThreeCanvas width={width} height={height} camera={{fov: 40}}>
        <fog attach="fog" args={['#4a6c78', 14, 34]} />
        <ambientLight intensity={1.3} color="#b9c8e8" />
        <directionalLight position={[-4, 8, 5]} intensity={1.6} />
        <Camera shot={shot} />
        {children}
      </ThreeCanvas>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,10,25,0.6))'}} />
      <Subtitle lines={lines} />
    </AbsoluteFill>
  );
};
