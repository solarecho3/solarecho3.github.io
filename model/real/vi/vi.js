// Counterweave • VI. Native artwork coordinates, no framebuffer feedback or time-dependent random calls.
const {cos,sin,PI,pow,exp,abs,min,max,sqrt}=Math,TAU=PI*2;
function ramp(x){x=min(1,max(0,x));return x*x*(3-2*x)}
function layer(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')}
function halo(rgb){
 let c=layer(128,128),g=c.createRadialGradient(64,64,0,64,64,64);
 for(let [r,a] of [[0,1],[.025,.94],[.07,.56],[.2,.22],[.45,.07],[1,0]])g.addColorStop(r,'rgba('+rgb+','+a+')');
 c.fillStyle=g;c.fillRect(0,0,128,128);return c.canvas
}
const palette=['#5eaaff','#ff9151','#ff3754','#fff2a3','#d9f8ff'];
function stroke(c,color,a,w){c.strokeStyle=color;c.globalAlpha=a;c.lineWidth=w;c.stroke()}
function spark(c,x,y,r,color,a){c.globalAlpha=min(a,1);c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function glow(c,x,y,r,img,a){if(a<.01)return;c.globalAlpha=min(a,1);c.drawImage(img,x-r,y-r,r*2,r*2)}
function light(c,x,y,r,g,a,s){
 glow(c,x,y,r*14,g,a*.65);spark(c,x,y,r,'#fffcea',a);
 if(s){c.beginPath();c.moveTo(x-r*7,y);c.lineTo(x+r*7,y);c.moveTo(x,y-r*5);c.lineTo(x,y+r*5);stroke(c,'#fffbe8',a*.65,.53)}
}
export default async function create(){
 let seed=263721;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const rnd=()=>random()-.5,gauss=()=>rnd()+rnd()+rnd()+rnd();
 const g=['32,104,255','255,126,32','255,37,57','255,201,90','124,213,255'].map(halo);
 let plate=layer(896,1344),img=new Image;
 img.src=new URL('./pair.png',import.meta.url);
 await img.decode();plate.drawImage(img,0,0);img=null;
 // Feather by distance to the outer loom, keep the native colour and every thread at the centre.
 const pixels=plate.getImageData(0,0,896,1344),d=pixels.data,facets=[];
 for(let y=0;y<1344;y++)for(let x=0;x<896;x++){
   let i=(y*896+x)*4,b=d[i+2],r=d[i],m=max(b,r),a=ramp((x+2)/149)*ramp((896-x)/165)*ramp(y/58);
   if(x>=430&&x<452&&y>=640&&y<658)a*=ramp(Math.hypot(x-442,y-650)/9);
   d[i+3]=255*a;
   if(a>.5&&m>158&&random()<.015)facets.push([x,y,b>r?0:r>d[i+1]*1.8?2:3,random()*TAU,random()]);
 }
 plate.putImageData(pixels,0,0);
 const sky=layer(3296,2400),stars=[];
 sky.translate(1200,1040);sky.fillStyle='#010207';sky.fillRect(-1200,-1040,3296,2400);sky.globalCompositeOperation='lighter';
 // Each side has its own tilted river of distant clusters. Keep the interstice dark.
 for(let side of [-1,1]){
   for(let i=0;i<58;i++){
     let u=random(),x=458+side*(330+u*1140),y=side<0?100+u*930+110*sin(u*7):840-u*900+80*cos(u*8);
     y+=gauss()*108;
     let col=side<0?0:random()<.25?2:1;
     glow(sky,x,y,150+random()*155,g[col],.084);
     for(let j=0;j<230;j++){
       let ox=gauss()*110,oy=gauss()*68-side*ox*.63;
       spark(sky,x+ox,y+oy,.18+random()*.56,palette[random()<.47?col:4],random()*.5);
     }
   }
 }
 for(let i=0;i<52500;i++){
   let x=random()*3296-1200,y=random()*2400-1040;
   if(x>350&&x<565&&y>270&&y<860)continue;
   let z=random()**12,k=random()<.54?4:random()<.7?0:3;
   spark(sky,x,y,.26+.63*z,palette[k],.08+random()*.38);
   if(z>.94)stars.push([x,y,k,random()*TAU,random()**4]);
 }
 // The portrait opens upward into a diffuse interstellar cloud; use a separate seed.
 const nextSeed=seed;
 for(let j=0;j<42;j++){
   let x=rnd()*1560+460,y=-210+99*sin(x*.004)+gauss()*39;
   glow(sky,x,y,105+random()*120,g[random()<.83?0:1],.078);
   for(let k=0;k<360;k++){
     let xx=x+gauss()*89,yy=y+gauss()*74;
     spark(sky,xx,yy,.25+random()*.46,palette[random()<.65?0:4],random()*.53)
   }
 }
 seed=nextSeed;
 // Blue coordinate surface — progressively unbind the lattice towards the deep sky.
 function point(u,v,p){
   let f=sin(PI*u),a=PI*v;
   return [133-u*1390-282*f*sin(a)+32*sin(a*3+u*8)*f,
     58+1050*v+u*(335-430*v)+f*(194*sin(5*u+v*3+p*.16)-251*cos(a)+83*cos(8*v+4*u))+
     58*sin(14*u+a*2+p*.26)*f]
 }
 const grid=layer(1470,1940);
 grid.translate(1310,610);grid.globalCompositeOperation='lighter';
 for(let j=0;j<=69;j++){
   grid.beginPath();
   for(let i=0;i<=155;i++)grid.lineTo(...point(i/155,j/69,0));
   stroke(grid,palette[j%19===0?2:0],.17+random()*.34,.35+random()*.68)
 }
 for(let i=1;i<=75;i++){
   grid.beginPath();for(let j=0;j<=116;j++)grid.lineTo(...point(i/75,j/116,0));
   stroke(grid,'#227dff',.15+random()*.34,.68);
 }
 for(let i=0;i<80;i++){
   let u=random()*.8,v=random()*.87;grid.beginPath();
   for(let j=0;j<6;j++){
    let [x,y]=point(u,v,0);grid.lineTo(x,y);stars.push([x,y,random()<.3?3:4,random()*TAU,random()]);u+=random()*.05;v+=rnd()*.105
   }stroke(grid,'#ed3059',.39,.72)
 }
 const fade=grid.createLinearGradient(-1100,0,138,0);
 for(let [r,a] of [[0,0],[.35,.18],[.75,.55],[.9,1],[1,0]])fade.addColorStop(r,'rgba(0,0,0,'+a+')');
 grid.globalCompositeOperation='destination-in';grid.globalAlpha=1;grid.fillStyle=fade;grid.fillRect(-1310,-610,1470,1940);
 sky.globalAlpha=1;sky.drawImage(grid.canvas,-1310,-610);
 // Bundles become independent copper capillaries as they leave the brow, cheek and neck.
 const roots=[[608,310,-.92],[616,304,-.55],[639,300,-.4],[629,314,-.22],[620,449,.54],[618,467,.73],[611,478,.77],[600,503,.42],[586,519,.37],[577,533,.25],[566,544,.22],[555,561,.34],[551,576,.56],[565,591,.75],[574,615,1.02],[568,639,1.36],[556,704,1.7],[699,835,1.4],[740,970,1.1],[741,1092,.75]];
 const silks=[];
 for(let [x,y,s] of roots){
   let w=1560+random()*280,a=random()*TAU,l=rnd()*300,angle=s*.88+rnd()*.13;
   for(let j=0;j<8;j++){
    let k=j===0?3:random()<.28?0:random()<.45?2:1;
    silks.push({x,y,w,a,k,l,z:random()*TAU,r:j?random()*.5+.23:1.08,d:rnd()*85,m:angle+rnd()*.32,phase:random()})
   }
 }
 function silk(o,u,t){
   let {x,y,w,a,l,z,d,m}=o,dist=w*u,free=ramp(dist/425),coil=sin(u*11+a+.45*sin(t))+sin(u*21+z+t)*.16;
   return [x+dist+free*(58*sin(a+10*u+t)+d*sin(12*u+z)),y+dist*m*.89+free*(l*coil+d*sin(15*u+t+z)+61*sin(7*u+t+a))]
 }
 // Six corresponding stellar arrangements. Each pair shares a phase, local material differs.
 const sets=[
 [272,427,691,581,1.02,0],[186,212,731,305,1.1,1.13],[335,543,601,611,.75,2.61],
 [283,709,624,796,1.05,4.12],[179,841,753,939,.82,5.39],[316,266,657,361,.67,3.52]];
 const pairs=sets.map(([x,y,X,Y,size,p])=>{
   let path=[[0,0]],u=0,v=0;
   for(let i=0;i<8;i++){u+=rnd()*54;v+=rnd()*52;u=min(64,max(-65,u));v=min(53,max(-57,v));path.push([u,v])}
   return {x,y,X,Y,size,p,path}
 });
 function draw(c,w,h,t,portrait){
   const phase=((t%24)+24)%24*TAU/24;
   let sc=max(w/3050,h/2260,min(w/748,h/1035)),bottom=min(1343,500+h/sc*.516);
   c.save();c.globalAlpha=1;c.globalCompositeOperation='source-over';
   c.fillStyle='#010207';c.fillRect(0,0,w,h);c.translate(w*.5-462*sc,h-bottom*sc);c.scale(sc,sc);
   c.drawImage(sky.canvas,-1200,-1040);c.globalCompositeOperation='lighter';
   for(let [x,y,k,q,r] of stars){
     let m=.5+.5*cos(phase*3+q);
     if(x<450-w/sc*.55||x>465+w/sc*.55||y<bottom-h/sc-20||y>bottom)continue;
     light(c,x,y,.38+1.06*r,g[k],.26+.67*m,r>.83)
   }
   c.globalCompositeOperation='source-over';c.globalAlpha=1;c.drawImage(plate.canvas,0,0);
   c.globalCompositeOperation='lighter';
   for(let j=0;j<22;j++){
    let v=(j+.3)/22;c.beginPath();
    for(let i=0;i<96;i++)c.lineTo(...point(i/96,v,sin(phase+j*.12)));
    stroke(c,'#147fff',.17+.1*sin(phase*2+j),.73);
    for(let i=0;i<4;i++){
     let u=(i*.25+j*.213+phase/TAU)%1,[x,y]=point(u,v,sin(phase+j*.12));
     light(c,x,y,1.17,g[0],.89*sin(PI*u)**2,false)
    }
   }
   for(let o of silks){
     c.beginPath();
     for(let i=0;i<=92;i++)c.lineTo(...silk(o,i/92,phase));
     stroke(c,palette[o.k],o.r>.98?.63:.26+.15*cos(o.z+phase*2),o.r);
     for(let j=0;j<7;j++){
       let u=(o.phase+j*.142857+phase/TAU)%1,[x,y]=silk(o,u,phase);
       if(x>470+w/sc*.52)continue;
       let a=ramp(u/.066)*ramp((1-u)/.15);
       if(o.r>1)light(c,x,y,1.25,g[o.k],a,j===2);
       else spark(c,x,y,.74,palette[o.k],a*.86)
     }
   }
   for(let [x,y,k,p,s] of facets){
    let a=(.5+.5*cos(y*.019+abs(x-464)*.016-phase*3))**4*(.5+.5*sin(p+4*phase))**4;
    if(a<.07)continue;glow(c,x,y,8+s*13,g[k],a*.81);spark(c,x,y,.34+s*.64,palette[k],a)
   }
   for(let {x,y,X,Y,path,p,size} of pairs){
     let intensity=(.5+.5*cos(phase*2+p))**7;
     for(let side of [1,-1]){
       let cx=side===1?x:X,cy=side===1?y:Y,k=side===1?4:3;
       glow(c,cx,cy,93,g[k],intensity*.29);
       c.beginPath();for(let [u,v] of path)c.lineTo(cx+u*size*side,cy+v*size);
       stroke(c,palette[k],intensity*.88,.82);
       path.forEach(([u,v],j)=>{
        let r=.78+1.18*(.5+.5*cos(phase*3+j+p)),a=intensity*(.71+.29*sin(phase*4+j));
        light(c,cx+u*size*side,cy+v*size,r,g[k],a,j%3===0);
       })
     }
   }
      // Simultaneous caustics over the two countenances.
   for(let j=0;j<3;j++){
     let p=phase*2+j*TAU/3,q=(.5+.5*cos(p))**3;
     glow(c,286+38*sin(p),409+j*102,121,g[0],.37*q);
     glow(c,679-38*sin(p),489+j*84,127,g[1],.35*q)
   }
   let beat=(.5+.5*cos(phase*2))**4;
   for(let [x,y,k] of [[341,339,4],[598,445,3]]){
    glow(c,x,y,82,g[k],.18+beat*.34);light(c,x,y,1.36+beat*1.32,g[k],.7+.3*beat,true)
   }
   c.restore()
   return {x:w*.5+(341-462)*sc,y:h+(339-bottom)*sc,pulse:(t+9)%12,color:'#95daff'}
 }
 return {draw,dispose(){plate.canvas.width=sky.canvas.width=grid.canvas.width=0}}
}
