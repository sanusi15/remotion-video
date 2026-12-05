import React from "react";
import { AbsoluteFill, Audio, Series, interpolate, staticFile, useCurrentFrame } from "remotion";
import { SCENES, SceneData, TAIL } from "./data";
import { Karaoke, Title } from "./Overlay";
import { VISUALS } from "./Scenes";

export type TumblerProps = { audioFrames: number[] };

const SceneShell: React.FC<{ data: SceneData; af: number; index: number }> = ({ data, af, index }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  const Visual = VISUALS[index];
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Audio src={staticFile(data.audio)} />
      <Visual data={data} af={af} />
      <Title text={data.title} accent={data.accent} />
      <Karaoke text={data.narration} audioFrames={af} accent={data.accent} />
    </AbsoluteFill>
  );
};

export const TumblerVideo: React.FC<TumblerProps> = ({ audioFrames }) => (
  <AbsoluteFill style={{ backgroundColor: "#020617" }}>
    <Series>
      {SCENES.map((s, i) => (
        <Series.Sequence key={s.id} durationInFrames={audioFrames[i] + TAIL}>
          <SceneShell data={s} af={audioFrames[i]} index={i} />
        </Series.Sequence>
      ))}
    </Series>
  </AbsoluteFill>
);

