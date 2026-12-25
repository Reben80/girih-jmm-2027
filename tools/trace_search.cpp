// Independent search: exact points in Z[zeta10], branch on the most constrained open side.
#include <bits/stdc++.h>
using namespace std; typedef array<int,4> P; typedef double D;
const D pi=acos(-1.0); P ZP[10]; D cx[4],cy[4];
P add(P a,P b){for(int i=0;i<4;i++)a[i]+=b[i];return a;} P sub(P a,P b){for(int i=0;i<4;i++)a[i]-=b[i];return a;}
P mulz(P v){return {-v[3],v[0]+v[3],v[1]-v[3],v[2]+v[3]};}
D X(const P&p){D r=0;for(int i=0;i<4;i++)r+=p[i]*cx[i];return r;} D Y(const P&p){D r=0;for(int i=0;i<4;i++)r+=p[i]*cy[i];return r;}
struct C{vector<pair<D,D>>v;D x0,x1,y0,y1;};
C mk(const vector<P>&p){C c;c.x0=c.y0=1e9;c.x1=c.y1=-1e9;for(auto&q:p){D x=X(q),y=Y(q);c.v.push_back({x,y});c.x0=min(c.x0,x);c.x1=max(c.x1,x);c.y0=min(c.y0,y);c.y1=max(c.y1,y);}return c;}
bool sepv(const C&a,const C&b){int n=a.v.size();for(int i=0;i<n;i++){auto p=a.v[i],q=a.v[(i+1)%n];D ex=q.first-p.first,ey=q.second-p.second;bool ok=true;for(auto&r:b.v)if(ex*(r.second-p.second)-ey*(r.first-p.first)>1e-7){ok=false;break;}if(ok)return true;}return false;}
bool ovl(const C&a,const C&b){if(a.x1<b.x0+1e-7||b.x1<a.x0+1e-7||a.y1<b.y0+1e-7||b.y1<a.y0+1e-7)return false;return !sepv(a,b)&&!sepv(b,a);}
int BT[6]={0,3,2,5,8,7},BB[6]={0,3,4,5,8,9};
struct Poly{vector<P>p;vector<C>c;int kind;};
Poly tile(int o,int d,P z){int*w=o<3?BT:BB,r=o%3;Poly t;t.kind=o<3?0:1;t.p.push_back(z);int ds[6];for(int i=0;i<6;i++){ds[i]=((d+w[(i+r)%6]-w[r])%10+10)%10;if(i<5)t.p.push_back(add(t.p.back(),ZP[ds[i]]));}
 if(o>=3)t.c={mk(t.p)};else{ // waist vertices are word positions 2 and 5
  auto V=[&](int k){return t.p[((k-r)%6+6)%6];};t.c={mk({V(0),V(1),V(2),V(5)}),mk({V(5),V(2),V(3),V(4)})};}return t;}
typedef pair<P,int> E;
struct S{vector<Poly>wall;vector<vector<int>>dummy;long nodes=0,lim=0;vector<Poly>placed;set<vector<E>>dead;
 bool hits(const Poly&t,int&who){for(size_t i=0;i<wall.size();i++)for(auto&a:wall[i].c)for(auto&b:t.c)if(ovl(a,b)){who=i;return true;}
  for(size_t i=0;i<placed.size();i++)for(auto&a:placed[i].c)for(auto&b:t.c)if(ovl(a,b)){who=wall.size()+i;return true;}return false;}
 static vector<E> place(const vector<E>&l,const Poly&t){vector<E>r=l,un;for(int i=0;i<6;i++){P a=t.p[i],b=t.p[(i+1)%6];P df=sub(b,a);int d=0;while(ZP[d]!=df)d++;auto it=find(r.begin(),r.end(),E(a,d));if(it!=r.end())r.erase(it);else un.push_back({b,(d+5)%10});}for(auto&e:un)r.push_back(e);return r;}
 int solve(const vector<E>&l){if(l.empty())return 1;if(++nodes>lim)return -1;vector<E>k=l;sort(k.begin(),k.end());if(dead.count(k))return 0;
  vector<int>best;int be=-1;size_t bn=99;for(size_t i=0;i<l.size();i++){vector<int>o;int w;for(int a=0;a<6;a++){if(!hits(tile(a,l[i].second,l[i].first),w))o.push_back(a);if(o.size()>=bn)break;}
   if(o.size()<bn){bn=o.size();best=o;be=i;if(bn<=1)break;}}
  for(int a:best){Poly t=tile(a,l[be].second,l[be].first);auto l2=place(l,t);placed.push_back(t);{int d=0;while(ZP[d]!=sub(t.p[1],t.p[0]))d++;printf("+ %d %d %.4f %.4f\n",a,d,X(t.p[0]),Y(t.p[0]));}int r=solve(l2);if(r)return r;placed.pop_back();puts("-");}
  if(dead.size()<2000000)dead.insert(k);return 0;}
};
int main(int ac,char**av){ZP[0]={1,0,0,0};for(int i=1;i<10;i++)ZP[i]=mulz(ZP[i-1]);for(int i=0;i<4;i++){cx[i]=cos(pi*i/5);cy[i]=sin(pi*i/5);}
 long lim=atol(av[1]);int mod=atoi(av[2]),rem=atoi(av[3]);string g;int idx=0;
 // tau = z + z^9 ; L=tau+2
 auto muls=[&](P v,P w){P r={0,0,0,0};P c=v;for(int i=0;i<4;i++){for(int j=0;j<4;j++)r[j]+=w[i]*c[j];c=mulz(c);}return r;};
 P T=add(ZP[1],ZP[9]),L=T;L[0]+=2;
 while(cin>>g){if(idx++%mod!=rem)continue;int n=g.size();vector<int>gg,j(n);for(char c:g)gg.push_back(c-'0');j[0]=0;for(int i=1;i<n;i++)j[i]=((j[i-1]+3-gg[i])%10+10)%10;
  S s;s.lim=lim;vector<P>Ce(n);Ce[0]={0,0,0,0};for(int i=1;i<n;i++)Ce[i]=add(Ce[i-1],muls(L,ZP[j[i-1]]));
  for(int i=0;i<n;i++){Poly q;q.kind=2;for(int k=0;k<10;k++)q.p.push_back(add(Ce[i],muls(T,ZP[k])));q.c={mk(q.p)};s.wall.push_back(q);}
  vector<P>V4;for(int i=0;i<n;i++){Poly t=tile(0,j[i],{0,0,0,0});P tgt=add(Ce[i],muls(T,ZP[j[i]]));P sh=sub(tgt,t.p[5]);t=tile(0,j[i],sh);s.wall.push_back(t);V4.push_back(t.p[4]);}
  bool clean=true;for(int a=0;a<2*n&&clean;a++)for(int b=a+1;b<2*n&&clean;b++){for(auto&x:s.wall[a].c)for(auto&y:s.wall[b].c)if(ovl(x,y))clean=false;}
  if(!clean){printf("%s OVERLAP\n",g.c_str());continue;}
  vector<E>l;P z=V4[0];for(int i=0;i<n;i++){l.push_back({z,j[i]});z=add(z,ZP[j[i]]);for(int r=0;r<gg[(i+1)%n];r++){int d=((j[i]+1-r)%10+10)%10;l.push_back({z,d});z=add(z,ZP[d]);}}
  assert(z==V4[0]);int mn=9,w,blk=0;for(auto&e:l){int c=0;for(int a=0;a<6;a++)c+=!s.hits(tile(a,e.second,e.first),w);mn=min(mn,c);blk+=c==0;}
  int r=s.solve(l);int nt=0,nb=0;for(auto&t:s.placed)(t.kind?nb:nt)++;
  printf("%s %s nodes=%ld minopt=%d blocked=%d u=%d v=%d\n",g.c_str(),r==1?"FILL":r==0?"NONE":"TIMEOUT",s.nodes,mn,blk,r==1?nt:-1,r==1?nb:-1);if(r==1){printf("T");for(auto&t:s.placed)printf(" %d:%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d,%d",t.kind,t.p[0][0],t.p[0][1],t.p[0][2],t.p[0][3],t.p[1][0],t.p[1][1],t.p[1][2],t.p[1][3],t.p[2][0],t.p[2][1],t.p[2][2],t.p[2][3],t.p[3][0],t.p[3][1],t.p[3][2],t.p[3][3],t.p[4][0],t.p[4][1],t.p[4][2],t.p[4][3],t.p[5][0],t.p[5][1],t.p[5][2],t.p[5][3]);puts("");}fflush(stdout);}
}
