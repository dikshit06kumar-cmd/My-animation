import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Stage } from './Stage.jsx';
import { FPS, dipAt } from './timing.js';

const CREAM = '#f2e8d5';

export const Video = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const dip = dipAt(t);

  return (
    <AbsoluteFill style={{ backgroundColor: CREAM }}>
      <Stage t={t} />
      <AbsoluteFill
        style={{
          backgroundColor: CREAM,
          opacity: dip,
          pointerEvents: 'none',
        }}
      />
    </AbsoluteFill>
  );
};
