#pragma once
#include "sdf.h"
struct Cam { float eye[3], r[3], u[3], f[3], tanh_, focus, aperture; };
struct Scene {
  std::vector<Obj> o; Cam cam; float table[3], cloudy, gx, gz; int W, H;
  const float *lidTex, *cardTex; int lw, lh, cw, ch;
};
static float LD[3], LT[3], LB[3];
static inline float lin(float c) { c /= 255.f; return c <= .04045f ? c / 12.92f : powf((c + .055f) / 1.055f, 2.4f); }
static inline void hexlin(int h, float *o) { o[0] = lin(h >> 16 & 255); o[1] = lin(h >> 8 & 255); o[2] = lin(h & 255); }
static void setSun(float elev, float az) {
  LD[0] = -cosf(elev) * cosf(az); LD[1] = sinf(elev); LD[2] = cosf(elev) * sinf(az);
  float n = sqrtf(LD[0] * LD[0] + LD[2] * LD[2]); LT[0] = -LD[2] / n; LT[1] = 0; LT[2] = LD[0] / n;
  LB[0] = LD[1] * LT[2]; LB[1] = LD[2] * LT[0] - LD[0] * LT[2]; LB[2] = -LD[1] * LT[0];
}
static void boundObj(Obj &o) {
  float c[3] = {o.c[0] - o.off[0], o.c[1] - o.off[1], o.c[2] - o.off[2]};
  for (int i = 0; i < 3; i++) {
    float m = 0, e = 0; for (int j = 0; j < 3; j++) { m += o.R.m[i][j] * c[j]; e += fabsf(o.R.m[i][j]) * o.h[j]; }
    o.lo[i] = o.pos[i] + o.s[i] * (m - e); o.hi[i] = o.pos[i] + o.s[i] * (m + e);
  }
  float T = o.hi[1] / LD[1];
  for (int i = 0; i < 3; i++) { float d = -LD[i] * T, pad = i == 1 ? .05f : .12f + .2f * o.hi[1]; o.slo[i] = o.lo[i] + fminf(0, d) - pad; o.shi[i] = o.hi[i] + fmaxf(0, d) + pad; }
  o.slo[1] = -1; o.shi[1] = o.hi[1]; o.smin = fminf(o.s[0], fminf(o.s[1], o.s[2]));
}
AI F mapL(const Scene &S, const int *L, int n, V3 p, F far) {
  F d = K(1e3f);
  for (int i = 0; i < n; i++) {
    const Obj &o = S.o[L[i]]; F b = aabbD(o, p); I c = b > far;
    if (all(c)) { d = vmin(d, b + .001f); continue; }
    d = vmin(d, sel(c, vmax(b, 0.f) + .001f, objD(o, p)));
  }
  return d;
}
AI F mapId(const Scene &S, const int *L, int n, V3 p, I &id) {
  F d = K(1e3f); id = id * 0 - 1;
  for (int i = 0; i < n; i++) { const Obj &o = S.o[L[i]]; F b = aabbD(o, p); if (all(b > d)) continue; F e = objD(o, p); I m = e < d; d = sel(m, e, d); id = m ? (id * 0 + L[i]) : id; }
  return d;
}
static F sunlight(const Scene &S, const int *L, int n, V3 p, I act, F tmax) {
  SHADE = true; bool thin = false; for (int i = 0; i < n; i++) thin |= S.o[L[i]].shape == S_EGGHALF || S.o[L[i]].shape == S_SQHALF || S.o[L[i]].shape == S_MUG; const float sf = thin ? .30f : .55f, sm = thin ? .009f : .02f; const int si = thin ? 170 : 80;
  F res = K(1.f), t = K(.03f); V3 l = v3k(LD[0], LD[1], LD[2]); const float k = 13.f; I live = act & (t < tmax);
  if (n) for (int i = 0; i < si && any(live); i++) {
    F h = mapL(S, L, n, p + l * t, t * .11f + .06f); res = sel(live, vmin(res, k * h / t), res);
    t = sel(live, t + clampv(vabs(h) * sf, sm, .35f) + t * .006f, t); live = live & (t < tmax) & (res > -1.f);
  }
  SHADE = false; res = vmax(res, -1.f); return .25f * (1 + res) * (1 + res) * (2 - res);
}
static F gobo(const Scene &S, V3 p) {
  F a = p.x * LT[0] + p.z * LT[2] + S.gx, b = p.x * LB[0] + p.y * LB[1] + p.z * LB[2] + S.gz; float pa = 7.2f, pb = 5.6f;
  F u = a / pa; u = vabs(u - vfloor(u) - .5f) * pa; F v = b / pb; v = vabs(v - vfloor(v) - .5f) * pb;
  F bu = smooth(pa * .5f - .62f, pa * .5f - .06f, u), bv = smooth(pb * .5f - .30f, pb * .5f - .04f, v);
  return 1.f - .5f * (1.f - (1.f - bu) * (1.f - bv));
}
static V3 envc(V3 d, F win) {
  V3 c = mix(v3k(1.0f, .74f, .36f) * .75f, v3k(1.0f, .93f, .82f) * .85f, smooth(-.15f, .7f, d.y));
  const float wx = -.62f, wy = .62f, wz = -.48f; F f = d.x * wx + d.y * wy + d.z * wz; I on = f > .1f; F iv = 1.f / vmax(f, .1f);
  F u = (d.x * -.612f + d.z * .791f) * iv, v = (d.x * .49f + d.y * .785f + d.z * .379f) * iv;
  F au = vabs(u), av = vabs(v); F pane = smooth(.42f, .38f, au) * smooth(.5f, .46f, av) * smooth(.025f, .05f, au) * smooth(.025f, .05f, vabs(v - .04f));
  pane = sel(on, pane, K(0)); F low = smooth(.55f, 1.f, d.z * .8f + d.y * .5f) * .25f; return c + v3k(8.f, 7.5f, 6.6f) * (pane * win) + v3k(1, .95f, .85f) * low;
}
AI F texs(const float *t, int w, int h, F u, F v) {
  F x = clampv(u * (float)w - .5f, 0, w - 1.01f), y = clampv(v * (float)h - .5f, 0, h - 1.01f), fx = vfloor(x), fy = vfloor(y); I i = vint(fy) * w + vint(fx); x = x - fx; y = y - fy;
  return mix(mix(gather(t, i), gather(t, i + 1), x), mix(gather(t, i + w), gather(t, i + w + 1), x), y);
}
struct Surf { V3 alb, n; F refl, spec, shin, sss, sheen; };
static V3 HB, HC, HT, HM, HK, HY;
static void initCol() { float c[3];
  hexlin(0xFFE3A3, c); HB = v3k(c[0], c[1], c[2]); hexlin(0xFFF6E3, c); HC = v3k(c[0], c[1], c[2]); hexlin(0xF0502B, c); HT = v3k(c[0], c[1], c[2]);
  hexlin(0xA9D8EA, c); HM = v3k(c[0], c[1], c[2]); hexlin(0x5A2E14, c); HK = v3k(c[0], c[1], c[2]); hexlin(0xFFB400, c); HY = v3k(c[0], c[1], c[2]); }
AI V3 bump(V3 n, V3 q, float f, float a) {
  F b = noise3(q * f); V3 g = v3(noise3(v3(q.x * f + .35f, q.y * f, q.z * f)) - b, noise3(v3(q.x * f, q.y * f + .35f, q.z * f)) - b, noise3(v3(q.x * f, q.y * f, q.z * f + .35f)) - b);
  return norm(n - g * a);
}
static void surfTable(const Scene &S, V3 p, Surf &s) {
  F a = noise2(p.x * .55f, p.z * 2.3f, 3), b = noise2(p.x * 7.f, p.z * 31.f, 4), c = noise2(p.x * 26.f, p.z * 26.f, 9);
  s.alb = HB * (.985f + .035f * (a - .5f) + .018f * (b - .5f) + .012f * (c - .5f)); s.alb.y = s.alb.y * (1.f + .012f * (a - .5f)); s.alb.z = s.alb.z * (1.f - .05f * (a - .5f));
  s.n = v3k(0, 1, 0); s.n.z = s.n.z + .02f * (b - .5f); s.refl = K(.016f); s.spec = K(.10f); s.shin = K(18); s.sss = K(0); s.sheen = K(0);
}
static void surface(const Scene &S, const Obj &o, V3 p, V3 n, Surf &s) {
  V3 q = toLocal(o, p); s.n = n; s.refl = K(0); s.spec = K(.12f); s.shin = K(22); s.sss = K(0); s.sheen = K(0); s.alb = HC;
  switch (o.mat) {
  case M_CLOTH: {
    const float w = .62f; F u = (q.x + .03f * vsin(q.z * 1.7f)) / w; F f = vabs(u - 2.f * vfloor(u * .5f) - 1.f); F st = smooth(.47f, .53f, f);
    s.alb = mix(HC * .97f, HM, st); F we = vsin(q.x * 66.f) * vsin(q.z * 66.f); F yn = noise2(q.x * 14.f, q.z * 60.f, 2) + noise2(q.x * 60.f, q.z * 14.f, 6) - 1.f;
    s.alb = s.alb * (1.f + .035f * we + .06f * yn); s.n = norm(n + v3(.10f * vcos(q.x * 66.f), K(0), .10f * vcos(q.z * 66.f))); s.spec = K(.0f); s.sheen = K(.18f); break; }
  case M_BODY: { s.alb = HT; s.n = bump(n, q, 26.f, .05f); s.spec = K(.16f); s.shin = K(16); F in = smooth(1.62f, 1.59f, vabs(q.x)) * smooth(1.17f, 1.14f, vabs(q.z)) * smooth(.05f, .12f, q.y); s.alb = mix(s.alb, HC, in); break; }
  case M_LID: {
    s.n = bump(n, q, 26.f, .05f); s.spec = K(.14f); s.shin = K(16); F top = smooth(.55f, .59f, q.y); F u = q.x / 3.1f + .5f, v = q.z / (3.1f * S.lh / S.lw) + .5f; I in = (u > 0.f) & (u < 1.f) & (v > 0.f) & (v < 1.f);
    const float *t = S.lidTex; int N = S.lw * S.lh; F a = texs(t, S.lw, S.lh, u, v), b = texs(t + N, S.lw, S.lh, u, v), c = texs(t + 2 * N, S.lw, S.lh, u, v);
    s.alb = sel(in, mix(HC, HT, a * top), HC); (void)b; (void)c; break; }
  case M_CARD: {
    s.n = bump(n, q, 30.f, .04f); s.spec = K(.05f); F u = q.x / (2 * o.p[0]) + .5f, v = q.z / (2 * o.p[2]) + .5f; F a = texs(S.cardTex, S.cw, S.ch, u, v) * smooth(.3f, .8f, n.y); s.alb = mix(HC, HK, a); break; }
  case M_CRUST: {
    V3 k = q; k.x = k.x + o.seed * 1.7f; F a = noise3(k * 6.f), b = noise3(k * 19.f), c = noise3(k * 46.f); F top = smooth(.3f, .9f, n.y);
    F gold = smooth(.50f, .78f, .6f * a + .4f * b); s.alb = HK * (.96f + .24f * (b - .5f)); s.alb = mix(s.alb, HK * v3k(2.3f, 2.25f, 1.9f), gold * .55f);
    F rim = smooth(.99f, .82f, n.y) * smooth(.2f, .55f, n.y); s.alb = mix(s.alb, HK * v3k(2.9f, 3.0f, 2.5f), rim * (.35f + .5f * b));
    s.alb = s.alb * (1.f - .30f * smooth(.68f, .80f, c) * top); F fl = dots(k, 9.f, .30f, .07f, .17f) + dots(k + v3k(.3f, .2f, .1f), 17.f, .30f, .08f, .2f); s.alb = mix(s.alb, HC * .8f, sat(fl) * top * .42f * smooth(.35f, .65f, noise3(k * 2.4f + v3k(5, 5, 5)))); s.n = bump(bump(n, k, 13.f, .20f), k, 46.f, .22f); s.spec = K(.05f); s.shin = K(9); break; }
  case M_LOGO: s.alb = HT; s.n = bump(n, q, 6.f, .03f); s.refl = K(.045f) * smooth(.05f, .6f, n.y); s.spec = K(.35f); s.shin = K(60); break;
  case M_SHELL: case M_SQ: {
    F a = noise3(q * 5.f + v3k(3, 1, 7)); bool sq = o.mat == M_SQ;
    s.alb = (sq ? HM : HC * v3k(1.f, .93f, .82f)) * (.95f + .1f * a); F m = dots(q + v3k(.3f, .1f, .7f), 4.f, sq ? .75f : .35f, .12f, .27f) + dots(q, 9.f, sq ? .5f : .3f, .10f, .28f) + dots(q, 21.f, .35f, .12f, .26f) * .8f; m = sat(m) * smooth(sq ? 0.f : .2f, sq ? .3f : .5f, noise3(q * 2.3f + v3k(4, 4, 4))); s.alb = mix(s.alb, mix(HK * 1.6f, s.alb, K(sq ? .12f : .45f)), sat(m));
    if (o.shape == S_EGGHALF || o.shape == S_SQHALF) { V3 ln = q; ln.y = ln.y - .1f; F in = smooth(.05f, -.05f, dot(norm(ln), v3(n.x * o.R.m[0][0] + n.y * o.R.m[1][0] + n.z * o.R.m[2][0], n.x * o.R.m[0][1] + n.y * o.R.m[1][1] + n.z * o.R.m[2][1], n.x * o.R.m[0][2] + n.y * o.R.m[1][2] + n.z * o.R.m[2][2]))); s.alb = mix(s.alb, HC, in); }
    s.n = bump(n, q, 34.f, .06f); s.spec = K(.22f); s.shin = K(20); s.sss = K(.22f); break; }
  case M_WHITE: { s.alb = v3k(.96f, .90f, .79f); s.n = bump(n, q, 4.f, .05f); s.refl = K(.02f); s.spec = K(.3f); s.shin = K(90); s.sss = K(.55f); break; }
  case M_YOLK: { F l = sat(1.f - vabs(dot(n, v3k(0, 1, 0)))); s.alb = mix(HY, HY * v3k(1.f, .66f, .3f), l * l * .8f); s.refl = K(.06f); s.spec = K(.0f); s.shin = K(300); s.sss = K(.6f); break; }
  case M_PAN: { F r = len2(q.x, q.z), sp = dots(q, 6.f, .5f, .08f, .2f) + dots(q, 13.f, .3f, .1f, .25f); s.alb = HM * (.97f + .06f * noise3(q * 3.f)); s.alb = mix(s.alb, HM * .5f, .5f * sat(sp)); F lip = smooth(.50f, .56f, q.y) * smooth(2.4f, 2.2f, r); s.alb = mix(s.alb, HC, lip * .9f); s.refl = K(.03f); s.spec = K(.3f); s.shin = K(40); break; }
  case M_MUG: { F r = len2(q.x, q.z); F in = smooth(.515f, .50f, r) * smooth(1.13f, 1.11f, q.y) * smooth(.9f, .95f, q.y); F sp = dots(q, 7.f, .5f, .07f, .18f) + dots(q, 15.f, .35f, .1f, .25f); s.alb = mix(HC, HK * 2.f, .5f * sat(sp)); s.alb = mix(s.alb, HK * .8f, in); s.refl = mix(K(.02f), K(.06f), in); s.spec = K(.25f); s.shin = K(40); s.sss = K(.6f); break; }
  case M_PLATE: { F sp = dots(q, 6.f, .5f, .07f, .18f) + dots(q, 13.f, .35f, .1f, .25f); s.alb = mix(HC, HK * 2.f, .45f * sat(sp)); s.refl = K(.025f); s.spec = K(.25f); s.shin = K(40); break; }
  case M_TOAST: {
    F x = vabs(q.x); F d = smin(rbox2(q.x, q.z - .12f, .66f, .56f, .16f), smin(len2(x - .4f, (q.z + .42f) * 1.12f) - .345f, rbox2(q.x, q.z + .42f, .42f, .34f, .2f), .08f), .07f);
    F ny = vabs(n.x * o.R.m[0][1] + n.y * o.R.m[1][1] + n.z * o.R.m[2][1]); F face = smooth(.55f, .85f, ny) * smooth(-.035f, -.075f, d); V3 w = q + v3(noise3(q * 5.f) - .5f, K(0), noise3(q * 5.f + v3k(9, 9, 9)) - .5f) * .10f; F a = .6f * noise3(w * 3.1f) + .28f * noise3(w * 7.3f) + .12f * noise3(w * 17.f);
    F pore = dots(w, 6.f, .5f, .14f, .34f) * .8f + dots(w + v3k(.13f, 0, .07f), 11.f, .6f, .16f, .38f) * .8f + dots(w, 21.f, .6f, .18f, .4f) * .6f; pore = sat(pore);
    V3 crumb = mix(v3k(.97f, .70f, .34f), v3k(.56f, .25f, .07f), sat(smooth(-.46f, -.07f, d) * .62f + (a - .47f) * 1.9f)); crumb = crumb * (1.f - .34f * pore) * (.86f + .28f * noise3(q * 26.f)) * (.92f + .16f * noise3(q * 55.f));
    V3 cr = mix(HK * 2.2f, HK * 1.15f, noise3(q * 7.f)); s.alb = mix(cr, crumb, face); s.n = bump(bump(n, w, 9.f, .32f), q, 30.f, .45f); s.n = norm(mix(n, s.n, .35f + .65f * face)); s.spec = K(.06f); break; }
  case M_TOMATO: { F rr = len2(q.x, q.z); F top = smooth(.36f, .40f, q.y - .30f * smooth(.2f, .5f, rr) + .0f) ; F leaf = smooth(.012f, .02f, q.y - (.45f - .22f * rr * rr + .1f * smooth(.1f, .3f, rr)) + .02f) * smooth(.36f, .3f, rr);
    s.alb = HT * v3k(.95f, .72f, .7f); s.alb = s.alb * (.95f + .1f * noise3(q * 3.f)); s.alb = mix(s.alb, HK * 1.5f, leaf); s.refl = mix(K(.045f), K(0), leaf); s.spec = mix(K(.2f), K(.05f), leaf); s.shin = K(80); s.sss = K(.25f); (void)top; break; }
  case M_BUTTER: s.alb = HB * v3k(1, .93f, .62f); s.sss = K(.4f); s.spec = K(.25f); s.shin = K(40); break;
  }
}
static const V3 SKY = v3k(.53f, .43f, .385f), SUN = v3k(.62f, .625f, .62f);
AI F sunlev(F ndl) { F x = vmax(ndl, 0.f) / LD[1]; return 1.72f * (1.f - vexp(-x * .872f)); }
static V3 lightIt(const Surf &s, V3 v, F ao, F sun, V3 occ, V3 refl, F y) {
  V3 l = v3k(LD[0], LD[1], LD[2]); F raw = dot(s.n, l); F ndl = (raw + s.sss * .5f) / (1.f + s.sss * .5f); F sl = sunlev(ndl) * sun;
  F up = .5f + .5f * s.n.y; V3 bounce = HB * (.40f / (1.f + .25f * y)); V3 amb = mix(bounce, SKY, up); amb = amb + v3k(.12f, .11f, .10f) * vmax(-s.n.x, 0.f);
  F mx = vmax(s.alb.x, vmax(s.alb.y, s.alb.z)); V3 tint = mix(v3k(1, 1, 1), s.alb * (1.f / vmax(mx, .02f)), K(.45f));
  V3 c = s.alb * (SUN * sl + amb * tint * ao + occ * ((1.f - ao) * .42f * (.12f + .88f * smooth(0.f, .5f, ao))));
  c = c + s.alb * SUN * (s.sss * .16f * (.35f + .65f * sun) * vpow(sat(1.f + dot(v, s.n)), 2.f)); 
  V3 h = norm(l - v); F nh = vmax(dot(s.n, h), 0.f); F fr = vpow(sat(1.f + dot(v, s.n)), 5.f);
  c = c + SUN * (s.spec * vpow(nh, 1.f) * vexp((nh - 1.f) * s.shin * 1.2f) * (sun * smooth(0.f, .15f, raw)) * (1.f + 4.f * fr));
  c = c + s.alb * SKY * (s.sheen * vpow(sat(1.f + dot(v, s.n)), 3.f) * 2.f);
  F k = s.refl * smooth(.15f, .75f, ao) + (1.f - s.refl) * fr * vmin(s.refl * 10.f, K(.55f)) * smooth(.3f, .9f, ao); return mix(c, refl, k);
}
struct Hit { V3 col; F t; I id; };
static void bbox(V3 p, I m, float *lo, float *hi) {
  lo[0] = hmin(sel(m, p.x, K(1e9f))); lo[1] = hmin(sel(m, p.y, K(1e9f))); lo[2] = hmin(sel(m, p.z, K(1e9f)));
  hi[0] = hmax(sel(m, p.x, K(-1e9f))); hi[1] = hmax(sel(m, p.y, K(-1e9f))); hi[2] = hmax(sel(m, p.z, K(-1e9f)));
}
static F march(const Scene &S, const int *C, int nc, V3 ro, V3 rd, F tpl, I &hit, int *L, int &n, int steps, float t0) {
  V3 iv = {1.f / sel(vabs(rd.x) < 1e-6f, K(1e-6f), rd.x), 1.f / sel(vabs(rd.y) < 1e-6f, K(1e-6f), rd.y), 1.f / sel(vabs(rd.z) < 1e-6f, K(1e-6f), rd.z)};
  F ts = K(1e9f), te = K(-1.f); n = 0;
  for (int i = 0; i < nc; i++) {
    const Obj &o = S.o[C[i]]; F ax = (o.lo[0] - ro.x) * iv.x, bx = (o.hi[0] - ro.x) * iv.x, ay = (o.lo[1] - ro.y) * iv.y, by = (o.hi[1] - ro.y) * iv.y, az = (o.lo[2] - ro.z) * iv.z, bz = (o.hi[2] - ro.z) * iv.z;
    F a = vmax(vmax(vmin(ax, bx), vmin(ay, by)), vmin(az, bz)), b = vmin(vmin(vmax(ax, bx), vmax(ay, by)), vmax(az, bz)); a = vmax(a, t0); I m = (a < b) & (a < tpl);
    if (!any(m)) continue; L[n++] = C[i]; ts = sel(m, vmin(ts, a), ts); te = sel(m, vmax(te, b), te);
  }
  te = vmin(te, tpl); F t = ts; I live = t < te; hit = live & 0;
  for (int i = 0; i < steps && any(live); i++) {
    F d = mapL(S, L, n, ro + rd * t, K(.12f)); I h = live & (d < t * .00035f + .0004f); hit = hit | h; live = live & ~h; t = sel(live, t + vmax(d * .96f, .0006f), t); live = live & (t < te);
  }
  return t;
}
static Hit trace(const Scene &S, const int *C, int nc, V3 ro, V3 rd) {
  int L[128], n, LS[128], ns = 0, LA[128], na = 0; F tpl = sel(rd.y < -1e-4f, -ro.y / vmin(rd.y, -1e-4f), K(1e4f)); I hit; F t = march(S, C, nc, ro, rd, tpl, hit, L, n, 110, 0.f);
  I pl = ~hit & (tpl < 1e3f); t = sel(hit, t, tpl); V3 p = ro + rd * t; I id = hit * 0 - 1; V3 nn = v3k(0, 1, 0); I val = hit | pl;
  if (any(hit)) {
    mapId(S, L, n, p, id); id = hit ? id : (hit * 0 - 1); F e = vmax(t * .0006f, .002f); const V3 k1 = v3k(1, -1, -1), k2 = v3k(-1, -1, 1), k3 = v3k(-1, 1, -1), k4 = v3k(1, 1, 1); F fr = K(.2f);
    V3 g = k1 * mapL(S, L, n, p + k1 * e, fr) + k2 * mapL(S, L, n, p + k2 * e, fr) + k3 * mapL(S, L, n, p + k3 * e, fr) + k4 * mapL(S, L, n, p + k4 * e, fr); nn = sel(hit, norm(g), nn);
  }
  float lo[3], hi[3]; bbox(p, val, lo, hi); float top = 0;
  for (int i = 0; i < (int)S.o.size(); i++) {
    const Obj &o = S.o[i];
    if (lo[0] < o.shi[0] && hi[0] > o.slo[0] && lo[1] < o.shi[1] && hi[1] > o.slo[1] && lo[2] < o.shi[2] && hi[2] > o.slo[2]) { LS[ns++] = i; top = fmaxf(top, o.hi[1]); }
    const float A = 1.25f; if (lo[0] < o.hi[0] + A && hi[0] > o.lo[0] - A && lo[1] < o.hi[1] + A && hi[1] > o.lo[1] - A && lo[2] < o.hi[2] + A && hi[2] > o.lo[2] - A) LA[na++] = i;
  }
  V3 pn = p + nn * .006f; I facing = val & ((nn.x * LD[0] + nn.y * LD[1] + nn.z * LD[2]) > -.32f);
  F sh = sunlight(S, LS, ns, pn, facing, (top - p.y) / LD[1] + .25f + top * .35f) * gobo(S, p);
  { F raw = nn.x * LD[0] + nn.y * LD[1] + nn.z * LD[2]; F so = smooth(0.f, .30f, raw); sh = sel(hit, mix(vmax(sh, .75f * gobo(S, p)), sh, so), sh); }
  F ao = K(1.f); V3 occ = v3k(0, 0, 0);
  if (na || any(hit)) {
    float ds[5] = {.05f, .13f, .29f, .58f, 1.05f}, w[5] = {.30f, .26f, .20f, .14f, .10f}; F sum = K(0), ow = K(1e-4f);
    for (int i = 0; i < 5; i++) {
      V3 a = p + nn * ds[i]; F d; 
      if (i >= 2) { I oi; d = mapId(S, LA, na, a, oi); F oc = vmax(ds[i] - d, 0.f) * (w[i] / ds[i]); V3 al = v3k(0, 0, 0); for (int j = 0; j < na; j++) { I m = oi == LA[j]; if (any(m)) { const float *b = S.o[LA[j]].alb; al = sel(m, v3k(b[0], b[1], b[2]), al); } } occ = occ + al * oc; ow = ow + oc; }
      else d = mapL(S, LA, na, a, K(ds[i]));
      d = vmin(d, a.y); sum = sum + sat((ds[i] - d) / ds[i]) * w[i];
    }
    ao = sat(1.f - sum * 1.02f); occ = occ * (1.f / ow);
  }
  Surf s; surfTable(S, p, s); int prev[16], np = 0; int ids[16]; memcpy(ids, &id, 64);
  for (int k = 0; k < 16; k++) { int j = ids[k]; if (j < 0) continue; bool seen = false; for (int m = 0; m < np; m++) seen |= prev[m] == j; if (seen) continue; prev[np++] = j;
    Surf q; surface(S, S.o[j], p, nn, q); I m = id == j; s.alb = sel(m, q.alb, s.alb); s.n = sel(m, q.n, s.n); s.refl = sel(m, q.refl, s.refl); s.spec = sel(m, q.spec, s.spec); s.shin = sel(m, q.shin, s.shin); s.sss = sel(m, q.sss, s.sss); s.sheen = sel(m, q.sheen, s.sheen); }
  V3 refl = v3k(0, 0, 0); I gl = hit & (s.refl > .001f);
  if (any(s.refl > .001f)) {
    V3 r = rd - s.n * (2.f * dot(rd, s.n)); r.y = sel(hit, r.y, vabs(r.y)); r = norm(r); refl = envc(r, sel(hit, K(1.f), K(0)));
    if (any(gl)) {
      I rh; int R[128], nr; V3 o2 = p + s.n * .02f; F tp2 = sel(r.y < -1e-4f, -o2.y / vmin(r.y, -1e-4f), K(1e4f)); int LR[128], nl = 0;
      for (int i = 0; i < (int)S.o.size() && nl < 128; i++) { const Obj &o = S.o[i]; if (lo[0] < o.hi[0] + 4 && hi[0] > o.lo[0] - 4 && lo[2] < o.hi[2] + 4 && hi[2] > o.lo[2] - 4) LR[nl++] = i; }
      F t2 = march(S, LR, nl, o2, r, vmin(tp2, 9.f), rh, R, nr, 30, .03f); rh = rh & gl; I ph = gl & ~rh & (tp2 < 9.f);
      if (any(ph)) { V3 q = o2 + r * tp2; refl = sel(ph, HB * (.55f + .4f * gobo(S, q)), refl); }
      if (any(rh)) { V3 q = o2 + r * t2; I ri; mapId(S, R, nr, q, ri); for (int j = 0; j < nr; j++) { I m = rh & (ri == R[j]); if (any(m)) { const float *b = S.o[R[j]].alb; refl = sel(m, v3k(b[0], b[1], b[2]) * .75f, refl); } } }
    }
  }
  Hit h; h.col = lightIt(s, rd, ao, sh, occ, refl, p.y); h.col = sel(val, h.col, HB); h.t = sel(val, t, K(100.f)); h.id = id; return h;
}
