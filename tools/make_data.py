"""Recompute everything the pictures use: src/data.json, src/pattern.json and src/art/*.svg.

Needs g++. The three C++ programs list the rings, fill them and record the failed search shown in the talk.
Usage: python tools/make_data.py
"""
import cmath, json, math, pathlib, re, subprocess, tempfile
import pattern

here = pathlib.Path(__file__).resolve().parent
src = here.parent / 'src'
tmp = pathlib.Path(tempfile.mkdtemp())
Z, TAU = pattern.Z, (1 + 5 ** .5) / 2

def program(name):
    subprocess.run(['g++', '-O2', '-std=c++17', here / f'{name}.cpp', '-o', tmp / name], check=True)
    return lambda *args, text='': subprocess.run([tmp / name, *args], input=text, cwd=tmp, text=True, capture_output=True, check=True).stdout

def fillings(out):
    """Code of each filled ring and its tiles (kind, corners)."""
    found, code = {}, None
    for l in out.splitlines():
        if not l.startswith('T'):
            code = l.split()[0]; continue
        found[code] = []
        for t in l.split()[1:]:
            k, v = t.split(':'); v = list(map(int, v.split(',')))
            found[code].append((int(k), [sum(v[4 * i + j] * Z[j] for j in range(4)) for i in range(6)]))
    return found

def packed(tiles):
    """Tile as option, direction of its first side, first corner (the format of tile() in figures.js)."""
    r = []
    for k, p in tiles:
        d = [round(cmath.phase(p[(i + 1) % 6] - p[i]) / (math.pi / 5)) % 10 for i in range(6)]
        w = [pattern.BT, pattern.BB][k]
        i = next(i for i in range(6) if all((d[(i + j) % 6] - d[i] - w[j]) % 10 == 0 for j in range(6)))
        r.append([3 * k, d[i], round(p[i].real, 4), round(p[i].imag, 4)])
    return r

def save(name, tiles, colors, box=None, center=None, night=False):
    if box is None:
        z, m = [q for _, p in tiles for q in p], .12
        box = (min(q.real for q in z) - m, min(q.imag for q in z) - m, max(q.real for q in z) + m, max(q.imag for q in z) + m)
        if center is None: center = complex(box[0] + box[2], box[1] + box[3]) / 2
        R = .96 * max(abs(q - center) for q in z)
    else: center, R = 0j, 13.5
    svg = pattern.art(tiles, box, pattern.look(colors, center, R, night))
    (src / 'art' / f'{name}.svg').write_text(re.sub(r'(\d)\.0(?=[^\d])', r'\1', svg))

list_rings, fill, trace = map(program, ['list_rings', 'fill_rings', 'trace_search'])
print(list_rings('12'))
data = {}
for n in range(5, 13):
    f = fillings(fill('500000', '1', '0', text=(tmp / f'sclean{n}.txt').read_text()))
    print(n, 'decagons:', len(f), 'rings filled')
    if n < 12: data[n] = {g: packed(t) for g, t in f.items()}
steps = []
for l in trace('500000', '1', '0', text='121243121243\n').splitlines():
    if l[0] == '+':
        a = l.split(); steps.append([int(a[1]), int(a[2]), float(a[3]), float(a[4])])
    elif l[0] == '-': steps.append(0)
(src / 'data.json').write_text(json.dumps(dict(fills=data, trace=steps), separators=(',', ':')))

ok, tiles, _ = pattern.run(10, 14.5, 0, .95, 60)
assert ok
right = [['tbd'.index(t.k), [[round(z.real, 4), round(z.imag, 4)] for z in t.p]] for t in tiles
         if max(z.real for z in t.p) > -.1 and min(z.real for z in t.p) < 12.4 and any(abs(z.imag) < 7 for z in t.p)]
(src / 'pattern.json').write_text(json.dumps(right, separators=(',', ':')))
save('field', [(t.k, t.p) for t in tiles], pattern.SUNSET, (-12.4, -6.975, 12.4, 6.975), night=True)
