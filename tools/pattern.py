"""Girih patterns: run() finds a tiling with ten-fold symmetry, art() draws interlaced bands on tiles.

Taken from the cover script of the book "Girih Circuit".
"""
from collections import defaultdict
from pathlib import Path
import cmath,math,random,re,sys,time
Z=[cmath.exp(1j*math.pi*k/5) for k in range(10)]
DE=list(range(10));BT=[0,3,2,5,8,7];BB=[0,3,4,5,8,9]
W={'d':DE,'t':BT,'b':BB}
def place(k,r,e,a):   # tile k with side r running from a in direction e
    w=W[k];n=len(w);p=[a]
    for i in range(n-1): p.append(p[-1]+Z[(e+w[(r+i)%n]-w[r])%10])
    return p
OPT=[('d',0)]+[(k,r) for k in 'tb' for r in range(3)]
def parts(k,p,r):
    if k!='t': return [p]
    q=[p[(i-r)%6] for i in range(6)];return [[q[0],q[1],q[2],q[5]],[q[5],q[2],q[3],q[4]]]
def cr(a,b): return a.real*b.imag-a.imag*b.real
def sep(A,B):
    for P,Q in((A,B),(B,A)):
        for i in range(len(P)):
            u=P[i];v=P[(i+1)%len(P)]-u
            if all(cr(v,q-u)<1e-6 for q in Q): return True
    return False
key=lambda z:(round(z.real*200),round(z.imag*200))
class T:
    def __init__(s,k,p,pt): s.k=k;s.p=p;s.pt=pt;s.c=sum(p)/len(p)
def hit(A,B): return abs(A.c-B.c)<3.3 and any(not sep(a,b) for a in A.pt for b in B.pt)
def orbit(t,N):
    o={}
    for m in(0,1):
        for r in range(N):
            f=(lambda z:z.conjugate()*cmath.exp(2j*math.pi*r/N)) if m else (lambda z:z*cmath.exp(2j*math.pi*r/N))
            p=[f(z) for z in t.p];pt=[[f(z) for z in q] for q in t.pt]
            if m: p=p[::-1];pt=[q[::-1] for q in pt]
            u=T(t.k,p,pt);o[key(u.c)]=u
    return list(o.values())
def run(N,R,seed,pd,tmax=20):
    random.seed(seed);t0=time.time()
    c=[cmath.exp(1j*math.pi*k/5)*(1+5**.5)/2 for k in range(10)]
    if N==5 and seed%2: c=[z*cmath.exp(1j*math.pi/10) for z in c]
    # keep directions multiples of 36 degrees: rotate so that sides are along Z
    s=c[1]-c[0];c=[z/s for z in c];o0=T('d',c,[c]);tiles=[o0]
    E={}
    def edges(t): return [(t.p[i],t.p[(i+1)%len(t.p)]) for i in range(len(t.p))]
    def add(ts):
        for t in ts:
            tiles.append(t)
            for a,b in edges(t): E[(key(a),key(b))]=(a,b)
    def rem(ts):
        for t in ts:
            tiles.pop()
            for a,b in edges(t): del E[(key(a),key(b))]
    tiles.clear();add([o0])
    def opts(a,b):
        d=b-a;e=round(cmath.phase(a-b)/(math.pi/5))%10;r=[]
        for k,q in OPT:
            p=place(k,q,e,b);t=T(k,p,parts(k,p,q))
            if any(hit(t,u) for u in tiles): continue
            o=orbit(t,N)
            if any(hit(o[0],u) for u in o[1:]): continue
            r.append(o)
        return r
    def openE(): return [(a,b) for (x,y),(a,b) in E.items() if (y,x) not in E and abs(a+b)/2<R]
    sys.setrecursionlimit(5000);cnt=[0]
    def rec():
        cnt[0]+=1
        if time.time()-t0>tmax: return None
        O=openE()
        if not O: return True
        m=min(abs(a+b) for a,b in O);best=None
        near=sorted((e for e in O if (e[0]+e[1]).imag>=-1e-6),key=lambda e:abs(e[0]+e[1]))[:5]
        for a,b in near:
            r=opts(a,b)
            if best is None or len(r)<len(best): best=r
            if len(r)<2: break
        random.shuffle(best);best.sort(key=lambda o:0 if o[0].k=='d' and random.random()<pd else 1)
        for o in best:
            add(o);z=rec()
            if z is not False: return z
            rem(o)
        return False
    z=rec();return z,tiles,cnt[0]
def inter(a,u,b,v):
    d=u.real*v.imag-u.imag*v.real
    if abs(d)<1e-6: return None
    w=b-a;return a+u*((w.real*v.imag-w.imag*v.real)/d)
def rgb(h): return [int(h[i:i+2],16) for i in (1,3,5)]
def lin(c): return [(x/255)**2.2 for x in c]
def mix(a,b,t):
    a,b=(lin(rgb(x)) for x in(a,b));return '#'+''.join('%02x'%round(255*((1-t)*p+t*q)**(1/2.2)) for p,q in zip(a,b))
def ramp(S,t):
    t=max(0,min(1,t))*(len(S)-1);i=min(int(t),len(S)-2);return mix(S[i],S[i+1],t-i)
# Colors from the center outward.
SUNSET=['#ffc23c','#ff8a3c','#f7564a','#d9337a','#8a34a8','#3b3fc4','#1480c8','#12b0ac']
LAGOON=['#f4e04d','#8fd14f','#18b7a0','#0b7fb8','#2b3fa8','#5a2a9c']
ROSE=['#ffc9b8','#ff8fa3','#e83f7f','#a02c9c','#4a2ea0']
FIRE=['#ffd95a','#ffae35','#ff7a35','#e23452','#8a1f5c']
ICE=['#a5ecf5','#5ac8fa','#2f7bf0','#4339c9','#7a2bb8']
INK,WHITE='#141a4d','#ffffff'
def look(colors,center,R,night=False):
    """Colors follow the distance from center (up to R). Dark stars at night, white stars by day."""
    g=lambda z:ramp(colors,abs(z-center)/R)
    if night: return dict(ink=INK,band=WHITE,W=.085,O=.018,cell=lambda z,n:g(z),tri=lambda z:mix(g(z),WHITE,.6),
        star=lambda z,k,tip:(mix('#2a3488',ramp(colors,max(.42,abs(z-center)/R)),.38) if tip else INK) if k=='d' else ('#262e80' if tip else '#1a2060'))
    return dict(ink=WHITE,band=INK,W=.05,O=.03,cell=lambda z,n:g(z),tri=lambda z:mix(g(z),WHITE,.6),
        star=lambda z,k,tip:mix(g(z),WHITE,(1 if tip else .72) if k=='d' else (.75 if tip else .5)))
def art(tiles,box,st,S=100):
    """Bands and colored cells on the tiles, as SVG. st is a look from look()."""
    x0,y0,x1,y1=box;P=lambda z:f'{(z.real-x0)*S:.1f} {(y1-z.imag)*S:.1f}'
    path=lambda p,c=True:'M'+'L'.join(P(z) for z in p)+('Z' if c else '')
    fill=lambda p,f:f'<path d="{path(p)}" fill="{f}" stroke="{f}" stroke-width=".8"/>'
    o=[]
    star=[];V=defaultdict(list);seg=[];cr={};tri=[];link=[]
    for k,p in tiles:
        n=len(p);c=sum(p)/n
        if not(x0-3<c.real<x1+3 and y0-3<c.imag<y1+3): continue
        M=[(p[i]+p[(i+1)%n])/2 for i in range(n)];d=[p[(i+1)%n]-p[i] for i in range(n)];r=cmath.rect(1,math.radians(54));out=[]
        ray=lambda i,f:d[i]*r if f else -d[i]*r.conjugate()
        rx=[j for j in range(n) if (d[j-1].conjugate()*d[j]).imag<-1e-6];Kw={}
        for j in rx: Kw[j]=inter(M[j],ray(j,0),M[(j+2)%n],ray((j+2)%n,1));seg.append([M[j],Kw[j],M[(j+2)%n]]);tri.append([M[j],M[(j+1)%n],M[(j+2)%n],Kw[j]])
        for i in range(n):
            j=(i+1)%n;out.append((M[i],1))
            if j in rx: V[key(p[j])].append((p[j],k,[M[i],Kw[(j+3)%n],Kw[j],M[j]]))
            else:
                K=inter(M[i],ray(i,1),M[j],ray(j,0))
                if K is not None: out.append((K,0))
                q=[M[i]]+([K] if K is not None else [])+[M[j]];seg.append(q);V[key(p[j])].append((p[j],k,q))
            cr[key(M[i])]=(M[i],1j*d[i]*cmath.rect(1,math.radians(36)))
        if rx: link.append([key(p[j]) for j in rx]);continue
        star.append((k,c,out))
    for k,c,out in star:     # folded stars: two triangles for each ray
        for i,(z,tip) in enumerate(out): o.append(fill([c,z,out[(i+1)%len(out)][0]],st['star'](c,k,tip)))
    for t in tri: o.append(fill(t,st['tri'](sum(t)/4)))
    par={v:v for v in V}
    def root(v):
        while par[v]!=v: v=par[v]
        return v
    for u,v in link: par[root(u)]=root(v)
    comp=defaultdict(list)
    for v in V: comp[root(v)].append(v)
    for vs in comp.values():
        m=sum(V[v][0][0] for v in vs)/len(vs);f=st['cell'](m,len(vs))
        for v in vs:
            z=V[v][0][0]
            for _,k,q in V[v]:
                w=[z]+q;a=(sum(q)/len(q)-z);s=(a/abs(a)*cmath.rect(1,-2.2)).real   # light from the upper left
                o.append(fill(w,mix(f,'#ffffff',.16*s) if s>0 else mix(f,'#0b1030',-.16*s)))
    W,O=st['W'],st['O'];J='fill="none" stroke-linejoin="miter" stroke-miterlimit="6" stroke-linecap="round"'
    allp=''.join(path(q,False) for q in seg)
    ws=lambda x:f'{x*S:.1f}'
    o.append(f'<path d="{allp}" {J} stroke="{st["ink"]}" stroke-width="{ws(W+2*O)}"/>')
    B=st['band']
    o.append(f'<path d="{allp}" {J} stroke="{B}" stroke-width="{ws(W)}"/>')
    e=(W/2+O)/math.sin(math.radians(72))+W*.36
    for h,c,w in((e,st['ink'],W+2*O),(e+.02,B,W)):
        o.append(f'<path d="{"".join(path([m-u/abs(u)*h,m+u/abs(u)*h],False) for m,u in cr.values())}" fill="none" stroke="{c}" stroke-width="{ws(w)}"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {(x1-x0)*S:.0f} {(y1-y0)*S:.0f}">'+''.join(o)+'</svg>'
def lines(tiles,box,W,S=100):
    """Only the center lines of the bands, in the current text color."""
    x0,y0,x1,y1=box;st=look(SUNSET,0j,1);svg=art(tiles,box,st,S)
    d=re.search(r'<path d="([^"]+)" fill="none" stroke-linejoin="miter"',svg)[1]
    return svg[:svg.index('>')+1]+f'<path d="{d}" fill="none" stroke="currentColor" stroke-width="{W*S:.1f}" stroke-linejoin="round" stroke-linecap="round"/></svg>'
def outlines(tiles,box,W,S=100):
    x0,y0,x1,y1=box
    d=''.join('M'+'L'.join(f'{(z.real-x0)*S:.1f} {(y1-z.imag)*S:.1f}' for z in p)+'Z' for _,p in tiles)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {(x1-x0)*S:.0f} {(y1-y0)*S:.0f}"><path d="{d}" fill="none" stroke="currentColor" stroke-width="{W*S:.1f}" stroke-dasharray="1 {W*S*1.9:.1f}" stroke-linecap="round"/></svg>'
