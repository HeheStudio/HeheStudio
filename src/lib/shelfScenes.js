// The moving 3D shelves on the home page. They are drawn here from the same sizes
// and materials as the ShapeDiver models, so they use no ShapeDiver sessions.
// If a material or size range changes in Grasshopper, change it here too.
// Sizes are in mm.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const HOLD_SECONDS = 2; // how long each design stays still
const CHANGE_SECONDS = 4; // how long it takes to become the next one

// `picture` repeats every `tile` mm: [across the grain, along the grain]
const WOOD = {
  elm: { picture: "/models/elm.webp", tile: [1380, 2070] },
  nordic: { picture: "/models/nordic.webp", tile: [1380, 2070] },
  oak: { picture: "/models/oak.webp", tile: [600, 1200] },
  walnut: { picture: "/models/walnut.webp", tile: [600, 1200] },
};

// The custom shelf shows all six of its materials. `divider` goes from 0 (left)
// to 1 (right, where it disappears). `left` and `right` count the spaces.
const CUSTOM_SHELF_DESIGNS = [
  { material: WOOD.elm, width: 1284, height: 2066, depth: 500, divider: 0.61, left: 6, right: 10 },
  { material: { colour: "#d3c8be" }, width: 1750, height: 1250, depth: 400, divider: 0.4, left: 3, right: 4 }, // Cashmere
  { material: WOOD.nordic, width: 800, height: 2000, depth: 350, divider: 1, left: 6, right: 6 },
  { material: { colour: "#656764" }, width: 1500, height: 1600, depth: 450, divider: 0.5, left: 4, right: 6 }, // Dust Grey
  { material: { colour: "#fafafa" }, width: 1900, height: 900, depth: 400, divider: 0.66, left: 2, right: 3 }, // White
  { material: { colour: "#202021" }, width: 1000, height: 1800, depth: 320, divider: 0.3, left: 7, right: 5 }, // Black
];

// The floating shelf shows all seven of its materials
const FLOATING_SHELF_DESIGNS = [
  { material: WOOD.oak, length: 1000, depth: 200, thickness: 38, books: 1, plant: 1 },
  { material: WOOD.walnut, length: 1600, depth: 250, thickness: 50, books: 1, plant: 0 },
  { material: { colour: "#ffffff" }, length: 700, depth: 180, thickness: 25, books: 0, plant: 1 }, // White
  { material: { colour: "#5e5d5b" }, length: 1300, depth: 220, thickness: 38, books: 1, plant: 1 }, // Onyx Grey
  { material: { colour: "#c7a88c" }, length: 1800, depth: 200, thickness: 50, books: 1, plant: 0 }, // Paintable MDF
  { material: { colour: "#d3ccc2" }, length: 900, depth: 160, thickness: 25, books: 0, plant: 0 }, // Light Grey
  { material: { colour: "#161616" }, length: 1200, depth: 250, thickness: 38, books: 0, plant: 1 }, // Black
];

const { lerp, clamp, smootherstep, degToRad } = THREE.MathUtils;

const loadSurface = async (renderer, { picture, colour, tile = [1000, 1000] }) => {
  let map;
  if (picture) {
    map = await new THREE.TextureLoader().loadAsync(picture);
    map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
    map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  } else {
    const rgb = new THREE.Color(colour).getRGB({}, THREE.SRGBColorSpace);
    map = new THREE.DataTexture(new Uint8Array([rgb.r * 255, rgb.g * 255, rgb.b * 255, 255].map(Math.round)), 1, 1);
    map.needsUpdate = true;
  }
  map.colorSpace = THREE.SRGBColorSpace;
  return { map, tile: new THREE.Vector2(...tile) };
};

// One material for the whole shelf, which can fade from one surface to another
const createShelfMaterial = (surfaces) => {
  const fade = {
    fromMap: { value: null },
    toMap: { value: null },
    fromTile: { value: null },
    toTile: { value: null },
    fade: { value: 0 },
  };
  const material = new THREE.MeshStandardMaterial({ map: surfaces[0].map, roughness: 0.75, envMapIntensity: 0.45 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, fade);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform sampler2D fromMap, toMap;
        uniform vec2 fromTile, toTile;
        uniform float fade;`
      )
      .replace(
        "#include <map_fragment>",
        "diffuseColor *= mix(texture2D(fromMap, vMapUv / fromTile), texture2D(toMap, vMapUv / toTile), fade);"
      );
  };
  const show = (from, to, amount) => {
    fade.fromMap.value = surfaces[from].map;
    fade.fromTile.value = surfaces[from].tile;
    fade.toMap.value = surfaces[to].map;
    fade.toTile.value = surfaces[to].tile;
    fade.fade.value = amount;
  };
  show(0, 0, 0);
  return { material, show };
};

// A board whose wood picture keeps its real scale when the board changes size
const createBoard = (material, grain, index) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const corners = mesh.geometry.attributes.position.clone();
  const normals = mesh.geometry.attributes.normal;
  const uv = mesh.geometry.attributes.uv;
  const across = index * 397; // so that neighbouring boards don't look the same
  const along = index * 683;

  // Each range is [from, to]
  mesh.userData.place = (x, y, z) => {
    const size = [x[1] - x[0], y[1] - y[0], z[1] - z[0]];
    mesh.visible = Math.min(...size) > 0.5;
    if (!mesh.visible) return;
    mesh.scale.set(...size);
    mesh.position.set((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);
    for (let i = 0; i < corners.count; i++) {
      const point = [corners.getX(i) * size[0], (corners.getY(i) + 0.5) * size[1], corners.getZ(i) * size[2]];
      const normal = [normals.getX(i), normals.getY(i), normals.getZ(i)];
      const flat = [0, 1, 2].filter((axis) => Math.abs(normal[axis]) < 0.5);
      const v = flat.includes(grain) ? grain : flat[1];
      const u = flat.find((axis) => axis !== v);
      uv.setXY(i, point[u] + across, point[v] + along);
    }
    uv.needsUpdate = true;
  };
  return mesh;
};

const X = 0;
const Y = 1;

const customShelf = () => {
  const BOARD = 18;
  const KICK = 70.5;
  const MOST_SPACES = 10;
  const TURN_SECONDS = 40;

  return {
    designs: CUSTOM_SHELF_DESIGNS,
    shadowSize: 1.7,
    lightFrom: [1, 4, 1.8],
    brightness: 1.7,
    build: ({ scene, material }) => {
      const shelf = new THREE.Group();
      scene.add(shelf);
      let count = 0;
      const board = (grain) => {
        const mesh = createBoard(material, grain, count++);
        shelf.add(mesh);
        return mesh.userData.place;
      };
      const [leftSide, rightSide, divider] = [board(Y), board(Y), board(Y)];
      const [top, base, kickFront, kickBack] = [board(X), board(X), board(X), board(X)];
      const leftShelves = Array.from({ length: MOST_SPACES - 1 }, () => board(X));
      const rightShelves = Array.from({ length: MOST_SPACES - 1 }, () => board(X));

      const floor = new THREE.Mesh(new THREE.CircleGeometry(8000, 48), new THREE.ShadowMaterial({ opacity: 0.13 }));
      floor.rotation.x = -Math.PI / 2;
      floor.receiveShadow = true;
      scene.add(floor);

      return ({ width, height, depth, divider: dividerAt, left, right }, seconds) => {
        const w = width / 2;
        const d = depth / 2;
        const under = height - BOARD;
        const innerLeft = -w + BOARD;
        const innerRight = w - BOARD;
        const dividerLeft = innerLeft + dividerAt * (innerRight - innerLeft);
        // 1 mm back from the front, so faces that pass through each other don't flicker
        const inset = [-d + 1, d - 1];

        leftSide([-w, innerLeft], [0, under], [-d, d]);
        rightSide([innerRight, w], [0, under], [-d, d]);
        top([-w, w], [under, height], [-d, d]);
        base([innerLeft, innerRight], [KICK, KICK + BOARD], inset);
        kickFront([innerLeft, innerRight], [0, KICK], [d - 2 * BOARD, d - BOARD]);
        kickBack([innerLeft, innerRight], [0, KICK], [-d + BOARD, -d + 2 * BOARD]);
        divider([dividerLeft, dividerAt > 0.999 ? dividerLeft : dividerLeft + BOARD], [KICK + BOARD, under], inset);

        // Evenly spaced. When a shelf is added it comes down from under the top.
        const space = (shelves, spaces, from, to) =>
          shelves.forEach((place, i) => {
            const bottom = KICK + ((i + 1) * (under - KICK)) / spaces;
            place([from, i + 1 < spaces - 0.001 ? to : from], [bottom, bottom + BOARD], inset);
          });
        space(leftShelves, left, innerLeft, dividerLeft);
        space(rightShelves, right, dividerLeft + BOARD, innerRight);

        // Turns a little slower when it faces us, and quicker when it is side on
        const turn = -0.8 + (seconds * Math.PI * 2) / TURN_SECONDS;
        shelf.rotation.y = turn - 0.22 * Math.sin(2 * turn);

        // Follow the shelf only part of the way, so you can see it change size
        const shownHeight = lerp(height, 2000, 0.45);
        const shownRadius = lerp(Math.hypot(width, depth), 1700, 0.45) / 2;
        return { target: [0, shownHeight * 0.47, 0], halfHeight: shownHeight / 2, halfWidth: shownRadius, yaw: 0, pitch: 0.16 };
      };
    },
  };
};

const floatingShelf = () => {
  const SWING_SECONDS = 18;
  const SWING_ANGLE = 0.5;

  return {
    designs: FLOATING_SHELF_DESIGNS,
    shadowSize: 1.5,
    lightFrom: [1, 3.3, 2.5],
    brightness: 1.45,
    build: async ({ scene, material }) => {
      const shelf = createBoard(material, X, 0);
      scene.add(shelf);

      const wall = new THREE.Mesh(
        new THREE.PlaneGeometry(40000, 40000),
        new THREE.MeshStandardMaterial({ color: "#c3c9c2", roughness: 1, envMapIntensity: 0.45 })
      );
      wall.receiveShadow = true;
      scene.add(wall);

      // Both are saved around the right-hand end of the shelf, in metres
      const { scene: props } = await new GLTFLoader().loadAsync("/models/books-and-plant.glb");
      const items = ["books", "plant"].map((name) => {
        const item = props.getObjectByName(name);
        const middle = new THREE.Box3().setFromObject(item).getCenter(new THREE.Vector3()).x * 1000;
        item.traverse((node) => {
          if (!node.isMesh) return;
          node.castShadow = true;
          node.receiveShadow = true;
          node.material.envMapIntensity = 0.45;
          node.geometry.translate(-middle / 1000, 0, 0);
        });
        scene.add(item);
        return { name, item, middle };
      });

      return (design, seconds) => {
        const { length, depth, thickness } = design;
        shelf.userData.place([-length / 2, length / 2], [-thickness, 0], [0, depth]);
        items.forEach(({ name, item, middle }) => {
          item.visible = design[name] > 0.01;
          item.scale.setScalar(Math.max(design[name], 0.01) * 1000);
          item.position.set(length / 2 + middle, 0, depth / 2);
        });
        return {
          target: [0, 70, 60],
          halfHeight: 260,
          halfWidth: lerp(length, 1300, 0.45) / 2 + 60,
          yaw: Math.sin((seconds * Math.PI * 2) / SWING_SECONDS - 0.9) * SWING_ANGLE,
          pitch: 0.3,
        };
      };
    },
  };
};

const SCENES = { "custom-shelf": customShelf, "floating-shelf": floatingShelf };

const createScene = async (canvas, name) => {
  const { designs, shadowSize, lightFrom, brightness, build } = SCENES[name]();

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Everything inside `scene` is in mm, and shown in metres
  const world = new THREE.Scene();
  const scene = new THREE.Group();
  scene.scale.setScalar(0.001);
  world.add(scene);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04);
  world.environment = environment.texture;

  const light = new THREE.DirectionalLight(0xffffff, brightness);
  light.position.set(...lightFrom);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.bias = -0.0005;
  light.shadow.normalBias = 0.008;
  light.shadow.radius = 8;
  Object.assign(light.shadow.camera, {
    left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize, near: 0.1, far: 9,
  });
  world.add(light);

  const surfaces = await Promise.all(designs.map((design) => loadSurface(renderer, design.material)));
  const { material, show } = createShelfMaterial(surfaces);
  const update = await build({ scene, material });

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  const target = new THREE.Vector3();
  let seconds = 0;

  const render = () => {
    // Where we are between one design and the next
    const step = seconds / (HOLD_SECONDS + CHANGE_SECONDS);
    const from = Math.floor(step) % designs.length;
    const to = (from + 1) % designs.length;
    const changing = clamp(((step % 1) * (HOLD_SECONDS + CHANGE_SECONDS) - HOLD_SECONDS) / CHANGE_SECONDS, 0, 1);
    const amount = smootherstep(changing, 0, 1);
    const design = {};
    Object.keys(designs[from]).forEach((key) => {
      if (key === "material") return;
      const [a, b] = [designs[from][key], designs[to][key]];
      // Books and plants leave early and arrive late, and quicker than the shelf changes
      const quick = b > a ? smootherstep(changing, 0.6, 0.85) : smootherstep(changing, 0.1, 0.35);
      design[key] = lerp(a, b, key === "books" || key === "plant" ? quick : amount);
    });
    show(from, to, smootherstep(changing, 0.2, 0.8));

    const view = update(design, seconds);
    const tan = Math.tan(degToRad(camera.fov / 2));
    // Far enough back that the shelf fits at every angle
    const distance =
      (Math.max((view.halfHeight * 1.2) / tan, (view.halfWidth * 1.05) / (tan * camera.aspect)) + view.halfWidth * 0.5) / 1000;
    target.set(...view.target).divideScalar(1000);
    camera.position
      .set(Math.sin(view.yaw) * Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.yaw) * Math.cos(view.pitch))
      .multiplyScalar(distance)
      .add(target);
    camera.lookAt(target);
    renderer.render(world, camera);
  };

  return {
    render,
    advance: (elapsed) => {
      seconds += elapsed;
    },
    resize: () => {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;
      renderer.setSize(clientWidth, clientHeight, false);
      camera.aspect = clientWidth / clientHeight;
      camera.updateProjectionMatrix();
    },
    dispose: () => {
      world.traverse((node) => {
        node.geometry?.dispose();
        node.material?.dispose();
      });
      surfaces.forEach(({ map }) => map.dispose());
      light.shadow.map?.dispose();
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
};

export default createScene;
