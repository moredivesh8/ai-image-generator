/**
 * Deterministic procedural canvas artwork synthesizer.
 * Renders rich multi-layered art pieces (celestial landscapes, stylized portraits,
 * 3D geometric sculptures, comic/pixel compositions) as PNG data URLs for gallery
 * previews and instant local studio testing when no Kaggle GPU tunnel is attached.
 */
export function renderProceduralArt(
  seed: number,
  style: string,
  prompt: string,
  width = 560,
  height = 680
): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Deterministic PRNG (Mulberry32)
  let t = seed >>> 0;
  const rand = () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };

  const palettes: Record<string, string[]> = {
    Cartoon: ['#0F172A', '#F97316', '#FBBF24', '#38BDF8', '#FFFBEB'],
    '3d Art': ['#111827', '#06B6D4', '#EC4899', '#F43F5E', '#FDE047'],
    Comic: ['#18181B', '#EF4444', '#F59E0B', '#3B82F6', '#FEF08A'],
    Wallpaper: ['#090D16', '#14B8A6', '#F97316', '#8B5CF6', '#F8FAFC'],
    'Pixel Art': ['#0F0E17', '#FF8906', '#F25F4C', '#E53170', '#FFFFFE'],
  };

  const p = palettes[style] || palettes.Wallpaper;
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, p[0]);
  bgGrad.addColorStop(0.55, p[1] + '55');
  bgGrad.addColorStop(1, p[3] + '88');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Atmospheric glowing orbs / celestial bodies
  for (let i = 0; i < 6; i++) {
    const cx = rand() * width;
    const cy = rand() * height * 0.78;
    const rad = 40 + rand() * 140;
    const col = p[1 + Math.floor(rand() * (p.length - 1))];
    const g = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
    g.addColorStop(0, col + 'CC');
    g.addColorStop(1, col + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  if (style === 'Pixel Art') {
    const cell = 24;
    for (let y = 0; y < height; y += cell) {
      for (let x = 0; x < width; x += cell) {
        if (rand() > 0.62) {
          ctx.fillStyle = p[1 + Math.floor(rand() * (p.length - 1))] + '66';
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        }
      }
    }
  } else {
    // Layered stylized horizon mountains / sculpted waves
    for (let layer = 0; layer < 4; layer++) {
      ctx.beginPath();
      const baseY = height * (0.48 + layer * 0.12);
      ctx.moveTo(0, height);
      ctx.lineTo(0, baseY);
      for (let x = 0; x <= width; x += 28) {
        const wave =
          Math.sin(x * (0.008 + layer * 0.003) + rand() * 0.6) * (34 - layer * 5) +
          (rand() - 0.5) * 16;
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fillStyle = layer === 3 ? '#09090B' : p[(layer % (p.length - 1)) + 1] + 'AA';
      ctx.fill();
    }
  }

  // Focal sun / portal / portrait halo
  const heroX = width * (0.35 + rand() * 0.3);
  const heroY = height * (0.28 + rand() * 0.16);
  const heroR = 46 + rand() * 44;
  const heroGrad = ctx.createRadialGradient(heroX, heroY, 4, heroX, heroY, heroR * 1.4);
  heroGrad.addColorStop(0, '#FFFFFF');
  heroGrad.addColorStop(0.45, p[2]);
  heroGrad.addColorStop(1, p[1] + '00');
  ctx.fillStyle = heroGrad;
  ctx.beginPath();
  ctx.arc(heroX, heroY, heroR * 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Subtle starlight / bokeh particles
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = 'rgba(255,255,255,' + (0.2 + rand() * 0.7).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(rand() * width, rand() * height * 0.7, 0.8 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle bottom watermark badge for seed traceability
  ctx.fillStyle = 'rgba(10, 10, 12, 0.55)';
  ctx.fillRect(14, height - 36, Math.min(width - 28, 250), 22);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.font = '11px monospace';
  ctx.fillText(
    `${style.toUpperCase()} · SEED ${seed} · ${prompt.slice(0, 16)}`,
    22,
    height - 21
  );

  return canvas.toDataURL('image/png');
}
