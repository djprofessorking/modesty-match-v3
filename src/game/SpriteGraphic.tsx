import React, { useEffect, useRef } from 'react';
import { getCachedImage, getSpriteFrame, loadImage } from './sprites';

interface SpriteGraphicProps {
  sprite: string;
  frame?: number;
  width?: number;
  height?: number;
  className?: string;
  alt?: string;
}

export const SpriteGraphic: React.FC<SpriteGraphicProps> = ({
  sprite,
  frame = 0,
  width,
  height,
  className = '',
  alt,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameData = getSpriteFrame(sprite, frame);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !frameData) return;

    let cancelled = false;
    const render = (img: HTMLImageElement) => {
      if (cancelled) return;
      canvas.width = frameData.w;
      canvas.height = frameData.h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, frameData.w, frameData.h);
      if (frameData.rotated) {
        ctx.save();
        ctx.translate(frameData.w / 2, frameData.h / 2);
        ctx.rotate(-Math.PI / 2);
        ctx.drawImage(
          img,
          frameData.x,
          frameData.y,
          frameData.h,
          frameData.w,
          -frameData.h / 2,
          -frameData.w / 2,
          frameData.h,
          frameData.w
        );
        ctx.restore();
      } else {
        ctx.drawImage(
          img,
          frameData.x,
          frameData.y,
          frameData.w,
          frameData.h,
          0,
          0,
          frameData.w,
          frameData.h
        );
      }
    };

    const cached = getCachedImage(frameData.src);
    if (cached) {
      render(cached);
    } else {
      void loadImage(frameData.src)
        .then(render)
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [frameData]);

  if (!frameData) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-label={alt || sprite}
      role={alt ? 'img' : undefined}
      style={{
        width: width ? `${width}px` : undefined,
        height: height ? `${height}px` : undefined,
      }}
      className={`block select-none ${className}`}
    />
  );
};
