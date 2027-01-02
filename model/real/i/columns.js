// Coverage follows the supplied artwork. R/G/B are coverage at three radii
// in the artwork's coordinates. A scalar silhouette would lose dust and folds.
let cached
export function matte(){
 if(cached)return cached
 const c=document.createElement('canvas')
 c.width=896;c.height=1344
 const g=c.getContext('2d',{alpha:false})
 const boundary=new Path2D([
  // Upper hand. The thumb has an independent pad and a notch at the pinch.
  'M237 102 Q211 116 219 141 Q225 156 244 170 Q256 176 276 183 Q309 204 325 196 Q329 194 332 191',
  'Q329 209 360 226 Q395 239 401 254 L415 277 Q387 296 326 330 Q313 342 298 372 Q293 384 272 401 Q258 423 286 431',
  'Q314 440 338 412 L366 387 L374 375 Q390 378 423 362 Q442 349 452 354 C451 393 454 428 468 449 Q463 475 471 500 Q434 489 418 481',
  'C399 463 350 445 323 451 Q279 457 275 490 Q274 509 293 514 Q308 528 329 533 Q359 558 381 564 Q437 576 444 590 Q452 601 475 609',
  'C485 636 543 700 583 707 Q598 748 580 815 L790 844 L745 616 Q711 500 679 396 C662 298 664 313 594 298 C559 280 529 235 513 216',
  'L465 174 Q458 168 428 165 Q404 160 366 145 Q361 119 348 134 L317 128 Q290 127 271 115 Z',
  // Receiving palm. Keep the fingertips separate and let the wrist open out.
  'M78 650 Q86 636 107 637 L107 626 C123 605 144 606 157 627 Q171 646 174 688 L228 812 Q280 680 301 684 Q339 688 314 757',
  'L362 770 L473 782 Q505 744 531 765 Q538 772 536 814 C551 841 565 885 563 929 Q570 985 586 1056 L704 1344 L416 1344',
  'Q372 1238 244 1117 Q193 1077 190 1028 Q171 976 143 898 L141 880 Q121 866 123 804 Q112 744 118 740 L103 705 L101 696 Q77 664 78 650 Z'
 ].join(' '))
 g.globalCompositeOperation='lighter'
 for(const [color,radius] of [['#f00',.95],['#0f0',5],['#00f',15]]){
   g.fillStyle=color;g.filter='blur('+radius+'px)';g.fill(boundary)
 }
 return cached=c
}

export const dust=`
uniform sampler2D silhouette;
float gauss(float x){return exp(-x*x);}
float cradle(vec2 p){
 // Foreground is occluded by the heel of the palm and the curled thumb.
 float x=p.x;
 float edge=1000.-.0047*pow(abs(x-405.),2.)-108.*smoothstep(423.,474.,x);
 return smoothstep(-6.,9.,edge-p.y)*smoothstep(0.,13.,x-174.-.45*(p.y-710.))*(1.-smoothstep(449.,470.,x));
}
// STScI M16 shape + Astro-Sim gas. Distances in authored card space.
uniform highp sampler3D pillars,turbulence;
const int M16_STEPS=84;
float gas3(vec3 q){return textureLod(turbulence,q,0.).r;}
vec4 mist(vec2 p,float a){
 float rise=(955.-p.y)/385.;
 float y=(p.y-575.)/1.83;
 float x=(p.x-374.+.315*(871.-p.y))*.59;
 float windowX=1.-smoothstep(76.,95.,abs(x));
 float windowY=smoothstep(0.,25.,y)*(1.-smoothstep(181.,231.,y));
 float clip=windowX*windowY;
 if(clip<.001)return vec4(0.);
 float yaw=.327*sin(a-.44)+.047*sin(2.*a+.5)+.082;
 float c=cos(yaw),s=sin(yaw);
 vec2 phase=vec2(cos(a),sin(a));
 float z0=texelFetch(noiseTex,ivec2(gl_FragCoord.xy)&ivec2(255),0).r;
 float ds=196./float(M16_STEPS);
 float trans=1.;
 vec3 sum=vec3(0.);
 // Tilt and turn the ray, keeping the evaporating tips attached to their cloud.
 vec3 wake=vec3(.035*phase, .042*sin(a+.9));
 vec3 ray=vec3(-s,.047*cos(a),c);
 vec3 start=vec3(96.+x*c,y,80.+x*s);
 float pulse=pow(.5+.5*sin(2.*a-.0048*length(p-vec2(296.,441.))),3.);
 for(int j=0;j<M16_STEPS;j++){
   float z=98.-(float(j)+z0)*ds;
   vec3 r=start+ray*z;
   vec3 uv=r/vec3(192.,240.,160.);
   if(any(lessThan(uv,vec3(.001)))||any(greaterThan(uv,vec3(.999))))continue;
   vec2 shell=textureLod(pillars,uv,0.).rg;
   if(shell.x<.002)continue;
   vec3 q=r*vec3(.034,.016,.025);
   float eddy=gas3(q+wake);
   float folds=gas3(2.84*q+vec3(.17,eddy*.12,.13)-wake*.67);
   float cuts=gas3(7.9*q+vec3(eddy*.25,.36,folds*.19)+wake*.56);
   float grain=(eddy-.38)*6.2+(folds-.38)*2.6+(cuts-.38)*1.35;
   float d=(.502-shell.x)*31.9+grain;
   float rim=exp(-abs(d)*.76);
   float facing=shell.y;
   float gas=smoothstep(-1.8,3.6,-d);
   float veil=exp(-abs(d)*.25);
   float mass=gas*(.53+eddy*.78);
   float haze=veil*(.18+folds*folds);
   float k=mass*.295+haze*.078;
   float absorb=exp(-k*ds);
   vec3 cold=vec3(.042,.245,1.);
   vec3 amber=vec3(1.,.365,.115);
   float heat=smoothstep(.18,.93,rise+.34*(facing-.4)+.29*(eddy-.45));
   vec3 color=mix(cold,amber,heat);
   float shine=(.25+facing*.98)*(.80+pulse*.45);
   vec3 filament=color*(.149*veil+rim*1.30)+vec3(.68,.82,1.)*.20*rim*rim;
   vec3 lit=filament*shine*(.235+folds+cuts*cuts)*(.36+eddy);
   vec3 dark=mix(vec3(.008,.014,.052),color*.16,facing)*(.31+folds*.76);
   sum+=trans*(mass*dark*.14+lit*.66)*ds;
   trans*=absorb;
   if(trans<.015)break;
 }
 return vec4(1.-exp(-sum*1.76),1.-trans)*clip;
}




vec3 glint(vec2 d){
 float r=length(d);
 return vec3(.20,.56,1.)*(2.7*exp(-r*.041)+.31*exp(-r*.010))+
 vec3(.73,.91,1.)*(exp(-abs(d.y)*1.65-abs(d.x)*.013)+exp(-abs(d.x)*1.35-abs(d.y)*.035));
}
#ifdef RESOLVED
uniform sampler2D disc;
#endif
void main(){
 vec2 p=(vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)-res*.5)*span/res.y+vec2(448.,670.);
 float a=6.28318530718*t/24.;
 vec2 h=p-vec2(296,441);
#ifdef RESOLVED
 vec3 L=texture(disc,gl_FragCoord.xy/res).rgb;
#else
 vec3 L=hole(p,a);
#endif
 vec2 uv=clamp(p/vec2(896.,1344.),vec2(.001),vec2(.999));
 float within=1.-smoothstep(371.,446.,abs(p.x-448.));
 vec3 mask=texture(silhouette,uv).rgb;
 float bank=4.*mask.g*(1.-mask.g);
 float scatter=4.*mask.b*(1.-mask.b);
 vec2 spin=vec2(cos(a),sin(a));
 float flicker=n(p*.32+.7*spin);
 float grain=n(p*.79+spin*.39);
 // Vary the edge by less than a texel around opaque fingers. Where the
 // surface disperses into particles the same light penetrates much deeper.
 float wing=smoothstep(540.,800.,p.y)*smoothstep(485.,726.,p.x)+smoothstep(840.,1110.,p.y);
 float breakup=clamp(.12+.35*wing+.18*flicker,.08,.8);
 float skin=mix(mask.r,mask.g,breakup)*within*(1.-smoothstep(1070.,1297.,p.y));
 skin=clamp(skin+bank*(.09+.17*wing)*(grain-.5),0.,1.);
 float signal=pow(.5+.5*cos(a*2.-.012*length(h)),5.);
 // Ink rigid edges from the supplied anatomy. Recalculate stellar light and
 // granular scattering on the surface with a different phase from the gas.
 vec3 ink=texture(art,uv).rgb;
 float fade=within*smoothstep(20.,88.,p.y)*(1.-smoothstep(1090.,1340.,p.y));
 vec2 velocity=vec2(sin(a+p.y*.013),cos(a*2.+p.x*.027));
 float gran=n(p*.42+velocity*.81);
 float starlight=.84+.20*signal+.56*signal*exp(-length(h)*.006)+(.6*gran-.29)*smoothstep(.17,.9,ink.b);
 float palm=cradle(p)*smoothstep(527.,618.,p.y);
 // Preserve fractional coverage through the fine edge. The artwork carries
 // luminous wisps well beyond the fingers, so dissolve the wrist masks there.
 float cuff=smoothstep(505.,808.,p.x)*smoothstep(500.,783.,p.y);
 // Dissolve each wrist continuously through the field of particles.
 float upper=smoothstep(558.,603.,p.x)*smoothstep(636.,786.,p.y);
 float lower=smoothstep(913.,1174.,p.y);
 float dustEdge=1.-.70*smoothstep(815.,987.,p.y)*smoothstep(460.,548.,p.x);
 vec3 incident=L;
 float solid=skin*(1.-max(cuff,upper))*(1.-lower)*dustEdge;
 L*=1.-.993*solid;
 // Oblique, colored light penetrates the thin rim. The effect draws from
 // the live disk so its hue follows the exact flow behind each finger.
 float facing=.28+.72*smoothstep(.04,.68,incident.r+.65*incident.b);
 float beads=smoothstep(.77,.99,grain)*smoothstep(.51,.9,flicker);
 float fibers=smoothstep(.36,.89,n(p*.086+.7*spin));
 vec3 grains=mix(vec3(.07,.47,1.),vec3(1.,.58,.31),smoothstep(.73,.96,n(p*.17)));
 L+=incident*(.13*bank+.128*scatter)*solid*(.64+fibers);
 L+=grains*beads*scatter*fade*(.29+.43*wing+.50*facing)*(.22+.78*fibers);
 L+=vec3(.11,.41,.85)*(.036*scatter+.047*bank)*fade*(.52+fibers)*(.38+facing);
 float seed=n(p*.115+vec2(.37*spin.y,.21*spin.x));
 float scatterLight=pow(smoothstep(.34,.93,seed)*smoothstep(.39,.90,grain),2.);
 vec3 prism=mix(grains,incident,.37);
 L+=prism*scatterLight*(.63*bank+.48*scatter)*fade*(.52+.75*facing);
 L+=ink*fade*starlight*(1.-.80*palm);
 if(p.x>112.&&p.x<503.&&p.y>476.&&p.y<1022.){
   vec4 m=mist(p,a);
   L=L*(1.-m.a*palm)+palm*m.rgb;
 }
 L+=glint(h)*(.42+.56*pow(.5+.5*sin(a*2.),6.));
 col=vec4(L,1.);
}`
