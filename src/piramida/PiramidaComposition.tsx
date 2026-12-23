import { useThree } from '@react-three/fiber';
import { getAudioDurationInSeconds } from '@remotion/media-utils';
import { ThreeCanvas } from '@remotion/three';
import {
  AbsoluteFill, Audio, CalculateMetadataFunction, Composition, Series, staticFile, useCurrentFrame, useVideoConfig,
} from 'remotion';
import { Caption } from '../banjir/Caption';
import { FPS, SCENES, SceneData } from './dataPiramida';
import { SCENE_MAP, SHOTS, Shot } from './ScenesPiramida';
import { mix, seg } from '../banjir/anim';

type Segment = { frames: number; hasAudio: boolean };
type Props = { segments: Segment[] };

// Durasi tiap scene mengikuti panjang audio; kalau file belum ada, pakai fallback
export const calcPiramida: CalculateMetadataFunction<Props> = async () => {
  const segments = await Promise.all(SCENES.map(async (s) => {
    try {
      const sec = await getAudioDurationInSeconds(staticFile(s.audio));
      return { frames: Math.ceil((sec + 0.3) * FPS), hasAudio: true };
    } catch {
      return { frames: s.fallback * FPS, hasAudio: false };
    }
  }));
  return { durationInFrames: segments.reduce((a, s) => a + s.frames, 0), props: { segments } };
};

const CamRig = ({ shot, t }: { shot: Shot; t: number }) => {
  const camera = useThree((s) => s.camera);
  camera.position.set(
    mix(shot.from[0], shot.to[0], t), mix(shot.from[1], shot.to[1], t), mix(shot.from[2], shot.to[2], t),
  );
  camera.lookAt(...shot.look);
  return null;
};

const Scene = ({ data, frames, hasAudio }: { data: SceneData; frames: number; hasAudio: boolean }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const p = f / Math.max(1, frames - 1);
  const shots = SHOTS[data.id];
  const i = Math.min(shots.length - 1, Math.floor(p * shots.length));
  const Set3D = SCENE_MAP[data.id];

  return (
    <AbsoluteFill style={{ background: 'linear-gradient(#f7f3ea 0%, #efe6d2 55%, #d9c49a 100%)' }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 42, position: shots[0].from }}>
        <CamRig shot={shots[i]} t={seg(p * shots.length - i, 0, 1)} />
        <ambientLight intensity={1.5} />
        <directionalLight position={[5, 10, 7]} intensity={1.6} castShadow
          shadow-mapSize={[2048, 2048]} shadow-radius={6}
          shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} />
        <Set3D p={p} f={f} />
      </ThreeCanvas>
      <AbsoluteFill style={{ boxShadow: 'inset 0 0 220px rgba(20,30,60,0.28)' }} />
      <Caption text={data.narasi} keys={data.kunci} duration={frames - 6} />
      {hasAudio && <Audio src={staticFile(data.audio)} />}
    </AbsoluteFill>
  );
};

const PiramidaVideo = ({ segments }: Props) => (
  <Series>
    {SCENES.map((s, i) => {
      const segment = segments[i] ?? { frames: s.fallback * FPS, hasAudio: false };
      return (
        <Series.Sequence key={s.id} durationInFrames={segment.frames}>
          <Scene data={s} frames={segment.frames} hasAudio={segment.hasAudio} />
        </Series.Sequence>
      );
    })}
  </Series>
);

export const PiramidaComposition = () => (
  <Composition
    id="Piramida"
    component={PiramidaVideo}
    calculateMetadata={calcPiramida}
    defaultProps={{ segments: [] }}
    durationInFrames={SCENES.reduce((total, s) => total + s.fallback * FPS, 0)}
    fps={FPS}
    width={1080}
    height={1920}
  />
);
