import { loadFont } from '@remotion/fonts';
import { useLayoutEffect, useRef } from 'react';
import { cancelRender, staticFile, useCurrentFrame } from 'remotion';
import { scene } from './scene';

const fontReady = loadFont({ family: 'Space Mono', url: staticFile('SpaceMono-Regular.ttf') });

export const Film = () => {
  const frame = useCurrentFrame();
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) throw new Error('Film needs a 2D canvas');
    let active = true;
    fontReady.then(() => {
      if (active) scene.paint(ctx, frame);
    }).catch(cancelRender);
    return () => {
      active = false;
    };
  }, [frame]);
  return <canvas ref={canvas} width={scene.width} height={scene.height} />;
};
