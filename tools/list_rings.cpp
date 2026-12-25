// long-span census: decagons joined end-edge to end-edge by one bowtie. m_i = free inner edges, 1..7
#include <bits/stdc++.h>
using namespace std; typedef complex<double> P; typedef vector<P> Poly;
const double PI=acos(-1),T=(1+sqrt(5))/2,s=sin(PI/5),h72=sin(2*PI/5),c72=cos(2*PI/5),L=T+2;
P Z[10];double cr(P a,P b){return a.real()*b.imag()-a.imag()*b.real();}
// gap: >eps separated, ~0 touching, <-eps overlap
double sep(const Poly&A,const Poly&B){double best=-1e9;for(int k=0;k<2;k++){auto&U=k?B:A;auto&V=k?A:B;int n=U.size();for(int i=0;i<n;i++){P e=U[(i+1)%n]-U[i];e/=abs(e);double m=1e9;for(P q:V)m=min(m,-cr(e,q-U[i]));best=max(best,m);}}return best;}
int cls(const Poly&A,const Poly&B){double g=sep(A,B);return g>1e-7?0:(g>-1e-7?1:2);} 
// SAT with zero gap for convex: touching or possibly separated diagonally -> resolve by distance
double segd(P a,P b,P c,P d){auto pd=[](P p,P a,P b){P e=b-a;double t=((p-a)*conj(e)).real()/norm(e);t=max(0.,min(1.,t));return abs(p-a-t*e);};return min({pd(a,c,d),pd(b,c,d),pd(c,a,b),pd(d,a,b)});}
double pdist(const Poly&A,const Poly&B){double m=1e9;for(size_t i=0;i<A.size();i++)for(size_t j=0;j<B.size();j++)m=min(m,segd(A[i],A[(i+1)%A.size()],B[j],B[(j+1)%B.size()]));return m;}
Poly dec(P c){Poly p;for(int k=0;k<10;k++)p.push_back(c+T*polar(1.,PI*k/5));return p;}
vector<Poly> bow(P c,int j){P u=Z[j],v=u*P(0,1);P M=c+u*(L/2);auto q=[&](double x,double y){return M+u*x+v*y;};double w=0.5-c72;
 return {{q(-.5,-h72),q(.5,-h72),q(w,0),q(-w,0)},{q(-w,0),q(w,0),q(.5,h72),q(-.5,h72)}};}
int main(int c,char**v){for(int k=0;k<10;k++)Z[k]=polar(1.,PI*k/5);int N=atoi(v[1]);
 for(int n=3;n<=N;n++){vector<int>m(n);vector<P>C(n+1);vector<int>J(n);long rooted=0;set<vector<int>>cl;
  // J[0]=0; J[i]=J[i-1]+3-m[i]; wrap m[0]
  function<void(int,int)>f=[&](int i,int tot){ // i steps headed, C[i] known
   if(i==n){if(abs(C[n])>1e-6)return;int m0=3-(10-tot);if(m0<1||m0>5)return;m[0]=m0;rooted++;vector<int>b;for(int r=0;r<2;r++){auto w=m;if(r)reverse(w.begin(),w.end());for(int k=0;k<n;k++){rotate(w.begin(),w.begin()+1,w.end());if(b.empty()||w<b)b=w;}}cl.insert(b);return;}
   for(int g=1;g<=5;g++){int t=tot+3-g;m[i]=g;J[i]=((t%10)+10)%10;C[i+1]=C[i]+L*Z[J[i]];if(abs(C[i+1])>L*(n-i-1)+1e-6)continue;f(i+1,t);}};
  C[0]=0;J[0]=0;C[1]=L;f(1,0);
  int ov=0,touch=0,clean=0;ofstream o("sclean"+to_string(n)+".txt"),ot("stouch"+to_string(n)+".txt");
  for(auto&w:cl){vector<P>c(n+1);vector<int>j(n);c[0]=0;j[0]=0;c[1]=L;for(int i=1;i<n;i++){j[i]=((j[i-1]+3-w[i])%10+10)%10;c[i+1]=c[i]+L*Z[j[i]];}
   vector<vector<Poly>>pc;for(int i=0;i<n;i++)pc.push_back({dec(c[i])});for(int i=0;i<n;i++)pc.push_back(bow(c[i],j[i]));
   int st=0;for(int a=0;a<2*n&&st<2;a++)for(int b=a+1;b<2*n;b++){bool pre=a<n&&b>=n&&(b-n==a||b-n==(a+n-1)%n);for(auto&A:pc[a])for(auto&B:pc[b]){double g=sep(A,B);if(g<-1e-7)st=2;else if(!pre&&g<1e-7&&pdist(A,B)<1e-6)st=max(st,1);}}
   string S;for(int x:w)S+=char('0'+x);if(st==2)ov++;else if(st==1){touch++;ot<<S<<"\n";}else{clean++;o<<S<<"\n";}}
  printf("n=%d rooted=%ld classes=%zu overlap=%d touch=%d clean=%d\n",n,rooted,cl.size(),ov,touch,clean);fflush(stdout);}
}
