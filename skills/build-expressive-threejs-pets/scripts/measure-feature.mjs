/**
 * Measure a posed opaque feature twice, alone and behind the specified opaque surfaces.
 * Supply individual Three.js mesh instances from the live rig. Coordinates use
 * drawing-buffer pixels, with (0, 0) at top left. The scene and rig stay intact.
 */
export function measureFeature(THREE, renderer, camera, features, occluders = []) {
  if (!renderer.isWebGLRenderer || !features.length) {
    throw new Error("Supply a Three.js WebGL renderer and at least one feature mesh.");
  }
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const [width, height] = [size.x, size.y];
  const target = new THREE.WebGLRenderTarget(width, height);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const pixels = new Uint8Array(width * height * 4);
  const materials = [];
  function addSurface(source, color) {
    if (!source.isMesh) throw new Error("Select mesh instances, not groups.");
    const makeMaterial = original => {
      const material = new THREE.MeshBasicMaterial({
        color, side: original.side, toneMapped: false,
        blending: THREE.NoBlending
      });
      materials.push(material);
      return material;
    };
    source.updateWorldMatrix(true, false);
    const copy = source.clone(false);
    if (copy.isInstancedMesh) copy.instanceColor = null;
    copy.material = Array.isArray(source.material)
      ? source.material.map(makeMaterial)
      : makeMaterial(source.material);
    copy.matrixAutoUpdate = false;
    copy.matrix.copy(source.matrixWorld);
    copy.matrixWorld.copy(source.matrixWorld);
    copy.renderOrder = 0;
    copy.castShadow = copy.receiveShadow = false;
    scene.add(copy);
  }
  function capture() {
    renderer.clear();
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    let left = width, right = -1, bottom = height, top = -1, count = 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (pixels[(y * width + x) * 4] < 128) continue;
        left = Math.min(left, x); right = Math.max(right, x);
        bottom = Math.min(bottom, y); top = Math.max(top, y);
        count++;
      }
    }
    return count
      ? { x: left, y: height - 1 - top, width: right - left + 1,
          height: top - bottom + 1, pixels: count }
      : { x: null, y: null, width: 0, height: 0, pixels: 0 };
  }
  const previous = renderer.getRenderTarget();
  const previousFace = renderer.getActiveCubeFace();
  const previousMip = renderer.getActiveMipmapLevel();
  const previousAutoClear = renderer.autoClear;
  try {
    renderer.autoClear = true;
    renderer.setRenderTarget(target);
    for (const mesh of features) addSurface(mesh, 0xffffff);
    const projected = capture();
    for (const mesh of occluders) addSurface(mesh, 0x000000);
    const visible = capture();
    return { buffer: [width, height], projected, visible,
      exposedFraction: projected.pixels ? visible.pixels / projected.pixels : null };
  } finally {
    renderer.setRenderTarget(previous, previousFace, previousMip);
    renderer.autoClear = previousAutoClear;
    for (const material of materials) material.dispose();
    target.dispose();
  }
}
