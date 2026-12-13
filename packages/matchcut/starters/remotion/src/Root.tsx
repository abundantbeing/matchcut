import { Composition } from 'remotion';
import { Film } from './Film';
import { scene } from './film';

export const Root = () => (
  <Composition id="Film" component={Film} width={scene.width} height={scene.height} fps={scene.fps} durationInFrames={scene.frames} />
);
