import React from "react";
import { MyComposition } from "./Composition";
import { SeaWallComposition } from "./seawall/seawall";
import { BuildingComposition } from "./building/building";
import { LockComposition } from "./brankas/Lock";
import { BalloonComposition } from "./balloon/Balloon";
import { BridgeComposition } from "./bridge/bridge";
import { LrtComposition } from "./lrt/Lrt";

export const RemotionRoot: React.FC = () => (
  <>
    <MyComposition />
    <SeaWallComposition />
    <BuildingComposition />
    <LockComposition />
    <BalloonComposition />
    <BridgeComposition />
    <LrtComposition />
  </>
);