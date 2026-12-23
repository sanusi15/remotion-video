import { spring, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

/** Subtitle per potongan kata, waktu dibagi sebanding panjang karakter */
export const Caption = ({ text, keys, duration }: { text: string; keys: string[]; duration: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const chunks: string[][] = [];
  let cur: string[] = [];
  for (const w of text.split(' ')) {
    cur.push(w);
    if (cur.length === 4 || /[.,]$/.test(w)) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);

  const len = (c: string[]) => c.join(' ').length;
  const total = chunks.reduce((a, c) => a + len(c), 0);
  let start = 0;
  let active = chunks[chunks.length - 1];
  let activeStart = 0;
  for (const c of chunks) {
    const d = (len(c) / total) * duration;
    if (frame < start + d) { active = c; activeStart = start; break; }
    start += d;
    activeStart = start - d;
  }
  const local = frame - activeStart;

  return (
    <div style={{
      position: 'absolute', left: 70, right: 70, bottom: 260, display: 'flex', flexWrap: 'wrap',
      justifyContent: 'center', gap: '8px 18px',
      opacity: interpolate(local, [0, 4], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
      fontFamily: 'Poppins, "Arial Rounded MT Bold", Arial, sans-serif', fontWeight: 800, fontSize: 68,
    }}>
      {active.map((w, i) => {
        const key = keys.includes(w);
        const pop = spring({ frame: local - i * 2, fps, config: { damping: 12, stiffness: 180 } });
        return (
          <span key={i} style={key ? {
            background: '#ffd83d', color: '#1b2033', padding: '0 18px', borderRadius: 16,
            transform: `scale(${0.6 + 0.4 * pop})`,
          } : {
            color: '#fff', WebkitTextStroke: '12px #1b2033', paintOrder: 'stroke fill',
          }}>
            {w}
          </span>
        );
      })}
    </div>
  );
};
