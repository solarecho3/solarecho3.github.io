export const curve={"wide": [[560, 140], [700, 188], [776, 224], [821, 246], [852, 267], [874, 289], [897, 303], [928, 308], [986, 311], [1021, 310], [1037, 315], [1048, 326], [1052, 345], [1048, 374], [1055, 392], [1067, 401], [1080, 403], [1094, 415], [1103, 437], [1105, 455], [1116, 458], [1132, 471], [1137, 484], [1135, 503], [1143, 519], [1160, 532], [1179, 551], [1186, 577], [1182, 600], [1165, 619], [1133, 640], [1090, 661], [1058, 678], [1027, 701], [999, 734], [968, 788], [944, 858], [913, 940], [885, 1030]], "tall": [[286, 805], [350, 826], [391, 835], [432, 850], [453, 862], [473, 880], [489, 887], [522, 890], [548, 890], [560, 894], [566, 904], [566, 917], [564, 931], [572, 939], [581, 941], [589, 950], [594, 964], [594, 971], [603, 974], [612, 984], [611, 996], [617, 1006], [630, 1018], [638, 1030], [639, 1044], [633, 1055], [615, 1067], [578, 1086], [549, 1104], [523, 1132], [505, 1163], [485, 1217], [462, 1294], [442, 1371]]};
export const volume=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2D;
uniform vec3 dims;uniform float layer;
out vec4 frag;
uniform sampler3D noiseTex;
uniform vec3 box;
float n(vec3 p){return textureLod(noiseTex,p/128.,0.).x-.5;}
float swirl(vec3 p){
    float h=0.;
    float a=1.;
    for(int i=0;i<7;i++){
        h+=n(p)*a;
        p=vec3(.00,.80,.60)*p.x+vec3(-.80,.36,-.48)*p.y+vec3(-.6,-.48,.64)*p.z;
        p=p*2.12+vec3(14.2,3.7,7.3);
        a*=.578;
    }
    return h;
}
float g(float x){return exp(-x*x);}
void main(){
    vec3 p=((vec3(gl_FragCoord.xy,layer+.5)/dims)*2.-1.)*box;
    vec3 v=p*1.78+vec3(1.32,6.84,4.15);
    vec3 bent=vec3(n(v),n(v+45.),n(v+28.))+vec3(n(v*3.),n(v*3.+13.),n(v*3.-11.))*.28;
    vec3 w=p+bent*.303;
    // Dense asymmetric sheets separated by a cavity. The near cold wall cuts into the light.
    float back=g((w.z+.62-.32*w.x-.34*w.y)/.34);
    float mid=g((w.z+.14+.26*sin(4.76*w.y)-.36*w.x)/.29);
    float near=g((w.z-.45-.36*w.x+.18*w.y)/.14);
    float cap=g((w.z-.92-.34*w.y-.20*w.x)/.36);
    float l=swirl(w*3.15+vec3(11.5,3.2,4.6));
    float ribs=1.-abs(swirl(w*7.4-vec3(3.8,7.3,4.4))+.51*l);
    float fine=swirl(p*22.+w*7.);
    float body=clamp(.52+1.49*l+.46*(ribs-.63)+.35*fine,0.,2.);
    float f=length(p);
    float core=smoothstep(.11,.31,f);
    float dust=core*body*body*(.94*back+1.75*mid+2.42*near+1.23*cap);
    float veil=.09+.15*back+.23*mid+.27*near+.18*cap;
    float ridge=pow(clamp(ribs,0.,1.),6.);
    // Ionisation fronts at the turbulent boundary of a stratified sheet.
    float wall=swirl(w*4.91+p*2.9+vec3(2.,0.,1.));
    float spiral=swirl(p*14.7+w*5.2+vec3(17.4,5.3,4.1));
    float knot=wall+.26*spiral+.34*l;
    float knotEdge=g((knot-.08)/.102);
    float ridgeSheet=max(.0,body-.52);
    float bank=smoothstep(.045,.33,knot);
    float depth=1.75*mid+2.3*near+.89*back+.48*cap;
    float rho=.145*dust+.091*core*veil*(.28+.61*body)+.44*ridge*dust;
    rho+=depth*core*(.42+ridgeSheet)*(.86*knotEdge+1.21*bank);
    float close=g((w.z-1.13+.21*sin(w.y*4.4)+.13*w.x)/.075);
    rho+=close*smoothstep(.12,.36,spiral+.33*wall)*5.45;

    frag=vec4(sqrt(max(0.,rho)*.1));
}
`;

export const lit=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2D;
uniform vec3 dims;uniform float layer;
out vec4 frag;
uniform sampler3D field;
uniform vec3 box;
void main(){
    vec3 uv=vec3(gl_FragCoord.xy,layer+.5)/dims-.5;
    float tau=0.,r=length(uv*box*2.);
    for(int j=0;j<20;j++){
        vec3 loc=.5+uv*((float(j)+.5)/20.);
        float x=textureLod(field,loc,0.).r; tau+=x*x*10.;
    }
    float atten=exp(-tau*r*.1536);
    frag=vec4(texture(field,uv+.5).r,atten,0.,1.);
}`;

export const fog=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2D;

uniform vec2 size,eye;
uniform int steps;
uniform float scale,theta;
uniform vec3 box;
uniform sampler2D art,profile;
uniform sampler3D nebula;
out vec4 color;
float sat(float a){return clamp(a,0.,1.);}
float g(float x){return exp(-x*x);}
float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
float peak(float offset,float width){return exp((cos(theta-offset)-1.)*width);}
const vec3 ice=vec3(.22,.51,.99);
const vec3 pale=vec3(.58,.79,1.);
vec3 front(vec2 u,float phase){
    // Magnetic axis does one closed turn on a tilted cone.
    vec3 pole=vec3(-.743,-.669,0.);
    vec3 tangent=vec3(.669,-.743,0.);
    return pole*.51+.8602*(sin(phase)*tangent+cos(phase)*vec3(0.,0.,1.));
}
void main(){
    vec2 uv=gl_FragCoord.xy/size;
    vec2 q=(uv*vec2(textureSize(art,0))-eye)/scale;
    vec3 src=texture(art,uv).rgb;
    float l=dot(src,vec3(.20,.66,.14));
    float rad=length(q);
    float head=texture(profile,uv).r;
    float body=smoothstep(-.56,-.16,q.x-.19*q.y)*(1.-smoothstep(.77,1.21,q.y));
    float protect=head*body;
    vec3 ray=vec3(-q/5.5,1.);
    float ds=length(ray)*2.96/float(steps);
    float f=hash(gl_FragCoord.xy);
    float trans=1.;
    vec3 light=vec3(0.);
    float projection=0.;
    // Near-to-far optical integration. The source is hidden behind the figure.
    vec3 dir=front(q,theta-.6);
    float s=sin(theta),c=cos(theta);
    if(protect<.9999){
    for(int i=0;i<steps;i++){
        float z=1.48-(float(i)+f)*2.96/float(steps);
        vec3 p=vec3(q,0.)+z*ray;
        float r=max(.025,length(p));
        vec3 v=p/r;
        vec3 drift=vec3(.033*s-.052*c*z,.032*c+.034*s*z,.018*s)*smoothstep(.16,.76,r);
        // Two identical turns reveal different knots of the same evolving cloud.
        float phi=theta*.5;
        drift+=vec3(.048*sin(3.1*z+phi+p.y*4.),.035*cos(2.7*z-phi+p.x*5.),.023*sin(5.*p.x+phi))*smoothstep(.13,.6,r);
        vec3 pos=(p+drift)/box*.5+.5;
        vec2 m=textureLod(nebula,pos,0.).xy;
        float fog=10.*m.x*m.x*(1.-smoothstep(1.28,1.48,abs(z)));
        float frontDust=smoothstep(.46,1.13,z);
        float tr=exp(-ds*(1.07+1.29*frontDust)*fog);
        // Beam direction varies by light-travel time. Dark wedges are true holes in illumination.
        vec3 axis=front(q,theta-.52-.082*r);
        float mu=dot(v,axis);
        float h=1.-abs(mu);
        float w=.0034+.00078*peak(2.0,6.);
        float beam=exp(-h/w);
        float sheath=exp(-h/.032);
        float pencil=exp(-h/.00063);
        float forward=1.-.135*v.z;
        float strength=mu>0.?1.:.72;
        float fluence=strength*forward*(.81+.19*cos(2.*theta-r*4.5))*(1.02+2.1*m.y);
        float haze=.007+.183*pow(m.y,2.)+.10*sheath*strength;
        float scatter=(fog+.132)*ds*trans;
        vec3 pigment=mix(ice,pale,.28+.5*m.y);
        // Broader forward scatter and a softer spine. Dust near the axis catches spill at each depth.
        float scatterWing=exp(-h/.013)*(.38+.62*smoothstep(.05,.94,fog))*(.62+.63*m.y);
        float energy=fluence*(1.1*sheath+2.95*scatterWing+6.75*beam+12.3*pencil+4.9*exp(-h/.00022));
        light+=scatter*(ice*haze+pigment*(energy*(.35+.81*m.y))/(1.+.092*r*r));
        projection+=energy*scatter;
        trans*=tr;
    }}
    color=vec4(sqrt(clamp(light.rb*.25,0.,1.)),trans,clamp(projection*1.52,0.,1.));
}`;

export const detail=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2D;

uniform vec2 size,eye;
uniform float scale,theta;
uniform vec3 box;
uniform sampler2D art,profile;
uniform sampler2D field;
out vec4 color;
float sat(float a){return clamp(a,0.,1.);}
float g(float x){return exp(-x*x);}
float hash(vec2 v){return fract(52.982*fract(dot(v,vec2(.06711056,.00583715))));}
float peak(float offset,float width){return exp((cos(theta-offset)-1.)*width);}
const vec3 ice=vec3(.22,.51,.99);
const vec3 pale=vec3(.58,.79,1.);
vec3 front(vec2 u,float phase){
    // Magnetic axis does one closed turn on a tilted cone.
    vec3 pole=vec3(-.743,-.669,0.);
    vec3 tangent=vec3(.669,-.743,0.);
    return pole*.51+.8602*(sin(phase)*tangent+cos(phase)*vec3(0.,0.,1.));
}
void main(){
    vec2 uv=gl_FragCoord.xy/size;uv.y=1.-uv.y;
    vec2 q=(uv*vec2(textureSize(art,0))-eye)/scale;
    vec3 src=texture(art,uv).rgb;
    float l=dot(src,vec3(.20,.66,.14));
    float rad=length(q);
    float head=texture(profile,uv).r;
    float body=smoothstep(-.56,-.16,q.x-.19*q.y)*(1.-smoothstep(.77,1.21,q.y));
    float protect=head*body;
    vec4 sampleLight=texture(field,uv);
    vec2 rb=sampleLight.xy*sampleLight.xy*4.;
    vec3 light=vec3(rb.x,mix(rb.x,rb.y,.37),rb.y);
    float trans=sampleLight.z;
    float projection=sampleLight.w/1.52;
    float occ=1.-protect;
    float reach=smoothstep(.02,.23,rad);
    float star=smoothstep(.21,.86,l);
    float left=smoothstep(.11,.41,-q.x);
    float oldfan=left*smoothstep(.14,.43,-q.y);
    float density=1.-trans;
    float beamLight=sat(projection*1.52);
    float back=.74+.24*trans+.15*star-.55*oldfan;
    float shade=mix(1.,back,occ)*(1.-.16*occ*density);
    // The original fan and the deeper cloud wall only gleam as a lobe rakes them.
    float fan=left*(1.-smoothstep(.06,.32,q.y))*smoothstep(.37,.96,-q.x-q.y*.7);
    float wall=smoothstep(.29,.69,q.x)*g((q.x+q.y*.99-.91)/.41);
    shade*=1.+.12*sin(theta*2.-rad*3.)-.51*fan-.29*wall;
    shade+=occ*beamLight*(.71+.14*star)+.31*fan*peak(.42,6.)+.27*wall*peak(4.35,6.);
    float onset=peak(.56,9.)+.74*peak(3.8,8.);
    float glint=peak(.57,31.)+.56*peak(3.77,35.);
    float rim=protect*smoothstep(.018,.25,l);
    float response=peak(.55+rad*1.57,7.)+.65*peak(3.73+rad*.97,12.);
    vec3 col=src*(shade+rim*(.23+.79*response)+.15*star*response);
    // The head is a holdout. The nebula sits behind the fixed silhouette.
    vec3 shine=pow(2.30*light,vec3(.84))*occ*reach;
    col+=shine*(.78+1.07*src)*mix(.85,1.17,smoothstep(.50,1.4,rad));
    col+=ice*(.045*onset+.063*glint)*g(rad/.108);
    col+=vec3(.60,.83,1.)*(.23*onset+.45*glint)*g(rad/.022);
    col+=ice*glint*g((q.y+.048*q.x)/.002)*g(rad/.25)*.38;
    col+=pale*g(rad/.006)*(.39+.6*glint);
    // The moving light is gated by local strand contrast in the original art.
    // Accumulate a structure tensor and follow the local tangent of each wisp.
    float hair=(1.-smoothstep(-.13,-.028,q.x))*smoothstep(-1.21,-.98,q.x);
    hair*=smoothstep(-.45,-.27,q.y-.33*q.x)*(1.-smoothstep(.54,.9,q.y+.38*q.x));
    if(hair>.001){
        vec2 texel=1./vec2(textureSize(art,0));
        vec3 tensor=vec3(0.);
        float surrounding=0.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
            vec2 p=uv+texel*vec2(i,j)*1.8;
            vec2 grad=vec2(texture(art,p+vec2(texel.x,0)).b-texture(art,p-vec2(texel.x,0)).b,
                           texture(art,p+vec2(0,texel.y)).b-texture(art,p-vec2(0,texel.y)).b);
            tensor+=vec3(grad.x*grad.x,grad.x*grad.y,grad.y*grad.y);
            surrounding+=texture(art,p).b;
        }
        float psi=.5*atan(-2.*tensor.y,tensor.z-tensor.x+1e-9);
        vec2 tangent=vec2(cos(psi),sin(psi));
        float coherency=length(vec2(tensor.x-tensor.z,2.*tensor.y))/(tensor.x+tensor.z+.0008);
        float strand=hair*smoothstep(.27,.83,coherency)*smoothstep(.023,.25,src.b)*(1.-smoothstep(.62,.98,src.b));
        float line=max(0.,src.b-surrounding/9.);
        float slow=theta*.5;
        float distanceAlong=-q.x+.072*sin(q.y*9.+q.x*3.);
        float a=distanceAlong*23.-slow*13.+1.8*sin(q.y*35.+q.x*7.+2.*slow);
        float b=distanceAlong*57.-slow*27.+3.1*sin(q.y*51.-q.x*6.-slow);
        float ribbon=pow(.5+.5*cos(a),5.);
        float spark=pow(.5+.5*cos(b),4.);
        float catchLight=ribbon*(.64+.56*spark)+.29*spark;
        vec3 gliding=texture(art,uv+texel*tangent*(1.6*sin(a)+.55*sin(b))).rgb;
        col+=strand*(.47*(gliding-src)+(catchLight-.26)*(.68*src+vec3(.55,.89,1.)*min(.36,3.1*line)));
    }

    // Each pinprick follows one curved lash on the held plate, in original pixels.
    vec2 lash=q*2010.+vec2(387.,264.);
    if(distance(lash,vec2(387.,264.))<155.){
        vec2 ends[12]=vec2[12](vec2(413,214),vec2(437,192),vec2(451,169),vec2(473,170),
          vec2(488,187),vec2(503,187),vec2(505,207),vec2(464,259),vec2(433,294),
          vec2(370,311),vec2(344,297),vec2(306,311));
        for(int j=0;j<12;j++){
            float i=float(j),ph=hash(vec2(i,18.));
            float t=fract(theta*.07957747*(3.+floor(ph*5.))+ph+.034*sin(i+theta));
            vec2 b=j<9?vec2(388,265):vec2(381.-(i-9.)*28.,267.+(i-9.)*5.);
            vec2 e=ends[j],mid=mix(b,e,.54)+vec2(18.,j<7?16.:2.);
            if(j==2||j==3)mid+=vec2(19.,-2.);
            if(j>7)mid=mix(b,e,.5)+vec2(6.,-2.);
            vec2 diff=(lash-mix(mix(b,mid,t),mix(mid,e,t),t))/3.;
            float a=smoothstep(0.,.25,t)*(1.-smoothstep(.83,1.,t))*(.54+.43*cos(theta*2.+ph*30.));
            float rr=dot(diff,diff);
            // Chromatic point spread. The core stays white, the coloured caustics
            // pull in opposite directions only a little way beyond the core.
            vec2 axis=normalize(e-b+vec2(.03,.04));
            float u=dot(axis,diff),v=dot(vec2(-axis.y,axis.x),diff);
            float spectral=.98+.41*cos(theta+ph*6.28);
            vec3 caustic=vec3(g((u+spectral)/.85),.74*g((u+.04)/.91),g((u-spectral)/.87))*g(v/.78);
            caustic+=vec3(.51*g((u-1.56)/1.16),.34*g((u+.88)/1.72),.59*g((u-1.32)/1.71))*g(v/1.13);
            vec3 tint=mix(vec3(.67,.84,1.),vec3(1.,.76,.51),.5+.47*cos(theta*1.5+ph*12.+t*4.));
            col+=a*(vec3(1.57,1.64,1.86)*exp(-rr*2.01)+1.19*caustic+.21*tint*exp(-rr*.097));
            col+=a*a*tint*.30*g(diff.y/.49)*g(diff.x/5.1);
        }
    }
    vec2 airy=(uv*vec2(textureSize(art,0))-eye);
    float prismatic=smoothstep(2.,5.,length(airy))*glint;
    col+=prismatic*(vec3(.17,.041,.014)*g((airy.y+.042*airy.x-.7)/.88)*g((airy.x+16.)/26.)
                   +vec3(.045,.074,.28)*g((airy.y+.042*airy.x+1.)/.98)*g((airy.x-12.)/28.));
    col=min(col,vec3(.6))+.40*(1.-exp(-max(col-.6,vec3(0.))/.40));
    color=vec4(col,1.);
}
`;

export const dust=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2D;

uniform float theta,scale;
uniform vec2 eye;uniform float pointScale;
uniform sampler3D nebula;
uniform vec3 box;
uniform sampler2D profile;
out vec3 radiance;
out float halo;
float h(uint x){
 x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;
 return float(x)/4294967295.;
}
vec3 axis(float a){
 return vec3(-.743,-.669,0.)*.51+.8602*(sin(a)*vec3(.669,-.743,0.)+cos(a)*vec3(0,0,1));
}
void main(){
 uint id=uint(gl_VertexID)*17u;
 float phi=theta*.5,seed=6.283*h(id+3u);
 vec3 p=(vec3(h(id),h(id+1u),h(id+2u))-.5)*vec3(3.23,2.45,2.7);
 float z=p.z;
 float u=seed+phi*(1.+floor(h(id+4u)*3.));
 float amp=.016+.046*h(id+5u)+.065*smoothstep(.58,1.4,z);
 p+=amp*vec3(cos(u+.55*sin(phi+seed)),.46*sin(u+p.x*3.)+.29*cos(phi-seed),.58*cos(phi+seed*3.));
 // A second population leaves in sheets. Lifetimes wrap where density is zero.
 bool wind=gl_VertexID>=68000;
 float weight=0.;
 if(wind){
   float band=floor(h(id+10u)*11.);
   float a=fract(h(id+11u)+phi*.159154943*(2.+floor(h(id+12u)*3.)));
   float phase=band*2.39996;
   float s=a*(1.26+.43*h(id+13u));
   float angle=.32+.53*sin(phase)+.15*cos(phase+phi-s*4.)+.2*(h(id+14u)-.5);
   float eddy=.045*sin(s*8.+phase-phi)*sin(s*2.);
   p.x=-.025-s*cos(angle);
   p.y=-.027-s*sin(angle)+eddy+.031*(h(id)-.5);
   z=p.z=(h(id+1u)-.5)*(.20+1.35*s)+.34*sin(phase)*s;
   weight=smoothstep(.015,.19,a)*(1.-smoothstep(.61,1.,a))*(.45+.55*pow(abs(cos(phase+phi-2.6*s)),2.));
 }
 float r=max(.015,length(p));
 float delay=.082*r;
 float d=max(0.,1.-abs(dot(p/r,axis(theta-.52-delay))));
 float wake=1.-abs(dot(p/r,axis(theta-.74-delay)));
 float lit=exp(-d/.0075)+.33*exp(-d/.037)+.13*exp(-wake/.017);
 vec3 drift=vec3(sin(phi+z*3.),cos(phi+z*2.),sin(phi-p.x))*.036;
 vec2 m=textureLod(nebula,.5+.5*(p+drift)/box,0.).xy;
 m.x*=10.*m.x;
 float rear=0.;
 for(int i=0;i<6;i++){
  float t=(float(i)+.5)/6.;
  float x=textureLod(nebula,.5+.5*vec3(p.xy*(1.-t*(1.48-z)/(5.5-z)),mix(z,1.48,t))/box,0.).x;rear+=10.*x*x;
 }
 vec2 q=p.xy/(1.-p.z/5.5);
 vec2 uv=(q*scale+eye)/vec2(textureSize(profile,0));
 gl_Position=vec4(2.*uv.x-1.,1.-2.*uv.y,0.,1.);
 float mask=1.-textureLod(profile,uv,0.).r;
 float nearfield=smoothstep(.84,1.37,z)*pow(h(id+7u),5.);
 float intensity=(.042+.81*lit)*(.06+smoothstep(.025,1.25,m.x)*1.12)*exp(-rear*(1.48-z)*.21)*mask;
 if(wind){
   float shine=.074+.38*lit+.085*m.y;
   intensity=shine*weight*mask*exp(-.19*rear)*(.72+.58*smoothstep(.01,.8,m.x));
 }
 float luminance=pow(h(id+6u),4.);
 radiance=mix(vec3(.26,.52,1.),vec3(.86,.94,1.),h(id+8u))*(.09+1.35*luminance)*intensity;
 gl_PointSize=(3.2+4.2*luminance+15.*nearfield)/(1.-p.z/5.5);
 gl_PointSize*=pointScale*mix(.65,1.,smoothstep(350.,670.,scale));
 halo=.11+.24*nearfield;
}
`;

export const point=`#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
precision highp sampler2D;

in vec3 radiance;
in float halo;
out vec4 color;
void main(){
 vec2 p=gl_PointCoord-.5;
 float d=dot(p,p);
 color=vec4(radiance*(exp(-d*57.)+halo*exp(-d*15.)),1.);
}
`;
