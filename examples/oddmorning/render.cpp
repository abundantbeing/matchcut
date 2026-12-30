#include "trace.h"
#include "gen/times.h"
#include "scene.h"
#include <atomic>
#include <thread>
#include <functional>
static void par(int n, int th, const std::function<void(int)> &f) { std::atomic<int> k{0}; std::vector<std::thread> v; for (int i = 0; i < th; i++) v.emplace_back([&] { for (int j; (j = k++) < n;) f(j); }); for (auto &t : v) t.join(); }
static const float JIT[8][2] = {{-.4375f, -.0625f}, {-.3125f, .3125f}, {-.1875f, -.3125f}, {-.0625f, .1875f}, {.0625f, -.4375f}, {.1875f, .4375f}, {.3125f, -.1875f}, {.4375f, .0625f}};
struct Px { float r, g, b, z; };
static void ray(const Scene &S, F sx, F sy, V3 &ro, V3 &rd) {
  const Cam &c = S.cam; float k = c.tanh_ / (S.H * .5f); F x = (sx - S.W * .5f) * k, y = (S.H * .5f - sy) * k;
  ro = v3k(c.eye[0], c.eye[1], c.eye[2]); rd = norm(v3(x * c.r[0] + y * c.u[0] + c.f[0], x * c.r[1] + y * c.u[1] + c.f[1], x * c.r[2] + y * c.u[2] + c.f[2]));
}
static inline float shoulder(float x) { return x < .8f ? x : .8f + .2f * (1 - expf(-(x - .8f) / .2f)); }
static void frame(const std::vector<Scene> &SS, unsigned char *out, int th) {
  const Scene &S = SS[0]; int W = S.W, H = S.H; std::vector<Px> fb(W * H), fb2; std::vector<int> ids(W * H);
  const int T = 32; int tx = (W + T - 1) / T, ty = (H + T - 1) / T; int NS = SS.size();
  std::vector<std::vector<int>> lists(tx * ty * NS); std::vector<char> moving(tx * ty, 0);
  auto place = [&](const Scene &Q, int layer) {
    for (int i = 0; i < (int)Q.o.size(); i++) {
      const Obj &o = Q.o[i]; float x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; bool behind = false;
      for (int k = 0; k < 8; k++) { float p[3] = {k & 1 ? o.hi[0] : o.lo[0], k & 2 ? o.hi[1] : o.lo[1], k & 4 ? o.hi[2] : o.lo[2]}, a = 0, b = 0, c = 0; for (int j = 0; j < 3; j++) { float d = p[j] - Q.cam.eye[j]; a += d * Q.cam.r[j]; b += d * Q.cam.u[j]; c += d * Q.cam.f[j]; }
        if (c < .05f) { behind = true; break; } float s = H * .5f / Q.cam.tanh_ / c; x0 = fminf(x0, a * s); x1 = fmaxf(x1, a * s); y0 = fminf(y0, -b * s); y1 = fmaxf(y1, -b * s); }
      int a = 0, b = tx - 1, c = 0, d = ty - 1; if (!behind) { a = std::max(0, (int)floorf((x0 + W * .5f - 2) / T)); b = std::min(tx - 1, (int)floorf((x1 + W * .5f + 2) / T)); c = std::max(0, (int)floorf((y0 + H * .5f - 2) / T)); d = std::min(ty - 1, (int)floorf((y1 + H * .5f + 2) / T)); }
      for (int y = c; y <= d; y++) for (int x = a; x <= b; x++) lists[(y * tx + x) * NS + layer].push_back(i);
    }
  };
  for (int l = 0; l < NS; l++) place(SS[l], l);
  if (NS > 1) for (size_t i = 0; i < SS[0].o.size() && SS[0].o.size() == SS[NS - 1].o.size(); i++) { const Obj &a = SS[0].o[i], &b = SS[NS - 1].o[i]; float mvd = 0; for (int j = 0; j < 3; j++) mvd = fmaxf(mvd, fmaxf(fabsf(a.lo[j] - b.lo[j]), fabsf(a.hi[j] - b.hi[j]))); if (mvd < .004f) continue;
    float x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; bool bad = false; for (int k = 0; k < 4; k++) { float p[3] = {k & 1 ? fmaxf(a.shi[0], b.shi[0]) : fminf(a.slo[0], b.slo[0]), 0, k & 2 ? fmaxf(a.shi[2], b.shi[2]) : fminf(a.slo[2], b.slo[2])}, u = 0, v = 0, w = 0; for (int j = 0; j < 3; j++) { float d = p[j] - S.cam.eye[j]; u += d * S.cam.r[j]; v += d * S.cam.u[j]; w += d * S.cam.f[j]; } if (w < .05f) { bad = true; break; } float s = H * .5f / S.cam.tanh_ / w; x0 = fminf(x0, u * s); x1 = fmaxf(x1, u * s); y0 = fminf(y0, -v * s); y1 = fmaxf(y1, -v * s); }
    int c0 = 0, c1 = tx - 1, d0 = 0, d1 = ty - 1; if (!bad) { c0 = std::max(0, (int)floorf((x0 + W * .5f) / T)); c1 = std::min(tx - 1, (int)floorf((x1 + W * .5f) / T)); d0 = std::max(0, (int)floorf((y0 + H * .5f) / T)); d1 = std::min(ty - 1, (int)floorf((y1 + H * .5f) / T)); } for (int y = d0; y <= d1; y++) for (int x = c0; x <= c1; x++) moving[y * tx + x] = 1; }
  par(tx * ty, th, [&](int k) {
    int X = k % tx * T, Y = k / tx * T;
    for (int y = Y; y < Y + T && y < H; y += 4) for (int x = X; x < X + T && x < W; x += 4) {
      float sx[16], sy[16]; for (int i = 0; i < 16; i++) { sx[i] = x + (i & 3) + .5f; sy[i] = y + (i >> 2) + .5f; }
      F fx, fy; memcpy(&fx, sx, 64); memcpy(&fy, sy, 64); V3 ro, rd; const int md = NS / 2; const Scene &Q = SS[md]; ray(Q, fx, fy, ro, rd); auto &L = lists[k * NS + md]; Hit h = trace(Q, L.data(), L.size(), ro, rd);
      for (int i = 0; i < 16; i++) { int a = x + (i & 3), b = y + (i >> 2); if (a >= W || b >= H) continue; fb[b * W + a] = {h.col.x[i], h.col.y[i], h.col.z[i], h.t[i]}; ids[b * W + a] = h.id[i]; }
    }
  });
  auto lum = [](const Px &p) { return sqrtf(fmaxf(0, fminf(1.2f, .3f * p.r + .6f * p.g + .1f * p.b))); };
  fb2 = fb;
  par(tx * ty, th, [&](int k) {
    int X = k % tx * T, Y = k / tx * T; std::vector<int> e; int mv = moving[k]; if (NS > 1) for (int l = 0; l < NS; l++) mv += lists[k * NS + l].size();
    for (int y = Y; y < Y + T && y < H; y++) for (int x = X; x < X + T && x < W; x++) {
      int i = y * W + x; const Px &p = fb[i]; float l = lum(p); bool edge = false;
      const int dx[4] = {1, -1, 0, 0}, dy[4] = {0, 0, 1, -1};
      for (int q = 0; q < 4 && !edge; q++) { int a = x + dx[q], b = y + dy[q]; if (a < 0 || b < 0 || a >= W || b >= H) continue; int j = b * W + a; edge = ids[j] != ids[i] || fabsf(lum(fb[j]) - l) > .035f || fabsf(fb[j].z - p.z) > .03f * p.z; }
      if (edge || (NS > 1 && mv)) e.push_back(i);
    }
    if (NS == 1) for (size_t a = 0; a < e.size(); a += 2) {
      int c[2] = {e[a], e[std::min(a + 1, e.size() - 1)]}; float acc[2][4] = {};
      {
        float sx[16], sy[16]; for (int i = 0; i < 16; i++) { int p = c[i >> 3]; sx[i] = p % W + .5f + JIT[i & 7][0]; sy[i] = p / W + .5f + JIT[i & 7][1]; }
        F fx, fy; memcpy(&fx, sx, 64); memcpy(&fy, sy, 64); V3 ro, rd; ray(S, fx, fy, ro, rd); auto &L = lists[k]; Hit h = trace(S, L.data(), L.size(), ro, rd);
        for (int i = 0; i < 16; i++) { float *q = acc[i >> 3]; q[0] += fminf(h.col.x[i], 1.35f) / 8; q[1] += fminf(h.col.y[i], 1.35f) / 8; q[2] += fminf(h.col.z[i], 1.35f) / 8; q[3] += h.t[i] / 8; }
      }
      for (int j = 0; j < 2; j++) fb2[c[j]] = {acc[j][0], acc[j][1], acc[j][2], acc[j][3]};
    }
    if (NS > 1) { int per = 16 / NS, w = 16 / per; std::vector<int> half[2]; for (int p : e) half[(p % W + p / W) & 1].push_back(p);
      for (int q = 0; q < 2; q++) for (size_t a = 0; a < half[q].size(); a += w) { const std::vector<int> &e2 = half[q];
      int m = std::min<size_t>(w, e2.size() - a); float acc[16][4] = {};
      for (int l = q; l < NS; l += 2) { float sx[16], sy[16]; for (int i = 0; i < 16; i++) { int p = e2[a + std::min(i / per, m - 1)]; const float *J = JIT[(l / 2 * per + i % per) * 3 & 7]; sx[i] = p % W + .5f + J[0]; sy[i] = p / W + .5f + J[1]; }
        F fx, fy; memcpy(&fx, sx, 64); memcpy(&fy, sy, 64); V3 ro, rd; ray(SS[l], fx, fy, ro, rd); auto &L = lists[k * NS + l]; Hit h = trace(SS[l], L.data(), L.size(), ro, rd);
        for (int i = 0; i < m * per; i++) { float *z = acc[i / per], w2 = .125f; z[0] += fminf(h.col.x[i], 1.35f) * w2; z[1] += fminf(h.col.y[i], 1.35f) * w2; z[2] += fminf(h.col.z[i], 1.35f) * w2; z[3] += h.t[i] * w2; } }
      for (int j = 0; j < m; j++) fb2[e2[a + j]] = {acc[j][0], acc[j][1], acc[j][2], acc[j][3]};
    } }
  });
  const Cam &c = S.cam; float ap = c.aperture * H; float mc = H * .016f; std::vector<float> coc(W * H);
  for (int i = 0; i < W * H; i++) { float d = ap * (1 / c.focus - 1 / fb2[i].z); coc[i] = fmaxf(-mc, fminf(mc, d)); }
  int cw = W / 16 + 1, chh = H / 16 + 1; std::vector<float> big(cw * chh, 0), big2; for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { float &b = big[y / 16 * cw + x / 16]; b = fmaxf(b, fabsf(coc[y * W + x])); }
  big2 = big; for (int y = 0; y < chh; y++) for (int x = 0; x < cw; x++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { int a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < cw && b < chh) big2[y * cw + x] = fmaxf(big2[y * cw + x], big[b * cw + a]); }
  const int N = 110; float ox[N], oy[N], orr[N]; for (int i = 0; i < N; i++) { float r = sqrtf((i + .5f) / N), a = i * 2.39996f; ox[i] = r * cosf(a); oy[i] = r * sinf(a); orr[i] = r; }
  par(H, th, [&](int y) { for (int x = 0; x < W; x++) {
    int i = y * W + x; const Px &p = fb2[i]; float R = big2[y / 16 * cw + x / 16]; float r = p.r, g = p.g, b = p.b;
    if (R > .6f) { float w = 1, me = fabsf(coc[i]); r = fminf(r, 1.35f); g = fminf(g, 1.35f); b = fminf(b, 1.35f);
      for (int k = 0; k < N; k++) { int a = x + (int)lrintf(ox[k] * R), d = y + (int)lrintf(oy[k] * R); a = std::max(0, std::min(W - 1, a)); d = std::max(0, std::min(H - 1, d)); int j = d * W + a; const Px &q = fb2[j]; float s = fabsf(coc[j]); if (q.z > p.z) s = fminf(s, me); float t = fmaxf(0, fminf(1, s - orr[k] * R + .7f)); r += t * fminf(q.r, 1.35f); g += t * fminf(q.g, 1.35f); b += t * fminf(q.b, 1.35f); w += t; }
      r /= w; g /= w; b /= w; }
    float v[3] = {r, g, b}; unsigned hsh = (x * 73856093u) ^ (y * 19349663u); 
    for (int k = 0; k < 3; k++) { hsh = hsh * 1664525u + 1013904223u; float n = ((hsh >> 16 & 255) / 255.f - .5f); float l = shoulder(fmaxf(0, v[k])); float s = l <= .0031308f ? l * 12.92f : 1.055f * powf(l, 1 / 2.4f) - .055f; out[i * 3 + k] = (unsigned char)fmaxf(0, fminf(255, s * 255.f + n * 1.6f + .5f)); }
  } });
}
static float *readf(const char *n, int c) { float *p = (float *)aligned_alloc(64, (c * 4 + 127) / 64 * 64); FILE *f = fopen(n, "rb"); if (!f || fread(p, 4, c, f) != (size_t)c) { fprintf(stderr, "missing %s\n", n); exit(1); } fclose(f); return p; }
int main(int c, char **a) {
  int W = atoi(a[1]), H = atoi(a[2]), th = atoi(a[3]), sub = atoi(a[4]); initCol(); GTEX = readf("gen/glyphs.bin", GN * GS * GS); static float *lid = readf("gen/lid.bin", 1400 * 700 * 3), *card = readf("gen/card.bin", 1800 * 414);
  std::vector<unsigned char> out(W * H * 3);
  for (int i = 5; i < c; i++) {
    float t0, dt = 0; int n = 1; sscanf(a[i], "%f:%f:%d", &t0, &dt, &n);
    for (int k = 0; k < n; k++) {
      float t = t0 + dt * k; int ns = 1; const float SH = .5f / 60; if (sub) { Scene A, B; A.W = B.W = W; A.H = B.H = H; build(A, t); build(B, t + SH); float v = 0; if (A.o.size() == B.o.size()) for (size_t q = 0; q < A.o.size(); q++) { float d[2][3]; for (int z = 0; z < 2; z++) { const Scene &S = z ? B : A; const Obj &o = S.o[q]; float a = 0, b = 0, g = 0; for (int j = 0; j < 3; j++) { float e = (o.lo[j] + o.hi[j]) / 2 - S.cam.eye[j]; a += e * S.cam.r[j]; b += e * S.cam.u[j]; g += e * S.cam.f[j]; } d[z][0] = a / g; d[z][1] = b / g; d[z][2] = g; }
        if (d[0][2] > 1 && fabsf(d[0][0]) < .5f && fabsf(d[0][1]) < .3f) v = fmaxf(v, hypotf(d[0][0] - d[1][0], d[0][1] - d[1][1]) * H * .5f / A.cam.tanh_); }
        else v = 9 * H / 1080.f; v *= 1080.f / H; ns = v > 9 ? 16 : v > 2 ? 8 : 1; }
      std::vector<Scene> SS(ns);
      for (int l = 0; l < ns; l++) { Scene &S = SS[l]; S.W = W; S.H = H; S.lidTex = lid; S.lw = 1400; S.lh = 700; S.cardTex = card; S.cw = 1800; S.ch = 414; build(S, t + (ns > 1 ? l * SH / ns : 0)); }
      frame(SS, out.data(), th); fwrite(out.data(), 1, out.size(), stdout); fflush(stdout);
    }
  }
}
