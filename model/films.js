// One native player for the active illustrated card. The matching still is
// painted first, so the opening dial never depends on autoplay or buffering.
window.arcanaFilms = (() => {
  const times = new Map();
  let active;
  const refresh = () => document.dispatchEvent(new Event("figure-ready"));
  function stop() {
    if (!active) return;
    const {card, video} = active;
    active = null;
    if (!video) return;
    if (video.readyState) times.set(card, video.currentTime);
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
  }
  function open(card, name) {
    stop();
    const image = new Image();
    const film = active = {card, name, image};
    if(card===4){
      for(const [key,file] of [["tall","vertical"],["wide","west-east"]]){
        const extension=film[key]=new Image();
        extension.onload=extension.onerror=()=>{if(active===film)refresh();};
        extension.src="media/regalia-"+file+".png";
      }
    }
    if(card===5) {
      for(const key of ["tall","wide"]){
        const extension=film[key]=new Image();
        extension.onload=extension.onerror=()=>{if(active===film)refresh()};
        extension.src="media/harmonic-"+key+".png";
      }
    }
    image.onload = refresh;
    image.onerror = () => {
      image.onerror = null;
      image.src = "media/" + (card === 4 ? "regalia" : card === 2 ? "first-light" : "harmonic") + "-study.png";
    };
    image.src = "media/" + name + ".jpg";
    return film;
  }
  function load(film, blocked) {
    const v = film.video = document.createElement("video");
    v.loop = v.muted = v.defaultMuted = v.playsInline = true;
    v.disablePictureInPicture = true;
    v.setAttribute("aria-hidden", "true");
    v.style.cssText = "position:fixed;pointer-events:none;object-fit:contain;opacity:0";
    if(film.card===4) {
      v.style.maskImage=regaliaMatte().url;
      v.style.maskSize="100% 100%";
      v.style.maskRepeat="no-repeat";
    }
    v.preload = "auto";
    v.onloadedmetadata = () => {
      if (active === film && times.has(film.card)) v.currentTime = times.get(film.card) % v.duration;
    };
    v.onloadeddata = v.onseeked = v.onplaying = refresh;
    v.onerror = () => {
      if (active !== film) return;
      v.style.opacity = "0";
      film.failed = true;
      blocked();
      refresh();
    };
    document.getElementById("human").after(v);
    v.src = "media/" + film.name + ".mp4";
  }
  function run(film, playing, blocked) {
    const v = film.video;
    if (!v) return;
    if (playing && film.failed) {
      film.failed = false;
      v.load();
    }
    if (!playing) {
      v.pause();
    } else if (v.paused && !film.pending) {
      film.pending = true;
      v.play().catch(error => {
        if (active === film && !film.failed && error.name === "NotAllowedError") blocked();
      }).finally(() => { film.pending = false; });
    }
  }
  // The circular dial, planet, two seals, stepped base and 4 remain inside
  // the fully opaque core. Follow their contours into the surrounding sky.
  // The still and the native player share the same alpha field.
  let regaliaMask;
  function regaliaMatte() {
    if (regaliaMask) return regaliaMask;
    const layer = document.createElement("canvas");
    const n = layer.width = layer.height = 768;
    const c = layer.getContext("2d"), pix = c.createImageData(n,n);
    const {abs,min,max,sin,sqrt}=Math;
    function smooth(t) { t=min(1,max(0,t));return t*t*(3-2*t); }
    for (let j=0;j<n;j++) {
      const y=(j+.5)/n, lift=(y-.381)/.371;
      for (let i=0;i<n;i++) {
        const u=(i+.5)/n-.5, x=abs(u);
        const w=.009*sin(27*u+21*y)+.004*sin(69*u-55*y)+.002*sin(228*y+129*u);
        const dial=smooth((1.166-sqrt((u/.426)**2+lift*lift)+w)/.16);
        const seals=smooth((.034-sqrt((x-.468)**2+(y-.490)**2))/.017);
        const planet=smooth((.069-sqrt((u-.37)**2+(y-.135)**2))/.028);
        const seat=smooth((.342+.048*sin(13*y+2.2)+w-x)/.055)*smooth((y-.53)/.12);
        const lower=smooth((.982-.058*x+w*.48-y)/.054);
        const numeral=smooth((.066-sqrt(u*u+(y-.94)**2))/.035);
        // The top rim is only 1.9% below the crop. Its blend follows the
        // arch rather than cutting the upright behind it on a straight line.
        const cap=smooth((y-.003-1.03*x*x)/.014);
        const rim=smooth((.497-x)/.014)*smooth((.998-y)/.02);
        const alpha=max(dial*cap,seals,planet,seat*lower,numeral)*rim;
        pix.data[(j*n+i)*4+3]=Math.round(alpha*255);
      }
    }
    c.putImageData(pix,0,0);
    return regaliaMask={layer,url:"url("+layer.toDataURL()+")"};
  }
  function regaliaStill(ctx,image,left,top,size) {
    const layer=document.createElement("canvas");
    const n=layer.width=layer.height=Math.max(1,Math.round(size*ctx.getTransform().a));
    const c=layer.getContext("2d");
    c.drawImage(image,0,0,n,n);
    c.globalCompositeOperation="destination-in";
    c.drawImage(regaliaMatte().layer,0,0,n,n);
    ctx.drawImage(layer,left,top,size,size);
  }

  // Upper portrait stays continuous through the pier and dial. Below the
  // horizon it returns as a fan along the forecourt's perspective, leaving
  // the panorama alone to describe the ridges on both sides.
  function regaliaJoin(film) {
    if(film.join)return film.join;
    const layer=document.createElement("canvas");
    const w=layer.width=809, h=layer.height=1942;
    const c=layer.getContext("2d");
    const mask=c.createImageData(w,h);
    const {sin,min,max,abs}=Math;
    function smooth(t){ t=min(1,max(0,t));return t*t*(3-2*t); }
    for(let j=0;j<h;j++){
      const y=(j-544)/809;
      const ridge=.47-.145*smooth((y-.22)/.50);
      const floor=.306+.177*smooth((y-.922)/.185);
      const edge=ridge+(floor-ridge)*smooth((y-.84)/.052);
      for(let i=0;i<w;i++){
        const u=i/w-.5;
        const wisp=.010*sin(35*u-20*y)+.006*sin(78*u+65*y)+.002*sin(178*u-110*y);
        const a=smooth((edge-abs(u)+wisp)/.143);
        mask.data[(w*j+i)*4+3]=Math.round(255*a);
      }
    }
    c.putImageData(mask,0,0);
    c.globalCompositeOperation="source-in";
    c.drawImage(film.tall,0,0);
    return film.join=layer;
  }

  function regalia(ctx,film,w,h,left,top,size) {
    const {wide,tall}=film, cx=left+size/2;
    const above=top/size, below=(h-top)/size;
    ctx.save();
    ctx.translate(cx,top);
    ctx.scale(size,size);
    ctx.imageSmoothingQuality="high";
    const wings = wide.complete && wide.naturalWidth && w>size+.01;
    if (wings) {
      const span=Math.max(991.5/792,cx/size,(w-cx)/size);
      // Pin the seals to y=.49 and the skyline to .933. The central panel
      // is under the film. Let only the distant foothills change width.
      const knots=[[0,-above],[110,.137],[290,.364],[389,.49],[636,.801],[658,.840],[695,.931],[722,.976],[793,Math.max(1.065,below)]];
      const X=[[0,-span],[525,-.59],[627,-.468],[1361,.468],[1458,.59],[1983,span]];
      for(let i=1;i<knots.length;i++){
        const [sy,y]=knots[i-1], [end,b]=knots[i];
        for(let k=1;k<X.length;k++){
          const [sx,x]=X[k-1], [right,r]=X[k];
          ctx.drawImage(wide,sx,sy,right-sx,end-sy,x,y,r-x+.001,b-y+.001);
        }
      }
    }
    if(tall.complete && tall.naturalWidth){
      const source=wings?regaliaJoin(film):tall;
      const knots=[[0,Math.min(-544/809,-above)],[544,0],[1300,.933],[1942,Math.max(1.726,below)]];
      for(let i=1;i<knots.length;i++){
        const [sy,y]=knots[i-1], [end,b]=knots[i];
        ctx.drawImage(source,0,sy,809,end-sy,-.5,y,1,b-y+.001);
      }
    }
    ctx.restore();
  }

  // V • the original oscillator now runs across the whole 15:8 master.
  // No moving line crosses the composite edge. Blend the still only over
  // empty sky, floor, and the three curving folds below the listeners.
  function harmonicMask(film,landscape) {
    const key=landscape?"wideMask":"tallMask";
    if(film[key])return film[key];
    const canvas=document.createElement("canvas");
    const w=canvas.width=960,h=canvas.height=512;
    const c=canvas.getContext("2d"),d=c.createImageData(w,h);
    const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
    for(let x=0;x<w;x++){
      const u=Math.abs(x+.5-w/2)/h;
      const outer=ease((u-.36)/.079);
      const shoulder=Math.exp(-(((u-.184)/.07)**2));
      const weave=.009*Math.cos(39*u)+.004*Math.sin(101*u);
      const hem=landscape?.985-.111*shoulder-.085*ease((u-.133)/.095)-.154*outer+weave:
        .991-.074*shoulder-.019*outer+weave;
      const fade=landscape?.125-.047*shoulder-.073*outer:.112-.021*shoulder;
      const sky=.025+(.078+weave)*(1-ease((u-.14)/.07))+.04*ease((u-.48)/.25);
      for(let y=0;y<h;y++){
        const v=(y+.5)/h;
        const side=ease((.933-u)/(.086+.22*ease((v-.472)/.155)+.1*(1-ease(v/.244))));
        // The grid outside the listeners belongs to the extended floor.
        const floor=landscape?1-ease((u-.407)/.066)*ease((v-.613)/.065):1;
        d.data[(y*w+x)*4+3]=Math.round(255*side*floor*ease(v/sky)*ease((hem-v)/fade))
      }
    }
    c.putImageData(d,0,0);
    return film[key]={canvas,url:"url("+canvas.toDataURL()+")"};
  }
  function harmonic(ctx,film,w,h,left,top,size,visible) {
    const {wide,tall,video,image}=film;
    const center=left+size/2,above=top/size,below=(h-top)/size;
    const landscape=w>size+.01;
    const mask=harmonicMask(film,landscape);
    const span=Math.max(.94,center/size,(w-center)/size);
    ctx.save();
    ctx.translate(center,top);ctx.scale(size,size);ctx.imageSmoothingQuality="high";
    if(wide.naturalWidth) {
      // Take both sky strips *outside* the printed wave and numeral. No
      // ghost of the stationary signal remains under the moving artwork.
      for(const s of [-1,1]){
        ctx.save();ctx.scale(s,1);
        ctx.drawImage(wide,1570,0,450,492,.31,-above,span-.31,above+.69);
        const atmosphere=ctx.createLinearGradient(.44,0,1.33,0);
        atmosphere.addColorStop(0,"#02030bdc");atmosphere.addColorStop(1,"#02030b32");
        ctx.fillStyle=atmosphere;ctx.fillRect(.31,-above,span-.31,above+.688);
        ctx.restore()
      }
      if(landscape){
        const extent=Math.max(1010/727,span);
        const x=[[0,-extent],[498,-513/727],[1524,513/727],[2021,extent]];
        const y=[[480,.662],[492,.683],[500,.6875],[628,.864],[778,Math.max(1.07,below)]];
        for(let j=1;j<y.length;j++){
          const [sy,z]=y[j-1],[ey,q]=y[j];
          for(let i=1;i<x.length;i++){
            const [sx,u]=x[i-1],[end,v]=x[i];
            ctx.drawImage(wide,sx,sy,end-sx,ey-sy,u,z,v-u+.0015,q-z+.0015)
          }
        }
      }
    }
    if(tall.naturalWidth){
      const bands=[[0,Math.min(-.784,-above)],[609,0],[681,.096]];
      for(let j=1;j<bands.length;j++){
        const [sy,y]=bands[j-1],[end,b]=bands[j];
        const cuts=[[0,-.5],[238,-190/1024],[548,196/1024],[786,.5]];
        for(let i=1;i<cuts.length;i++){
          const [sx,u]=cuts[i-1],[edge,v]=cuts[i];
          ctx.drawImage(tall,sx,sy,edge-sx,end-sy,u,y,v-u+.001,b-y+.0015)
        }
      }
      if(!landscape){
        ctx.drawImage(tall,0,1146,786,252,-.5,.6875,1,.323);
        ctx.drawImage(tall,0,1397,786,604,-.5,1.009,1,Math.max(.76,below-1.009));
      }
    }
    const tint=ctx.createLinearGradient(0,-.34,0,.095);
    tint.addColorStop(0,"#08041800");tint.addColorStop(.79,"#0804183d");tint.addColorStop(1,"#08041800");
    ctx.fillStyle=tint;ctx.fillRect(-190/1024,-.34,386/1024,.435);
    if(video){
      // Keep the original square framing across orientations. Object and
      // mask share the same optical center even with the rail expanded.
      const width=Math.min(size*1.875,2*center,2*(w-center));
      Object.assign(video.style,{
        width:width+"px",left:(ctx.canvas.getBoundingClientRect().left+center-width/2)+"px",
        objectFit:"cover",objectPosition:"center",maskImage:mask.url,
        maskSize:(size*1.875)+"px 100%",maskPosition:"center",maskRepeat:"no-repeat"
      })
    }
    if(!visible){
      const layer=document.createElement("canvas");
      const n=layer.height=Math.max(1,Math.round(ctx.getTransform().a));
      const m=layer.width=Math.round(n*1.875);
      const c=layer.getContext("2d");
      c.drawImage(image,0,0,m,n);c.globalCompositeOperation="destination-in";
      c.drawImage(mask.canvas,0,0,m,n);ctx.drawImage(layer,-.9375,0,1.875,1)
    }
    ctx.restore()
  }

  function draw(ctx, card, w, h, reduced, playing, blocked) {
    const portrait = w < h * .9;
    const name = card === 4 ? "regalia" : card === 5 ? "harmonic-current" : portrait ? "first-light-phone" : "first-light";
    if (reduced && active?.video) stop();
    const film = active?.name === name ? active : open(card, name);
    if (!reduced && !film.video && (playing || times.has(card))) load(film, blocked);
    const {video, image} = film;
    let width, height, top, gutter = 0;
    if (card === 4 || card === 5) {
      // Keep the numeral clear of the interests label and the bottom of the painting
      // clear of the audio controls, even when the spine is collapsed.
      const title = document.querySelector(".chapter");
      const upper = Math.min(h*.23, title.offsetTop + title.offsetHeight + 10);
      const lower = document.getElementById("listening-dock").getBoundingClientRect().top - 12;
      const rail = document.getElementById("arcana");
      if (!rail.hidden) gutter = rail.offsetWidth + 5;
      width = height = Math.max(1, Math.min(w-gutter, lower - upper));
      top = Math.max(upper, Math.min((h-height)/2, lower-height));
    } else {
      const ratio = portrait ? 840/1820 : 16/9;
      width = Math.min(w, h*ratio);
      height = width/ratio;
      top = (h-height)/2;
    }
    const left = Math.max(gutter, (w-width)/2);
    const ready = video && !film.failed && video.readyState >= 2 && !video.seeking;
    if (video) {
      Object.assign(video.style, {
        width: width+"px", height: height+"px", top: top+"px",
        left: (ctx.canvas.getBoundingClientRect().left+left)+"px"
      });
      if (ready) video.style.opacity = "1";
      run(film, playing, blocked);
    }
    if(card===4){
      const visible=video?.style.opacity==="1";
      if(!visible && !(image.complete && image.naturalWidth))return false;
      regalia(ctx,film,w,h,left,top,width);
      if(!visible)regaliaStill(ctx,image,left,top,width);
      return true;
    }
    if(card===5){
      const visible=video?.style.opacity==="1";
      if(!visible && !(image.complete && image.naturalWidth))return false;
      harmonic(ctx,film,w,h,left,top,width,visible);
      return true;
    }
    if (image.complete && image.naturalWidth) {
      const scale = Math.min(width/image.naturalWidth, height/image.naturalHeight);
      const iw = image.naturalWidth * scale, ih = image.naturalHeight * scale;
      ctx.drawImage(image, left+(width-iw)/2, top+(height-ih)/2, iw, ih);
    } else if (!ready) return false;
    return true;
  }
  function sync(playing, blocked) {
    if (active) run(active, playing, blocked);
  }
  function seek(seconds) {
    if (!active) return;
    times.set(active.card, seconds);
    if (active.video?.readyState) active.video.currentTime = seconds;
  }
  new ResizeObserver(() => { if (active?.card === 4 || active?.card === 5) refresh(); }).observe(document.getElementById("arcana"));
  return {draw, stop, sync, seek};
})();
document.dispatchEvent(new Event("figure-ready"));
