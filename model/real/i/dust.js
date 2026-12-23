// Coordinates of the bowl inside the bent digits, in concept-art space.
export function matte(){
 const c=document.createElement('canvas')
 c.width=896;c.height=1344
 const g=c.getContext('2d')
 const path=new Path2D('M235 102 C210 111 211 145 244 168 L324 198 Q389 238 418 272 L321 330 Q299 352 266 413 Q272 438 308 428 Q358 414 378 372 L451 350 Q455 422 467 449 L472 500 Q429 487 402 467 Q324 432 282 463 Q255 496 321 535 Q353 565 430 579 L483 611 Q536 689 609 703 Q602 736 601 774 L732 831 Q769 736 740 619 L682 400 C670 318 660 312 628 304 L593 298 L458 172 Q408 159 235 102 Z M80 652 C82 639 96 637 111 644 C103 615 132 606 147 618 C168 629 167 659 170 688 L212 771 L273 706 Q309 656 325 704 L313 761 L365 775 L467 808 C473 781 489 760 510 760 C531 760 532 772 532 795 C533 828 557 854 552 946 Q596 1001 584 1073 L679 1344 L301 1344 L218 1104 C183 1056 185 973 154 929 Q142 890 129 854 L119 752 Q116 726 103 708 L102 688 Z')
 g.fillStyle='#fff';g.filter='blur(3.5px)';g.fill(path)
 return c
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
 float skin=smoothstep(.46,.97,texture(silhouette,uv).a)*within*(1.-smoothstep(1070.,1297.,p.y));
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
 L*=1.-.989*skin*(1.-max(cuff,upper))*(1.-lower)*dustEdge;
 L+=ink*fade*starlight*(1.-.80*palm);
 if(p.x>112.&&p.x<503.&&p.y>476.&&p.y<1022.){
   vec3 m=mist(p,a);
   L=mix(L,L*0.42,smoothstep(.04,.43,length(m))*palm)+palm*m*(.94+.3*signal);
 }
 L+=glint(h)*(.42+.56*pow(.5+.5*sin(a*2.),6.));
 col=vec4(L,1.);
}`
