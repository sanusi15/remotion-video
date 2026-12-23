import React from "react";
import { Composition } from "remotion";
import { PintuAir } from "./PintuAir";

export const DesaComposition: React.FC = () => (
    <Composition
        id="PintuAir"
        component={PintuAir}
        durationInFrames={180}
        fps={30}
        width={1080}
        height={1920}
    />
);