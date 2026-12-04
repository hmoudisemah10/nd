"use client";

export interface GesturePoint {
  x: number;
  y: number;
}

export type GestureSymbol = "cercle" | "triangle" | "zigzag" | "v" | "carre";

export interface GestureResult {
  name: GestureSymbol | null;
  score: number;
}

const NUM_POINTS = 32;
const SQUARE_SIZE = 250;
const HALF_DIAGONAL = 0.5 * Math.sqrt(SQUARE_SIZE * SQUARE_SIZE * 2);
const PHI = 0.5 * (-1 + Math.sqrt(5));
const ANGLE_RANGE = (45 * Math.PI) / 180;
const ANGLE_PRECISION = (2 * Math.PI) / 180;

function pathLength(points: GesturePoint[]): number {
  let d = 0;
  for (let i = 1; i < points.length; i += 1) {
    d += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return d;
}

function resample(points: GesturePoint[], n: number): GesturePoint[] {
  const src = points.map((p) => ({ ...p }));
  const interval = pathLength(src) / (n - 1);
  if (interval <= 0.0001) {
    return Array.from({ length: n }, () => ({ ...src[0] }));
  }

  let acc = 0;
  const out: GesturePoint[] = [{ ...src[0] }];
  let i = 1;
  while (i < src.length) {
    const prev = src[i - 1];
    const curr = src[i];
    const d = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    if (acc + d >= interval) {
      const t = (interval - acc) / d;
      const q = { x: prev.x + t * (curr.x - prev.x), y: prev.y + t * (curr.y - prev.y) };
      out.push(q);
      src.splice(i, 0, q);
      acc = 0;
      i += 1;
    } else {
      acc += d;
      i += 1;
    }
  }
  while (out.length < n) {
    out.push({ ...src[src.length - 1] });
  }
  return out.slice(0, n);
}

function centroid(points: GesturePoint[]): GesturePoint {
  let x = 0;
  let y = 0;
  for (const p of points) {
    x += p.x;
    y += p.y;
  }
  return { x: x / points.length, y: y / points.length };
}

function rotateBy(points: GesturePoint[], radians: number): GesturePoint[] {
  const c = centroid(points);
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return points.map((p) => {
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    return {
      x: dx * cos - dy * sin + c.x,
      y: dx * sin + dy * cos + c.y,
    };
  });
}

function boundingBox(points: GesturePoint[]): { w: number; h: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return { w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}

function normalizePoints(raw: GesturePoint[]): GesturePoint[] {
  let pts = resample(raw, NUM_POINTS);
  const c0 = centroid(pts);
  const indicative = Math.atan2(c0.y - pts[0].y, c0.x - pts[0].x);
  pts = rotateBy(pts, -indicative);

  const { w, h } = boundingBox(pts);
  pts = pts.map((p) => ({
    x: p.x * (SQUARE_SIZE / w),
    y: p.y * (SQUARE_SIZE / h),
  }));

  const c1 = centroid(pts);
  return pts.map((p) => ({ x: p.x - c1.x, y: p.y - c1.y }));
}

function pathDistance(a: GesturePoint[], b: GesturePoint[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) {
    sum += Math.hypot(a[i].x - b[i].x, a[i].y - b[i].y);
  }
  return sum / a.length;
}

function distanceAtBestAngle(pts: GesturePoint[], template: GesturePoint[]): number {
  let a = -ANGLE_RANGE;
  let b = ANGLE_RANGE;
  let x1 = PHI * a + (1 - PHI) * b;
  let f1 = pathDistance(rotateBy(pts, x1), template);
  let x2 = (1 - PHI) * a + PHI * b;
  let f2 = pathDistance(rotateBy(pts, x2), template);

  while (Math.abs(b - a) > ANGLE_PRECISION) {
    if (f1 < f2) {
      b = x2;
      x2 = x1;
      f2 = f1;
      x1 = PHI * a + (1 - PHI) * b;
      f1 = pathDistance(rotateBy(pts, x1), template);
    } else {
      a = x1;
      x1 = x2;
      f1 = f2;
      x2 = (1 - PHI) * a + PHI * b;
      f2 = pathDistance(rotateBy(pts, x2), template);
    }
  }
  return Math.min(f1, f2);
}

function makeCircleTemplate(): GesturePoint[] {
  const pts: GesturePoint[] = [];
  for (let i = 0; i <= 24; i += 1) {
    const a = (Math.PI * 2 * i) / 24;
    pts.push({ x: Math.cos(a) * 100, y: Math.sin(a) * 100 });
  }
  return normalizePoints(pts);
}

const TEMPLATES: Array<{ name: GestureSymbol; points: GesturePoint[] }> = [
  { name: "cercle", points: makeCircleTemplate() },
  {
    name: "triangle",
    points: normalizePoints([
      { x: 0, y: -100 },
      { x: 100, y: 100 },
      { x: -100, y: 100 },
      { x: 0, y: -100 },
    ]),
  },
  {
    name: "zigzag",
    points: normalizePoints([
      { x: -100, y: -80 },
      { x: 80, y: -80 },
      { x: -80, y: 40 },
      { x: 100, y: 40 },
    ]),
  },
  {
    name: "v",
    points: normalizePoints([
      { x: -90, y: -90 },
      { x: 0, y: 100 },
      { x: 90, y: -90 },
    ]),
  },
  {
    name: "carre",
    points: normalizePoints([
      { x: -90, y: -90 },
      { x: 90, y: -90 },
      { x: 90, y: 90 },
      { x: -90, y: 90 },
      { x: -90, y: -90 },
    ]),
  },
];

export function recognizeGesture(rawPoints: GesturePoint[]): GestureResult {
  if (rawPoints.length < 6 || pathLength(rawPoints) < 40) {
    return { name: null, score: 0 };
  }

  const candidate = normalizePoints(rawPoints);
  let bestDist = Infinity;
  let bestName: GestureSymbol | null = null;

  for (const tpl of TEMPLATES) {
    const d = distanceAtBestAngle(candidate, tpl.points);
    if (d < bestDist) {
      bestDist = d;
      bestName = tpl.name;
    }
  }

  const score = Math.max(0, 1 - bestDist / HALF_DIAGONAL);
  if (score < 0.62) {
    return { name: null, score };
  }
  return { name: bestName, score };
}
