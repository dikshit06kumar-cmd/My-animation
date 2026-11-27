import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { createEngine, W, H } from './engine.js';

/**
 * The 3D world, drawn from the frame number. One renderer for the whole
 * composition; every frame is a pure function of t, so any frame can be
 * rendered on its own.
 */
export const Stage = ({ t }) => {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const tRef = useRef(t);
  tRef.current = t;

  const [handle] = useState(() => delayRender('starting the three.js stage'));
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const engine = createEngine(canvasRef.current);
    engineRef.current = engine;
    engine.renderAt(tRef.current);
    setMounted(true);
    continueRender(handle);
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (engineRef.current) engineRef.current.renderAt(t);
  }, [t, mounted]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
};
