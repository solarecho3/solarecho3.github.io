// The clock belongs to the card, not the viewport. Rotating only changes layout.
window.arcanaDrawings=(()=>{
  const cards={
    1:['i',24,'umbra'],
    2:['parallax',24,'jetstream'],
    4:['iv',24,'regalia'],
    5:['v',12,'harmonic'],
    6:['vi',24,'filigree'],
    7:['vii',24,'crystallize'],
    8:['viii',24,'counterorbit'],
    9:['ix',24,'vault'],
    10:['x',24,'meridian'],
    11:['xi',24,'carmine-return'],
    12:['xii',24,'restframe','webp'],
    13:['xiii',24,'imprint'],
    14:['xiv',24,'temperance','webp'],
    15:['xv',24,'meniscus','webp'],
    16:['xvi',48,'vertex'],
    18:['xviii',86400,'borealis'],
    19:['xix',86400,'convection','webp'],
    20:['xx',86400,'undertone','webp'],
    21:['xxi',24,'return']
  };
  const times=new Map();
  const loader=new URL(document.currentScript.src);
  const modes=matchMedia('(prefers-reduced-motion: reduce)');
  const refresh=()=>document.dispatchEvent(new Event('figure-ready'));
  let active=null;
  const phase=state=>(state.start==null?state.t:state.t+(performance.now()-state.start)*.001)%state.length;
  function setClock(state,playing){
    if(!playing && state.start!=null){state.t=phase(state);state.start=null;}
    else if(playing && state.start==null && state.scene)state.start=performance.now();
    if(!playing){clearTimeout(state.timer);state.timer=null;}
  }
  function stop(){
    if(!active)return;
    const old=active;active=null;
    setClock(old,false);
    times.set(old.card,old.t);
    old.scene?.dispose?.();
  }
  function fail(state,error){
    if(state!==active)return;
    console.error('Arcana drawing '+state.card,error);
    setClock(state,false);
    state.scene?.dispose?.();state.scene=null;
    const fallback=state.fallback=new Image();
    fallback.onload=refresh;
    fallback.src='media/'+cards[state.card][2]+'-study.'+(cards[state.card][3]||'png');
  }
  function open(card){
    stop();
    const [id,length]=cards[card];
    const state=active={card,length,t:times.get(card)??0,start:null};
    const moduleURL=new URL(id+'/'+id+'.js',loader);
    moduleURL.search=[2,10,11,12,13,14,15,16,18,19,20,21].includes(card)?loader.search:card===6?'?v=filigree-1':card===9?'?v=vault-sky-2':[4,5].includes(card)?'?v=tidy24':card===1?'?v=penumbra-1':card===7?'?v=compact48':'?v=pair-1';
    import(moduleURL).then(async mod=>{
      if(state!==active)return;
      const scene=await mod.default();
      if(state!==active){scene.dispose?.();return;}
      state.scene=scene;
      refresh();
    }).catch(error=>fail(state,error));
    return state;
  }
  function sync(playing){
    if(active)setClock(active,playing&&!document.hidden&&!modes.matches);
  }
  function draw(ctx,card,w,h,reduced,playing,travel=0){
    const state=active?.card===card?active:open(card);
    if(state.fallback?.naturalWidth){
      if(card===2){
        const img=state.fallback,k=Math.max(w/img.naturalWidth,h/img.naturalHeight);
        const dw=img.naturalWidth*k,dh=img.naturalHeight*k;
        ctx.drawImage(img,(w-dw)*.706,(h-dh)*.445,dw,dh);
        return true;
      }
      const s=Math.min(w,h);
      ctx.drawImage(state.fallback,(w-s)/2,(h-s)/2,s,s);
      return true;
    }
    if(!state.scene)return false;
    sync(playing&&!reduced);
    const begin=performance.now();
    ctx.save();
    let lead;
    try{lead=state.scene.draw(ctx,w,h,phase(state),w/h<(card===2 ? .90 : .735),travel);}
    catch(e){fail(state,e);return false;}
    finally{ctx.restore();}
    if(state.start!=null && state.timer==null){
      // The host coalesces all redraw requests into the next animation frame.
      state.timer=setTimeout(()=>{
        state.timer=null;
        if(state===active&&state.start!=null)refresh();
      },card===7?0:Math.max(0,24-(performance.now()-begin)));
    }
    return lead || true;
  }
  function seek(seconds){
    if(!active)return;
    active.t=seconds%active.length;
    if(active.start!=null)active.start=performance.now();
    refresh();
  }
  return {draw,stop,sync,seek};
})();
document.dispatchEvent(new Event('figure-ready'));
