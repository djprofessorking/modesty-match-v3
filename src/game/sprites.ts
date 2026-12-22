import rawData from './egyptMatchData.json';
import type { EgyptMatchDataset, SpriteFrame } from './types';

export const GAME_DATA = rawData as unknown as EgyptMatchDataset;

const imageCache = new Map<string, HTMLImageElement>();
const imagePromises = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(src: string): Promise<HTMLImageElement> {
  const existing = imageCache.get(src);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  const pending = imagePromises.get(src);
  if (pending) return pending;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => {
      imagePromises.delete(src);
      reject(new Error(`Failed to load sprite sheet: ${src}`));
    };
    img.src = src;
  });
  imagePromises.set(src, promise);
  return promise;
}

export function getCachedImage(src: string): HTMLImageElement | null {
  const img = imageCache.get(src);
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

export function getSpriteFrame(spriteName: string, frameIndex = 0): SpriteFrame | null {
  const frames = GAME_DATA.sprites[spriteName];
  if (!frames || frames.length === 0) return null;
  const clamped = ((frameIndex % frames.length) + frames.length) % frames.length;
  return frames[clamped];
}

export function preloadSpriteGroup(names: string[]): Promise<void> {
  const urls = new Set<string>();
  for (const name of names) {
    const frames = GAME_DATA.sprites[name];
    if (!frames) continue;
    for (const f of frames) urls.add(f.src);
  }
  return Promise.all([...urls].map((u) => loadImage(u).catch(() => null))).then(() => undefined);
}

export function preloadAllGameSheets(): Promise<void> {
  const urls = new Set<string>();
  for (const frames of Object.values(GAME_DATA.sprites)) {
    for (const f of frames) urls.add(f.src);
  }
  return Promise.all([...urls].map((u) => loadImage(u).catch(() => null))).then(() => undefined);
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  spriteName: string,
  frameIndex: number,
  cx: number,
  cy: number,
  w: number,
  h: number,
  options?: {
    angle?: number;
    alpha?: number;
    additive?: boolean;
    scaleX?: number;
    scaleY?: number;
  }
): boolean {
  const frame = getSpriteFrame(spriteName, frameIndex);
  if (!frame) return false;
  const img = getCachedImage(frame.src);
  if (!img) {
    void loadImage(frame.src);
    return false;
  }

  ctx.save();
  ctx.translate(cx, cy);
  if (options?.angle) ctx.rotate(options.angle);
  if (options?.scaleX !== undefined || options?.scaleY !== undefined) {
    ctx.scale(options.scaleX ?? 1, options.scaleY ?? 1);
  }
  if (options?.alpha !== undefined) ctx.globalAlpha *= options.alpha;
  if (options?.additive) ctx.globalCompositeOperation = 'lighter';

  if (frame.rotated) {
    // Construct 3 packs rotated frames +90deg CW with rect (frame.x, frame.y, frame.h, frame.w).
    // Rotate -90deg CCW to restore upright orientation.
    ctx.translate(-w * (frame.hx - 0.5), -h * (frame.hy - 0.5));
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(img, frame.x, frame.y, frame.h, frame.w, -h / 2, -w / 2, h, w);
  } else {
    const drawX = -w * frame.hx;
    const drawY = -h * frame.hy;
    ctx.drawImage(img, frame.x, frame.y, frame.w, frame.h, drawX, drawY, w, h);
  }
  ctx.restore();
  return true;
}
