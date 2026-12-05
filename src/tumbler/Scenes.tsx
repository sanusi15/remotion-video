import React from "react";
import { AbsoluteFill, random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { SceneData } from "./data";
import { Chip, FONT } from "./Overlay";
import { CUT_EDGE, Dot, Glass, Ring, Stage, Tumbler, V3 } from "./Tumbler3D";
import { clamp01, cue, ease, easeOut, polar, seg, tri } from "./utils";

export type SceneProps = { data: SceneData; af: number }; // af = durasi audio (frame)

const BASE: V3 = [0, -1.8, 0]; // posisi alas tumbler di dunia 3D
const FACE = -0.45; // rotasi tumbler supaya potongan terlihat miring
const HOT = "#9a3412"; // warna kopi panas
const COLD = "#38bdf8"; // warna air dingin

const useP = (af: number) => {
  const frame = useCurrentFrame();
  return { frame, p: clamp01(frame / af) };
};

// Muncul di detik `a` (0..1), menghilang di `b`
const showBetween = (p: number, a: number, b = 2, fade = 0.04) =>
  seg(p, a, a + fade) * (1 - seg(p, b - fade, b));

/* =====================================================
   SCENE 1 - HOOK: es masih utuh setelah 24 jam
   ===================================================== */

export const Scene1: React.FC<SceneProps> = ({ data, af }) => {
  const { frame, p } = useP(af);
  const { fps } = useVideoConfig();
  const cBelah = cue(data.narration, "belah");
  const cKok = cue(data.narration, "kok");

  const lid = ease(seg(p, cBelah - 0.06, cBelah + 0.06));
  const open = ease(seg(p, cBelah, cBelah + 0.14));
  // satu putaran penuh yang melambat sampai menghadap kamera saat dibelah
  const rot = FACE - Math.PI * 2 * (1 - ease(seg(p, 0, cBelah + 0.05)));

  const pop1 = spring({ frame, fps, config: { damping: 10, stiffness: 150 } });
  const pop2 = spring({ frame: frame - 8, fps, config: { damping: 10, stiffness: 150 } });
  const kok = spring({ frame: frame - cKok * af, fps, config: { damping: 8, stiffness: 180 } });
  const textOut = 1 - seg(p, cBelah - 0.02, cBelah + 0.06);
  const temps = seg(p, 0.08, 0.16) * (1 - seg(p, cBelah - 0.04, cBelah + 0.02));

  return (
    <AbsoluteFill>
      <Stage cam={[0, 2.2, 10.5]} target={[0, -0.5, 0]}>
        {/* matahari */}
        <mesh position={[3.4, 4.4, -5]}>
          <sphereGeometry args={[0.9, 32, 32]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
        <mesh position={[3.4, 4.4, -5]}>
          <sphereGeometry args={[1.4 + Math.sin(frame * 0.15) * 0.08, 32, 32]} />
          <meshBasicMaterial color="#f59e0b" transparent opacity={0.25} depthWrite={false} />
        </mesh>

        <group position={BASE} rotation={[0, rot, 0]}>
          <Tumbler cut={open} liquid={COLD} liquidOpacity={0.75} ice lid lidLift={lid} frame={frame} />
          {/* panas dari luar mencoba masuk */}
          {[0, 1, 2].map((k) => {
            const t = (frame / 50 + k / 3) % 1;
            return (
              <Ring key={k} y={0.7 + k * 0.9} radius={2.4 - t * 1.3} color="#f97316"
                opacity={Math.sin(t * Math.PI) * 0.8 * (1 - open)} />
            );
          })}
        </group>
      </Stage>

      <div style={{ position: "absolute", top: 170, left: 30, right: 30, textAlign: "center", fontFamily: FONT, opacity: textOut }}>
        <div style={{ fontSize: 110, lineHeight: 1.02, color: "#7dd3fc", transform: `scale(${pop1})`, WebkitTextStroke: "4px #000", textShadow: "0 8px 0 rgba(0,0,0,0.6)" }}>
          ES MASIH UTUH
        </div>
        <div style={{ fontSize: 96, lineHeight: 1.05, color: "#fff", marginTop: 8, transform: `scale(${pop2})`, WebkitTextStroke: "4px #000", textShadow: "0 8px 0 rgba(0,0,0,0.6)" }}>
          SETELAH 24 JAM?!
        </div>
      </div>

      {p >= cKok && (
        <div style={{ position: "absolute", top: 560, left: 0, right: 0, textAlign: "center", opacity: textOut }}>
          <span style={{ display: "inline-block", fontFamily: FONT, fontSize: 64, color: "#fff", background: "#ef4444", padding: "10px 34px", borderRadius: 40, transform: `scale(${kok}) rotate(-4deg)` }}>
            KOK BISA?
          </span>
        </div>
      )}

      <Chip text="LUAR 35°C" color="#f97316" top={760} left={50} show={temps} />
      <Chip text="DALAM 4°C" color="#38bdf8" top={1060} right={50} show={temps} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCENE 2 - Tiga cara panas berpindah (gelas biasa)
   ===================================================== */

export const Scene2: React.FC<SceneProps> = ({ data, af }) => {
  const { frame, p } = useP(af);
  const n = data.narration;
  const cK = cue(n, "konduksi");
  const cV = cue(n, "konveksi");
  const cR = cue(n, "radiasi");
  const cT = cue(n, "tumbler");

  const cond = seg(p, cK, cK + 0.04);
  const conv = seg(p, cV, cV + 0.04);
  const rad = seg(p, cR, cR + 0.04);
  const open = ease(seg(p, 0, 0.12));
  const rot = FACE + Math.sin(frame * 0.02) * 0.12;

  // fokus pada cara yang sedang disebut, lalu semua aktif di akhir
  const focus = (a: number, b: number) => (p >= cT ? 0.7 : p >= a && p < b ? 1 : 0.35);

  return (
    <AbsoluteFill>
      <Stage cam={[0, 2.4, 10.5]} target={[0, -0.2, 0]}>
        <group position={BASE} rotation={[0, rot, 0]}>
          <Glass cut={open} liquid={HOT} glow={cond * (0.25 + 0.15 * Math.sin(frame * 0.2))} />

          {/* KONDUKSI: panas merambat menembus dinding */}
          {Array.from({ length: 16 }).map((_, i) => {
            const t = (frame / 55 + i / 16) % 1;
            const phi = (random(`kp${i}`) - 0.5) * 2.4;
            const y = 0.4 + random(`ky${i}`) * 2.0;
            return (
              <Dot key={`k${i}`} position={polar(0.45 + t * 1.4, phi, y)} r={0.07}
                color={t < 0.35 ? "#fb923c" : "#ef4444"} opacity={cond * focus(cK, cV) * Math.sin(t * Math.PI)} />
            );
          })}

          {/* KONVEKSI: udara panas naik berputar */}
          {Array.from({ length: 18 }).map((_, i) => {
            const t = (frame / 70 + i / 18) % 1;
            const a = random(`va${i}`) * Math.PI * 2 + t * 4;
            const rr = 0.25 + random(`vr${i}`) * 0.5 + t * 0.4;
            return (
              <Dot key={`v${i}`} position={[Math.sin(a) * rr, 2.6 + t * 2.6, Math.cos(a) * rr]} r={0.08}
                color="#fdba74" opacity={conv * focus(cV, cR) * Math.sin(t * Math.PI) * 0.9} />
            );
          })}

          {/* RADIASI: gelombang panas memancar ke segala arah */}
          {[0, 1, 2, 3].map((k) => {
            const t = (frame / 40 + k / 4) % 1;
            return [0.7, 1.5, 2.3].map((y, j) => (
              <Ring key={`r${k}-${j}`} y={y} radius={0.95 + t * 1.7} color="#ef4444" tube={0.035}
                opacity={rad * focus(cR, cT) * (1 - t) * 0.9} />
            ));
          })}
        </group>
      </Stage>

      <Chip text="KONDUKSI" sub="lewat sentuhan" color="#fb923c" top={1130} left={40}
        show={showBetween(p, cK, cV) + (p >= cT ? seg(p, cT, cT + 0.04) : 0)} size={38} />
      <Chip text="KONVEKSI" sub="lewat aliran udara" color="#fdba74" top={330} show={showBetween(p, cV, cR) + (p >= cT ? seg(p, cT, cT + 0.04) : 0)} size={38} />
      <Chip text="RADIASI" sub="lewat gelombang" color="#ef4444" top={1130} right={40}
        show={showBetween(p, cR, cT) + (p >= cT ? seg(p, cT, cT + 0.04) : 0)} size={38} />
      <Chip text="GELAS BIASA" sub="satu dinding" color="#94a3b8" top={330} show={showBetween(p, 0.02, cV)} size={36} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCENE 3 - Dinding ganda + ruang hampa
   ===================================================== */

export const Scene3: React.FC<SceneProps> = ({ data, af }) => {
  const { frame, p } = useP(af);
  const n = data.narration;
  const cGanda = cue(n, "ganda");
  const cSedot = cue(n, "disedot");
  const cRuang = cue(n, "ruang");
  const cTanpa = cue(n, "tanpa");

  const vacuum = seg(p, cRuang - 0.02, cRuang + 0.06);
  const wallGlow = showBetween(p, cGanda, cSedot) * (0.6 + 0.4 * Math.sin(frame * 0.3));
  const zoomIn = ease(seg(p, 0, cSedot));
  const cam: V3 = [0, 2.2 - zoomIn * 0.6, 10.5 - zoomIn * 2.6];

  const N = 26;
  return (
    <AbsoluteFill>
      <Stage cam={cam} target={[0, -0.4, 0]}>
        <group position={BASE} rotation={[0, FACE, 0]}>
          <Tumbler cut={1} liquid={HOT} liquidOpacity={0.92} vacuum={vacuum} wallGlow={wallGlow} />

          {/* molekul udara di celah dinding, lalu disedot keluar */}
          {Array.from({ length: N }).map((_, i) => {
            const side = i % 2 === 0 ? 1 : -1;
            const phi = side * (CUT_EDGE - 0.04);
            const r0 = 0.895 + random(`ar${i}`) * 0.04 + Math.sin(frame * 0.5 + i) * 0.012;
            const y0 = 0.15 + random(`ay${i}`) * 2.75 + Math.sin(frame * 0.35 + i * 2) * 0.05;
            const tr = af * (cSedot + (i / N) * (cRuang - cSedot));
            const k = easeOut(seg(frame, tr, tr + 18));
            const y = y0 + (0.1 - y0) * k;
            const r = r0 * (1 - k * 0.6);
            return <Dot key={i} position={polar(r, phi, y)} r={0.035} color="#7dd3fc" opacity={1 - k} />;
          })}

          {/* panas dari kopi memantul kembali di dinding dalam */}
          {Array.from({ length: 12 }).map((_, i) => {
            const side = i % 2 === 0 ? 1 : -1;
            const phi = side * (CUT_EDGE - 0.05);
            const t = (frame / 40 + i / 12) % 1;
            const y = 0.6 + random(`hy${i}`) * 1.8;
            return (
              <Dot key={`h${i}`} position={polar(0.1 + tri(t) * 0.66, phi, y)} r={0.055}
                color="#f97316" opacity={seg(p, cTanpa, cTanpa + 0.05)} />
            );
          })}
        </group>
      </Stage>

      <Chip text="DINDING LUAR" color="#14b8a6" top={1110} left={40} show={showBetween(p, cGanda, cSedot)} size={36} />
      <Chip text="DINDING DALAM" color="#cbd5e1" top={330} right={40} show={showBetween(p, cGanda, cSedot)} size={36} />
      <Chip text="UDARA DISEDOT" color="#7dd3fc" top={330} show={showBetween(p, cSedot, cRuang)} size={40} />
      <Chip text="RUANG HAMPA" sub="tanpa molekul udara" color="#a78bfa" top={330} show={seg(p, cRuang, cRuang + 0.04)} size={46} />
      <Chip text="PANAS TERTAHAN!" color="#f97316" top={1130} show={seg(p, cTanpa + 0.08, cTanpa + 0.12)} size={44} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCENE 4 - Lapisan tembaga memantulkan radiasi
   ===================================================== */

export const Scene4: React.FC<SceneProps> = ({ data, af }) => {
  const { frame, p } = useP(af);
  const n = data.narration;
  const cTem = cue(n, "tembaga");
  const cMem = cue(n, "memantulkan");
  const cLuar = cue(n, "luar");

  const copper = seg(p, cTem, cTem + 0.08);
  const bounce = p >= cMem;
  const outside = seg(p, cLuar, cLuar + 0.05);

  return (
    <AbsoluteFill>
      <Stage cam={[0, 1.8, 8.6]} target={[0, -0.5, 0]}>
        <group position={BASE} rotation={[0, FACE + Math.sin(frame * 0.015) * 0.1, 0]}>
          <Tumbler cut={1} liquid={HOT} liquidOpacity={0.55} vacuum={0.35} copper={copper} />

          {/* radiasi dari dalam: dulu lolos, sekarang dipantulkan tembaga */}
          {[0, 1, 2].map((k) => {
            const t = (frame / 36 + k / 3) % 1;
            const radius = bounce ? 0.15 + tri(t) * 0.7 : 0.15 + t * 2.4;
            const op = bounce ? 0.95 : (1 - t) * 0.95;
            return [0.9, 1.6, 2.3].map((y, j) => (
              <Ring key={`i${k}-${j}`} y={y} radius={radius} color="#ef4444" tube={0.035} opacity={op} />
            ));
          })}

          {/* radiasi dari luar (matahari) ikut terpantul */}
          {[0, 1].map((k) => {
            const t = (frame / 40 + k / 2) % 1;
            return [1.1, 2.0].map((y, j) => (
              <Ring key={`o${k}-${j}`} y={y} radius={1.04 + (1 - tri(t)) * 1.5} color="#facc15" tube={0.035}
                opacity={outside * 0.9} />
            ));
          })}
        </group>
      </Stage>

      <Chip text="LAPISAN TEMBAGA" color="#f59e0b" top={330} show={seg(p, cTem, cTem + 0.05)} size={44} />
      <Chip text="DIPANTULKAN!" sub="seperti cermin" color="#ef4444" top={1120} left={40} show={seg(p, cMem, cMem + 0.05)} size={38} />
      <Chip text="DARI LUAR JUGA" color="#facc15" top={1120} right={40} show={outside} size={34} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCENE 5 - Tutup rapat dengan segel silikon
   ===================================================== */

export const Scene5: React.FC<SceneProps> = ({ data, af }) => {
  const { frame, p } = useP(af);
  const { fps } = useVideoConfig();
  const n = data.narration;
  const cTutup = cue(n, "tutup");
  const cSil = cue(n, "silikon");
  const cUap = cue(n, "uap");

  const drop = spring({ frame: frame - cTutup * af, fps, config: { damping: 13, stiffness: 90 } });
  const lidLift = 0.55 * (1 - drop);
  const closed = lidLift < 0.03;
  const seal = seg(p, cSil, cSil + 0.05) * (0.6 + 0.4 * Math.sin(frame * 0.35));

  return (
    <AbsoluteFill>
      <Stage cam={[0, 2.7, 8.4]} target={[0, 0.1, 0]}>
        <group position={BASE} rotation={[0, FACE, 0]}>
          <Tumbler cut={1} liquid={HOT} liquidOpacity={0.92} lid lidLift={lidLift} seal={seal} copper={1} vacuum={0.3} />

          {/* uap: kabur sebelum ditutup, terkunci setelah ditutup */}
          {Array.from({ length: 16 }).map((_, i) => {
            const t = (frame / 60 + i / 16) % 1;
            const phi = (random(`sp${i}`) - 0.5) * 1.6;
            const r = 0.15 + random(`sr${i}`) * 0.5;
            const yFree = 2.6 + t * 3.2;
            const y = closed ? 2.6 + tri(t) * 0.12 : yFree;
            return (
              <Dot key={i} position={polar(r + Math.sin(t * 6 + i) * 0.08, phi, y)} r={0.08}
                color="#f1f5f9" opacity={(closed ? 0.8 : Math.sin(t * Math.PI)) * 0.85} />
            );
          })}
        </group>
      </Stage>

      <Chip text="TUTUP RAPAT" color="#e2e8f0" top={330} show={showBetween(p, cTutup, cSil)} size={44} />
      <Chip text="KARET SILIKON" color="#f97316" top={330} show={seg(p, cSil, cSil + 0.04)} size={44} />
      <Chip text="UAP TERKUNCI" color="#f1f5f9" top={1130} show={seg(p, cUap, cUap + 0.04)} size={42} />
    </AbsoluteFill>
  );
};

/* =====================================================
   SCENE 6 - Hasil: 12 jam panas, 24 jam dingin
   ===================================================== */

export const Scene6: React.FC<SceneProps> = ({ data, af }) => {
  const { frame, p } = useP(af);
  const { fps } = useVideoConfig();
  const n = data.narration;
  const cPanas = cue(n, "panas");
  const cDingin = cue(n, "dingin");
  const cSains = cue(n, "sains");

  const close = ease(seg(p, 0, 0.14));
  const rot = FACE + ease(seg(p, 0.05, 1)) * Math.PI * 1.2;
  const hot = spring({ frame: frame - cPanas * af, fps, config: { damping: 10, stiffness: 140 } });
  const cold = spring({ frame: frame - cDingin * af, fps, config: { damping: 10, stiffness: 140 } });
  const fin = spring({ frame: frame - cSains * af, fps, config: { damping: 9, stiffness: 150 } });

  const Card: React.FC<{ label: string; big: string; color: string; s: number; side: "left" | "right" }> = ({ label, big, color, s, side }) =>
    s <= 0.01 ? null : (
      <div style={{
        position: "absolute", top: 320, [side]: 60, width: 440, padding: "22px 0",
        borderRadius: 34, background: color, textAlign: "center", fontFamily: FONT, color: "#fff",
        transform: `scale(${s}) rotate(${side === "left" ? -3 : 3}deg)`, boxShadow: "0 14px 0 rgba(0,0,0,0.35)",
      }}>
        <div style={{ fontSize: 46 }}>{label}</div>
        <div style={{ fontSize: 104, lineHeight: 1 }}>{big}</div>
      </div>
    );

  return (
    <AbsoluteFill>
      <Stage cam={[0, 2.2, 10.8]} target={[0, -0.9, 0]}>
        <group position={BASE} rotation={[0, rot, 0]}>
          <Tumbler cut={1 - close} liquid={HOT} lid copper={1} vacuum={0.3} />
          {/* kilau perayaan */}
          {Array.from({ length: 20 }).map((_, i) => {
            const t = (frame / 50 + i / 20) % 1;
            const a = (i / 20) * Math.PI * 2 + frame * 0.01;
            return (
              <Dot key={i} position={[Math.sin(a) * (1.4 + t), 0.4 + t * 3.4, Math.cos(a) * (1.4 + t)]} r={0.05}
                color={i % 2 ? "#facc15" : "#22c55e"} opacity={fin * Math.sin(t * Math.PI)} />
            );
          })}
        </group>
      </Stage>

      <Card label="PANAS" big="12 JAM" color="#dc2626" s={hot} side="left" />
      <Card label="DINGIN" big="24 JAM" color="#0284c7" s={cold} side="right" />

      {fin > 0.01 && (
        <div style={{ position: "absolute", top: 1140, left: 0, right: 0, textAlign: "center" }}>
          <span style={{
            display: "inline-block", fontFamily: FONT, fontSize: 62, color: "#052e16", background: "#4ade80",
            padding: "10px 36px", borderRadius: 40, transform: `scale(${fin})`,
          }}>SAINS SEDERHANA!</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const VISUALS = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6];

