import React, { useEffect, useRef, useState } from 'react';
import { PANTONE } from '../../theme/colors';
import { useReducedMotion } from '../../utils/useReducedMotion';
import { canUse3d } from '../../utils/webgl';
import { BrandMark } from '../Brand';

const REST = { turn: -0.35, tilt: 0.12 };

// Le « e » en volume : il se dessine en arrivant à l'écran, puis suit le pointeur. À plat sans 3D.
const LogoScene = ({ className = '' }) => {
  const holderRef = useRef(null);
  const canvasRef = useRef(null);
  const isCalm = useReducedMotion();
  const [is3d, setIs3d] = useState(canUse3d);

  useEffect(() => {
    if (!is3d) return undefined;
    const holder = holderRef.current;
    const pose = { draw: isCalm ? 1 : 0, ...REST };
    const goal = { ...REST };
    let isGone = false;
    let isSeen = false;
    let isHeld = false;
    let frame = 0;
    let logo = null;

    const paint = (now) => {
      frame = 0;
      if (!isHeld) goal.turn = isCalm ? REST.turn : Math.sin(now / 1900) * 0.55;
      if (!isHeld) goal.tilt = REST.tilt;
      pose.draw = Math.min(1, pose.draw + 0.011);
      pose.turn += (goal.turn - pose.turn) * 0.07;
      pose.tilt += (goal.tilt - pose.tilt) * 0.07;
      logo.render({ ...pose, draw: pose.draw * pose.draw * (3 - 2 * pose.draw) });
      if (!isCalm || isHeld) wake();
    };
    const wake = () => {
      if (!frame && logo && isSeen && !isGone) frame = requestAnimationFrame(paint);
    };
    const fit = () => {
      const { width, height } = holder.getBoundingClientRect();
      if (!width || !height || !logo) return;
      logo.resize(width, height, Math.min(window.devicePixelRatio, 2));
      wake();
    };
    const follow = ({ clientX, clientY }) => {
      const { left, top, width, height } = holder.getBoundingClientRect();
      isHeld = true;
      goal.turn = ((clientX - left) / width - 0.5) * 2.4;
      goal.tilt = ((clientY - top) / height - 0.5) * 1.1;
      wake();
    };
    const release = () => { isHeld = false; };

    const resize = new ResizeObserver(fit);
    const visibility = new IntersectionObserver(([entry]) => {
      isSeen = entry.isIntersecting;
      wake();
    }, { threshold: 0.2 });
    import('../../scene3d/logo').then(({ createLogo }) => {
      if (isGone) return;
      logo = createLogo({ canvas: canvasRef.current, color: PANTONE.trace });
      resize.observe(holder);
      visibility.observe(holder);
      fit();
    }).catch(() => setIs3d(false));
    holder.addEventListener('pointermove', follow);
    holder.addEventListener('pointerleave', release);

    return () => {
      isGone = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      holder.removeEventListener('pointermove', follow);
      holder.removeEventListener('pointerleave', release);
      logo?.dispose();
    };
  }, [is3d, isCalm]);

  return (
    <div ref={holderRef} className={`touch-pan-y ${className}`}>
      {is3d
        ? <canvas ref={canvasRef} className="h-full w-full" aria-hidden="true" />
        : <BrandMark className="mx-auto h-full w-auto p-10" />}
    </div>
  );
};

export default LogoScene;
