import { useEffect, useRef, useState } from "react";

// Shows a product's 3D model turning slowly. The model is a small saved copy
// (public/models), so the home page loads fast and uses no ShapeDiver sessions.
// The picture shows until the model is ready, and stays if 3D isn't available.

const SECONDS_PER_TURN = 40;

const loadScene = async (canvas, url, view) => {
  const [THREE, { GLTFLoader }, { RoomEnvironment }] = await Promise.all([
    import("three"),
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/environments/RoomEnvironment.js"),
  ]);
  const { scene: model } = await new GLTFLoader().loadAsync(url);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04);
  scene.environment = environment.texture;

  // Turn around the model's centre, at a size of 1 whatever units it was drawn in
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const scale = 1 / size.length();
  model.position.sub(box.getCenter(new THREE.Vector3()));
  const turntable = new THREE.Group();
  turntable.add(model);
  turntable.scale.setScalar(scale);
  turntable.rotation.y = view.startAngle;
  scene.add(turntable);

  const light = new THREE.DirectionalLight(0xffffff, 1.7);
  light.position.set(0.5, 2, 0.9);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.005;
  light.shadow.radius = 10;
  Object.assign(light.shadow.camera, { left: -0.8, right: 0.8, top: 0.8, bottom: -0.8, near: 0.1, far: 5 });
  scene.add(light);
  model.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = true;
    node.receiveShadow = true;
    node.material.envMapIntensity = 0.45;
    if (node.material.map) node.material.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  });

  if (view.floor) {
    const floor = new THREE.Mesh(new THREE.CircleGeometry(3, 48), new THREE.ShadowMaterial({ opacity: 0.13 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = (-size.y * scale) / 2;
    floor.receiveShadow = true;
    scene.add(floor);
  }

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
  const halfHeight = (size.y * scale) / 2;
  const radius = (Math.hypot(size.x, size.z) * scale) / 2;
  const resize = () => {
    const { clientWidth, clientHeight } = canvas;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    // Far enough back that the model fits at every angle it turns through
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max((halfHeight + radius * 0.3) / tan, radius / (tan * camera.aspect)) * 1.02 + radius * 0.6;
    camera.position.set(0, distance * Math.sin(view.tilt), distance * Math.cos(view.tilt));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  };
  const render = () => renderer.render(scene, camera);

  return {
    resize,
    render,
    turn: (seconds) => {
      turntable.rotation.y += (seconds * Math.PI * 2) / SECONDS_PER_TURN;
    },
    dispose: () => {
      scene.traverse((node) => {
        node.geometry?.dispose();
        node.material?.map?.dispose();
        node.material?.dispose();
      });
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
};

const RotatingModel = ({ model, image, alt }) => {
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
      view.turn(Math.min((now - last) / 1000, 0.1));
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

    // Load when the card is nearly in view, and stop turning when it isn't
    const seen = new IntersectionObserver(
      async ([entry]) => {
        visible = entry.isIntersecting;
        update();
        if (!visible || loading) return;
        loading = true;
        try {
          const loaded = await loadScene(canvas, model.url, model);
          if (closed) return loaded.dispose();
          view = loaded;
          update();
          setReady(true);
        } catch (error) {
          console.error("3D model not available, showing the picture instead", error);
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
  }, [model]);

  return (
    <div className="relative w-full h-[320px] md:h-[420px] bg-gradient-to-b from-white to-gray-100">
      <img
        src={image}
        alt={alt}
        className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-700 ${ready ? "opacity-0" : ""}`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 w-full h-full transition-opacity duration-700 ${ready ? "" : "opacity-0"}`}
      />
    </div>
  );
};

export default RotatingModel;
