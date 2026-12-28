// Canonical navigation for the archive, studio ledger, media and art briefs.
;(()=>{
const q=s=>document.querySelector(s)
const offline=location.protocol==='file:',legacy=location.port==='18773'
const home='',gallery=!!q('#library'),roadmap=!!q('#ledger'),workshop=!!q('#foundry'),studio=workshop||roadmap||!!q('#process'),player=!!q('#book')
const target=gallery?'':home+'index.html',show=player?'':home+'motion.html'
if(!offline){
 let a=q('header .brand')
 if(!a&&q('header>b')){const b=q('header>b');a=document.createElement('a');b.before(a);a.append(b);a.className='brand';a.style.cssText='color:inherit;padding:0'}
 if(a)a.href='/'
}
const deckPage=!!q('#layout')
const nav=q('header nav')
const slot=(url,title,id,sel=false)=>'<a id="'+id+'" href="'+url+'"'+(sel?' class="sel" aria-current="page"':'')+'>'+title+'</a>'
nav.innerHTML=slot(home+'deck.html#0','Deck','brief')+
 slot(target+'#home','Archive','archive')+
 slot(offline?home+'workflow.html':home+'workshop.html','Studio <b></b>','arrivals',studio)+
 (offline?'':slot(target+'#shipped','Activity','activity',!!q('#chart')))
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
   return n?'<a class="cardGuide" href="'+home+'deck.html#'+n+'" aria-label="Deck · '+n+'">Deck ↗</a>':''
 },
 select(value){
   const n=code(value)
   for(const a of document.querySelectorAll('#brief')){
     a.href=home+'deck.html#'+(n||'0')
     a.title=n?'Deck · '+n:'Deck'
   }
 }
}
// Keep old study and release addresses usable from the two parent sections.
const sub=document.createElement('div')
sub.className='workspaceTabs'
sub.setAttribute('role','navigation')
const group=(href,label,id,active)=>slot(href,label,id,active)
const activityTabs=()=>group(target+'#shipped','Recent','shipped',gallery)+group(home+'activity.html#inbox','Log','inboxTab',!gallery)+group(home+'activity.html#user','User','userTab',false)
function groupTabs(){
 if(studio&&!workshop&&sub.firstChild)for(const id of ['roadTab','workflowTab']){
  const t=sub.querySelector('#'+id),on=(id==='roadTab')===(roadmap)
  if(t){t.classList.toggle('sel',on);if(on)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current')}
 }
 if(deckPage)return
 const workspace=studio||gallery&&location.hash==='#live'
 if(!sub.firstChild){
   sub.innerHTML='<div class="activityTabs">'+activityTabs()+'</div><div class="studioTabs">'+(offline?'':group(home+'workshop.html','Workshop','workshopTab',workshop))+(offline?'':group(target+'#live','Studies','studyTab',gallery))+group(home+'roadmap.html','Roadmap','roadTab',studio&&roadmap)+group(home+'workflow.html','Workflow','workflowTab',studio&&!roadmap&&!workshop)+'</div>'
   q('header').after(sub)
 }
 sub.querySelector('.studioTabs').hidden=!workspace
 if(workspace){
   sub.hidden=false
   sub.setAttribute('aria-label','Studio')
   sub.querySelector('.activityTabs').hidden=true
   return
 }
 const shipped=gallery&&location.hash==='#shipped'
 const activity=!gallery&&!player||shipped
 sub.hidden=!activity
 sub.setAttribute('aria-label','Activity')
 sub.querySelector('.activityTabs').hidden=!activity
 const panel=q('#userPanel')
 if(panel){
   const user=['#user','#times','#history'].includes(location.hash)
   const changed=panel.hidden===user
   panel.hidden=!user
   q('#inbox').hidden=user
   for(const id of ['userTab','inboxTab']){
     const tab=q('#'+id),current=(id==='userTab')===user
     tab.classList.toggle('sel',current)
     if(current)tab.setAttribute('aria-current','page')
     else tab.removeAttribute('aria-current')
   }
   if(changed||!location.hash){
     if(['#times','#history'].includes(location.hash))requestAnimationFrame(()=>q(location.hash).scrollIntoView())
     else scrollTo(0,0)
   }
   if(user&&changed)requestAnimationFrame(()=>dispatchEvent(new Event('resize')))
 }
}
groupTabs()
// The guide resolves the selected card after this script loads.
if(player)addEventListener('DOMContentLoaded',groupTabs,{once:true})
addEventListener('hashchange',()=>setTimeout(groupTabs,0))
const quick=document.createElement('div')
quick.className='archiveTools'
quick.innerHTML=slot(target+'#saved','<span aria-hidden="true">♥</span> <span id="count"></span>','savedLink')
if(deckPage){
 quick.querySelector('#count').id='savedCount'
 q('#brief').href=location.href
 addEventListener('hashchange',()=>q('#brief').href=location.href)
}
nav.after(quick)
if(gallery)quick.append(q('#compare'))
else quick.insertAdjacentHTML('beforeend',slot(target+'#compare','Compare <span></span>','compareLink'))
function updateTools(n,m){
 const a=q('#savedLink')
 a.title='Saved works'
 a.setAttribute('aria-label','Saved works · '+n)
 q(deckPage?'#savedCount':'#count').textContent=n
 if(q('#compareLink'))q('#compareLink span').textContent=m
}
window.updateTools=updateTools
const responsive=document.createElement('style')
responsive.textContent=`
.workspaceTabs{margin:0 var(--space,0px);font:14px var(--hh,"Hyperhuman Mono",monospace);border-bottom:1px solid #283139}
.workspaceTabs>div:not([hidden]){display:flex;flex-wrap:wrap;gap:0 26px;align-items:center}
.workspaceTabs a{display:flex;align-items:center;min-height:46px;color:#acbac6;padding:0;text-decoration:none;border-bottom:1px solid transparent}
.workspaceTabs a.sel,.workspaceTabs a:hover{color:#f1c582;border-color:currentColor}
.workspaceTabs[hidden],.workspaceTabs>div[hidden]{display:none!important}
.workspaceTabs select{font:inherit;background:#090d11;color:#c8d4db;padding:5px 7px;border:1px solid #354047;border-radius:0;min-height:34px;margin-left:auto}
@media(max-width:550px){.workspaceTabs{font-size:clamp(11px,3.3vw,13px)}.workspaceTabs>div:not([hidden]){gap:0 clamp(8px,3vw,14px)}.workspaceTabs select{max-width:104px}}

body header nav a{white-space:nowrap;text-transform:none;letter-spacing:0}
.archiveTools{display:flex;align-items:center;gap:10px;white-space:nowrap;flex-shrink:0}
.archiveTools #savedLink,.archiveTools #compareLink{display:inline-flex;align-items:center;gap:5px;color:inherit;font:13px var(--hh,monospace);text-transform:none;letter-spacing:0;min-height:38px;padding:0 5px}
.archiveTools #savedLink :first-child{font:19px "Segoe UI Symbol",sans-serif;color:#dbb47e}
.archiveTools #savedLink.sel :first-child,.archiveTools #savedLink:hover :first-child{color:#ff9f9c}
.archiveTools #savedLink #count{font:13px var(--hh,monospace);color:inherit;margin:0}
.archiveTools #compareLink,header .archiveTools #compare{border:1px solid #46474a;padding:6px 10px;min-height:36px;border-radius:0}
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
.pickTools button{border:1px solid #ffffff38;border-radius:0;min-width:42px;min-height:42px;font:14px var(--hh,monospace);padding:6px 10px;color:inherit;letter-spacing:0;text-transform:none}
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
const validID=x=>typeof x==='string'&&/^(?:[0-9a-f]{18}|[0-9a-f]{64}|live-[0-9a-f]{18,64}|ship-[0-9a-f]{18}|guide-[0-9a-f]{18}|room-jet|scene-(?:0|II|III|IV|XVII))$/.test(x)
const ids=(key,fallback)=>{
 try {
   const list=JSON.parse(localStorage.getItem(key))
   if(Array.isArray(list))return [...new Set(list.filter(validID))]
 }catch{}
 return fallback.slice()
}
window.gallerySaves=()=>ids('arcanaStars',arcanaPicks)
window.galleryPins=()=>ids('arcanaPins',[])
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
       const ok=writeIDs(save?'arcanaStars':'arcanaPins',list)
       if(!ok){b.textContent='Storage unavailable';return}
       update()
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
 const id=deckPage?'brief':gallery?({'#live':'arrivals','#shipped':'activity','#saved':'savedLink'}[location.hash]||'archive'):studio?'arrivals':player?(!q('#book').hidden?'brief':'archive'):'activity'
 for(const a of document.querySelectorAll('header nav a,#savedLink')){
  a.classList.toggle('sel',a.id===id)
  if(a.id===id)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
}
window.addEventListener('hashchange',()=>setTimeout(markPage,0))
window.addEventListener('DOMContentLoaded',markPage)
if(studio&&!roadmap&&!workshop){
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

// Resolve media paths against the current page. Only the catalogue can open a file.
;(()=>{
 const local=location.port==='18768'||location.port==='18773'
 const ext=/\.(?:webp|png|jpe?g|svg|mp4)$/i
 window.assetKey=file=>{
   const u=new URL(file,location.href)
   if(!ext.test(u.pathname))return ''
   if(u.origin===location.origin)return u.pathname.slice(1)
   if(!local&&u.hostname.endsWith('.r2.dev')){
     const id=u.pathname.split('/').pop().split('.')[0]
     return Object.keys(window.fileIDs||{}).find(k=>k.endsWith('.mp4')&&fileIDs[k][1].startsWith(id))||''
   }
   return ''
 }
 window.viewerLink=file=>{
   const key=assetKey(file)
   return key?'index.html?asset='+encodeURIComponent(key)+'#home':file
 }
 function route(a){
   if(a.tagName!=='A'||a.hasAttribute('download')||!a.hasAttribute('href'))return
   const href=a.href
   if(!href||!ext.test(href.split(/[?#]/)[0]))return
   const link=viewerLink(href)
   if(link!==href)a.href=link
 }
 const scan=n=>{if(n.nodeType===1&&n.matches('a[href]'))route(n);n.querySelectorAll?.('a[href]').forEach(route)}
 scan(document)
 new MutationObserver(records=>{
   for(const r of records)if(r.type==='attributes')route(r.target);else for(const n of r.addedNodes)scan(n)
 }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['href']})
})()
