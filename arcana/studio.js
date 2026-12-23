// Canonical navigation for the archive, studio ledger, screening room and art briefs.
;(()=>{
const q=s=>document.querySelector(s)
const offline=location.protocol==='file:',legacy=location.port==='18773'
const home='',gallery=!!q('#library'),studio=!!q('.tiles'),player=!!q('#book')
const target=gallery?'':home+'index.html',show=player?'':home+'motion.html'
if(!offline){
 let a=q('header .brand')
 if(!a&&q('header>b')){const b=q('header>b');a=document.createElement('a');b.before(a);a.append(b);a.className='brand';a.style.cssText='color:inherit;padding:0'}
 if(a)a.href='/'
}
const nav=q('header nav')
const slot=(url,title,id,sel=false)=>'<a id="'+id+'" href="'+url+'"'+(sel?' class="sel" aria-current="page"':'')+'>'+title+'</a>'
nav.innerHTML=slot(target+'#home','Archive','archive')+(offline?'':slot(target+'#live','Live <b></b>','arrivals'))+
 slot(show+'#0','Card Guide','brief')+slot(show+'#screening','Screening Room','room')+
 slot(home+'workflow.html','Workflow','ledger',studio)+slot(target+'#shipped','Shipped','shipped')+
 (offline?'':slot(home+'activity.html','Activity','activity',!!q('#chart')))
// Guide hashes are card numbers, independent of the installed artwork and release state.
const idsByNumber='0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI'.split(' ')
const code=value=>{
 const key=String(value??'').trim().split(/\s*·\s*/)[0]
 return idsByNumber.includes(key)?key:/^[1-9]\d?$/.test(key)?idsByNumber[Number(key)]||'':''
}
window.cardGuide={
 code,
 link(value){
   const n=code(value)
   return n?'<a class="cardGuide" href="'+show+'#'+n+'" aria-label="Card Guide · '+n+'">Card Guide ↗</a>':''
 },
 select(value){
   const n=code(value)
   for(const a of document.querySelectorAll('#brief,#incoming .line .outline')){
     a.href=show+'#'+(n||'0')
     a.title=n?'Card Guide · '+n:'Card Guide'
   }
 }
}
const quick=document.createElement('div')
quick.className='archiveTools'
quick.innerHTML=slot(target+'#saved','<span aria-hidden="true">♥</span> <span id="count"></span>','savedLink')
nav.after(quick)
if(gallery)quick.append(q('#compare'))
else quick.insertAdjacentHTML('beforeend',slot(target+'#compare','Compare <span></span>','compareLink'))
function updateTools(n,m){
 const a=q('#savedLink')
 a.title='Saved works'
 a.setAttribute('aria-label','Saved works · '+n)
 q('#count').textContent=n
 if(q('#compareLink'))q('#compareLink span').textContent=m+'/2'
}
window.updateTools=updateTools
const responsive=document.createElement('style')
responsive.textContent=`
body header nav a{white-space:nowrap;text-transform:none;letter-spacing:0}
.archiveTools{display:flex;align-items:center;gap:10px;white-space:nowrap;flex-shrink:0}
.archiveTools #savedLink,.archiveTools #compareLink{display:inline-flex;align-items:center;gap:5px;color:inherit;font:13px var(--hh,monospace);text-transform:none;letter-spacing:0;min-height:38px;padding:0 5px}
.archiveTools #savedLink :first-child{font:19px "Segoe UI Symbol",sans-serif;color:#dbb47e}
.archiveTools #savedLink.sel :first-child,.archiveTools #savedLink:hover :first-child{color:#ff9f9c}
.archiveTools #savedLink #count{font:13px var(--hh,monospace);color:inherit;margin:0}
.archiveTools #compareLink,header .archiveTools #compare{border:1px solid #46474a;padding:6px 10px;min-height:36px;border-radius:4px}
.archiveTools #compareLink span{color:#dbb47e}
@media(max-width:460px){
 body header .brand,body header .brand b{font-size:12px!important;letter-spacing:1px;gap:5px}
 body header .brand img{margin-right:2px;width:28px;height:28px}
 .archiveTools{gap:3px}
 .archiveTools #compareLink,header .archiveTools #compare{padding:4px 6px;font-size:11px}
}
@media(max-width:370px){
 body header .brand,body header .brand b{font-size:0!important;letter-spacing:0}
}
.pickTools{display:inline-flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px}
.pickTools button{border:1px solid #ffffff38;border-radius:4px;min-width:42px;min-height:42px;font:14px var(--hh,monospace);padding:6px 10px;color:inherit;letter-spacing:0;text-transform:none}
.pickTools button[data-save]{font:23px/1 "Segoe UI Symbol",sans-serif}
.pickTools button.active,.pickTools button:hover{color:#ebc387;border-color:#bc9464}
.pickTools button.active[data-save]{color:#ff9f9c;border-color:#af6664}
.tiles>div>a{display:block}
a.cardGuide{display:inline-block;white-space:nowrap;letter-spacing:0;text-transform:none;color:var(--accent,#dbb47e);font:13px var(--hh,monospace);padding:6px 0;vertical-align:middle}
a.cardGuide:hover{text-decoration:underline}
.meta a.cardGuide,dialog small a.cardGuide,.entryline a.cardGuide{margin-left:12px}
#incomingGrid .when{align-items:center;flex-wrap:wrap;gap:4px 10px}
#viewer .stage figcaption .cardGuide{margin-left:8px;font-size:12px}
#viewer .stage figcaption:has(.compareTools){flex-wrap:wrap}
.pickTools .cardGuide,.shipbar .cardGuide{align-self:center}
#hero .story a.cardGuide{pointer-events:auto;color:inherit;font:inherit;text-transform:inherit;letter-spacing:inherit}
article .bar:has(#open){gap:12px;flex-wrap:wrap;align-items:center}
article .bar:has(#open) #info{flex:1 1 220px}
article .bar .pickTools{margin:0}
article .bar #open{white-space:nowrap}
body header nav{gap:clamp(12px,1.6vw,26px);font-size:14px}
@media(max-width:1250px){body header nav{gap:12px!important;font-size:13px!important}body header nav a{font-size:13px!important}}
@media(max-width:1160px){
 body header{height:auto!important;min-height:96px;display:flex;flex-wrap:wrap;align-content:center;row-gap:9px;padding-block:12px!important}
 body header .brand{font-size:15px;gap:9px}
 body header nav{order:5;display:flex!important;width:100%;justify-content:space-between;gap:5px!important;margin:0}
 body header nav a{padding:6px 0!important}
 body header nav a.sel:after{bottom:1px!important}
}
@media(max-width:740px){
 body header nav{display:flex!important;flex-wrap:wrap;justify-content:space-between;gap:1px 11px!important;text-align:left}
 body header nav a,body header nav a :is(span,b){font-size:clamp(11px,3.15vw,14px)!important}
}
@media(max-width:740px){body header nav>a:nth-child(4){margin-right:1px}body header nav a{padding-block:8px!important}}
`
document.head.append(responsive)
nav.setAttribute('aria-label','Arcana workspace')
window.arcanaPicks=Object.freeze(["f4816c15f7e28128ec","2cf27a454cce3268f5","cc2faa5fa46fd50254","f8d767376b087cc1e6","9c35075e9ac4a11861","afb2c155a78a33b51c","ee9c4fa577a3c41c14","06ebacb01286547825","aca9be5227fc534159","a3847ab06f8fa28855","b8c1f74b78c739a844","2be5a70736acbfab5e","a42bf5c7878703f245","5ad5f95c2cdaa6d67a","67e7ed1a48be701aae","f2bce6e7bf331c13ea"])
// Only identifiers are persisted. Artwork and captions come from the current catalogs.
const validID=x=>typeof x==='string'&&/^(?:[0-9a-f]{18}|[0-9a-f]{64}|live-[0-9a-f]{18,64}|ship-[0-9a-f]{18}|guide-[0-9a-f]{18}|room-jet)$/.test(x)
const ids=(key,fallback)=>{
 try {
   const list=JSON.parse(localStorage.getItem(key))
   if(Array.isArray(list))return [...new Set(list.filter(validID))]
 }catch{}
 return fallback.slice()
}
window.gallerySaves=()=>ids('arcanaStars',arcanaPicks)
window.galleryPins=()=>ids('arcanaPins',[]).slice(-2)
window.writeIDs=(key,list)=>{
 try{localStorage.setItem(key,JSON.stringify(list.filter(validID)));return true}catch{return false}
}
window.nextIDs=(list,key)=>list.includes(key)?list.filter(x=>x!==key):[...list,key]
window.markPick=(b,saving,on,title,compact=false)=>{
 b.classList.toggle('active',on)
 b.setAttribute('aria-pressed',on)
 b.title=saving?(on?'Remove from saved':'Save for later'):(on?'Remove from comparison':'Pin for comparison')
 b.setAttribute('aria-label',b.title+' · '+title)
 b.textContent=saving?(on?'♥':'♡'):compact?(on?'✓':'+'):(on?'Unpin':'Compare +')
}
if(!gallery){
 const update=()=>{
   const saved=gallerySaves(),pins=galleryPins()
   updateTools(saved.length,pins.length)
   for(const b of document.querySelectorAll('.pickTools button')){
     const save='save'in b.dataset
     markPick(b,save,(save?saved:pins).includes(b.dataset.save||b.dataset.pin),b.parentNode.dataset.work)
   }
 }
 window.pickTools=(target,w,film=false)=>{
   if(!w)return
   const tools=document.createElement('span')
   tools.className='pickTools'
   tools.dataset.work=w.title
   for(const action of ['save','pin']){
     const b=document.createElement('button')
     b.type='button'
     b.dataset[action]=w.hash
     if(film)b.id=action+'Film'
     b.onclick=()=>{
       const save=action==='save'
       const list=nextIDs(save?gallerySaves():galleryPins(),w.hash)
       const ok=writeIDs(save?'arcanaStars':'arcanaPins',save?list:list.slice(-2))
       if(!ok){b.textContent='Storage unavailable';return}
       update()
       if(!save&&list.length>=2)location.href=home+'index.html#compare'
     }
     tools.append(b)
   }
   target.after(tools)
   update()
 }
 addEventListener('storage',update)
 addEventListener('pageshow',update)
 update()
}
function markPage(){
 const id=gallery?({'#live':'arrivals','#shipped':'shipped','#saved':'savedLink'}[location.hash]||'archive'):studio?'ledger':player?(!q('#book').hidden?'brief':'room'):'activity'
 for(const a of document.querySelectorAll('header nav a,#savedLink')){
  a.classList.toggle('sel',a.id===id)
  if(a.id===id)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
}
window.addEventListener('hashchange',()=>setTimeout(markPage,0))
window.addEventListener('DOMContentLoaded',markPage)
if(studio){
 for(const [id,t] of [['animation','Weave · Flat animation'],['king','The orrery'],['faces','Portrait 05B']]){
  const work=works.find(w=>w.title===t)
  if(work){
    const img=q('#'+id),link=img.closest('a'),tile=document.createElement('div')
    img.src=work.thumb
    link.before(tile)
    tile.append(link)
    pickTools(link,work)
    tile.querySelector('.pickTools').insertAdjacentHTML('beforeend',cardGuide.link(work.c))
  }
 }
}
})()
// Arcana listening dock. Only files explicitly chosen in this tab are decoded here.
;(()=>{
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
  ]
 const dock=document.createElement('div')
 dock.id='studioAudio'
 dock.innerHTML=`<button type="button" class="eq" aria-controls="soundPanel" aria-expanded="false">
   <svg width="27" height="20" viewBox="0 0 27 20" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1 7v6m4-10v14m4-12v10m4-14v18m4-12v6m4-10v14m4-11v8"/></svg>Music</button>
 <section id="soundPanel" aria-label="Music player" hidden>
  <div class="soundRow"><div class="trackName" aria-live="polite" aria-atomic="true"><span></span><small></small></div>
  <button type="button" class="hide" aria-label="Close player">×</button></div>
  <div class="transport">
   <button type="button" class="back" aria-label="Previous track">◀</button>
   <button type="button" class="listen"><span class="action">▶ Play</span><span class="external">on SoundCloud ↗</span></button>
   <button type="button" class="ahead" aria-label="Next track">▶</button>
  </div>
  <audio controls preload="none" hidden></audio>
  <div class="cueList" role="group" aria-label="Choose a track"></div>
  <div class="soundLinks"><span class="total"></span><button type="button" class="files">Open audio files</button><input type="file" accept="audio/*" multiple hidden></div>
  <a hidden target="_blank" rel="noopener noreferrer">Open track on SoundCloud</a>
 </section>`
 const css=document.createElement('style')
 css.textContent=`
 html:has(#studioAudio){scroll-padding-bottom:calc(78px + env(safe-area-inset-bottom))}
 body:has(> #studioAudio)::after{content:"";display:block;height:calc(68px + env(safe-area-inset-bottom));pointer-events:none}
 #studioAudio{--r:max(14px,env(safe-area-inset-right));--b:calc(14px + env(safe-area-inset-bottom));position:fixed;right:var(--r);bottom:var(--b);z-index:120;font:13px/1.3 var(--hh,monospace);letter-spacing:0;color:#b5ddec;text-transform:none}
 #studioAudio [hidden]{display:none!important}
 #studioAudio button{box-sizing:border-box;font:inherit;color:inherit;background:none;letter-spacing:0;padding:0;margin:0;border:0;white-space:nowrap;text-transform:none;cursor:pointer;touch-action:manipulation;min-height:44px}
 #studioAudio button:disabled{opacity:.35;cursor:default}
 #studioAudio button:focus-visible{outline:2px solid #f7d191;outline-offset:-3px}
 #studioAudio .eq{display:flex;align-items:center;justify-content:center;gap:10px;padding:0 15px;height:44px;border:1px solid #477087;background:#09121af7;box-shadow:0 4px 18px #0009;color:#c3e8f5;letter-spacing:.08em;text-transform:uppercase}
 #studioAudio .eq svg{display:block;width:27px;height:20px;color:#e7bf84}
 #studioAudio button:not(:disabled):hover,#studioAudio .eq[aria-expanded=true],#studioAudio .eq.on{color:#f5cf8c;background:#15222c;border-color:#b3915e}
 #studioAudio #soundPanel{
   position:absolute;right:0;bottom:52px;box-sizing:border-box;display:flex;flex-direction:column;
   width:min(386px,calc(100vw - var(--r) - max(14px,env(safe-area-inset-left))));
   max-height:calc(100vh - var(--b) - 65px - env(safe-area-inset-top));
   max-height:calc(100dvh - var(--b) - 65px - env(safe-area-inset-top));
   padding:0;margin:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;
   background:#080e14fa;border:1px solid #486377;box-shadow:0 10px 45px #000c
 }
 @keyframes arcanaMusicIn{from{transform:translateX(44px);opacity:0}to{transform:translateX(0);opacity:1}}
 @media(prefers-reduced-motion:no-preference){#studioAudio #soundPanel{animation:arcanaMusicIn .23s cubic-bezier(.2,.8,.2,1)}}
 #studioAudio :is(.transport,.soundRow,.soundLinks){display:flex;align-items:center;justify-content:space-between;flex:none}
 #studioAudio .soundRow{padding:9px 3px 5px 14px}
 #studioAudio .trackName{min-width:0;font-size:16px;color:#e3edf1}
 #studioAudio .trackName>*{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
 #studioAudio .trackName small{font:12px var(--hh,monospace);color:#b29ac2;letter-spacing:0;margin:4px 0 0;text-transform:none}
 #studioAudio .hide{flex:none;width:44px;font-size:23px}
 #studioAudio .transport{border-block:1px solid #2a4151}
 #studioAudio :is(.ahead,.back){width:47px;flex:none}
 #studioAudio .listen{display:flex;align-items:center;justify-content:center;gap:8px;flex:1;background:#14262e;color:#f1cc93;border-inline:1px solid #344f61}
 #studioAudio .action{font-size:16px}
 #studioAudio .external{font-size:12px;color:#c3e8f5}
 #studioAudio .cueList{min-height:44px;overflow:auto;max-height:min(352px,46dvh);scrollbar-color:#395262 transparent;scrollbar-width:thin;overscroll-behavior:contain}
 #studioAudio .cueList button{display:grid;grid-template-columns:22px minmax(0,1fr) minmax(0,33%);align-items:center;gap:6px;width:100%;border-bottom:1px solid #182635;padding:0 12px;text-align:left;font-size:12px}
 #studioAudio .cueList span{overflow:hidden;text-overflow:ellipsis}
 #studioAudio .cueList span:first-child{color:#7d99a8}
 #studioAudio .cueList span:last-child{color:#b2a5bb;text-align:right}
 #studioAudio .cueList button[aria-current=true]{background:#10202c;color:#efca92;box-shadow:inset 2px 0 #e5b879}
 #studioAudio .soundLinks{padding:0 12px;color:#afc6d0;font-size:12px;border-top:1px solid #263743}
 #studioAudio .files{color:#f0ca92}
 #studioAudio audio{display:block;flex:none;width:100%;height:42px;color-scheme:dark}
 @media(max-height:390px){#studioAudio{--b:calc(7px + env(safe-area-inset-bottom))}#studioAudio .soundRow{padding-block:2px}#studioAudio #soundPanel{bottom:48px}}
 `
 document.head.append(css)
 document.body.append(dock)
 const q=s=>dock.querySelector(s),btn=q('.eq'),panel=q('section'),queue=q('.cueList'),audio=q('audio'),file=q('input'),link=q('a'),op=q('.listen')
 let index=0
 function reveal(){
   const b=queue.children[index]
   queue.scrollTop=Math.max(0,b.offsetTop-queue.offsetTop-(queue.clientHeight-b.offsetHeight)/2)
 }
 function setOpen(on,restore=false){
   panel.hidden=!on
   btn.setAttribute('aria-expanded',String(on))
   if(on){panel.scrollTop=0;reveal();op.focus({preventScroll:true})}
   else if(restore)btn.focus({preventScroll:true})
 }
 btn.onclick=()=>setOpen(panel.hidden)
 q('.hide').onclick=()=>setOpen(false,true)
 window.addEventListener('keydown',e=>{
   if(panel.hidden||e.key!=='Escape')return
   e.preventDefault();e.stopPropagation();setOpen(false,true)
 },true)
 const outside=e=>{if(!panel.hidden&&!dock.contains(e.target))setOpen(false)}
 document.addEventListener('pointerdown',outside,true)
 document.addEventListener('focusin',outside,true)
 window.addEventListener('hashchange',()=>setOpen(false))
 window.addEventListener('resize',()=>{if(!panel.hidden)reveal()})
 function paint(){
   const t=tracks[index],local=!!t.file
   q('.trackName span').textContent=t.title;q('.trackName small').textContent=t.artist
   if(t.url)link.href=t.url;else link.removeAttribute('href')
   q('.back').disabled=!index;q('.ahead').disabled=index===tracks.length-1
   q('.action').textContent=local&&!audio.paused?'Ⅱ Pause':'▶ Play'
   q('.external').hidden=local
   q('.total').textContent=(index+1)+' / '+tracks.length
   op.setAttribute('aria-label',local?(audio.paused?'Play audio':'Pause audio'):'Play on SoundCloud (opens in a new tab)')
   btn.classList.toggle('on',!audio.paused)
   Array.from(queue.children).forEach((b,i)=>b.setAttribute('aria-current',String(i===index)))
 }
 function choose(n,play=false){
   if(!tracks[n])return
   audio.pause();audio.removeAttribute('src');audio.load()
   index=n;const t=tracks[n]
   audio.hidden=!t.file
   if(t.file)audio.src=t.file
   paint();reveal()
   if(play&&t.file)audio.play().catch(()=>paint())
 }
 function append(t,i){
   const b=document.createElement('button')
   for(const text of [String(i+1).padStart(2,'0'),t.title,t.artist]){let x=document.createElement('span');x.textContent=text;b.append(x)}
   b.title=t.title+' · '+t.artist
   if(t.file)b.setAttribute('aria-label','Local audio '+(i+1))
   b.onclick=()=>choose(i,!!t.file);queue.append(b)
 }
 tracks.forEach(append)
 op.onclick=()=>{if(!tracks[index].file){link.click();return}if(audio.paused)audio.play().catch(()=>paint());else audio.pause()}
 audio.onpause=audio.onplay=paint
 audio.onended=()=>{if(tracks[index+1]?.file)choose(index+1,true);else paint()}
 q('.back').onclick=()=>choose(index-1,!audio.paused);q('.ahead').onclick=()=>choose(index+1,!audio.paused)
 q('.files').onclick=()=>file.click()
 file.onchange=()=>{const n=tracks.length;for(const a of file.files){const t={title:a.name,artist:'Local audio',file:URL.createObjectURL(a)};append(t,tracks.length);tracks.push(t)}file.value='';choose(n)}
 paint()
})()
