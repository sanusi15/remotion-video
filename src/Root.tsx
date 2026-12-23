import React from "react";
import { MyComposition } from "./Composition";
import { SeaWallComposition } from "./seawall/seawall";
import { BuildingComposition } from "./building/building";
import { LockComposition } from "./brankas/Lock";
import { BalloonComposition } from "./balloon/Balloon";
import { BridgeComposition } from "./bridge/bridge";
import { LrtComposition } from "./lrt/Lrt";
import { DesaComposition } from "./kit/desa";
import { KopiComposition } from "./kopi/Kopi";
import { BendunganComposition } from "./bendungan/Bendungan";
import { MesinKopiComposition } from "./mesinkopi/MesinKopi";
import { BanjirComposition } from "./banjir/BanjirComposition";
import { PiramidaComposition } from "./piramida/PiramidaComposition";

export const RemotionRoot: React.FC = () => (
  <>
    <MyComposition />
    <SeaWallComposition />
    <BuildingComposition />
    <LockComposition />
    <BalloonComposition />
    <BridgeComposition />
    <LrtComposition />
    <DesaComposition />
    <KopiComposition />
    <BendunganComposition />
    <MesinKopiComposition />
    <BanjirComposition />
    <PiramidaComposition />
  </>
);