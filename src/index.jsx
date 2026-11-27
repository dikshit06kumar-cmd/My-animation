import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Video } from './Video.jsx';
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from './timing.js';

const Root = () => (
  <Composition
    id="SeaGotADoor"
    component={Video}
    durationInFrames={TOTAL_FRAMES}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
);

registerRoot(Root);
