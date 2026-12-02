import React from 'react';
import { Composition } from 'remotion';
import { CoverPoster } from './Cover';
import { FontGate, Reel } from './Reel';
import tl from './tl.json';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="Reel"
      component={Reel}
      durationInFrames={Math.round(tl.total * tl.fps)}
      fps={tl.fps}
      width={1920}
      height={1080}
    />
    <Composition
      id="Cover"
      component={() => (
        <FontGate>
          <CoverPoster />
        </FontGate>
      )}
      durationInFrames={1}
      fps={tl.fps}
      width={1920}
      height={1080}
    />
  </>
);
