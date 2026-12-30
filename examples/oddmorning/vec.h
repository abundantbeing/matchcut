#pragma once
#include <immintrin.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <vector>
#include <algorithm>
typedef float F __attribute__((vector_size(64)));
typedef int I __attribute__((vector_size(64)));
#define AI static inline __attribute__((always_inline))
AI F K(float a) { return (F)_mm512_set1_ps(a); }
AI F sel(I m, F a, F b) { return m ? a : b; }
AI F vmin(F a, F b) { return (F)_mm512_min_ps((__m512)a, (__m512)b); }
AI F vmax(F a, F b) { return (F)_mm512_max_ps((__m512)a, (__m512)b); }
AI F vmin(F a, float b) { return vmin(a, K(b)); }
AI F vmax(F a, float b) { return vmax(a, K(b)); }
AI F vabs(F a) { return (F)_mm512_abs_ps((__m512)a); }
AI F vsqrt(F a) { return (F)_mm512_sqrt_ps((__m512)vmax(a, 0.f)); }
AI F vfloor(F a) { return (F)_mm512_roundscale_ps((__m512)a, 9); }
AI I vint(F a) { return (I)_mm512_cvttps_epi32((__m512)a); }
AI F vflt(I a) { return (F)_mm512_cvtepi32_ps((__m512i)a); }
AI F clampv(F a, float lo, float hi) { return vmin(vmax(a, lo), hi); }
AI F sat(F a) { return clampv(a, 0, 1); }
AI F mix(F a, F b, F t) { return a + (b - a) * t; }
AI F smooth(float a, float b, F x) { F t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }
AI bool any(I m) { return _mm512_test_epi32_mask((__m512i)m, (__m512i)m) != 0; }
AI bool all(I m) { return _mm512_test_epi32_mask((__m512i)m, (__m512i)m) == 0xFFFF; }
AI float hmin(F a) { return _mm512_reduce_min_ps((__m512)a); }
AI float hmax(F a) { return _mm512_reduce_max_ps((__m512)a); }
AI F gather(const float *p, I i) { return (F)_mm512_i32gather_ps((__m512i)i, p, 4); }
AI F smin(F a, F b, float k) { F h = vmax(k - vabs(a - b), 0.f) / k; return vmin(a, b) - h * h * k * .25f; }
AI F smax(F a, F b, float k) { return -smin(-a, -b, k); }
AI F vexp(F x) {
  x = clampv(x, -80, 80) * 1.442695041f; F f = vfloor(x); F r = x - f;
  F p = 1.f + r * (.693147f + r * (.2402265f + r * (.0554906f + r * (.00957f + r * .00154f))));
  return (F)_mm512_scalef_ps((__m512)p, (__m512)f);
}
AI F vlog2(F x) {
  F e = (F)_mm512_getexp_ps((__m512)x); F m = (F)_mm512_getmant_ps((__m512)x, _MM_MANT_NORM_1_2, _MM_MANT_SIGN_zero);
  return e + (((-.0821343f * m + .649732f) * m - 2.13421f) * m + 4.06863f) * m - 2.50197f + .00035f;
}
AI F vpow(F x, float p) { return vexp(vlog2(vmax(x, 1e-8f)) * p * .69314718f); }
AI F vsin(F x) {
  x = x * .159154943f; x = x - vfloor(x + .5f); F a = 8.f * x - 16.f * x * vabs(x); return a * (.775f + .225f * vabs(a));
}
AI F vcos(F x) { return vsin(x + 1.57079633f); }
struct V3 { F x, y, z; };
AI V3 v3(F x, F y, F z) { return {x, y, z}; }
AI V3 v3k(float x, float y, float z) { return {K(x), K(y), K(z)}; }
AI V3 operator+(V3 a, V3 b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
AI V3 operator-(V3 a, V3 b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
AI V3 operator*(V3 a, V3 b) { return {a.x * b.x, a.y * b.y, a.z * b.z}; }
AI V3 operator*(V3 a, F s) { return {a.x * s, a.y * s, a.z * s}; }
AI V3 operator*(V3 a, float s) { return {a.x * s, a.y * s, a.z * s}; }
AI F dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
AI F len(V3 a) { return vsqrt(dot(a, a)); }
AI F len2(F x, F y) { return vsqrt(x * x + y * y); }
AI V3 norm(V3 a) { F l = 1.f / vmax(len(a), 1e-9f); return a * l; }
AI V3 mix(V3 a, V3 b, F t) { return a + (b - a) * t; }
AI V3 sel(I m, V3 a, V3 b) { return {sel(m, a.x, b.x), sel(m, a.y, b.y), sel(m, a.z, b.z)}; }
AI F hash3(I x, I y, I z) {
  I h = x * 374761393 + y * 668265263 + z * 1274126177; h = (h ^ (I)((__v16su)h >> 13)) * 1274126177; h = h ^ (I)((__v16su)h >> 16);
  return vflt(h & 0xFFFF) * (1.f / 65535.f);
}
AI F noise3(V3 p) {
  F fx = vfloor(p.x), fy = vfloor(p.y), fz = vfloor(p.z); I ix = vint(fx), iy = vint(fy), iz = vint(fz);
  F x = p.x - fx, y = p.y - fy, z = p.z - fz; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y); z = z * z * (3 - 2 * z);
  F a = mix(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), x), b = mix(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), x);
  F c = mix(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), x), d = mix(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), x);
  return mix(mix(a, b, y), mix(c, d, y), z);
}
AI F noise2(F px, F py, int s) {
  F fx = vfloor(px), fy = vfloor(py); I ix = vint(fx), iy = vint(fy), iz = ix * 0 + s;
  F x = px - fx, y = py - fy; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y);
  return mix(mix(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), x), mix(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), x), y);
}
AI F dots(V3 q, float f, float dens, float r0, float r1) {
  V3 p = q * f; F fx = vfloor(p.x), fy = vfloor(p.y), fz = vfloor(p.z); I ix = vint(fx), iy = vint(fy), iz = vint(fz);
  F a = hash3(ix, iy, iz), b = hash3(ix + 57, iy, iz), c = hash3(ix, iy + 57, iz), d = hash3(ix, iy, iz + 57), e = hash3(ix + 31, iy + 31, iz); F r = r0 + (r1 - r0) * d; F m = 1.f - 2.f * r;
  F x = p.x - fx - .5f - (b - .5f) * m, y = p.y - fy - .5f - (c - .5f) * m, z = p.z - fz - .5f - (e - .5f) * m; F l = vsqrt(x * x + y * y + z * z) / r;
  return sel(a < dens, 1.f - smooth(.72f, 1.f, l), a * 0.f);
}
struct M3 { float m[3][3]; };
static inline M3 mul(const M3 &a, const M3 &b) { M3 r; for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) r.m[i][j] = a.m[i][0] * b.m[0][j] + a.m[i][1] * b.m[1][j] + a.m[i][2] * b.m[2][j]; return r; }
static inline M3 rx(float a) { float c = cosf(a), s = sinf(a); return {{{1, 0, 0}, {0, c, -s}, {0, s, c}}}; }
static inline M3 ry(float a) { float c = cosf(a), s = sinf(a); return {{{c, 0, s}, {0, 1, 0}, {-s, 0, c}}}; }
static inline M3 rz(float a) { float c = cosf(a), s = sinf(a); return {{{c, -s, 0}, {s, c, 0}, {0, 0, 1}}}; }
static const M3 ID3 = {{{1, 0, 0}, {0, 1, 0}, {0, 0, 1}}};
