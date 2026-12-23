import React, { useEffect, useRef } from 'react';
import { fitCanvas, SCENE_FONT, whenFontReady } from './canvas';

// Une image fixe du décor, redessinée quand sa boîte change de taille.
// draw(ctx, taille, police) doit être stable (déclarée hors du composant ou mémorisée).
const SceneStill = ({ draw, className }) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let isMounted = true;
    const paint = () => {
      const size = isMounted && fitCanvas(canvas);
      if (size) draw(ctx, size, SCENE_FONT);
    };
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    paint();
    whenFontReady(paint);
    return () => {
      isMounted = false;
      observer.disconnect();
    };
  }, [draw]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
};

export default SceneStill;
