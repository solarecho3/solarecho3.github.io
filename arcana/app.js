const $=s=>document.querySelector(s),v=$('#viewer'),cards={'0':'Fool',I:'Magician',II:'High Priestess',III:'Empress',IV:'Emperor',V:'Hierophant',VI:'Lovers',VII:'Chariot',VIII:'Strength',IX:'Hermit',X:'Wheel of Fortune',XI:'Justice',XII:'Hanged Man',XIII:'Death',XIV:'Temperance',XV:'Devil',XVI:'Tower',XVII:'Star',XVIII:'Moon',XIX:'Sun',XX:'Judgement',XXI:'World',Lab:'Figure studies'}
// Recovered records are restricted to Archive. Leave the Deck selection and Live intact.
const priorDesigns=new Set(window.archiveIndex?.retired)
const knownIDs=new Set(works.map(w=>w.hash))
for(const item of window.archiveIndex?.records||[]){
 if(!knownIDs.has(item.hash)){works.push(item);knownIDs.add(item.hash)}
}
// Media describes what opens. A study or retirement is a separate status.
const mediaMarks={
 'Realm':'M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5M12 12v10',
 'Film':'M2 4h20v16H2z M2 8h20M2 16h20M7 4v4m5-4v4m5-4v4M7 16v4m5-4v4m5-4v4',
 'Live drawing':'M3 17L8 5l9 2 4 11-11 2zM8 5l2 15 7-13M3 17l14-10M8 5l13 13',
 'Still':'M2 4h20v16H2zM2 17l6-6 4 4 3-3 7 6M16 8h2v2h-2z',
 'Concept art':'M3 21l2-6L17 3l4 4L9 19zM5 15l4 4M14 6l4 4M13 21h9',
 'Cover':'M4 2h16v20H4zM8 2v20M11 7h6M11 10h4',
 'Card capture':'M5 2h14v20H5zM12 7l4 5-4 5-4-5z',
 'Asset':'M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5'
}
function mediaKind(w){
 if(w.realm)return 'Realm'
 if(w.type==='Films'||w.media==='video')return 'Film'
 if(['Live','Shipped'].includes(w.state))return 'Still'
 if(w.drawing||w.type==='Interactive')return 'Live drawing'
 return ({Art:'Concept art',Covers:'Cover',Deck:'Card capture',Assets:'Asset'})[w.type]||'Still'
}
const deathRealm=works.find(w=>w.realm&&w.c==='XIII')
const realmURL='motion.html#XIII'
const realmLink='<a class="watchFilm" href="'+realmURL+'">Explore the realm ↗</a>'
function workLink(w){
 if(w.realm)return realmLink
 if(w.type!=='Films'||!/^plates\/[a-f0-9]{18}\.mp4$/.test(w.file))return ''
 return '<a class="watchFilm" href="motion.html#film-'+w.file.slice(7,-4)+'">Watch film ↗</a>'
}
function mediaMark(w){
 const kind=mediaKind(w)
 return '<span class="badge mediaMark"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="bevel"><path d="'+mediaMarks[kind]+'"/></svg>'+kind+'</span>'
}
const chapters=window.conceptSeries||{}
const chapterOrder=Object.keys(cards).flatMap(c=>Object.keys(chapters).filter(k=>chapters[k].c===c))
let chapterKey=''
for(const key of chapterOrder)for(const item of chapters[key].items){
 const match=works.find(w=>w.hash===item.hash)
 if(match)match.series=key
 else works.push(item)
}
function chapterShelf(){
 const shelf=$('#chapters'),g=chapters[chapterKey]
 $('#library').classList.toggle('reading',!!g)
 const index=chapterOrder.indexOf(chapterKey)
 const link=(key,label)=>'<a href="#series-'+key+'">'+esc(label)+'</a>'
 if(g){
  $('#title').textContent=g.label
  $('#trail').textContent='Concept art / Undated · '+g.items.length+(g.items.length===1?' plate':' plates')
  const prev=chapterOrder.at(index-1),next=chapterOrder[(index+1)%chapterOrder.length]
  shelf.innerHTML='<a href="#'+cat+'">← '+esc(cards[cat])+' archive</a><a href="#concepts">All chapters</a>'+link(prev,'‹ '+chapters[prev].label)+link(next,chapters[next].label+' ›')+'<p>'+esc(g.note)+'</p>'
  return
 }
 const visible=chapterOrder.filter(k=>!cat||chapters[k].c===cat)
 shelf.innerHTML=!saved&&visible.length&&(mode==='Art'||cat&&mode==='All work')?'<small>Chapters</small>'+visible.map(k=>link(k,chapters[k].label+' · '+chapters[k].items.length)).join(''):''
}
function archiveState(w){
 const state=w.state==='Live drawing'&&mediaKind(w)==='Still'?'Drawing capture':w.state
 return priorDesigns.has(w.hash)&&state!=='Retired'?'Retired · '+state:state
}
let cat='',mode='All work',rows=[],pinned=new Set(),likes=[],timer,page=0,saved=false
likes=gallerySaves()
for(const w of works)if(/^screening room$/i.test(w.state))w.state='Film'
const mediaList=[...works]
const guideCards=Object.fromEntries((window.guideMedia||[]).map(w=>[w.c,w.name.replace(/^The /,'')]))
const restore=document.createElement('button')
restore.id='restorePicks'
restore.textContent='Add missing curator picks'
restore.onclick=()=>{likes=[...new Set([...likes,...arcanaPicks])];storeLikes();draw()}
$('#title').after(restore)
function storeLikes(){if(!writeIDs('arcanaStars',likes))toast('Saved for this page only. Device storage unavailable.')}
const keys=new Map(mediaList.map((w,i)=>[w.hash,i]))
const byFile=new Map(mediaList.map((w,i)=>[w.file,i]))
// Resolve saved IDs afresh on every visit.
function registerMedia(item){
 // A Live post, a release and a guide may all use one image. Keep the
 // original record intact and accept every previously saved identifier.
 const known=keys.get(item.hash)
 const i=known!==undefined&&mediaList[known].hash===item.hash?known:byFile.get(item.file)
 if(i!==undefined){
   keys.set(item.hash,i)
   if(i>=works.length&&mediaList[i].hash===item.hash)Object.assign(mediaList[i],item)
   byFile.set(item.file,i)
   return i
 }
 const j=mediaList.push(item)-1
 keys.set(item.hash,j)
 byFile.set(item.file,j)
 return j
}
function shippedMedia(releases){
 for(const row of releases)for(const card of row.shots||[]){
  if(!card.file||byFile.has(card.file))continue
  registerMedia({hash:'ship-'+card.file.split('/')[1].split('.')[0],file:card.file,thumb:card.preview,title:card.title,type:'Art',c:card.tag,name:cards[card.tag]||'Site',state:'Shipped',time:Date.parse(row.at)/1000,path:card.file,source:card.title+' · '+row.sha.slice(0,7)})
 }
 for(const row of releases)for(const view of row.views)for(const size of ['wide','phone']){
   const file=view[size],match=/^plates\/([a-f0-9]{18})\.(?:jpg|png)$/.exec(file)
   if(!match||byFile.has(file))continue
   const title=view.label+' · '+(size==='phone'?'Phone':'Desktop')
   registerMedia({hash:'ship-'+match[1],file,thumb:file,title,type:'Art',c:view.tag,name:cards[view.tag]||'Site',state:'Shipped',time:Date.parse(row.at)/1000,path:file,source:title+' · '+row.sha.slice(0,7)})
 }
}
shippedMedia(JSON.parse($('#releases').textContent))
for(const art of window.guideMedia||[])registerMedia(art)
function liveMedia(x,api){
 const file=api+x.src,thumb=api+x.thumb
 const title=x.title,c=cardGuide.code(x.thread)
 return registerMedia({hash:'live-'+x.id,file,thumb,title,name:x.thread,c,state:'Live',type:x.media==='video'?'Films':'Art',source:title+' · '+x.thread,path:x.src.split('/').pop(),time:x.at/1000})
}
function pickButtons(i){
 const tools=document.createDocumentFragment()
 for(const action of ['save','pin']){
   const b=document.createElement('button')
   b.type='button'
   b.dataset[action]=i
   tools.append(b)
 }
 return tools
}
let pinIDs=galleryPins()
try{
 const prior=JSON.parse(sessionStorage.getItem('compareWorks'))
 if(!pinIDs.length&&Array.isArray(prior)){
   pinIDs=prior.map(file=>mediaList[byFile.get(file)]?.hash).filter(Boolean)
   writeIDs('arcanaPins',pinIDs)
 }
 sessionStorage.removeItem('compareWorks')
}catch{}
function resolvePins(){
 // Resolve in memory only. Keep unknown keys while incoming posts load.
 const canonical=list=>[...new Set(list.map(key=>mediaList[keys.get(key)]?.hash??key))]
 likes=canonical(likes)
 pinIDs=canonical(pinIDs)
 pinned=new Set(pinIDs)
}
resolvePins()
function setPins(next){
 pinIDs=next
 if(!writeIDs('arcanaPins',pinIDs))toast('Pinned for this page only. Device storage unavailable.')
 resolvePins()
 sync()
}
function pin(i,ensure=false){
 const w=mediaList[i]
 if(!w)return
 if(!ensure||!pinned.has(w.hash))setPins(nextIDs(pinIDs,w.hash))
}
const shots=[
 ['XIII',deathRealm.title,deathRealm.note],
 ['XV','Pressure','A bead of light gathers beneath the eyelid. The hollow in his thumb draws it closer.'],
 ['III','Watershed','Her face becomes a landscape. Rivers of light begin at the corners of her eyes.'],
 ['I','Umbra','Light bends around a pinch of darkness. A cloud gathers in the receiving hand.'],
 ['III','The red throne','An early study in cobalt, vermilion and pomegranates.'],
 ['XIII','Imprint','The cheek dissolves first. For a moment the last line of a closed eye holds the whole face.'],
 ['VI','Shear','Two faces register the same disturbance in different materials.'],
 ['VII','Crystallize','The path takes shape only where the skater commits his weight.'],
 ['VIII','Counterorbit','Two counter-rotating belts hold a quiet center.']
]
const at=(c,t)=>works.findIndex(x=>x.c===c&&x.title===t)
const id=x=>mediaList.indexOf(x)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
let featureTimer
const motionOK=matchMedia('(prefers-reduced-motion: no-preference)')
function scheduleFeature(){
 clearTimeout(featureTimer)
 if(!motionOK.matches||document.hidden)return
 featureTimer=setTimeout(()=>{
  const root=$('#hero')
  if(root.hidden||root.matches(':focus-within')||v.open||document.querySelector('dialog[open]')||
     (matchMedia('(hover:hover)').matches&&root.matches(':hover'))||root.getBoundingClientRect().bottom<=0||!root.getClientRects().length){
    scheduleFeature();return
  }
  hero(page+1);sync()
 },9500)
}
document.addEventListener('visibilitychange',scheduleFeature)
motionOK.addEventListener('change',scheduleFeature)
function hero(p){
 const root=$('#hero'),prior=root.querySelector(':scope > img:not([data-out])')
 const focused=document.activeElement?.dataset?.page

 page=(p+shots.length)%shots.length
 const [c,t,copy]=shots[page],i=at(c,t)
 if(!['#live','#shipped'].includes(location.hash))cardGuide.select(c)
 const action=works[i].realm?realmLink:`<button data-open="${i}">View artwork &nbsp; ↗</button>${['XV','XIII'].includes(c)?' <a href="../?figure='+(c==='XV'?15:13)+'#top">Open card ↗</a>':''}`
 $('#hero').innerHTML=`<img src="${c==='XV'?'plates/pressure-feature.jpg':works[i].file}" alt=""><div class="actions"><button data-save="${i}"></button><button data-pin="${i}"></button></div><div class="story"><small>${c} &nbsp;/&nbsp; ${['VIII','XIII'].includes(c)?'':'The '}${cards[c]} &nbsp; · &nbsp; ${cardGuide.link(c)}</small><h2>${t}</h2><p>${copy}</p>${action}</div><div class="ctrl"><span>0${page+1} &nbsp; / &nbsp; 0${shots.length}</span><button aria-label="Previous feature" data-page="-1">←</button><button aria-label="Next feature" data-page="1">→</button></div>`
 const incoming=root.querySelector('img')
 if(works[i].realm)incoming.style.objectPosition='50% 34%'
 if(focused)root.querySelector('[data-page="'+focused+'"]')?.focus({preventScroll:true})
 if(prior&&motionOK.matches){
  prior.dataset.out='';prior.style.pointerEvents='none'
  prior.setAttribute('aria-hidden','true')
  root.insertBefore(prior,incoming.nextSibling)
  root.querySelector('.story').animate([{opacity:0},{opacity:1}],{duration:570,easing:'ease-out'})
  const fade=()=>{if(prior.isConnected)prior.animate([{opacity:1},{opacity:0}],{duration:850,easing:'ease-in-out',fill:'forwards'}).onfinish=()=>prior.remove()}
  incoming.decode().then(fade,fade)
 }
 scheduleFeature()

}
function toast(s){$('#toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',2400)}
function sync(){
 $('#compare span').textContent=pinIDs.length;$('#compare').disabled=!pinIDs.length
 updateTools(likes.length,pinIDs.length)
 if(comparing&&v.open)renderComparison()
 for(const pin of document.querySelectorAll('dialog:not(.comparing) [data-pin]')){
   let b=pin.parentNode.querySelector('[data-compare]')
   if(!b){
     b=document.createElement('button')
     b.type='button'
     b.dataset.compare=''
     pin.after(b)
   }
   b.hidden=!pinIDs.length
   b.textContent='Compare '+pinIDs.length
 }
 restore.hidden=!saved||arcanaPicks.every(h=>likes.includes(h))
 document.querySelectorAll('[data-save],[data-pin]').forEach(b=>{
  const saving='save'in b.dataset,i=Number(b.dataset.save??b.dataset.pin)
  markPick(b,saving,saving?likes.includes(mediaList[i].hash):pinned.has(mediaList[i].hash),mediaList[i].title,!!b.closest('.actions,.proofChoice,figcaption'))
  if(!saving&&b.closest('.compareTools'))b.textContent='Unpin'
 })
}
const featured=[deathRealm.title,'Imprint','Counterorbit','Umbra','Shear','Crystallize','First Light','The Fork','Weave · Flat animation','The Emperor · Review','The Fool · Spine','The Star · Spine','The red throne','Nocturne','Portrait 05B','Registration','The orrery','Phase Zero','Portrait 05C','Portrait 06a']
// Retain horizontal position when results, counts and Saved change.
const cardRail=$('#filters'), railBox=document.createElement('div')
railBox.className='railBox'
cardRail.before(railBox)
railBox.append(cardRail)
function railArrow(side,label){
 const b=document.createElement('button')
 b.type='button';b.setAttribute('aria-label',label)
 b.setAttribute('aria-controls','filters')
 b.innerHTML='<svg width="9" height="14" viewBox="0 0 9 14" aria-hidden="true"><path d="'+(side===1?'M1 1l6 6-6 6':'M8 1L2 7l6 6')+'" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>'
 b.onclick=()=>cardRail.scrollBy({left:side*Math.max(120,cardRail.clientWidth*.75),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
 if(side===1)railBox.append(b);else railBox.prepend(b)
 return b
}
const prevCard=railArrow(-1,'Show earlier cards'),nextCard=railArrow(1,'Show more cards')
function railState(){
 const total=Array.from(cardRail.children).reduce((n,c)=>n+c.getBoundingClientRect().width,0)
 prevCard.hidden=nextCard.hidden=total<=railBox.clientWidth+1
 prevCard.disabled=cardRail.scrollLeft<=1
 nextCard.disabled=cardRail.scrollWidth-cardRail.scrollLeft-cardRail.clientWidth<=1
}
cardRail.addEventListener('scroll',railState,{passive:true})
new ResizeObserver(railState).observe(cardRail)
document.fonts.ready.then(railState)
function draw(){
 const q=$('#q').value.trim().toLowerCase(),order=$('#sort').value
 rows=(saved?mediaList:works).filter(w=>(!chapterKey||w.series===chapterKey)&&(!cat||w.c===cat)&&(!saved||likes.includes(w.hash))&&[w.title,w.name,archiveState(w),mediaKind(w),w.type,w.path,chapters[w.series]?.label,chapters[w.series]?.note].join(' ').toLowerCase().includes(q)&&(mode==='All work'||w.type===mode||mode===w.state||(mode==='Retired'&&priorDesigns.has(w.hash))))
 const rank=w=>featured.includes(w.title)?featured.indexOf(w.title):200
 if(chapterKey){
   const order=chapters[chapterKey].items.map(w=>w.hash)
   rows.sort((x,y)=>order.indexOf(x.hash)-order.indexOf(y.hash))
 }else rows.sort((x,y)=>order==='new'?y.time-x.time:order==='old'?x.time-y.time:order==='name'?x.title.localeCompare(y.title):Number(!!x.series)-Number(!!y.series)||rank(x)-rank(y))
 $('#trail').textContent=`Collection  /  ${rows.length} ${rows.length===1?'milestone':'milestones'}`
 const options=saved?{...cards,...Object.fromEntries(Object.entries(guideCards).filter(([c])=>mediaList.some(w=>w.c===c&&likes.includes(w.hash))))}:cards
 if(!['#live','#shipped'].includes(location.hash)){
   const single=rows.length&&rows.every(w=>w.c===rows[0].c)?rows[0].c:''
   cardGuide.select(cat||single||(!saved&&!q?shots[page][0]:''))
 }
 $('#title').textContent=saved?'Saved works':cat?cards[cat]:'Arcana archive'
 $('#archiveRoutes')?.remove()
 if(!saved&&cardGuide.code(cat)){
   const number='0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI'.split(' ').indexOf(cat)
   const site=location.protocol==='file:'?'https://solarecho3.github.io/':'../'
   const studies=location.protocol==='file:'?'':'<a href="index.html?studio='+cat+'#live">Studies ↗</a><a href="workshop.html#workshop/compositions/'+cat+'">Graph ↗</a>'
   const guide=cat==='XIII'?'<a href="deck.html#XIII">Deck ↗</a>'+realmLink:'<a href="motion.html#'+cat+'">Deck ↗</a>'
   $('#title').insertAdjacentHTML('afterend','<div class="cardRoutes" id="archiveRoutes"><a href="'+site+'?figure='+number+'#top">Live drawing ↗</a>'+guide+studies+'</div>')
 }
 $('#hero').hidden=saved||!!cat||!!q
 const rail=$('#filters'), focused=rail.contains(document.activeElement)
 const oldCard=rail.querySelector('.sel')?.dataset.c
 $('#filters').innerHTML=['',...Object.keys(options)].map(c=>`<button data-c="${c}" aria-pressed="${cat===c}" class="${cat===c?'sel':''}">${c?`${c==='Lab'?'':`<b>${c}</b>`}${esc(options[c])}`:'All cards'}</button>`).join('')
 railState()
 const chosen=rail.querySelector('button.sel')
 if(chosen && (oldCard!==cat || focused)){
   const {left,right}=chosen.getBoundingClientRect(), box=rail.getBoundingClientRect()
   if(left<box.left+18 || right>box.right-18)rail.scrollLeft+=left<box.left+18?left-box.left-18:right-box.right+18
   if(focused)chosen.focus({preventScroll:true})
 }
 $('#modes').innerHTML=['All work','Art','Studies','Films','Covers','Deck','Retired',...(saved?['Deck','Live','Shipped'].filter(key=>mediaList.some(w=>w.state===key&&likes.includes(w.hash))):[])].map(t=>`<button aria-pressed="${mode===t}" class="${mode===t?'sel':''}" data-mode="${t}">${t==='Deck'?'Card captures':t==='Art'?'Concept art':t}</button>`).join('')
 chapterShelf()
 $('#results').innerHTML=rows.map((w,n)=>{
  const i=id(w)
  if(chapterKey){
   const plate=chapters[chapterKey].items.find(x=>x.hash===w.hash)
   return '<figure class="folioPlate"><button data-open="'+i+'"><img src="'+plate.file+'" width="'+plate.dimensions[0]+'" height="'+plate.dimensions[1]+'" alt="'+esc(plate.title)+'"></button><figcaption><span>'+String(n+1).padStart(2,'0')+' / '+esc(plate.title)+'</span><button data-save="'+i+'"></button><button data-pin="'+i+'"></button></figcaption>'+fileSeal(plate.file)+'</figure>'
  }
  return `<article><button class="art" data-open="${i}" aria-label="View ${esc(w.title)} · ${mediaKind(w)}"><img src="${esc(w.thumb)}" alt="" loading="lazy">${mediaMark(w)}</button><div class="meta"><b>${w.c}</b>${esc(w.name)} &nbsp; / &nbsp; ${esc(archiveState(w))}${cardGuide.link(w.c)}</div><h3><button data-open="${i}">${esc(w.title)}</button></h3>${workLink(w)}${fileSeal(w.file)}<div class="actions"><button data-save="${i}"></button><button data-pin="${i}"></button></div></article>`
 }).join('')||`<div class="empty">${saved&&!likes.length?'Use ♡ to keep works here on this device.':'No milestones match these filters.'} <button id="reset">Show all ↗</button></div>`
 sync()
}
let active,comparing=false,filmObserver
function artwork(w,grid=false){
 const lazy=grid?'loading="lazy"':''
 if(w.type==='Films'){
   const playback=grid?'preload="none"':matchMedia('(prefers-reduced-motion:reduce)').matches?'':'autoplay'
   return `<video controls playsinline ${playback} muted loop ${grid&&w.thumb?`poster="${esc(w.thumb)}"`:''} aria-label="${esc(w.title)}" data-film="${esc(w.file)}"></video>`
 }
 return `<img ${lazy} src="${esc(w.file)}" alt="${esc(w.title)}">`
}

function assetIndex(key){
 if(!Object.hasOwn(window.fileIDs||{},key))return -1
 const file=(key.startsWith('arcana/')?key.slice(7):'../'+key)
 let i=byFile.get(file)
 if(i===undefined){
   const name=key.split('/').pop()
   const title=name.replace(/[-_]/g,' ').replace(/\.[^.]+$/,'')
   i=registerMedia({file,hash:'file-'+fileIDs[key][0],name:'Hyperhuman',title,path:name,source:key,state:'Archive',type:key.endsWith('.mp4')?'Films':'Art',c:'',thumb:file})
 }
 return i
}
function resolveAsset(){
 const key=new URL(location.href).searchParams.get('asset')
 const i=assetIndex(key)
 if(i<0){toast('This file is unavailable.');return}
 try{
   const visit=JSON.parse(sessionStorage.getItem('guideVisit'))
   sessionStorage.removeItem('guideVisit')
   if(visit?.href===location.href)history.replaceState({...history.state,guideItems:visit.items},'')
 }catch{}
 const w=mediaList[i],items=history.state?.guideItems
 const series=items?.includes(key)?[...new Set(items.map(assetIndex).map(n=>mediaList[n]).filter(Boolean))]:null
 show(i,series)
}
function address(file){
 const u=new URL(location.href)
 const key=file&&assetKey(file)
 if(key&&Object.hasOwn(window.fileIDs||{},key))u.searchParams.set('asset',key)
 else u.searchParams.delete('asset')
 if(u.href!==location.href)history.replaceState(history.state,'',u)
}
let slides=[]
function show(i,series){
 active=i
 const w=mediaList[i]
 slides=series||(rows.includes(w)?rows:w.c?mediaList.filter(x=>x.c===w.c):[w])
 const idx=slides.indexOf(w)
 address(w.file)
 cardGuide.select(w.c)
 v.innerHTML=`<div class="row"><small>${esc(w.name)} &nbsp; / &nbsp; ${idx+1} of ${slides.length}${cardGuide.link(w.c)}</small><div class="buttons"><button data-save="${i}"></button><button data-pin="${i}"></button><a download="${esc(w.path.split('\\').pop())}" href="${esc(originalFilm(w.file))}">${w.type==="Films"?"Original ↗":"Download ↓"}</a><button data-close class="circle" aria-label="Close">×</button></div></div>
 <div class="stage"><figure>${artwork(w)}<figcaption>${esc(w.title)} &nbsp; · &nbsp; ${esc(w.state)}${filePrintRow(w.file)}</figcaption></figure></div>
 <div class="row"><div class="info" title="Asset">${esc(w.source)}</div><div class="buttons"><button data-path>Copy asset link</button><button data-step="-1" class="circle" aria-label="Previous">←</button><button data-step="1" class="circle" aria-label="Next">→</button></div></div>`
 if(w.type==='Films'){
   const link=v.querySelector('a[download]')
   link.textContent='Download ↓'
   link.onclick=async event=>{
     event.preventDefault()
     if(link.dataset.busy)return
     link.dataset.busy='1';link.textContent='Preparing…'
     try{
       const r=await fetch(link.href)
       if(!r.ok)throw Error()
       const a=document.createElement('a')
       a.download=w.file.split('/').pop();a.href=URL.createObjectURL(await r.blob())
       a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
     }catch{toast('Download unavailable. Please try again.')}
     finally{delete link.dataset.busy;link.textContent='Download ↓'}
   }
 }
 if(w.realm){
   const open=v.querySelector('a[download]')
   open.removeAttribute('download');open.href=realmURL;open.textContent='Explore the realm ↗'
 }else if(w.type==='Interactive'){
   const open=v.querySelector('a[download]')
   open.removeAttribute('download');open.textContent='Open study ↗';open.target='_blank';open.rel='noopener'
 }
 if(slides.length<2)v.querySelectorAll('[data-step]').forEach(b=>b.remove())
 if(!v.open)v.showModal()
 sync()
}
function openComparison(){
 if(!pinIDs.length){toast('Pin works with + to compare them here.');return}
 document.querySelectorAll('dialog[open]:not(#viewer)').forEach(d=>d.close())
 if(comparing&&v.open)return
 comparing=true
 v.classList.add('comparing')
 v.innerHTML=`<div class="row"><small aria-live="polite"></small><div class="buttons"><button data-clear>Clear comparison</button><button data-close class="circle" aria-label="Close comparison">×</button></div></div>
 <div class="stage" tabindex="0" aria-label="Pinned works"></div>
 <div class="row"><small>Select an image to zoom. Films have separate playback controls.</small></div>`
 const stage=v.querySelector('.stage')
 // Only play films in view. A viewer who paused a film keeps control.
 if('IntersectionObserver' in window)filmObserver=new IntersectionObserver(entries=>{
   for(const {target:film,isIntersecting} of entries){
     if(!stage.contains(film))continue
     if(!isIntersecting){
       if(!film.paused){film.dataset.resume='';film.pause()}
     }else if(!('visited' in film.dataset)||'resume' in film.dataset){
       film.dataset.visited=''
       delete film.dataset.resume
       if(!matchMedia('(prefers-reduced-motion:reduce)').matches)film.play().catch(()=>{})
     }
   }
 },{root:stage})
 if(!v.open)v.showModal()
 sync()
 stage.focus({preventScroll:true})
}
function renderComparison(){
 if(!pinIDs.length){v.close();return}
 const stage=v.querySelector('.stage')
 v.querySelector('small').textContent='Compare '+pinIDs.length
 // Keep zoom, focus and film position when a pin is added, removed or resolved later.
 const existing=new Map([...stage.children].map(el=>[el.dataset.key,el]))
 for(const [key,el] of existing){
   if(pinned.has(key)&&el.dataset.file===(mediaList[keys.get(key)]?.file||''))continue
   const film=el.querySelector('video')
   if(film){filmObserver?.unobserve(film);film.pause()}
   el.remove()
   existing.delete(key)
 }
 pinIDs.forEach((key,index)=>{
   let item=existing.get(key)
   if(!item){
     const i=keys.get(key),w=mediaList[i]
     item=document.createElement('figure')
     item.dataset.key=key
     item.dataset.file=w?.file||''
     if(w){
       item.innerHTML=`<div class="compareMedia">${artwork(w,true)}</div><figcaption><span class="compareTools"></span><span>${esc(w.title)} · ${esc(w.state)}${cardGuide.link(w.c)}${fileSeal(w.file)}</span></figcaption>`
       item.querySelector('.compareTools').append(pickButtons(i))
       const film=item.querySelector('video')
       if(film)filmObserver?.observe(film)
     }else{
       item.innerHTML='<div class="compareMedia">Awaiting media</div><figcaption><button data-unpin>Unpin</button></figcaption>'
     }
   }
   if(stage.children[index]!==item)stage.insertBefore(item,stage.children[index]||null)
 })
}
function step(n){if(slides.length>1)show(id(slides[(slides.indexOf(mediaList[active])+n+slides.length)%slides.length]),slides)}
v.onclose=()=>{
 if(history.state?.guideItems&&history.length>1){history.back();return}
 address(null)
 comparing=false
 filmObserver?.disconnect()
 filmObserver=null
 v.classList.remove('comparing')
 v.innerHTML=''
 if(saved){
   draw()
   if(!comparing&&rows.includes(mediaList[active]))cardGuide.select(mediaList[active].c)
 }
}
// Consume only the inbox destination, keeping ordinary navigation and Back intact.
function inboxTarget(param){
 const url=new URL(location.href),target=url.searchParams.get(param)
 if(target!==null){
  url.searchParams.delete(param)
  history.replaceState(history.state,'',url)
 }
 return target
}
function route(){
 let h=location.hash.slice(1);saved=h==='saved';cat=Object.hasOwn(cards,h)?h:''
 chapterKey=h.startsWith('series-')&&Object.hasOwn(chapters,h.slice(7))?h.slice(7):''
 if(chapterKey)cat=chapters[chapterKey].c
 $('#archive').classList.toggle('sel',!saved);$('#savedLink').classList.toggle('sel',saved)
 mode=h==='concepts'?'Art':['films','media','screening'].includes(h)?'Films':'All work';$('#q').value='';$('#sort').value='featured';draw()
 if(mode==='Films'||h==='concepts')requestAnimationFrame(()=>{if(mode==='Films'||h==='concepts')$('#filters').scrollIntoView({block:'start',behavior:'instant'})})
 else window.scrollTo(0,0)
 if(/^pin-[0-9a-f]{18}$/.test(h)){
  const i=works.findIndex(w=>w.hash.slice(0,18)===h.slice(4))
  history.replaceState(null,'','#home')
  if(i>=0)pin(i,true)
 }
 const work=h==='home'&&inboxTarget('work')
 if(work){
  const i=works.findIndex(w=>w.hash===work)
  if(i>=0)show(i);else toast('This work is no longer in the collection')
 }
 if(new URL(location.href).searchParams.has('asset'))resolveAsset()
 if(h==='weave')show(at('III','Weave · Flat animation'))
 if(h==='faces'){
   const portraits=[at('Lab','Portrait 05B'),at('Lab','Portrait 05C')].map(i=>works[i].hash)
   setPins([...new Set([...portraits,...pinIDs])])
   openComparison()
 }
 if(h==='compare'){history.replaceState(null,'','#home');openComparison()}
}
document.addEventListener('click',async e=>{
 if(e.target.closest('figure img')){e.target.closest('figure').classList.toggle('zoom');return}
 let b=e.target.closest('button');if(!b)return
 const d=b.dataset
 if('page'in d){hero(page+Number(d.page));sync()}
 if('open'in d)show(+d.open)
 if('c'in d){chapterKey='';cat=d.c;if(!saved)history.replaceState(null,'','#'+(cat||'home'));draw()}
 if('mode'in d){if(['#films','#media','#screening','#concepts'].includes(location.hash))history.replaceState(null,'','#home');mode=d.mode;draw()}
 if('pin'in d)pin(+d.pin)
 if('save'in d){let h=mediaList[+d.save].hash;likes=likes.includes(h)?likes.filter(x=>x!==h):[...likes,h];storeLikes();if(saved&&!v.open)draw();else sync()}
 if('path'in d){try{await navigator.clipboard.writeText(new URL(viewerLink(mediaList[active].file),location.href).href);b.textContent='Copied'}catch{let r=document.createRange();r.selectNodeContents(v.querySelector('.info'));getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Press Ctrl+C'}}
 if('close'in d)v.close()
 if('clear'in d)setPins([])
 if('step'in d)step(+d.step)
 if(b.id==='compare'||'compare'in d)openComparison()
 if('unpin'in d)setPins(pinIDs.filter(key=>key!==b.closest('figure').dataset.key))
 if(b.id==='reset'){history.replaceState(null,'','#home');route()}
})
// The active element can be BODY after a slide change or a native video control.
 // Listen outside each replaced subtree and leave browser shortcuts and Escape alone.
function bindSlides(box,move){
 window.addEventListener('keydown',e=>{
   if(!box.open||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.isComposing||
      (e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||document.fullscreenElement)return
   if(box===v&&comparing)return
   e.preventDefault()
   e.stopPropagation()
   move(e.key==='ArrowLeft'?-1:1)
   box.querySelector('.circle[aria-label^="Close"]')?.focus({preventScroll:true})
 },true)
}
bindSlides(v,step)
document.addEventListener('keydown',e=>{

 if(!v.open&&!['#live','#shipped'].includes(location.hash)&&e.key==='/'&&e.target!==$('#q')){e.preventDefault();$('#q').focus()}
})
$('#q').oninput=draw;$('#sort').onchange=draw;onhashchange=route
$('footer').innerHTML=`<span>Hyperhuman &nbsp; / &nbsp; Archive</span><span>${works.length} milestones · ${Math.round(works.reduce((t,w)=>w.size+t,0)/1e6)} MB of studies</span>`
hero(0);route()
function refreshSelection(){
 likes=gallerySaves();pinIDs=galleryPins();resolvePins()
 if(saved)draw();else sync()
}
addEventListener('storage',e=>{if(!e.key||['arcanaPins','arcanaStars'].includes(e.key))refreshSelection()})
addEventListener('pageshow',e=>{if(e.persisted)refreshSelection()})

;(()=>{
const offline=location.protocol==='file:',api=""
if(offline)return
const ui=document.createElement('section');ui.id='incoming';ui.hidden=true
ui.innerHTML=`<div class="line"><div><small id="connection" role="status">Connecting</small><h1>Live studies</h1></div></div>
<p>Follow the threads you want to see. Open a work to mark it viewed.</p>
<div class="streambar"><button data-tab="all">All threads</button><button data-tab="watch">Watching</button><button data-tab="new">Unseen</button><button id="ack">Mark visible as seen</button></div>
<div class="inbox"><div id="threads"></div><div id="incomingGrid"></div></div>`
$('main').after(ui)
let data=[],liveKey='',wasUp=false,viewerList=[],shown,tab='all',thread='',seen={},watch=[],loaded=false
const dlg=document.createElement('dialog');dlg.id='arrivalView';ui.after(dlg)
const get=k=>{try{return JSON.parse(localStorage['studio.'+k])}catch{return null}}
const put=(k,x)=>{try{localStorage['studio.'+k]=JSON.stringify(x)}catch{}}
watch=get('watch')||[];seen=get('seen')||{};tab=get('tab')||'all';thread=get('thread')||''
let reviewed=''
const interesting=x=>watch.includes(x.thread),unread=x=>seen[x.id]!==x.version
const relevant=x=>tab==='watch'?interesting(x):tab==='new'?unread(x):tab==='thread'?thread===x.thread:true
// Preserve subscription IDs even when a non-card lane gets a display number.
const threadName=t=>t==='Portrait lab'?'00 · Portrait Lab':t==='Studio'?'000 · Studio':t==='II · Priestess'?'II · High Priestess':t
const group=t=>t==='Portrait lab'?1:t==='Studio'?2:0
const sequence=t=>['0','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX','XXI'].indexOf(cardGuide.code(t))
const rowsNow=()=>data.filter(relevant).sort((a,b)=>group(a.thread)-group(b.thread))
const time=x=>new Date(x.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
function stamp(){
 const count=data.filter(x=>unread(x)&&(!watch.length||interesting(x))).length
 $('#arrivals b').textContent=count?count:''
 document.title=(count?'('+count+') ':'')+'Hyperhuman · Arcana Archive'
}
function studyLink(x){
 // Previously cached feeds linked to shipment history or a card bio.
 // Keep links specific to the actual study or its attached media.
 return x.link===realmURL||/^(?:motion\.html#[a-z][a-z0-9-]*|\.\.\/\?figure=\d{1,2}#top)$/.test(x.link) ? x.link : x.src
}
function studyAction(x,viewer=false){
 const href=studyLink(x),original=href===api+x.src
 const label=original ? (x.media==='video'?'Open film':'Open image') : href===realmURL?'Explore the realm':'Open study'
 const link='<a class="studyLink" href="'+esc(originalFilm(href))+'" target="_blank" rel="noopener">'+label+' ↗</a>'
 if(viewer&&!original)return link+'<a href="'+esc(originalFilm(api+x.src))+'" target="_blank" rel="noopener">Full size ↗</a>'
 return link
}
function receipt(x){
 const r=window.releaseBadge?.get(x.version)
 if(!r)return ''
 const date=new Date(r.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
 return '<a href="#shipped" style="color:var(--accent)">Shipped · '+date+' ↗</a>'
}
function showConnection(){
 if(!wasUp)return
 const count=rowsNow().length
 const mode=tab==='thread'?threadName(thread):tab==='watch'?'Watching':tab==='new'?'Unseen':'All threads'
 const el=$('#connection')
 el.textContent='●  Snapshot  /  '+mode+'  /  '+count+(count!==data.length?' of '+data.length:'')+' works'
 if(tab!=='all'){
   const reset=document.createElement('button')
   reset.type='button'
   reset.textContent='Show all threads'
   reset.style.cssText='margin-left:1em;text-decoration:underline;color:inherit;font:inherit'
   reset.onclick=()=>pick('all')
   el.append(reset)
 }
}
function display(){
 showConnection()
 stamp();if(ui.hidden)return
 const focus=ui.contains(document.activeElement)?document.activeElement.dataset.keep:null
 const threads=[...new Set([...data.map(x=>x.thread),...watch])].sort((a,b)=>group(a)-group(b)||sequence(a)-sequence(b)||a.localeCompare(b))
 const requested=new URLSearchParams(location.search).get('studio')
 if(requested&&location.hash==='#live'&&data.length){
   const match=threads.find(t=>cardGuide.code(t)===requested)
   history.replaceState(null,'','index.html#live')
   if(match){tab='thread';thread=match}
   else{tab='all';thread='';toast('No studies for this card yet')}
 }
 $('#threads').innerHTML=threads.map((t,i)=>{
 const n=data.filter(x=>x.thread===t&&unread(x)).length,w=watch.includes(t),label=esc(threadName(t))
 return `<div class="topic" data-section="${group(t)}"><button data-keep="star${i}" data-watch="${i}" aria-label="${w?'Unfollow':'Follow'} ${label}" aria-pressed="${w}">${w?'★':'☆'}</button><button data-keep="pick${i}" data-choose="${i}" aria-pressed="${tab==='thread'&&thread===t}">${label} <b>${n||''}</b></button></div>`
 }).join('')
 $('#threads').onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.watch!==undefined){
   const t=threads[+b.dataset.watch];watch=watch.includes(t)?watch.filter(x=>x!==t):[...watch,t]
   put('watch',watch);display()
  }else pick('thread',threads[+b.dataset.choose])
 }
 for(const b of ui.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',b.dataset.tab===tab)
 const list=rowsNow()
 cardGuide.select(tab==='thread'?thread:reviewed||(list.length&&list.every(x=>x.thread===list[0].thread)?list[0].thread:''))
 $('#ack').disabled=!list.some(unread)
 $('#incomingGrid').innerHTML=list.map((x,i)=>`<article><button class="art" data-choice="${i}" data-keep="x${x.id}" aria-label="Inspect ${esc(x.title)}"><img loading="lazy" src="${api+x.thumb}" alt="">${mediaMark(x)}</button><div class="meta">${esc(threadName(x.thread))} ${receipt(x)} ${unread(x)?'<b>NEW</b>':''}</div><h3><button data-choice="${i}">${esc(x.title)}</button></h3><p>${esc(x.note)}</p><div class="when">${time(x)}${cardGuide.link(x.thread)} ${studyAction(x)}</div></article>`).join('')||`<div class="empty">${!wasUp?'Waiting for the feed.':tab==='watch'?'Select a star beside any thread to follow it here.':tab==='new'?'Everything here has been viewed.':'Waiting for the first proof.'}</div>`
 $('#incomingGrid').querySelectorAll('article').forEach((a,i)=>{
   const x=list[i],actions=document.createElement('div')
   if(group(x.thread)&&i&&list[i-1].thread!==x.thread){
     const divider=document.createElement('h3')
     divider.className='laneLabel';divider.textContent=threadName(x.thread)
     a.before(divider)
   }
   actions.className='actions'
   actions.append(pickButtons(liveMedia(x,api)))
   actions.insertAdjacentHTML('beforeend',fileSeal(api+x.src,x.sha256))
   a.append(actions)
 })
 sync()
 if(focus)ui.querySelector('[data-keep="'+focus+'"]')?.focus({preventScroll:true})
 $('#incomingGrid').onclick=e=>{let el=e.target.closest('[data-choice]');if(!el)return;viewerList=list;inspect(+el.dataset.choice)}
}
function pick(t,s=''){reviewed='';tab=t;thread=s;put('tab',t);put('thread',s);display()}
for(const b of ui.querySelectorAll('[data-tab]'))b.onclick=()=>pick(b.dataset.tab)
$('#ack').onclick=()=>{for(const x of rowsNow())seen[x.id]=x.version;put('seen',seen);display()}
function inspect(i){
 shown=(i+viewerList.length)%viewerList.length
 const orig=viewerList[shown],x=data.find(y=>y.id===orig.id)||orig
 reviewed=x.thread
 cardGuide.select(reviewed)
 dlg.dataset.title=x.title;const url=api+x.src
 dlg.innerHTML=`<div class="row"><small>${esc(threadName(x.thread))} &nbsp; / &nbsp; ${time(x)}${cardGuide.link(x.thread)}</small><div class="buttons">${studyAction(x,true)}<button class="circle" aria-label="Close review" id="leave">×</button></div></div><div class="stage"><figure>${x.media==='video'?'<video controls '+(matchMedia('(prefers-reduced-motion:reduce)').matches?'':'autoplay')+' playsinline loop muted data-film="'+url+'"></video>':'<img alt="'+esc(x.title)+'" src="'+url+'">'}<figcaption>${esc(x.title)} &nbsp; · &nbsp; ${esc(x.note)}${filePrintRow(url,x.sha256)}</figcaption></figure></div><div class="row"><small>${shown+1} of ${viewerList.length}</small><div class="buttons"><button class="circle" id="older" aria-label="Previous">←</button><button class="circle" id="newer" aria-label="Next">→</button></div></div>`
 dlg.querySelector('.buttons').prepend(pickButtons(liveMedia(x,api)))
 sync()
 if(!dlg.open)dlg.showModal()
 $('#leave').onclick=()=>dlg.close();$('#older').onclick=()=>inspect(shown-1);$('#newer').onclick=()=>inspect(shown+1)
 const media=dlg.querySelector('img,video')
 media.addEventListener(x.media==='video'?'loadeddata':'load',()=>{seen[x.id]=x.version;put('seen',seen);stamp()},{once:true})
}
dlg.onclose=()=>{dlg.innerHTML='';display()}
bindSlides(dlg,n=>inspect(shown+n))
function change(){
 const open=location.hash==='#live'
 ui.hidden=!open;$('main').hidden=open;$('#compare').hidden=false
 if(open){$('nav a').classList.remove('sel');if(v.open)v.close()}else if(dlg.open)dlg.close()
 $('#arrivals').classList.toggle('sel',open);display()
}
addEventListener('hashchange',change);change()
addEventListener('storage',e=>{if(e.key==='studio.watch'||e.key==='studio.seen'){seen=get('seen')||{};watch=get('watch')||[];display()}})
let pending=false
async function refresh(){
 if(pending)return
 pending=true
 try{
 const res=await fetch(api+'updates.json?v=realm25-8a87dcb',{cache:'no-store',signal:AbortSignal.timeout(5000)})
 if(!res.ok)throw Error()
 const next=await res.json()
 const key=next.map(x=>x.id+x.version+x.title+x.note+x.thread+x.at+(x.link||"")).join('|')
 const arrivals=next.filter(x=>!data.some(y=>x.id===y.id&&x.version===y.version)&&(!watch.length||interesting(x))&&unread(x))

 if(liveKey!==key||!wasUp){
   data=next;liveKey=key;wasUp=true
   for(const x of data)liveMedia(x,api)
   const post=location.hash==='#live'&&inboxTarget('post')
   if(post){
    const i=data.findIndex(x=>x.id===post)
    if(i>=0){viewerList=data.slice();inspect(i)}else toast('This post is no longer in Live')
   }
   resolvePins()
   if(saved&&!v.open)draw();else sync()
   if(loaded&&arrivals.length&&!dlg.open&&!v.open)toast(arrivals[0].thread+'  ·  '+arrivals[0].title+(arrivals.length>1?'  +'+(arrivals.length-1):''))
   loaded=true
   let anchor=[...ui.querySelectorAll('article .art')].find(b=>b.getBoundingClientRect().top>=0)
   const keep=anchor?.dataset.keep,y=anchor?.getBoundingClientRect().top
   display()
   if(scrollY>200&&keep&&!dlg.open){let node=ui.querySelector('[data-keep="'+keep+'"]');if(node)scrollBy(0,node.getBoundingClientRect().top-y)}
 }
 }catch{wasUp=false;$('#connection').textContent='Snapshot unavailable · reload to retry'}
 finally{pending=false}
}
refresh();document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
})()
;
;
// Local release history, independently populated from successful Pages runs.
;(()=>{
 const el=document.createElement('section')
 el.id='shipments';el.hidden=true
 document.querySelector('footer').before(el)
 const css=document.createElement('style')
 css.textContent=`#shipments{padding:clamp(25px,5vw,72px) var(--space);font-family:"Hyperhuman Mono",monospace}
 #shipments h1{font-size:clamp(34px,4vw,64px);margin:6px 0 14px;line-height:1.05;letter-spacing:-.035em}
 #shipments small,#shipments time,#shipments p{color:var(--faint);font-size:13px;line-height:1.5}
 #shipments .signal,#shipments a{color:var(--accent)}
 #shipments a:hover{text-decoration:underline}
 #shipments .realmFeature{display:flex;align-items:center;gap:clamp(14px,3vw,44px);padding:14px 0;margin:15px 0;border-block:1px solid var(--stroke)}
 #shipments .realmFeature img{width:min(26vw,195px);height:126px;object-fit:cover}
 #shipments .realmFeature strong{display:block;font:normal clamp(20px,2vw,28px) var(--hh);color:var(--fg);margin:5px 0}
 #shipments .realmFeature span{font-size:14px}
 #hero .story .watchFilm{display:inline-flex;align-items:center;color:var(--accent);font:14px var(--hh);min-height:38px;border-bottom:1px solid #aa8859}
 #shipments .shipgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,355px),1fr));gap:28px 20px;margin:22px 0 55px}
 #shipments .shipgrid article{min-width:0}
 #shipments .shipdates{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));gap:14px;margin:15px 0 0;padding-top:12px;border-top:1px solid var(--stroke)}
 #shipments .shipdates dt{font-size:11px;text-transform:uppercase;letter-spacing:.1em;color:var(--faint)}
 #shipments .shipdates dd{margin:5px 0 0;font-size:12px}
 #shipments .shipdates time{display:block;color:var(--fg);margin-bottom:4px;font-size:12px}
 #shipments .shipgrid img{width:100%;height:100%;display:block;object-fit:contain;background:#030509}
 #shipments .capture{display:block;width:100%;aspect-ratio:1.65;overflow:hidden;position:relative}
 #shipments .capture img{position:absolute;inset:0}
 #shipments h3{margin:14px 0 4px;font-size:20px}
 #shipments .shipbar{display:flex;flex-wrap:wrap;gap:7px;margin:17px 0}
 #shipments button:not(.capture),#shipments input,#shipments select{border:1px solid var(--stroke);padding:8px 12px;background:#101318;font:inherit;max-width:100%}
 #shipments .entryline{display:grid;grid-template-columns:minmax(155px,19%) 1fr auto;gap:20px;align-items:center;border-top:1px solid var(--stroke);padding:16px 0;overflow-wrap:anywhere}
 #shipments .entryline button{padding:3px 8px;margin:6px 8px 0 0;font-size:12px}
 #shipments .entryline time{display:block}
 #shipments .entryline .miniatures{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}
 #shipments .entryline .miniature{width:min(154px,43%);padding:0;border:1px solid var(--stroke);position:relative;background:#05070a;margin:0}
 #shipments .miniature img{display:block;width:100%;height:auto;aspect-ratio:1.78;object-fit:contain}
 #shipments .entryline .miniature:is(:hover,:focus-visible){border-color:var(--accent)}
 #shipments .miniature span{display:block;text-align:left;font:10px var(--hh);padding:4px 6px;color:#9eb1c1}
 #shipments .miniature:hover span{color:var(--accent)}
 #shipments #proofOnly{min-height:34px;color:var(--accent)}
 #shipments #proofOnly[aria-pressed=true]{background:#283942;color:white}
 @media(max-width:760px){#shipments .entryline .miniatures{flex-wrap:nowrap;overflow-x:auto}#shipments .entryline .miniature{flex:0 0 43%}#shipments .entryline>div{min-width:0}}
 #shipments button:hover{color:var(--accent)}
 #shipments .shipbar input{width:min(100%,400px)}
 #proofBox{padding:0;background:#080a0d;border:1px solid var(--stroke);width:fit-content;max-width:96vw;color:var(--fg)}
 #proofBox::backdrop{background:#000e}
 #proofBox img{max-width:94vw;max-height:78vh;display:block;object-fit:contain;margin:auto}
 #proofBox div{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;gap:18px;flex-wrap:wrap}
 @media(max-width:760px){#shipments .entryline{grid-template-columns:1fr;gap:8px}#shipments .shipbar>*{font-size:14px}#shipments .shipgrid{margin-bottom:35px}}`
 document.head.append(css)
 el.innerHTML=`<small class="signal">GITHUB PAGES &nbsp; / &nbsp; PRODUCTION</small><h1>Recent</h1>
 <a href="?log=1#shipped" id="jumpLog">Release Log ↓</a>
 <p id="shippedAt"></p><div id="shipCurrent" class="shipgrid"></div>
 <div class="line"><h2 id="releaseLog" tabindex="-1" style="scroll-margin-top:130px">Release Log</h2><a href="https://solarecho3.github.io/" target="_blank" rel="noopener">Open site ↗</a></div>
 <div class="shipbar"><select id="shipCard" aria-label="Filter by card"></select><input id="shipSearch" type="search" aria-label="Search releases" placeholder="Search change or commit"></div>
 <p id="shipCount"></p><div id="shipRows"></div>
 <dialog id="proofBox"><img alt=""><div><span></span><button type="button">Close ×</button></div></dialog>`
 const find=s=>el.querySelector(s),box=find('dialog'),link=document.querySelector('#shipped')
 const options={All:"All cards",...Object.fromEntries(Object.entries(cards).filter(([k])=>k!=="Lab").map(([k,v])=>[k,k+" · "+v])),Arcana:"Arcana",Site:"Site"}
 const select=find('select'),search=find('input')
 let data=JSON.parse(document.getElementById('releases').textContent)
 function receipts(){
   const filter=select.value
   select.replaceChildren()
   for(const tag of ['All',...Object.keys(options).filter(t=>t!=='All')]){
     if(tag==='All'||data.some(r=>r.tags.includes(tag)))select.add(new Option(options[tag],tag))
   }
   if(filter&&[...select.options].some(o=>o.value===filter))select.value=filter
   shippedMedia(data);resolvePins()
   window.releaseBadge=new Map()
   for(const row of data)for(const view of row.views)for(const version of view.versions||[])window.releaseBadge.set(version,row)
 }
 receipts()
 const date=at=>new Date(at).toLocaleString('en-US',{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'})
 const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const repo='https://github.com/solarecho3/solarecho3.github.io'
 if(!data.some(r=>r.views.some(v=>v.realm))){
   find('h1').insertAdjacentHTML('afterend',`<a class="realmFeature" href="${realmURL}"><img src="${deathRealm.thumb}" alt=""><span><small>Archive · XIII · First-person walk</small><strong>${esc(deathRealm.title)}</strong>Explore the realm ↗</span></a>`)
 }
 const refs=r=>'<a target="_blank" rel="noopener" href="'+repo+'/commit/'+r.sha+'">'+r.sha.slice(0,7)+'</a> · <a target="_blank" rel="noopener" href="'+repo+'/actions/runs/'+r.run+'">Pages ↗</a>'
 function milestones(tag,latest){
   const first=data.findLast(row=>row.first?.includes(tag))
   const stamp=(label,r)=>'<div><dt>'+label+'</dt><dd>'+(r?'<time datetime="'+r.at+'">'+date(r.at)+'</time>'+refs(r):'Unverified')+'</dd></div>'
   return '<dl class="shipdates">'+stamp('First ship',first)+stamp('Last ship',latest)+'</dl>'
 }
 function watch(v){
   if(v.realm)return realmLink
   if(v.tag==='VI'&&v.label.includes('Filigree'))return '<a href="../?figure=6#top">Open card ↗</a>'
   if(v.label==='The Hermit · Vault'||v.label==='Eclipse · Penumbra')
     return '<a href="../?figure='+(v.tag==='IX'?9:1)+'#top">Open card ↗</a>'
   if(v.label==='Circuit II + Arc Light')return '<a href="motion.html#livewire">Circuit II ↗</a> <a href="motion.html#arc-light">Arc Light ↗</a>'
   const key={"Aphelion · Crystallize":"crystallize","Eclipse · Umbra":"umbra","Strength · Counterorbit":"counterorbit","Regalia in Motion":"regalia-motion","Harmonic Woven":"woven","Scintilla Outflow":"outflow"}[v.label]
   return key?'<a href="motion.html#'+key+'" style="margin:auto 6px">Watch ↗</a>':''
 }
 function releaseLink(tag){
   if(tag==='Arcana')return '<a href="https://solarecho3.github.io/arcana/" target="_blank" rel="noopener">Open Arcana ↗</a>'
   if(tag==='Site')return '<a href="https://solarecho3.github.io/" target="_blank" rel="noopener">Open site ↗</a>'
   return cardGuide.link(tag)
 }
 function preview(v){
   const buttons=['wide','phone'].filter(k=>v[k]).map(k=>{
     const label=k==='wide'?'Desktop':'Phone'
     return '<button data-shot="'+v[k]+'" data-viewport="'+k+'" data-caption="'+esc(v.label)+' · '+v.kind+' · '+label+'" aria-label="'+label+' · '+esc(v.label)+'">'+label+'</button>'
   })
   return '<div class="proofStrip">'+buttons.join('')+'</div>'
 }
 function historyView(v){
   if(!v.wide&&!v.phone)return ''
   return '<div class="releaseView"><div class="releaseTitle"><small>'+esc(v.label)+' · '+v.kind+'</small>'+releaseLink(v.tag)+'</div>'+preview(v)+'</div>'
 }
 function render(){
   const seen=new Set()
   let current=''
   for(const r of data)for(const v of r.views){
     if(seen.has(v.tag)||v.tag==='Site')continue
     seen.add(v.tag)
     if(!v.wide&&!v.phone)continue
     const url=v.wide||v.phone
     current+='<article><button class="capture" data-shot="'+url+'" data-caption="'+esc(v.label)+' · '+v.kind+'"><img alt="'+esc(v.label)+'" src="'+url+'"></button><div class="releaseInfo"><div class="releaseTitle"><h3>'+options[v.tag]+'</h3>'+releaseLink(v.tag)+'</div><div class="releaseNote"><span class="signal">'+esc(v.label)+'</span>'+watch(v)+'</div></div>'+milestones(v.tag,r)+preview(v)+'</article>'
   }
   find('#shippedAt').textContent='Release snapshot · '+date(data[0].at)+' · '+data[0].sha.slice(0,7)+' · Local time'
   find('#shipCurrent').innerHTML=current
   rows()
   insertControls(find('#shipCurrent'))
 }
 function insertControls(root){
   for(const b of root.querySelectorAll('button[data-shot]:not(.capture,.miniature)')){
     const tools=document.createElement('span')
     tools.className='proofChoice'
     b.before(tools)
     tools.append(b,pickButtons(byFile.get(b.dataset.shot)))
   }
   sync()
 }
 for(const r of data)if(!r.shots?.length)r.shots=r.views.filter(v=>v.wide||v.phone).map(v=>({file:v.wide||v.phone,preview:v.wide||v.phone,title:v.label,tag:v.tag}))
 find('#jumpLog').onclick=e=>{
   e.preventDefault()
   find('#releaseLog').focus({preventScroll:true})
   find('#releaseLog').scrollIntoView({block:'start',behavior:'instant'})
 }
 const proofOnly=document.createElement('button')
 proofOnly.id='proofOnly'
 proofOnly.textContent='With images'
 proofOnly.setAttribute('aria-pressed','false')
 search.after(proofOnly)
 proofOnly.onclick=()=>{proofOnly.setAttribute('aria-pressed',String(proofOnly.getAttribute('aria-pressed')!=='true'));rows()}
 function thumbnails(r){
   if(!r.shots?.length)return ''
   return '<div class="miniatures">'+r.shots.map(s=>'<button class="miniature" data-shot="'+s.file+'" data-caption="'+esc(s.title)+'" aria-label="View '+esc(s.title)+'"><img loading="lazy" decoding="async" src="'+s.preview+'" alt=""><span>'+esc(s.tag)+' · '+(s.cover?'Cover':s.title.endsWith('Preview')?'Preview':'Capture')+'</span></button>').join('')+'</div>'
 }
 function rows(){
   cardGuide.select(select.value)
   const list=data.filter(r=>(proofOnly.getAttribute('aria-pressed')!=='true'||r.shots?.length)&&(select.value==='All'||r.tags.includes(select.value))&&[r.title,r.sha,...r.views.map(v=>v.label)].join(' ').toLowerCase().includes(search.value.toLowerCase().trim()))
   find('#shipCount').textContent=list.length+' successful deployments · Local time · Covers identify earlier releases without a capture.'
   find('#shipRows').innerHTML=list.map(r=>'<div class="entryline"><div><small class="signal">'+r.tags.join(' / ')+'</small><time datetime="'+r.at+'">'+date(r.at)+'</time></div><div>'+thumbnails(r)+esc(r.title)+r.views.map(historyView).join('')+'</div><div>'+refs(r)+'</div></div>').join('')
   insertControls(find('#shipRows'))
 }
 el.onclick=e=>{
  const b=e.target.closest('[data-shot]')
  if(!b)return
  box.querySelector('img').src=b.dataset.shot
  box.querySelector('img').alt=box.querySelector('span').textContent=b.dataset.caption
  box.querySelectorAll('[data-pin],[data-save],[data-compare]').forEach(b=>b.remove())
  const i=byFile.get(b.dataset.shot),tag=mediaList[i]?.c
  box.querySelector('span').after(pickButtons(i))
  box.querySelector('span').insertAdjacentHTML('beforeend',cardGuide.link(tag)+filePrintRow(b.dataset.shot))
  cardGuide.select(tag)
  sync()
  box.showModal()
 }
 box.querySelector('button').onclick=()=>box.close()
 box.onclick=e=>{if(e.target===box)box.close()}
 select.onchange=search.oninput=rows
 function route(){
   const open=location.hash==='#shipped'
   el.hidden=!open
   link.classList.toggle('sel',open)
   if(open){
    document.querySelector('main').hidden=true
    document.querySelector('#archive').classList.remove('sel')
    const sha=inboxTarget('release')
    const matches=sha&&/^[0-9a-f]{7,40}$/i.test(sha)?data.filter(r=>r.sha.startsWith(sha.toLowerCase())):[]
    if(matches.length===1){
     select.value='All'
     search.value=matches[0].sha
    }else if(sha)toast('No unique release found for this commit')
    render()
    const reveal=()=>requestAnimationFrame(()=>{
     const row=find('#shipRows').firstElementChild
     if(!row||el.hidden||search.value!==matches[0].sha)return
     row.style.outline='1px solid var(--accent)'
     row.scrollIntoView({block:'center',behavior:'instant'})
    })
    if(matches.length===1){
     // The browser first scrolls to the #shipped navigation link on load.
     if(document.readyState==='complete')reveal()
     else window.addEventListener('load',reveal,{once:true})
    }
   }else if(box.open)box.close()
 }
 addEventListener('hashchange',route);route();
})()
