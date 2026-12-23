import React from "react";
import { AbsoluteFill, Audio, CalculateMetadataFunction, Composition, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { getAudioDurationInSeconds } from "@remotion/media-utils";
import { ThreeCanvas } from "@remotion/three";
import { CatmullRomCurve3, Vector3 } from "three";
import { FPS, HOOK_PAD, SwScane, narrationOf, tailFrame, useSW } from "../config";
import { Outro } from "../Outro";
import { CamRig, Karaoke, PAD, V3, Worker, clamp, eo, lerp, seg } from "../Composition";
import { KABEL_HOOK, KABEL_SCANES } from "./dataKabel";

const W = 1080;
const H = 1920;

type KProps = { hookFrames: number; durs: number[] };

const calculateMetadata: CalculateMetadataFunction<KProps> = async () => {
    const hs = await getAudioDurationInSeconds(staticFile(KABEL_HOOK.audio));
    const hookFrames = Math.ceil(hs * FPS) + HOOK_PAD;
    const durs = await Promise.all(
        KABEL_SCANES.map(async (s) => Math.ceil((await getAudioDurationInSeconds(staticFile(s.audio))) * FPS) + PAD)
    );
    return { durationInFrames: hookFrames + durs.reduce((a, b) => a + b, 0), props: { hookFrames, durs } };
};

export const KabelComposition = () => (
    <Composition
        id="Kabel"
        component={KabelVideo}
        durationInFrames={120 + KABEL_SCANES.length * 450}
        fps={FPS}
        width={W}
        height={H}
        defaultProps={{ hookFrames: 120, durs: KABEL_SCANES.map(() => 450) }}
        calculateMetadata={calculateMetadata}
    />
);

/* ===== PANGGUNG ===== */

const camK = (ty: number, d: number, ang = 0.25, pitch = 0.16): { pos: V3; target: V3 } => ({
    pos: [Math.sin(ang) * d * Math.cos(pitch), ty + d * Math.sin(pitch), Math.cos(ang) * d * Math.cos(pitch)],
    target: [0, ty, 0],
});

const KStage: React.FC<{ cam: { pos: V3; target: V3 }; shake?: number; children: React.ReactNode }> = ({ cam, shake = 0, children }) => (
    <AbsoluteFill style={{ background: "linear-gradient(#8fd3f4 0%, #0b4f6c 40%, #041c30 100%)" }}>
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${shake}px)` }}>
            <ThreeCanvas width={W} height={H} shadows camera={{ fov: 38, position: cam.pos, near: 0.5, far: 900 }}>
                <CamRig pos={cam.pos} target={cam.target} />
                <ambientLight intensity={0.8} />
                <hemisphereLight args={["#d6eaff", "#3a4a55", 0.6]} />
                <directionalLight position={[20, 50, 30]} intensity={1.8} castShadow />
                {children}
            </ThreeCanvas>
        </div>
    </AbsoluteFill>
);

const KShell: React.FC<{ data: SwScane; af: number; cam: { pos: V3; target: V3 }; shake?: number; overlay?: React.ReactNode; children: React.ReactNode }> = ({
    data, af, cam, shake, overlay, children,
}) => {
    const frame = useCurrentFrame();
    return (
        <AbsoluteFill style={{ opacity: interpolate(frame, [0, 8], [0, 1], clamp) }}>
            <Audio src={staticFile(data.audio)} />
            <KStage cam={cam} shake={shake}>{children}</KStage>
            <Karaoke text={narrationOf(data)} af={af} accent={data.accent} />
            {overlay}
        </AbsoluteFill>
    );
};

/* ===== OBJEK ===== */

const Box: React.FC<{ p: V3; s: V3; c: string; e?: number; o?: number; r?: V3 }> = ({ p, s, c, e = 0, o = 1, r }) => (
    <mesh position={p} rotation={r} castShadow={o === 1} receiveShadow>
        <boxGeometry args={s} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={e} transparent={o < 1} opacity={o} depthWrite={o === 1} />
    </mesh>
);

const Ball: React.FC<{ p: V3; r: number; c: string; e?: number }> = ({ p, r, c, e = 1.5 }) => (
    <mesh position={p}>
        <sphereGeometry args={[r, 12, 12]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={e} />
    </mesh>
);

// Kabel mengikuti titik-titik; draw = bagian yang sudah tergelar, data = titik cahaya berjalan
const Cable: React.FC<{ pts: V3[]; frame: number; draw?: number; data?: boolean; color?: string }> = ({
    pts, frame, draw = 1, data = true, color = "#ffd23f",
}) => {
    if (draw <= 0.02) return null;
    const full = new CatmullRomCurve3(pts.map((p) => new Vector3(...p)));
    const curve = new CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => full.getPoint((i / 29) * draw)));
    return (
        <group>
            <mesh castShadow>
                <tubeGeometry args={[curve, 60, 0.25, 8, false]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
            </mesh>
            {data && draw >= 1 &&
                [0, 1, 2, 3].map((i) => {
                    const q = full.getPoint((frame / 60 + i / 4) % 1);
                    return <Ball key={i} p={[q.x, q.y, q.z]} r={0.42} c="#7df9ff" e={2.5} />;
                })}
        </group>
    );
};

const Sea: React.FC = () => (
    <>
        <Box p={[0, 18, -10]} s={[120, 0.2, 60]} c="#38bdf8" o={0.28} />
        <Box p={[0, -4, -10]} s={[120, 6, 60]} c="#b8955c" />
        {[-13, -9, 11, 14].map((x, i) => (
            <Box key={x} p={[x, -0.4, -6 - i]} s={[2.5, 2.5, 2.5]} c="#54453a" r={[0.4, i, 0.3]} />
        ))}
    </>
);

const Ship: React.FC<{ x: number }> = ({ x }) => (
    <group position={[x, 18.6, 0]}>
        <Box p={[0, 0, 0]} s={[9, 1.6, 3.5]} c="#dc2626" />
        <Box p={[-2, 1.8, 0]} s={[3, 2, 2.5]} c="#f1f5f9" />
        <Box p={[-2.5, 3.4, 0]} s={[0.8, 1.4, 0.8]} c="#334155" />
        <Worker p={[2, 0.8, 1]} yaw={0} t={0} s={0.8} vest="#f97316" />
    </group>
);

const Phone: React.FC<{ p: V3; screen: string }> = ({ p, screen }) => (
    <group position={p}>
        <Box p={[0, 0, 0]} s={[3.4, 6, 0.4]} c="#111827" />
        <Box p={[0, 0, 0.23]} s={[3, 5.4, 0.05]} c={screen} e={0.9} />
    </group>
);

const FLOOR: V3[] = [[-22, 0, 0], [-8, 0, 0], [0, 0, 0], [8, 0, 0], [22, 0, 0]];
const SHIP_UP = (x: number): V3[] => [[-22, 0, 0], [-10, 0, 0], [x - 6, 2, 0], [x - 2, 12, 0], [x, 18, 0]];

/* ===== HOOK ===== */

const HookScene: React.FC<{ hookFrames: number }> = ({ hookFrames }) => {
    const frame = useCurrentFrame();
    const t = eo(seg(frame / hookFrames, 0.15, 0.85));
    return (
        <AbsoluteFill>
            <Audio src={staticFile(KABEL_HOOK.audio)} />
            <KStage cam={camK(lerp(25, 4, t), lerp(45, 72, t), lerp(0, 0.4, t))}>
                <Sea />
                <Phone p={[0, 25, 0]} screen="#7df9ff" />
                <Cable frame={frame} pts={[[0, 22, 0], [-2, 14, 0], [2, 7, 0], [0, 1, 0], [8, 0, 0], [22, 0, 0]]} />
                <Cable frame={frame} pts={[[-22, 0, 0], [-8, 0, 0], [0, 1, 0]]} />
            </KStage>
            <Karaoke text={KABEL_HOOK.narration} af={hookFrames - HOOK_PAD} accent="#ffd23f" size={92} top={1290} />
        </AbsoluteFill>
    );
};

/* ===== SCANE ===== */

type SC = React.FC<{ data: SwScane; dur: number }>;

// 1: sonar → kabel putus di jurang → jalur memutar
const S1: SC = ({ data, dur }) => {
    const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
    const sx = lerp(-12, 12, phase === 0 ? p0 : 1);
    const snap = phase === 1 ? eo(seg(p1, 0.5, 0.65)) : 0;
    return (
        <KShell data={data} af={af} cam={camK(7, 76)} shake={snap > 0 && snap < 1 ? Math.sin(frame * 3) * 7 : 0}>
            <Sea />
            <Box p={[0, -0.9, 2]} s={[8, 0.3, 14]} c="#020d18" />
            <Ship x={sx} />
            {phase === 0 &&
                [0, 1, 2].map((i) => {
                    const u = (frame * 0.025 + i / 3) % 1;
                    return (
                        <mesh key={i} position={[sx, 17 - u * 16, 0]} rotation={[Math.PI / 2, 0, 0]}>
                            <torusGeometry args={[1 + u * 6, 0.12, 8, 32]} />
                            <meshBasicMaterial color="#7df9ff" transparent opacity={1 - u} />
                        </mesh>
                    );
                })}
            {phase === 1 && (
                <>
                    <Cable frame={frame} data={false} draw={eo(seg(p1, 0, 0.4))} pts={[[-22, 0, 0], [-4, 0, 0], [0, -snap * 2, 0]]} />
                    <Cable frame={frame} data={false} draw={eo(seg(p1, 0.1, 0.45))} pts={[[22, 0, 0], [4, 0, 0], [snap * 1.5, -snap * 2, 0]]} />
                    {snap > 0 && <Ball p={[0.5, -1, 0]} r={0.6 + (frame % 10) / 12} c="#ff5a4f" />}
                </>
            )}
            {phase === 2 && <Cable frame={frame} draw={eo(seg(p2, 0.1, 0.8))} pts={[[-22, 0, 0], [-8, 0, -2], [0, 0, -10], [8, 0, -2], [22, 0, 0]]} />}
        </KShell>
    );
};

// 2: serat kaca → rusak kena tekanan → dibungkus lapisan
const LAYERS: [number, number, string][] = [[0.8, 14, "#d97706"], [1.5, 11, "#b8c4cc"], [2.3, 8, "#1f2937"]];

const S2: SC = ({ data, dur }) => {
    const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
    const hurt = phase === 1 ? eo(seg(p1, 0.35, 0.7)) : phase === 2 ? 1 - eo(seg(p2, 0, 0.15)) : 0;
    const len = phase === 0 ? eo(seg(p0, 0.05, 0.8)) : 1;
    return (
        <KShell data={data} af={af} cam={camK(8, 68, 0.6, 0.25)}>
            <Box p={[0, -0.5, 0]} s={[60, 1, 30]} c="#475569" />
            <Box p={[0, 12, -14]} s={[60, 26, 1]} c="#94a3b8" />
            {[-9, 9].map((x) => (
                <Box key={x} p={[x, 3.5, 0]} s={[1.2, 7, 3]} c="#facc15" />
            ))}
            <group position={[0, 8, 0]} rotation={[0, 0, Math.PI / 2]}>
                <mesh scale={[1, Math.max(len, 0.01), 1]}>
                    <cylinderGeometry args={[0.25, 0.25, 18, 12]} />
                    <meshStandardMaterial color={hurt > 0.5 ? "#ff5a4f" : "#7df9ff"} emissive={hurt > 0.5 ? "#ff5a4f" : "#22d3ee"} emissiveIntensity={1.5} />
                </mesh>
                {phase === 2 &&
                    LAYERS.map(([r, l, c], i) => {
                        const g = eo(seg(p2, 0.15 + i * 0.2, 0.35 + i * 0.2));
                        return g > 0.01 ? (
                            <mesh key={c} position={[0, (1 - g) * 14, 0]} castShadow>
                                <cylinderGeometry args={[r, r, l, 24]} />
                                <meshStandardMaterial color={c} metalness={0.5} roughness={0.4} />
                            </mesh>
                        ) : null;
                    })}
            </group>
            {phase === 1 &&
                Array.from({ length: 24 }, (_, i) => {
                    const u = (frame * 0.04 + i / 24) % 1;
                    return <Ball key={i} p={[-9 + ((i * 3.7) % 18), 8 + (i % 2 ? 1 : -1) * (6 - u * 5.5), (i % 3) - 1]} r={0.3} c="#38bdf8" e={0.8} />;
                })}
        </KShell>
    );
};

// 3: kabel digelar → jangkar menyeret → dikubur
const S3: SC = ({ data, dur }) => {
    const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
    const lay = phase === 0 ? eo(seg(p0, 0, 0.85)) : 1;
    const drag = phase === 1 ? eo(seg(p1, 0.35, 0.7)) : 0;
    const drop = phase === 1 ? eo(seg(p1, 0, 0.35)) : 0;
    const bury = phase === 2 ? eo(seg(p2, 0.1, 0.85)) : 0;
    const ax = lerp(5, -2, drag);
    const ay = lerp(16, 1, drop) + drag * 5;
    return (
        <KShell data={data} af={af} cam={camK(7, 76)} shake={drag > 0 && drag < 1 ? Math.sin(frame * 3) * 6 : 0}>
            <Sea />
            {phase === 0 ? (
                <>
                    <Ship x={lerp(-10, 11, lay)} />
                    <Cable frame={frame} data={false} pts={SHIP_UP(lerp(-10, 11, lay))} />
                </>
            ) : (
                <Cable frame={frame} data={drag < 0.5} pts={[[-22, 0, 0], [-10, 0, 0], [ax, drag * 6, 0], [10, 0, 0], [22, 0, 0]]} />
            )}
            {phase === 1 && (
                <>
                    <Ship x={ax} />
                    <Box p={[ax, (18 + ay) / 2, 0]} s={[0.15, 18 - ay, 0.15]} c="#cbd5e1" />
                    <Box p={[ax, ay + 0.8, 0]} s={[0.5, 2.4, 0.5]} c="#64748b" />
                    <Box p={[ax, ay - 0.3, 0]} s={[3, 0.5, 0.5]} c="#64748b" />
                </>
            )}
            {bury > 0.01 && (
                <>
                    <Box p={[-15 + 15 * bury, 0.1, 0.4]} s={[30 * bury, 1, 2]} c="#c9a66b" />
                    <Box p={[-15 + 30 * bury, 1.4, 0]} s={[3.5, 2, 3]} c="#facc15" />
                    <Box p={[-15 + 30 * bury + 1.8, 0.2, 0]} s={[0.6, 2.4, 1]} c="#64748b" r={[0, 0, 0.5]} />
                </>
            )}
        </KShell>
    );
};

// 4: sinyal melemah → pesan gagal → repeater
const S4: SC = ({ data, dur }) => {
    const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
    const fix = phase === 2 ? eo(seg(p2, 0.1, 0.4)) : 0;
    const fade = phase === 0 ? 0.3 * p0 : phase === 1 ? lerp(0.3, 1, eo(seg(p1, 0, 0.6))) : 1 - fix;
    const screen = fix > 0.8 ? "#22c55e" : phase === 1 && p1 > 0.6 ? "#ef4444" : "#475569";
    return (
        <KShell data={data} af={af} cam={camK(6, 76, 0.15)}>
            <Sea />
            <Cable frame={frame} data={false} pts={FLOOR} />
            {Array.from({ length: 8 }, (_, i) => {
                const u = (frame / 80 + i / 8) % 1;
                const s = 1 - fade * Math.min(1, u * 1.6);
                return s > 0.05 ? <Ball key={i} p={[-16 + u * 32, 0.6, 0]} r={0.7 * s} c="#7df9ff" e={2.5} /> : null;
            })}
            <Phone p={[9, 11, 0]} screen={screen} />
            {fix > 0.01 &&
                [-6, 5].map((x) => (
                    <group key={x} position={[x, lerp(14, 0, fix), 0]}>
                        <Box p={[0, 0.2, 0]} s={[3, 1.6, 1.6]} c="#b8c4cc" />
                        <Ball p={[0, 1.4, 0]} r={0.35 + (frame % 15) / 60} c="#ffd23f" />
                    </group>
                ))}
        </KShell>
    );
};

// 5: kabel putus → dialihkan → diangkat dan disambung
const S5: SC = ({ data, dur }) => {
    const { frame, af, phase, p0, p1, p2 } = useSW(dur, data);
    const gap = phase === 0 ? eo(seg(p0, 0.4, 0.55)) : phase === 1 ? 1 : 1 - eo(seg(p2, 0.4, 0.55));
    const lift = phase === 2 ? eo(seg(p2, 0, 0.3)) * (1 - eo(seg(p2, 0.65, 0.85))) : 0;
    const y = lift * 17;
    return (
        <KShell data={data} af={af} cam={camK(7, 78)} overlay={<Outro from={tailFrame(narrationOf(data), af, 3)} />}>
            <Sea />
            {gap > 0.02 ? (
                <>
                    <Cable frame={frame} data={false} pts={[[-22, 0, 0], [-9, 0, 0], [-gap * 1.5, y, 0]]} />
                    <Cable frame={frame} data={false} pts={[[22, 0, 0], [9, 0, 0], [gap * 1.5, y, 0]]} />
                    <Ball p={[0, y, 0]} r={0.4 + (frame % 12) / 20} c="#ff5a4f" />
                </>
            ) : (
                <Cable frame={frame} pts={[[-22, 0, 0], [-9, 0, 0], [0, y, 0], [9, 0, 0], [22, 0, 0]]} />
            )}
            {phase !== 0 && <Cable frame={frame} color="#22c55e" draw={phase === 1 ? eo(seg(p1, 0, 0.5)) : 1} pts={[[-22, 0, -8], [-10, 6, -8], [0, 9, -8], [10, 6, -8], [22, 0, -8]]} />}
            {phase === 2 && (
                <>
                    <Ship x={0} />
                    <Box p={[0, (18 + y) / 2, 0]} s={[0.15, Math.max(18 - y, 0.1), 0.15]} c="#e5e7eb" />
                </>
            )}
        </KShell>
    );
};

/* ===== SUSUN ===== */

const SCENES: SC[] = [S1, S2, S3, S4, S5];

export const KabelVideo: React.FC<KProps> = ({ hookFrames, durs }) => {
    let t = hookFrames;
    return (
        <AbsoluteFill style={{ backgroundColor: "#041c30" }}>
            <Sequence from={0} durationInFrames={hookFrames}>
                <HookScene hookFrames={hookFrames} />
            </Sequence>
            {KABEL_SCANES.map((data, i) => {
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