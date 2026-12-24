/* Eternal Flight: what the bird can bump into.
   The real triangles of every building are laid over a fine grid of heights, so a gable, a balcony or the spire of the clock
   tower is exactly as solid as it looks. Trees go on a second, softer grid. */
export function makeSolids(size,height,cell=.8){
  const N=Math.ceil(size/cell),half=size/2,hard=new Float32Array(N*N).fill(-1e9),soft=new Float32Array(N*N).fill(-1e9);
  const at=(G,x,z)=>{const i=Math.floor((x+half)/cell),j=Math.floor((z+half)/cell);return i<0||j<0||i>=N||j>=N?-1e9:G[j*N+i]};
  const cells=(x0,x1,z0,z1,f)=>{const a=Math.max(0,Math.ceil((x0+half)/cell-.5)),b=Math.min(N-1,Math.floor((x1+half)/cell-.5)),c=Math.max(0,Math.ceil((z0+half)/cell-.5)),d=Math.min(N-1,Math.floor((z1+half)/cell-.5));
    for(let j=c;j<=d;j++)for(let i=a;i<=b;i++)f(j*N+i,(i+.5)*cell-half,(j+.5)*cell-half)};
  return{
    /** Flat list of triangle corners. Anything lower than `low` above the ground is ignored: kerbs, benches, steps. */
    mesh(P,low=2.6){for(let k=0;k<P.length;k+=9){const ax=P[k],ay=P[k+1],az=P[k+2],bx=P[k+3],by=P[k+4],bz=P[k+5],cx=P[k+6],cy=P[k+7],cz=P[k+8],D=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);if(Math.abs(D)<1e-4)continue;
      cells(Math.min(ax,bx,cx),Math.max(ax,bx,cx),Math.min(az,bz,cz),Math.max(az,bz,cz),(q,x,z)=>{const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/D,v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/D;if(u<-.001||v<-.001||u+v>1.001)return;
        const y=u*ay+v*by+(1-u-v)*cy;if(y>hard[q]&&y>height(x,z)+low)hard[q]=y})}},
    /** A round thing: radius, top, and how far its edge sits below the top. pow 1 is a cone, 2 a dome. */
    round(x,z,r,top,drop,pow=2,leafy=false){const G=leafy?soft:hard;cells(x-r,x+r,z-r,z+r,(q,X,Z)=>{const d=Math.hypot(X-x,Z-z)/r;if(d>1)return;const y=top-drop*Math.pow(d,pow);if(y>G[q])G[q]=y})},
    box(x,z,w,d,top){cells(x-w/2,x+w/2,z-d/2,z+d/2,q=>{if(top>hard[q])hard[q]=top})},
    hard:(x,z)=>at(hard,x,z),soft:(x,z)=>at(soft,x,z),
    /** Which way is out: the average of the open directions around a point. Written into o; false when boxed in. */
    out(x,y,z,o,leafy=false){const G=leafy?soft:hard;for(let r=cell*1.5;r<9;r+=cell*1.5){let X=0,Z=0,n=0;for(let i=0;i<16;i++){const a=i*.3927,c=Math.cos(a),s=Math.sin(a);if(at(G,x+c*r,z+s*r)<y){X+=c;Z+=s;n++}}if(n&&n<16){const l=Math.hypot(X,Z);if(l>.3){o.x=X/l;o.z=Z/l;return true}}}return false}}}
