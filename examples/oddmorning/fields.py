import json, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter
m = json.load(open('gen/glyphs.json'))
N = 256
S, EM = m['S'], m['EM']
out, table = [], []
for i, (ch, g) in enumerate(m['glyphs'].items()):
    a = 1 - np.asarray(Image.open(f"gen/g{g['code']}.png").convert('L')) / 255.
    ins = a > .5
    d = (edt(~ins) - edt(ins)) + np.where(ins, .5, -.5)
    near = np.abs(d) <= 1
    d = np.where(near, .5 - a, d)
    d = d.reshape(N, S // N, N, S // N).mean((1, 3)) / EM
    d = gaussian_filter(d, 1.3)
    ys, xs = np.where(ins)
    out.append(d.astype(np.float32))
    table.append((g['code'], g['adv'], (xs.min() - m['X0']) / EM, (xs.max() - m['X0']) / EM, (m['BASE'] - ys.max()) / EM, (m['BASE'] - ys.min()) / EM))
np.concatenate([o.ravel() for o in out]).tofile('gen/glyphs.bin')
with open('gen/glyphs.h', 'w') as f:
    f.write(f"const int GN={len(table)},GS={N};\nconst float GEXT={S/EM}f,GX0={m['X0']/EM}f,GBASE={m['BASE']/EM}f;\n")
    f.write('struct Glyph{int code;float adv,x0,x1,y0,y1;};\nconst Glyph GL[]={' + ','.join('{%d,%.5ff,%.5ff,%.5ff,%.5ff,%.5ff}' % t for t in table) + '};\n')
    f.write('struct Line{const char*s;int n;float x[40];};\nconst Line LINES[]={' + ','.join('{%s,%d,{%s}}' % (json.dumps(k), len(k), ','.join('%.5ff' % v for v in x)) for k, x in m['lines'].items()) + '};\n')
for t in table: print(chr(t[0]), [round(v, 3) for v in t[1:]])
