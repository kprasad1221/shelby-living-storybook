import * as T from './vendor/three.module.js';

// Bake a tight ambient-occlusion footprint from the planted, undeformed belly.
// The near contact is independent of the softer directional cast shadow.
export function contactWash() {
  const width = 100,
    depth = 144,
    spanX = 2.66,
    spanZ = 4.05;
  const field = new Float32Array(width * depth);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = depth;
  const ctx = canvas.getContext('2d');
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(spanX, spanZ),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.016, -0.275);
  mesh.onBeforeRender = (_renderer, scene) => {
    const skin = scene.getObjectByName('Shelby_Mantle');
    if (!skin) return;
    const p = skin.geometry.attributes.position,
      ids = skin.geometry.index;
    field.fill(1);
    const X = (i) => (p.getX(i) / spanX + 0.5) * width;
    const Z = (i) => ((p.getZ(i) + 0.275) / spanZ + 0.5) * depth;
    for (let k = 0; k < ids.count; k += 3) {
      const a = ids.getX(k),
        b = ids.getX(k + 1),
        c = ids.getX(k + 2);
      const ay = p.getY(a),
        by = p.getY(b),
        cy = p.getY(c);
      if (Math.min(ay, by, cy) > 0.39) continue;
      const ax = X(a),
        bx = X(b),
        cx = X(c),
        az = Z(a),
        bz = Z(b),
        cz = Z(c);
      const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(den) < 1e-7) continue;
      const firstZ = Math.max(0, Math.floor(Math.min(az, bz, cz)));
      const lastZ = Math.min(depth - 1, Math.ceil(Math.max(az, bz, cz)));
      const firstX = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
      const lastX = Math.min(width - 1, Math.ceil(Math.max(ax, bx, cx)));
      for (let z = firstZ; z <= lastZ; z++)
        for (let x = firstX; x <= lastX; x++) {
          const wa = ((bz - cz) * (x + 0.5 - cx) + (cx - bx) * (z + 0.5 - cz)) / den;
          const wb = ((cz - az) * (x + 0.5 - cx) + (ax - cx) * (z + 0.5 - cz)) / den;
          const wc = 1 - wa - wb;
          if (Math.min(wa, wb, wc) < 0) continue;
          const i = x + width * z;
          field[i] = Math.min(field[i], wa * ay + wb * by + wc * cy);
        }
    }
    const raw = document.createElement('canvas');
    raw.width = width;
    raw.height = depth;
    const rc = raw.getContext('2d'),
      image = rc.createImageData(width, depth);
    for (let i = 0; i < field.length; i++) {
      const j = 4 * i;
      image.data[j] = 57;
      image.data[j + 1] = 49;
      image.data[j + 2] = 34;
      image.data[j + 3] = Math.round(190 * Math.exp(-Math.max(0, field[i] - 0.02) * 9));
    }
    rc.putImageData(image, 0, 0);
    ctx.filter = 'blur(5px)';
    ctx.globalAlpha = 0.43;
    ctx.drawImage(raw, 0, 0);
    ctx.filter = 'blur(0.9px)';
    ctx.globalAlpha = 0.85;
    ctx.drawImage(raw, 0, 0);
    map.needsUpdate = true;
    mesh.onBeforeRender = () => {};
  };
  return mesh;
}
