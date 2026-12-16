(() => {
  const tracks=[
    {title:"Seven Forty Seven",artist:"Boards of Canada",url:"https://soundcloud.com/boardsofcanada/seven-forty-seven"},
    {title:"Hurricane",artist:"Mitch Murder",url:"https://soundcloud.com/synthwavu/mitch-murder-hurricane"}
  ];
  const deck=document.querySelector("#deck");
  const toggle=deck.querySelector(".transport");
  const screen=deck.querySelector(".screen");
  const status=deck.querySelector(".status");
  const glyph=toggle.querySelector("path");
  const meter=deck.querySelector(".meter");
  const open=deck.querySelector("a");
  for (const [i,h] of [4,9,6,13,8,16,7,11,4].entries()){
    const bar=document.createElement("i");
    bar.style.cssText="--h:"+h+"px;--d:"+(-i*.17)+"s";
    meter.append(bar);
  }
  const details=deck.querySelector(".track");
  const titleNode=details.querySelector(".title");
  const artistNode=details.querySelector(".artist");
  const previous=deck.querySelector(".previous");
  const next=deck.querySelector(".next");
  let index=0,player,loading=false,wanted=false,timer,generation=0;
  function current(){return tracks[index]}
  function label(){
    const track=current();
    titleNode.textContent=track.title;
    artistNode.textContent=track.artist;
    open.href=track.url;
    toggle.setAttribute("aria-label",(wanted?"Pause":"Play")+" "+track.title+" by "+track.artist);
  }
  function bounds(){
    previous.disabled=index<=0;
    next.disabled=index>=tracks.length-1;
  }
  function paint(active){
    wanted=active;
    deck.classList.toggle("playing",active);
    label();
    glyph.setAttribute("d",active?"M5 4h5v16H5zM14 4h5v16h-5z":"M6 3L21 12 6 21Z");
  }
  function display(active){
    clearTimeout(timer);
    toggle.removeAttribute("aria-busy");
    paint(active);
  }
  function expand(openPanel){
    screen.hidden=!openPanel;
    details.setAttribute("aria-expanded",String(openPanel));
  }
  function fail(){
    loading=false;
    player=null;
    deck.querySelector(".video").replaceChildren();
    status.textContent="Stream unavailable. Open on SoundCloud.";
    expand(true);
    display(false);
  }
  function src(autoplay){
    return "https://w.soundcloud.com/player/?url="+encodeURIComponent(current().url)+"&color=%2382cfed&show_comments=false&show_artwork=false&show_related=false&auto_play="+(autoplay?"true":"false");
  }
  function load(autoplay){
    const ticket=++generation;
    player=null;
    loading=true;
    bounds();
    label();
    toggle.setAttribute("aria-busy","true");
    status.textContent="Tuning in…";
    clearTimeout(timer);
    timer=setTimeout(()=>{if(ticket===generation)fail()},15000);
    function connect(){
      if(ticket!==generation)return;
      const frame=document.createElement("iframe");
      const track=current();
      frame.title=track.title+" on SoundCloud";
      frame.allow="autoplay";
      frame.src=src(autoplay);
      deck.querySelector(".video").replaceChildren(frame);
      const widget=SC.Widget(frame),events=SC.Widget.Events;
      player=widget;
      widget.bind(events.READY,()=>{
        if(ticket!==generation || player!==widget)return;
        clearTimeout(timer);
        loading=false;
        toggle.removeAttribute("aria-busy");
        status.textContent="";
        if(autoplay || wanted) play();
      });
      widget.bind(events.PLAY,()=>{
        if(ticket!==generation || player!==widget)return;
        status.textContent="";
        display(true);
      });
      // A stray pause event arrives while the track is still playing. Trust the widget's own paused flag.
      widget.bind(events.PAUSE,()=>{
        if(ticket!==generation || player!==widget)return;
        widget.isPaused(paused=>{if(ticket===generation && player===widget && paused)display(false)});
      });
      widget.bind(events.FINISH,()=>{
        if(ticket!==generation || player!==widget)return;
        if(index<tracks.length-1){index+=1;wanted=true;load(true)}
        else display(false);
      });
      widget.bind(events.ERROR,()=>{if(ticket===generation && player===widget)fail()});
    }
    if(window.SC?.Widget)return connect();
    const script=document.createElement("script");
    script.src="https://w.soundcloud.com/player/api.js";
    script.onload=connect;
    script.onerror=()=>{if(ticket===generation)fail()};
    document.head.append(script);
  }
  function play(){
    if(!player)return;
    clearTimeout(timer);
    timer=setTimeout(()=>{
      status.textContent="Press play in SoundCloud.";
      expand(true);
      display(false);
    },5500);
    player.play();
  }
  function transport(){
    wanted=!wanted;
    paint(wanted);
    if(!player && !loading)load(wanted);
    else if(loading)return;
    else if(wanted)play();
    else {clearTimeout(timer);player.pause()}
  }
  function step(direction){
    const target=index+direction;
    if(target<0 || target>=tracks.length)return;
    index=target;
    bounds();
    label();
    if(player || loading || !screen.hidden)load(wanted);
  }
  toggle.onclick=transport;
  previous.onclick=()=>step(-1);
  next.onclick=()=>step(1);
  details.onclick=()=>{expand(screen.hidden);if(!screen.hidden && !player && !loading)load(false)};
  function close(){expand(false);details.focus({preventScroll:true})}
  deck.querySelector(".close").onclick=close;
  document.addEventListener("soundtrack",transport);
  document.addEventListener("keydown",e=>{if(e.key==="Escape" && !screen.hidden)close()});
  bounds();
  display(false);
})();
