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
float core(vec2 p,vec2 a,vec2 b,float start,float end){
 vec2 ab=b-a;
 float u=clamp(dot(p-a,ab)/dot(ab,ab),0.,1.);
 return length(p-a-ab*u)-mix(start,end,u);
}
float protrusion(vec2 p){
 float d=core(p,vec2(369,930),vec2(337,746),76.,30.);
 d=min(d,core(p,vec2(346,778),vec2(291,608),33.,23.));
 d=min(d,core(p,vec2(322,691),vec2(257,662),26.,14.));
 d=min(d,core(p,vec2(391,868),vec2(404,695),26.,14.));
 d=min(d,core(p,vec2(304,864),vec2(259,735),28.,15.));
 return min(d,core(p,vec2(377,941),vec2(443,956),64.,31.));
}
float cradle(vec2 p){
 // Foreground is occluded by the heel of the palm and the curled thumb.
 float x=p.x;
 float edge=1000.-.0047*pow(abs(x-405.),2.)-108.*smoothstep(423.,474.,x);
 return smoothstep(-6.,9.,edge-p.y)*smoothstep(0.,13.,x-174.-.45*(p.y-710.))*(1.-smoothstep(449.,470.,x));
}
vec3 mist(vec2 p,float a){
 vec2 drift=vec2(cos(a),sin(a));
 vec2 coord=p*.019;
 float f=fb(coord*1.3+.27*drift);
 float m=fb(coord*.64+vec2(f*2.,.6)+drift*.19);
 float v=fb(coord*2.2+vec2(-m,m)+drift*.48);
 vec2 offset=vec2(m-.52,f-.54)*95.+(v-.45)*29.;
 float d=protrusion(p+offset*.89);
 float g=exp(-abs(d)*.036), air=1.-smoothstep(-38.,3.,d);
 float y=(1.-smoothstep(635.,988.,p.y));
 float T=pow(max(0.,v+.87*m-.5),2.);
 vec3 cloud=mix(vec3(.008,.04,.11),vec3(.045,.34,.89),T)*(.8+.45*sin(a*2.+coord.y));
 vec3 cliff=mix(vec3(.05,.36,.96),vec3(1.3,.34,.08),clamp(.26+y+1.7*(f-.55),0.,1.));
 vec3 light=cliff*(.06+T*2.8)*g+vec3(1.,.63,.27)*exp(-abs(d)*.31)*(.12+T*2.);
 vec3 volume=cloud*air+.28*vec3(.15,.38,1.)*exp(-abs(d)*.013)*m;
 float fold=fb(vec2((p.x-.14*p.y)*.065,p.y*.008)+offset*.019+drift*.2);
 float lane=smoothstep(.30,.71,fold);
 return (volume*.96+light*.84)*(.48+lane*.8)+vec3(.065,.225,.56)*g*(.36+lane);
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
   vec3 m=mist(p,a);
   L=mix(L,L*0.42,smoothstep(.04,.43,length(m))*palm)+palm*m*(.94+.3*signal);
 }
 L+=glint(h)*(.42+.56*pow(.5+.5*sin(a*2.),6.));
 col=vec4(L,1.);
}`
