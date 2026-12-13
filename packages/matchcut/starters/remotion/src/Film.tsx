import { loadFont } from '@remotion/fonts';
import { AbsoluteFill, staticFile, useCurrentFrame } from 'remotion';
import { LightCanvas } from 'matchcut/remotion';
import { scene } from './film';

loadFont({ family: 'Space Mono', url: staticFile('SpaceMono-Regular.ttf') });

export const Film = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: scene.brand.colors.bg }}>
      <LightCanvas draw={scene.draw} look={scene.look(frame)} post={scene.post(frame)} brand={scene.brand} />
    </AbsoluteFill>
  );
};
