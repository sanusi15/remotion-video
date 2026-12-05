import React from "react";
import {
  AbsoluteFill,
  Audio,
  CalculateMetadataFunction,
  Composition,
  Sequence,
  interpolate,
  interpolateColors,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { ThreeCanvas } from "@remotion/three";
import { Quaternion, Vector3 } from "three";
import { FPS, HOOK_PAD, SwScane, narrationOf, tailFrame, useSW } from "../config";
import { Outro } from "../Outro";
import { CamRig, Karaoke, PAD, V3, Worker, clamp, eo, lerp, rnd, seg } from "../Composition";
import { LRT_HOOK, LRT_SCANES } from "./dataLrt";

/* =====================================================
   KONSTANTA
   ===================================================== */

const W = 1080;
const H = 1920;
const VY = 9; // tinggi permukaan jalur layang
const GIRD_Y = VY - 0.9; // pusat balok jembatan
const RAIL_TOP = 9.45; // puncak rel di jalur layang
const TZ = -2.4; // jalur utama (z)
const GAUGE = 0.72;

type LProps = { hookFrames: number; durs: number[] };

const calculateMetadata: CalculateMetadataFunction<LProps> = async () => {
  const hs = await getAudioDurationInSeconds(staticFile(LRT_HOOK.audio));
  const hookFrames = Math.ceil(hs * FPS) + HOOK_PAD;
  const durs = await Promise.all(
    LRT_SCANES.map(async (s) => {
      const sec = await getAudioDurationInSeconds(staticFile(s.audio));
      return Math.ceil(sec * FPS) + PAD;
    })
  );
  return {
    durationInFrames: hookFrames + durs.reduce((a, b) => a + b, 0),
    props: { hookFrames, durs },
  };
};

export const LrtComposition = () => (
  <Composition
    id="LRT"
    component={LrtVideo}
    durationInFrames={120 + LRT_SCANES.length * 750}
    fps={FPS}
    width={W}
    height={H}
    defaultProps={{ hookFrames: 120, durs: LRT_SCANES.map(() => 750) }}
    calculateMetadata={calculateMetadata}
  />
);

/* =====================================================
   PANGGUNG
   ===================================================== */

const LStage: React.FC<{
  pos: V3;
  target: V3;
  shake?: [number, number];
  sky?: [string, string];
  dim?: number;
  children: React.ReactNode;
}> = ({ pos, target, shake = [0, 0], sky = ["#4aa3f0", "#cfe8ff"], dim = 0, children }) => (
  <AbsoluteFill style={{ background: `linear-gradient(${sky[0]} 0%, ${sky[1]} 65%, #f6ecd6 100%)` }}>
    <div style={{ position: "absolute", inset: 0, transform: `translate(${shake[0]}px, ${shake[1]}px)` }}>
      <ThreeCanvas width={W} height={H} shadows camera={{ fov: 38, position: pos, near: 0.5, far: 900 }}>
        <CamRig pos={pos} target={target} />
        <ambientLight intensity={lerp(0.7, 0.4, dim)} />
        <hemisphereLight args={["#d6eaff", "#6b7a48", lerp(0.6, 0.35, dim)]} />
        <directionalLight
          position={[40, 70, 50]}
          intensity={lerp(2.3, 1.0, dim)}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-70}
          shadow-camera-right={70}
          shadow-camera-top={50}
          shadow-camera-bottom={-50}
          shadow-camera-near={1}
          shadow-camera-far={300}
          shadow-bias={-0.0005}
        />
        {children}
      </ThreeCanvas>
    </div>
  </AbsoluteFill>
);

// Hanya audio + visual + teks narasi (karaoke).
const LShell: React.FC<{
  data: SwScane;
  af: number;
  cam: { pos: V3; target: V3 };
  shake?: [number, number];
  sky?: [string, string];
  dim?: number;
  overlay?: React.ReactNode;
  children: React.ReactNode;
}> = ({ data, af, cam, shake, sky, dim, overlay, children }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 8], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      <Audio src={staticFile(data.audio)} />
      <LStage pos={cam.pos} target={cam.target} shake={shake} sky={sky} dim={dim}>{children}</LStage>
      <Karaoke text={narrationOf(data)} af={af} accent={data.accent} />
      {overlay}
    </AbsoluteFill>
  );
};

type SC = React.FC<{ data: SwScane; dur: number }>;

const camL = (tx: number, ty: number, tz: number, d: number, ang: number, pitch: number): { pos: V3; target: V3 } => ({
  pos: [tx + Math.sin(ang) * d * Math.cos(pitch), ty + d * Math.sin(pitch), tz + Math.cos(ang) * d * Math.cos(pitch)],
  target: [tx, ty, tz],
});

/* =====================================================
   KOTA, JALAN, BAWAH TANAH
   ===================================================== */

const HOUSE_COL = ["#e8d9c4", "#d9c7a8", "#c9d3dc", "#e7b9a3", "#cfd8c0"];
const BLD = Array.from({ length: 34 }).map((_, i) => ({
  x: -120 + ((i * 7.1) % 240),
  z: (i % 2 ? 1 : -1) * (15 + rnd(i) * 28),
  w: 5 + rnd(i + 3) * 8,
  d: 5 + rnd(i + 5) * 8,
  h: 6 + rnd(i + 7) * 20,
  c: Math.floor(rnd(i + 9) * 5),
}));

const City: React.FC<{ frame: number; xray?: number; flood?: number; cars?: boolean; night?: number; bld?: boolean }> = ({
  frame, xray = 0, flood = 0, cars = true, night = 0, bld = true,
}) => {
  const op = lerp(1, 0.3, xray);
  const tr = xray > 0.01;
  return (
    <>
      <mesh position={[0, -2.5, 0]} receiveShadow>
        <boxGeometry args={[300, 5, 220]} />
        <meshStandardMaterial color="#8a7e62" roughness={1} transparent={tr} opacity={op} />
      </mesh>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <boxGeometry args={[300, 0.04, 220]} />
        <meshStandardMaterial color="#7c9468" roughness={1} transparent={tr} opacity={op} />
      </mesh>
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[300, 0.06, 12]} />
        <meshStandardMaterial color="#3a3f47" roughness={1} transparent={tr} opacity={Math.max(op, 0.35)} />
      </mesh>
      {Array.from({ length: 30 }).map((_, i) => (
        <mesh key={i} position={[-145 + i * 10, 0.1, 0]}>
          <boxGeometry args={[4, 0.02, 0.25]} />
          <meshStandardMaterial color="#fde68a" transparent={tr} opacity={op} />
        </mesh>
      ))}
      {bld &&
        BLD.map((b, i) => (
          <mesh key={i} position={[b.x, b.h / 2, b.z]} castShadow receiveShadow>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial color={HOUSE_COL[b.c]} emissive="#ffcf70" emissiveIntensity={night * 0.4} roughness={0.85} />
          </mesh>
        ))}
      {cars &&
        Array.from({ length: 10 }).map((_, i) => {
          const dir = i % 2 ? 1 : -1;
          const x = -120 + ((frame * 0.5 * dir + i * 31 + 240 * 4) % 240);
          return (
            <mesh key={i} position={[x, 0.7, -dir * 2.6]} castShadow>
              <boxGeometry args={[3.2, 1.2, 1.6]} />
              <meshStandardMaterial color={["#ef4444", "#3b82f6", "#facc15", "#e5e7eb", "#22c55e"][i % 5]} metalness={0.4} roughness={0.5} />
            </mesh>
          );
        })}
      {flood > 0.01 && (
        <mesh position={[20, 0.1 + 0.25 * flood, 0]}>
          <boxGeometry args={[10 + flood * 40, 0.1 + 0.5 * flood, 12 + flood * 6]} />
          <meshStandardMaterial color="#5b8fc4" transparent opacity={0.75} depthWrite={false} />
        </mesh>
      )}
    </>
  );
};

const Link: React.FC<{ a: V3; b: V3; r?: number; color?: string; emissive?: string; ei?: number }> = ({
  a, b, r = 0.08, color = "#9ca3af", emissive, ei = 0.8,
}) => {
  const d = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  if (len < 0.001 || r <= 0.0005) return null;
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q} castShadow>
      <cylinderGeometry args={[r, r, len, 8]} />
      <meshStandardMaterial color={color} emissive={emissive ?? "#000000"} emissiveIntensity={emissive ? ei : 0} metalness={0.6} roughness={0.4} />
    </mesh>
  );
};

const Underground: React.FC<{ xray: number; hi: number; pipeX: number }> = ({ xray, hi, pipeX }) =>
  xray > 0.02 ? (
    <group scale={[1, 1, 1]}>
      <mesh position={[pipeX, -2.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 60, 14]} />
        <meshStandardMaterial color={interpolateColors(hi, [0, 1], ["#3b82f6", "#22d3ee"])} emissive="#22d3ee" emissiveIntensity={hi * 1.2} />
      </mesh>
      <mesh position={[pipeX - 7, -1.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 60, 10]} />
        <meshStandardMaterial color="#facc15" emissive="#f59e0b" emissiveIntensity={hi * 1.0} />
      </mesh>
      <mesh position={[0, -2.8, -9]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.45, 0.45, 160, 10]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
      {hi > 0.05 && (
        <mesh position={[pipeX, -1.6, 0]}>
          <boxGeometry args={[4, 3.4, 60]} />
          <meshStandardMaterial color="#ef4444" transparent opacity={0.16 * hi} depthWrite={false} />
        </mesh>
      )}
    </group>
  ) : null;

/* =====================================================
   JALUR LAYANG
   ===================================================== */

const Pier: React.FC<{ x: number; g: number }> = ({ x, g }) => {
  if (g <= 0.01) return null;
  const g1 = eo(seg(g, 0, 0.3));
  const g2 = eo(seg(g, 0.25, 0.8));
  const g3 = eo(seg(g, 0.75, 1));
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, 0.5 * g1, 0]} scale={[1, Math.max(g1, 0.001), 1]} castShadow receiveShadow>
        <boxGeometry args={[6, 1, 6]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.5 + 3.05 * g2, 0]} scale={[1, Math.max(g2, 0.001), 1]} castShadow>
        <cylinderGeometry args={[1.2, 1.4, 6.1, 20]} />
        <meshStandardMaterial color="#b4b8bf" roughness={0.85} />
      </mesh>
      <mesh position={[0, 6.9, 0]} scale={[Math.max(g3, 0.001), 1, 1]} castShadow>
        <boxGeometry args={[8, 0.6, 3.4]} />
        <meshStandardMaterial color="#a3a8b0" roughness={0.85} />
      </mesh>
    </group>
  );
};

const Girder: React.FC<{ x: number; y?: number; z?: number; rotY?: number; rotZ?: number; parapet?: number }> = ({
  x, y = GIRD_Y, z = 0, rotY = 0, rotZ = 0, parapet = 1,
}) => (
  <group position={[x, y, z]} rotation={[0, rotY, rotZ]}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[19.6, 1.8, 8.4]} />
      <meshStandardMaterial color="#c9cdd3" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
      <boxGeometry args={[19.6, 0.25, 9.4]} />
      <meshStandardMaterial color="#b7bbc2" roughness={0.9} />
    </mesh>
    {parapet > 0.01 &&
      [-4.55, 4.55].map((zz) => (
        <mesh key={zz} position={[0, 0.9 + 0.45 * parapet, zz]} scale={[1, Math.max(parapet, 0.001), 1]} castShadow>
          <boxGeometry args={[19.6, 0.9, 0.3]} />
          <meshStandardMaterial color="#d1d5db" roughness={0.9} />
        </mesh>
      ))}
  </group>
);

const MCrane: React.FC<{ base: V3; tip: V3; hookY?: number; tilt?: number }> = ({ base, tip, hookY, tilt = 0 }) => {
  const piv: V3 = [base[0], base[1] + 2.6, base[2]];
  return (
    <group>
      <group position={base} rotation={[0, 0, tilt]}>
        <mesh position={[0, 0.9, 0]} castShadow>
          <boxGeometry args={[7, 1.4, 3.2]} />
          <meshStandardMaterial color="#eab308" metalness={0.3} roughness={0.6} />
        </mesh>
        <mesh position={[2.6, 2.0, 0]} castShadow>
          <boxGeometry args={[1.8, 1.8, 3]} />
          <meshStandardMaterial color="#facc15" />
        </mesh>
        <mesh position={[-2.6, 2.0, 0]} castShadow>
          <boxGeometry args={[1.6, 1.6, 2.6]} />
          <meshStandardMaterial color="#6b7280" />
        </mesh>
        {[-2.4, 2.4].map((dx) =>
          [-1.7, 1.7].map((dz) => (
            <mesh key={`${dx}${dz}`} position={[dx, 0.35, dz]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.7, 0.7, 0.4, 12]} />
              <meshStandardMaterial color="#111827" />
            </mesh>
          ))
        )}
      </group>
      <Link a={piv} b={tip} r={0.3} color="#facc15" />
      {hookY !== undefined && <Link a={tip} b={[tip[0], hookY, tip[2]]} r={0.05} color="#e5e7eb" />}
    </group>
  );
};

/* =====================================================
   REL, KERETA, SINYAL
   ===================================================== */

const Rail: React.FC<{ x0: number; x1: number; z: number; color: string; buck: (x: number) => number; n?: number }> = ({
  x0, x1, z, color, buck, n = 56,
}) => {
  const sl = (x1 - x0) / n;
  return (
    <>
      {Array.from({ length: n }).map((_, i) => {
        const xc = x0 + (i + 0.5) * sl;
        const yaw = -Math.atan((buck(xc + 0.5) - buck(xc - 0.5)) / 1.0);
        return (
          <mesh key={i} position={[xc, RAIL_TOP - 0.08, z + buck(xc)]} rotation={[0, yaw, 0]} castShadow>
            <boxGeometry args={[sl * 1.06, 0.16, 0.12]} />
            <meshStandardMaterial color={color} metalness={0.85} roughness={0.3} />
          </mesh>
        );
      })}
    </>
  );
};

const Track: React.FC<{
  xa: number;
  xb: number;
  laid: number;
  heat?: number;
  buck?: (x: number) => number;
  clips?: number;
  third?: number;
  joints?: number;
}> = ({ xa, xb, laid, heat = 0, buck = () => 0, clips = 0, third = 0, joints = 0 }) => {
  const xe = xa + (xb - xa) * laid;
  if (xe - xa < 0.5) return null;
  const len = xe - xa;
  const col = interpolateColors(heat, [0, 1], ["#cbd5e1", "#f97316"]);
  return (
    <group>
      <mesh position={[(xa + xe) / 2, 9.1, 0]} receiveShadow>
        <boxGeometry args={[len, 0.2, 7.6]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.9} />
      </mesh>
      {[TZ, -TZ].map((zc) => (
        <group key={zc}>
          {zc === TZ ? (
            [-GAUGE, GAUGE].map((dz) => <Rail key={dz} x0={xa} x1={xe} z={zc + dz} color={col} buck={buck} n={Math.max(8, Math.round(len / 1.1))} />)
          ) : (
            [-GAUGE, GAUGE].map((dz) => (
              <mesh key={dz} position={[(xa + xe) / 2, RAIL_TOP - 0.08, zc + dz]}>
                <boxGeometry args={[len, 0.16, 0.12]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
              </mesh>
            ))
          )}
          {third > 0.01 && (
            <mesh position={[xa + (len * third) / 2, RAIL_TOP - 0.1, zc + (zc < 0 ? -1.6 : 1.6)]}>
              <boxGeometry args={[Math.max(len * third, 0.01), 0.14, 0.2]} />
              <meshStandardMaterial color="#facc15" emissive="#f59e0b" emissiveIntensity={0.5} />
            </mesh>
          )}
        </group>
      ))}
      {clips > 0.01 &&
        Array.from({ length: Math.floor((len / 1.6) * clips) }).map((_, i) =>
          [-GAUGE, GAUGE].map((dz) => (
            <mesh key={`${i}${dz}`} position={[xa + 0.8 + i * 1.6, RAIL_TOP - 0.2, TZ + dz]}>
              <boxGeometry args={[0.3, 0.12, 0.5]} />
              <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.7} />
            </mesh>
          ))
        )}
      {joints > 0.01 &&
        [xa + 0.5, xb - 0.5].map((jx) => (
          <mesh key={jx} position={[jx, RAIL_TOP + 0.05, TZ]} scale={[1, joints, 1]}>
            <boxGeometry args={[0.7, 0.3, 3.6]} />
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.0} />
          </mesh>
        ))}
    </group>
  );
};

// satu gerbong kereta LRT, panjang 18 m
const Car: React.FC<{
  build?: number;
  doors?: number;
  glow?: number;
  body?: string;
  accent?: string;
}> = ({ build = 1, doors = 0, glow = 0, body = "#f1f5f9", accent = "#2563eb" }) => {
  const under = eo(seg(build, 0, 0.2));
  const wall = eo(seg(build, 0.2, 0.5));
  const roof = eo(seg(build, 0.5, 0.62));
  const win = eo(seg(build, 0.6, 0.8));
  const bog = eo(seg(build, 0.78, 0.95));
  const paint = eo(seg(build, 0.85, 1));
  const col = interpolateColors(paint, [0, 1], ["#9ca3af", body]);
  return (
    <group>
      {under > 0.01 && (
        <mesh position={[0, 0.9, 0]} scale={[under, 1, 1]} castShadow>
          <boxGeometry args={[18, 0.5, 2.7]} />
          <meshStandardMaterial color="#4b5563" metalness={0.5} roughness={0.5} />
        </mesh>
      )}
      {wall > 0.01 && (
        <mesh position={[0, 1.15 + 1.3 * wall, 0]} scale={[1, Math.max(wall, 0.001), 1]} castShadow>
          <boxGeometry args={[18, 2.6, 2.8]} />
          <meshStandardMaterial color={col} metalness={0.3} roughness={0.45} />
        </mesh>
      )}
      {roof > 0.01 && (
        <mesh position={[0, 3.9, 0]} scale={[1, roof, 1]} castShadow>
          <boxGeometry args={[17.6, 0.35, 2.4]} />
          <meshStandardMaterial color="#d1d5db" metalness={0.4} roughness={0.5} />
        </mesh>
      )}
      {paint > 0.4 && (
        <mesh position={[0, 1.55, 0]}>
          <boxGeometry args={[18.02, 0.35, 2.82]} />
          <meshStandardMaterial color={accent} metalness={0.3} roughness={0.5} />
        </mesh>
      )}
      {win > 0.01 &&
        [-1, 1].map((sd) =>
          [-7, -3.5, 0, 3.5, 7].map((wx) => (
            <mesh key={`${sd}${wx}`} position={[wx, 2.75, sd * 1.41]} scale={[1, win, 1]}>
              <boxGeometry args={[2.0, 0.9, 0.05]} />
              <meshStandardMaterial color="#1e293b" emissive="#fde68a" emissiveIntensity={glow * 0.9} metalness={0.6} roughness={0.2} />
            </mesh>
          ))
        )}
      {win > 0.5 &&
        [-1, 1].map((sd) =>
          [-5.2, 5.2].map((dx) => (
            <group key={`${sd}${dx}`}>
              {[-1, 1].map((lr) => (
                <mesh key={lr} position={[dx + lr * doors * 0.65 + lr * 0.0, 2.2, sd * 1.42]}>
                  <boxGeometry args={[1.1, 2.2, 0.06]} />
                  <meshStandardMaterial color="#60a5fa" metalness={0.5} roughness={0.3} />
                </mesh>
              ))}
            </group>
          ))
        )}
      {win > 0.5 &&
        [-1, 1].map((sd) => (
          <group key={sd}>
            <mesh position={[sd * 9.02, 2.7, 0]}>
              <boxGeometry args={[0.05, 1.2, 2.2]} />
              <meshStandardMaterial color="#0f172a" metalness={0.6} roughness={0.2} />
            </mesh>
            {[-0.9, 0.9].map((dz) => (
              <mesh key={dz} position={[sd * 9.05, 1.5, dz]}>
                <sphereGeometry args={[0.16, 8, 8]} />
                <meshStandardMaterial color="#fffbe6" emissive="#fff3b0" emissiveIntensity={glow * 3} />
              </mesh>
            ))}
          </group>
        ))}
      {[-6, 6].map((bx) => (
        <group key={bx} position={[bx, 0.55, (1 - bog) * 6]}>
          <mesh castShadow>
            <boxGeometry args={[3.2, 0.45, 2.2]} />
            <meshStandardMaterial color="#374151" metalness={0.6} roughness={0.4} />
          </mesh>
          {[-0.9, 0.9].map((wx) =>
            [-GAUGE, GAUGE].map((wz) => (
              <mesh key={`${wx}${wz}`} position={[wx, -0.1, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.45, 0.45, 0.2, 14]} />
                <meshStandardMaterial color="#111827" metalness={0.7} roughness={0.35} />
              </mesh>
            ))
          )}
        </group>
      ))}
    </group>
  );
};

const Signal: React.FC<{ x: number; z: number; y: number; color: "red" | "green" | "yellow"; on?: number }> = ({ x, z, y, color, on = 1 }) => (
  <group position={[x, y, z]} scale={Math.max(on, 0.001)}>
    <mesh position={[0, 1.6, 0]} castShadow>
      <boxGeometry args={[0.18, 3.2, 0.18]} />
      <meshStandardMaterial color="#6b7280" />
    </mesh>
    <mesh position={[0, 3.4, 0]} castShadow>
      <boxGeometry args={[0.7, 1.4, 0.4]} />
      <meshStandardMaterial color="#111827" />
    </mesh>
    {(["red", "yellow", "green"] as const).map((c, i) => (
      <mesh key={c} position={[0, 3.85 - i * 0.45, 0.22]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial
          color={c === "red" ? "#ef4444" : c === "yellow" ? "#facc15" : "#22c55e"}
          emissive={c === "red" ? "#ef4444" : c === "yellow" ? "#facc15" : "#22c55e"}
          emissiveIntensity={c === color ? 3 : 0.1}
        />
      </mesh>
    ))}
  </group>
);

/* =====================================================
   HOOK
   ===================================================== */

const FullViaduct: React.FC<{ frame: number; train: number; night?: number }> = ({ frame, train, night = 0 }) => (
  <>
    {[-50, -30, -10, 10, 30, 50].map((x) => (
      <Pier key={x} x={x} g={1} />
    ))}
    {[-40, -20, 0, 20, 40].map((x) => (
      <Girder key={x} x={x} />
    ))}
    <Track xa={-49} xb={49} laid={1} third={1} />
    <group position={[train, RAIL_TOP, TZ]}>
      <Car glow={0.6 + night} />
    </group>
    <group position={[train - 19, RAIL_TOP, TZ]}>
      <Car glow={0.6 + night} />
    </group>
    <City frame={frame} night={night} />
  </>
);

const HookScene: React.FC<{ hookFrames: number }> = ({ hookFrames }) => {
  const frame = useCurrentFrame();
  const t = eo(frame / (hookFrames - 10));
  const cam = camL(lerp(-20, 10, t), 9, 0, lerp(80, 55, t), lerp(0.4, 1.0, t), 0.3);
  const train = lerp(-60, 60, eo(seg(frame, 0, hookFrames)));
  const flash = interpolate(frame, [0, 6], [0.9, 0], clamp);
  return (
    <AbsoluteFill>
      <Audio src={staticFile(LRT_HOOK.audio)} />
      <LStage pos={cam.pos} target={cam.target} sky={["#ff9a5a", "#ffe6b3"]}>
        <FullViaduct frame={frame} train={train} />
      </LStage>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
      <Karaoke text={LRT_HOOK.narration} af={hookFrames - HOOK_PAD} accent="#facc15" size={92} top={1290} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCANE 1: pemetaan rute → bor menghantam pipa, banjir → radar bawah tanah, tiang digeser
   ===================================================== */

const S1: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const PX = 20;

  const xray = phase === 0 ? 0 : phase === 1 ? eo(seg(p1, 0, 0.12)) : 1;
  const droneX = phase === 0 ? lerp(-45, 45, eo(seg(p0, 0.02, 0.7))) : 45;
  const mapped = phase === 0 ? eo(seg(p0, 0.02, 0.7)) : 1;
  const route = phase === 0 ? eo(seg(p0, 0.55, 0.97)) : 1;

  const drillDown = phase === 1 ? eo(seg(p1, 0.12, 0.45)) : 0;
  const burst = phase === 1 ? seg(p1, 0.45, 1) : phase === 2 ? 1 - eo(seg(p2, 0, 0.25)) : 0;
  const flood = phase === 1 ? eo(seg(p1, 0.5, 1)) : phase === 2 ? 1 - eo(seg(p2, 0.05, 0.4)) : 0;

  const scanX = phase === 2 ? lerp(8, 34, eo(seg(p2, 0.1, 0.6))) : 0;
  const hi = phase === 2 ? eo(seg(p2, 0.35, 0.7)) : 0;
  const markerNew = phase === 2 ? eo(seg(p2, 0.6, 0.8)) : 0;
  const rigX = phase === 2 ? lerp(PX, 27, eo(seg(p2, 0.65, 0.8))) : PX;
  const drill2 = phase === 2 ? eo(seg(p2, 0.8, 0.97)) : 0;
  const tip = phase === 1 ? lerp(2, -2.6, drillDown) : phase === 2 ? lerp(2, -4.5, drill2) : 2;
  const focus = phase === 0 ? lerp(0, 0, 0) : 20;
  const cam = phase === 0 ? camL(0, 0, 0, 120, 0.7, 0.62) : camL(focus + 2, 0, 0, 58, 0.75, 0.5);
  const shake: [number, number] = [phase === 1 && burst > 0 && burst < 0.5 ? Math.sin(frame * 3) * 6 : 0, 0];
  const markers = [-40, -20, 0, 20, 40];

  return (
    <LShell data={data} af={af} cam={cam} shake={shake}>
      <City frame={frame} xray={xray} flood={flood} cars={flood < 0.3} />
      <Underground xray={xray} hi={hi} pipeX={PX} />

      {/* drone + pemindaian laser */}
      {phase === 0 && (
        <group position={[droneX, 22, 0]}>
          <mesh castShadow>
            <boxGeometry args={[2.4, 0.7, 2.4]} />
            <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.4} />
          </mesh>
          {[[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8]].map(([dx, dz], i) => (
            <mesh key={i} position={[dx, 0.5, dz]} rotation={[0, frame * 1.2, 0]}>
              <boxGeometry args={[2.2, 0.06, 0.25]} />
              <meshStandardMaterial color="#e5e7eb" />
            </mesh>
          ))}
          <mesh position={[0, -11, 0]}>
            <cylinderGeometry args={[0.2, 6, 22, 16, 1, true]} />
            <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={0.8} transparent opacity={0.22} depthWrite={false} />
          </mesh>
        </group>
      )}
      {/* area terpetakan (jaring biru) */}
      {mapped > 0.01 && (
        <mesh position={[(-45 + droneX) / 2 - 0, 0.2, 0]}>
          <boxGeometry args={[Math.max(droneX + 45, 0.01), 0.04, 30]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.5} transparent opacity={0.22} depthWrite={false} />
        </mesh>
      )}
      {/* garis rute + penanda tiang */}
      {route > 0.01 && (
        <mesh position={[-45 + 45 * route, 0.35, 0]}>
          <boxGeometry args={[90 * route, 0.25, 1.0]} />
          <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={1.4} />
        </mesh>
      )}
      {markers.map((x) => {
        const g = eo(seg(route, (x + 45) / 90 - 0.05, (x + 45) / 90 + 0.1));
        if (g <= 0.01) return null;
        const moved = x === PX && phase === 2 ? 1 - markerNew : 1;
        return (
          <mesh key={x} position={[x, 1.2, 0]} scale={g * (x === PX ? moved : 1)}>
            <coneGeometry args={[0.8, 2.4, 8]} />
            <meshStandardMaterial color={x === PX && phase !== 0 ? "#ef4444" : "#fb923c"} emissive="#f97316" emissiveIntensity={0.8} />
          </mesh>
        );
      })}
      {markerNew > 0.01 && (
        <mesh position={[27, 1.2, 0]} scale={markerNew}>
          <coneGeometry args={[0.8, 2.4, 8]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.2} />
        </mesh>
      )}

      {/* rig bor */}
      {phase !== 0 && (
        <group position={[rigX, 0, 0]}>
          <mesh position={[0, 0.7, 0]} castShadow>
            <boxGeometry args={[4, 1.2, 3]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.3} roughness={0.6} />
          </mesh>
          <mesh position={[0, 5, -1]} castShadow>
            <boxGeometry args={[0.6, 8, 0.6]} />
            <meshStandardMaterial color="#facc15" />
          </mesh>
          <mesh position={[0, (tip + 7) / 2, 0]} rotation={[0, frame * 0.6, 0]} castShadow>
            <cylinderGeometry args={[0.35, 0.35, 7 - tip, 10]} />
            <meshStandardMaterial color="#4b5563" metalness={0.7} roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* air menyembur dari pipa yang tertembus */}
      {phase !== 0 && burst > 0.02 &&
        Array.from({ length: 26 }).map((_, i) => {
          const u = (frame * 0.05 + i / 26) % 1;
          const a = i * 2.4;
          return (
            <mesh key={i} position={[PX + Math.cos(a) * u * 3, 0.3 + Math.sin(u * Math.PI) * 9 * burst, Math.sin(a) * u * 3]}>
              <sphereGeometry args={[0.2, 6, 6]} />
              <meshStandardMaterial color="#93c5fd" emissive="#60a5fa" emissiveIntensity={0.6} transparent opacity={0.85} />
            </mesh>
          );
        })}

      {/* radar penembus tanah */}
      {phase === 2 && scanX > 0.01 && (
        <group position={[scanX, 0, 0]}>
          <mesh position={[0, 0.7, 0]} castShadow>
            <boxGeometry args={[2.2, 0.7, 1.4]} />
            <meshStandardMaterial color="#1d4ed8" metalness={0.4} roughness={0.5} />
          </mesh>
          <mesh position={[-1.4, 1.6, 0]}>
            <boxGeometry args={[0.1, 1.8, 0.1]} />
            <meshStandardMaterial color="#9ca3af" />
          </mesh>
          <mesh position={[0, -2, 0]}>
            <cylinderGeometry args={[0.3, 4, 5.5, 18, 1, true]} />
            <meshStandardMaterial color="#4ade80" emissive="#22c55e" emissiveIntensity={0.9} transparent opacity={0.22} depthWrite={false} />
          </mesh>
          <Worker p={[-2.6, 0, 0]} yaw={Math.PI / 2} t={frame} s={0.7} vest="#22c55e" />
        </group>
      )}
    </LShell>
  );
};

/* =====================================================
   SCANE 2: tiang & balok → balok berayun tertiup angin → rangka peluncur
   ===================================================== */

const XS = [-30, -10, 10, 30];

const S2: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = camL(0, 6, 0, 78, 0.85, 0.32);

  const pierG = XS.map((_, i) => (phase === 0 ? eo(seg(p0, i * 0.1, i * 0.1 + 0.25)) : 1));
  const L0 = phase === 0 ? eo(seg(p0, 0.55, 0.95)) : 1;
  const gp = (L: number) => {
    const y = lerp(1.0, GIRD_Y + 3, eo(seg(L, 0, 0.6))) - lerp(0, 3, eo(seg(L, 0.7, 1)));
    const z = lerp(-13, 0, eo(seg(L, 0.35, 0.85)));
    return { y, z };
  };

  // girder 0
  const g0 = phase === 0 ? gp(L0) : { y: GIRD_Y, z: 0 };
  const g0Placed = L0 >= 1 || phase !== 0;

  // problem: girder 1 diangkat, angin
  const L1 = phase === 1 ? eo(seg(p1, 0.05, 0.6)) : 0;
  const A = phase === 1 ? 2.2 * eo(seg(p1, 0.25, 0.6)) : 0;
  const sway = A * Math.sin(frame * 0.18);
  const g1p = gp(L1 * 0.999);
  const g1Y = phase === 1 ? Math.max(g1p.y - (p1 > 0.6 ? 0 : 0), GIRD_Y + 0.4) : GIRD_Y;
  const hitSpark = phase === 1 && A > 1.6 && Math.abs(sway) > 1.8;

  // solusi: gantry
  const gantryG = phase === 2 ? eo(seg(p2, 0, 0.2)) : 0;
  const slide = phase === 2 ? eo(seg(p2, 0.15, 0.35)) : 0;
  const hoist = phase === 2 ? eo(seg(p2, 0.35, 0.45)) : 0;
  const trolley = phase === 2 ? eo(seg(p2, 0.45, 0.6)) : 0;
  const lower = phase === 2 ? eo(seg(p2, 0.6, 0.75)) : 0;
  const g1x = phase === 2 ? lerp(-22, -8, slide) + lerp(0, 8, trolley) : 0;
  const g1y2 = phase === 2 ? lerp(VY + 1.0, VY + 3.5, hoist) - lerp(0, VY + 3.5 - GIRD_Y, lower) : GIRD_Y;
  const g1Placed2 = phase === 2 && lower >= 1;
  const g2drop = phase === 2 ? eo(seg(p2, 0.78, 0.97)) : 0;

  const g1Render = phase === 1 ? { x: sway, y: g1Y, z: gp(L1).z, rotY: A * 0.1 * Math.sin(frame * 0.18), rotZ: A * 0.03 * Math.sin(frame * 0.18 + 1) } : phase === 2 ? { x: g1x, y: g1y2, z: 0, rotY: 0, rotZ: 0 } : null;
  const showG1 = phase !== 0;

  return (
    <LShell data={data} af={af} cam={cam} shake={[hitSpark ? Math.sin(frame * 3) * 5 : 0, 0]}>
      <City frame={frame} />
      {XS.map((x, i) => (
        <Pier key={x} x={x} g={pierG[i]} />
      ))}
      {/* girder 0 (sudah terpasang atau sedang diangkat) */}
      {pierG[0] > 0.99 && pierG[1] > 0.99 && (
        <Girder x={-20} y={g0.y} z={g0.z} parapet={g0Placed ? 1 : 0} />
      )}
      {phase === 0 && L0 > 0 && L0 < 1 &&
        [-27, -13].map((cx) => (
          <MCrane key={cx} base={[cx, 0, -18]} tip={[cx, g0.y + 7, g0.z - 1]} hookY={g0.y + 1} />
        ))}
      {phase === 0 && L0 <= 0 &&
        [-27, -13].map((cx) => <MCrane key={cx} base={[cx, 0, -18]} tip={[cx, 14, -13]} />)}

      {/* girder 1 */}
      {showG1 && g1Render && <Girder x={g1Render.x} y={g1Render.y} z={g1Render.z} rotY={g1Render.rotY} rotZ={g1Render.rotZ} parapet={g1Placed2 ? 1 : 0} />}
      {phase === 1 && L1 > 0.01 &&
        [-7, 7].map((dx) => (
          <MCrane key={dx} base={[dx, 0, -18]} tip={[sway + dx * 0.9, g1Y + 7, g1p.z - 1]} hookY={g1Y + 1} tilt={A * 0.03 * Math.sin(frame * 0.18)} />
        ))}
      {phase === 1 && L1 <= 0.01 &&
        [-7, 7].map((dx) => <MCrane key={dx} base={[dx, 0, -18]} tip={[dx, 14, -13]} />)}
      {hitSpark &&
        Array.from({ length: 12 }).map((_, i) => {
          const u = (frame * 0.12 + i / 12) % 1;
          return (
            <mesh key={i} position={[9.8 + Math.cos(i * 2.2) * u * 2, 7.3 + u * 1.5, Math.sin(i * 2.2) * u * 2]}>
              <sphereGeometry args={[0.1, 6, 6]} />
              <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={2.5} />
            </mesh>
          );
        })}
      {phase === 1 && A > 0.2 &&
        Array.from({ length: 20 }).map((_, i) => {
          const x = -30 + ((frame * 1.0 + i * 5) % 60);
          return (
            <mesh key={i} position={[x, 8 + rnd(i) * 10, -10 + rnd(i + 3) * 20]}>
              <boxGeometry args={[3, 0.05, 0.05]} />
              <meshStandardMaterial color="#ffffff" transparent opacity={0.6} />
            </mesh>
          );
        })}

      {/* girder 2 (setelah rangka peluncur) */}
      {g2drop > 0.01 && <Girder x={20} y={GIRD_Y + (1 - g2drop) * 4} />}

      {/* rangka peluncur + kabel + tali penuntun */}
      {gantryG > 0.01 && (
        <group scale={[1, gantryG, 1]} position={[0, 0, 0]}>
          {[-10, 30].map((lx) => (
            <mesh key={lx} position={[lx, 7.2 + 4.4, 0]} castShadow>
              <boxGeometry args={[1.4, 8.8, 7]} />
              <meshStandardMaterial color="#facc15" metalness={0.3} roughness={0.6} />
            </mesh>
          ))}
          {[-3.4, 3.4].map((z) => (
            <group key={z}>
              <mesh position={[8, VY + 7.4, z]} castShadow>
                <boxGeometry args={[44, 0.5, 0.5]} />
                <meshStandardMaterial color="#facc15" metalness={0.3} roughness={0.6} />
              </mesh>
              <mesh position={[8, VY + 5.6, z]} castShadow>
                <boxGeometry args={[44, 0.4, 0.4]} />
                <meshStandardMaterial color="#eab308" metalness={0.3} roughness={0.6} />
              </mesh>
              {Array.from({ length: 11 }).map((_, i) => (
                <Link key={i} a={[-14 + i * 4, VY + 5.6, z]} b={[-12 + i * 4, VY + 7.4, z]} r={0.12} color="#eab308" />
              ))}
            </group>
          ))}
        </group>
      )}
      {phase === 2 && gantryG > 0.9 && !g1Placed2 && (
        <>
          {[-5, 5].map((dx) => (
            <Link key={dx} a={[g1x + dx, VY + 7.2, 0]} b={[g1x + dx, g1y2 + 1.0, 0]} r={0.06} color="#e5e7eb" />
          ))}
          {[-1, 1].map((sd) =>
            [-4.2, 4.2].map((zz) => (
              <Link key={`${sd}${zz}`} a={[g1x + sd * 9.6, g1y2, zz]} b={[g1x + sd * 12.5, 7.6, zz * 1.3]} r={0.035} color="#fde68a" />
            ))
          )}
          <Worker p={[g1x - 12, 7.2, 5.4]} yaw={0.4} t={0} s={0.7} vest="#f97316" />
          <Worker p={[g1x + 12, 7.2, 5.4]} yaw={-0.4} t={0} s={0.7} vest="#22c55e" />
        </>
      )}
    </LShell>
  );
};

/* =====================================================
   SCANE 3: rel & rel listrik → rel memuai melengkung, kereta tergelincir → rel dilas + pengikat
   ===================================================== */

const S3: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
  const cam = camL(0, 9, 0, 54, 0.9, 0.38);

  const laid = phase === 0 ? eo(seg(p0, 0, 0.7)) : 1;
  const third = phase === 0 ? eo(seg(p0, 0.5, 0.9)) : 1;
  const sig = phase === 0 ? eo(seg(p0, 0.8, 1)) : 1;

  const heat = phase === 1 ? eo(seg(p1, 0.1, 0.55)) : phase === 2 ? 1 - eo(seg(p2, 0, 0.3)) : 0;
  const BA = phase === 1 ? 1.3 * eo(seg(p1, 0.35, 0.65)) : phase === 2 ? 1.3 * (1 - eo(seg(p2, 0.1, 0.35))) : 0;
  const buck = (x: number) => BA * Math.exp(-(((x - 3) / 7) ** 2));
  const clips = phase === 2 ? eo(seg(p2, 0.4, 0.85)) : 0;
  const joints = phase === 2 ? eo(seg(p2, 0.8, 0.92)) : 0;

  // kereta
  let carX = -40;
  let roll = 0;
  let off = 0;
  let showCar = false;
  if (phase === 1 && p1 > 0.4) {
    showCar = true;
    carX = lerp(-34, 2, eo(seg(p1, 0.5, 0.85)));
    const r = eo(seg(p1, 0.78, 0.95));
    roll = 0.4 * r;
    off = -0.8 * r;
  }
  if (phase === 2 && p2 > 0.7) {
    showCar = true;
    carX = lerp(-34, 34, eo(seg(p2, 0.7, 1)));
  }
  const weldX = phase === 2 ? lerp(-28, 28, eo(seg(p2, 0.2, 0.75))) : 0;
  const shake: [number, number] = [phase === 1 && roll > 0.05 ? Math.sin(frame * 3) * 6 : 0, 0];
  const sunI = phase === 1 ? eo(seg(p1, 0, 0.3)) : 0;

  return (
    <LShell data={data} af={af} cam={cam} shake={shake}>
      <City frame={frame} />
      {[-30, -10, 10, 30].map((x) => (
        <Pier key={x} x={x} g={1} />
      ))}
      {[-20, 0, 20].map((x) => (
        <Girder key={x} x={x} />
      ))}
      <Track xa={-29} xb={29} laid={laid} heat={heat} buck={buck} clips={clips} third={third} joints={joints} />
      {sig > 0.01 && [-20, 0, 20].map((x) => <Signal key={x} x={x} z={4.1} y={VY + 0.4} color="green" on={sig} />)}

      {/* pekerja memasang rel */}
      {phase === 0 && (
        <>
          <Worker p={[-29 + 58 * laid + 1.5, 9.2, TZ + 1.4]} yaw={-Math.PI / 2} t={frame} s={0.7} vest="#f97316" />
          <Worker p={[-29 + 58 * laid + 3, 9.2, TZ - 1.4]} yaw={-Math.PI / 2} t={frame + 8} s={0.7} vest="#22c55e" />
        </>
      )}

      {/* matahari terik */}
      {sunI > 0.01 && (
        <mesh position={[-25, 40, -20]}>
          <sphereGeometry args={[3 + sunI, 20, 20]} />
          <meshStandardMaterial color="#fde047" emissive="#facc15" emissiveIntensity={3 * sunI} />
        </mesh>
      )}
      {/* riak panas di atas rel */}
      {phase === 1 && heat > 0.2 &&
        Array.from({ length: 16 }).map((_, i) => {
          const u = (frame * 0.03 + i / 16) % 1;
          return (
            <mesh key={i} position={[-16 + i * 2.2, RAIL_TOP + u * 3, TZ + Math.sin(i) * 0.8]}>
              <sphereGeometry args={[0.2 * (1 - u), 6, 6]} />
              <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={1.4} transparent opacity={0.6 * heat * (1 - u)} depthWrite={false} />
            </mesh>
          );
        })}

      {/* kereta */}
      {showCar && (
        <group position={[carX, RAIL_TOP, TZ + off]} rotation={[roll, off * 0.15, 0]}>
          <Car glow={0.5} />
        </group>
      )}
      {phase === 1 && roll > 0.05 &&
        Array.from({ length: 12 }).map((_, i) => {
          const u = (frame * 0.1 + i / 12) % 1;
          return (
            <mesh key={i} position={[carX + 6 + Math.cos(i * 2.1) * u * 2, RAIL_TOP + 0.3 + u * 1.2, TZ + off + Math.sin(i * 2.1) * u]}>
              <sphereGeometry args={[0.1, 6, 6]} />
              <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={2.5} />
            </mesh>
          );
        })}

      {/* las rel menyambung */}
      {phase === 2 && weldX !== 0 && p2 < 0.78 && (
        <group position={[weldX, RAIL_TOP, TZ]}>
          <mesh position={[0, 0.5, 0]}>
            <boxGeometry args={[1.2, 0.8, 1.0]} />
            <meshStandardMaterial color="#1d4ed8" metalness={0.4} roughness={0.5} />
          </mesh>
          {Array.from({ length: 10 }).map((_, i) => {
            const u = (frame * 0.15 + i / 10) % 1;
            return (
              <mesh key={i} position={[Math.cos(i * 2.4) * u * 1.4, 0.2 + u * 1.2, Math.sin(i * 2.4) * u * 1.0]}>
                <sphereGeometry args={[0.07, 6, 6]} />
                <meshStandardMaterial color="#fff7ae" emissive="#fde047" emissiveIntensity={3} />
              </mesh>
            );
          })}
        </group>
      )}
    </LShell>
  );
};

/* =====================================================
   SCANE 4: kereta dibuat di pabrik → diangkat dari satu titik, miring → balok pengangkat
   ===================================================== */

const S4: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);

  // fokus kamera mengikuti: pabrik → perjalanan → depo
  const fx = phase === 0 ? (p0 < 0.45 ? -70 : lerp(-70, 24, eo(seg(p0, 0.45, 0.85)))) : 24;
  const cam = camL(fx, 2, 4, 66, 0.55, 0.3);

  const build = phase === 0 ? eo(seg(p0, 0.02, 0.4)) : 1;
  const onTruck = phase === 0 ? eo(seg(p0, 0.4, 0.46)) : 1;
  const trk = phase === 0 ? lerp(-70, 20, eo(seg(p0, 0.45, 0.85))) : 20;
  const carZ0 = 10;

  // pembukaan: kereta di pabrik atau di truk
  let cx = trk;
  let cy = lerp(0.4, 1.0, onTruck);
  let cz = carZ0;
  let pitch = 0;
  let pivot = false;
  let hookTip: V3 = [26, 14, 12];
  let hookY: number | undefined;
  let spreader = 0;
  let rollRail = 0;
  let glowRail = 0;

  if (phase === 1) {
    const attach = eo(seg(p1, 0, 0.25));
    const lift = eo(seg(p1, 0.25, 0.6));
    const swing = eo(seg(p1, 0.6, 0.8));
    const hit = seg(p1, 0.8, 1);
    pivot = true;
    pitch = 0.5 * lift - 0.2 * hit;
    cy = 1.0 + 1.5 * eo(seg(p1, 0.5, 0.7)) - 1.3 * hit;
    cz = lerp(carZ0, -2, swing);
    cx = 20 + 3 * swing;
    const frontX = cx - 9 + 18 * Math.cos(pitch);
    const frontY = cy + 18 * Math.sin(pitch);
    hookTip = [frontX, frontY + 9 + 4 * (1 - attach), cz];
    hookY = frontY + 1.2;
  }
  if (phase === 2) {
    const lift = eo(seg(p2, 0.1, 0.35));
    const move = eo(seg(p2, 0.35, 0.6));
    const lower = eo(seg(p2, 0.6, 0.8));
    cy = lerp(1.0, 8, lift) - lerp(0, 8 - 0.3, lower);
    cz = lerp(carZ0, -2, move);
    cx = lerp(20, 26, move) + lerp(0, 10, eo(seg(p2, 0.88, 1)));
    spreader = eo(seg(p2, 0.0, 0.1));
    hookTip = [cx, cy + 12, cz];
    hookY = cy + 5.2;
    glowRail = lower;
    rollRail = eo(seg(p2, 0.88, 1));
  }
  const hitSpark = phase === 1 && p1 > 0.82;
  const shake: [number, number] = [hitSpark ? Math.sin(frame * 3) * 7 : 0, 0];
  const truckX = phase === 2 ? lerp(20, 60, eo(seg(p2, 0.4, 0.9))) : trk;
  const showTruck = !(phase === 0 && p0 < 0.4);

  return (
    <LShell data={data} af={af} cam={cam} shake={shake}>
      {/* tanah, jalan, pabrik, depo */}
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <boxGeometry args={[320, 0.4, 120]} />
        <meshStandardMaterial color="#7c9468" roughness={1} />
      </mesh>
      <mesh position={[-15, 0.04, 10]} receiveShadow>
        <boxGeometry args={[110, 0.08, 8]} />
        <meshStandardMaterial color="#3a3f47" roughness={1} />
      </mesh>
      {/* pabrik */}
      <mesh position={[-72, 0.02, 8]} receiveShadow>
        <boxGeometry args={[52, 0.1, 34]} />
        <meshStandardMaterial color="#9ca3af" roughness={1} />
      </mesh>
      <mesh position={[-72, 7, -9]} castShadow>
        <boxGeometry args={[52, 14, 0.6]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.9} />
      </mesh>
      {[-98, -46].map((x) => (
        <mesh key={x} position={[x, 7, 8]} castShadow>
          <boxGeometry args={[0.6, 14, 34]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.9} transparent opacity={0.7} />
        </mesh>
      ))}
      <mesh position={[-72, 14.4, -9]}>
        <boxGeometry args={[52, 0.8, 1.2]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
      {phase === 0 && build < 1 && (
        <mesh position={[-70, 0.3, 10]}>
          <boxGeometry args={[22, 0.5, 5]} />
          <meshStandardMaterial color="#facc15" roughness={0.8} />
        </mesh>
      )}
      {phase === 0 && build > 0.1 && build < 0.9 &&
        Array.from({ length: 8 }).map((_, i) => {
          const u = (frame * 0.18 + i / 8) % 1;
          return (
            <mesh key={i} position={[-76 + (i % 4) * 4 + Math.cos(i * 2) * u, 2 + u * 1.5, 7.6 + Math.sin(i * 2.4) * u]}>
              <sphereGeometry args={[0.1, 6, 6]} />
              <meshStandardMaterial color="#fff7ae" emissive="#fde047" emissiveIntensity={3} />
            </mesh>
          );
        })}
      {/* depo */}
      <mesh position={[40, 0.03, -8]} receiveShadow>
        <boxGeometry args={[80, 0.2, 18]} />
        <meshStandardMaterial color="#9a9a94" roughness={1} />
      </mesh>
      {[-14, -8, -2].map((z) =>
        [-GAUGE, GAUGE].map((dz) => (
          <mesh key={`${z}${dz}`} position={[40, 0.2, z + dz]}>
            <boxGeometry args={[80, 0.16, 0.12]} />
            <meshStandardMaterial color={glowRail > 0 && z === -2 ? "#4ade80" : "#cbd5e1"} emissive={glowRail > 0 && z === -2 ? "#22c55e" : "#000000"} emissiveIntensity={glowRail * 1.5} metalness={0.85} roughness={0.3} />
          </mesh>
        ))
      )}
      <mesh position={[60, 6, -26]} castShadow>
        <boxGeometry args={[40, 12, 6]} />
        <meshStandardMaterial color="#d1d5db" roughness={0.9} />
      </mesh>

      {/* truk trailer */}
      {showTruck && (
        <group position={[truckX, 0, carZ0]}>
          <mesh position={[0, 0.7, 0]} castShadow>
            <boxGeometry args={[22, 0.5, 3.4]} />
            <meshStandardMaterial color="#374151" />
          </mesh>
          <mesh position={[12.6, 1.6, 0]} castShadow>
            <boxGeometry args={[3, 2.8, 3.2]} />
            <meshStandardMaterial color="#dc2626" />
          </mesh>
          {[-8, -5, 8, 12.4].map((wx) =>
            [-1.7, 1.7].map((wz) => (
              <mesh key={`${wx}${wz}`} position={[wx, 0.6, wz]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.6, 0.6, 0.4, 12]} />
                <meshStandardMaterial color="#111827" />
              </mesh>
            ))
          )}
        </group>
      )}

      {/* gerbong */}
      {pivot ? (
        <group position={[cx - 9, cy, cz]} rotation={[0, 0, pitch]}>
          <group position={[9, 0, 0]}>
            <Car build={1} />
          </group>
        </group>
      ) : (
        <group position={[cx + rollRail * 0, cy, cz]}>
          <Car build={build} />
        </group>
      )}

      {/* derek (crane) di depo */}
      {phase !== 0 || p0 > 0.8 ? <MCrane base={[26, 0, 20]} tip={hookTip} hookY={hookY} /> : null}
      {phase === 2 && spreader > 0.5 && (
        <>
          <mesh position={[cx, cy + 5.2, cz]} castShadow>
            <boxGeometry args={[14, 0.5, 0.6]} />
            <meshStandardMaterial color="#ef4444" metalness={0.5} roughness={0.5} />
          </mesh>
          {[-6, 6].map((dx) =>
            [-1.2, 1.2].map((dz) => (
              <Link key={`${dx}${dz}`} a={[cx + dx, cy + 5.0, cz]} b={[cx + dx, cy + 4.1, cz + dz]} r={0.05} color="#fde68a" />
            ))
          )}
        </>
      )}
      {hitSpark &&
        Array.from({ length: 12 }).map((_, i) => {
          const u = (frame * 0.12 + i / 12) % 1;
          return (
            <mesh key={i} position={[cx - 9 + Math.cos(i * 2.2) * u * 2, 0.6 + u * 1.6, cz + Math.sin(i * 2.2) * u * 1.4]}>
              <sphereGeometry args={[0.1, 6, 6]} />
              <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={2.5} />
            </mesh>
          );
        })}
    </LShell>
  );
};

/* =====================================================
   SCANE 5: operasi → dua kereta terlalu dekat → sinyal otomatis mengerem
   ===================================================== */

const rampTop = (x: number) => (x < -90 ? 0.2 : x > -50 ? VY + 0.2 : 0.2 + ((x + 90) * 9) / 40);
const trainBase = (x: number) => (x > -50 ? RAIL_TOP : rampTop(x) + 0.25);
const trainPitch = (x: number) => (x > -50 || x < -90 ? 0 : Math.atan(9 / 40));

const Train2: React.FC<{ xf: number; doors?: number; glow?: number }> = ({ xf, doors = 0, glow = 0.5 }) => (
  <>
    {[xf - 9.5, xf - 28.5].map((xc, i) => (
      <group key={i} position={[xc, trainBase(xc), TZ]} rotation={[0, 0, trainPitch(xc)]}>
        <Car doors={doors} glow={glow} accent={i ? "#2563eb" : "#2563eb"} />
      </group>
    ))}
  </>
);

const S5: SC = ({ data, dur }) => {
  const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);

  const fx = phase === 0 ? (p0 < 0.3 ? -68 : lerp(-68, 14, eo(seg(p0, 0.3, 0.6)))) : 30;
  const cam = camL(fx, phase === 0 && p0 < 0.4 ? 5 : 9, 0, 68, 0.85, 0.34);

  // A: kereta pertama
  let xfA = 30;
  let xfB = -200;
  let doors = 0;
  let sparks = 0;
  let night = 0;
  let gapLine = 0;
  let sigCol: "red" | "green" | "yellow" = "green";
  if (phase === 0) {
    xfA = lerp(-95, 30, eo(seg(p0, 0.05, 0.62)));
    doors = eo(seg(p0, 0.65, 0.72)) * (1 - eo(seg(p0, 0.95, 1)));
  } else if (phase === 1) {
    xfA = lerp(30, 80, eo(seg(p1, 0, 0.2)));
    xfB = lerp(-80, 42, seg(p1, 0.15, 0.85) ** 0.85);
    sparks = p1 > 0.85 ? 1 : 0;
    if (p1 > 0.85) xfA = 80 + 1.2 * eo(seg(p1, 0.85, 0.9));
  } else {
    xfA = 80 + 8 * eo(seg(p2, 0.68, 0.95));
    const stop = eo(seg(p2, 0.1, 0.6));
    xfB = lerp(-60, 30, stop) + 8 * eo(seg(p2, 0.68, 0.95));
    gapLine = eo(seg(p2, 0.55, 0.65));
    sigCol = p2 < 0.3 ? "green" : p2 < 0.55 ? "yellow" : "red";
    night = eo(seg(p2, 0.55, 1));
  }
  const showB = phase !== 0;
  const shake: [number, number] = [sparks ? Math.sin(frame * 3.2) * 8 : 0, sparks ? Math.cos(frame * 3.9) * 5 : 0];
  const sky: [string, string] = [
    interpolateColors(night, [0, 1], ["#4aa3f0", "#1b2a5a"]),
    interpolateColors(night, [0, 1], ["#cfe8ff", "#f59e6a"]),
  ];
  const outroFrom = tailFrame(narrationOf(data), af, 3);

  // penumpang di peron
  const pass = Array.from({ length: 8 }).map((_, i) => {
    const px = 2 + i * 3.4;
    const boardT = i < 5 ? eo(seg(p0, 0.74 + i * 0.03, 0.88 + i * 0.02)) : 0;
    const z = lerp(4.2, 1.3, boardT);
    const hidden = i < 5 && boardT >= 1;
    return { px, z, hidden };
  });

  const xsAll = [-50, -30, -10, 10, 30, 50, 70, 90];
  const nowA = phase === 0 ? xfA : xfA;

  return (
    <LShell data={data} af={af} cam={cam} shake={shake} sky={sky} dim={night * 0.7} overlay={<Outro from={outroFrom} />}>
      <City frame={frame} night={night} cars={true} />
      {xsAll.map((x) => (
        <Pier key={x} x={x} g={1} />
      ))}
      {xsAll.slice(0, -1).map((x) => (
        <Girder key={x} x={x + 10} />
      ))}
      <Track xa={-49} xb={89} laid={1} third={1} />
      {/* tanjakan dari depo */}
      <group position={[-70, 4.7, 0]} rotation={[0, 0, Math.atan(9 / 40)]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[41, 0.5, 7.6]} />
          <meshStandardMaterial color="#9ca3af" roughness={0.9} />
        </mesh>
        {[-GAUGE, GAUGE].map((dz) => (
          <mesh key={dz} position={[0, 0.33, TZ + dz]}>
            <boxGeometry args={[41, 0.16, 0.12]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.3} />
          </mesh>
        ))}
      </group>
      {[-62, -74, -86].map((x) => (
        <mesh key={x} position={[x, rampTop(x) / 2 - 0.2, 0]} castShadow>
          <boxGeometry args={[2, rampTop(x) - 0.2, 6]} />
          <meshStandardMaterial color="#b4b8bf" />
        </mesh>
      ))}
      {/* stasiun */}
      <mesh position={[12, 9.25, 3.6]} castShadow receiveShadow>
        <boxGeometry args={[42, 0.5, 4.2]} />
        <meshStandardMaterial color="#d1d5db" roughness={0.9} />
      </mesh>
      {[-6, 6, 18, 30].map((x) => (
        <mesh key={x} position={[x, VY + 3.2, 5.4]} castShadow>
          <boxGeometry args={[0.3, 6, 0.3]} />
          <meshStandardMaterial color="#6b7280" />
        </mesh>
      ))}
      <mesh position={[12, VY + 6.2, 3.4]} castShadow>
        <boxGeometry args={[42, 0.3, 6]} />
        <meshStandardMaterial color="#60a5fa" metalness={0.4} roughness={0.4} transparent opacity={0.85} />
      </mesh>
      {night > 0.3 &&
        [-6, 6, 18, 30].map((x) => (
          <mesh key={x} position={[x, VY + 5.8, 3.4]}>
            <sphereGeometry args={[0.3, 8, 8]} />
            <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={3} />
          </mesh>
        ))}
      {/* penumpang */}
      {pass.map((q, i) => (q.hidden ? null : <Worker key={i} p={[q.px, 9.5, q.z]} yaw={q.z < 4 ? Math.PI : 0} t={q.z < 4 && q.z > 1.4 ? frame : 0} s={0.7} vest={["#f97316", "#22c55e", "#ec4899", "#3b82f6"][i % 4]} />))}

      {/* kereta A dan B */}
      <Train2 xf={nowA} doors={doors} glow={0.5 + night} />
      {showB && <Train2 xf={xfB} glow={0.5 + night} />}
      {sparks > 0 &&
        Array.from({ length: 14 }).map((_, i) => {
          const u = (frame * 0.12 + i / 14) % 1;
          return (
            <mesh key={i} position={[xfB + Math.cos(i * 2.2) * u * 2, RAIL_TOP + 1.2 + u * 1.4, TZ + Math.sin(i * 2.2) * u * 1.4]}>
              <sphereGeometry args={[0.12, 6, 6]} />
              <meshStandardMaterial color="#fde047" emissive="#fbbf24" emissiveIntensity={2.8} />
            </mesh>
          );
        })}

      {/* sinyal otomatis, gelombang radio, jarak aman */}
      {phase === 2 && (
        <>
          {[-30, 0, 36].map((x, i) => (
            <Signal key={x} x={x} z={4.1} y={VY + 0.4} color={i === 2 ? sigCol : "green"} />
          ))}
          <mesh position={[30, 2.5, -24]} castShadow>
            <boxGeometry args={[8, 5, 8]} />
            <meshStandardMaterial color="#e5e7eb" />
          </mesh>
          <Link a={[30, 5, -24]} b={[30, 14, -24]} r={0.15} color="#9ca3af" />
          {[0, 1, 2].map((k) => {
            const u = (frame * 0.025 + k / 3) % 1;
            return (
              <mesh key={k} position={[30, 14, -24]} rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1 + u * 12, 1.2 + u * 12, 32]} />
                <meshBasicMaterial color="#22d3ee" transparent opacity={0.6 * (1 - u)} />
              </mesh>
            );
          })}
          <Link a={[30, 14, -24]} b={[xfB - 9.5, VY + 5, TZ]} r={0.05} color="#22d3ee" emissive="#22d3ee" />
          <Link a={[30, 14, -24]} b={[xfA - 28.5, VY + 5, TZ]} r={0.05} color="#22d3ee" emissive="#22d3ee" />
          {gapLine > 0.01 && (
            <mesh position={[(xfB + (xfA - 38)) / 2, RAIL_TOP + 0.4, TZ]} scale={[1, 1, gapLine]}>
              <boxGeometry args={[Math.max(xfA - 38 - xfB, 0.1), 0.2, 0.5]} />
              <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={2} />
            </mesh>
          )}
        </>
      )}
    </LShell>
  );
};

/* =====================================================
   SUSUN SEMUA SCANE
   ===================================================== */

const SCENES: SC[] = [S1, S2, S3, S4, S5];

export const LrtVideo: React.FC<LProps> = ({ hookFrames, durs }) => {
  let t = hookFrames;
  return (
    <AbsoluteFill style={{ backgroundColor: "#7dd3fc" }}>
      <Sequence from={0} durationInFrames={hookFrames}>
        <HookScene hookFrames={hookFrames} />
      </Sequence>
      {LRT_SCANES.map((data, i) => {
        const from = t;
        t += durs[i];
        const S = SCENES[i];
        return (
          <Sequence key={data.id} from={from} durationInFrames={durs[i]}>
            <S data={data} dur={durs[i]} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};