import React from "react";
import { AbsoluteFill, Series } from "remotion";
import { Hook } from "./Hook";
import { Scane } from "./Scanes"
import { HOOK_FRAMES, SCANES } from "./data";

export type VideoProps = { scaneFrames: number[] };

export const Video: React.FC<VideoProps> = ({ scaneFrames }) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Series>
        <Series.Sequence durationInFrames={HOOK_FRAMES}>
          <Hook />
        </Series.Sequence>
        {SCANES.map((data, i) => (
          <Series.Sequence key={data.id} durationInFrames={scaneFrames[i]}>
            <Scane data={data} index={i} durationInFrames={scaneFrames[i]} />
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
  );
};