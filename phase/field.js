// Number field on the punctured square, Zenodo 24616012 v1, pp. 17–19.
const Portrait = (() => {
  const {sin,cos,exp,log,hypot,atan2,PI}=Math;
  function field(n) {
    const d=Math.ceil(Math.log2(n+1)), m=(2**d-1===n)?2:1;
    const primes=[];
    let total=0, rest=n;
    for(let p=2;p<=rest;p++) {
      let a=0;
      while(rest%p===0){rest/=p;a++;total++}
      if(a) primes.push([p,a]);
    }
    return (u,v)=>{
      const r=hypot(u,v), t=atan2(v,u);
      if(!r)return NaN;
      const base=exp(-r*r), ring=exp(-((r-1)**2));
      let sum=0;
      for(let j=0;j<m;j++) {
        const mu=n+d-1+j, shift=j-(m-1)/2, s=hypot(u,v-shift);
        sum+=n%2 ? u*exp(-s*s)+sin(t+mu)*ring : exp(-s*s)+exp(-((s-1)**2));
        sum+=cos(log(n)+mu)*base;
        for(let k=0;k<primes.length;k++) {
          const [p,a]=primes[k], rho=(k+1)/(primes.length+1);
          sum+=a/(total+1)*cos(p*t-mu)*exp(-((r-rho)**2));
          sum+=base/(primes.length+1)*cos((a+1)*PI*r+p);
        }
      }
      return sum;
    };
  }
  const N=256, W=N+1, count=W*W, delta=2/N, hole=.022;
  function logEnergy(F,x,y,peak,phi) {
    const epsilon=.00005;
    const dx=(F(x+epsilon,y)-F(x-epsilon,y))/(2*epsilon*peak);
    const dy=(F(x,y+epsilon)-F(x,y-epsilon))/(2*epsilon*peak);
    return Math.log1p(.5*(dx*dx+dy*dy)+.25*(phi**2-1)**2);
  }
  function sample(n) {
    const F=field(n), phi=new Float64Array(count), energy=new Float64Array(count);
    let peak=0;
    for(let i=0;i<count;i++){
      const u=i%W*delta-1,v=Math.floor(i/W)*delta-1;
      const f=F(u,v);phi[i]=f;
      if(Number.isFinite(f))peak=Math.max(peak,Math.abs(f));
    }
    for(let i=0;i<count;i++){
      const x=i%W*delta-1,y=Math.floor(i/W)*delta-1;
      phi[i]/=peak;
      if(hypot(x,y)<hole){phi[i]=energy[i]=NaN;continue}
      energy[i]=logEnergy(F,x,y,peak,phi[i]);
    }
    return {phi,energy,peak};
  }
  function surface(values,ham) {
    let min=Infinity,max=-Infinity;
    const pos=new Float32Array(count*3),scalar=new Float32Array(count),indices=[];
    for(const a of values)if(Number.isFinite(a)){min=Math.min(a,min);max=Math.max(a,max)}
    const height=a=>ham?.85*(a-min)/(max-min)-.17:.59*a;
    for(let i=0;i<count;i++){
      const x=i%W,y=Math.floor(i/W);
      const a=scalar[i]=values[i]||0;
      pos.set([x*delta-1,y*delta-1,height(a)],3*i);
      if(x===N||y===N)continue;
      for(const tri of [[i,i+1,i+W],[i+1,i+W+1,i+W]])
        if(tri.every(j=>Number.isFinite(values[j])))indices.push(...tri);
    }
    const gx=new Float32Array(count),gy=new Float32Array(count);
    for(let i=0;i<count;i++){
      let x=i%W,y=Math.floor(i/W);
      gx[i]=(values[x<N?i+1:i]-values[x?i-1:i])/(x&&x<N?2*delta:delta);
      gy[i]=(values[y<N?i+W:i]-values[y?i-W:i])/(y&&y<N?2*delta:delta);
    }
    function at(grid,x,y){
      const u=(x+1)/delta,v=(y+1)/delta,i=Math.min(N-1,Math.floor(u)),j=Math.min(N-1,Math.floor(v));
      const k=i+j*W,a=u-i,b=v-j;
      return (1-b)*((1-a)*grid[k]+a*grid[k+1])+b*((1-a)*grid[k+W]+a*grid[k+W+1]);
    }
    // J grad(log(1+H)) and J grad(H) have identical oriented integral curves.
    function tangent(x,y,k){
      const a=at(gx,x,y),b=at(gy,x,y),u=ham?b:a+k*b,v=ham?-a:b-k*a;
      const len=hypot(u,v);
      return len>1e-6?[u/len,v/len]:null;
    }
    // Intersect each triangle at a regular level. Shared mesh edges identify
    // shared contour nodes. Components with end points meet the boundary.
    function topology(c) {
      const parent=new Map(),odd=new Set();
      function root(x){while(parent.get(x)!==x){parent.set(x,parent.get(parent.get(x)));x=parent.get(x)}return x}
      function node(a,b){
        const edge=Math.min(a,b)*count+Math.max(a,b);
        if(!parent.has(edge))parent.set(edge,edge);
        if(odd.has(edge))odd.delete(edge);else odd.add(edge);
        return root(edge);
      }
      for(let i=0;i<indices.length;i+=3){
        let first;
        for(let j=0;j<3;j++){
          const a=indices[i+j],b=indices[i+(j+1)%3];
          if((scalar[a]>c)===(scalar[b]>c))continue;
          const r=node(a,b);
          if(first===undefined)first=r;else parent.set(r,first);
        }
      }
      const all=new Set([...parent.keys()].map(root)),open=new Set([...odd].map(root));
      return [all.size-open.size,open.size];
    }
    function pick(x,y){
      const u=(x+1)/delta,v=(y+1)/delta,i=Math.min(N-1,Math.floor(u)),j=Math.min(N-1,Math.floor(v));
      const q=i+j*W,a=u-i,b=v-j;
      // A point exactly on the rim can have a zero-weight neighbour
      // in the excluded disk. Ignore only roundoff-sized weights.
      if(a<1e-12 && b<1e-12)return values[q];
      if(a<1e-12)return values[q]*(1-b)+values[q+W]*b;
      if(b<1e-12)return values[q]*(1-a)+values[q+1]*a;
      if(Math.abs(a+b-1)<1e-12)return values[q+1]*a+values[q+W]*b;
      return a+b<=1 ? values[q]*(1-a-b)+values[q+1]*a+values[q+W]*b :
        values[q+1]*(1-b)+values[q+W]*(1-a)+values[q+W+1]*(a+b-1);
    }
    // Follow a level exactly across the piecewise-linear triangles used by
    // the shader. Within each triangle the gradient is constant. The
    // clockwise tangent is (dv,-du), reversed for the backward pass.
    function contour(x,y,sign){
      const path=[],level=pick(x,y);
      if(!Number.isFinite(level))return path;
      let i=Math.floor((x+1)/delta),j=Math.floor((y+1)/delta);
      let upper=(x+1)/delta-i+(y+1)/delta-j>1;
      let length=0;
      for(let step=0;step<400&&length<.735;step++){
        if(i<0||i>=N||j<0||j>=N)break;
        const q=j*W+i;
        // Both triples are counterclockwise. The forward exit edge
        // goes from below the level to above it in boundary order.
        const tri=upper?[q+1,q+W+1,q+W]:[q,q+1,q+W];
        if(!tri.every(a=>Number.isFinite(values[a])))break;
        let exit=-1;
        for(let e=0;e<3;e++){
          const a=tri[e],b=tri[(e+1)%3];
          if(sign*(values[a]-level)<=0&&sign*(values[b]-level)>0){exit=e;break}
        }
        if(exit<0)break;
        if(!path.length)path.push([x,y,height(level),Math.tanh(level*1.65-.65),0]);
        const a=tri[exit],b=tri[(exit+1)%3],t=(level-values[a])/(values[b]-values[a]);
        const u=pos[3*a]+t*(pos[3*b]-pos[3*a]),v=pos[3*a+1]+t*(pos[3*b+1]-pos[3*a+1]);
        length+=Math.hypot(u-x,v-y);
        path.push([u,v,height(level),path[0][3],sign*length]);
        x=u;y=v;
        if(upper){if(exit===0)i++;else if(exit===1)j++}
        else{if(exit===0)j--;else if(exit===2)i--}
        upper=!upper;
      }
      return path;
    }
    return {pos,scalar,indices,min,max,height,tangent,topology,pick,contour,at:(x,y)=>at(values,x,y)};
  }
  return {field,sample,surface,logEnergy};
})();
if(typeof module!=='undefined')module.exports=Portrait;
