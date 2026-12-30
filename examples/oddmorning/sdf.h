#pragma once
#include "vec.h"
#include "gen/glyphs.h"
static float *GTEX;
static thread_local bool SHADE = false;
enum { S_RBOX, S_SPHERE, S_EGG, S_EGGHALF, S_SQ, S_SQHALF, S_WHITE, S_YOLK, S_PAN, S_TOAST, S_TOMATO, S_LETTER, S_BODY, S_LID, S_CLOTH, S_MUG, S_PLATE, S_BLOB, S_KNIFE, S_CARD };
enum { M_TABLE, M_CLOTH, M_BODY, M_LID, M_CARD, M_CRUST, M_LOGO, M_SHELL, M_SQ, M_WHITE, M_YOLK, M_PAN, M_TOAST, M_TOMATO, M_MUG, M_PLATE, M_BUTTER };
struct Obj {
  int shape, mat; float pos[3], off[3], s[3], p[8], h[3], c[3]; M3 R; float smin, lo[3], hi[3], slo[3], shi[3]; float alb[3]; int seed; float b[14][4];
};
AI F rbox(F x, F y, F z, float hx, float hy, float hz, float r) {
  F a = vabs(x) - (hx - r), b = vabs(y) - (hy - r), c = vabs(z) - (hz - r);
  F ox = vmax(a, 0.f), oy = vmax(b, 0.f), oz = vmax(c, 0.f);
  return vsqrt(ox * ox + oy * oy + oz * oz) + vmin(vmax(a, vmax(b, c)), 0.f) - r;
}
AI F rbox2(F x, F y, float hx, float hy, float r) {
  F a = vabs(x) - (hx - r), b = vabs(y) - (hy - r); return len2(vmax(a, 0.f), vmax(b, 0.f)) + vmin(vmax(a, b), 0.f) - r;
}
AI F extrude(F d2, F y, float h, float r) {
  F a = d2 + r, b = vabs(y) - h + r; return vmin(vmax(a, b), 0.f) + len2(vmax(a, 0.f), vmax(b, 0.f)) - r;
}
AI F eggd(F r, F y, float ra, float rb) {
  const float k = 1.7320508f; float q = ra - rb;
  F a = len2(r, y) - q, b = len2(r, y - k * q), c = len2(r + q, y) - 2 * q;
  return sel(y < 0.f, a, sel(k * (r + q) < y, b, c)) - rb;
}
AI void harmonics(F x, F z, F &rr, F *c, F *s) {
  rr = vmax(len2(x, z), 1e-4f); c[1] = x / rr; s[1] = z / rr;
  for (int i = 2; i < 8; i++) { c[i] = c[i - 1] * c[1] - s[i - 1] * s[1]; s[i] = s[i - 1] * c[1] + c[i - 1] * s[1]; }
}
AI F glyphd(int g, F x, F z) {
  F u = (GX0 + x) / GEXT * (float)GS - .5f, v = (GBASE + z) / GEXT * (float)GS - .5f;
  F cu = clampv(u, 0, GS - 1.01f), cv = clampv(v, 0, GS - 1.01f), out = len2(u - cu, v - cv) * (GEXT / GS);
  F fu = vfloor(cu), fv = vfloor(cv); I i = vint(fv) * GS + vint(fu); fu = cu - fu; fv = cv - fv; const float *t = GTEX + g * GS * GS;
  return mix(mix(gather(t, i), gather(t, i + 1), fu), mix(gather(t, i + GS), gather(t, i + GS + 1), fu), fv) + out;
}
AI F whiteR(const Obj &o, F *c, F *s) {
  float w = o.p[2];
  return o.p[0] * (1.f + w * (.10f * c[2] + .065f * s[3] + .05f * c[5] - .045f * s[4] - .03f * s[1] + .035f * s[7]));
}
static inline F shapeD(const Obj &o, V3 q) {
  switch (o.shape) {
  case S_RBOX: return rbox(q.x, q.y, q.z, o.p[0], o.p[1], o.p[2], o.p[3]);
  case S_SPHERE: return len(q) - o.p[0];
  case S_EGG: return eggd(len2(q.x, q.z), q.y, .5f, .17f);
  case S_EGGHALF: {
    F c[8], s[8], rr; harmonics(q.x, q.z, rr, c, s); F d = eggd(rr, q.y, .5f, .17f); const float th = SHADE ? .07f : .022f; d = vabs(d + th) - th;
    F cut = (q.y - .1f - .05f * s[7] - .035f * c[4] + .02f * s[3]) * .8f; return smax(d, cut * o.p[0], .02f);
  }
  case S_SQ: return mix(rbox(q.x, q.y, q.z, .5f, .5f, .5f, .2f), len(q) - .62f, K(.22f));
  case S_SQHALF: {
    F c[8], s[8], rr; harmonics(q.x, q.z, rr, c, s); F d = mix(rbox(q.x, q.y, q.z, .5f, .5f, .5f, .2f), len(q) - .62f, K(.22f)); const float th = SHADE ? .07f : .025f; d = vabs(d + th) - th;
    F cut = (q.y - .02f - .05f * s[7] - .04f * c[4] + .02f * s[3]) * .8f; return smax(d, cut * o.p[0], .02f);
  }
  case S_WHITE: {
    F c[8], s[8], rr; harmonics(q.x, q.z, rr, c, s); F R = whiteR(o, c, s);
    float h = o.p[1]; F d2 = (rr - R) * .93f;
    F lump = .5f * h * (noise2(q.x * 3.1f / o.p[0] + 7.f, q.z * 3.1f / o.p[0] + 3.f, 5) - .5f) * smooth(0, .3f, -d2);
    if (o.p[6] > 0) d2 = d2 + o.p[6] * .05f * (noise3(v3(q.x * 3.2f, K(o.p[7] * 4.f), q.z * 3.2f)) - .5f) * smooth(-.4f, -.05f, d2);
    F hh = h * (1.f + .35f * vexp(-(d2 + h * 1.4f) * (d2 + h * 1.4f) / (h * h * .9f)) ) + lump;
    F a = d2 + h * .9f, b = vabs(q.y) - hh + h * .9f; F d = vmin(vmax(a, b), 0.f) + len2(vmax(a, 0.f), vmax(b, 0.f)) - h * .9f;
    F ex = q.x - o.p[3], ez = q.z - o.p[4]; float er = o.p[5]; F el = vsqrt(ex * ex + ez * ez + q.y * q.y * 5.f) - er; el = el * .5f;
    d = smin(d, el, er * .55f);
    if (o.p[6] > 0) for (int i = 0; i < 14; i++) if (o.b[i][3] > .004f) { F x = q.x - o.b[i][0], y = q.y - o.b[i][1], z = q.z - o.b[i][2]; d = smin(d, vsqrt(x * x + y * y + z * z) - o.b[i][3], .035f); }
    return d * .85f;
  }
  case S_YOLK: {
    F y = q.y, x = q.x - o.p[1] * y * y, z = q.z - o.p[2] * y * y; float r = o.p[0], e = o.p[3];
    F l = vsqrt(x * x + z * z + y * y / (e * e)); F g = vsqrt(x * x + z * z + y * y / (e * e * e * e));
    return l * (l - r) / vmax(g, .02f) * .9f;
  }
  case S_BLOB: {
    F d = vsqrt(q.x * q.x + q.z * q.z + q.y * q.y * .8f) - o.p[0];
    F d2 = vsqrt((q.x - .25f) * (q.x - .25f) + (q.y - o.p[1]) * (q.y - o.p[1]) * .35f + (q.z - .05f) * (q.z - .05f)) - o.p[0] * .5f;
    F d3 = vsqrt((q.x + .3f) * (q.x + .3f) + (q.y + o.p[1] * .7f) * (q.y + o.p[1] * .7f) * .4f + (q.z + .1f) * (q.z + .1f)) - o.p[0] * .45f;
    return smin(smin(d, d2, .35f), d3, .35f) * .8f;
  }
  case S_PAN: {
    F r = len2(q.x, q.z); F bot = rbox2(r, q.y - .1f, 1.72f, .1f, .09f);
    F px = r - 1.68f, py = q.y - .12f; float bx = .3f, by = .42f; F t = sat((px * bx + py * by) / (bx * bx + by * by)); F wall = len2(px - bx * t, py - by * t) - .1f;
    F d = smin(bot, wall, .16f);
    F hx = q.x - 2.95f; F yy = q.y - .5f - .05f * hx; F hd = rbox(hx, yy, q.z, 1.1f, .13f, .27f, .13f);
    F hole = .14f - len2(hx - .72f, q.z); hd = smax(hd, hole, .06f);
    return smin(d, hd, .14f);
  }
  case S_TOAST: {
    F x = vabs(q.x); F d = rbox2(q.x, q.z - .12f, .66f, .56f, .16f);
    F l = len2(x - .4f, (q.z + .42f) * 1.12f) - .345f; F top = rbox2(q.x, q.z + .42f, .42f, .34f, .2f);
    d = smin(d, smin(l, top, .08f), .07f); d = d + .012f * vsin(q.x * 9.f + 1.f) * vsin(q.z * 8.f);
    return extrude(d, q.y, .2f + .0f, .07f);
  }
  case S_TOMATO: {
    F c[8], s[8], rr; harmonics(q.x, q.z, rr, c, s);
    F y = q.y / .86f; F d = (vsqrt(rr * rr + y * y) - .62f * (1.f + .012f * c[5] * smooth(0.f, .4f, rr))) * .84f;
    F dimple = .2f - vsqrt(rr * rr + (q.y - .66f) * (q.y - .66f)); d = smax(d, dimple, .22f);
    F st = rr - (.12f + .20f * (.5f + .5f * c[5]) * (.5f + .5f * c[5])); F surf = q.y - (.45f - .22f * rr * rr + .10f * smooth(.1f, .3f, rr));
    F leaf = extrude(st * .6f, surf, .032f, .03f);
    F stem = len2(vmax(vabs(q.y - .54f) - .10f, 0.f), len2(q.x - .2f * (q.y - .45f), q.z)) - .05f;
    return vmin(d, smin(leaf * .8f, stem, .06f));
  }
  case S_LETTER: {
    F d2 = glyphd((int)o.p[0], q.x, q.z); float T = o.p[1]; const float r = .042f;
    F h = T * (1.f + .10f * smooth(.02f, .07f, -d2)); F a = d2 + r, b = vabs(q.y - h * .5f) - h * .5f + r;
    return (vmin(smax(a, b, .02f), 0.f) + len2(vmax(a, 0.f), vmax(b, 0.f)) - r) * .95f;
  }
  case S_BODY: {
    F d = rbox(q.x, q.y - .8f, q.z, 1.7f, .8f, 1.25f, .2f); F in = rbox(q.x, q.y - 1.1f, q.z, 1.56f, 1.f, 1.11f, .12f);
    return smax(d, -in, .06f);
  }
  case S_LID: {
    F d = rbox(q.x, q.y - .3f, q.z, 1.8f, .3f, 1.35f, .2f); F in = rbox(q.x, q.y - .1f, q.z, 1.7f, .36f, 1.25f, .12f);
    return smax(d, -in, .05f);
  }
  case S_CLOTH: {
    F wob = .05f * vsin(q.z * .9f + o.p[3]) + .03f * vsin(q.z * 2.1f + q.x * .3f), d2 = rbox2(q.x + wob, q.z + .05f * vsin(q.x * 1.3f), o.p[0], o.p[1], .16f);
    F fold = .035f * vsin(q.x * 1.1f + .8f * vsin(q.z * .45f + o.p[3]) + q.z * .35f) + .02f * vsin(q.z * 1.7f + q.x * .6f);
    F edge = .03f * vsin(q.z * 2.6f + o.p[3]) * smooth(-.6f, 0, d2);
    return extrude(d2, q.y - .05f - fold - edge, .055f, .05f) * .9f;
  }
  case S_MUG: {
    F r = len2(q.x, q.z); F out = rbox2(r, q.y - .7f, .62f, .7f, .14f), in = rbox2(r, q.y - .86f, .5f, .74f, .1f); F d = smax(out, -in, .05f);
    F hx = q.x * o.p[0] + q.z * o.p[1] - .66f, hz = -q.x * o.p[1] + q.z * o.p[0]; F a = len2(hx, (q.y - .7f) * .9f) - .32f; F h = len2(a, hz * .85f) - .085f;
    h = vmax(h, -(r - .55f)); d = smin(d, h, .08f);
    return vmin(d, rbox2(r, q.y - .6f, .52f, .5f, .02f));
  }
  case S_PLATE: {
    F r = len2(q.x, q.z); float R = o.p[0]; F bot = rbox2(r, q.y - .07f, R * .68f, .07f, .06f);
    F px = r - R * .66f, py = q.y - .08f; float bx = R * .34f, by = .2f; F t = sat((px * bx + py * by) / (bx * bx + by * by));
    return smin(bot, len2(px - bx * t, py - by * t) - .065f, .1f);
  }
  case S_CARD: return extrude(rbox2(q.x, q.z, o.p[0], o.p[2], .32f), q.y, o.p[1], .045f);
  case S_KNIFE: {
    F bl = rbox(q.x + .9f, q.y, q.z - .05f * vsin(q.x), .9f, .035f, .16f, .035f); F ha = rbox(q.x - .8f, q.y, q.z, .85f, .11f, .13f, .1f); return smin(bl, ha, .1f);
  }
  }
  return K(1e3f);
}
AI V3 toLocal(const Obj &o, V3 p) {
  F x = (p.x - o.pos[0]) / o.s[0], y = (p.y - o.pos[1]) / o.s[1], z = (p.z - o.pos[2]) / o.s[2]; const float(*m)[3] = o.R.m;
  return {x * m[0][0] + y * m[1][0] + z * m[2][0] + o.off[0], x * m[0][1] + y * m[1][1] + z * m[2][1] + o.off[1], x * m[0][2] + y * m[1][2] + z * m[2][2] + o.off[2]};
}
AI F objD(const Obj &o, V3 p) { return shapeD(o, toLocal(o, p)) * o.smin; }
AI F aabbD(const Obj &o, V3 p) {
  F x = vmax(vmax(o.lo[0] - p.x, p.x - o.hi[0]), 0.f), y = vmax(vmax(o.lo[1] - p.y, p.y - o.hi[1]), 0.f), z = vmax(vmax(o.lo[2] - p.z, p.z - o.hi[2]), 0.f);
  return vsqrt(x * x + y * y + z * z);
}
