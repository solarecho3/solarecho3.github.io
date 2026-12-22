export const fragment=`#version 300 es
precision highp float;
in vec2 map;out vec4 frag;
uniform sampler2D art,grain,gilt;
uniform float T;
float bell(float d){return exp(-d*d);}
float beat(float d,float k){return exp((cos(d)-1.)*k);}
// The metal's period stays twelve seconds. Two passages of the light
// complete one cycle on the skin. Each layer is fixed to a local mount.
uniform sampler2D turning;
uniform float chron;
vec2 turn(vec2 v,float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c)*v;}
vec3 etch(vec2 v,float n,vec2 dx,vec2 dy,float a){
 const vec2 scale=vec2(1./128.);
 return textureGrad(turning,(turn(v,a)+16.+32.*vec2(mod(n,4.),floor(n/4.)))*scale,
                    turn(dx,a)*scale,turn(dy,a)*scale).rgb;
}
// Return line coverage and two counter-running light responses.
vec3 mount(vec2 local,float count,float signum,float lag){
 vec2 dx=dFdx(local),dy=dFdy(local);
 if(dot(local,local)>186.)return vec3(0.);
 float advance=chron-lag+.11*sin(chron+lag);
 float phi=atan(local.y,local.x);
 float slip=signum*(advance+.14*sin(advance));
 // The outer work stays seated. The various instruments have
 // independent motions with a shared period, like the main dial.
 float rock=.16*sin(advance+count*.7);
 float phase=count==8.?slip/4.:count==3.?slip/12.:rock*.44;
 float travel=count==9.?-slip:count==8.?-slip*.25:
   count==5.?.42*sin(advance):count==10.?.54*sin(advance*3.):
   count==12.?.46*cos(advance*2.):count==3.?-slip/6.:
   count==1.?.5*sin(advance):count==6.?slip/3.:count==7.?slip/4.:.25*sin(advance*2.);
 float pointer=count==1.?1.13*sin(advance):count==10.?-sin(advance*3.):slip;
 float rosette=etch(local,count,dx,dy,phase).r;
 float index=etch(local,count,dx,dy,travel).g;
 float hand=etch(local,count,dx,dy,pointer).b;
 float fold=beat(phi+slip,10.);
 float flash=beat(advance*2.,5.);
 float line=1.-(1.-rosette)*(1.-index)*(1.-hand*.87);
 float copper=rosette*fold+index*beat(phi-slip,6.)*.58+hand*.91;
 float glimmer=hand*.45+line*beat(phi+slip*2.,12.)*.67;
 return vec3(line,copper*(.61+.52*flash),glimmer);
}
vec3 kneeMark(vec2 p,float d){
 bool left=d>0.;
 vec2 ctr=left?vec2(408.2,591.6):vec2(608.9,590.4);
 vec2 radius=left?vec2(32.8,33.5):vec2(33.3,33.1);
 float yaw=left?-.33:.36,tilt=left?-.245:-.294,spin=left?.122:-.15;
 vec2 rel=(p-ctr)/radius;
 float X=(rel.x+d*rel.y*2./radius.x)*(1.+.072*rel.y);
 float Y=rel.y+.045*rel.x*rel.x-.046*d*rel.x;
 float Z=sqrt(max(0.,1.-X*X-Y*Y));
 vec2 yawed=turn(vec2(X,Z),yaw);
 vec2 pitched=turn(vec2(Y,yawed.y),tilt);
 float f=clamp(pitched.y,-1.,1.);
 float size=26.4*acos(f)/sqrt(max(.00000001,1.-f*f));
 vec2 tangent=turn(vec2(yawed.x,pitched.x),-spin)*vec2(d,1.)*size;
 vec3 m=mount(tangent/vec2(1.5,1.62),left?8.:9.,1.,left?2.41:2.94);
 // Preserve the painted glints, wrap and cloth occlusion of Instrument.
 float glint=bell((p.x-(left?410.7:616.))/10.)*bell((p.y-(left?566.:565.8))/3.8);
 float lip=left?559.4+.014*(p.x-409.)*(p.x-409.):557.+.009*(p.x-613.)*(p.x-613.);
 float fold=left?377.-.06*(p.y-583.):576.-.065*(p.y-583.);
 float shade=(.54+.38*smoothstep(0.,.72,Z-.17-.19*Y+.12*X))*(1.-.21*smoothstep(.04,.79,Y));
 float graze=left?0.:bell((p.x-634.)/4.8)*bell((p.y-575.)/6.);
 float mask=step(.22,f)*smoothstep(.04,.72,Z)*shade*(1.-.91*glint)*(1.-.85*graze)*smoothstep(lip,lip+4.,p.y)*smoothstep(fold,fold+3.,p.x);
 float rotor=atan(tangent.y,tangent.x);
 // Pick up the existing fixed divisions on the rim as the needle passes.
 float ring=smoothstep(20.,23.,length(tangent));
 return m*mask+vec3(0.,.55,.38)*ring*beat(rotor+chron-(left?2.41:2.94),9.)*mask*textureLod(gilt,p/1024.,0.).g;
}
vec3 movement(vec2 p){
 if(p.y<380.||p.y>808.||p.x<327.||p.x>652.)return vec3(0.);
 if(p.y<536.){
   if(p.x<384.){
    vec2 arm=turn(p-vec2(346.,409.),.241);
    return mount(turn(arm-vec2(-2.,38.),-.32)/vec2(.78,1.02),0.,1.,.5)+
           mount(turn(arm-vec2(-2.,66.),-.32)/vec2(.56,.9),1.,-1.,.95);
   }
   if(p.x<456.){
    return mount((turn(p-vec2(402.,463.),.54)-vec2(0.,2.))/vec2(1.13,.81),2.,1.,1.16)+
           mount(turn(p-vec2(434.,426.),.23)/vec2(1.2,1.02),3.,-1.,1.35);
   }
   return mount((p-vec2(512.,400.))/vec2(.61,.68),4.,-1.,1.37)+
          mount((p-vec2(511.,439.))/vec2(1.58,1.34),5.,1.,1.63)+
          mount((p-vec2(511.,468.))/vec2(.58,.63),6.,-1.,1.8)+
          mount((p-vec2(511.,505.))/vec2(.85,.92),7.,1.,2.1);
 }
 float signum=p.x<506.?1.:-1.;
 if(p.y<640.)return kneeMark(p,signum);
 vec2 leg=signum>0.?turn(p-vec2(420.,685.),.09):turn(p-vec2(598.,683.),-.036);
 leg.x*=signum;
 return mount((leg-vec2(0.,21.))/vec2(.81,1.35),signum>0.?10.:12.,-1.,3.37-.15*signum)+
        mount((leg-vec2(0.,76.))/vec2(.58,.83),signum>0.?11.:13.,1.,3.71-.18*signum);
}


uniform vec4 sheet;
uniform float baseLod,plateLod;
#define PI 3.14159265359
float ease(float x){return smoothstep(0.,1.,x);}
vec3 illuminate(vec2 uv,vec3 c){
 vec2 p=uv*1024.,q=p-vec2(511.,374.),o=p-vec2(342.,255.);
 float t=T-PI,r=length(q),a=atan(q.x,-q.y),lock=beat(t,24.);
 vec3 gold=vec3(1.,.50,.115);
 c=min(c,.76)-log(max(vec3(.004),1.-max(c-.76,0.)/.24))/3.8;
 float g=min(.92,max(0.,c.r-.034)*.82+c.g*.28);
 float dial=smoothstep(270.,285.,r)*(1.-smoothstep(338.,358.,r))*(1.-smoothstep(490.,523.,p.y));
 float reflection=beat(a-t,18.)+beat(a+t,29.)+.32*beat(2.*a+3.*t,5.);
 c+=gold*dial*(reflection*(g*1.52+.034)+lock*g*.44);
 c+=gold*dial*lock*(.06+.18*bell((r-314.)/2.));
 float glow=beat(t+.09,13.);
 // The small instrument is painted metal. Narrow bounced highlights
 // travel along existing incisions, never around a synthetic orbit.
 vec3 plate=textureLod(gilt,uv,plateLod).rgb;
 float ray=beat(.021*o.x-.006*o.y+2.*t,12.);
 float echo=beat(.006*o.x+.028*o.y-3.*t,31.);
 float lens=bell(length(o)/80.);
 c+=gold*lens*((.23*ray+.13*echo+.31*glow)*g+.032*glow);
 c+=vec3(1.24,.81,.34)*plate.b*(.31+.27*ray+.51*echo+.31*glow);
 float luster=reflection*.35+lock*.24+.24*beat(3.*atan(o.y,o.x)+t*5.,4.);
 vec3 wire=mix(vec3(1.12,.425,.092),vec3(1.56,1.14,.55),.3+.17*sin(q.y*.02+q.x*.014)+.43*luster);
 c=mix(c,wire,min(1.,plate.r*(.72+.7*luster)));
 // The skin clock runs at half speed. The transit crosses the arm,
 // rises at the shoulder, and descends along the sternum into the legs.
 vec3 gears=movement(p);
 float side=p.x<508.?1.:-1.;
 float station=p.x<433.&&p.y<500.?(.45+.008*(p.x-344.)+.003*(p.y-409.)):
   (1.46+.0063*(p.y-414.)-.14*side+.00055*abs(p.x-511.));
 float passage=chron-station+.13*cos(.117*p.x+.039*p.y);
 float pick=beat(2.*passage,17.);
 float chase=beat(3.*chron+.08*p.y-.024*abs(p.x-510.),9.);
 float lit=plate.g*(.79+.095*sin(.091*p.x+.057*p.y+chron*4.)+.16*pick);
 plate.g=clamp(1.-(1.-lit)*(1.-gears.x),0.,1.);
 float progression=beat(t-.48-(p.y-438.)*.003,11.);
 vec3 mark=mix(vec3(1.06,.52,.08),vec3(.14,.84,1.02),.4+.48*sin(p.y*.15+p.x*.02));
 mark=mix(mark,vec3(.03,.01,.007),smoothstep(.31,.72,g));
 c=mix(c,mark,plate.g*(.615+.239*smoothstep(.015,.29,g)));
 c+=plate.g*vec3(.83,.44,.08)*progression*.28;
 c+=plate.g*(vec3(.55,.29,.064)*pick+vec3(.11,.31,.36)*chase*.65);
 c+=vec3(.79,.49,.095)*gears.y*.8+vec3(.095,.36,.45)*gears.z*.81;

 float hand=length(p-vec2(334,375));
 c+=gold*beat(t-.08,31.)*bell(hand/61.)*(g*1.45+.032);
 c+=gold*beat(t-.21,20.)*bell(length((p-vec2(510,341))*vec2(1.,.68))/59.)*g*.82;
 vec2 h=p-vec2(512,298);
 c+=gold*beat(t-.14,29.)*(.4*bell(length(h)/20.)+.91*bell(length(h)/4.)+.34*bell(length(h*vec2(.05,1.))/1.));
 vec2 e=vec2(abs(p.x-512.)-11.,p.y-333.);
 c+=vec3(1.,.71,.32)*beat(t-.33,22.)*(bell(length(e*vec2(.38,1.))/1.32)+.21*bell(length(e)/8.));
 float l=length(vec2(q.x,(p.y-941.)*2.1));
 c+=gold*smoothstep(720.,903.,p.y)*beat(t-1.18,4.)*bell((l-400.*(t-.34))/105.)*g*.52;


 return min(c,.76)+.24*(1.-exp(-max(vec3(0.),c-.76)*3.8));
}
float n(vec2 p){return textureLod(grain,p/512.,0.).r;}
float haze(vec2 p){
 mat2 r=mat2(1.47,1.53,-1.53,1.47);
 float a=.48*n(p);p=r*p;a+=.26*n(p);p=r*p;a+=.146*n(p);p=r*p;a+=.078*n(p);p=r*p;return a+.036*n(p);
}
float sparks(vec2 q,float k,float scale){
 vec2 cell=floor(q*scale), z=fract(q*scale)-.5;
 vec3 r=textureLod(grain,(cell+.5)/512.,0.).rgb;
 vec2 d=z-.62*(r.xy-.5);
 float spark=bell(length(d)*43.)+.07*bell(length(d)*7.);
 return spark*ease((r.z-.8)*5.)*beat(3.*k+25.*r.y,2.);
}

vec3 atmosphere(vec2 p,vec2 q){
 float x=abs(p.x),y=p.y;
 float a=atan(q.x,-q.y),radius=length(q);
 float t=2.*chron-PI;
 vec2 w=vec2(cos(chron),sin(chron));
 vec3 gold=vec3(1.,.614,.25);
 float sky=1.-smoothstep(.53,.815,y);
 float dust=bell((y-.85)/.078)*smoothstep(.26,.54,x);
 float slab=smoothstep(.941,1.02,y);
 float pier=(1.-smoothstep(.104,.175,x))*(1.-smoothstep(-.06,.08,y));
 float rock=smoothstep(.48,.76,y)*(1.-smoothstep(.919,.948,y));
 float raking=beat(a-t,21.)+beat(a+t,27.);
 float beam=beat(a-2.*chron-.26*radius+PI,127.)+beat(a+2.*chron+.2*radius-PI,98.);
 // The original dial's twin light paths cross the plateau and return
 // down the central vanishing line. Radius is measured on the floor.
 float l=length(vec2(p.x,(y-.919)*2.1));
 float front=beat(t-.34-2.56*l,17.);
 float wake=beat(t-.76-2.56*l,12.);
 float heat=beat(t-.72-1.4*x,14.);
 float shiver=n(vec2(x*56.,y*695.)+w*2.5);
 float wet=slab*(.00045+.0016*front)*smoothstep(.965,1.22,y);
 vec2 d=vec2(wet*(shiver-.5),.12*wet*sin(x*123.+chron*6.));
 vec3 c=textureLod(art,map+d*sheet.z/sheet.xy,baseLod).rgb;
 float L=dot(c,vec3(.27,.63,.1));
 // Scintillation of existing stars, with two depths of suspended motes.
 vec2 river=p*vec2(3.8,5.7)+w*.83;
 float motes=sparks(p+w*.008,chron,17.)+.38*sparks(p-w*.003,chron,26.);
 float f=haze(river+.23*sin(river.yx*1.41+chron));
 float gas=smoothstep(.28,.88,f)*sky*(1.-pier);
 float thread=.93+.07*cos(a*157.+2.*chron)+.039*sin(a*293.+4.*chron);
 float scatter=gas*(.018+.072*raking+.125*beam*thread)*exp(-.57*radius);

 c+=vec3(.96,.69,.39)*scatter;
 c+=sky*(1.-pier)*gold*(motes*.51+L*L*(.43+.57*sin(p.x*74.+p.y*176.+5.*chron)));
 // Travelling illumination across the raised edges of the monolith.
 float transit=beat(t+y*3.1,14.);
 c+=pier*(vec3(.83,.71,.48)*transit*(L*.64+.014)+gold*L*beat(t+y*3.1+x*2.2+.19,70.)*.47);
 // Low wind crosses the stone in small setbacks, lit from the arms.
 float mist=haze(p*vec2(8.,34.)+vec2(1.5*w.x,.72*w.y)+f*.47);
 c+=gold*dust*smoothstep(.27,.78,mist)*(.057+.13*front+.14*heat);
 c+=gold*rock*(.45*front+.18*heat+.26*beam)*L*(1.-.59*L);
 c+=vec3(.37,.25,.16)*rock*wake*pow(max(0.,L),1.45);
 float stream=sin(5.*chron-41.*l+shiver*.83);
 c+=gold*slab*(.016+.96*L)*(.7*front+.39*wake+.45*front*stream+.38*beat(t-1.51-2.7*l,8.)*shiver);
 c+=vec3(.93,.21,.07)*slab*bell(x/.084)*beat(t-1.12-l*1.35,9.)*(.021+L*.4);

 return min(c,.86)+.14*(1.-exp(-max(vec3(0.),c-.86)*7.14));
}
void main(){
 vec2 p=(map*sheet.xy-vec2(sheet.x*.5,sheet.w))/sheet.z;
 vec2 q=p-vec2(0.,.365);
 float inner=length(q/vec2(.413,.359));
 float casing=1.-smoothstep(.986,1.088,inner);
 float base=(1.-smoothstep(.227,.35,abs(p.x)))*smoothstep(.45,.62,p.y)*(1.-smoothstep(.93,1.,p.y));
 float orrery=1.-smoothstep(.052,.092,length(p-vec2(.37,.135)));
 float inside=max(orrery,max(casing,base));
 vec3 c=vec3(0.);
 if(inside>0.)c=illuminate(p+vec2(.5,0.),textureLod(art,map,baseLod).rgb);
 if(inside<1.)c=mix(atmosphere(p,q),c,inside);
 frag=vec4(c,1.);
}
`
