// G=c=M=1. Observer at infinity, compact nonrotating source.
// Ray plane contains observer + radial screen vector. d2u/dphi2=3u^2-u, u=1/r.
// Use a fourth order trajectory atlas with quadratic sampling about the photon orbit.
export function table(W=2048,H=768){
 const A=new Float32Array(W*H),critical=Math.sqrt(27),step=3*Math.PI/(H-2)
 const F=u=>u*(3*u-1)
 for(let i=0;i<W;i++){
  const x=i/W, b=x<.44?critical*(1-((.44-x)/.44)**2):critical+74*((x-.44)/.56)**2
  let u=0,v=1/Math.max(b,.01)
  // Integrate escaped sky directions farther than the three visible disk crossings.
  for(let j=1;j<2*(H-2);j++){
    const u2=u+v*step/2,v2=v+step*F(u)/2
    const u3=u+v2*step/2,v3=v+step*F(u2)/2
    const u4=u+v3*step,v4=v+step*F(u3)
    const du=step*(v+2*v2+2*v3+v4)/6
    v+=step*(F(u)+2*F(u2)+2*F(u3)+F(u4))/6;u+=du
    if(u<=0){A[W*(H-1)+i]=(j-u/du)*step;break}
    if(u>=.5){for(let k=j;k<H-1;k++)A[W*k+i]=.5;break}
    if(j<H-1)A[W*j+i]=u
  }
 }
 return A
}

export const lens=`
uniform highp sampler2D geodesic;
float lookup(vec2 st){
 vec2 z=st*vec2(2048.,766.);ivec2 i=ivec2(floor(z));
 vec2 f=fract(z);
 return mix(mix(texelFetch(geodesic,i,0).r,texelFetch(geodesic,i+ivec2(1,0),0).r,f.x),
            mix(texelFetch(geodesic,i+ivec2(0,1),0).r,texelFetch(geodesic,i+ivec2(1),0).r,f.x),f.y);
}
float n(vec2 p){return textureLod(noiseTex,(p+.5)/256.,0.).r;}
float fb(vec2 p){
 float a=.54,v=0.;
 for(int i=0;i<6;i++){v+=n(p)*a;p=mat2(1.63,1.26,-1.26,1.63)*p+28.25;a*=.515;}
 return v;
}
vec3 voidSky(vec3 v){
 // Directional samples of distant gas and point emitters. Sample both
 // hemispheres, so rays curling behind the observer see another field.
 vec2 s=v.xy/(1.18-0.55*v.z)+v.z*vec2(.033,-.086);
 float a=fb(s*8.3+vec2(19.8,31.3));
 float b=fb(s*15.+a*1.52);
 float band=exp(-abs(s.y+.36*s.x-.2*a-.07)*4.);
 vec3 sky=vec3(.002,.005,.014)+mix(vec3(.095,.24,.61),vec3(.41,.22,.21),smoothstep(.42,.76,b))*pow(max(0.,a+b-.66),3.)*(.30+band*2.83);
 for(int j=0;j<3;j++){
  vec2 p=s*(j==0?113.:j==1?345.:816.)+float(j)*43.;
  vec2 id=floor(p);
  float z=n(id),brightness=pow(z,12.);
  vec2 d=fract(p)-.18-.64*vec2(n(id+63.),n(id+142.));
  float aa=clamp(length(fwidth(p))*.33,.001,.35);
  float w=(j==0?.002:.006)*(.52+brightness);
  float lum=w/(w+aa*aa)*exp(-dot(d,d)/(w+aa*aa))+.046*exp(-dot(d,d)*15.);
  sky+=mix(vec3(.39,.68,1.),vec3(1.,.58,.35),pow(n(id+75.),4.))*brightness*lum*(j==0?2.6:j==1?1.2:.73);
 }
 return sky;
}
// The transported radial pixel footprint spans many source cells at the
// critical curve. Integrate unresolved octaves toward the mean of each
// term, preserving the radiant floor even after the nonlinear response.
float spiral(float R,float theta,float speed,float t0,float dr){
 float base=exp(-dr*dr*105.);
 float band=exp(-dr*dr*1111.);
 float thread=exp(-dr*dr*1275.);
 float diffuse=exp(-dr*dr*3.7);
 float w=floor(speed);
 vec2 uv=vec2(R*3.1+1.35*sin(theta),R*8.8);
 float angle=theta-w*t0;
 vec2 u=vec2(cos(angle),sin(angle));
 vec2 v=vec2(cos(angle-t0),sin(angle-t0));
 float noise=mix(n(uv+u*1.8),n(uv+v*1.8),smoothstep(.0,1.,fract(speed)));
 float streak=mix(n(uv*3.2+u*5.),n(uv*3.2+v*5.),smoothstep(0.,1.,fract(speed)));
 float clouds=mix(n(uv*.17+3.*u),n(uv*.17+3.*v),smoothstep(0.,1.,fract(speed)));
 float striae=mix(n(uv*vec2(.8,3.4)+u*17.),n(uv*vec2(.8,3.4)+v*17.),smoothstep(0.,1.,fract(speed)));
 // Two broader bands remain resolvable where the hairlines vanish.
 float eddy=mix(n(uv*vec2(.55,.72)+u*3.8),n(uv*vec2(.55,.72)+v*3.8),smoothstep(0.,1.,fract(speed)));
 float tracer=smoothstep(.24,.8,eddy);
 // Near-Keplerian shears with a finite spectral cutoff in screen space.

 float y=R+.022*sin(theta*5.+R)+.046*clouds;
 float vorticity=dot(u,vec2(sin(12.*theta),cos(12.*theta)));
 float shear=mix(n(vec2(R*2.,R*6.3)+u*5.+vec2(3.,1.)*vorticity),
                 n(vec2(R*2.,R*6.3)+v*5.+vec2(3.,1.)*vorticity),smoothstep(.0,1.,fract(speed)));
 float small=exp(-dr*dr*13.*13.);
 float mid=exp(-dr*dr*6.2*6.2);
 float filament=.16*small*sin(33.5*y+shear*.87+dot(u,vec2(1.,-.47)))
               +.086*mid*sin(14.1*y+eddy*1.4+shear*.62)
               +.28*(shear-.5)*small;
 return .13+.52*mix(.50,noise,base)+.31*mix(.50,streak,band)+.53*mix(.50,clouds,diffuse)
        +.095+.83*thread*(pow(striae,3.)-.165)+.14*(tracer-.5)*small+filament;

}

// Evaluate heat at the disk crossing, so a parcel and its lensed image
// follow the same flow. Phenomenological cooling, not plasma dynamics.
float infall(float R,float az,float sec){
 vec4 hit; // peak time, radius, azimuth and companion stream
 if(sec<5.) hit=vec4(2.45,10.6,-.51,0.);
 else if(sec<11.) hit=vec4(8.25,13.8,2.78,1.);
 else if(sec<18.) hit=vec4(15.42,9.5,-2.92,0.);
 else hit=vec4(20.88,12.1,.18,1.);
 float dt=sec-hit.x;
 if(dt< -1.75||dt>2.35||abs(R-hit.y)>8.)return 0.;
 float before=max(-dt,0.),after=max(dt,0.);
 float w=1.309*pow(6./hit.y,1.5);
 float radius=hit.y+2.2*before+.63*before*before-.55*after;
 float theta=hit.z+w*dt*(1.-.74*(radius-hit.y)/hit.y);
 float spread=.126+.088*after;
 float radial=R-radius;
 float delta=az-theta+(.04+.092*after)*radial;
 float knot=exp(-radial*radial/(.57+.52*after)-(2.-2.*cos(delta))/(spread*spread));
 float wake=exp(-radial*radial*.53-(2.-2.*cos(delta+.17))/.137);
 float second=0.;
 if(hit.w>0.&&dt<0.){
  float dr=R-hit.y+.67*before;
  second=exp(-dr*dr*2.7-(2.-2.*cos(az-theta+.44*before))/.012)*smoothstep(0.,.34,before);
 }
 float warm=smoothstep(-1.75,-.48,dt)*(1.-smoothstep(1.1,2.35,dt));
 float shock=smoothstep(-.30,.04,dt)*exp(-2.15*after);
 return warm*(.31*knot+.23*second+.09*wake+shock*(.54+.32*hit.w)*(knot+.38*wake));
}
#ifdef RESOLVED
uniform sampler2D backdrop;
#endif
vec3 hole(vec2 p,float a){
 const float C=5.196152423;
 const float inc=.153;
 vec2 D=mat2(.981627,.190809,-.190809,.981627)*(p-vec2(296.,441.))/43.;
 float b=max(.001,length(D)), x=b<C?.44*(1.-sqrt(max(0.,1.-b/C))):.44+.56*sqrt((b-C)/74.);
 x=clamp(x,0.,.999);
 vec2 e=D/b;
#ifdef RESOLVED
 vec3 sky=texelFetch(backdrop,ivec2(gl_FragCoord.xy),0).rgb;
#else
 float exitAngle=mix(texelFetch(geodesic,ivec2(int(x*2048.),767),0).r,texelFetch(geodesic,ivec2(int(x*2048.)+1,767),0).r,fract(x*2048.));
 vec3 sky=voidSky(vec3(e*sin(exitAngle),cos(exitAngle)))*step(C,b)*step(.1,exitAngle);
#ifdef DISTANT
 return sky;
#endif
#endif
 float phi=atan(sin(inc),cos(inc)*e.y);
 vec3 emission=vec3(0.);
 float transmit=1.;

 float proximity=abs(b-C);
 for(int l=0;l<3;l++){

  float angle=phi+float(l)*PI;
  float u=lookup(vec2(x,angle/(3.*PI)));
  float R=1./max(.00001,u);
  // Integrate the full radial sampling footprint through the map.
  // Pair derivatives of R alone are discontinuous across 2 x 2 quads.
  float h=span/(43.*res.y);
  float dx=min(.004,h*(b<C?.22/sqrt(max(.000001,C*(C-b))):.28/sqrt(max(.000001,74.*(b-C)))));
  float dy=h*sin(inc)*cos(inc)*e.x/(3.*PI*b*(1.-(cos(inc)*e.x)*(cos(inc)*e.x)));
  vec2 st=vec2(x,angle/(3.*PI));
  float du=lookup(clamp(st+vec2(dx,0),vec2(0.),vec2(.999)))-u;
  float dv=lookup(clamp(st+vec2(0,dy),vec2(0.),vec2(.999)))-u;
  float footprint=length(vec2(du,dv))*R*R*1.45;
  // Below one pixel, alternating higher-order images are unresolved.
  // A thin source ring conserves their integrated light at the critical curve.
  if(l==2 && proximity<.14)continue;
  if(R>5.99&&R<37.&&transmit>.003){
   float omega=pow(u,1.5);
   float g=sqrt(1.-3.*u)/(1.-D.x*cos(inc)*omega);
   float az=atan(cos(angle)/cos(inc),sin(angle)*e.x);
   float flux=pow(8.*u,3.)*max(0.,1.-sqrt(6.*u));
   float freq=omega*pow(6.,1.5)*5.;
   float f=spiral(R+sin(az*2.+R*1.2)*.09,az,freq,a,min(footprint,3.));
   float opacity=smoothstep(6.,6.55,R)*(1.-smoothstep(17.,36.,R));
   float T=g*pow(flux*8.,.25);
   vec3 tint=mix(vec3(.85,.085,.013),vec3(1.,.51,.21),smoothstep(.17,.89,T));
   tint=mix(tint,vec3(.14,.46,1.),smoothstep(.78,1.24,T));
   float power=pow(g,4.)*flux*8.4*(.16+f*f);
   float heat=infall(R,az,t);
   vec3 flare=mix(tint,vec3(1.,.78,.55),.22);
   emission+=transmit*opacity*power*(tint+.62*heat*flare);
   transmit*=1.-opacity*.96;
  }
 }
 float rr=abs(b-C);
 // Axially integrated e^(-43|r|), in the same units as impact radius.
 float halfPath=.5*span/(43.*res.y);
 float r0=rr-halfPath,r1=rr+halfPath;
 float ring=(1.-exp(-43.*r1)-sign(r0)*(1.-exp(-43.*abs(r0))))/(86.*halfPath);
 vec3 rim=mix(vec3(1.,.34,.08),vec3(.27,.56,1.),.5+.5*e.x);
 return sky*transmit+(1.-exp(-emission*1.16))+.10*rim*exp(-rr*2.)+.70*rim*ring;
}


`