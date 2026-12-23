// XII · Freefall. Figure-space coordinates directly on the supplied wire drawing.
// Outer contour and the open interval between the legs are traced independently.
const perimeter = new Path2D(`
 M444 312 Q449 313 447 327 L445 347 L439 368 L437 399
 Q447 425 431 431 Q445 452 436 491 Q431 515 438 535 L451 533
 Q456 488 451 455 L460 433 Q439 421 456 398 L459 377 L454 357
 Q449 339 457 325 L457 314 Q458 308 464 314 L470 315 L478 324
 Q487 347 484 389 L486 408 Q507 424 508 465 Q524 499 533 545
 Q536 564 531 579 Q540 622 519 664 L522 700 Q535 712 549 761 L561 783
 L576 765 L628 730 Q643 717 659 694 Q672 678 714 654 L728 641 L744 622
 Q753 602 766 599 L780 581 Q792 568 799 574 L808 562 Q816 554 820 561
 L817 572 L804 597 L798 610 L765 633 Q758 638 751 649 L704 719
 Q694 731 675 742 L639 777 L619 816 Q608 842 590 857
 L561 883 L511 897 L486 908 Q490 934 500 955 L505 981 L498 1006
 Q502 1029 476 1057 Q448 1084 416 1071 Q386 1060 372 1029
 L372 1005 L376 972 Q373 945 391 908 L379 902 L329 889
 L301 868 Q271 849 265 827 L261 797 L235 748 Q213 737 203 727
 Q190 704 175 683 L152 660 L128 651 L118 649 L105 636
 L96 631 Q91 624 102 622 L129 625 L121 612 L110 605 L122 609 L138 621
 L148 620 L140 610 L153 620 Q168 620 175 636 L195 651
 Q241 673 259 697 L275 720 L318 759 L324 772 L339 728
 Q362 693 353 631 L359 592 Q344 557 360 513 L385 457
 Q395 420 411 401 L420 370 L420 341 L423 321 L432 315 L439 316 Z`);
// Each die is registered to the receding tapes. Coordinates on a 24 × 34 em.
const cuts=[
 'M3 16Q3 3 12 3T21 16Q21 31 12 31T3 16M4 25L19 6','M5 10L13 3V31M6 31H21',
 'M3 13A9 9 0 1 1 17 19L4 31H21M4 4H12','M4 3H19L8 16Q21 12 21 24Q21 35 4 30',
 'M15 3L3 24H22M15 14V31','M17 3H5V16Q21 9 21 23Q21 33 4 30',
 'M19 3Q3 5 4 23A8 8 0 1 0 9 16L19 7','M2 4H20L7 31M6 18H19',
 'M19 11A7 7 0 1 1 5 11A7 7 0 1 1 19 11 M20 24A8 7 0 1 1 4 24A8 7 0 1 1 20 24',
 'M5 30Q21 31 20 12A8 8 0 1 0 4 12Q4 22 20 17',
 'M4 3H21V30H4V3L21 30','M19 8Q3 -4 3 20Q3 34 17 29L20 18H10',
 'M3 4L21 30H3L21 4Z','M2 4H22M3 11H21M3 18H21M8 11V29H19V25',
 'M4 30L13 4L20 30M2 22H22','M12 3V32M20 17A8 8 0 1 1 4 17A8 8 0 1 1 20 17',
 // Etched scales and subdivisions
 'M8 3L5 31M18 3L15 31M2 12H22M2 22H22','M3 8H21M3 17H16M3 26H21M11 4V30',
 'M4 4V30M11 4V30M18 4V30M2 20L21 10','M2 5H22M2 29H22M5 11H12M5 17H17M5 23H12M19 9V24',
 'M2 18H22M5 14V22M9 10V26M14 14V22M19 10V26','M4 6H20M4 14H17M4 22H17M4 30H20M15 2L8 33',
 'M3 7H21M3 25H21M5 16H19M7 3V30M17 3V30','M5 3V30M10 3V30M15 3V30M20 3V30',
 // Celestial angles
 'M12 2L21 17L12 31L3 17ZM5 17H20M12 3V30','M3 3L21 17L3 31M4 17H21M4 9L13 17L4 25',
 'M12 3V31M2 17H22M4 6L20 28M4 28L20 6','M3 17L12 3L21 17L12 31ZM6 17L12 11L18 17L12 23Z',
 'M2 12L12 3L22 12M2 22L12 31L22 22M12 5V29M4 17H20','M4 28L20 5M2 10H14M10 23H21M12 3V30',
 'M12 3L22 23H2ZM12 31L2 11H22Z','M21 26L3 17L21 8M3 10V24M2 3H22M2 31H22',
 // Orbital measures
 'M4 23A10 10 0 0 1 20 11A10 10 0 0 1 4 23M4 27L20 7M20 19V28H11',
 'M20 18A8 8 0 1 1 4 18A8 8 0 1 1 20 18M4 18H20M12 3V31',
 'M3 12A9 9 0 0 0 21 12M3 24A9 9 0 0 1 21 24M12 3V31',
 'M4 28Q20 31 20 17Q20 3 4 6Q16 12 4 28ZM3 3L21 31',
 'M2 9H21M4 22Q12 31 20 22M12 3V30M4 15H20',
 'M21 17A9 9 0 1 1 3 17A9 9 0 1 1 21 17M10 17H14M12 3V10M12 24V31',
 'M2 20Q12 7 22 20M2 14Q12 27 22 14M12 3V31M7 7H17',
 'M4 3L20 31M4 31L20 3M5 5H19M5 29H19M4 17H20',
 // Coordinate transforms
 'M5 3H19L12 17L19 30H5M4 17H16','M20 3H4V30H20M4 17H19M19 11V23',
 'M2 24Q6 3 12 15T22 7M3 30L20 25','M3 30L8 5L21 30M7 18H17M15 6L20 12',
 'M12 3V30M3 8Q3 22 12 22T21 8M6 30H18','M4 6Q20 3 20 14Q20 23 7 23M8 3V31M4 29H13',
 'M17 4Q10 2 10 12V23Q10 33 4 30M2 17H21M17 13V21','M3 19Q3 3 12 17T21 15Q21 2 12 17T3 19M3 29L20 6',
 // Star charts
 'M12 2V32M3 6L21 28M3 28L21 6M7 4H17M7 30H17','M4 17L12 9L20 17L12 25ZM12 2V9M12 24V32M2 17H21',
 'M2 17L8 14L12 3L16 14L22 17L16 20L12 31L8 20Z','M2 12H22L12 31Z M4 25L12 3L20 25Z',
 'M4 7H20V26H4ZM8 11H16V22H8ZM12 2V8M12 26V32','M10 3H14V31H10ZM3 9L21 25M3 25L21 9',
 'M3 30L12 3L21 30ZM2 17H22M12 3V31','M3 4H21V30H3ZM3 4L21 30M21 4L3 30',
 // Fine tally groups
 'M6 3L3 31M12 3L9 31M18 3L15 31M2 10H22M2 24H22','M3 11H21M3 17H21M3 23H21M7 4V30M16 4V30',
 'M3 4H21M3 30H21M6 4V30M18 4V30M3 17H21','M3 3V31M8 4V30M14 4V30M20 4V30M2 25L21 9',
 'M3 5H20M3 11H11M3 17H20M3 23H11M3 29H20M17 5V29','M4 4V30M12 4V30M20 4V30M3 9H21M3 24H21',
 'M3 8H21M3 17H21M3 26H21M7 5L5 29M17 5L15 29','M3 3H21M3 31H21M5 6L10 28M10 6L15 28M15 6L20 28'
];
function typeset(){
 let a=document.createElement('canvas');a.width=512;a.height=768;
 let c=a.getContext('2d');c.lineJoin='round';c.lineCap='round';
 cuts.forEach((d,i)=>{
  c.setTransform(2,0,0,2,64*(i%8)+8,96*(i>>3)+14);
  let s=new Path2D(d);
  for(const [w,v] of [[4.7,.08],[2.1,.24],[1.16,1]]){
   c.lineWidth=w;c.strokeStyle='rgba(255,255,255,'+v+')';c.stroke(s);
  }
 });
 return a;
}

function engraving(img){
 const w=img.width,h=img.height,c=document.createElement('canvas');
 c.width=w;c.height=h;
 let cc=c.getContext('2d');cc.clip(perimeter);cc.drawImage(img,0,0);
 const a=cc.getImageData(0,0,w,h).data;
 // Subpixel ridge centres, with gap-free diagonal connectivity. Thin only
 // on the local normal. Preserve the dark centre of each mesh cell.
 const B=new Float32Array(w*h),x0=new Float32Array(w*h),y0=new Float32Array(w*h),out=[],points=[];
 let step=[1,w,w-1,w+1];
 for(let i=0;i<B.length;i++)B[i]=.72*Math.max(a[4*i],a[4*i+1],a[4*i+2])+.28*a[4*i+1];
 for(let y=220;y<1145;y++)for(let x=93;x<820;x++){
  let i=y*w+x,m=B[i];if(m<19)continue;
  let v=0,r=0;
  for(let j of step){
   let b=B[i-j],d=B[i+j];if(m<b||m<=d)continue;
   let k=(2*m-b-d)*(j>w-2&&j!=w?.77:1);
   if(k>v){v=k;r=j}
  }
  if(v<10)continue;
  let offset=(B[i+r]-B[i-r])*.5/(2*m-B[i+r]-B[i-r]);
  x0[i]=x+.5+offset*(r==w?0:r==w-1?-1:1);
  y0[i]=y+.5+offset*(r==1?0:1);
  points.push(i)
 }
 // Follow each wire until a junction or a turn. Longer edges follow
 // shallow arcs, short edges keep the lip and eye intersections registered.
 const used=new Uint8Array(w*h),d=[1,w+1,w,w-1,-1,-w-1,-w,1-w];
 function vertex(s){
  let k=4*s;
  out.push(x0[s],y0[s],a[k]/255,a[k+1]/255,a[k+2]/255);
 }
 function next(i,n){
  let j=i+d[n];
  if(!x0[j]||used[i]&(1<<n))return 0;
  if(n%2&&(x0[i+d[(n+7)%8]]||x0[i+d[(n+1)%8]]))return 0;
  return j;
 }
 for(let i of points)for(let n=0;n<4;n++){
  let j=next(i,n);if(!j)continue;
  let k=i,dir=n;
  for(let l=0;l<5;l++){
   used[k]|=1<<dir;used[j]|=1<<((dir+4)%8);k=j;
   let p=next(k,dir);
   if(!p)break;
   if(l<4)j=p;
  }
  vertex(i);vertex(j)
 }
 return [new Float32Array(out),c]
}
const vertex=`#version 300 es
out vec2 uv;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 uv=vec2(p.x,1.-p.y);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;

const common=`
precision highp float;
uniform float t,px;
uniform vec2 span,center,node;
uniform sampler2D grain,original;
const float T=6.283185307;
const vec3 blue=vec3(.036,.182,1.), ice=vec3(.14,.63,1.), white=vec3(.92,.965,1.);
const vec3 sun=vec3(1.,.58,.16), fire=vec3(1.,.099,.024), ruby=vec3(1.,.021,.068);
const vec2 skull=vec2(438.,978.);
float noise(vec2 x){return textureLod(grain,x/256.,0.).x;}
float fbm(vec2 x){return .55*noise(x)+.26*noise(x*2.17)+.14*noise(x*4.8)+.05*noise(x*12.21);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float cut(float x,float a,float b){return 1.-smoothstep(a,b,x);}
float beat(float x,float n){return exp(n*(cos(x)-1.));}
float wave(vec2 p){
 float d=length(p-node);
 return .84*beat(4.*t-p.y*.012+.011*abs(p.x-438.),14.)+.64*beat(3.*t+d*.013,10.);
}
// Relative depth of the distant frame varies from close to far.
// A dispersive reading of the source spectrum, folded back into white on axis.
vec3 spectrum(float a){
 float nm=clamp(534.+a*142.,399.,684.);
 vec3 response=vec3(bell((nm-612.)/52.)+.36*bell((nm-415.)/27.),
                    bell((nm-542.)/47.)+.09*bell((nm-595.)/43.),
                    bell((nm-462.)/47.)+.5*bell((nm-414.)/30.));
 return mix(response,white,.77*bell(4.8*a)+.075);
}
vec2 apex(){return vec2(452.,min(14.,center.y-.49*span.y));}
`;
const fragment=`#version 300 es
`+common+`
in vec2 uv;
out vec4 frag;
uniform sampler2D digits;
float line(float x,float w){
 float aa=max(.08,.79/px);
 return cut(abs(x),max(0.,w-aa),w+aa)*min(1.,w/aa*1.5);
}
float glint(vec2 p,float l){
 return 1./(1.+dot(p,p)/sq(l))+.32*bell(p.x/l*.16)*bell(1.4*p.y/l);
}
float star(vec2 p,float scale){
 vec2 q=p/scale,i=floor(q);
 vec4 h=textureLod(grain,(i+.5)/256.,0.);
 vec2 d=(fract(q)-h.xy*.81-.094)*scale;
 return pow(h.z,4.)*(.71+.27*cos(h.w*T+2.*t))*glint(d,.83);
}
vec3 galaxy(vec2 p){
 vec2 q=p-apex();
 float v=length(q);
 vec2 a=vec2(q.x*.8, q.y+192.*cos(q.x*.008-1.36)+q.x*.2);
 float h=fbm(a*.005+vec2(.28*sin(t),.23*cos(t)));
 float dust=pow(noise(.663*q),12.);
 float b=bell((a.y-660.+(h-.57)*457.)/266.);
 vec3 c=vec3(.002,.004,.014)+mix(blue,ice,h)*.085*sq(h)+mix(ice,ruby,p.x*.0003+.26)*(h*dust*.51+.39*sq(h))*b*h;
 c+=star(p,32.)*mix(ice,white,h)*1.08+star(p,89.)*vec3(1.,.77,.54)*1.67;
 return c+blue*dust*.11;
}
// The columns contract in perspective and vanish beyond the horizon.
// We sample a continuous logarithmic coordinate, keeping the count of
// receding symbols independent of delta time, aspect and frame pacing.
vec3 frames(vec2 p){
 vec2 q=p-apex();
 float w=abs(q.x), y=max(1.,q.y+112.);
 float speed=t-.18*sin(2.*t);
 float s=log(y/1260.);
 vec3 c=vec3(0.);
 float eps=noise(floor(p)*.77);
 float tide=sin(s*2.+t*2.)*.5+.5;
 for(int j=0;j<2;j++){
  float z=float(j);
  float x=q.x+z*16.;
  float angle=x/y;
  // A folded face of the grid opens at the crown.
  float bend=smoothstep(922.,1298.,p.y)*exp(-abs(angle)*6.);
  float lane=(angle+(z*.016)+sin(3.*angle+.81)*.065*bend)*72.;
  float col=floor(lane);
  vec4 seed=textureLod(grain,(vec2(col,71.+z)+.5)/256.,0.);
  float v=s*(44.+18.*z)+speed/T*(72.+24.*floor(1.+seed.x*2.))+seed.y*17.;
  float row=mod(floor(v),24.);
  float h=fract(v),u=fract(lane);
  vec4 pack=textureLod(grain,(vec2(col+41.*z,row+19.)+.5)/256.,0.);
  float glyph=pack.x<.33?floor(pack.x*30.):10.+floor((pack.x-.33)*80.59);
  vec2 at=vec2(mod(glyph,8.),floor(glyph*.125));
  float L=clamp(log2(3400./max(1.,y*px))+z*.41,-1.,4.8);
  float mark=textureLod(digits,(at+vec2(u,h))*.125,L).a;
  float rail=line((u-.045)*y/72.,.37+.36*seed.r);
  float trace=line((u-.145)*y/72.,.26);
  float crossbar=line((h-.015)*y/44.,.34);
  float interval=fract(h*6.);
  float index=line((interval-.5)*y/264.,.34)*cut(u,.055,.265);
  float scale=line((u-.93)*y/72.,.3)*step(.58,pack.r);
  float starcut=line((abs(u-.54)+abs(h-.58)*1.4-.47)*y/72.,.33)*step(.89,seed.a);
  float jitter=beat(s*6.+t*5.+4.*seed.y,4.);
  float focus=beat(s*4.+t*3.,4.);
  float world=cut(abs(angle),.18,.47);
  float zone=bell((lane-11.1)*.155)+.72*bell((lane+10.3)*.208)+.51*bell((lane-20.5)*.61);
  float hit=pow(seed.g,3.)*.72+.6*zone;
  float k=.25+1.21*zone;
  vec3 light=mix(mix(blue,ice,seed.r),mix(ruby,sun,pack.z*.37),smoothstep(-3.,5.,lane));
  // The same projection carries the rays, inscriptions and dust. Keep the
  // outer rails at their original red and blue endpoints.
  float ray=lane/7.8;
  float aperture=cut(abs(ray),.72,1.26);
  light=mix(light,spectrum(ray),aperture);
  float order=fract(u*3.);
  float fineRay=line((order-.38)*y/216.,.32);
  float coherence=.28+.72*beat(4.*s+t*3.+2.7*seed.z,2.);
  c+=light*aperture*(.17+.42*seed.b+.36*coherence)*(.09+.62*fineRay+rail*.41+mark*.67)*(1.-.78*z);
  c+=white*bell(lane*1.29)*(.12+.44*focus)*(.16+fineRay+mark);
  vec3 type=mix(light,white,.51*pack.y+.2*focus);
  float trans=(1.-.8*z)*world;
  float wr=rail*(.22+seed.r*.59)+trace*.25+crossbar*step(.5,seed.b)*.44+index*.51+scale*.42+starcut*.45;
  c+=trans*k*(light*(wr+.092*bell((u-.15)*3.))*(.6+.55*jitter)+
   type*mark*hit*(.56+.92*pack.a+.78*focus));
  c+=trans*zone*light*(.12+.19*focus)*(.5+.85*eps);
 }
 // Transverse ribs of the moving frame.
 float radial=length(vec2(q.x*.73,y));
 float f=log(radial/1250.)*8.+speed/T*24.;
 float band=mod(floor(f),24.);
 float k=fract(f);
 float hair=line((k-.27)*radial/8.,.54)+.35*line((k-.383)*radial/8.,.33);
 float a=atan(q.x,y);
 float dt=fract(a*83.);
 float g=noise(vec2(floor(a*83.),band));
 float arc=bell((abs(a)-.426)*4.2);
 c+=mix(blue,ice,g)*arc*(hair*(.43+.68*g)+line((dt-.07)*radial/83.,.25)*cut(k,.13,.66)*.32);
 float rayX=q.x/(.111*y+1.);
 c+=spectrum(rayX)*bell(rayX*1.14)*(.07+.13*eps)*(.66+.56*tide);
 c+=mix(blue,ruby,smoothstep(-65.,137.,q.x))*bell(q.x/(.16*y+46.))*(.18+.53*eps)*cut(y,124.,591.);
 c+=white*glint(q,8.2)*.71+ice*bell(q.x/37.)*bell(q.y/80.)*.69;
 return c;
}
void main(){
 vec2 p=(uv-.5)*span+center;
 vec4 anatomy=texture(original,p/vec2(896.,1344.));
 vec3 sky=galaxy(p)+frames(p);
 float d=length(p-skull);
 vec2 q=p-skull;
 float ring=line(d-116.,.59)*.55+line(d-119.,.43)*.2;
 sky+=mix(ice,ruby,smoothstep(-95.,81.,q.x))*ring*cut(-q.y,40.,120.)*(.35+.3*beat(4.*t+atan(q.y,q.x),3.));
 // Underside of the falling lattice curls away behind his head.
 if(q.y>0.){
  float rail=(q.x+34.*sin(q.y*.009+2.*t)*smoothstep(22.,420.,q.y))/(q.y+178.);
  float a=rail*38.,k=fract(a);
  float f=(log(q.y+170.)+.57*sq(rail))*22.+t*48./T;
  float fade=cut(abs(rail),.39,.84)*smoothstep(10.,81.,q.y);
  float strand=line((k-.16)*(q.y+178.)/38.,.51);
  float rib=line((fract(f)-.15)*(q.y+170.)/22.,.64);
  vec3 dye=mix(mix(ice,blue,.63),mix(sun,ruby,.44),noise(vec2(floor(a),57.)));
  dye=mix(dye,spectrum(rail*3.4),.8*cut(abs(rail),.12,.36));
  sky=mix(sky,dye*(strand*.81+rib*.46)+sky*.42,fade);
 }
 vec3 body=anatomy.rgb*(.97+.29*wave(p));
 vec3 c=mix(sky,body,anatomy.a);
 vec2 dp=p-node;
 c+=white*.26*glint(dp,4.)*(.6+.37*sin(3.*t));
 c+=sun*.21*glint(dp-vec2(-3.,71.),1.6);
 frag=vec4(c,1.);
}`;
const wireVS=`#version 300 es
`+common+`
layout(location=0) in vec2 p;
layout(location=1) in vec3 tint;
out vec3 ink;
void main(){
 float arc=length(p-node);
 float peak=beat(.052*arc-8.*t,18.);
 float current=wave(p);
 vec3 light=mix(ice,ruby,smoothstep(-42.,71.,p.x-node.x));
 float visibility=.68+.29*sin(5.*t+.012*p.y);
 ink=(tint*(.41+.73*current)+light*(.08+.31*current+.45*current*peak))*min(1.31,px);
 gl_Position=vec4((p-center)/span*vec2(2.,-2.),0.,1.);
}`;
const wireFS=`#version 300 es
precision highp float;
in vec3 ink;
out vec4 frag;
void main(){frag=vec4(ink,0.);}
`;
const particle=`#version 300 es
`+common+`
layout(location=0)in vec4 g;
out vec3 ink;
void main(){
 float speed=t-.18*sin(2.*t);
 int id=gl_VertexID;
 vec2 p;
 float sz=.88+2.2*pow(g.w,3.);
 if(id<101000){
  // Each seed has a fixed direction in the observer frame.
  float r=fract(g.y-(1.+floor(g.w*2.))*speed/T);
  float z=.018+2.8*pow(r,2.37);
  float theta=(g.x-.5)*2.71;
  float plane=bell(theta*4.);
  p=apex()+1700.*z*vec2(sin(theta),cos(theta));
  float parity=smoothstep(-.23,.19,theta);
  vec3 body=mix(mix(blue,ice,g.w),mix(ruby,sun,g.w),parity);
  body=mix(body,spectrum(theta*9.2),cut(abs(theta),.073,.155));
  ink=body*pow(g.z,4.)*(.35+.81*plane)*smoothstep(0.,.16,r)*cut(r,.77,.995);
  sz*=.57+.78*min(z,1.);
 }else{
  float side=g.x<.5?-1.:1.;
  float u=fract(g.z-t/T*2.);
  // A graded filament core surrounded by a dispersing, much smaller grain.
  float eddy=sin(2.*t+u*12.+g.y*3.1+side);
  float pressure=sin(4.*t+u*21.+4.2*g.w+side*.73);
  float group=floor(g.y*27.);
  float band=sin(group*1.37+2.*t+u*24.);
  float sigma=6.+u*(76.+41.*eddy)+3.4*sin(u*17.+side);
  float soft=pow(abs(g.w-.5)*2.,1.68)*sign(g.w-.5);
  float x=55.+u*1218.;
  float y=6.+u*477.+81.*u*sin(5.9*u+side*2.+t);
  y+=(.3*eddy+.17*pressure+.31*band+1.22*soft)*sigma;
  y+=24.*sin(u*16.+t*2.+side*1.2)*smoothstep(.0,.27,u);
  p=skull+vec2(side*x,y);
  vec3 smoke=mix(vec3(.32,.089,.48),ruby,.41+.45*abs(eddy));
  vec3 silk=mix(smoke,mix(fire,sun,.31+.18*band),.52*pow(g.y,3.));
  float glimmer=beat(t*4.+u*21.+g.y*.8,2.);
  ink=silk*(.174+.153*glimmer+.11*g.y)*cut(u,.21,.84)*smoothstep(0.,.007,u);
  sz=.71+.51*pow(g.w,3.);
  ink*=min(1.,sq(px*sz));
 }
 float mask=textureLod(original,p/vec2(896.,1344.),0.).a;
 ink*=1.-mask;
 gl_PointSize=max(1.,px*sz);
 gl_Position=vec4((p-center)/span*vec2(2.,-2.),0.,1.);
}`;


const sparks=`#version 300 es
precision highp float;
in vec3 ink;
out vec4 frag;
void main(){vec2 v=gl_PointCoord*2.-1.;frag=vec4(ink*(1.-smoothstep(.15,1.08,dot(v,v))),0.);}
`;
export default async function create(){
 const img=new Image();img.src=new URL('./material.webp',import.meta.url);
 await img.decode();
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false});
 if(!gl)throw Error('WebGL 2 is required');
 let field,dust,art,noise,cloud,buff,etch,mesh,ridges;const [lines,body]=engraving(img);let glyphs;
 function program(v,f){
  let p=gl.createProgram();
  for(let [src,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s)
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  return {p,...Object.fromEntries(['span','center','t','px','original','grain','node','digits'].map(k=>[k,gl.getUniformLocation(p,k)]))}
 }
 function setup(){
  let seed=9275;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  field=program(vertex,fragment);etch=program(wireVS,wireFS);dust=program(particle,sparks);
  art=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,art);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,body);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  noise=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,noise);
  const data=Uint8Array.from({length:4*256*256},()=>Math.floor(rng()*256));
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  glyphs=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,glyphs);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,typeset());gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);mesh=gl.createVertexArray();gl.bindVertexArray(mesh);ridges=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,ridges);gl.bufferData(gl.ARRAY_BUFFER,lines,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,20,8);cloud=gl.createVertexArray();gl.bindVertexArray(cloud);buff=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buff);
  gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:4*204000},rng),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null)
 }
 setup();canvas.addEventListener('webglcontextlost',e=>e.preventDefault());canvas.addEventListener('webglcontextrestored',setup);
 function draw(ctx,w,h,t,portrait,travel=0){
  const a=((t%24)+24)%24*Math.PI/12, mat=ctx.getTransform();
  let zoom=Math.min(2380/Math.max(w,h),Math.max(1,mat.a)),W=Math.round(w*zoom),H=Math.round(h*zoom);
  if(W!==canvas.width||H!==canvas.height){canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)}
  const short=Math.min(1,Math.max(0,(.84-w/h)/.45));
  const wide=Math.min(1,Math.max(0,(w/h-.81)/.8)),sy=Math.max(1254-wide*230,799*h/w),sx=sy*w/h,cx=456,cy=681, nx=438,ny=773;
  for(let u of [field,etch,dust]){
   gl.useProgram(u.p);gl.uniform2f(u.span,sx,sy);gl.uniform2f(u.center,cx,cy);gl.uniform1f(u.t,a);gl.uniform2f(u.node,nx,ny);gl.uniform1f(u.px,H/sy);gl.uniform1i(u.grain,1);
   if(u===field){
    gl.disable(gl.BLEND);gl.bindVertexArray(null);gl.uniform1i(u.digits,2);gl.uniform1i(u.original,0);gl.uniform1i(u.grain,1);gl.drawArrays(gl.TRIANGLES,0,3)
   }else if(u===etch){gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(mesh);gl.drawArrays(gl.LINES,0,lines.length/5)}else{
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.bindVertexArray(cloud);gl.uniform1f(u.px,H/sy);gl.drawArrays(gl.POINTS,0,204000)
   }
  }
  ctx.drawImage(canvas,0,0,w,h);
  return {x:w*(.5+(nx-cx)/sx),y:h*(.5+(ny-cy)/sy),pulse:t%6,color:'#ffe6ac'}
 }
 return {draw,lineCount:lines.length/10,dispose(){gl.deleteVertexArray(mesh);gl.deleteProgram(etch.p);gl.deleteBuffer(ridges);
  canvas.removeEventListener('webglcontextrestored',setup);
  gl.deleteTexture(glyphs);gl.deleteTexture(art);gl.deleteTexture(noise);gl.deleteProgram(field.p);gl.deleteProgram(dust.p);
  gl.deleteBuffer(buff);gl.deleteVertexArray(cloud);gl.getExtension('WEBGL_lose_context')?.loseContext()
 }}
}
