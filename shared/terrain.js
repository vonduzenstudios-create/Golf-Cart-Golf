// Builds the terrain grid mesh for a course. The same triangles feed Rapier (server and client) and three.js.
// Vertices just outside the land mask are snapped onto its edge, so islands get smooth outlines.
export function buildTerrain(course) {
  const { bounds: B, cell } = course;
  const nx = Math.ceil((B.maxX - B.minX) / cell), nz = Math.ceil((B.maxZ - B.minZ) / cell);
  const W = nx + 1, H = nz + 1;
  const pos = new Float32Array(W * H * 3);
  const state = new Uint8Array(W * H); // 0 out, 1 inside, 2 snapped to the edge
  const mask = course.terrainMaskAt;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, x = B.minX + i * cell, z = B.minZ + j * cell;
    pos[k * 3] = x; pos[k * 3 + 2] = z;
    state[k] = mask(x, z) ? 1 : 0;
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i;
    if (state[k] !== 0) continue;
    let sx = 0, sz = 0, n = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= W || jj >= H) continue;
      const kk = jj * W + ii;
      if (state[kk] === 1) { sx += B.minX + ii * cell; sz += B.minZ + jj * cell; n++; }
    }
    if (!n) continue;
    let ox = pos[k * 3], oz = pos[k * 3 + 2], ix = sx / n, iz = sz / n;
    if (!mask(ix, iz)) continue;
    for (let it = 0; it < 9; it++) {
      const mx = (ox + ix) / 2, mz = (oz + iz) / 2;
      if (mask(mx, mz)) { ix = mx; iz = mz; } else { ox = mx; oz = mz; }
    }
    pos[k * 3] = ix; pos[k * 3 + 2] = iz;
    state[k] = 2;
  }
  for (let k = 0; k < W * H; k++) if (state[k]) pos[k * 3 + 1] = course.heightAt(pos[k * 3], pos[k * 3 + 2]);
  const idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
    if (!state[a] || !state[b] || !state[c] || !state[d]) continue;
    if (state[a] !== 1 && state[b] !== 1 && state[c] !== 1 && state[d] !== 1) continue;
    idx.push(a, c, b, b, c, d);
  }
  return { positions: pos, indices: new Uint32Array(idx), W, H };
}
