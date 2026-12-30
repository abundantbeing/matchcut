#pragma once
static const float XPAN = 21.2f, ZPAN = -1.3f, SQ = 1.12f, XLOGO = 48.2f, ZLOGO = -.95f, EMLOGO = 2.1f, XEND = 53.85f;
static const float PI = 3.14159265f;
static inline float cl(float x, float a = 0, float b = 1) { return x < a ? a : x > b ? b : x; }
static inline float ss(float a, float b, float x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }
static inline float lerp(float a, float b, float t) { return a + (b - a) * t; }
static inline float h1(int i) { unsigned h = i * 2654435761u; h ^= h >> 15; h *= 2246822519u; h ^= h >> 13; return (h & 0xFFFF) / 65535.f; }
static inline float ring(float u, float w, float k) { return u <= 0 ? 0 : expf(-k * u) * sinf(w * u); }
struct Fall { float y, sq, wob; };
static Fall fall(float t, float tl, float g, float hop, float amp, float wob) {
  Fall f = {0, 1, 0}; float u = t - tl; if (u < 0) { f.y = .5f * g * u * u; f.sq = 1 + fminf(.10f, amp * .5f) * ss(-.3f, -.03f, u); return f; }
  float g2 = 46, v = sqrtf(2 * g2 * hop), T = 2 * v / g2, u1 = u - .045f; if (u1 > 0 && u1 < T) f.y = v * u1 - .5f * g2 * u1 * u1; else if (u1 >= T) { float v2 = v * .38f, u2 = u1 - T; if (u2 < 2 * v2 / g2) f.y = v2 * u2 - .5f * g2 * u2 * u2; }
  f.sq = 1 - amp * ring(u, 34, 9) - amp * .35f * ring(u1 - T, 38, 12); f.wob = wob * ring(u, 21, 6); return f;
}
static Obj make(int shape, int mat, float x, float y, float z, float hx, float hy, float hz, float cx = 0, float cy = 0, float cz = 0) {
  Obj o; memset(&o, 0, sizeof o); o.shape = shape; o.mat = mat; o.pos[0] = x; o.pos[1] = y; o.pos[2] = z; o.s[0] = o.s[1] = o.s[2] = 1; o.R = ID3; o.h[0] = hx; o.h[1] = hy; o.h[2] = hz; o.c[0] = cx; o.c[1] = cy; o.c[2] = cz;
  static const int hexes[] = {0xFFE3A3, 0xE0EAE4, 0xF0502B, 0xFFF6E3, 0xFFF6E3, 0x5A2E14, 0xF0502B, 0xFFEEDD, 0xA9D8EA, 0xFFF3DC, 0xFFB400, 0xA9D8EA, 0xC98B45, 0xE0482B, 0xFFF6E3, 0xFFF6E3, 0xFFE3A3}; hexlin(hexes[mat], o.alb); return o;
}
static void squash(Obj &o, float sq, float k = 1) { float w = k / sqrtf(fmaxf(.3f, sq)); o.s[0] = w; o.s[2] = w; o.s[1] = k * sq; }
static int glyphOf(char c) { for (int i = 0; i < GN; i++) if (GL[i].code == c) return i; return 0; }
struct TextStyle { float em, thick, gap; int mat; };
static void add(Scene &S, Obj o) { boundObj(o); S.o.push_back(o); }
static void letter(Scene &S, int g, float x, float z, float em, float thick, int mat, int seed, Fall f, float extraYaw = 0) {
  const Glyph &G = GL[g]; float cx = (G.x0 + G.x1) / 2, cv = (G.y0 + G.y1) / 2; if (f.y > (mat == M_CRUST && x < XLOGO - 2 ? 8.5f : 11.f)) return;
  Obj o = make(S_LETTER, mat, x + cx * em, f.y, z - cv * em, (G.x1 - G.x0) / 2 + .01f, thick / em * .5f + .01f, (G.y1 - G.y0) / 2 + .01f, cx, thick / em * .5f, -cv);
  o.off[0] = cx; o.off[2] = -cv; o.p[0] = g; o.p[1] = thick / em; o.seed = seed; float r = h1(seed * 7 + 1) - .5f, q = h1(seed * 7 + 2) - .5f; squash(o, f.sq, em);
  o.R = mul(ry(r * .07f + extraYaw + f.wob * .4f * q), mul(rz(f.wob * r), rx(f.wob * q))); float lift = (fabsf(f.wob * r) * (G.x1 - G.x0) + fabsf(f.wob * q) * (G.y1 - G.y0)) * em * .5f; o.pos[1] += lift; add(S, o);
}
static float text(Scene &S, const char *s, float x, float z, float em, float t, float tl, float stag, int mat, float thick = .3f, int skip = -1, float jump = 0, float toss = 0) {
  for (const Line &L : LINES) if (!strcmp(L.s, s)) {
    int k = 0; for (int i = 0; i < L.n; i++) { if (s[i] == ' ') continue; float d = stag * k + .028f * h1(i * 3 + (int)(z * 10) + 77); k++; if (i == skip) continue; Fall f = fall(t, tl + d, 165, .16f, .30f, .22f); float zt = z; if (toss > 0 && t < tl + d) { if (f.y > 3.4f) continue; zt += toss * f.y; } if (f.y == 0) f.y = jump * (.5f + h1(i + 5)); letter(S, glyphOf(s[i]), x + L.x[i] * em, zt, em, thick, mat, i + (int)(x * 3) + (int)(z * 13), f); }
    return L.x[L.n] * em;
  }
  fprintf(stderr, "no line %s\n", s); return 0;
}
static float hopY(float t, float a, float b, float y0, float y1, float g) { float u = t - a, T = b - a, v = (y1 - y0) / T + .5f * g * T; return y0 + v * u - .5f * g * u * u; }
struct CK { float t, x, y, z, pitch, yaw, dist, ap, foc; };
static float jolt(float t, float tl, float a) { return -a * ring(t - tl, 42, 11); }
static void camera(Scene &S, float t) {
  static const CK k[] = {
    {0, 3.6f, 2.3f, -.4f, 24, -18, 9.6f, .20f, 0}, {T_box_land, 3.7f, .95f, -.3f, 27, -15, 9.0f, .20f, 0}, {T_by_line, .35f, .45f, .1f, 47, -2, 13.7f, .10f, 0}, {T_pop - .05f, .55f, .4f, .1f, 48, 0, 13.4f, .10f, 0},
    {T_eggs_first + .1f, 11.3f, .2f, .05f, 48, 1, 13.0f, .10f, 0}, {T_egg_rim - .12f, 12.1f, .2f, .05f, 49, 0, 12.8f, .10f, 0},
    {T_splat, 20.7f, .4f, -1.2f, 40, -8, 8.0f, .14f, 0}, {T_thunk1, 21.0f, .36f, -1.2f, 29, -14, 4.1f, .20f, 0}, {T_thunk2, 21.02f, .36f, -1.2f, 27, -16, 3.75f, .20f, 0}, {T_sq_hop + .16f, 21.15f, .36f, -1.2f, 27, -16, 3.75f, .20f, 0},
    {T_sq_land - .03f, XPAN + 5.5f, .75f, -.85f, 24, -12, 6.6f, .17f, 0}, {T_sq_land + .13f, XPAN + 5.7f, .75f, -.85f, 24, -11, 6.5f, .17f, 0}, {T_roll2, 29.9f, .2f, .22f, 50, 0, 12.6f, .10f, 0}, {T_leap, 30.4f, .2f, .22f, 51, 0, 12.4f, .10f, 0}, {T_leap_land + .1f, 38.9f, .2f, .22f, 50, 0, 12.6f, .10f, 0}, {T_hop1 - .10f, 39.5f, .2f, .22f, 52, 0, 12.6f, .10f, 0},
    {T_sq_set, XEND - .4f, 0, .2f, 84, 0, 16.9f, .05f, 0}, {T_end, XEND, 0, .2f, 88, 0, 16.2f, .05f, 0}};
  const int n = sizeof k / sizeof *k; int i = 0; while (i < n - 2 && t > k[i + 1].t) i++;
  auto val = [&](int j, int m) { return ((const float *)&k[j])[m]; }; float h = k[i + 1].t - k[i].t, u = cl((t - k[i].t) / h), v[9];
  for (int m = 1; m < 9; m++) { auto tan = [&](int j) { if (j == 0) return (val(1, m) - val(0, m)) / (k[1].t - k[0].t); if (j == n - 1) return 0.f; float a = (val(j, m) - val(j - 1, m)) / (k[j].t - k[j - 1].t), b = (val(j + 1, m) - val(j, m)) / (k[j + 1].t - k[j].t); return a * b <= 0 ? 0.f : 2 * a * b / (a + b); };
    float a = val(i, m), b = val(i + 1, m), p = tan(i) * h, q = tan(i + 1) * h, u2 = u * u, u3 = u2 * u; v[m] = a * (2 * u3 - 3 * u2 + 1) + p * (u3 - 2 * u2 + u) + b * (3 * u2 - 2 * u3) + q * (u3 - u2); }
  float j = jolt(t, T_box_land, .16f) + jolt(t, T_splat, .05f) + jolt(t, T_thunk1, .02f) + jolt(t, T_thunk2, .035f) + jolt(t, T_sq_land, .09f) + jolt(t, T_roll1, .04f) + jolt(t, T_roll2, .04f) + jolt(t, T_roll3, .04f) + jolt(t, T_roll4, .04f) + jolt(t, T_roll5, .04f) + jolt(t, T_roll6, .04f) + jolt(t, T_leap_land, .08f) + jolt(t, T_sq_set, .08f);
  float P = v[4] * PI / 180, Y = v[5] * PI / 180, D = v[6]; Cam &c = S.cam; float f[3] = {sinf(Y) * cosf(P), -sinf(P), -cosf(Y) * cosf(P)}; float r[3] = {cosf(Y), 0, sinf(Y)};
  float up[3] = {r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]}; float tg[3] = {v[1], v[2] + j, v[3]};
  for (int q = 0; q < 3; q++) { c.f[q] = f[q]; c.r[q] = r[q]; c.u[q] = up[q]; c.eye[q] = tg[q] - f[q] * D; } c.tanh_ = tanf(14 * PI / 180); c.focus = D; c.aperture = v[7];
}
static M3 lying(float yaw, float roll) { return mul(ry(yaw), mul(rz(roll), rx(PI / 2))); }

static float restY(const Obj &o, float in, float r);
static void eggs(Scene &S, float t) {
  float k = .92f, r = .5f * k; const float x0 = 2.9f, zL = -1.0f; if (t < T_pop) return;
  if (t < T_shell_b + 3) {
    if (t < T_splat) {
      float x, y, z, roll, yaw; float xl = 9.8f, xr = XPAN - 2.35f, v = (xr - xl) / (T_egg_rim - T_egg_land);
      if (t < T_egg_land) { float u = (t - T_pop) / (T_egg_land - T_pop); x = lerp(x0, xl, u); y = hopY(t, T_pop, T_egg_land, .8f, r, 60); z = lerp(-.5f, zL, u); roll = -u * 5; yaw = .5f * u; }
      else if (t < T_egg_rim) { float u = t - T_egg_land; x = xl + v * u; float b = u * 2.1f; y = r + (b < 1 ? .32f * 4 * b * (1 - b) : 0); z = zL + .15f * sinf((x - xl) * .85f) * ss(0, 1, u) + (ZPAN - zL) * ss(12, 18, x); roll = -5 - (x - xl) / r; yaw = .5f * cosf((x - xl) * .85f); }
      else { float u = (t - T_egg_rim) / (T_splat - T_egg_rim); x = lerp(xr, XPAN - .32f, u); y = hopY(t, T_egg_rim, T_splat, r, .55f, 24); z = ZPAN; roll = -5 - (xr - xl) / r - 4.6f * u; yaw = .4f * (1 - u); }
      float open = t - (T_splat - .13f); 
      if (open < 0) { Obj o = make(S_EGG, M_SHELL, x, y, z, .5f, .63f, .5f, 0, .125f, 0); o.off[1] = .12f; squash(o, 1, k); o.R = lying(yaw, roll); add(S, o); return; }
    }
    float tb = T_splat - .13f, u = t - tb; float yb = hopY(tb, T_egg_rim, T_splat, r, .55f, 24), xb = lerp(XPAN - 2.35f, XPAN - .32f, (tb - T_egg_rim) / (T_splat - T_egg_rim)); float land[2] = {T_shell_a, T_shell_b}; float px[2] = {XPAN - 3.15f, XPAN + 1.55f}, pz[2] = {ZPAN - 1.75f, ZPAN - 2.75f};
    for (int i = 0; i < 2; i++) { float w = cl(u / (land[i] - tb)); float yy = t < land[i] ? hopY(t, tb, land[i], yb, .36f, 38) : .36f + fall(t, land[i], 1, .14f, 0, 0).y; Obj o = make(S_EGGHALF, M_SHELL, lerp(xb, px[i], w), yy, lerp(ZPAN, pz[i], w), .5f, .42f, .5f, 0, i ? .45f : -.18f, 0); o.p[0] = i ? -1 : 1; o.off[1] = i ? .4f : -.1f; squash(o, 1, k);
      float rock = t < land[i] ? 0 : .5f * ring(t - land[i], 13, 2.6f); o.R = mul(ry(i ? .9f : -.7f), mul(rz((i ? 2.35f + 6.28f : -.75f + 6.28f) * w - (i ? 6.28f : 6.28f) + rock), rx((i ? .5f : .35f) * w))); o.pos[1] = fmaxf(o.pos[1], restY(o, 0, .5f) + (t > land[i] ? yy - .36f : 0)); add(S, o); }
    if (t < T_splat) { float yy = yb + (.45f - yb) * cl(u / .13f) * cl(u / .13f); Obj b = make(S_BLOB, M_WHITE, lerp(xb, XPAN - .32f, u / .13f), yy, ZPAN, .85f, .9f, .75f); b.p[0] = .42f; b.p[1] = .4f; add(S, b); Obj y2 = make(S_YOLK, M_YOLK, lerp(xb, XPAN - .32f, u / .13f), yy + .28f, ZPAN + .1f, .5f, .6f, .5f); y2.p[0] = .4f; y2.p[3] = 1.1f; add(S, y2); }
  }
}
static void fried(Scene &S, float x, float y, float z, float R, float ry_, float t, float tl, float seedYaw, float kick, float yox, float yoz, float fry = 0) {
  float u = t - tl; if (u < 0) return; float g = 1 - expf(-u * 15) * cosf(u * 24) * .9f; float rr = R * (.35f + .65f * g), wob = 1 + .8f * ring(u, 30, 6);
  float h = R * .062f * (1 + 2.2f * expf(-u * 13)); Obj w = make(S_WHITE, M_WHITE, x, y + h * .75f, z, rr * 1.28f, h * 1.6f + R * .22f, rr * 1.28f, 0, R * .08f, 0); w.p[0] = rr; w.p[1] = h; w.p[2] = wob; w.p[3] = yox; w.p[4] = yoz; w.p[5] = ry_ * 1.12f; w.p[6] = fry * cl(u / .25f); w.p[7] = u; if (fry > 0) for (int i = 0; i < 14; i++) { float a = i * 2.39996f + .5f * h1(i + 11), life = .34f + .3f * h1(i + 21), ph = u / life + h1(i + 31); int n = (int)ph; float v = ph - n; a += n * .7f; float R2 = rr * (1 + wob * (.10f * cosf(2 * a) + .065f * sinf(3 * a) + .05f * cosf(5 * a) - .045f * sinf(4 * a) - .03f * sinf(a) + .035f * sinf(7 * a))) * (.76f + .17f * h1(i * 5 + n)), r = (.05f + .065f * h1(i * 3 + n)) * (v < .86f ? sqrtf(v / .86f) : 1 - (v - .86f) / .14f) * cl((u - .12f) / .3f); w.b[i][0] = R2 * cosf(a); w.b[i][1] = h * 1.0f; w.b[i][2] = R2 * sinf(a); w.b[i][3] = r; } w.R = ry(seedYaw); add(S, w);
  float jx = .55f * ring(u - .02f, 27, 4.2f) + kick, jz = .3f * ring(u - .05f, 23, 4) + kick * .3f, e = .78f + .24f * ring(u, 29, 5) - .06f * fabsf(kick); 
  float c = cosf(seedYaw), s = sinf(seedYaw); Obj o = make(S_YOLK, M_YOLK, x + yox * c + yoz * s, y + h * .9f, z - yox * s + yoz * c, ry_ * 1.35f, ry_ * 1.05f, ry_ * 1.35f, 0, 0, 0); o.p[0] = ry_ * (1 + .12f * (.78f - e)); o.p[1] = jx * .5f / ry_; o.p[2] = jz * .5f / ry_; o.p[3] = e; add(S, o);
}
static float restY(const Obj &o, float in, float r) { float a = r, b = 0; for (int j = 0; j < 3; j++) { a += fabsf(o.R.m[1][j]) * in; b += o.R.m[1][j] * o.off[j]; } return o.s[1] * (a + b); }
struct Pose { float x, y, a; };
static Pose tumble(float x0, float t, float tl, float dur, float s) {
  float hs = s * .5f, r = s * .2f, q = hs - r; float u = (t - (tl - dur)) / dur; if (u <= 0) return {x0, hs, 0}; float a; if (u < 1) a = PI / 2 * (u * u * (1.0f + .9f * u - .9f * u * u) * 1.f); else { float w = t - tl; a = PI / 2 - .10f * fabsf(ring(w, 24, 9)); }
  a = cl(a, 0, PI / 2); float cx = q, cy = -q; float ca = cosf(a), sa = sinf(a); return {x0 + q + r * a - (cx * ca + cy * sa), r - (-cx * sa + cy * ca), a};
}
static void square(Scene &S, float t) {
  const float s = SQ, hs = s / 2, z0 = ZPAN + .47f; float xA = XPAN - 2.85f - 2 * (PI / 2 * s * .2f + 2 * (.5f * s - s * .2f)); if (t < T_splat + .45f || t >= T_crack) return; Pose p; float z = z0, spin = 0, sq = 1; const float xL = XPAN + 5.0f, dur = BEAT * .62f; float yaw = 0;
  float step = PI / 2 * s * .2f + 2 * (hs - s * .2f);
  if (t < T_thunk2) { p = tumble(xA, t, T_thunk1, dur, s); if (t > T_thunk2 - dur) { p = tumble(xA + step, t, T_thunk2, dur, s); } sq = 1 - .1f * ring(t - T_thunk1, 34, 12); }
  else if (t < T_sq_land) { float x0 = xA + 2 * step, c = .10f, u = cl((t - T_sq_hop - c) / (T_sq_land - T_sq_hop - c)); sq = t < T_sq_hop + c ? 1 - .30f * sinf(PI * .5f * (t - T_sq_hop) / c) : 1 + .12f * (1 - u) - .02f; p.x = lerp(x0, xL, u); p.y = u > 0 ? hopY(t, T_sq_hop + c, T_sq_land, hs, hs, 46) : hs * sq; p.a = u * PI * 1.5f; z = lerp(z0, z0 + .1f, u); }
  else {
    const int NR = 6; const float tt[NR] = {T_roll1, T_roll2, T_roll3, T_roll4, T_roll5, T_roll6}, dr = BEAT * .43f; const float xJ = xL + 9.6f - step * 0; p = {xL, hs, 0}; z = z0 + .1f; Fall f = fall(t, T_sq_land, 1, .10f, .22f, 0); if (t < T_roll1 - dr) { p.y = hs * f.sq + f.y; sq = f.sq; }
    for (int i = 0; i < NR; i++) if (t > tt[i] - dr) { p = tumble((i < 3 ? xL : xJ - step * 3) + step * i, t, tt[i], dr, s); if (t > tt[i]) { sq = 1 - .08f * ring(t - tt[i], 34, 12); } }
    float xo = XLOGO + .279f * EMLOGO, zo = ZLOGO - .243f * EMLOGO; const float hop[4] = {T_hop1, T_hop2, T_hop2 + BEAT * .625f, T_sq_set}; float xs = xJ + step * 3;
    if (t > T_leap && t < T_roll4 - dr) { float c = .08f, x0 = xL + step * 3, u = cl((t - T_leap - c) / (T_leap_land - T_leap - c)); p.x = lerp(x0, xJ, u); p.a = u * PI * 2; if (u <= 0) { sq = 1 - .28f * sinf(PI * .5f * (t - T_leap) / c); p.y = hs * sq; } else if (u < 1) { sq = 1 + .10f * (1 - u); p.y = hopY(t, T_leap + c, T_leap_land, hs, hs, 46); } else { Fall g = fall(t, T_leap_land, 1, .10f, .24f, 0); p.a = 0; sq = g.sq; p.y = hs * sq + g.y; } }
    for (int i = 0; i < 3; i++) if (t > hop[i]) { float c = .06f, a = hop[i], b = hop[i + 1], u = cl((t - a - c) / (b - a - c)), x1 = lerp(xs, xo, (i + 1) / 3.f), xq = lerp(xs, xo, i / 3.f), za = lerp(z0 + .1f, zo, i / 3.f), zb = lerp(z0 + .1f, zo, (i + 1) / 3.f); p.x = lerp(xq, x1, u); z = lerp(za, zb, u); p.a = u * PI * (i == 2 ? 1.f : .5f) ; p.y = u > 0 ? hopY(t, a + c, b, hs, hs, 46) : hs; sq = t < a + c ? 1 - .22f * sinf(PI * .5f * (t - a) / c) : 1 + .06f * (1 - u); if (u <= 0) p.y = hs * sq; }
    if (t > T_sq_set) { Fall g = fall(t, T_sq_set, 1, .05f, .2f, 0); p = {xo, hs * g.sq + g.y, 0}; z = zo; sq = g.sq; float q = cl((t - T_sq_set - .1f) / (T_crack - T_sq_set - .1f)); yaw = .06f * sinf(t * 95) * q * q; sq *= 1 - .10f * q * q; p.y = hs * sq; }
  }
  Obj o = make(S_SQ, M_SQ, p.x, p.y, z, .53f, .53f, .53f); squash(o, sq, s); o.R = mul(ry(yaw), rz(-p.a)); add(S, o);
}
static Obj child(const Obj &P, Obj o, float x, float y, float z) {
  float l[3] = {x - P.off[0], y - P.off[1], z - P.off[2]}; for (int i = 0; i < 3; i++) { o.pos[i] = P.pos[i] + P.s[i] * (P.R.m[i][0] * l[0] + P.R.m[i][1] * l[1] + P.R.m[i][2] * l[2]); o.s[i] = P.s[i]; } o.R = mul(P.R, o.R); return o;
}
static void mug(Scene &S, float x, float z, float yaw, float hop) { Obj o = make(S_MUG, M_MUG, x, hop, z, 1.1f, .72f, 1.1f, 0, .7f, 0); o.p[0] = cosf(yaw); o.p[1] = sinf(yaw); squash(o, 1, 1.15f); add(S, o); }
static void plate(Scene &S, float x, float z, float R, float y = 0) { Obj o = make(S_PLATE, M_PLATE, x, y, z, R + .1f, .2f, R + .1f, 0, .17f, 0); o.p[0] = R; add(S, o); }
static void cloth(Scene &S, float x, float z, float hx, float hz, float yaw, float ph) { Obj c = make(S_CLOTH, M_CLOTH, x, 0, z, hx + .15f, .16f, hz + .15f, 0, .06f, 0); c.p[0] = hx; c.p[1] = hz; c.p[3] = ph; c.R = ry(yaw); add(S, c); }
static float bounce(float t, float tl, float a) { float u = t - tl, T = .15f; return u > 0 && u < T ? a * 4 * (u / T) * (1 - u / T) : 0; }
static void build(Scene &S, float t) {
  setSun(25.f * PI / 180, 9 * PI / 180); S.gx = 1.6f; S.gz = 1.0f; camera(S, t);
  float bx = 4.15f, bz = -.35f; Fall b = fall(t, T_box_land, 31, .34f, .20f, .10f); float pr = cl((t - (T_pop - .22f)) / .22f); float presq = t < T_pop ? 1 - .20f * sinf(pr * PI * .5f) * (pr > 0) : 1 - .20f * cosf((t - T_pop) * 26) * expf(-(t - T_pop) * 9); b.sq *= presq;
  float cam = S.cam.eye[0] + S.cam.f[0] * 14;
  if (cam < 16) {
    cloth(S, bx + .1f, 0, 2.5f, 6.4f, .05f, 1); mug(S, -3.6f, -4.3f, 2.4f, bounce(t, T_box_land, .22f));
    Obj o = make(S_BODY, M_BODY, bx, .11f + b.y, bz, 1.7f, .8f, 1.25f, 0, .8f, 0); squash(o, b.sq); o.R = mul(ry(-.16f + b.wob * .3f), rz(b.wob)); add(S, o);
    float ly = 1.12f * b.sq; Obj l = make(S_LID, M_LID, bx, .11f + b.y + ly, bz, 1.8f, .3f, 1.35f, 0, .3f, 0); squash(l, b.sq); l.R = mul(ry(-.16f + b.wob * .3f), rz(b.wob));
    if (t > T_pop) { float T = T_lid_land - T_pop, u = cl((t - T_pop) / T), y = t < T_pop + T ? hopY(t, T_pop, T_pop + T, 1.3f, .1f, 46) : .1f + fall(t, T_pop + T, 1, .15f, 0, 0).y; l.pos[0] = lerp(bx, bx - 1.2f, u); l.pos[2] = lerp(bz, bz - 4.6f, u); l.pos[1] = y; squash(l, 1); l.R = mul(ry(-.16f - .5f * u), rx(-PI * 2 * u)); }
    add(S, l); { Obj w = make(S_WHITE, M_WHITE, 0, 0, 0, .30f, .12f, .30f, 0, .03f, 0); w.p[0] = .205f; w.p[1] = .035f; w.p[2] = 1; w.p[3] = .02f; w.p[4] = -.02f; w.p[5] = .1f; float ex = -1.30f, ez = .035f; add(S, child(l, w, ex, .625f, ez)); Obj y = make(S_YOLK, M_YOLK, 0, 0, 0, .14f, .12f, .14f); y.p[0] = .095f; y.p[3] = .7f; add(S, child(l, y, ex + .025f, .645f, ez - .02f)); }
    text(S, "Saturday,", -4.95f, -.2f, 1.54f, t, T_sat_line, .026f, M_CRUST, .30f); text(S, "by eight.", -4.95f, 1.6f, 1.54f, t, T_by_line, .026f, M_CRUST, .30f, -1, 0, 1.6f);
  }
  if (t > T_pop && cam < 26) {
    const float px = 7.9f, pz = -3.3f; plate(S, px, pz, 1.75f, bounce(t, T_toast_land, .06f));
    { float u = (t - T_pop) / (T_toast_land - T_pop); Obj o = make(S_TOAST, M_TOAST, 0, 0, 0, .8f, .22f, .82f, 0, 0, -.02f); Fall f = fall(t, T_toast_land, 1, .12f, .12f, .25f); float w = t - T_toast_land, k = 1.3f; if (u < 1) { o.pos[0] = lerp(bx + .95f, px, u); o.pos[2] = lerp(bz - .45f, pz, u); o.pos[1] = hopY(t, T_pop, T_toast_land, 1.f, .42f, 42); squash(o, 1, k); o.R = mul(ry(.6f), mul(rz(-PI * 2 * u * u), rx(.5f * u * (1 - u)))); } else { o.pos[0] = px; o.pos[2] = pz; o.pos[1] = .115f + .26f * f.sq + f.y + fabsf(f.wob) * .5f; squash(o, f.sq, k); o.R = mul(ry(.6f - .3f * (1 - expf(-w * 7))), rz(f.wob)); } add(S, o); }
    { float r = .53f, xl = 10.3f, xe = 17.0f, zt = -2.32f, u = (t - T_pop) / (T_tomato_land - T_pop); Obj o = make(S_TOMATO, M_TOMATO, 0, 0, 0, .67f, .66f, .67f, 0, .04f, 0); if (u < 1) { o.pos[0] = lerp(bx - .1f, xl, u); o.pos[2] = lerp(bz + .45f, zt, u); o.pos[1] = hopY(t, T_pop, T_tomato_land, .9f, r, 40); o.R = mul(rz(-4 * u), rx(1.35f)); } else { float w = t - T_tomato_land, q = 1 - expf(-w * .85f), x = xl + (xe - xl) * q, bb = w * 2.4f; o.pos[0] = x; o.pos[2] = zt; o.pos[1] = r + (bb < 1 ? .3f * 4 * bb * (1 - bb) : 0) + .03f; o.R = mul(ry(.12f), mul(rz(-4 - (x - xl) / .6f), rx(1.35f))); } squash(o, 1, .98f); add(S, o); }
    text(S, "Eggs first.", 7.0f, 1.3f, 1.42f, t, T_eggs_first, .022f, M_CRUST, .28f); text(S, "Opinions later.", 7.0f, 2.95f, 1.42f, t, T_opinions, .020f, M_CRUST, .28f, -1, 0, 1.6f);
  }
  if (cam > 11 && cam < 34) { float bob = -.05f * ring(t - T_splat, 30, 9) + .16f * fmaxf(0, ring(t - T_egg_rim, 14, 8)); Obj o = make(S_PAN, M_PAN, XPAN, fmaxf(0, bob) * .4f, ZPAN, 3.2f, .36f, 2.2f, .98f, .33f, 0); o.R = mul(ry(.72f), rz(.02f * ring(t - T_splat, 24, 6))); add(S, o);
    float kick = .5f * ring(t - T_thunk1, 24, 4.5f) + .85f * ring(t - T_thunk2, 24, 4.2f) + .7f * ring(t - T_sq_land, 24, 4.5f); fried(S, XPAN - .32f, .2f, ZPAN, 1.32f, .60f, t, T_splat, .4f, kick * .5f, .10f, -.08f, 1.f); }
  eggs(S, t); square(S, t);
  if (cam > 20 && t > T_thunk2 && cam < 50) {
    float jy = 0; for (float q : {T_roll2, T_roll3, T_roll4, T_roll5, T_roll6, T_leap_land}) jy += bounce(t, q, .09f);
    plate(S, 29.6f, -4.4f, 1.9f); { Obj o = make(S_RBOX, M_BUTTER, 29.5f, .5f, -4.3f, .85f, .38f, .52f); o.p[0] = .85f; o.p[1] = .38f; o.p[2] = .52f; o.p[3] = .12f; o.R = ry(.3f); add(S, o); } cloth(S, 38.9f, -5.35f, 3.3f, 1.75f, -.10f, 2); mug(S, 38.6f, -4.7f, 2.6f, .1f + jy * .5f);
    text(S, "One makes", 25.6f, 1.3f, 1.72f, t, T_one_line, .024f, M_CRUST, .32f, -1, jy); text(S, "no sense.", 25.6f, 3.2f, 1.72f, t, T_one_line + .16f, .024f, M_CRUST, .32f, -1, jy, 1.6f);
    text(S, "That's the", 34.7f, 1.3f, 1.72f, t, T_good_line, .024f, M_CRUST, .32f, -1, jy); text(S, "good one.", 34.7f, 3.2f, 1.72f, t, T_good_line + .16f, .024f, M_CRUST, .32f, -1, jy, 1.6f);
  }
  if (t > T_letters - .8f) {
    text(S, "oddmorning", XLOGO, ZLOGO, EMLOGO, t, T_letters + BEAT * .25f, BEAT * .2f, M_LOGO, .40f, 0); float xo = XLOGO + .279f * EMLOGO - .14f, zo = ZLOGO - .243f * EMLOGO; fried(S, xo, 0.02f, zo, .60f, .26f, t, T_crack, .0f, 0, .07f, -.05f);
    if (t > T_crack) for (int i = 0; i < 2; i++) { float tl = T_crack + BEAT * (i ? 1.f : .75f), u = cl((t - T_crack) / (tl - T_crack)), px = xo + (i ? .95f : -.75f), pz = zo - (i ? 1.75f : 1.45f); float y = t < tl ? hopY(t, T_crack, tl, .56f, .42f, 44) : .42f + fall(t, tl, 1, .1f, 0, 0).y; Obj o = make(S_SQHALF, M_SQ, lerp(xo, px, u), y, lerp(zo, pz, u), .52f, .32f, .52f, 0, i ? .26f : -.24f, 0); o.p[0] = i ? -1 : 1; o.off[1] = i ? .25f : -.22f; squash(o, 1, SQ * .9f); float rock = t < tl ? 0 : .35f * ring(t - tl, 14, 3); o.R = mul(ry(i ? .5f : -.4f), mul(rz((i ? 2.7f : -.35f - 6.28f) * u + rock), rx(.45f * u))); o.pos[1] = fmaxf(o.pos[1], restY(o, .31f, .2f) + (t > tl ? y - .42f : 0)); add(S, o); }
    text(S, "Get up for this.", XEND - 6.73f * 1.45f / 2, 1.42f, 1.45f, t, T_tag, .022f, M_CRUST, .30f);
    Fall f = fall(t, T_card, 80, .08f, .10f, .06f); if (f.y < 11) { Obj o = make(S_CARD, M_CARD, XEND, .05f + f.y, 2.98f, 4.0f, .05f, .92f); o.p[0] = 4.0f; o.p[1] = .05f; o.p[2] = .92f; o.R = mul(ry(.012f), rz(f.wob * .5f)); add(S, o); }
    cloth(S, XEND + 6.9f, -3.9f, 2.2f, 3.2f, .62f, 3); mug(S, XEND + 5.6f, -3.1f, -.6f, bounce(t, T_sq_set, .08f)); plate(S, XEND - 7.0f, 4.2f, 2.3f);
    { Obj o = make(S_TOAST, M_TOAST, XEND - 6.6f, .42f, 3.7f, .8f, .22f, .82f, 0, 0, -.02f); squash(o, 1, 1.4f); o.R = ry(-.5f); add(S, o); }
    if (t > T_tomato_back - 1.2f) { float u = cl((t - T_tomato_back + 1.2f) / 1.2f), q = 1 - (1 - u) * (1 - u), x = lerp(XEND + 9.5f, XEND + 6.15f, q) + .12f * ring(t - T_tomato_back, 9, 3); Obj o = make(S_TOMATO, M_TOMATO, x, .56f, 2.7f, .67f, .66f, .67f, 0, .04f, 0); o.R = mul(ry(.3f), mul(rz(-(x - XEND - 6.15f) / .6f + .5f), rx(.72f))); squash(o, 1, 1.05f); add(S, o); }
  }
}
