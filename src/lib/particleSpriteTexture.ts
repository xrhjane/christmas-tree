import * as THREE from 'three';

/**
 * English prompt aligned with the “soft radial glow / bokeh / particle sprite” direction.
 * Use with image APIs when you want a PNG replacement for the procedural sprite.
 */
export const PARTICLE_SPRITE_IMAGE_PROMPT =
  'Soft radial glow, transparent PNG, alpha channel, particle sprite texture, centered, symmetric, ' +
  'subtle bokeh rings, emerald and gold accent highlights, high soft light, no hard edges, ' +
  'no background, no text, square 512x512, seamless falloff from bright white core to transparent edge';

const DEFAULT_SIZE = 512;

/**
 * Procedurally draws a sprite matching PARTICLE_SPRITE_IMAGE_PROMPT (offline, no API).
 */
export function createParticleSpriteTexture(size: number = DEFAULT_SIZE): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }

  const cx = size * 0.5;
  const cy = size * 0.5;
  const maxR = size * 0.48;

  ctx.clearRect(0, 0, size, size);

  // Core soft radial (warm white → transparent)
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
  core.addColorStop(0, 'rgba(255, 255, 255, 1)');
  core.addColorStop(0.12, 'rgba(255, 252, 245, 0.92)');
  core.addColorStop(0.35, 'rgba(255, 248, 230, 0.35)');
  core.addColorStop(0.65, 'rgba(240, 255, 248, 0.08)');
  core.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  // Emerald-gold bokeh ring (lighter)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const ring = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, maxR * 1.02);
  ring.addColorStop(0, 'rgba(180, 255, 210, 0)');
  ring.addColorStop(0.42, 'rgba(220, 255, 230, 0.18)');
  ring.addColorStop(0.72, 'rgba(255, 235, 160, 0.12)');
  ring.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = ring;
  ctx.fillRect(0, 0, size, size);

  // Wide outer veil (very subtle dust)
  const veil = ctx.createRadialGradient(cx, cy, size * 0.08, cx, cy, maxR * 1.08);
  veil.addColorStop(0, 'rgba(255, 255, 255, 0)');
  veil.addColorStop(0.55, 'rgba(200, 230, 255, 0.04)');
  veil.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.premultiplyAlpha = false;
  // Point sprites: align with gl_PointCoord convention used by Three/WebGL
  tex.flipY = false;
  tex.needsUpdate = true;

  return tex;
}
