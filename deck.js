(() => {
  const track="https://soundcloud.com/synthwavu/mitch-murder-hurricane";
  const deck=document.querySelector("#deck");
  const toggle=deck.querySelector(".transport");
  const screen=deck.querySelector(".screen");
  const status=deck.querySelector(".status");
  const glyph=toggle.querySelector("path");
  const meter=deck.querySelector(".meter");
  for (const [i,h] of [4,9,6,13,8,16,7,11,4].entries()){
    const bar=document.createElement("i");
    bar.style.cssText="--h:"+h+"px;--d:"+(-i*.17)+"s";
    meter.append(bar);
  }
  const details=deck.querySelector(".track");
  deck.querySelector("a").href=track;
  details.querySelector(".title").textContent="Hurricane";
  details.querySelector(".artist").textContent="Mitch Murder";
  let player,loading=false,wanted=false,timer;
  function display(active){
    clearTimeout(timer);
    toggle.removeAttribute("aria-busy");
    wanted=active;
    deck.classList.toggle("playing",active);
    toggle.setAttribute("aria-label",(active?"Pause":"Play")+" Hurricane by Mitch Murder");
    glyph.setAttribute("d",active?"M5 4h5v16H5zM14 4h5v16h-5z":"M6 3L21 12 6 21Z");
  }
  function expand(open){
    screen.hidden=!open;
    details.setAttribute("aria-expanded",String(open));
  }
  function fail(){
    loading=false;
    player=null;
    deck.querySelector(".video").replaceChildren();
    status.textContent="Stream unavailable. Open on SoundCloud.";
    expand(true);
    display(false);
  }
  function mount(){
    if(player || loading)return;
    loading=true;
    toggle.setAttribute("aria-busy","true");
    status.textContent="Tuning in…";
    timer=setTimeout(fail,15000);
    function connect(){
      if(!loading)return;
      const frame=document.createElement("iframe");
      frame.title="Hurricane by Mitch Murder on SoundCloud";
      frame.allow="autoplay";
      frame.src="https://w.soundcloud.com/player/?url="+encodeURIComponent(track)+"&color=%2382cfed&show_comments=false&show_artwork=false&show_related=false&auto_play=false";
      deck.querySelector(".video").replaceChildren(frame);
      const widget=SC.Widget(frame),events=SC.Widget.Events;
      player=widget;
      widget.bind(events.READY,()=>{
        if(player!==widget)return;
        clearTimeout(timer);
        loading=false;
        toggle.removeAttribute("aria-busy");
        status.textContent="";
        if(wanted)play();
      });
      widget.bind(events.PLAY,()=>{
        if(player!==widget)return;
        status.textContent="";
        display(true);
      });
      for(const event of [events.PAUSE,events.FINISH])widget.bind(event,()=>{
        if(player===widget)display(false);
      });
      widget.bind(events.ERROR,()=>{if(player===widget)fail()});
    }
    if(window.SC?.Widget)return connect();
    const script=document.createElement("script");
    script.src="https://w.soundcloud.com/player/api.js";
    script.onload=connect;
    script.onerror=fail;
    document.head.append(script);
  }
  function play(){
    clearTimeout(timer);
    timer=setTimeout(()=>{
      status.textContent="Press play in SoundCloud.";
      expand(true);
      wanted=false;
    },5500);
    player.play();
  }
  function transport(){
    wanted=!wanted;
    if(!player)mount();
    else if(!loading){
      if(wanted)play();
      else {clearTimeout(timer);player.pause()}
    }
  }
  toggle.onclick=transport;
  details.onclick=()=>{expand(screen.hidden);if(!screen.hidden)mount()};
  function close(){expand(false);details.focus({preventScroll:true})}
  deck.querySelector(".close").onclick=close;
  document.addEventListener("soundtrack",transport);
  document.addEventListener("keydown",e=>{if(e.key==="Escape" && !screen.hidden)close()});
  display(false);
})();
