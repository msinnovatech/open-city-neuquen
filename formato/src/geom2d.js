// Plain 2D geometry on the world XZ plane. A point is [x, z].

export function signedArea(ring) {
  let a = 0;
  for (let i = 0, n = ring.length; i < n; i++) {
    const p = ring[i];
    const q = ring[(i + 1) % n];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

export function areaCentroid(ring) {
  let a = 0;
  let cx = 0;
  let cz = 0;
  // Work relative to the first point: keeps precision for rings far from the origin.
  const ox = ring[0][0];
  const oz = ring[0][1];
  for (let i = 0, n = ring.length; i < n; i++) {
    const px = ring[i][0] - ox;
    const pz = ring[i][1] - oz;
    const qx = ring[(i + 1) % n][0] - ox;
    const qz = ring[(i + 1) % n][1] - oz;
    const cross = px * qz - qx * pz;
    a += cross;
    cx += (px + qx) * cross;
    cz += (pz + qz) * cross;
  }
  if (Math.abs(a) < 1e-12) {
    let sx = 0;
    let sz = 0;
    for (const p of ring) {
      sx += p[0];
      sz += p[1];
    }
    return [sx / ring.length, sz / ring.length];
  }
  return [ox + cx / (3 * a), oz + cz / (3 * a)];
}

export function pointInRing(x, z, ring) {
  let inside = false;
  for (let i = 0, n = ring.length, j = n - 1; i < n; j = i++) {
    const xi = ring[i][0];
    const zi = ring[i][1];
    const xj = ring[j][0];
    const zj = ring[j][1];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// Closest point on segment a-b to p. Writes [x, z, t] into out and returns the squared distance.
export function closestOnSegment(px, pz, ax, az, bx, bz, out) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  let t = len2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / len2 : 0;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const cx = ax + dx * t;
  const cz = az + dz * t;
  if (out) {
    out[0] = cx;
    out[1] = cz;
    out[2] = t;
  }
  const ex = px - cx;
  const ez = pz - cz;
  return ex * ex + ez * ez;
}

const tmp = [0, 0, 0];

// Distance from p to the boundary of a ring; out receives the closest boundary point.
export function distanceToRing(x, z, ring, out) {
  let best = Infinity;
  for (let i = 0, n = ring.length; i < n; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % n];
    const d2 = closestOnSegment(x, z, a[0], a[1], b[0], b[1], tmp);
    if (d2 < best) {
      best = d2;
      if (out) {
        out[0] = tmp[0];
        out[1] = tmp[1];
      }
    }
  }
  return Math.sqrt(best);
}

// Distance from p to a polyline; out receives [x, z, segmentIndex, t].
export function distanceToPolyline(x, z, pts, out) {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const d2 = closestOnSegment(x, z, a[0], a[1], b[0], b[1], tmp);
    if (d2 < best) {
      best = d2;
      if (out) {
        out[0] = tmp[0];
        out[1] = tmp[1];
        out[2] = i;
        out[3] = tmp[2];
      }
    }
  }
  return Math.sqrt(best);
}

// Parameter t in [0, 1] along p0-p1 where it first crosses segment a-b, or -1.
export function segmentHit(p0x, p0z, p1x, p1z, ax, az, bx, bz) {
  const rx = p1x - p0x;
  const rz = p1z - p0z;
  const sx = bx - ax;
  const sz = bz - az;
  const den = rx * sz - rz * sx;
  if (Math.abs(den) < 1e-12) return -1;
  const qx = ax - p0x;
  const qz = az - p0z;
  const t = (qx * sz - qz * sx) / den;
  const u = (qx * rz - qz * rx) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return -1;
  return t;
}

// Position and unit direction at arc length s along a polyline.
export function pointAlong(pts, s) {
  let acc = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const dx = pts[i + 1][0] - pts[i][0];
    const dz = pts[i + 1][1] - pts[i][1];
    const len = Math.hypot(dx, dz);
    if (s <= acc + len || i + 2 === pts.length) {
      const t = len > 0 ? Math.min(1, Math.max(0, (s - acc) / len)) : 0;
      return { x: pts[i][0] + dx * t, z: pts[i][1] + dz * t, dx: len > 0 ? dx / len : 1, dz: len > 0 ? dz / len : 0 };
    }
    acc += len;
  }
  return { x: pts[0][0], z: pts[0][1], dx: 1, dz: 0 };
}

export function polylineLength(pts) {
  let len = 0;
  for (let i = 0; i + 1 < pts.length; i++) len += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
  return len;
}

export function wrapAngle(a) {
  a = (a + Math.PI) % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a - Math.PI;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// A compact row stores its ring as whole decimetres: the first vertex from the
// tile's corner, each next one as a step from the previous vertex
// (cities/montevideo/pipeline/buildings.py). Rows with [x,z] pairs pass through.
export function expandRow(row,tx,tz){
  const p=row[2];
  if(!p.length||Array.isArray(p[0]))return row;
  const ring=[];
  let x=tx*4000,z=tz*4000;
  for(let i=0;i+1<p.length;i+=2){x+=p[i];z+=p[i+1];ring.push([x/10,z/10]);}
  return [row[0],row[1],ring,...row.slice(3)];
}
