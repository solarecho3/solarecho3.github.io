/* Archive identifiers remain local paths, including saved and comparison IDs. */
(function(){
  const base=new URL('../',document.currentScript.src)
  const files=window.filmRoutes
  const origin='https://pub-dd6858f15df943f7a2aa5cab804d2dba.r2.dev/'
  const streamBase=origin
  const delivery=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?base:streamBase
  function keyFor(path){
    const url=new URL(path,location.href)
    if(!url.href.startsWith(base.href))return ''
    return url.pathname.slice(base.pathname.length)
  }
  const taggedSource=key=>origin+'signed79/'+files[key][0].split('/')[1]+'.mp4'
  window.originalFilm=path=>{
    const key=keyFor(path)
    if(files[key])return taggedSource(key)
    const source=window.fileIDs?.[key]?.[1]
    return source&&key.endsWith('.mp4')?origin+'signed79/'+source.slice(0,20)+'.mp4':path
  }
  let library
  function engine(){
    return library ||= new Promise(resolve=>{
      const s=document.createElement('script')
      s.src=new URL('playback/hls-1.7.5.min.js',base)
      s.onload=()=>resolve(window.Hls)
      s.onerror=()=>resolve(null)
      document.head.append(s)
    })
  }
  const active=new Map()
  function attach(video){
    if(active.has(video))return
    const path=video.getAttribute('data-film')
    const key=keyFor(path),entry=files[key]
    if(!entry){video.src=window.originalFilm(path);return}
    const [dir,sizes]=entry,source=taggedSource(key)
    const url=file=>new URL(dir+'/'+file+'.m3u8',delivery).href
    const select=document.createElement('select')
    select.className='film-quality'
    select.setAttribute('aria-label','Video quality')
    select.add(new Option('Auto','auto'))
    sizes.forEach(([w,h],i)=>select.add(new Option(w+' × '+h,String(i))))
    select.add(new Option('Original','original'))
    video.parentNode.classList.add('film-frame')
    video.after(select)
    let hls,epoch=0,started=false,desired='auto'
    try{desired=localStorage.getItem('hyperhuman.quality')||'auto'}catch{}
    select.value=desired==='original'?'original':desired==='auto'?'auto':String(Math.min(sizes.length-1,Number(desired)))
    if(!select.value)select.value='auto'
    let resumeAt=0,shouldPlay=false
    function stop(){
      epoch++
      hls?.destroy()
      hls=null
      video.onloadedmetadata=video.onerror=null
    }
    function fallback(){
      if(select.value==='original'){
        select.value='auto'
        load(true)
      }else{
        select.value='original'
        load(true)
      }
    }
    async function load(retried=false){
      started=true
      if(video.readyState){resumeAt=video.currentTime;shouldPlay=!video.paused}
      stop()
      const id=epoch,mode=select.value
      video.onloadedmetadata=()=>{
        if(id!==epoch)return
        if(resumeAt>0&&resumeAt<video.duration)video.currentTime=resumeAt
        if(shouldPlay)video.play().catch(()=>{})
      }
      const native=!window.MediaSource&&video.canPlayType('application/vnd.apple.mpegurl')
      if(mode==='original'||native){
        if(!retried)video.onerror=fallback
        video.src=mode==='original'?source:url(mode==='auto'?'source':'r'+mode)
      }else{
        const H=await engine()
        if(id!==epoch)return
        if(!H?.isSupported()){select.value='original';video.src=source}
        else{
          hls=new H({maxBufferLength:14,maxMaxBufferLength:25,backBufferLength:6,
            startLevel:mode==='auto'?-1:Number(mode),capLevelToPlayerSize:mode==='auto'})
          hls.on(H.Events.ERROR,(_,e)=>{if(e.fatal&&id===epoch&&!retried)fallback()})
          hls.on(H.Events.MANIFEST_PARSED,()=>{
            if(mode!=='auto')hls.currentLevel=Number(mode)
            if(shouldPlay)video.play().catch(()=>{})
          })
          hls.loadSource(url('source'))
          hls.attachMedia(video)
          return
        }
      }
      if(shouldPlay)video.play().catch(()=>{})
    }
    select.onchange=()=>{
      try{localStorage.setItem('hyperhuman.quality',select.value)}catch{}
      if(hls&&select.value!=='original'){
        hls.capLevelToPlayerSize=select.value==='auto'
        hls.currentLevel=select.value==='auto'?-1:Number(select.value)
      }else load()
    }
    select.onclick=e=>e.stopPropagation()
    select.onkeydown=e=>e.stopPropagation()
    const play=()=>{if(!started){shouldPlay=true;load()}}
    video.addEventListener('play',play)
    active.set(video,()=>{stop();video.removeEventListener('play',play);video.pause();video.removeAttribute('src');video.load();select.remove()})
    if(video.preload==='none'&&!video.autoplay){
      // Leave the poster idle until a user or the comparison observer starts playback.
      video.src=source
    }else{
      shouldPlay=video.autoplay
      load()
    }
  }
  const scan=node=>{
    if(node.nodeType!==1)return
    if(node.matches('video[data-film]'))attach(node)
    node.querySelectorAll('video[data-film]').forEach(attach)
  }
  new MutationObserver(changes=>{
    for(const [v,dispose] of active)if(!v.isConnected){dispose();active.delete(v)}
    for(const change of changes)for(const node of change.addedNodes)if(node.isConnected)scan(node)
  }).observe(document.documentElement,{childList:true,subtree:true})
  scan(document.documentElement)
})()
