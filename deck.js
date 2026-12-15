(() => {
  // Curated tracks only. The RD mix in a shared URL varies by listener.
  const tracks=[{id:"BYkKhgh2vXg",title:"Hurricane",artist:"Mitch Murder"}];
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
  let inView=true;
  let player, timer, pending=false, playing=false, index=0;
  function display(active) {
    playing=active;
    const track=tracks[index];
    deck.classList.toggle("playing",active);
    toggle.setAttribute("aria-expanded",String(!screen.hidden));
    toggle.setAttribute("aria-label",(active?"Pause ":"Play ")+track.title+" by "+track.artist);
    glyph.setAttribute("d",active?"M5 4h5v16H5zM14 4h5v16h-5z":"M6 3L21 12 6 21Z");
    deck.querySelector(".title").textContent=track.title;
    deck.querySelector(".artist").textContent=track.artist;
    deck.querySelector("a").href="https://www.youtube.com/watch?v="+track.id;
  }
  function unavailable() {
    clearTimeout(timer);
    pending=false;
    status.textContent="Playback unavailable here. Open on YouTube.";
    display(false);
  }
  function mount(){
    if(screen.hidden || !pending) return;
    player=new YT.Player("sound-video",{
      videoId:tracks[index].id,
      playerVars:{playsinline:1,origin:location.origin},
      events:{
        onReady(e){
          clearTimeout(timer);
          status.textContent="";
          pending=false;
          if(!screen.hidden) e.target.playVideo();
        },
        onStateChange(e){
          if(e.target!==player) return;
          if(e.data===1 || e.data===2) {
            status.textContent="";
            display(e.data===1);
            if(playing && (!inView || covered)) e.target.pauseVideo();
          }
          if(e.data===0){
            display(false);
            if(tracks.length>1){
              index=(index+1)%tracks.length;
              display(false);
              player.loadVideoById(tracks[index].id);
            }
          }
        },
        onAutoplayBlocked(){status.textContent="Press play in the video.";},
        onError:unavailable
      }
    });
  }
  function close(){
    pending=false;
    clearTimeout(timer);
    if(player?.destroy) player.destroy();
    player=null;
    screen.hidden=true;
    deck.querySelector(".video").innerHTML='<div id="sound-video"></div>';
    status.textContent="";
    display(false);
  }
  function transport(){
    if(pending) return;
    if(player?.playVideo){
      status.textContent="";
      if(playing) player.pauseVideo();
      else player.playVideo();
      return;
    }
    screen.hidden=false;
    display(false);
    if(location.protocol==="file:"){
      const preview=document.createElement("a");
      preview.href="http://127.0.0.1:8874/"+location.search;
      preview.textContent="Open local preview for inline playback";
      preview.style.color="inherit";
      status.replaceChildren(preview);
      return;
    }
    pending=true;
    status.textContent="Tuning in...";
    timer=setTimeout(unavailable,15000);
    if(window.YT?.Player) return mount();
    window.onYouTubeIframeAPIReady=mount;
    const script=document.createElement("script");
    script.src="https://www.youtube.com/iframe_api";
    script.onerror=unavailable;
    document.head.append(script);
  }
  let covered=false;
  document.addEventListener("transcend-start",()=>{
    covered=true;
    if(playing) player?.pauseVideo();
  });
  document.addEventListener("transcend-end",()=>{covered=false});
  toggle.onclick=transport;
  deck.querySelector(".close").onclick=()=>{close();toggle.focus()};
  document.addEventListener("soundtrack",()=>{
    deck.scrollIntoView({block:"nearest",behavior:"instant"});
    transport();
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && !screen.hidden){close();toggle.focus()}
  });
  // Do not keep a YouTube video playing out of view.
  new IntersectionObserver(([entry])=>{
    inView=screen.hidden || entry.intersectionRatio>=.5;
    if(!inView && playing) player?.pauseVideo();
  },{threshold:.5}).observe(screen);
  display(false);
})();
