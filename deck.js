(() => {
  // Manual play order. Add one public SoundCloud track per row.
  const tracks=[
    {title:"Seven Forty Seven",artist:"Boards of Canada",url:"https://soundcloud.com/boardsofcanada/seven-forty-seven"},
    {title:"Hurricane",artist:"Mitch Murder",url:"https://soundcloud.com/synthwavu/mitch-murder-hurricane"},
    {"title":"The Middle of Her Nebula","artist":"VincentRemember","url":"https://soundcloud.com/vincent-remember/the-middle-of-her-nebula"},
    {"title":"Uprising","artist":"Uppermost","url":"https://soundcloud.com/uppermost/uprising"},
    {"title":"Derezzed (The Glitch Mob Remix)","artist":"Daft Punk","url":"https://soundcloud.com/sound-crasher67/daft-punk-derezzed-the-glitch-mob-remix"},
    {"title":"AEON (Magnatron III)","artist":"Power Glove & PYLOT","url":"https://soundcloud.com/nrwrecords/power-glove-pylot-aeon"},
    {"title":"Miami","artist":"Jasper Byrne","url":"https://soundcloud.com/devolverdigital/jasper-byrne-miami"},
    {"title":"Navigator (Techno Viking)","artist":"Can-D-Music","url":"https://soundcloud.com/ricardo-hiroki-1/can-d-music-navigator-aka-techno-viking"},
    {title:"Murder Was the Bass",artist:"DK8",url:"https://soundcloud.com/user-856934841/dk8-murder-was-the-bass"},
    {title:"Untold (Original Mix)",artist:"Keith Carnal",url:"https://soundcloud.com/keithcarnal/keith-carnal-untold-original-mix-16bit-m1-conorglowcast-kopie"},
    {title:"Protocol",artist:"Macroblank",url:"https://soundcloud.com/vaporwavearchive/macroblank-protocol-1"},
    {title:"A New Morning",artist:"Eirik Suhrke",url:"https://soundcloud.com/devolverdigital/eirik-suhrke-a-new-morning-1",external:true}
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
  let index=0,player,loading=false,wanted=false,timer,generation=0,api,finished=false;
  const list=document.createElement("div");
  list.className="queue";
  list.setAttribute("role","group");
  list.setAttribute("aria-label","Soundtrack playlist");
  screen.insertBefore(list,screen.querySelector(".rail"));
  const rows=tracks.map((track,i)=>{
    const b=document.createElement("button");
    b.type="button";
    for(const text of [String(i+1).padStart(2,"0"),track.title,track.artist]){
      const span=document.createElement("span");
      span.textContent=text;
      b.append(span);
    }
    b.onclick=()=>{
      if(track.external){window.open(track.url,"_blank","noopener,noreferrer");return}
      if(i===index)transport();
      else select(i,true);
    };
    list.append(b);
    return b;
  });
  function widgetAPI(){
    if(window.SC?.Widget)return Promise.resolve();
    if(!api)api=new Promise((resolve,reject)=>{
      const script=document.createElement("script");
      script.src="https://w.soundcloud.com/player/api.js";
      script.onload=()=>window.SC?.Widget ? resolve() : reject();
      script.onerror=reject;
      document.head.append(script);
    });
    return api;
  }
  function current(){return tracks[index]}
  function label(){
    const track=current();
    titleNode.textContent=track.title;
    artistNode.textContent=track.artist;
    open.href=track.url;
    details.title=track.title+" — "+track.artist;
    rows.forEach((row,i)=>{
      if(i===index)row.setAttribute("aria-current","true");
      else row.removeAttribute("aria-current");
      row.setAttribute("aria-label",tracks[i].external?"Open "+tracks[i].title+" on SoundCloud":(i===index && wanted?"Pause ":"Play ")+tracks[i].title+" by "+tracks[i].artist);
    });
    toggle.setAttribute("aria-label",(wanted?"Pause":"Play")+" "+track.title+" by "+track.artist);
  }
  function bounds(){
    previous.disabled=index<=0;
    next.disabled=index>=tracks.length-1;
  }
  function paint(active){
    deck.classList.toggle("playing",active);
    label();
    glyph.setAttribute("d",wanted?"M5 4h5v16H5zM14 4h5v16h-5z":"M6 3L21 12 6 21Z");
  }
  function display(active){
    wanted=active;
    clearTimeout(timer);
    toggle.removeAttribute("aria-busy");
    paint(active);
  }
  function expand(openPanel){
    screen.hidden=!openPanel;
    details.setAttribute("aria-expanded",String(openPanel));
  }
  function fail(){
    generation++;
    loading=false;
    player=null;
    deck.querySelector(".video").replaceChildren();
    status.textContent="Stream unavailable. Open on SoundCloud.";
    expand(true);
    display(false);
  }
  function src(){
    return "https://w.soundcloud.com/player/?url="+encodeURIComponent(current().url)+"&color=%2382cfed&show_comments=false&show_artwork=false&show_related=false&auto_play=false";
  }
  function load(autoplay){
    wanted=autoplay;
    finished=false;
    paint(false);
    deck.querySelector(".video").replaceChildren();
    const ticket=++generation;
    player=null;
    if(current().external){
      clearTimeout(timer);
      loading=false;
      toggle.removeAttribute("aria-busy");
      display(false);
      status.textContent="Open this track on SoundCloud";
      return;
    }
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
      frame.allow="autoplay; encrypted-media";
      frame.src=src();
      deck.querySelector(".video").replaceChildren(frame);
      const widget=SC.Widget(frame),events=SC.Widget.Events;
      player=widget;
      widget.bind(events.READY,()=>{
        if(ticket!==generation || player!==widget)return;
        clearTimeout(timer);
        loading=false;
        toggle.removeAttribute("aria-busy");
        status.textContent="";
        if(wanted) play();
      });
      widget.bind(events.PLAY,()=>{
        if(ticket!==generation || player!==widget)return;
        status.textContent="";
        finished=false;
        display(true);
      });
      // A stray pause event arrives while the track is still playing. Trust the widget's own paused flag.
      widget.bind(events.PAUSE,()=>{
        if(ticket!==generation || player!==widget)return;
        widget.isPaused(paused=>{if(ticket===generation && player===widget && paused)display(false)});
      });
      widget.bind(events.FINISH,()=>{
        if(ticket!==generation || player!==widget)return;
        if(index<tracks.length-1)select(index+1,true);
        else {finished=true;display(false)}
      });
      widget.bind(events.ERROR,()=>{if(ticket===generation && player===widget)fail()});
    }
    widgetAPI().then(connect).catch(()=>{
      api=null;
      if(ticket===generation)fail();
    });
  }
  function play(){
    const widget=player;
    clearTimeout(timer);
    toggle.setAttribute("aria-busy","true");
    status.textContent="Tuning in…";
    timer=setTimeout(()=>{
      if(widget!==player || !wanted)return;
      status.textContent="Press play in SoundCloud.";
      expand(true);
      display(false);
    },12000);
    widget.play();
  }
  function transport(){
    if(current().external){window.open(current().url,"_blank","noopener,noreferrer");return}
    if(!wanted && finished){select(0,true);return}
    wanted=!wanted;
    paint(false);
    if(loading)return;
    if(!player){load(wanted);return}
    if(wanted)play();
    else {
      display(false);
      status.textContent="";
      player.pause();
    }
  }
  function select(target,autoplay){
    if(target<0 || target>=tracks.length)return;
    index=target;
    finished=false;
    bounds();
    label();
    if(autoplay || player || loading || !screen.hidden)load(autoplay);
  }
  function step(direction){select(index+direction,wanted)}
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
