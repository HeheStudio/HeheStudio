import { useEffect, useRef, useState } from "react";

// Shows a product in 3D, slowly changing size and material. The designs it goes
// through are in src/lib/shelfScenes.js. The picture shows until the 3D is ready,
// and stays if 3D isn't available.

const MovingProduct = ({ scene, image, alt }) => {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let view = null;
    let loading = false;
    let visible = false;
    let closed = false;
    let frame = 0;
    let last = 0;

    const animate = (now) => {
      // The first frame can be timed slightly before `last`, so never go backwards
      view.advance(Math.min(Math.max(now - last, 0) / 1000, 0.1));
      last = now;
      view.render();
      frame = requestAnimationFrame(animate);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (!view || !visible) return;
      view.resize();
      view.render();
      if (still) return;
      last = performance.now();
      frame = requestAnimationFrame(animate);
    };

    // Load when the card is nearly in view, and stop moving when it isn't
    const seen = new IntersectionObserver(
      async ([entry]) => {
        visible = entry.isIntersecting;
        update();
        if (!visible || loading) return;
        loading = true;
        try {
          const { default: createScene } = await import("../lib/shelfScenes");
          const loaded = await createScene(canvas, scene);
          if (closed) return loaded.dispose();
          view = loaded;
          update();
          setReady(true);
        } catch (error) {
          console.error("3D view not available, showing the picture instead", error);
        }
      },
      { rootMargin: "200px" },
    );
    seen.observe(canvas);
    const sized = new ResizeObserver(update);
    sized.observe(canvas);

    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      seen.disconnect();
      sized.disconnect();
      view?.dispose();
    };
  }, [scene]);

  return (
    <div className="relative w-full h-[320px] md:h-[420px] bg-gradient-to-b from-white to-gray-100">
      <img
        src={image}
        alt={alt}
        className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${ready ? "opacity-0" : ""}`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${ready ? "" : "opacity-0"}`}
      />
    </div>
  );
};

export default MovingProduct;
